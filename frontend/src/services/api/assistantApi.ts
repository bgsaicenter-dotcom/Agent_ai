import { apiRequest } from './client';
import { API_ENDPOINTS } from './endpoints';
import type { ChatPreviewItem } from '../../features/chat/types/chat';
import type { ExecutionTrace } from '../../types/assistant';

export interface AssistantTurnRequest {
  conversationId: string;
  message: string;
  inputMode: 'voice' | 'text';
  language: string;
  model: string;
  agentMode: boolean;
  selectedAgentId?: string | null;
  allowedConnectors?: string[];
  attachments?: string[];
}

export type VoiceControlAction =
  | 'cancel_active_audio_and_generation'
  | 'replay_last_assistant_response'
  | 'disable_audio_output';

export interface AssistantTurnResponse {
  messageId: string;
  reply: string;
  detectedLanguage?: string;
  intent?: string;
  pipeline?: string;
  controlAction?: VoiceControlAction;
  executionTrace?: ExecutionTrace;
  preview?: ChatPreviewItem;
  ttsAudioUrl?: string;
}

export const assistantApi = {
  sendTurn: (payload: AssistantTurnRequest) =>
    apiRequest<AssistantTurnResponse>(API_ENDPOINTS.assistant.turn, {
      method: 'POST',
      body: payload,
      timeoutMs: 45_000,
    }),

  interrupt: (conversationId: string) =>
    apiRequest<{ interrupted: boolean }>(API_ENDPOINTS.assistant.interrupt, {
      method: 'POST',
      body: { conversationId },
    }),
};
