import { useQuery } from '@tanstack/react-query';
import {
  EMPTY_AUTOMATION_CAPABILITIES,
  fetchAutomationCapabilities,
  fetchAutomations,
} from '../services/api/automationsApi';
import { useBackendCapabilities } from './useBackendCapabilities';
import { useBackendHealth } from './useBackendHealth';

export function useBackendAutomations() {
  const { isOnline } = useBackendHealth();
  const { capabilities } = useBackendCapabilities();
  const isAvailable = isOnline && capabilities.automations;

  const capabilitiesQuery = useQuery({
    queryKey: ['automations', 'capabilities'],
    queryFn: fetchAutomationCapabilities,
    enabled: isAvailable,
    staleTime: 60_000,
  });

  const listQuery = useQuery({
    queryKey: ['automations', 'list'],
    queryFn: fetchAutomations,
    enabled: isAvailable,
    staleTime: 30_000,
  });

  return {
    isAvailable,
    automationCapabilities:
      isAvailable && capabilitiesQuery.data
        ? capabilitiesQuery.data
        : EMPTY_AUTOMATION_CAPABILITIES,
    automations: isAvailable && listQuery.data ? listQuery.data : [],
    isLoading: isAvailable && (capabilitiesQuery.isLoading || listQuery.isLoading),
  };
}
