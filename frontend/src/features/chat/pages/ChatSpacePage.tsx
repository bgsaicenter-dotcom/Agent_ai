import { useEffect, useRef, useState } from 'react';
import { Download, EyeOff, Headphones, Pin, Plus } from 'lucide-react';
import { Badge } from '../../../components/ui/Badge';
import { Button } from '../../../components/ui/Button';
import { ExecutionPanel } from '../../../components/voice/ExecutionPanel';
import { useBackendHealth } from '../../../hooks/useBackendHealth';
import { useVoiceSession } from '../../../hooks/useVoiceSession';
import { assistantApi, type VoiceControlAction } from '../../../services/api/assistantApi';
import {
  loadRealtimeIntentDataset,
  resolveRealtimeIntent,
} from '../../../services/nlp/realtimeIntentEngine';
import { useAuthStore } from '../../../stores/useAuthStore';
import { useAppDataStore } from '../../../stores/useAppDataStore';
import { useAssistantStore } from '../../../stores/useAssistantStore';
import { useSettingsStore } from '../../../stores/useSettingsStore';
import { generateId } from '../../../utils/format';
import { useConnectorStore } from '../../connectors/stores/useConnectorStore';
import { ApprovalCard } from '../components/ApprovalCard';
import { AssistantMessage } from '../components/AssistantMessage';
import { ChatWelcome } from '../components/ChatWelcome';
import { CommandPreviewPanel } from '../components/CommandPreviewPanel';
import { MessageComposer } from '../components/MessageComposer';
import { UserMessage } from '../components/UserMessage';
import { VoiceMode } from '../components/VoiceMode';
import { useChatStore } from '../stores/useChatStore';

