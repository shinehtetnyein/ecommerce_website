import type { NextFunction, Request, RequestHandler, Response } from 'express';
import multer from 'multer';
import { ZodError } from 'zod';
import { logger } from '../config/logger.js';
import { AppError } from '../shared/errors/AppError.js';
import { buildErrorEnvelope } from '../shared/utils/apiResponse.js';

export { AppError };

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

  if (err instanceof ZodError) {
    const details: Record<string, string> = {};
    for (const issue of err.issues) {
      const key = issue.path.join('.') || 'request';
      if (!details[key]) {
        details[key] = issue.message;
      }
    }
    const firstMessage = Object.values(details)[0] || 'Validation failed.';
    res.status(400).json(buildErrorEnvelope(req, 'VALIDATION_ERROR', firstMessage, details));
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
  if (dbErr?.code === 'P2002' || dbErr?.errno === 1062 || dbErr?.code === 'ER_DUP_ENTRY') {
    res
      .status(409)
      .json(
        buildErrorEnvelope(req, 'CONFLICT', 'A record with these unique details already exists.')
      );
    return;
  }
  if (dbErr?.code === 'P2003' || dbErr?.errno === 1451 || dbErr?.errno === 1452) {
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
  if (dbErr?.code === 'P2025') {
    res.status(404).json(buildErrorEnvelope(req, 'NOT_FOUND', 'Requested record was not found.'));
    return;
  }

  logger.error('unhandled_api_error', {
    requestId: req.requestId,
    error: err instanceof Error ? err.message : String(err),
  });
  res
    .status(500)
    .json(buildErrorEnvelope(req, 'INTERNAL_ERROR', 'Internal server error.'));
}
