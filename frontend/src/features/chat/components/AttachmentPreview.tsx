import { FileText, X } from 'lucide-react';
import { formatBytes } from '../../../utils/format';
import type { ChatAttachment } from '../types/chat';

interface AttachmentPreviewProps {
  attachments: ChatAttachment[];
  onRemove: (id: string) => void;
}

export function AttachmentPreview({ attachments, onRemove }: AttachmentPreviewProps) {
  if (attachments.length === 0) return null;

  return (
    <div className="flex flex-wrap gap-2 px-3 pt-2.5">
      {attachments.map((att) => (
        <div
          key={att.id}
          className="flex items-center gap-2 rounded-xl border border-border bg-muted/40 px-2.5 py-1.5 text-xs max-w-[220px]"
        >
          {att.previewUrl ? (
            <img
              src={att.previewUrl}
              alt={att.name}
              className="h-7 w-7 rounded-md object-cover shrink-0"
            />
          ) : (
            <FileText className="h-4 w-4 text-primary shrink-0" />
          )}
          <div className="min-w-0 flex-1">
            <p className="truncate font-medium">{att.name}</p>
            <p className="text-[10px] text-muted-foreground">
              {att.extension.toUpperCase()} · {formatBytes(att.sizeBytes)}
            </p>
          </div>
          <button
            type="button"
            onClick={() => onRemove(att.id)}
            aria-label={`Remove ${att.name}`}
            className="rounded p-0.5 text-muted-foreground hover:bg-accent hover:text-foreground"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      ))}
    </div>
  );
}
