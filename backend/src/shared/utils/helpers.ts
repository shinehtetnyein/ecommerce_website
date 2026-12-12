import type { PaginationMeta, PaginationResult } from '../types/index.js';

export function resolveImageUrl(imgName: string): string {
  if (!imgName) return '/images/img/dell/Alienware.png';
  if (imgName.startsWith('http://') || imgName.startsWith('https://')) return imgName;
  if (imgName.startsWith('/')) return imgName;
  return `/images/img/dell/${imgName}`;
}

export function slugify(text: string): string {
  const base = text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return base || `item-${Date.now()}`;
}

export function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

export function toIsoString(value: Date | string): string {
  return value instanceof Date ? value.toISOString() : new Date(value).toISOString();
}

export function normalizePageParams(
  pageParam: unknown,
  limitParam: unknown,
  defaultLimit = 12,
  maxLimit = 48
): { page: number; perPage: number } {
  const parsedLimit = Number.parseInt(String(limitParam ?? defaultLimit), 10);
  const perPage = Number.isNaN(parsedLimit)
    ? defaultLimit
    : Math.min(Math.max(parsedLimit, 1), maxLimit);
  const parsedPage = Number.parseInt(String(pageParam ?? '1'), 10);
  const page = Number.isNaN(parsedPage) ? 1 : Math.max(parsedPage, 1);
  return { page, perPage };
}

export function buildPaginationMeta(
  totalItems: number,
  pageParam: unknown,
  perPage: number
): PaginationMeta {
  const totalPages = Math.max(1, Math.ceil(totalItems / perPage));
  const parsed = Number.parseInt(String(pageParam ?? '1'), 10);
  const currentPage = Number.isNaN(parsed)
    ? 1
    : Math.min(Math.max(parsed, 1), totalPages);
  return {
    currentPage,
    totalPages,
    totalItems,
    perPage,
    hasMore: currentPage < totalPages,
  };
}

export function paginate<T>(
  items: T[],
  pageParam: unknown,
  perPage: number
): PaginationResult<T> {
  const meta = buildPaginationMeta(items.length, pageParam, perPage);
  const start = (meta.currentPage - 1) * perPage;
  return {
    items: items.slice(start, start + perPage),
    currentPage: meta.currentPage,
    totalPages: meta.totalPages,
    totalItems: meta.totalItems,
    perPage: meta.perPage,
  };
}
