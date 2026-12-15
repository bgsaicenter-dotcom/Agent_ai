import { useQuery } from '@tanstack/react-query';
import { connectorsApi } from '../features/connectors/services/connectorsApi';
import type { DiscoveredTool } from '../features/connectors/types/connector';
import { QUERY_KEYS } from '../services/backend/synchronization';
import { useBackendCapabilities } from './useBackendCapabilities';

export function useMCPTools(accountId: string | null, fallbackTools: DiscoveredTool[] = []) {
  const { capabilities } = useBackendCapabilities();

  const query = useQuery({
    queryKey: QUERY_KEYS.connectorTools(accountId ?? 'none'),
    queryFn: () => connectorsApi.discoverTools(accountId!),
    enabled: capabilities.mcp && Boolean(accountId),
    staleTime: 30_000,
  });

  return {
    tools: capabilities.mcp && Array.isArray(query.data) ? query.data : fallbackTools,
    isLoading: capabilities.mcp && Boolean(accountId) && query.isLoading,
    refetch: query.refetch,
  };
}
