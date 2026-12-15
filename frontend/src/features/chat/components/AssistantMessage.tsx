import { useState } from 'react';
import {
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  Download,
  Eye,
  RefreshCw,
  Square,
  ThumbsDown,
  ThumbsUp,
  Volume2,
} from 'lucide-react';
import { BrandLogo } from '../../../components/common/BrandLogo';
import type { TranscriptEntry } from '../../../types/assistant';
import { ENV } from '../../../utils/env';
import { formatTime, generateId } from '../../../utils/format';
import { useChatStore } from '../stores/useChatStore';
import { parseSafeMarkdownBlocks } from '../utils/markdown';

interface AssistantMessageProps {
  message: TranscriptEntry;
  onRegenerate?: () => void;
}

function CodeBlock({ language, code }: { language: string; code: string }) {
  const [copied, setCopied] = useState(false);
  const [expanded, setExpanded] = useState(code.split('\n').length <= 18);
  const lines = code.split('\n');
  const isLong = lines.length > 18;
  const displayedCode = expanded ? code : lines.slice(0, 14).join('\n');

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      // Clipboard restricted
    }
  };

  const handleDownload = () => {
    const blob = new Blob([code], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `snippet.${language || 'txt'}`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="my-2 overflow-hidden rounded-xl border border-border bg-background/90">
      <div className="flex items-center justify-between border-b border-border bg-muted/40 px-3 py-1.5 text-[11px] text-muted-foreground">
        <span className="font-mono">{language}</span>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() =>
              useChatStore.getState().setActivePreview({
                id: generateId('prev'),
                title: `${language} snippet`,
                kind: 'code',
                language,
                content: code,
                timestamp: new Date().toISOString(),
              })
            }
            className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 hover:bg-accent hover:text-foreground"
          >
            <Eye className="h-3 w-3" />
            Preview
          </button>
          <button
            type="button"
            onClick={() => void handleCopy()}
            className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 hover:bg-accent hover:text-foreground"
          >
            {copied ? <Check className="h-3 w-3 text-emerald-500" /> : <Copy className="h-3 w-3" />}
            {copied ? 'Copied' : 'Copy'}
          </button>
          <button
            type="button"
            onClick={handleDownload}
            aria-label="Download code snippet"
            className="rounded p-1 hover:bg-accent hover:text-foreground"
          >
            <Download className="h-3 w-3" />
          </button>
        </div>
      </div>
      <pre className="overflow-x-auto p-3 font-mono text-xs leading-relaxed">
        <code>{displayedCode}</code>
      </pre>
      {isLong && (
        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          className="flex w-full items-center justify-center gap-1 border-t border-border py-1.5 text-[11px] text-muted-foreground hover:bg-accent/40"
        >
          {expanded ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
          {expanded ? 'Collapse code' : `Show all ${lines.length} lines`}
        </button>
      )}
    </div>
  );
}

export function AssistantMessage({ message, onRegenerate }: AssistantMessageProps) {
  const [copied, setCopied] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const { messageFeedback, setMessageFeedback } = useChatStore();

  const feedback = messageFeedback[message.id] ?? null;
  const isSystemNotice = message.role === 'system';
  const blocks = parseSafeMarkdownBlocks(message.content);
  const speechSupported = typeof window !== 'undefined' && 'speechSynthesis' in window;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(message.content);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      // Clipboard restricted
    }
  };

  const handleReadAloud = () => {
    if (!speechSupported) return;
    if (speaking) {
      window.speechSynthesis.cancel();
      setSpeaking(false);
      return;
    }
    const utterance = new SpeechSynthesisUtterance(message.content);
    utterance.onend = () => setSpeaking(false);
    utterance.onerror = () => setSpeaking(false);
    setSpeaking(true);
    window.speechSynthesis.speak(utterance);
  };

  if (isSystemNotice) {
    return (
      <div className="mx-auto max-w-2xl rounded-xl border border-border bg-muted/50 px-4 py-2.5 text-xs text-muted-foreground">
        <div className="flex items-center justify-between gap-2 mb-0.5">
          <span className="font-medium text-foreground/80">System Status</span>
          <span className="font-mono text-[10px]">{formatTime(message.timestamp)}</span>
        </div>
        <p>{message.content}</p>
      </div>
    );
  }

  return (
    <div className="flex items-start gap-3">
      <BrandLogo className="h-7 w-7 mt-0.5" />
      <div className="flex-1 min-w-0 space-y-1.5">
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <span className="font-semibold text-foreground">{message.agentName || 'Aether'}</span>
          <span className="font-mono text-[10px]">{formatTime(message.timestamp)}</span>
        </div>

        <div className="text-sm leading-relaxed space-y-2">
          {blocks.map((block, idx) =>
            block.type === 'code' ? (
              <CodeBlock
                key={idx}
                language={block.language ?? 'plaintext'}
                code={block.content}
              />
            ) : (
              <p key={idx} className="whitespace-pre-wrap">
                {block.content}
              </p>
            )
          )}
        </div>

        <div className="flex flex-wrap items-center gap-1 pt-1 text-muted-foreground">
          <button
            type="button"
            onClick={() => void handleCopy()}
            aria-label="Copy response"
            className="rounded-lg p-1.5 hover:bg-accent hover:text-foreground"
          >
            {copied ? <Check className="h-3.5 w-3.5 text-emerald-500" /> : <Copy className="h-3.5 w-3.5" />}
          </button>

          {speechSupported && (
            <button
              type="button"
              onClick={handleReadAloud}
              aria-label={speaking ? 'Stop reading aloud' : 'Read aloud'}
              className="rounded-lg p-1.5 hover:bg-accent hover:text-foreground"
            >
              {speaking ? <Square className="h-3.5 w-3.5 text-primary" /> : <Volume2 className="h-3.5 w-3.5" />}
            </button>
          )}

          <button
            type="button"
            onClick={() => setMessageFeedback(message.id, 'like')}
            aria-label="Like response"
            className={`rounded-lg p-1.5 hover:bg-accent ${feedback === 'like' ? 'text-emerald-500' : ''
              }`}
          >
            <ThumbsUp className="h-3.5 w-3.5" />
          </button>

          <button
            type="button"
            onClick={() => setMessageFeedback(message.id, 'dislike')}
            aria-label="Dislike response"
            className={`rounded-lg p-1.5 hover:bg-accent ${feedback === 'dislike' ? 'text-rose-500' : ''
              }`}
          >
            <ThumbsDown className="h-3.5 w-3.5" />
          </button>

          {onRegenerate && (
            <button
              type="button"
              onClick={onRegenerate}
              disabled={!ENV.BACKEND_ENABLED}
              title={ENV.BACKEND_ENABLED ? 'Regenerate response' : 'Backend required to regenerate'}
              aria-label="Regenerate response"
              className="rounded-lg p-1.5 hover:bg-accent hover:text-foreground disabled:opacity-40"
            >
              <RefreshCw className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
