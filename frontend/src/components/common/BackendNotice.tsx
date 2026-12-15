import { Info } from 'lucide-react';
import { ENV } from '../../utils/env';
import { cn } from '../../utils/cn';

interface BackendNoticeProps {
  title?: string;
  message: string;
  className?: string;
}

export function BackendNotice({
  title = 'Frontend-Only Mode',
  message,
  className,
}: BackendNoticeProps) {
  if (ENV.BACKEND_ENABLED) return null;

  return (
    <div
      className={cn(
        'flex items-start gap-3 rounded-xl border border-border bg-muted/50 px-4 py-3 text-xs text-muted-foreground',
        className
      )}
    >
      <Info className="h-4 w-4 shrink-0 text-primary mt-0.5" />
      <div className="space-y-0.5">
        <p className="font-medium text-foreground">{title}</p>
        <p>{message}</p>
      </div>
    </div>
  );
}
