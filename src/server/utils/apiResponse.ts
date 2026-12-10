import crypto from 'node:crypto';
import type { NextFunction, Request, Response } from 'express';
import type { ApiErrorEnvelope, ApiSuccessEnvelope } from '../../shared/types.js';

export const API_VERSION = 'v1';

declare global {
  namespace Express {
    interface Request {
      requestId?: string;
    }
  }
}

export function getRequestId(req: Request): string {
  return req.requestId || 'unknown';
}

export function requestContextMiddleware(
  req: Request,
  res: Response,
  next: NextFunction
): void {
  const incoming = req.header('x-request-id')?.trim();
  const requestId = incoming && incoming.length <= 128 ? incoming : crypto.randomUUID();
  req.requestId = requestId;
  res.setHeader('X-Request-Id', requestId);
  res.setHeader('X-API-Version', API_VERSION);
  next();
}

export function sendSuccess<T>(res: Response, data: T, statusCode = 200): void {
  const requestId = getRequestId(res.req);
  const envelope: ApiSuccessEnvelope<T> = {
    success: true,
    data,
    requestId,
    apiVersion: API_VERSION,
  };
  res.status(statusCode).json(envelope);
}

export function buildErrorEnvelope(
  req: Request,
  code: string,
  message: string,
  details?: Record<string, string>
): ApiErrorEnvelope {
  return {
    success: false,
    error: {
      code,
      message,
      ...(details && Object.keys(details).length > 0 ? { details } : {}),
    },
    requestId: getRequestId(req),
    apiVersion: API_VERSION,
  };
}
