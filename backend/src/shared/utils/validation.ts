import { DELIVERY_METHOD_VALUES } from '../constants/index.js';
import { AppError } from '../errors/AppError.js';
import type { DeliveryMethod } from '../types/index.js';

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
