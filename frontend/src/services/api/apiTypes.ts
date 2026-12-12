export interface ApiSuccessEnvelope<T> {
  success: true;
  data: T;
  requestId: string;
  apiVersion: string;
}

export interface ApiErrorEnvelope {
  success: false;
  error: {
    code: string;
    message: string;
    details?: Record<string, string>;
  };
  requestId: string;
  apiVersion: string;
}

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
