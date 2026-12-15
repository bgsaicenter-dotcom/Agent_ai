import { useQuery } from '@tanstack/react-query';
import { connectorsApi } from '../features/connectors/services/connectorsApi';
import { useConnectorStore } from '../features/connectors/stores/useConnectorStore';
import { QUERY_KEYS } from '../services/backend/synchronization';
import { useBackendCapabilities } from './useBackendCapabilities';

export function useConnectedAccounts() {
  const { capabilities } = useBackendCapabilities();
  const localAccounts = useConnectorStore((s) => s.accounts);

  const query = useQuery({
    queryKey: QUERY_KEYS.connectedAccounts,
    queryFn: connectorsApi.listAccounts,
    enabled: capabilities.mcp,
    staleTime: 15_000,
  });

  const isLive = capabilities.mcp && Array.isArray(query.data);

  return {
    accounts: isLive ? query.data! : localAccounts,
    isLive,
    isLoading: capabilities.mcp && query.isLoading,
    error: query.error,
    refetch: query.refetch,
  };
}
