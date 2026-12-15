import { getEnvironmentConfig } from '../../config/environment';
import { ApiClientError, normalizeApiError } from './errors';

export { ApiClientError };

export interface RequestOptions extends Omit<RequestInit, 'body'> {
  body?: unknown;
  timeoutMs?: number;
  retries?: number;
  bypassEnabledCheck?: boolean;
}

/**
 * Centralized typed HTTP client prepared for future FastAPI integration.
 * Supports JSON, FormData uploads, timeouts, cancellation, and safe retries.
 */
export async function apiRequest<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const cfg = getEnvironmentConfig();
  if (!cfg.BACKEND_ENABLED && !options.bypassEnabledCheck) {
    throw new ApiClientError(
      'Backend integration is not enabled. Connect a FastAPI backend to use live server endpoints.',
      503,
      'BACKEND_DISABLED',
      false
    );
  }

  const maxRetries = options.retries ?? (options.method === undefined || options.method === 'GET' ? 1 : 0);
  const isFormData = typeof FormData !== 'undefined' && options.body instanceof FormData;

  for (let attempt = 0; attempt <= maxRetries; attempt += 1) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), options.timeoutMs ?? 12000);

    try {
      const headers: Record<string, string> = {
        ...((options.headers as Record<string, string> | undefined) ?? {}),
      };
      if (!isFormData && options.body !== undefined && !headers['Content-Type']) {
        headers['Content-Type'] = 'application/json';
      }

      const targetUrl = path.startsWith('http') ? path : `${cfg.API_BASE_URL}${path}`;
      const response = await fetch(targetUrl, {
        ...options,
        credentials: 'include',
        headers,
        body: isFormData
          ? (options.body as FormData)
          : options.body !== undefined
            ? JSON.stringify(options.body)
            : undefined,
        signal: options.signal ?? controller.signal,
      });

      if (!response.ok) {
        const retryable = response.status >= 500 || response.status === 429;
        throw new ApiClientError(
          `Request failed with status ${response.status}`,
          response.status,
          response.status === 401 ? 'UNAUTHORIZED' : 'HTTP_ERROR',
          retryable
        );
      }

      return (await response.json()) as T;
    } catch (err) {
      const normalized = normalizeApiError(err);
      if (attempt < maxRetries && normalized.retryable) {
        await new Promise((r) => setTimeout(r, 300 * (attempt + 1)));
        continue;
      }
      throw normalized;
    } finally {
      clearTimeout(timeout);
    }
  }

  throw new ApiClientError('Request failed after retries.', 0, 'RETRY_EXHAUSTED', false);
}
