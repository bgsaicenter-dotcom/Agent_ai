import { apiRequest } from './client';
import type { AppSettings, NotificationSettings } from '../../types/settings';

export const SETTINGS_ENDPOINTS = {
  root: '/settings',
  voiceProviders: '/voice/providers',
  voiceLanguages: '/voice/languages',
  notifications: '/notifications/preferences',
  memory: '/memory',
  permissions: '/permissions',
} as const;

export interface VoiceProviderOption {
  id: string;
  name: string;
  available: boolean;
  supportsStreaming: boolean;
}

export interface VoiceLanguageOption {
  code: string;
  label: string;
  sttSupported: boolean;
  ttsSupported: boolean;
}

export interface UserAccountProfile {
  id: string;
  displayName: string;
  email: string;
  avatarUrl?: string;
}

export const settingsApi = {
  getSettings: () => apiRequest<Partial<AppSettings>>(SETTINGS_ENDPOINTS.root),
  updateSettings: (payload: Partial<AppSettings>) =>
    apiRequest<Partial<AppSettings>>(SETTINGS_ENDPOINTS.root, {
      method: 'PATCH',
      body: payload,
    }),
  listVoiceProviders: () =>
    apiRequest<VoiceProviderOption[]>(SETTINGS_ENDPOINTS.voiceProviders),
  listVoiceLanguages: () =>
    apiRequest<VoiceLanguageOption[]>(SETTINGS_ENDPOINTS.voiceLanguages),
  getNotificationPreferences: () =>
    apiRequest<NotificationSettings>(SETTINGS_ENDPOINTS.notifications),
  updateNotificationPreferences: (payload: Partial<NotificationSettings>) =>
    apiRequest<NotificationSettings>(SETTINGS_ENDPOINTS.notifications, {
      method: 'PATCH',
      body: payload,
    }),
  getMemorySummary: () =>
    apiRequest<{ count: number; items: { id: string; summary: string; updatedAt: string }[] }>(
      SETTINGS_ENDPOINTS.memory
    ),
  clearMemory: () =>
    apiRequest<{ cleared: boolean }>(SETTINGS_ENDPOINTS.memory, { method: 'DELETE' }),
};
