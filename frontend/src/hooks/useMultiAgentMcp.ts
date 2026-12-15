import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useConnectorStore } from '../features/connectors/stores/useConnectorStore';
import { fetchSharedCapabilityInventory } from '../services/api/orchestrationApi';
import { QUERY_KEYS } from '../services/backend/synchronization';
import { buildSharedCapabilityInventory } from '../services/mcp/connectionManager';
import { useBackendCapabilities } from './useBackendCapabilities';
import { useBackendHealth } from './useBackendHealth';

/**
 * Single centralized Multi-Agent MCP hook.
 * Combines live backend MCP registry discovery (when online) with authorized
 * connector accounts in useConnectorStore — zero duplicate connections or registries.
 */
export function useMultiAgentMcp() {
  const { isOnline } = useBackendHealth();
  const { capabilities } = useBackendCapabilities();
  const accounts = useConnectorStore((s) => s.accounts);

  const remoteEnabled = isOnline && capabilities.mcp;

  const registryQuery = useQuery({
    queryKey: QUERY_KEYS.sharedMcpRegistry,
    queryFn: fetchSharedCapabilityInventory,
    enabled: remoteEnabled,
    staleTime: 30_000,
  });

  const localInventory = useMemo(
    () => buildSharedCapabilityInventory(accounts),
    [accounts]
  );

  const inventory = remoteEnabled && registryQuery.data ? registryQuery.data : localInventory;
  const activeConnections = useMemo(
    () => inventory.connections.filter((c) => c.state === 'connected'),
    [inventory.connections]
  );

  return {
    isBackendSynced: remoteEnabled && Boolean(registryQuery.data),
    isLoading: remoteEnabled && registryQuery.isLoading,
    inventory,
    activeConnections,
    totalTools: inventory.tools.length,
    totalResources: inventory.resources.length,
    totalPrompts: inventory.prompts.length,
  };
}
