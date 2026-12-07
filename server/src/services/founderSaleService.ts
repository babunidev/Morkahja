import { randomUUID } from 'node:crypto';
import type Stripe from 'stripe';
import { COMPLETE_SKU, FOUNDER_PACKAGE_LIMIT, type PackageOfferDto } from '@shared/founder.js';
import { isPackageSaleOn } from '../config/stripeConfig.js';
import {
  attachFounderSession,
  founderCounts,
  getFounderReservation,
  hasPurchased,
  isFounder,
  listDueFounderReservations,
  postponeFounderCheck,
  releaseFounderReservation,
  reserveFounderCopy,
  type FounderReservation,
} from '../db/founderStore.js';
import { fulfillCheckoutSession } from './checkoutFulfillment.js';
import { getStripeClient } from './stripeClient.js';

/** A package checkout that cannot start now. `code` goes to the client. */
export class PackageNotOfferedError extends Error {
  constructor(
    readonly code:
      | 'PACKAGE_NOT_OFFERED'
      | 'ALREADY_FOUNDER'
      | 'FOUNDER_SOLD_OUT'
      | 'FOUNDER_ALL_HELD'
      | 'CHECKOUT_STARTING'
      | 'PAYMENT_PROCESSING',
  ) {
    super(code);
    this.name = 'PackageNotOfferedError';
  }
}

/** Stripe's shortest session is 30 minutes; one more for clock differences and a retry. */
const SESSION_MS = 31 * 60_000;
/** Ask Stripe about a session only after it should have expired. */
const CHECK_MARGIN_MS = 2 * 60_000;
const RECHECK_MS = 10 * 60_000;

/**
 * Methods that can take hours or days to pay. They would let an unpaid
 * checkout hold a copy that long, so the founder package leaves them out.
 * One that slips through still works: its copy is held until it is paid or fails.
 */
const DELAYED_METHODS: Stripe.Checkout.SessionCreateParams.ExcludedPaymentMethodType[] = [
  'acss_debit', 'au_becs_debit', 'bacs_debit', 'boleto', 'customer_balance', 'konbini', 'multibanco',
  'nz_bank_account', 'oxxo', 'payto', 'sepa_debit', 'sofort', 'us_bank_account',
];

type SessionState = 'open' | 'processing' | 'paid' | 'dead';

/** Ask Stripe what became of a reserved session, and grant or release it accordingly. */
async function settleReservation(
  reservation: FounderReservation & { sessionId: string },
): Promise<{ state: SessionState; url: string | null }> {
  const stripe = getStripeClient();
  let session: Stripe.Checkout.Session;
  try {
    session = await stripe.checkout.sessions.retrieve(reservation.sessionId);
  } catch (error) {
    if ((error as { code?: string }).code !== 'resource_missing') {
      throw error;
    }
    console.error('Founder reservation: Stripe does not know the session, releasing it', { sessionId: reservation.sessionId });
    await releaseFounderReservation(reservation.token, reservation.sessionId);
    return { state: 'dead', url: null };
  }

  let state: SessionState;
  if (session.status === 'open') {
    state = 'open';
  } else if (session.status === 'expired') {
    state = 'dead';
  } else if (session.payment_status !== 'unpaid') {
    state = 'paid';
  } else {
    // Completed with a delayed method: waiting for the money, or it failed.
    const id = typeof session.payment_intent === 'string' ? session.payment_intent : session.payment_intent?.id;
    const status = id ? (await stripe.paymentIntents.retrieve(id)).status : null;
    state = status === 'requires_payment_method' || status === 'canceled' ? 'dead' : 'processing';
  }

  if (state === 'paid') {
    // The webhook normally comes first; granting is safe to repeat.
    await fulfillCheckoutSession(session, `settled_${session.id}`);
  } else if (state === 'dead') {
    await releaseFounderReservation(reservation.token, reservation.sessionId);
  }
  return { state, url: session.url };
}

/** Reservations past their time, in case Stripe's event never arrived. Runs at intervals and when every copy is held. */
export async function settleDueFounderReservations(): Promise<void> {
  for (const reservation of await listDueFounderReservations()) {
    const { sessionId } = reservation;
    if (sessionId === null) {
      // Its link was never stored, so nobody can pay it.
      await releaseFounderReservation(reservation.token, null);
      continue;
    }
    try {
      const { state } = await settleReservation({ ...reservation, sessionId });
      if (state === 'open' || state === 'processing') {
        await postponeFounderCheck(reservation.token, Date.now() + RECHECK_MS);
      }
    } catch (error) {
      // No answer is no reason to release a copy that may be paid.
      console.error('Founder reservation check failed; the copy stays held', { sessionId, error });
      await postponeFounderCheck(reservation.token, Date.now() + 60_000);
    }
  }
}

