import { useEffect, useRef } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { getEnvironmentConfig } from '../config/environment';
import { checkBackendHealth } from '../services/backend/health';
import { QUERY_KEYS, syncOnBackendAvailable } from '../services/backend/synchronization';

export function useBackendHealth() {
  const queryClient = useQueryClient();
  const cfg = getEnvironmentConfig();
  const consecutiveFailuresRef = useRef(0);
  const wasOnlineRef = useRef(false);

  const query = useQuery({
    queryKey: QUERY_KEYS.health,
    queryFn: async () => {
      const res = await checkBackendHealth();
      if (res.status === 'ok') {
        consecutiveFailuresRef.current = 0;
      } else {
        consecutiveFailuresRef.current += 1;
      }
      return res;
    },
    enabled: cfg.BACKEND_ENABLED,
    initialData: cfg.BACKEND_ENABLED ? undefined : { status: 'unavailable' as const },
    refetchInterval: () => {
      if (!cfg.BACKEND_ENABLED) return false;
      const failures = consecutiveFailuresRef.current;
      if (failures === 0) return 30_000;
      // Exponential backoff: 5s, 10s, 20s, 40s, capped at 60s
      return Math.min(60_000, 5_000 * Math.pow(2, Math.min(4, failures - 1)));
    },
    refetchOnWindowFocus: cfg.BACKEND_ENABLED,
  });

  const isOnline = cfg.BACKEND_ENABLED && query.data?.status === 'ok';

  useEffect(() => {
    if (isOnline && !wasOnlineRef.current) {
      wasOnlineRef.current = true;
      void syncOnBackendAvailable(queryClient);
    } else if (!isOnline) {
      wasOnlineRef.current = false;
    }
  }, [isOnline, queryClient]);

  return {
    status: query.data?.status ?? 'unavailable',
    isOnline,
    isChecking: query.isFetching,
    retry: () => query.refetch(),
  };
}
