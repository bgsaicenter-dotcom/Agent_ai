import { AlertTriangle, CheckCircle2, Circle, Loader2, RefreshCw } from 'lucide-react';
import { Button } from '../../../components/ui/Button';
import type { ConnectorAccountState } from '../types/connector';

interface ConnectionProgressStepperProps {
  state: ConnectorAccountState;
  errorMessage?: string;
  onRetry?: () => void;
  onReauthorize?: () => void;
}

const STAGES = [
  { id: 'config', label: 'Validating configuration' },
  { id: 'comm', label: 'Establishing communication' },
  { id: 'auth', label: 'Authorizing account' },
  { id: 'discover', label: 'Discovering capabilities & tools' },
  { id: 'ready', label: 'Validating permissions & ready' },
] as const;

function getStageIndex(state: ConnectorAccountState): number {
  switch (state) {
    case 'not_configured':
    case 'available':
      return 0;
    case 'connecting':
    case 'reconnecting':
      return 1;
    case 'awaiting_authorization':
    case 'authorization_expired':
      return 2;
    case 'verifying':
    case 'discovering':
      return 3;
    case 'connected':
      return 4;
    case 'degraded':
    case 'disconnected':
    case 'disabled':
    case 'revoked':
    case 'error':
    case 'backend_unavailable':
    default:
      return 1;
  }
}

export function ConnectionProgressStepper({
  state,
  errorMessage,
  onRetry,
  onReauthorize,
}: ConnectionProgressStepperProps) {
  const activeIdx = getStageIndex(state);
  const isError =
    state === 'error' ||
    state === 'backend_unavailable' ||
    state === 'authorization_expired' ||
    state === 'degraded';
  const isInProgress =
    state === 'connecting' ||
    state === 'reconnecting' ||
    state === 'awaiting_authorization' ||
    state === 'verifying' ||
    state === 'discovering';

  return (
    <div className="rounded-xl border border-border bg-muted/20 p-3.5 space-y-3 text-xs">
      <div className="flex items-center justify-between gap-2">
        <span className="font-semibold text-foreground">Connection Lifecycle</span>
        <span className="text-[11px] text-muted-foreground capitalize">
          {state.replace(/_/g, ' ')}
        </span>
      </div>

      <ol className="space-y-2">
        {STAGES.map((stage, idx) => {
          const completed = state === 'connected' || idx < activeIdx;
          const current = state !== 'connected' && idx === activeIdx;

          return (
            <li key={stage.id} className="flex items-center gap-2.5">
              {completed ? (
                <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-500" />
              ) : current && isError ? (
                <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-amber-500" />
              ) : current && isInProgress ? (
                <Loader2 className="h-3.5 w-3.5 shrink-0 animate-spin text-primary" />
              ) : (
                <Circle className="h-3.5 w-3.5 shrink-0 text-muted-foreground/40" />
              )}
              <span
                className={
                  completed || current ? 'text-foreground font-medium' : 'text-muted-foreground'
                }
              >
                {stage.label}
              </span>
            </li>
          );
        })}
      </ol>

      {errorMessage ? (
        <p className="rounded-lg border border-amber-500/30 bg-amber-500/10 p-2.5 text-[11px] text-amber-700 dark:text-amber-300">
          {errorMessage}
        </p>
      ) : null}

      {(isError || state === 'disconnected') && (onRetry || onReauthorize) ? (
        <div className="flex flex-wrap gap-2 pt-1">
          {onRetry ? (
            <Button type="button" size="sm" variant="outline" onClick={onRetry}>
              <RefreshCw className="mr-1.5 h-3 w-3" />
              Retry Verification
            </Button>
          ) : null}
          {state === 'authorization_expired' && onReauthorize ? (
            <Button type="button" size="sm" onClick={onReauthorize}>
              Reauthorize
            </Button>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
