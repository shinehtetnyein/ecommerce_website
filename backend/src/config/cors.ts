import type { RequestHandler } from 'express';
import { CORS_ORIGINS } from './env.js';

export function createCorsMiddleware(): RequestHandler {
  return (req, res, next) => {
    if (CORS_ORIGINS.length === 0) {
      next();
      return;
    }

    const origin = req.headers.origin;
    if (origin && (CORS_ORIGINS.includes('*') || CORS_ORIGINS.includes(origin))) {
      res.setHeader('Access-Control-Allow-Origin', origin);
      res.setHeader('Vary', 'Origin');
      res.setHeader('Access-Control-Allow-Credentials', 'true');
      res.setHeader(
        'Access-Control-Allow-Methods',
        'GET,POST,PUT,PATCH,DELETE,OPTIONS'
      );
      res.setHeader(
        'Access-Control-Allow-Headers',
        'Content-Type,Authorization,Idempotency-Key,X-Request-Id'
      );
      res.setHeader(
        'Access-Control-Expose-Headers',
        'X-Request-Id,X-Idempotency-Replayed'
      );
    }

    if (req.method === 'OPTIONS') {
      res.status(204).end();
      return;
    }

    next();
  };
}
