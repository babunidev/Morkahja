import assert from 'node:assert/strict';
import test from 'node:test';
import type { Request, Response } from 'express';
import { AuthRateLimiter, createAuthRateLimit } from './authRateLimit.js';

test('limits each bucket and resets its budget after the window', () => {
  let now = 0;
  const limiter = new AuthRateLimiter(100, 2, 10, () => now);
  assert.equal(limiter.allow('a'), true);
  assert.equal(limiter.allow('a'), true);
  assert.equal(limiter.allow('a'), false);
  assert.equal(limiter.allow('b'), true);
  now = 100;
  assert.equal(limiter.allow('a'), true);
  assert.equal(limiter.size, 1);
});

test('bounds memory without evicting active budgets', () => {
  let now = 0;
  const limiter = new AuthRateLimiter(100, 1, 2, () => now);
  assert.equal(limiter.allow('a'), true);
  assert.equal(limiter.allow('b'), true);
  for (let i = 0; i < 100; i++) assert.equal(limiter.allow('extra-' + i), false);
  assert.equal(limiter.size, 2);
  assert.equal(limiter.allow('a'), false);
  now = 100;
  assert.equal(limiter.allow('c'), true);
  assert.equal(limiter.size, 1);
});

test('uses fixed route budgets independent of request spelling', () => {
  const factory = createAuthRateLimit(new AuthRateLimiter(1000, 1, 10, () => 0));
  const challenge = factory('challenge');
  const heartbeat = factory('heartbeat');
  let accepted = 0;
  let rejected = 0;
  const req = (path: string) => ({ip: 'fixture', path, socket: {}} as Request);
  const res = {status(code: number) { assert.equal(code, 429); return this; },
    json() { rejected += 1; }} as unknown as Response;
  const next = () => { accepted += 1; };
  challenge(req('/session/challenge'), res, next);
  challenge(req('/SESSION/CHALLENGE/'), res, next);
  heartbeat(req('/session/heartbeat'), res, next);
  assert.equal(accepted, 2);
  assert.equal(rejected, 1);
});
