import type Stripe from 'stripe';
import { getCatalogEntry } from '../domain/commerce/catalog.js';
import { fulfillStripePurchase } from '../db/commerceStore.js';
import { recordSupportPurchaseEvent } from './gameEventService.js';
import { recordAccountKeySecurityReminder } from './privateScribeService.js';

/** Grant a checkout if it is paid. Exactly once per session, whoever reports it. */
export async function fulfillCheckoutSession(session: Stripe.Checkout.Session, eventId: string): Promise<void> {
  // Only fulfill once payment has actually succeeded.
  if (session.payment_status !== 'paid' && session.payment_status !== 'no_payment_required') {
    return;
  }

  const playerId = session.metadata?.playerId ?? session.client_reference_id ?? null;
  const sku = session.metadata?.sku ?? null;

  if (!playerId || !sku) {
    console.error('Stripe checkout.session.completed missing playerId/sku metadata', {
      eventId,
      sessionId: session.id,
    });
    return;
  }

  const entry = getCatalogEntry(sku);
  if (!entry) {
    console.error('Stripe checkout.session.completed for unknown SKU', {
      eventId,
      sku,
    });
    return;
  }

  if (session.mode !== 'payment') {
    return;
  }

  const amountTotal = typeof session.amount_total === 'number' ? session.amount_total : null;
  const currency = session.currency ?? null;
  const newlyFulfilled = await fulfillStripePurchase({
    id: session.id,
    eventId,
    playerId,
    sku,
    amountTotal,
    currency,
  }, (transaction) => entry.grant(playerId, transaction));
  if (!newlyFulfilled) {
    return;
  }

  // Optional Scribes run after the entitlement transaction commits.
  // They must not trigger a second payment fulfillment when they fail.
  try {
    await recordSupportPurchaseEvent(playerId, {
      sku,
      itemLabel: entry.label,
      amountTotal,
      currency,
    });
    await recordAccountKeySecurityReminder(playerId, { itemLabel: entry.label });
  } catch (error) {
    console.error('Failed to record support_purchase scribe', {
      eventId,
      sku,
      error,
    });
  }
}
