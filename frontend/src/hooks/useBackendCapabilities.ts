import { useQuery } from '@tanstack/react-query';
import {
  EMPTY_CAPABILITIES,
  fetchBackendCapabilities,
} from '../services/backend/capabilities';
import { QUERY_KEYS } from '../services/backend/synchronization';
import { useBackendHealth } from './useBackendHealth';

export function useBackendCapabilities() {
  const { isOnline } = useBackendHealth();

  const query = useQuery({
    queryKey: QUERY_KEYS.capabilities,
    queryFn: fetchBackendCapabilities,
    enabled: isOnline,
    staleTime: 60_000,
  });

  return {
    capabilities: isOnline && query.data ? query.data : EMPTY_CAPABILITIES,
    isLoading: isOnline && query.isLoading,
  };
}
