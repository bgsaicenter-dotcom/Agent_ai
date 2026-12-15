import { useState } from 'react';
import { Check, Code2, Copy, Download, Eye, Terminal, X } from 'lucide-react';
import { Badge } from '../../../components/ui/Badge';
import type { ExecutionTrace } from '../../../types/assistant';
import type { ChatPreviewItem } from '../types/chat';

interface CommandPreviewPanelProps {
  preview: ChatPreviewItem | null;
  trace: ExecutionTrace | null;
  onClose: () => void;
}

export function CommandPreviewPanel({ preview, trace, onClose }: CommandPreviewPanelProps) {
  const [copied, setCopied] = useState(false);

  if (!preview) return null;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(preview.content);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      // Clipboard restricted
    }
  };

  const handleDownload = () => {
    const ext = preview.language || 'txt';
    const blob = new Blob([preview.content], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${preview.title.toLowerCase().replace(/[^a-z0-9]+/g, '-') || 'preview'}.${ext}`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <aside
      aria-label="Command Preview"
      className="fixed inset-y-0 right-0 z-40 flex w-full max-w-md flex-col border-l border-border bg-card shadow-2xl lg:static lg:z-auto lg:w-[380px] xl:w-[420px] lg:shrink-0 lg:shadow-none"
    >
      <div className="flex items-center justify-between gap-2 border-b border-border px-4 py-3">
        <div className="flex items-center gap-2 min-w-0">
          {preview.kind === 'code' ? (
            <Code2 className="h-4 w-4 text-primary shrink-0" />
          ) : preview.kind === 'command' ? (
            <Terminal className="h-4 w-4 text-primary shrink-0" />
          ) : (
            <Eye className="h-4 w-4 text-primary shrink-0" />
          )}
          <span className="truncate text-sm font-semibold text-foreground">{preview.title}</span>
          {preview.status && (
            <Badge variant="secondary" className="shrink-0 text-[10px]">
              {preview.status}
            </Badge>
          )}
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={() => void handleCopy()}
            aria-label="Copy preview content"
            className="rounded-lg p-1.5 text-muted-foreground hover:bg-accent hover:text-foreground"
          >
            {copied ? <Check className="h-3.5 w-3.5 text-emerald-500" /> : <Copy className="h-3.5 w-3.5" />}
          </button>
          <button
            type="button"
            onClick={handleDownload}
            aria-label="Download preview content"
            className="rounded-lg p-1.5 text-muted-foreground hover:bg-accent hover:text-foreground"
          >
            <Download className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close preview"
            className="rounded-lg p-1.5 text-muted-foreground hover:bg-accent hover:text-foreground"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-4 text-xs">
        <div className="rounded-xl border border-border bg-background/70 p-3.5 space-y-2">
          <div className="flex items-center justify-between text-[11px] text-muted-foreground">
            <span className="uppercase tracking-wider font-semibold">{preview.kind}</span>
            {preview.language && <span className="font-mono">{preview.language}</span>}
          </div>
          <pre className="whitespace-pre-wrap break-words font-mono text-xs leading-relaxed text-foreground">
            {preview.content}
          </pre>
        </div>

        {preview.attachments && preview.attachments.length > 0 && (
          <div className="rounded-xl border border-border bg-muted/30 p-3 space-y-1.5">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
              Staged Attachments
            </span>
            <div className="flex flex-wrap gap-1.5">
              {preview.attachments.map((name) => (
                <Badge key={name} variant="outline">
                  {name}
                </Badge>
              ))}
            </div>
          </div>
        )}

        {preview.connectors && preview.connectors.length > 0 && (
          <div className="rounded-xl border border-border bg-muted/30 p-3 space-y-1.5">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
              Active Connectors
            </span>
            <div className="flex flex-wrap gap-1.5">
              {preview.connectors.map((c) => (
                <Badge key={c} variant="secondary">
                  {c}
                </Badge>
              ))}
            </div>
          </div>
        )}

        {trace && trace.steps.length > 0 && (
          <div className="rounded-xl border border-border bg-muted/20 p-3 space-y-2">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
              Execution Steps ({trace.steps.length})
            </span>
            <div className="space-y-1.5">
              {trace.steps.map((step) => (
                <div
                  key={step.id}
                  className="flex items-center justify-between gap-2 rounded-lg border border-border/70 bg-card px-2.5 py-1.5"
                >
                  <span className="truncate font-medium text-foreground">{step.title}</span>
                  <Badge variant="outline" className="text-[10px] capitalize shrink-0">
                    {step.status.replace(/_/g, ' ')}
                  </Badge>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </aside>
  );
}
