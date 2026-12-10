import { DELIVERY_METHOD_VALUES } from '../../shared/constants.js';
import type { DeliveryMethod } from '../../shared/types.js';
import { AppError } from '../middleware/errorHandler.js';

export function parseIntParam(value: unknown, label = 'ID'): number {
  const parsed = Number.parseInt(String(value ?? ''), 10);
  if (Number.isNaN(parsed) || parsed <= 0) {
    throw new AppError(400, `Invalid ${label}.`);
  }
  return parsed;
}

export function parseDeliveryMethod(value: unknown): DeliveryMethod {
  const raw = String(value || 'standard');
  return DELIVERY_METHOD_VALUES.includes(raw as DeliveryMethod)
    ? (raw as DeliveryMethod)
    : 'standard';
}

export function asTrimmedString(value: unknown): string {
  return String(value ?? '').trim();
}