export function ChatSpacePage() {
  const {
    conversations,
    createConversation,
    appendMessageToConversation,
    logActivity,
  } = useAppDataStore();
  const {
    activeConversationId,
    selectedModel,
    selectedLanguage,
    executionTrace,
    isExecutionPanelExpanded,
    isSpeakerMuted,
    setActiveConversationId,
    setExecutionPanelExpanded,
    setExecutionTrace,
    setSpeakerMuted,
    setState: setAssistantState,
  } = useAssistantStore();
  const {
    pinnedConversationIds,
    stagedAttachments,
    agentMode,
    selectedAgentId,
    isVoiceModeOpen,
    isTemporaryChat,
    activePreview,
    setDraft,
    clearDraft,
    clearAttachments,
    togglePinConversation,
    setVoiceModeOpen,
    setTemporaryChat,
    setIsGenerating,
    setActivePreview,
    clearActivePreview,
  } = useChatStore();
  const { accounts, approvals, resolveApproval } = useConnectorStore();
  const { isOnline } = useBackendHealth();
  const [basicListenMode, setBasicListenMode] = useState(false);
  const authUser = useAuthStore((s) => s.user);
  const displayName = useSettingsStore((s) => s.general.displayName);
  const timezone = useSettingsStore((s) => s.general.timezone);
  const speakingSpeed = useSettingsStore((s) => s.voice.speakingSpeed);
  const interactionMode = useSettingsStore((s) => s.voice.interactionMode);

  const bottomRef = useRef<HTMLDivElement | null>(null);
  const handleVoiceSendRef = useRef<(spoken: string) => void>(() => undefined);
  const lastVoiceSubmitRef = useRef<{ text: string; at: number }>({ text: '', at: 0 });
  const activeAudioRef = useRef<HTMLAudioElement | null>(null);
  const activeConversation = conversations.find((c) => c.id === activeConversationId) ?? null;
  const conversationKey = activeConversation?.id ?? 'new';

  const voiceSession = useVoiceSession({
    onFinalTranscript: (spoken) => {
      if (interactionMode === 'continuous') {
        handleVoiceSendRef.current(spoken);
        return;
      }
      const chatStore = useChatStore.getState();
      const prev = chatStore.drafts[conversationKey] ?? '';
      chatStore.setDraft(conversationKey, prev ? `${prev} ${spoken}` : spoken);
    },
  });
  const isPinned = activeConversation ? pinnedConversationIds.includes(activeConversation.id) : false;

  useEffect(() => {
    void loadRealtimeIntentDataset();
  }, []);

  useEffect(() => {
    if (activeConversation && activeConversation.messages.length > 0) {
      bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [activeConversation]);

  const handleNewChat = () => {
    setActiveConversationId(null);
    clearActivePreview();
  };

  const stopAllVoiceAudio = () => {
    if (activeAudioRef.current) {
      activeAudioRef.current.pause();
      activeAudioRef.current.currentTime = 0;
      activeAudioRef.current = null;
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
  };

  const speakReply = (replyText: string, lang: string, ttsAudioUrl?: string) => {
    const shouldSpeak =
      !isSpeakerMuted &&
      (isVoiceModeOpen || useAssistantStore.getState().isSessionActive);
    if (!shouldSpeak || !replyText.trim()) {
      setAssistantState(useAssistantStore.getState().isSessionActive ? 'listening' : 'ready');
      return;
    }

    stopAllVoiceAudio();

    if (ttsAudioUrl && typeof Audio !== 'undefined') {
      setAssistantState('speaking');
      const audio = new Audio(ttsAudioUrl);
      activeAudioRef.current = audio;
      audio.playbackRate = speakingSpeed;
      audio.onended = () => {
        activeAudioRef.current = null;
        setAssistantState(useAssistantStore.getState().isSessionActive ? 'listening' : 'ready');
      };
      audio.onerror = () => {
        activeAudioRef.current = null;
        setAssistantState(useAssistantStore.getState().isSessionActive ? 'listening' : 'ready');
      };
      void audio.play().catch(() => {
        activeAudioRef.current = null;
        setAssistantState(useAssistantStore.getState().isSessionActive ? 'listening' : 'ready');
      });
      return;
    }

    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      const utterance = new SpeechSynthesisUtterance(replyText);
      utterance.rate = speakingSpeed;
      const targetLang = lang && lang !== 'auto' ? lang : navigator.language || 'en-US';
      utterance.lang = targetLang;
      const voices = window.speechSynthesis.getVoices();
      const matchedVoice =
        voices.find((v) => v.lang.toLowerCase() === targetLang.toLowerCase()) ??
        voices.find((v) => v.lang.toLowerCase().startsWith(targetLang.split('-')[0].toLowerCase()));
      if (matchedVoice) {
        utterance.voice = matchedVoice;
      }
      setAssistantState('speaking');
      utterance.onend = () => {
        setAssistantState(useAssistantStore.getState().isSessionActive ? 'listening' : 'ready');
      };
      utterance.onerror = () => {
        setAssistantState(useAssistantStore.getState().isSessionActive ? 'listening' : 'ready');
      };
      window.speechSynthesis.speak(utterance);
      return;
    }

    setAssistantState(useAssistantStore.getState().isSessionActive ? 'listening' : 'ready');
  };

  const executeVoiceControl = (action: VoiceControlAction, convId: string | null) => {
    if (action === 'cancel_active_audio_and_generation') {
      stopAllVoiceAudio();
      setIsGenerating(false);
      setAssistantState(useAssistantStore.getState().isSessionActive ? 'listening' : 'ready');
    } else if (action === 'disable_audio_output') {
      stopAllVoiceAudio();
      setSpeakerMuted(true);
    } else if (action === 'replay_last_assistant_response' && convId) {
      const conv = useAppDataStore.getState().conversations.find((c) => c.id === convId);
      const lastAssistant = [...(conv?.messages ?? [])]
        .reverse()
        .find((m) => m.role === 'assistant');
      if (lastAssistant) {
        speakReply(lastAssistant.content, selectedLanguage);
      }
    }
  };

  const handleSend = async (text: string, inputMode: 'text' | 'voice' = 'text') => {
    const trimmed = text.trim();
    if (inputMode === 'voice' && trimmed) {
      const normKey = trimmed.toLowerCase();
      const now = Date.now();
      if (
        normKey === lastVoiceSubmitRef.current.text &&
        now - lastVoiceSubmitRef.current.at < 3500
      ) {
        return;
      }
      lastVoiceSubmitRef.current = { text: normKey, at: now };
    }

    const attachmentSummary =
      stagedAttachments.length > 0
        ? `\n\n[Attached: ${stagedAttachments.map((a) => a.name).join(', ')}]`
        : '';
    const fullContent = `${text}${attachmentSummary}`.trim();
    if (!fullContent) return;

    let targetId = activeConversationId;
    if (!targetId) {
      const title = text.slice(0, 42) || stagedAttachments[0]?.name || 'New Chat';
      const conv = createConversation(selectedModel, selectedLanguage, title);
      targetId = conv.id;
      setActiveConversationId(conv.id);
    }

    if (inputMode === 'voice' && useAssistantStore.getState().isSessionActive && !isVoiceModeOpen) {
      setVoiceModeOpen(true);
    }

    appendMessageToConversation(targetId, {
      id: generateId('msg'),
      role: 'user',
      content: fullContent,
      timestamp: new Date().toISOString(),
      inputMode,
      status: 'completed',
    });

    logActivity(
      'user_activity',
      'info',
      'User',
      inputMode === 'voice' ? 'voice.command_sent' : 'chat.message_sent',
      inputMode === 'voice' ? 'Sent voice command in Chat & Voice' : 'Sent message in Chat Space'
    );

    const activeConnectors = accounts
      .filter((a) => a.enabled && a.conversationEnabled)
      .map((a) => a.connectorName);

    setActivePreview({
      id: generateId('prev'),
      title: text.slice(0, 48) || stagedAttachments[0]?.name || 'Command Preview',
      kind: 'command',
      content: text || fullContent,
      status: isOnline ? 'Processing' : 'Awaiting Backend',
      attachments: stagedAttachments.map((a) => a.name),
      connectors: activeConnectors,
      timestamp: new Date().toISOString(),
    });
    clearDraft(conversationKey);
    clearAttachments();

    if (!isOnline || basicListenMode) {
      await loadRealtimeIntentDataset();
      const existingConv = useAppDataStore
        .getState()
        .conversations.find((c) => c.id === targetId);
      const priorMsgs = existingConv?.messages ?? [];
      const lastAssistantMsg = [...priorMsgs]
        .reverse()
        .find((m) => m.role === 'assistant')?.content;
      const prevUserMsgs = priorMsgs.filter((m) => m.role === 'user');
      const lastUserQuestion =
        prevUserMsgs.length >= 2 ? prevUserMsgs[prevUserMsgs.length - 2].content : undefined;
      const assistantState = useAssistantStore.getState();

      const resolved = resolveRealtimeIntent(text || fullContent, {
        lastUserQuestion,
        lastAssistantReply: lastAssistantMsg,
        userDisplayName: authUser?.displayName || displayName,
        userEmail: authUser?.email,
        language: selectedLanguage,
        timezone,
        isBackendOnline: isOnline,
        hasModelConfigured: Boolean(selectedModel && selectedModel !== 'auto'),
        configuredModelName: selectedModel !== 'auto' ? selectedModel : undefined,
        agentMode,
        activeConnectors: basicListenMode ? [] : activeConnectors,
        isMicEnabled: assistantState.isMicEnabled,
        isSessionActive: assistantState.isSessionActive,
      });

      if (resolved.controlAction) {
        executeVoiceControl(resolved.controlAction, targetId);
        return;
      }

      appendMessageToConversation(targetId, {
        id: generateId('msg'),
        role: 'assistant',
        content: resolved.reply,
        timestamp: new Date().toISOString(),
        inputMode: 'text',
        status: 'completed',
      });

      setActivePreview({
        id: generateId('prev'),
        title: text.slice(0, 48) || 'Live Response',
        kind: 'document',
        content: resolved.reply,
        status: `${resolved.category}: ${resolved.intentId}`,
        connectors: basicListenMode ? [] : activeConnectors,
        timestamp: new Date().toISOString(),
      });

      if (
        basicListenMode ||
        inputMode === 'voice' ||
        isVoiceModeOpen ||
        useAssistantStore.getState().isSessionActive
      ) {
        speakReply(resolved.reply, selectedLanguage);
      }
      return;
    }

    setIsGenerating(true);
    setAssistantState('processing');
    void assistantApi
      .sendTurn({
        conversationId: targetId,
        message: fullContent,
        inputMode,
        language: selectedLanguage,
        model: selectedModel,
        agentMode,
        selectedAgentId,
        allowedConnectors: accounts
          .filter((a) => a.enabled && a.conversationEnabled)
          .map((a) => a.connectorSlug),
        attachments: stagedAttachments.map((a) => a.name),
      })
      .then((res) => {
        if (res.controlAction) {
          executeVoiceControl(res.controlAction, targetId);
          return;
        }
        appendMessageToConversation(targetId, {
          id: res.messageId || generateId('msg'),
          role: 'assistant',
          content: res.reply,
          timestamp: new Date().toISOString(),
          inputMode: 'text',
          status: 'completed',
        });
        if (res.executionTrace) {
          setExecutionTrace(res.executionTrace);
        }
        if (res.preview) {
          setActivePreview(res.preview);
        } else {
          setActivePreview({
            id: generateId('prev'),
            title: text.slice(0, 48) || 'Assistant Response',
            kind: 'document',
            content: res.reply,
            status: 'Completed',
            connectors: activeConnectors,
            timestamp: new Date().toISOString(),
          });
        }
        if (inputMode === 'voice' || isVoiceModeOpen || useAssistantStore.getState().isSessionActive) {
          speakReply(res.reply, res.detectedLanguage || selectedLanguage, res.ttsAudioUrl);
        } else {
          setAssistantState('ready');
        }
      })
      .catch((err) => {
        appendMessageToConversation(targetId, {
          id: generateId('msg'),
          role: 'system',
          content: err instanceof Error ? err.message : 'Unable to reach assistant backend.',
          timestamp: new Date().toISOString(),
          inputMode: 'text',
          status: 'error',
        });
        setAssistantState(useAssistantStore.getState().isSessionActive ? 'listening' : 'error');
      })
      .finally(() => {
        setIsGenerating(false);
      });
  };

  useEffect(() => {
    handleVoiceSendRef.current = (spoken: string) => {
      handleSend(spoken, 'voice');
    };
  });

  const handleExportMarkdown = () => {
    if (!activeConversation) return;
    const md =
      `# ${activeConversation.title}\n\n` +
      activeConversation.messages
        .map((m) => `### ${m.role.toUpperCase()}\n${m.content}`)
        .join('\n\n');
    const blob = new Blob([md], { type: 'text/markdown' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${activeConversation.title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="flex h-[calc(100dvh-3.5rem)] flex-col overflow-hidden">
      {/* Contextual Top Bar */}
      <div className="flex items-center justify-between border-b border-border/70 px-4 py-2.5">
        <div className="flex items-center gap-2 min-w-0">
          <Button variant="outline" size="sm" onClick={handleNewChat}>
            <Plus className="h-3.5 w-3.5" />
            New Chat
          </Button>
          {activeConversation && (
            <span className="text-xs font-medium truncate text-muted-foreground hidden sm:inline">
              {activeConversation.title}
            </span>
          )}
          {isTemporaryChat && <Badge variant="secondary">Temporary</Badge>}
        </div>

        <div className="flex items-center gap-1.5">
          <Button
            variant={basicListenMode ? 'default' : 'outline'}
            size="sm"
            onClick={() => {
              const next = !basicListenMode;
              setBasicListenMode(next);
              if (next) {
                if (activeConversation && activeConversation.messages.length > 0) {
                  setVoiceModeOpen(true);
                }
                useAssistantStore.getState().requestStartVoice();
              } else {
                stopAllVoiceAudio();
                voiceSession.stopSession();
                setVoiceModeOpen(false);
              }
            }}
            title="Direct voice conversation using trained demo datasets without agents or MCP connectors"
          >
            <Headphones className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">
              {basicListenMode ? 'Basic Listen: On' : 'Basic Listen'}
            </span>
          </Button>
          <Button
            variant={isTemporaryChat ? 'secondary' : 'ghost'}
            size="sm"
            onClick={() => setTemporaryChat(!isTemporaryChat)}
            title="Temporary chat mode"
          >
            <EyeOff className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Temp</span>
          </Button>
          {activeConversation && (
            <>
              <Button
                variant={isPinned ? 'secondary' : 'ghost'}
                size="sm"
                onClick={() => togglePinConversation(activeConversation.id)}
                aria-label="Pin conversation"
              >
                <Pin className="h-3.5 w-3.5" />
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={handleExportMarkdown}
                aria-label="Export conversation"
              >
                <Download className="h-3.5 w-3.5" />
              </Button>
            </>
          )}
        </div>
      </div>

      {/* Split body: Conversation + Optional Right-Side Command Preview (hidden until command runs) */}
      <div className="flex flex-1 min-h-0 overflow-hidden">
        <div className="flex flex-1 flex-col min-w-0">
          {/* Centered Scrollable Message Area (scrolls only when messages exceed viewport) */}
          <div
            className={`flex-1 overflow-y-auto px-4 ${
              !activeConversation || activeConversation.messages.length === 0 ? 'py-2' : 'py-4'
            }`}
          >
            <div
              className={`mx-auto max-w-3xl ${
                !activeConversation || activeConversation.messages.length === 0
                  ? 'h-full flex flex-col items-center justify-center'
                  : 'space-y-6'
              }`}
            >
              {!activeConversation || activeConversation.messages.length === 0 ? (
                <ChatWelcome
                  voiceSession={voiceSession}
                  onSelectPrompt={(prompt) => setDraft(conversationKey, prompt)}
                />
              ) : (
                activeConversation.messages.map((msg) =>
                  msg.role === 'user' ? (
                    <UserMessage
                      key={msg.id}
                      message={msg}
                      onResubmit={(edited) => handleSend(edited)}
                    />
                  ) : (
                    <AssistantMessage key={msg.id} message={msg} />
                  )
                )
              )}

              {approvals
                .filter((a) => a.status === 'pending')
                .map((req) => (
                  <ApprovalCard
                    key={req.id}
                    request={req}
                    onApprove={(id) => resolveApproval(id, 'approved')}
                    onReject={(id) => resolveApproval(id, 'rejected')}
                  />
                ))}

              <div ref={bottomRef} />

              {!basicListenMode && (agentMode || executionTrace !== null) && activeConversation && activeConversation.messages.length > 0 && (
                <ExecutionPanel
                  trace={executionTrace}
                  expanded={isExecutionPanelExpanded}
                  onToggle={() => setExecutionPanelExpanded(!isExecutionPanelExpanded)}
                />
              )}
            </div>
          </div>

          {/* Sticky Bottom Composer + Optional Inline Voice Mode */}
          <div className="border-t border-border/60 bg-background/80 backdrop-blur-md px-3 sm:px-4 pt-2.5 pb-[max(0.625rem,env(safe-area-inset-bottom))]">
            <div className="mx-auto max-w-3xl space-y-3">
              {isVoiceModeOpen && (
                <VoiceMode
                  voiceSession={voiceSession}
                  onClose={() => setVoiceModeOpen(false)}
                />
              )}
              <MessageComposer
                conversationKey={conversationKey}
                onSend={handleSend}
                onQuickVoiceToggle={() => {
                  const hasMessages = Boolean(
                    activeConversation && activeConversation.messages.length > 0
                  );
                  if (hasMessages) {
                    setVoiceModeOpen(true);
                  }
                  useAssistantStore.getState().requestStartVoice();
                }}
              />
            </div>
          </div>
        </div>

        <CommandPreviewPanel
          preview={activePreview}
          trace={executionTrace}
          onClose={clearActivePreview}
        />
      </div>
    </div>
  );
}
