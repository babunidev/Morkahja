import type { Request, Response, NextFunction } from 'express';

interface Bucket { count: number; resetAt: number }

/** Fixed-window limiter with bounded memory and expired-entry cleanup. */
export class AuthRateLimiter {
  private readonly buckets = new Map<string, Bucket>();
  private nextSweep = 0;

  constructor(
    private readonly windowMs = 60_000,
    private readonly maxRequests = 25,
    private readonly maxBuckets = 20_000,
    private readonly clock = Date.now,
  ) {}

  get size(): number { return this.buckets.size; }

  allow(key: string): boolean {
    const now = this.clock();
    if (now >= this.nextSweep) {
      for (const [id, bucket] of this.buckets) {
        if (bucket.resetAt <= now) this.buckets.delete(id);
      }
      this.nextSweep = now + Math.min(this.windowMs, 10_000);
    }

    let bucket = this.buckets.get(key);
    if (!bucket || bucket.resetAt <= now) {
      if (!bucket && this.buckets.size >= this.maxBuckets) return false;
      bucket = { count: 0, resetAt: now + this.windowMs };
      this.buckets.set(key, bucket);
    }
    if (bucket.count >= this.maxRequests) return false;
    bucket.count += 1;
    return true;
  }
}

/** Route labels are assigned by the server, not derived from user input. */
export function createAuthRateLimit(limiter = new AuthRateLimiter()) {
  return (route: string) => (req: Request, res: Response, next: NextFunction): void => {
    const ip = req.ip || req.socket.remoteAddress || 'unknown';
    if (!limiter.allow(JSON.stringify([ip, route]))) {
      res.status(429).json({ error: 'RATE_LIMITED' });
      return;
    }
    next();
  };
}
