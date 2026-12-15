export class ApiClientError extends Error {
  status: number;
  code: string;
  retryable: boolean;

  constructor(
    message: string,
    status = 0,
    code = 'BACKEND_UNAVAILABLE',
    retryable = false
  ) {
    super(message);
    this.name = 'ApiClientError';
    this.status = status;
    this.code = code;
    this.retryable = retryable;
  }
}

export function normalizeApiError(err: unknown): ApiClientError {
  if (err instanceof ApiClientError) return err;
  if (err instanceof DOMException && err.name === 'AbortError') {
    return new ApiClientError('Request timed out.', 408, 'TIMEOUT', true);
  }
  if (err instanceof Error) {
    return new ApiClientError(err.message, 0, 'NETWORK_ERROR', true);
  }
  return new ApiClientError('Unexpected network error.', 0, 'UNKNOWN_ERROR', false);
}
