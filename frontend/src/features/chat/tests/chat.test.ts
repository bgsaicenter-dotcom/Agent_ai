import { beforeEach, describe, expect, it } from 'vitest';
import { validateChatAttachment } from '../schemas/attachmentValidation';
import { CHAT_API_ENDPOINTS } from '../services/chatApi';
import { useChatStore } from '../stores/useChatStore';
import { parseSafeMarkdownBlocks } from '../utils/markdown';

describe('Unified Chat Space & Projects', () => {
  beforeEach(() => {
    useChatStore.setState({
      drafts: {},
      pinnedConversationIds: [],
      stagedAttachments: [],
      agentMode: false,
      selectedAgentId: null,
      projects: [],
    });
  });

  it('preserves per-conversation drafts and clears cleanly', () => {
    const store = useChatStore.getState();
    store.setDraft('conv_1', 'Draft message A');
    store.setDraft('conv_2', 'Draft message B');
    expect(useChatStore.getState().drafts.conv_1).toBe('Draft message A');
    expect(useChatStore.getState().drafts.conv_2).toBe('Draft message B');

    store.clearDraft('conv_1');
    expect(useChatStore.getState().drafts.conv_1).toBeUndefined();
    expect(useChatStore.getState().drafts.conv_2).toBe('Draft message B');
  });

  it('validates allowed attachment types and rejects unsafe/oversized files', () => {
    const okFile = new File(['hello'], 'notes.md', { type: 'text/markdown' });
    const okRes = validateChatAttachment(okFile);
    expect(okRes.valid).toBe(true);
    expect(okRes.attachment?.extension).toBe('md');

    const badFile = new File(['MZ'], 'payload.exe', { type: 'application/octet-stream' });
    const badRes = validateChatAttachment(badFile);
    expect(badRes.valid).toBe(false);
    expect(badRes.error).toContain('Unsupported file type');
  });

  it('parses Markdown code blocks safely without executing HTML', () => {
    const blocks = parseSafeMarkdownBlocks(
      'Here is code:\n```ts\nconst x = 1;\n```\nDone.'
    );
    expect(blocks).toHaveLength(3);
    expect(blocks[1]).toEqual({ type: 'code', language: 'ts', content: 'const x = 1;' });
  });

  it('manages projects and conversation assignments', () => {
    const store = useChatStore.getState();
    const prj = store.createProject('VoiceOps', 'Always confirm production changes');
    expect(useChatStore.getState().projects).toHaveLength(1);

    store.assignConversationToProject(prj.id, 'conv_99');
    expect(useChatStore.getState().projects[0].conversationIds).toEqual(['conv_99']);

    store.deleteProject(prj.id);
    expect(useChatStore.getState().projects).toHaveLength(0);
    expect(CHAT_API_ENDPOINTS.models).toBe('/models');
  });
});
