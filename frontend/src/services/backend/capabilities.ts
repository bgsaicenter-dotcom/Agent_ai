import { apiRequest } from '../api/client';

export interface BackendCapabilities {
  apiVersion: string;
  auth: boolean;
  mcp: boolean;
  composio: boolean;
  zapier: boolean;
  agents: boolean;
  llm: boolean;
  stt: boolean;
  tts: boolean;
  memory: boolean;
  knowledgeBase: boolean;
  rag: boolean;
  workflows: boolean;
  automations: boolean;
  activityLogs: boolean;
  websocket: boolean;
}

export const EMPTY_CAPABILITIES: BackendCapabilities = {
  apiVersion: 'v1',
  auth: false,
  mcp: false,
  composio: false,
  zapier: false,
  agents: false,
  llm: false,
  stt: false,
  tts: false,
  memory: false,
  knowledgeBase: false,
  rag: false,
  workflows: false,
  automations: false,
  activityLogs: false,
  websocket: false,
};

export async function fetchBackendCapabilities(): Promise<BackendCapabilities> {
  try {
    const data = await apiRequest<Partial<BackendCapabilities>>('/system/capabilities', {
      timeoutMs: 5000,
      retries: 0,
    });
    return { ...EMPTY_CAPABILITIES, ...data };
  } catch {
    return EMPTY_CAPABILITIES;
  }
}
