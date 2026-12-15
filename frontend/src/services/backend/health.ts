import { getEnvironmentConfig } from '../../config/environment';
import { apiRequest } from '../api/client';

export interface BackendHealthResponse {
  status: 'ok' | 'degraded' | 'unavailable';
  environment?: string;
  version?: string;
  database_configured?: boolean;
  redis_configured?: boolean;
  timestamp?: string;
}

export async function checkBackendHealth(): Promise<BackendHealthResponse> {
  const cfg = getEnvironmentConfig();
  if (!cfg.BACKEND_ENABLED) {
    return { status: 'unavailable' };
  }

  try {
    const res = await apiRequest<BackendHealthResponse>(cfg.BACKEND_HEALTH_URL, {
      timeoutMs: 4000,
      retries: 0,
      bypassEnabledCheck: true,
    });
    if (!res || typeof res.status !== 'string') {
      return { status: 'degraded' };
    }
    return res;
  } catch {
    // Silent fallback — never spam console errors when backend is offline
    return { status: 'unavailable' };
  }
}
