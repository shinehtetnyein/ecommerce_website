import axios, { AxiosError, AxiosHeaders, type AxiosRequestConfig } from 'axios';
import {
  getAdminToken,
  getAuthToken,
  setAdminToken,
  setAuthToken,
} from '../storage/tokenStorage';
import { ApiClientError } from './apiTypes';

const API_BASE_URL =
  typeof import.meta.env.VITE_API_BASE_URL === 'string'
    ? import.meta.env.VITE_API_BASE_URL.trim().replace(/\/+$/, '')
    : '';

export function normalizeApiUrl(url: string): string {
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

export const axiosInstance = axios.create({
  baseURL: API_BASE_URL || undefined,
  withCredentials: true,
  timeout: 30000,
});

axiosInstance.interceptors.request.use((config) => {
  const rawUrl = config.url ?? '';
  const normalizedPath = normalizeApiUrl(rawUrl);
  config.url = normalizedPath;

  const isAdminEndpoint = normalizedPath.startsWith('/api/v1/admin');
  const token = isAdminEndpoint ? getAdminToken() : getAuthToken();
  const isFormData = config.data instanceof FormData;

  const headers = AxiosHeaders.from(config.headers);
  if (isFormData) {
    headers.delete('Content-Type');
  } else if (!headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }
  if (token && !headers.has('Authorization')) {
    headers.set('Authorization', `Bearer ${token}`);
  }
  config.headers = headers;
  return config;
});

axiosInstance.interceptors.response.use(
  (response) => response,
  (error: unknown) => {
    if (axios.isCancel(error)) {
      return Promise.reject(new DOMException('The request was aborted.', 'AbortError'));
    }

    if (error instanceof AxiosError) {
      const status = error.response?.status ?? 0;
      const payload = (error.response?.data ?? {}) as {
        error?: { code?: string; message?: string; details?: Record<string, string> } | string;
        message?: string;
      };
      const requestUrl = normalizeApiUrl(error.config?.url ?? '');
      const isAdminEndpoint = requestUrl.startsWith('/api/v1/admin');

      const errCode =
        payload && typeof payload.error === 'object' && payload.error?.code
          ? String(payload.error.code)
          : undefined;

      if (status === 401 && (errCode === 'INVALID_TOKEN' || errCode === 'TOKEN_REVOKED')) {
        if (isAdminEndpoint) setAdminToken(null);
        else setAuthToken(null);
      }

      const message =
        (payload && typeof payload.error === 'object' && payload.error?.message) ||
        (typeof payload?.error === 'string' && payload.error) ||
        payload?.message ||
        error.message ||
        `Request failed (${status})`;

      const details =
        payload && typeof payload.error === 'object' && payload.error?.details
          ? payload.error.details
          : undefined;

      return Promise.reject(new ApiClientError(String(message), status, errCode, details));
    }

    return Promise.reject(error);
  }
);

export function unwrapEnvelope<T>(payload: unknown): T {
  if (
    payload &&
    typeof payload === 'object' &&
    'success' in payload &&
    (payload as { success?: unknown }).success === true &&
    'data' in payload
  ) {
    return (payload as { data: T }).data;
  }
  return payload as T;
}

export async function apiRequest<T>(
  url: string,
  options: RequestInit = {}
): Promise<T> {
  const isFormData = options.body instanceof FormData;
  let data: unknown = options.body;
  if (typeof options.body === 'string' && !isFormData) {
    try {
      data = JSON.parse(options.body);
    } catch {
      data = options.body;
    }
  }

  const headers: Record<string, string> = {};
  if (options.headers) {
    new Headers(options.headers).forEach((value, key) => {
      headers[key] = value;
    });
  }

  const config: AxiosRequestConfig = {
    url,
    method: (options.method || 'GET') as AxiosRequestConfig['method'],
    data,
    headers,
    signal: options.signal ?? undefined,
  };

  const response = await axiosInstance.request(config);
  return unwrapEnvelope<T>(response.data);
}

export { ApiClientError, getAdminToken, getAuthToken, setAdminToken, setAuthToken };
