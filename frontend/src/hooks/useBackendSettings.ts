import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { settingsApi } from '../services/api/settingsApi';
import type { AppSettings } from '../types/settings';
import { useBackendCapabilities } from './useBackendCapabilities';
import { useBackendHealth } from './useBackendHealth';

export const SETTINGS_QUERY_KEYS = {
  remoteSettings: ['settings', 'remote'] as const,
  voiceProviders: ['voice', 'providers'] as const,
  voiceLanguages: ['voice', 'languages'] as const,
  memory: ['memory', 'summary'] as const,
} as const;

export function useBackendSettings() {
  const { isOnline } = useBackendHealth();
  const { capabilities } = useBackendCapabilities();
  const queryClient = useQueryClient();

  const settingsQuery = useQuery({
    queryKey: SETTINGS_QUERY_KEYS.remoteSettings,
    queryFn: settingsApi.getSettings,
    enabled: isOnline,
    staleTime: 60_000,
  });

  const voiceProvidersQuery = useQuery({
    queryKey: SETTINGS_QUERY_KEYS.voiceProviders,
    queryFn: settingsApi.listVoiceProviders,
    enabled: isOnline && (capabilities.stt || capabilities.tts),
    staleTime: 60_000,
  });

  const voiceLanguagesQuery = useQuery({
    queryKey: SETTINGS_QUERY_KEYS.voiceLanguages,
    queryFn: settingsApi.listVoiceLanguages,
    enabled: isOnline && capabilities.stt,
    staleTime: 60_000,
  });

  const memoryQuery = useQuery({
    queryKey: SETTINGS_QUERY_KEYS.memory,
    queryFn: settingsApi.getMemorySummary,
    enabled: isOnline && capabilities.memory,
    staleTime: 30_000,
  });

  const saveRemoteMutation = useMutation({
    mutationFn: (payload: Partial<AppSettings>) => settingsApi.updateSettings(payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: SETTINGS_QUERY_KEYS.remoteSettings });
    },
  });

  return {
    isOnline,
    remoteSettings: settingsQuery.data ?? null,
    voiceProviders: voiceProvidersQuery.data ?? [],
    voiceLanguages: voiceLanguagesQuery.data ?? [],
    memorySummary: memoryQuery.data ?? null,
    saveRemoteSettings: saveRemoteMutation.mutateAsync,
    isSavingRemote: saveRemoteMutation.isPending,
    remoteSaveSuccess: saveRemoteMutation.isSuccess,
  };
}
