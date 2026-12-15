import { ChevronDown, ChevronUp, CheckCircle2, Clock, AlertTriangle, ShieldAlert, PlayCircle } from 'lucide-react';
import type { ExecutionTrace } from '../../types/assistant';
import { Badge } from '../ui/Badge';
import { formatDuration } from '../../utils/format';

interface ExecutionPanelProps {
  trace: ExecutionTrace | null;
  expanded: boolean;
  onToggle: () => void;
}

export function ExecutionPanel({ trace, expanded, onToggle }: ExecutionPanelProps) {
  return (
    <section
      aria-label="Agent Execution Details"
      className="rounded-2xl border border-border bg-card/60 backdrop-blur-sm overflow-hidden"
    >
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={expanded}
        className="flex w-full items-center justify-between px-4 py-3 text-left hover:bg-accent/40 transition-colors"
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <PlayCircle className="h-4 w-4 text-primary shrink-0" />
          <span className="text-sm font-medium">Agent Execution Timeline</span>
          <Badge variant="outline" className="hidden sm:inline-flex">
            {trace ? `${trace.steps.length} steps` : 'Idle · Awaiting Backend'}
          </Badge>
        </div>
        {expanded ? (
          <ChevronUp className="h-4 w-4 text-muted-foreground shrink-0" />
        ) : (
          <ChevronDown className="h-4 w-4 text-muted-foreground shrink-0" />
        )}
      </button>

      {expanded && (
        <div className="border-t border-border px-4 py-4 space-y-4">
          {!trace ? (
            <div className="text-xs text-muted-foreground py-3 text-center">
              No active execution trace. When connected to the Python FastAPI + LangGraph backend,
              user-facing task plans, MCP tool invocations, validation status, and human approval
              requests will appear in this timeline.
            </div>
          ) : (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div className="rounded-xl bg-muted/40 p-3">
                  <span className="text-muted-foreground block">User Objective</span>
                  <span className="font-medium text-foreground mt-0.5 block">{trace.objective}</span>
                </div>
                <div className="rounded-xl bg-muted/40 p-3">
                  <span className="text-muted-foreground block">Selected Agent</span>
                  <span className="font-medium text-foreground mt-0.5 block">{trace.selectedAgent}</span>
                </div>
              </div>

              {trace.planSummary.length > 0 && (
                <div className="rounded-xl bg-muted/30 p-3 text-xs">
                  <span className="text-muted-foreground font-medium block mb-1.5">
                    Execution Plan
                  </span>
                  <ol className="list-decimal list-inside space-y-1 text-foreground/90">
                    {trace.planSummary.map((item, idx) => (
                      <li key={idx}>{item}</li>
                    ))}
                  </ol>
                </div>
              )}

              <div className="space-y-2.5">
                {trace.steps.map((step) => (
                  <div
                    key={step.id}
                    className="flex items-start gap-3 rounded-xl border border-border/70 bg-background/60 p-3 text-xs"
                  >
                    <div className="mt-0.5 shrink-0">
                      {step.status === 'completed' && (
                        <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                      )}
                      {step.status === 'failed' && (
                        <AlertTriangle className="h-4 w-4 text-rose-500" />
                      )}
                      {step.status === 'awaiting_approval' && (
                        <ShieldAlert className="h-4 w-4 text-amber-500" />
                      )}
                      {(step.status === 'running' || step.status === 'pending' || step.status === 'skipped') && (
                        <Clock className="h-4 w-4 text-muted-foreground" />
                      )}
                    </div>
                    <div className="flex-1 min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="font-medium text-foreground">{step.title}</span>
                          {step.executionMode && (
                            <Badge variant="secondary" className="capitalize">
                              {step.executionMode}
                            </Badge>
                          )}
                          {step.orchestrator && (
                            <Badge variant="outline" className="uppercase text-[10px]">
                              {step.orchestrator}
                            </Badge>
                          )}
                        </div>
                        <div className="flex items-center gap-1.5">
                          {step.validationStatus && (
                            <Badge
                              variant={
                                step.validationStatus === 'passed'
                                  ? 'success'
                                  : step.validationStatus === 'failed'
                                  ? 'destructive'
                                  : 'outline'
                              }
                            >
                              Validation: {step.validationStatus}
                            </Badge>
                          )}
                          <span className="font-mono text-[11px] text-muted-foreground">
                            {formatDuration(step.durationMs)}
                          </span>
                        </div>
                      </div>
                      <div className="flex flex-wrap gap-x-3 gap-y-1 text-muted-foreground">
                        <span>Agent: {step.agentName}</span>
                        {step.connectorName && <span>MCP: {step.connectorName}</span>}
                        {step.toolName && <span className="font-mono">Tool: {step.toolName}</span>}
                        {step.retryCount > 0 && (
                          <span>
                            Retries: {step.retryCount}/{step.maxRetries}
                          </span>
                        )}
                      </div>
                      {step.summary && <p className="text-foreground/85">{step.summary}</p>}
                      {step.errorMessage && (
                        <p className="text-rose-500 font-medium">{step.errorMessage}</p>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
