import { useEffect, useRef, useState, type DragEvent, type FormEvent, type KeyboardEvent } from 'react';
import { Mic, MicOff, Paperclip, Send, Square } from 'lucide-react';
import { Button } from '../../../components/ui/Button';
import { useAssistantStore } from '../../../stores/useAssistantStore';
import { ConversationConnectorBar } from '../../connectors/components/ConversationConnectorBar';
import { validateChatAttachment } from '../schemas/attachmentValidation';
import { useChatStore } from '../stores/useChatStore';
import { AgentSelector } from './AgentSelector';
import { AttachmentPreview } from './AttachmentPreview';
import { ModelSelector } from './ModelSelector';

interface MessageComposerProps {
  conversationKey: string;
  onSend: (text: string) => void;
  onStop?: () => void;
  onQuickVoiceToggle?: () => void;
}

export function MessageComposer({
  conversationKey,
  onSend,
  onStop,
  onQuickVoiceToggle,
}: MessageComposerProps) {
  const {
    drafts,
    stagedAttachments,
    isGenerating,
    setDraft,
    addAttachment,
    removeAttachment,
  } = useChatStore();

  const [attachmentError, setAttachmentError] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  const interimTranscript = useAssistantStore((s) => s.interimTranscript);
  const isSessionActive = useAssistantStore((s) => s.isSessionActive);
  const lastError = useAssistantStore((s) => s.lastError);
  const text = drafts[conversationKey] ?? '';

  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
      textareaRef.current.style.height = `${Math.min(180, textareaRef.current.scrollHeight)}px`;
    }
  }, [text]);

  const handleFiles = (files: FileList | null) => {
    if (!files) return;
    setAttachmentError(null);
    for (const file of Array.from(files)) {
      const res = validateChatAttachment(file);
      if (!res.valid || !res.attachment) {
        setAttachmentError(res.error ?? 'Invalid file.');
        continue;
      }
      addAttachment(res.attachment);
    }
  };

  const submitMessage = () => {
    if (isGenerating) return;
    const trimmed = text.trim();
    if (!trimmed && stagedAttachments.length === 0) return;
    onSend(trimmed);
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
    }
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      submitMessage();
    }
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    handleFiles(e.dataTransfer.files);
  };

  return (
    <div
      onDragOver={(e) => {
        e.preventDefault();
        setIsDragging(true);
      }}
      onDragLeave={() => setIsDragging(false)}
      onDrop={handleDrop}
      className={`rounded-2xl border bg-card/90 backdrop-blur-md shadow-lg transition-colors ${
        isDragging ? 'border-primary ring-2 ring-primary/25' : 'border-border'
      }`}
    >
      {attachmentError && (
        <div className="px-4 pt-2.5 text-xs text-rose-500">{attachmentError}</div>
      )}

      <AttachmentPreview attachments={stagedAttachments} onRemove={removeAttachment} />

      {lastError && (
        <div className="px-4 pt-2 text-xs text-amber-500">
          {lastError}
        </div>
      )}

      {interimTranscript && (
        <div className="px-4 pt-2 text-xs italic text-primary truncate">
          Listening: {interimTranscript}
        </div>
      )}

      <form
        onSubmit={(e: FormEvent) => {
          e.preventDefault();
          submitMessage();
        }}
        className="p-3 space-y-2.5"
      >
        <textarea
          ref={textareaRef}
          rows={1}
          value={text || (isSessionActive && interimTranscript ? interimTranscript : '')}
          onChange={(e) => {
            const assistant = useAssistantStore.getState();
            if (assistant.isSessionActive) {
              assistant.requestStopVoice();
            }
            setDraft(conversationKey, e.target.value);
            e.target.style.height = 'auto';
            e.target.style.height = `${Math.min(180, e.target.scrollHeight)}px`;
          }}
          onKeyDown={handleKeyDown}
          placeholder="Message Aether, attach files, or use voice..."
          aria-label="Message composer"
          className="w-full resize-none bg-transparent px-2 py-1.5 text-sm text-foreground caret-primary placeholder:text-muted-foreground focus:outline-none focus-visible:outline-none max-h-[180px]"
        />

        <div className="flex items-center justify-between gap-2 pt-1.5 border-t border-border/60">
          <div className="flex min-w-0 flex-1 items-center gap-1.5 overflow-x-auto sm:overflow-visible sm:flex-wrap [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            <input
              ref={fileInputRef}
              type="file"
              multiple
              className="hidden"
              onChange={(e) => {
                handleFiles(e.target.files);
                e.target.value = '';
              }}
            />
            <Button
              type="button"
              size="sm"
              variant="ghost"
              className="shrink-0 px-2"
              onClick={() => fileInputRef.current?.click()}
              aria-label="Attach files"
              title="Attach files"
            >
              <Paperclip className="h-4 w-4" />
            </Button>

            <ConversationConnectorBar placement="top" />
            <AgentSelector />
            <ModelSelector />
          </div>

          <div className="flex shrink-0 items-center gap-1.5">
            <Button
              type="button"
              size="sm"
              variant={isSessionActive ? 'destructive' : 'outline'}
              onClick={() => {
                const assistant = useAssistantStore.getState();
                if (assistant.isSessionActive) {
                  assistant.requestStopVoice();
                } else if (onQuickVoiceToggle) {
                  onQuickVoiceToggle();
                } else {
                  assistant.requestStartVoice();
                }
              }}
              aria-label={isSessionActive ? 'Stop voice input' : 'Start voice input'}
              title={isSessionActive ? 'Stop Voice' : 'Quick Voice Input'}
            >
              {isSessionActive ? (
                <MicOff className="h-3.5 w-3.5" />
              ) : (
                <Mic className="h-3.5 w-3.5" />
              )}
            </Button>

            {isGenerating ? (
              <Button
                type="button"
                size="sm"
                variant="destructive"
                onClick={onStop}
                aria-label="Stop generation"
              >
                <Square className="h-3.5 w-3.5" />
                Stop
              </Button>
            ) : (
              <Button
                type="submit"
                size="sm"
                disabled={!text.trim() && stagedAttachments.length === 0}
                aria-label="Send message"
              >
                <Send className="h-3.5 w-3.5" />
              </Button>
            )}
          </div>
        </div>
      </form>
    </div>
  );
}
