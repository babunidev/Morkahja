import assert from 'node:assert/strict';
import type { Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { after, before, test } from 'node:test';
import { brotliCompressSync, deflateSync, gzipSync } from 'node:zlib';

import express from 'express';
import Stripe from 'stripe';

import { jsonBody, stripeWebhookBody } from './bodyParsers.js';

const stripe = new Stripe('sk_test_local_fixture');
const secret = 'whsec_local_fixture';
let server: Server;
let base = '';

before(async () => {
  const app = express();
  app.post('/stripe/webhook', stripeWebhookBody, (req, res) => {
    const event = stripe.webhooks.constructEvent(req.body as Buffer, req.get('stripe-signature') ?? '', secret);
    res.json({ id: event.id });
  });
  app.use(jsonBody);
  app.post('/echo', (req, res) => { res.json(req.body); });
  app.use((error: { status?: number }, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
    res.status(error.status ?? 500).end();
  });
  await new Promise<void>((resolve) => { server = app.listen(0, '127.0.0.1', () => resolve()); });
  base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
});

after(() => new Promise((resolve) => { server.close(resolve); }));

function post(path: string, body: string | Uint8Array<ArrayBuffer>, headers: Record<string, string> = {}): Promise<Response> {
  return fetch(`${base}${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...headers },
    body,
  });
}

test('plain JSON is parsed as before', async () => {
  const response = await post('/echo', '{"name":"Ávaré"}');
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { name: 'Ávaré' });
});

test('a signed plain webhook body still verifies', async () => {
  const payload = JSON.stringify({ id: 'evt_fixture', object: 'event', type: 'checkout.session.completed' }, null, 2);
  const signature = stripe.webhooks.generateTestHeaderString({ payload, secret });
  const response = await post('/stripe/webhook', payload, { 'Stripe-Signature': signature });
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { id: 'evt_fixture' });
});

test('compressed bodies are refused on both parsers', async () => {
  const encodings = { gzip: gzipSync, deflate: deflateSync, br: brotliCompressSync };
  for (const path of ['/echo', '/stripe/webhook']) {
    for (const [encoding, compress] of Object.entries(encodings)) {
      const response = await post(path, new Uint8Array(compress('{"ok":true}')), { 'Content-Encoding': encoding });
      assert.equal(response.status, 415, `${path} ${encoding}`);
    }
  }
  assert.equal((await post('/echo', '{}')).status, 200);
});
