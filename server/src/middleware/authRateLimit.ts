import { isIPv4, isIPv6 } from 'node:net';
import type { Request, Response, NextFunction } from 'express';

interface Bucket { count: number; resetAt: number }

/**
 * Fixed-window limiter with bounded memory and expired-entry cleanup.
 *
 * A full table never refuses a new client: it drops the oldest bucket instead.
 * Used-up buckets are kept apart and only dropped once they fill more than half
 * the table. So either kind is dropped only after about half a table of other
 * clients came after it, and nobody gets a fresh budget with a few extra requests.
 */
export class AuthRateLimiter {
  /** Both maps are in insertion order, oldest first. */
  private readonly open = new Map<string, Bucket>();
  private readonly usedUp = new Map<string, Bucket>();
  private nextSweep = 0;

  constructor(
    private readonly windowMs = 60_000,
    private readonly maxRequests = 25,
    private readonly maxBuckets = 20_000,
    private readonly clock = Date.now,
  ) {}

  get size(): number { return this.open.size + this.usedUp.size; }

  allow(key: string): boolean {
    const now = this.clock();
    this.sweep(now);

    const blocked = this.usedUp.get(key);
    if (blocked) {
      if (blocked.resetAt > now) return false;
      this.usedUp.delete(key);
    }

    let bucket = this.open.get(key);
    if (bucket && bucket.resetAt <= now) {
      this.open.delete(key);
      bucket = undefined;
    }
    if (!bucket) {
      if (this.size >= this.maxBuckets) this.evictOne();
      bucket = { count: 0, resetAt: now + this.windowMs };
      this.open.set(key, bucket);
    }
    bucket.count += 1;
    if (bucket.count >= this.maxRequests) {
      this.open.delete(key);
      this.usedUp.set(key, bucket);
    }
    return true;
  }

  private sweep(now: number): void {
    if (now < this.nextSweep) return;
    for (const buckets of [this.open, this.usedUp]) {
      for (const [id, bucket] of buckets) {
        if (bucket.resetAt <= now) buckets.delete(id);
      }
    }
    this.nextSweep = now + Math.min(this.windowMs, 10_000);
  }

  private evictOne(): void {
    const from = this.open.size === 0 || this.usedUp.size > this.maxBuckets / 2 ? this.usedUp : this.open;
    const oldest = from.keys().next();
    if (!oldest.done) from.delete(oldest.value);
  }
}

/**
 * The network one client counts as: an IPv4 address, or the /64 of an IPv6
 * address, since one connection is normally given a whole /64.
 */
export function clientNetwork(address: string): string {
  const ip = address.split('%')[0]!.toLowerCase();
  const mapped = /^::ffff:([\d.]+)$/.exec(ip)?.[1];
  if (mapped && isIPv4(mapped)) return mapped;
  if (!isIPv6(ip)) return ip;

  // A dotted IPv4 tail stands for the last two groups; the /64 never needs its value.
  const [head = '', tail] = ip.replace(/[\d.]+\.\d+$/, '0:0').split('::');
  const first = head ? head.split(':') : [];
  const last = tail ? tail.split(':') : [];
  const gap = tail === undefined ? 0 : 8 - first.length - last.length;
  const groups = [...first, ...Array<string>(gap).fill('0'), ...last];
  return `${groups.slice(0, 4).map((group) => parseInt(group, 16).toString(16)).join(':')}::/64`;
}

/** Route labels are assigned by the server, not derived from user input. */
export function createAuthRateLimit(limiter = new AuthRateLimiter()) {
  return (route: string) => (req: Request, res: Response, next: NextFunction): void => {
    const client = clientNetwork(req.ip || req.socket.remoteAddress || 'unknown');
    if (!limiter.allow(JSON.stringify([client, route]))) {
      res.status(429).json({ error: 'RATE_LIMITED' });
      return;
    }
    next();
  };
}
