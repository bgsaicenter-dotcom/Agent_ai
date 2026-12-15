import { useState } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';
import { Badge } from '../../../components/ui/Badge';
import { ConnectorLogo } from '../../connectors/components/ConnectorLogo';
import { formatDuration } from '../../../utils/format';
import type { ChatToolActivity } from '../types/chat';

interface ToolExecutionCardProps {
  activity: ChatToolActivity;
}

export function ToolExecutionCard({ activity }: ToolExecutionCardProps) {
  const [expanded, setExpanded] = useState(false);

  const badgeVariant =
    activity.status === 'completed'
      ? 'success'
      : activity.status === 'failed'
      ? 'destructive'
      : activity.status === 'cancelled'
      ? 'secondary'
      : 'outline';

  return (
    <div className="rounded-xl border border-border bg-card/60 overflow-hidden text-xs">
      <button
        type="button"
        onClick={() => setExpanded((v) => !v)}
        aria-expanded={expanded}
        className="flex w-full items-center justify-between gap-3 px-3 py-2 text-left hover:bg-accent/40 transition-colors"
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <ConnectorLogo
            slug={activity.connectorSlug}
            name={activity.connectorName}
            className="h-6 w-6 rounded-md"
          />
          <span className="font-medium truncate">{activity.connectorName}</span>
          <span className="text-muted-foreground truncate">{activity.actionDescription}</span>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <Badge variant={badgeVariant}>{activity.status}</Badge>
          {activity.durationMs !== undefined && (
            <span className="font-mono text-[11px] text-muted-foreground">
              {formatDuration(activity.durationMs)}
            </span>
          )}
          {expanded ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
        </div>
      </button>

      {expanded && (
        <div className="border-t border-border bg-muted/30 px-3 py-2.5 space-y-1.5 text-muted-foreground">
          {activity.resultSummary && <p className="text-foreground/90">{activity.resultSummary}</p>}
          {activity.technicalDetails && (
            <pre className="rounded-lg bg-background p-2 font-mono text-[11px] overflow-x-auto">
              {activity.technicalDetails}
            </pre>
          )}
        </div>
      )}
    </div>
  );
}
