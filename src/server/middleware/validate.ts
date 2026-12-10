import type { RequestHandler } from 'express';
import { AppError } from './errorHandler.js';
import { isValidEmail } from '../utils/helpers.js';

export type FieldRuleType =
  | 'string'
  | 'number'
  | 'integer'
  | 'boolean'
  | 'email'
  | 'hexColor'
  | 'enum';

export interface FieldRule {
  required?: boolean;
  type?: FieldRuleType;
  values?: readonly string[];
  minLength?: number;
  maxLength?: number;
  min?: number;
  max?: number;
  matchField?: string;
  label?: string;
}

export interface ValidationSchema {
  body?: Record<string, FieldRule>;
  query?: Record<string, FieldRule>;
  params?: Record<string, FieldRule>;
}

const HEX_COLOR_REGEX = /^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/;

function isBlank(value: unknown): boolean {
  if (value === undefined || value === null) return true;
  if (typeof value === 'string' && value.trim() === '') return true;
  return false;
}

function validateRecord(
  source: Record<string, unknown>,
  rules: Record<string, FieldRule>,
  details: Record<string, string>
): void {
  for (const [field, rule] of Object.entries(rules)) {
    const label = rule.label || field;
    const raw = source[field];

    if (isBlank(raw)) {
      if (rule.required) {
        details[field] = `${label} is required.`;
      }
      continue;
    }

    const type = rule.type || 'string';

    if (type === 'boolean') {
      const normalized = typeof raw === 'boolean' ? raw : raw === 'true' || raw === 'false';
      if (!normalized) {
        details[field] = `${label} must be true or false.`;
      }
      continue;
    }

    if (type === 'integer' || type === 'number') {
      const num = typeof raw === 'number' ? raw : Number(String(raw));
      if (Number.isNaN(num) || !Number.isFinite(num)) {
        details[field] = `${label} must be a valid number.`;
        continue;
      }
      if (type === 'integer' && !Number.isInteger(num)) {
        details[field] = `${label} must be an integer.`;
        continue;
      }
      if (rule.min !== undefined && num < rule.min) {
        details[field] = `${label} must be at least ${rule.min}.`;
        continue;
      }
      if (rule.max !== undefined && num > rule.max) {
        details[field] = `${label} must be at most ${rule.max}.`;
        continue;
      }
      continue;
    }

    const str = String(raw);
    const trimmed = str.trim();

    if (type === 'email' && !isValidEmail(trimmed)) {
      details[field] = `${label} must be a valid email address.`;
      continue;
    }

    if (type === 'hexColor' && !HEX_COLOR_REGEX.test(trimmed)) {
      details[field] = `${label} must be a valid hex color (e.g. #111827).`;
      continue;
    }

    if (type === 'enum' && rule.values && !rule.values.includes(trimmed)) {
      details[field] = `${label} must be one of: ${rule.values.join(', ')}.`;
      continue;
    }

    if (rule.minLength !== undefined && str.length < rule.minLength) {
      details[field] = `${label} must be at least ${rule.minLength} characters.`;
      continue;
    }

    if (rule.maxLength !== undefined && str.length > rule.maxLength) {
      details[field] = `${label} must be at most ${rule.maxLength} characters.`;
      continue;
    }

    if (rule.matchField && str !== String(source[rule.matchField] ?? '')) {
      details[field] = `${label} does not match ${rule.matchField}.`;
    }
  }
}

export function validateRequest(schema: ValidationSchema): RequestHandler {
  return (req, _res, next) => {
    const details: Record<string, string> = {};

    if (schema.params) {
      validateRecord(
        (req.params ?? {}) as Record<string, unknown>,
        schema.params,
        details
      );
    }
    if (schema.query) {
      validateRecord(
        (req.query ?? {}) as Record<string, unknown>,
        schema.query,
        details
      );
    }
    if (schema.body) {
      validateRecord(
        ((req.body && typeof req.body === 'object' ? req.body : {}) as Record<string, unknown>),
        schema.body,
        details
      );
    }

    const firstMessage = Object.values(details)[0];
    if (firstMessage) {
      next(new AppError(400, firstMessage, 'VALIDATION_ERROR', details));
      return;
    }

    next();
  };
}
