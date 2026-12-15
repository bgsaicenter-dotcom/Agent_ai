import { create } from 'zustand';
import type {
  AssistantState,
  ExecutionTrace,
  MicrophonePermissionState,
} from '../types/assistant';

interface AssistantStore {
  state: AssistantState;
  isSessionActive: boolean;
  isMicEnabled: boolean;
  isSpeakerMuted: boolean;
  micPermission: MicrophonePermissionState;
  audioLevel: number;
  selectedLanguage: string;
  selectedModel: string;
  activeConversationId: string | null;
  executionTrace: ExecutionTrace | null;
  isExecutionPanelExpanded: boolean;
  interimTranscript: string;
  lastError: string | null;
  stopVoiceRequestedAt: number;
  startVoiceRequestedAt: number;

  setState: (state: AssistantState) => void;
  setSessionActive: (active: boolean) => void;
  setMicEnabled: (enabled: boolean) => void;
  setSpeakerMuted: (muted: boolean) => void;
  setMicPermission: (perm: MicrophonePermissionState) => void;
  setAudioLevel: (level: number) => void;
  setSelectedLanguage: (lang: string) => void;
  setSelectedModel: (model: string) => void;
  setActiveConversationId: (id: string | null) => void;
  setExecutionTrace: (trace: ExecutionTrace | null) => void;
  setExecutionPanelExpanded: (expanded: boolean) => void;
  setInterimTranscript: (text: string) => void;
  setLastError: (error: string | null) => void;
  requestStopVoice: () => void;
  clearStopVoiceRequest: () => void;
  requestStartVoice: () => void;
  clearStartVoiceRequest: () => void;
}

export const useAssistantStore = create<AssistantStore>((set) => ({
  state: 'ready',
  isSessionActive: false,
  isMicEnabled: true,
  isSpeakerMuted: false,
  micPermission: 'prompt',
  audioLevel: 0,
  selectedLanguage: 'en-US',
  selectedModel: 'gpt-4o-realtime',
  activeConversationId: null,
  executionTrace: null,
  isExecutionPanelExpanded: false,
  interimTranscript: '',
  lastError: null,
  stopVoiceRequestedAt: 0,
  startVoiceRequestedAt: 0,

  setState: (state) => set({ state }),
  setSessionActive: (isSessionActive) => set({ isSessionActive }),
  setMicEnabled: (isMicEnabled) => set({ isMicEnabled }),
  setSpeakerMuted: (isSpeakerMuted) => set({ isSpeakerMuted }),
  setMicPermission: (micPermission) => set({ micPermission }),
  setAudioLevel: (audioLevel) => set({ audioLevel }),
  setSelectedLanguage: (selectedLanguage) => set({ selectedLanguage }),
  setSelectedModel: (selectedModel) => set({ selectedModel }),
  setActiveConversationId: (activeConversationId) => set({ activeConversationId }),
  setExecutionTrace: (executionTrace) => set({ executionTrace }),
  setExecutionPanelExpanded: (isExecutionPanelExpanded) => set({ isExecutionPanelExpanded }),
  setInterimTranscript: (interimTranscript) => set({ interimTranscript }),
  setLastError: (lastError) => set({ lastError }),
  requestStopVoice: () => set({ stopVoiceRequestedAt: Date.now() }),
  clearStopVoiceRequest: () => set({ stopVoiceRequestedAt: 0 }),
  requestStartVoice: () => set({ startVoiceRequestedAt: Date.now() }),
  clearStartVoiceRequest: () => set({ startVoiceRequestedAt: 0 }),
}));
