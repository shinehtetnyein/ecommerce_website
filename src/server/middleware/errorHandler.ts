import type { NextFunction, Request, RequestHandler, Response } from 'express';
import multer from 'multer';
import { buildErrorEnvelope } from '../utils/apiResponse.js';

export function defaultErrorCode(statusCode: number): string {
  switch (statusCode) {
    case 400:
      return 'BAD_REQUEST';
    case 401:
      return 'UNAUTHORIZED';
    case 403:
      return 'FORBIDDEN';
    case 404:
      return 'NOT_FOUND';
    case 409:
      return 'CONFLICT';
    case 422:
      return 'VALIDATION_ERROR';
    case 423:
      return 'ACCOUNT_LOCKED';
    case 429:
      return 'RATE_LIMIT_EXCEEDED';
    default:
      return statusCode >= 500 ? 'INTERNAL_ERROR' : 'REQUEST_FAILED';
  }
}

export class AppError extends Error {
  readonly statusCode: number;
  readonly code: string;
  readonly details?: Record<string, string>;

  constructor(
    statusCode: number,
    message: string,
    code?: string,
    details?: Record<string, string>
  ) {
    super(message);
    this.statusCode = statusCode;
    this.code = code || defaultErrorCode(statusCode);
    this.details = details;
    this.name = 'AppError';
  }
}

export function asyncHandler(
  fn: (req: Request, res: Response, next: NextFunction) => Promise<unknown> | unknown
): RequestHandler {
  return (req, res, next) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}

export function errorMiddleware(
  err: unknown,
  req: Request,
  res: Response,
  _next: NextFunction
): void {
  if (err instanceof AppError) {
    res.status(err.statusCode).json(buildErrorEnvelope(req, err.code, err.message, err.details));
    return;
  }

  if (err instanceof SyntaxError && 'status' in err && (err as { status?: number }).status === 400) {
    res
      .status(400)
      .json(buildErrorEnvelope(req, 'INVALID_JSON', 'Malformed JSON request body.'));
    return;
  }

  if (err instanceof multer.MulterError) {
    const message =
      err.code === 'LIMIT_FILE_SIZE'
        ? 'Uploaded image exceeds the 5 MB limit.'
        : err.message;
    res.status(400).json(buildErrorEnvelope(req, 'UPLOAD_ERROR', message));
    return;
  }

  if (err instanceof Error && err.message === 'Only image uploads are allowed.') {
    res.status(400).json(buildErrorEnvelope(req, 'UPLOAD_ERROR', err.message));
    return;
  }

  const dbErr = err as { code?: string; errno?: number };
  if (dbErr?.errno === 1062 || dbErr?.code === 'ER_DUP_ENTRY') {
    res
      .status(409)
      .json(
        buildErrorEnvelope(req, 'CONFLICT', 'A record with these unique details already exists.')
      );
    return;
  }
  if (dbErr?.errno === 1451 || dbErr?.errno === 1452) {
    res
      .status(409)
      .json(
        buildErrorEnvelope(
          req,
          'CONSTRAINT_VIOLATION',
          'Operation conflicts with related database records.'
        )
      );
    return;
  }

  console.error('Unhandled API error:', err);
  res
    .status(500)
    .json(buildErrorEnvelope(req, 'INTERNAL_ERROR', 'Internal server error.'));
}
