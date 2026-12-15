import { create } from 'zustand';
import { generateId } from '../../../utils/format';
import type { ChatAttachment, ChatPreviewItem, ChatProject } from '../types/chat';

interface ChatStore {
  drafts: Record<string, string>;
  pinnedConversationIds: string[];
  stagedAttachments: ChatAttachment[];
  agentMode: boolean;
  selectedAgentId: string | null;
  isVoiceModeOpen: boolean;
  isTemporaryChat: boolean;
  isGenerating: boolean;
  projects: ChatProject[];
  messageFeedback: Record<string, 'like' | 'dislike' | null>;
  activePreview: ChatPreviewItem | null;

  setDraft: (conversationKey: string, text: string) => void;
  clearDraft: (conversationKey: string) => void;
  togglePinConversation: (id: string) => void;
  addAttachment: (att: ChatAttachment) => void;
  removeAttachment: (id: string) => void;
  clearAttachments: () => void;
  setAgentMode: (enabled: boolean) => void;
  setSelectedAgentId: (id: string | null) => void;
  setVoiceModeOpen: (open: boolean) => void;
  setTemporaryChat: (temp: boolean) => void;
  setIsGenerating: (generating: boolean) => void;
  setMessageFeedback: (msgId: string, feedback: 'like' | 'dislike' | null) => void;
  setActivePreview: (preview: ChatPreviewItem | null) => void;
  clearActivePreview: () => void;

  // Projects
  createProject: (name: string, instructions: string) => ChatProject;
  updateProject: (id: string, partial: Partial<ChatProject>) => void;
  deleteProject: (id: string) => void;
  assignConversationToProject: (projectId: string, conversationId: string) => void;
}

export const useChatStore = create<ChatStore>((set) => ({
  drafts: {},
  pinnedConversationIds: [],
  stagedAttachments: [],
  agentMode: false,
  selectedAgentId: null,
  isVoiceModeOpen: false,
  isTemporaryChat: false,
  isGenerating: false,
  projects: [],
  messageFeedback: {},
  activePreview: null,

  setDraft: (conversationKey, text) =>
    set((s) => ({ drafts: { ...s.drafts, [conversationKey]: text } })),

  clearDraft: (conversationKey) =>
    set((s) => {
      const next = { ...s.drafts };
      delete next[conversationKey];
      return { drafts: next };
    }),

  togglePinConversation: (id) =>
    set((s) => ({
      pinnedConversationIds: s.pinnedConversationIds.includes(id)
        ? s.pinnedConversationIds.filter((x) => x !== id)
        : [id, ...s.pinnedConversationIds],
    })),

  addAttachment: (att) =>
    set((s) => ({ stagedAttachments: [...s.stagedAttachments, att] })),

  removeAttachment: (id) =>
    set((s) => {
      const target = s.stagedAttachments.find((a) => a.id === id);
      if (target?.previewUrl) URL.revokeObjectURL(target.previewUrl);
      return { stagedAttachments: s.stagedAttachments.filter((a) => a.id !== id) };
    }),

  clearAttachments: () =>
    set((s) => {
      for (const att of s.stagedAttachments) {
        if (att.previewUrl) URL.revokeObjectURL(att.previewUrl);
      }
      return { stagedAttachments: [] };
    }),

  setAgentMode: (agentMode) => set({ agentMode }),
  setSelectedAgentId: (selectedAgentId) => set({ selectedAgentId }),
  setVoiceModeOpen: (isVoiceModeOpen) => set({ isVoiceModeOpen }),
  setTemporaryChat: (isTemporaryChat) => set({ isTemporaryChat }),
  setIsGenerating: (isGenerating) => set({ isGenerating }),

  setMessageFeedback: (msgId, feedback) =>
    set((s) => ({
      messageFeedback: {
        ...s.messageFeedback,
        [msgId]: s.messageFeedback[msgId] === feedback ? null : feedback,
      },
    })),

  setActivePreview: (activePreview) => set({ activePreview }),

  clearActivePreview: () => set({ activePreview: null }),

  createProject: (name, instructions) => {
    const now = new Date().toISOString();
    const project: ChatProject = {
      id: generateId('prj'),
      name: name.trim(),
      instructions: instructions.trim(),
      conversationIds: [],
      knowledgeDocIds: [],
      connectorSlugs: [],
      archived: false,
      createdAt: now,
      updatedAt: now,
    };
    set((s) => ({ projects: [project, ...s.projects] }));
    return project;
  },

  updateProject: (id, partial) =>
    set((s) => ({
      projects: s.projects.map((p) =>
        p.id === id ? { ...p, ...partial, updatedAt: new Date().toISOString() } : p
      ),
    })),

  deleteProject: (id) =>
    set((s) => ({ projects: s.projects.filter((p) => p.id !== id) })),

  assignConversationToProject: (projectId, conversationId) =>
    set((s) => ({
      projects: s.projects.map((p) => {
        const filtered = p.conversationIds.filter((cid) => cid !== conversationId);
        if (p.id === projectId) {
          return { ...p, conversationIds: [conversationId, ...filtered] };
        }
        return { ...p, conversationIds: filtered };
      }),
    })),
}));
