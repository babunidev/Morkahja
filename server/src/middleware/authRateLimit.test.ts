import assert from 'node:assert/strict';
import test from 'node:test';
import type { Request, Response } from 'express';
import { AuthRateLimiter, clientNetwork, createAuthRateLimit } from './authRateLimit.js';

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

test('a full table still admits new clients and stays bounded', () => {
  let now = 0;
  const limiter = new AuthRateLimiter(100, 2, 10, () => now);
  for (let i = 0; i < 100; i++) {
    assert.equal(limiter.allow(`client-${i}`), true);
    assert.ok(limiter.size <= 10);
  }
  now = 100;
  assert.equal(limiter.allow('later'), true);
  assert.equal(limiter.size, 1);
});

test('a full table keeps used-up budgets while newer clients arrive', () => {
  const limiter = new AuthRateLimiter(100, 2, 10, () => 0);
  assert.equal(limiter.allow('busy'), true);
  assert.equal(limiter.allow('busy'), true);
  assert.equal(limiter.allow('busy'), false);
  for (let i = 0; i < 100; i++) assert.equal(limiter.allow(`client-${i}`), true);
  assert.equal(limiter.allow('busy'), false);
});

test('a table of used-up budgets admits new clients and drops the oldest first', () => {
  const limiter = new AuthRateLimiter(100, 1, 10, () => 0);
  for (let i = 0; i < 10; i++) assert.equal(limiter.allow(`busy-${i}`), true);
  assert.equal(limiter.allow('new'), true);
  assert.equal(limiter.size, 10);
  for (let i = 1; i < 10; i++) assert.equal(limiter.allow(`busy-${i}`), false);
  assert.equal(limiter.allow('busy-0'), true);
});

test('one client is one IPv4 address or one IPv6 /64', () => {
  assert.equal(clientNetwork('192.0.2.7'), '192.0.2.7');
  assert.equal(clientNetwork('::ffff:192.0.2.7'), '192.0.2.7');
  assert.equal(clientNetwork('2001:db8:1:2:3:4:5:6'), '2001:db8:1:2::/64');
  assert.equal(clientNetwork('2001:0DB8:1:2::9'), '2001:db8:1:2::/64');
  assert.equal(clientNetwork('2001:db8::1'), '2001:db8:0:0::/64');
  assert.equal(clientNetwork('fe80::1%eth0'), 'fe80:0:0:0::/64');
  assert.equal(clientNetwork('::1'), '0:0:0:0::/64');
  assert.equal(clientNetwork('2001:db8:1:2:3:4:192.0.2.7'), '2001:db8:1:2::/64');
  assert.notEqual(clientNetwork('2001:db8:1:2::1'), clientNetwork('2001:db8:1:3::1'));
  assert.equal(clientNetwork('unknown'), 'unknown');

  const limit = createAuthRateLimit(new AuthRateLimiter(1000, 1, 10, () => 0))('challenge');
  const statuses: number[] = [];
  const res = { status(code: number) { statuses.push(code); return this; }, json() {} } as unknown as Response;
  limit({ ip: '2001:db8:1:2::1', socket: {} } as Request, res, () => { statuses.push(200); });
  limit({ ip: '2001:db8:1:2:ffff::2', socket: {} } as Request, res, () => { statuses.push(200); });
  assert.deepEqual(statuses, [200, 429]);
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
