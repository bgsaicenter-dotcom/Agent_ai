import { apiRequest } from '../../../services/api/client';
import type { ChatProject, DynamicModelInfo } from '../types/chat';

export const CHAT_API_ENDPOINTS = {
  models: '/models',
  conversations: '/conversations',
  conversation: (id: string) => `/conversations/${id}`,
  messages: (id: string) => `/conversations/${id}/messages`,
  cancel: (id: string) => `/conversations/${id}/cancel`,
  regenerate: (msgId: string) => `/messages/${msgId}/regenerate`,
  branch: (msgId: string) => `/messages/${msgId}/branch`,
  conversationConnectors: (id: string) => `/conversations/${id}/connectors`,
  files: '/files',
  file: (id: string) => `/files/${id}`,
  projects: '/projects',
  project: (id: string) => `/projects/${id}`,
} as const;

export const chatApi = {
  listModels: () => apiRequest<DynamicModelInfo[]>(CHAT_API_ENDPOINTS.models),
  listProjects: () => apiRequest<ChatProject[]>(CHAT_API_ENDPOINTS.projects),
  createProject: (payload: { name: string; instructions: string }) =>
    apiRequest<ChatProject>(CHAT_API_ENDPOINTS.projects, { method: 'POST', body: payload }),
  updateProject: (id: string, payload: Partial<ChatProject>) =>
    apiRequest<ChatProject>(CHAT_API_ENDPOINTS.project(id), { method: 'PATCH', body: payload }),
  deleteProject: (id: string) =>
    apiRequest<{ deleted: boolean }>(CHAT_API_ENDPOINTS.project(id), { method: 'DELETE' }),
  uploadFile: (file: File) => {
    const formData = new FormData();
    formData.append('file', file);
    return apiRequest<{ id: string; name: string; status: string }>(CHAT_API_ENDPOINTS.files, {
      method: 'POST',
      body: formData,
    });
  },
  cancelConversation: (id: string) =>
    apiRequest<{ cancelled: boolean }>(CHAT_API_ENDPOINTS.cancel(id), { method: 'POST' }),
  regenerateMessage: (msgId: string) =>
    apiRequest<{ status: string }>(CHAT_API_ENDPOINTS.regenerate(msgId), { method: 'POST' }),
  branchFromMessage: (msgId: string) =>
    apiRequest<{ branchId: string }>(CHAT_API_ENDPOINTS.branch(msgId), { method: 'POST' }),
};
