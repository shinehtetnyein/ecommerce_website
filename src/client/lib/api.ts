export {
  ORDER_STATUS_LABELS,
  PAYMENT_STATUS_LABELS,
} from '../../shared/constants';

const USER_TOKEN_KEY = 'va_user_token';
const ADMIN_TOKEN_KEY = 'va_admin_token';
const API_BASE_URL =
  typeof import.meta.env.VITE_API_BASE_URL === 'string'
    ? import.meta.env.VITE_API_BASE_URL.trim().replace(/\/+$/, '')
    : '';

export class ApiClientError extends Error {
  readonly status: number;
  readonly code?: string;
  readonly details?: Record<string, string>;

  constructor(
    message: string,
    status: number,
    code?: string,
    details?: Record<string, string>
  ) {
    super(message);
    this.name = 'ApiClientError';
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

export function getAuthToken(): string | null {
  try {
    return localStorage.getItem(USER_TOKEN_KEY);
  } catch {
    return null;
  }
}

export function setAuthToken(token: string | null): void {
  try {
    if (token) localStorage.setItem(USER_TOKEN_KEY, token);
    else localStorage.removeItem(USER_TOKEN_KEY);
  } catch {
    // Ignore storage restrictions
  }
}

export function getAdminToken(): string | null {
  try {
    return localStorage.getItem(ADMIN_TOKEN_KEY);
  } catch {
    return null;
  }
}

export function setAdminToken(token: string | null): void {
  try {
    if (token) localStorage.setItem(ADMIN_TOKEN_KEY, token);
    else localStorage.removeItem(ADMIN_TOKEN_KEY);
  } catch {
    // Ignore storage restrictions
  }
}

function normalizeApiUrl(url: string): string {
  if (
    url.startsWith('/api/') &&
    !url.startsWith('/api/v1/') &&
    !url.startsWith('/api/docs') &&
    !url.startsWith('/api/openapi.json')
  ) {
    return `/api/v1${url.slice('/api'.length)}`;
  }
  return url;
}

export function resolveApiUrl(url: string): string {
  const resolvedPath = normalizeApiUrl(url);
  return API_BASE_URL ? `${API_BASE_URL}${resolvedPath}` : resolvedPath;
}

export async function apiRequest<T>(
  url: string,
  options: RequestInit = {}
): Promise<T> {
  const resolvedPath = normalizeApiUrl(url);
  const resolvedUrl = resolveApiUrl(url);
  const isAdminEndpoint = resolvedPath.startsWith('/api/v1/admin');
  const token = isAdminEndpoint ? getAdminToken() : getAuthToken();
  const isFormData = options.body instanceof FormData;

  const headers = new Headers(options.headers);
  if (!isFormData && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }
  if (token && !headers.has('Authorization')) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  const res = await fetch(resolvedUrl, {
    credentials: API_BASE_URL ? 'include' : 'same-origin',
    ...options,
    headers,
  });

  const payload = await res.json().catch(() => ({}));
  if (!res.ok) {
    const errCode =
      payload && typeof payload.error === 'object' && payload.error?.code
        ? String(payload.error.code)
        : undefined;
    if (res.status === 401 && (errCode === 'INVALID_TOKEN' || errCode === 'TOKEN_REVOKED')) {
      if (isAdminEndpoint) setAdminToken(null);
      else setAuthToken(null);
    }

    const message =
      (payload && typeof payload.error === 'object' && payload.error?.message) ||
      (typeof payload?.error === 'string' && payload.error) ||
      payload?.message ||
      `Request failed (${res.status})`;

    const details =
      payload && typeof payload.error === 'object' && payload.error?.details
        ? (payload.error.details as Record<string, string>)
        : undefined;

    throw new ApiClientError(String(message), res.status, errCode, details);
  }

  if (payload && typeof payload === 'object' && payload.success === true && 'data' in payload) {
    return payload.data as T;
  }

  return payload as T;
}

export function formatPrice(amount: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatDate(dateStr: string): string {
  return new Date(dateStr).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}
