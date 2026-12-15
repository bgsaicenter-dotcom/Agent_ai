import { useQuery } from '@tanstack/react-query';
import { useBackendCapabilities } from '../../../hooks/useBackendCapabilities';
import { QUERY_KEYS } from '../../../services/backend/synchronization';
import { chatApi } from '../services/chatApi';

export function useDynamicModels() {
  const { capabilities } = useBackendCapabilities();

  const query = useQuery({
    queryKey: QUERY_KEYS.models,
    queryFn: chatApi.listModels,
    enabled: capabilities.llm,
    staleTime: 60_000,
  });

  const isLive = capabilities.llm && Array.isArray(query.data);

  return {
    models: isLive ? query.data! : [],
    isLive,
    isLoading: capabilities.llm && query.isLoading,
    error: query.error,
  };
}
