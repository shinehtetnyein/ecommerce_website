import type { Request, RequestHandler } from 'express';
import { AppError } from '../shared/errors/AppError.js';

interface RateLimitOptions {
  name: string;
  windowMs: number;
  max: number;
  message?: string;
  keyGenerator?: (req: Request) => string;
  skip?: (req: Request) => boolean;
}

const buckets = new Map<string, number[]>();

export function clearRateLimitBuckets(): void {
  buckets.clear();
}

function getClientIp(req: Request): string {
  return req.ip || req.socket.remoteAddress || 'unknown';
}

export function createRateLimiter(options: RateLimitOptions): RequestHandler {
  return (req, res, next) => {
    if (options.skip?.(req)) {
      next();
      return;
    }

    const now = Date.now();
    const windowStart = now - options.windowMs;
    const rawKey = options.keyGenerator ? options.keyGenerator(req) : getClientIp(req);
    const bucketKey = `${options.name}:${rawKey}`;

    const timestamps = (buckets.get(bucketKey) ?? []).filter((ts) => ts > windowStart);
    const resetSeconds = Math.max(
      1,
      Math.ceil(((timestamps[0] ?? now) + options.windowMs - now) / 1000)
    );

    res.setHeader('RateLimit-Limit', String(options.max));
    res.setHeader('RateLimit-Reset', String(resetSeconds));

    if (timestamps.length >= options.max) {
      buckets.set(bucketKey, timestamps);
      res.setHeader('RateLimit-Remaining', '0');
      res.setHeader('Retry-After', String(resetSeconds));
      next(
        new AppError(
          429,
          options.message || `Too many requests. Please try again in ${resetSeconds} seconds.`,
          'RATE_LIMIT_EXCEEDED',
          { retryAfterSeconds: String(resetSeconds) }
        )
      );
      return;
    }

    timestamps.push(now);
    buckets.set(bucketKey, timestamps);
    res.setHeader('RateLimit-Remaining', String(Math.max(0, options.max - timestamps.length)));
    next();
  };
}

export const globalApiRateLimiter = createRateLimiter({
  name: 'api-global',
  windowMs: 60 * 1000,
  max: 300,
  message: 'API rate limit exceeded. Please slow down and try again shortly.',
  skip: (req) => req.path === '/health' || req.path.startsWith('/docs') || req.path === '/openapi.json',
});

export const authAttemptRateLimiter = createRateLimiter({
  name: 'auth-attempt',
  windowMs: 15 * 60 * 1000,
  max: 10,
  message: 'Too many authentication attempts. Please wait before trying again.',
  keyGenerator: (req) => {
    const ip = getClientIp(req);
    const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    return email ? `${ip}:${email}` : ip;
  },
});

export const sensitiveActionRateLimiter = createRateLimiter({
  name: 'sensitive-action',
  windowMs: 15 * 60 * 1000,
  max: 8,
  message: 'Too many requests for this action. Please wait a few minutes.',
  keyGenerator: (req) => `${getClientIp(req)}:${req.baseUrl}${req.path}`,
});
