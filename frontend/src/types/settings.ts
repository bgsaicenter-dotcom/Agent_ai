export type ThemeMode = 'light' | 'dark' | 'system';
export type TextSize = 'small' | 'medium' | 'large';
export type ConversationDensity = 'comfortable' | 'compact';
export type DefaultAssistantMode = 'chat' | 'voice';
export type DefaultStartupPage = '/' | '/connectors' | '/agents' | '/workspaces';

export interface GeneralSettings {
  displayName: string;
  theme: ThemeMode;
  language: string;
  responseLanguage: string;
  defaultAssistantMode: DefaultAssistantMode;
  defaultStartupPage: DefaultStartupPage;
  timezone: string;
  dateTimeFormat: '12h' | '24h';
  desktopNotifications: boolean;
  soundEffects: boolean;
}

export interface AppearanceSettings {
  textSize: TextSize;
  conversationDensity: ConversationDensity;
  sidebarCollapsedByDefault: boolean;
  reducedMotion: boolean;
}

export interface VoiceSettings {
  voiceProvider:
    | 'browser_speech'
    | 'zonos3_mini'
    | 'elevenlabs_backend'
    | 'openai_realtime'
    | 'google_tts';
  voiceId: string;
  speakingSpeed: number;
  selectedMicId: string;
  selectedSpeakerId: string;
  autoVoiceDetection: boolean;
  autoLanguageDetection: boolean;
  quietVoiceEnhancement: boolean;
  inputGainBoost: number;
  interruptionSensitivity: number;
  automaticGainControl: boolean;
  noiseSuppression: boolean;
  echoCancellation: boolean;
  interactionMode: 'continuous' | 'push_to_talk';
  saveAudioRecordings: boolean;
}

export interface AIModelSettings {
  provider: string;
  model: string;
  temperature: number;
  maxResponseTokens: number;
  contextWindowMode: 'balanced' | 'extended' | 'minimal';
  timeoutSeconds: number;
  maxRetries: number;
  reasoningEffort: 'low' | 'medium' | 'high';
}

export interface MemorySettings {
  saveConversationHistory: boolean;
  memoryEnabled: boolean;
  customInstructions: string;
  retentionDays: number;
}

export interface NotificationSettings {
  agentTaskCompleted: boolean;
  connectorAuthExpired: boolean;
  connectorConnectionFailed: boolean;
  approvalRequested: boolean;
  workflowCompleted: boolean;
  deploymentCompleted: boolean;
  deploymentFailed: boolean;
  infrastructureAlerts: boolean;
}

export interface SecuritySettings {
  sessionTimeoutMinutes: number;
  requireApprovalForSensitiveTools: boolean;
  strictCredentialRedaction: boolean;
  manualProductionDeployApproval: boolean;
}

export interface PrivacySettings {
  audioRetentionDays: number;
  documentRetentionDays: number;
}

export interface AppSettings {
  general: GeneralSettings;
  appearance: AppearanceSettings;
  voice: VoiceSettings;
  aiModel: AIModelSettings;
  memory: MemorySettings;
  notifications: NotificationSettings;
  security: SecuritySettings;
  privacy: PrivacySettings;
  showDeveloperSettings: boolean;
}