export async function getPackageOffer(playerId: string): Promise<PackageOfferDto> {
  const { sold, reserved } = await founderCounts();
  const offer = (state: PackageOfferDto['state']): PackageOfferDto => ({
    state,
    left: Math.max(0, FOUNDER_PACKAGE_LIMIT - sold),
    limit: FOUNDER_PACKAGE_LIMIT,
  });
  if (await isFounder(playerId)) {
    return offer('thanks');
  }
  if (!isPackageSaleOn()) {
    return offer('off');
  }
  if (sold >= FOUNDER_PACKAGE_LIMIT) {
    return offer(await hasPurchased(playerId, COMPLETE_SKU) ? 'off' : 'complete');
  }
  // A player whose own checkout holds a copy can go back to it.
  const free = sold + reserved < FOUNDER_PACKAGE_LIMIT || await getFounderReservation(playerId) !== null;
  return offer(free ? 'founder' : 'held');
}

export async function assertCompletePackageOffered(playerId: string): Promise<void> {
  if ((await getPackageOffer(playerId)).state !== 'complete') {
    throw new PackageNotOfferedError('PACKAGE_NOT_OFFERED');
  }
}

/**
 * Start the founder checkout: reserve a copy, create the Stripe session, store
 * it, and only then hand out its link. One reservation per account; starting
 * again returns to the same open session.
 */
export async function startFounderCheckout(
  playerId: string,
  params: Stripe.Checkout.SessionCreateParams,
): Promise<{ url: string }> {
  if (!isPackageSaleOn()) {
    throw new PackageNotOfferedError('PACKAGE_NOT_OFFERED');
  }
  if (await isFounder(playerId)) {
    throw new PackageNotOfferedError('ALREADY_FOUNDER');
  }

  const own = await getFounderReservation(playerId);
  if (own && own.sessionId !== null) {
    const { state, url } = await settleReservation({ ...own, sessionId: own.sessionId });
    if (state === 'open' && url) {
      return { url };
    }
    if (state !== 'dead') {
      throw new PackageNotOfferedError(state === 'paid' ? 'ALREADY_FOUNDER' : 'PAYMENT_PROCESSING');
    }
  } else if (own && own.checkAfter <= Date.now()) {
    await releaseFounderReservation(own.token, null);
  }

  const token = randomUUID();
  let result = await reserveFounderCopy(playerId, token);
  if (result === 'held') {
    await settleDueFounderReservations();
    result = await reserveFounderCopy(playerId, token);
  }
  switch (result) {
    case 'reserved': break;
    case 'already-founder': throw new PackageNotOfferedError('ALREADY_FOUNDER');
    case 'already-reserved': throw new PackageNotOfferedError('CHECKOUT_STARTING');
    case 'held': throw new PackageNotOfferedError('FOUNDER_ALL_HELD');
    case 'sold-out': throw new PackageNotOfferedError('FOUNDER_SOLD_OUT');
  }

  const stripe = getStripeClient();
  const expiresAt = Date.now() + SESSION_MS;
  let session: Stripe.Checkout.Session;
  try {
    session = await stripe.checkout.sessions.create(
      { ...params, expires_at: Math.floor(expiresAt / 1000), excluded_payment_method_types: DELAYED_METHODS },
      { idempotencyKey: `founder-${token}`, timeout: 20_000, maxNetworkRetries: 1 },
    );
    if (!session.url) {
      throw new Error('Stripe did not return a Checkout URL');
    }
  } catch (error) {
    // Even if Stripe did create the session, nobody has its link.
    await releaseFounderReservation(token, null);
    throw error;
  }

  if (!await attachFounderSession(token, session.id, expiresAt + CHECK_MARGIN_MS)) {
    // Stripe took so long that the copy was given back: this link must not be used.
    await stripe.checkout.sessions.expire(session.id).catch((error: unknown) => {
      console.error('Founder checkout: could not expire an unused session', { sessionId: session.id, error });
    });
    throw new PackageNotOfferedError('CHECKOUT_STARTING');
  }
  return { url: session.url };
}
