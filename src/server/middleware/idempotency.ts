import crypto from 'node:crypto';
import type { Request, RequestHandler } from 'express';
import { idempotencyRepository } from '../repositories/idempotencyRepository.js';
import { getOwnerContext } from './auth.js';
import { AppError } from './errorHandler.js';

function stableSerialize(value: unknown): string {
  if (value === null || value === undefined || typeof value !== 'object') {
    return JSON.stringify(value);
  }
  if (Array.isArray(value)) {
    return `[${value.map((item) => stableSerialize(item)).join(',')}]`;
  }
  const obj = value as Record<string, unknown>;
  const keys = Object.keys(obj).sort();
  return `{${keys.map((k) => `${JSON.stringify(k)}:${stableSerialize(obj[k])}`).join(',')}}`;
}

function hashPayload(req: Request): string {
  const input = {
    params: req.params || {},
    body: req.body || {},
    file: req.file ? { originalname: req.file.originalname, size: req.file.size } : undefined,
  };
  return crypto.createHash('sha256').update(stableSerialize(input)).digest('hex');
}

function resolveScope(req: Request): string {
  const actor = req.authAdmin
    ? `admin:${req.authAdmin.id}`
    : getOwnerContext(req).ownerKey;
  return `${req.method}:${req.baseUrl}${req.path}:${actor}`.slice(0, 160);
}

export function idempotent(options?: { ttlHours?: number }): RequestHandler {
  return async (req, res, next) => {
    const rawKey =
      req.header('idempotency-key')?.trim() ||
      (typeof req.body?.idempotencyKey === 'string' ? req.body.idempotencyKey.trim() : '');

    if (!rawKey) {
      next();
      return;
    }

    if (rawKey.length > 128) {
      next(new AppError(400, 'Idempotency-Key exceeds maximum 128 characters.', 'VALIDATION_ERROR'));
      return;
    }

    try {
      const scopeKey = resolveScope(req);
      const requestHash = hashPayload(req);
      const existing = await idempotencyRepository.findValid(scopeKey, rawKey);

      if (existing) {
        if (existing.requestHash !== requestHash) {
          next(
            new AppError(
              409,
              'This Idempotency-Key was already used with a different request payload.',
              'IDEMPOTENCY_CONFLICT'
            )
          );
          return;
        }
        res.setHeader('X-Idempotency-Replayed', 'true');
        res.status(existing.statusCode).json(JSON.parse(existing.responseJson));
        return;
      }

      const originalJson = res.json.bind(res);
      res.json = ((body: unknown) => {
        const statusCode = res.statusCode;
        if (statusCode >= 200 && statusCode < 300) {
          void idempotencyRepository
            .save({
              scopeKey,
              idemKey: rawKey,
              requestHash,
              statusCode,
              responseJson: JSON.stringify(body),
              ttlHours: options?.ttlHours ?? 24,
            })
            .catch((err) => {
              console.error('Failed to persist idempotency record:', err);
            })
            .finally(() => {
              if (!res.headersSent) {
                originalJson(body);
              }
            });
          return res;
        }
        return originalJson(body);
      }) as typeof res.json;

      next();
    } catch (err) {
      next(err);
    }
  };
}
