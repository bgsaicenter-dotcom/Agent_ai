import type { QueryClient } from '@tanstack/react-query';

export const QUERY_KEYS = {
  health: ['backend', 'health'] as const,
  capabilities: ['backend', 'capabilities'] as const,
  connectorCatalogue: ['connectors', 'catalogue'] as const,
  connectedAccounts: ['connectors', 'accounts'] as const,
  connectorTools: (accountId: string) => ['connectors', 'tools', accountId] as const,
  connectorActivity: ['connectors', 'activity'] as const,
  sharedMcpRegistry: ['mcp', 'registry'] as const,
  sharedConnections: ['mcp', 'connections', 'shared'] as const,
  models: ['llm', 'models'] as const,
  agents: ['agents', 'list'] as const,
  conversations: ['conversations', 'list'] as const,
} as const;

export async function syncOnBackendAvailable(queryClient: QueryClient): Promise<void> {
  await Promise.all([
    queryClient.invalidateQueries({ queryKey: QUERY_KEYS.capabilities }),
    queryClient.invalidateQueries({ queryKey: QUERY_KEYS.connectorCatalogue }),
    queryClient.invalidateQueries({ queryKey: QUERY_KEYS.connectedAccounts }),
    queryClient.invalidateQueries({ queryKey: QUERY_KEYS.sharedMcpRegistry }),
    queryClient.invalidateQueries({ queryKey: QUERY_KEYS.sharedConnections }),
    queryClient.invalidateQueries({ queryKey: QUERY_KEYS.models }),
    queryClient.invalidateQueries({ queryKey: QUERY_KEYS.agents }),
    queryClient.invalidateQueries({ queryKey: QUERY_KEYS.conversations }),
  ]);
}

export function clearUserSessionCaches(queryClient: QueryClient): void {
  queryClient.removeQueries({ queryKey: QUERY_KEYS.connectedAccounts });
  queryClient.removeQueries({ queryKey: QUERY_KEYS.connectorActivity });
  queryClient.removeQueries({ queryKey: QUERY_KEYS.sharedMcpRegistry });
  queryClient.removeQueries({ queryKey: QUERY_KEYS.sharedConnections });
  queryClient.removeQueries({ queryKey: QUERY_KEYS.agents });
  queryClient.removeQueries({ queryKey: QUERY_KEYS.conversations });
}
