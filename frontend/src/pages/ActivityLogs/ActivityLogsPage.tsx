import { useMemo, useState } from 'react';
import { Activity, ChevronDown, ChevronRight, Search, Trash2 } from 'lucide-react';
import { BackendNotice } from '../../components/common/BackendNotice';
import { ConfirmDialog } from '../../components/common/ConfirmDialog';
import { EmptyState } from '../../components/common/EmptyState';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Input, Select } from '../../components/ui/FormControls';
import { useAppDataStore } from '../../stores/useAppDataStore';
import { formatDuration } from '../../utils/format';

const PAGE_SIZE = 10;

export function ActivityLogsPage() {
  const { activityLogs, clearActivityLogs } = useAppDataStore();
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('all');
  const [severity, setSeverity] = useState('all');
  const [sortOrder, setSortOrder] = useState<'newest' | 'oldest'>('newest');
  const [page, setPage] = useState(1);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [confirmClear, setConfirmClear] = useState(false);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = activityLogs.filter((log) => {
      if (category !== 'all' && log.category !== category) return false;
      if (severity !== 'all' && log.severity !== severity) return false;
      if (!q) return true;
      return (
        log.action.toLowerCase().includes(q) ||
        log.summary.toLowerCase().includes(q) ||
        log.actor.toLowerCase().includes(q)
      );
    });
    return sortOrder === 'newest' ? list : [...list].reverse();
  }, [activityLogs, category, search, severity, sortOrder]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const pageItems = filtered.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 lg:px-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Activity Logs</h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            Centralized audit trail of user actions, agent runs, MCP calls, and system events.
          </p>
        </div>
        {activityLogs.length > 0 && (
          <Button variant="outline" size="sm" onClick={() => setConfirmClear(true)}>
            <Trash2 className="h-3.5 w-3.5 text-rose-500" />
            Clear Local Logs
          </Button>
        )}
      </div>

      <BackendNotice message="Showing real-time local UI & audio events. Server-side agent executions, tool invocations, and approvals will stream here once backend logging is connected. Credentials and tokens are never logged." />

      {/* Filters */}
      <div className="space-y-2.5">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          <div className="relative sm:col-span-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search action or summary..."
              aria-label="Search activity logs"
              className="pl-9"
            />
          </div>
          <div className="grid grid-cols-2 gap-2.5 sm:col-span-2">
            <Select
              aria-label="Filter by severity"
              value={severity}
              onChange={(e) => {
                setSeverity(e.target.value);
                setPage(1);
              }}
              className="text-xs"
            >
              <option value="all">All Severities</option>
              <option value="info">Info</option>
              <option value="success">Success</option>
              <option value="warning">Warning</option>
              <option value="error">Error</option>
            </Select>
            <Select
              aria-label="Sort order"
              value={sortOrder}
              onChange={(e) => setSortOrder(e.target.value as 'newest' | 'oldest')}
              className="text-xs"
            >
              <option value="newest">Newest First</option>
              <option value="oldest">Oldest First</option>
            </Select>
          </div>
        </div>

        {/* Category Pills (prevents oversized native select dropdown overflow on mobile/PWA) */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {[
            ['all', 'All'],
            ['user_activity', 'User Activity'],
            ['agent_execution', 'Agent'],
            ['mcp_connector', 'MCP'],
            ['tool_invocation', 'Tool'],
            ['approval_request', 'Approval'],
            ['execution_result', 'Result'],
            ['system', 'System'],
          ].map(([val, label]) => (
            <button
              key={val}
              type="button"
              onClick={() => {
                setCategory(val);
                setPage(1);
              }}
              className={`rounded-full border px-3 py-1 text-xs font-medium whitespace-nowrap transition-colors shrink-0 ${
                category === val
                  ? 'border-primary/60 bg-primary/15 text-foreground'
                  : 'border-border bg-card/50 text-muted-foreground hover:text-foreground'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {pageItems.length === 0 ? (
        <EmptyState
          icon={Activity}
          title="No activity logs"
          description="Actions you perform in Chat & Voice, Agents, MCP Connectors, or Knowledge Base will appear here."
        />
      ) : (
        <div className="space-y-2">
          {pageItems.map((entry) => {
            const expanded = expandedId === entry.id;
            const badgeVariant =
              entry.severity === 'error'
                ? 'destructive'
                : entry.severity === 'warning'
                ? 'warning'
                : entry.severity === 'success'
                ? 'success'
                : 'outline';

            return (
              <div
                key={entry.id}
                className="rounded-2xl border border-border bg-card/60 overflow-hidden"
              >
                <button
                  type="button"
                  onClick={() => setExpandedId(expanded ? null : entry.id)}
                  className="flex w-full flex-col sm:flex-row sm:items-center justify-between gap-2 p-4 text-left hover:bg-accent/40 transition-colors"
                >
                  <div className="flex items-start gap-2.5 min-w-0">
                    {expanded ? (
                      <ChevronDown className="h-4 w-4 text-muted-foreground shrink-0 mt-0.5" />
                    ) : (
                      <ChevronRight className="h-4 w-4 text-muted-foreground shrink-0 mt-0.5" />
                    )}
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-xs font-semibold">{entry.action}</span>
                        <Badge variant={badgeVariant}>{entry.severity}</Badge>
                        <Badge variant="secondary">{entry.category.replace('_', ' ')}</Badge>
                      </div>
                      <p className="text-xs text-muted-foreground truncate">{entry.summary}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 pl-6 sm:pl-0 shrink-0 text-[11px] font-mono text-muted-foreground">
                    <span>{formatDuration(entry.durationMs)}</span>
                    <span>{new Date(entry.timestamp).toLocaleString()}</span>
                  </div>
                </button>

                {expanded && (
                  <div className="border-t border-border bg-muted/30 px-4 py-3 text-xs space-y-1.5">
                    <div>
                      <span className="text-muted-foreground">Actor: </span>
                      <span className="font-medium">{entry.actor}</span>
                    </div>
                    <div>
                      <span className="text-muted-foreground">Summary: </span>
                      <span>{entry.summary}</span>
                    </div>
                    {entry.details && (
                      <pre className="mt-2 rounded-lg bg-background p-2.5 font-mono text-[11px] overflow-x-auto">
                        {JSON.stringify(entry.details, null, 2)}
                      </pre>
                    )}
                  </div>
                )}
              </div>
            );
          })}

          {/* Pagination */}
          <div className="flex items-center justify-between pt-2 text-xs text-muted-foreground">
            <span>
              Page {currentPage} of {totalPages} ({filtered.length} events)
            </span>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                disabled={currentPage <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
              >
                Previous
              </Button>
              <Button
                variant="outline"
                size="sm"
                disabled={currentPage >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              >
                Next
              </Button>
            </div>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={confirmClear}
        onClose={() => setConfirmClear(false)}
        onConfirm={clearActivityLogs}
        title="Clear Activity Logs"
        description="Remove all locally recorded activity log entries?"
        confirmLabel="Clear Logs"
      />
    </div>
  );
}
