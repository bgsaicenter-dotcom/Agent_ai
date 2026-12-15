import { useState } from 'react';
import { Check, Copy, Edit2, Send } from 'lucide-react';
import { Button } from '../../../components/ui/Button';
import { Textarea } from '../../../components/ui/FormControls';
import type { TranscriptEntry } from '../../../types/assistant';
import { formatTime } from '../../../utils/format';

interface UserMessageProps {
  message: TranscriptEntry;
  onResubmit?: (newContent: string) => void;
}

export function UserMessage({ message, onResubmit }: UserMessageProps) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(message.content);
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(message.content);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      // Clipboard restricted
    }
  };

  return (
    <div className="group flex flex-col items-end gap-1">
      <div className="max-w-[85%] sm:max-w-[75%] rounded-2xl rounded-br-sm bg-primary/15 border border-primary/20 px-4 py-2.5 text-sm">
        {editing ? (
          <div className="space-y-2 min-w-[240px]">
            <Textarea
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              className="min-h-[64px] text-sm"
            />
            <div className="flex justify-end gap-1.5">
              <Button size="sm" variant="outline" onClick={() => setEditing(false)}>
                Cancel
              </Button>
              <Button
                size="sm"
                onClick={() => {
                  if (draft.trim() && onResubmit) {
                    onResubmit(draft.trim());
                  }
                  setEditing(false);
                }}
              >
                <Send className="h-3 w-3" />
                Save & Resubmit
              </Button>
            </div>
          </div>
        ) : (
          <p className="whitespace-pre-wrap leading-relaxed">{message.content}</p>
        )}
      </div>

      <div className="flex items-center gap-2 px-1 opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition-opacity text-[11px] text-muted-foreground">
        <span className="font-mono">{formatTime(message.timestamp)}</span>
        <span>({message.inputMode})</span>
        <button
          type="button"
          onClick={() => void handleCopy()}
          aria-label="Copy user message"
          className="rounded p-1 hover:bg-accent hover:text-foreground"
        >
          {copied ? <Check className="h-3 w-3 text-emerald-500" /> : <Copy className="h-3 w-3" />}
        </button>
        {onResubmit && !editing && (
          <button
            type="button"
            onClick={() => {
              setDraft(message.content);
              setEditing(true);
            }}
            aria-label="Edit message"
            className="rounded p-1 hover:bg-accent hover:text-foreground"
          >
            <Edit2 className="h-3 w-3" />
          </button>
        )}
      </div>
    </div>
  );
}
