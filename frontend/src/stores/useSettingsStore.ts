import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { AppSettings, ThemeMode } from '../types/settings';

interface SettingsStore extends AppSettings {
  setTheme: (theme: ThemeMode) => void;
  updateGeneral: (partial: Partial<AppSettings['general']>) => void;
  updateAppearance: (partial: Partial<AppSettings['appearance']>) => void;
  updateVoice: (partial: Partial<AppSettings['voice']>) => void;
  updateAIModel: (partial: Partial<AppSettings['aiModel']>) => void;
  updateMemory: (partial: Partial<AppSettings['memory']>) => void;
  updateNotifications: (partial: Partial<AppSettings['notifications']>) => void;
  updateSecurity: (partial: Partial<AppSettings['security']>) => void;
  updatePrivacy: (partial: Partial<AppSettings['privacy']>) => void;
  setShowDeveloperSettings: (show: boolean) => void;
  resetDefaults: () => void;
}

function detectSystemTimeFormat(): '12h' | '24h' {
  if (typeof Intl === 'undefined') return '12h';
  try {
    const cycle = Intl.DateTimeFormat(undefined, { hour: 'numeric' }).resolvedOptions().hourCycle;
    return cycle === 'h23' || cycle === 'h24' ? '24h' : '12h';
  } catch {
    return '12h';
  }
}

export const DEFAULT_SETTINGS: AppSettings = {
  general: {
    displayName: 'Workspace User',
    theme: 'light',
    language: 'en-US',
    responseLanguage: 'auto',
    defaultAssistantMode: 'chat',
    defaultStartupPage: '/',
    timezone:
      typeof Intl !== 'undefined'
        ? Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC'
        : 'UTC',
    dateTimeFormat: detectSystemTimeFormat(),
    desktopNotifications: false,
    soundEffects: true,
  },
  appearance: {
    textSize: 'medium',
    conversationDensity: 'comfortable',
    sidebarCollapsedByDefault: false,
    reducedMotion: false,
  },
  voice: {
    voiceProvider: 'browser_speech',
    voiceId: 'default',
    speakingSpeed: 1.0,
    selectedMicId: 'default',
    selectedSpeakerId: 'default',
    autoVoiceDetection: true,
    autoLanguageDetection: true,
    quietVoiceEnhancement: false,
    inputGainBoost: 1.8,
    interruptionSensitivity: 0.65,
    automaticGainControl: true,
    noiseSuppression: true,
    echoCancellation: true,
    interactionMode: 'continuous',
    saveAudioRecordings: false,
  },
  aiModel: {
    provider: 'backend-configured',
    model: '',
    temperature: 0.4,
    maxResponseTokens: 2048,
    contextWindowMode: 'balanced',
    timeoutSeconds: 45,
    maxRetries: 2,
    reasoningEffort: 'medium',
  },
  memory: {
    saveConversationHistory: true,
    memoryEnabled: true,
    customInstructions: '',
    retentionDays: 30,
  },
  notifications: {
    agentTaskCompleted: true,
    connectorAuthExpired: true,
    connectorConnectionFailed: true,
    approvalRequested: true,
    workflowCompleted: true,
    deploymentCompleted: true,
    deploymentFailed: true,
    infrastructureAlerts: true,
  },
  security: {
    sessionTimeoutMinutes: 60,
    requireApprovalForSensitiveTools: true,
    strictCredentialRedaction: true,
    manualProductionDeployApproval: true,
  },
  privacy: {
    audioRetentionDays: 0,
    documentRetentionDays: 30,
  },
  showDeveloperSettings: false,
};

export function applyThemeToDocument(theme: ThemeMode): void {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  const prefersDark =
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-color-scheme: dark)').matches;
  const isDark = theme === 'dark' || (theme === 'system' && prefersDark);
  root.classList.toggle('dark', isDark);
}

export function applyAppearanceToDocument(appearance: AppSettings['appearance']): void {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  root.classList.toggle('reduce-motion', appearance.reducedMotion);
  root.dataset.textSize = appearance.textSize;
  root.style.fontSize =
    appearance.textSize === 'small'
      ? '14px'
      : appearance.textSize === 'large'
      ? '17px'
      : '16px';
}

export const useSettingsStore = create<SettingsStore>()(
  persist(
    (set) => ({
      ...DEFAULT_SETTINGS,
      setTheme: (theme) => {
        applyThemeToDocument(theme);
        set((state) => ({ general: { ...state.general, theme } }));
      },
      updateGeneral: (partial) =>
        set((state) => {
          const next = { ...state.general, ...partial };
          if (partial.theme) applyThemeToDocument(partial.theme);
          return { general: next };
        }),
      updateAppearance: (partial) =>
        set((state) => {
          const next = { ...state.appearance, ...partial };
          applyAppearanceToDocument(next);
          return { appearance: next };
        }),
      updateVoice: (partial) =>
        set((state) => ({ voice: { ...state.voice, ...partial } })),
      updateAIModel: (partial) =>
        set((state) => ({ aiModel: { ...state.aiModel, ...partial } })),
      updateMemory: (partial) =>
        set((state) => ({ memory: { ...state.memory, ...partial } })),
      updateNotifications: (partial) =>
        set((state) => ({ notifications: { ...state.notifications, ...partial } })),
      updateSecurity: (partial) =>
        set((state) => ({ security: { ...state.security, ...partial } })),
      updatePrivacy: (partial) =>
        set((state) => ({ privacy: { ...state.privacy, ...partial } })),
      setShowDeveloperSettings: (showDeveloperSettings) => set({ showDeveloperSettings }),
      resetDefaults: () => {
        applyThemeToDocument(DEFAULT_SETTINGS.general.theme);
        applyAppearanceToDocument(DEFAULT_SETTINGS.appearance);
        set(DEFAULT_SETTINGS);
      },
    }),
    {
      name: 'aether_ui_preferences',
      onRehydrateStorage: () => (state) => {
        if (state?.general?.theme) {
          applyThemeToDocument(state.general.theme);
        }
        if (state?.appearance) {
          applyAppearanceToDocument(state.appearance);
        }
      },
    }
  )
);
