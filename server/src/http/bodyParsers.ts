import express from 'express';

/**
 * Request body parsers of the API. Neither accepts a compressed body: browsers,
 * the bots and Stripe send plain JSON, so a body with a Content-Encoding is refused.
 */

/** Stripe signs the exact bytes, so its webhook keeps the body as a Buffer. */
export const stripeWebhookBody = express.raw({ type: 'application/json', inflate: false });

export const jsonBody = express.json({ limit: '32kb', inflate: false });
