import type Stripe from 'stripe';
import { getStripeWebhookSecret } from '../config/stripeConfig.js';
import { releaseFounderSession } from '../db/founderStore.js';
import { fulfillCheckoutSession } from './checkoutFulfillment.js';
import { getStripeClient } from './stripeClient.js';

export class WebhookNotConfiguredError extends Error {
  constructor() {
    super('Stripe webhook secret is not configured (missing STRIPE_WEBHOOK_SECRET)');
    this.name = 'WebhookNotConfiguredError';
  }
}

export class WebhookSignatureError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'WebhookSignatureError';
  }
}

/**
 * Verify the Stripe signature, then handle the event. Currently only
 * paid checkout events grant entitlements atomically with purchase/event claims,
 * deduplicated by checkout session rather than event id alone.
 */
export async function handleStripeWebhook(
  rawBody: Buffer | string,
  signature: string | undefined,
): Promise<{ received: true }> {
  const webhookSecret = getStripeWebhookSecret();
  if (!webhookSecret) {
    throw new WebhookNotConfiguredError();
  }

  if (!signature) {
    throw new WebhookSignatureError('Missing stripe-signature header');
  }

  const stripe = getStripeClient();

  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(rawBody, signature, webhookSecret);
  } catch (error) {
    throw new WebhookSignatureError(
      error instanceof Error ? error.message : 'Invalid webhook signature',
    );
  }

  if (event.type === 'checkout.session.completed' || event.type === 'checkout.session.async_payment_succeeded') {
    await fulfillCheckoutSession(event.data.object, event.id);
  }

  // The session can no longer be paid: a founder copy it held is free again (D-088).
  if (event.type === 'checkout.session.expired' || event.type === 'checkout.session.async_payment_failed') {
    await releaseFounderSession(event.data.object.id);
  }

  return { received: true };
}
