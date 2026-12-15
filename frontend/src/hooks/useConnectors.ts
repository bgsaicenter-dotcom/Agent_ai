import { useQuery } from '@tanstack/react-query';
import { connectorsApi } from '../features/connectors/services/connectorsApi';
import { useConnectorStore } from '../features/connectors/stores/useConnectorStore';
import { QUERY_KEYS } from '../services/backend/synchronization';
import { useBackendCapabilities } from './useBackendCapabilities';

/**
 * Dynamically fetches the connector catalogue from backend when MCP is active,
 * and reconciles cleanly with reference templates when backend is offline.
 */
export function useConnectors() {
  const { capabilities } = useBackendCapabilities();
  const localCatalogue = useConnectorStore((s) => s.catalogue);

  const query = useQuery({
    queryKey: QUERY_KEYS.connectorCatalogue,
    queryFn: connectorsApi.getCatalogue,
    enabled: capabilities.mcp,
    staleTime: 60_000,
  });

  const isLive = capabilities.mcp && Array.isArray(query.data);

  return {
    catalogue: isLive ? query.data! : localCatalogue,
    isLive,
    isLoading: capabilities.mcp && query.isLoading,
    error: query.error,
    refetch: query.refetch,
  };
}
