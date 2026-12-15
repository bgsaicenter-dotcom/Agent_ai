export type ActivityCategory =
  | 'user_activity'
  | 'agent_execution'
  | 'mcp_connector'
  | 'tool_invocation'
  | 'approval_request'
  | 'execution_result'
  | 'system';

export type ActivitySeverity = 'info' | 'success' | 'warning' | 'error';

export interface ActivityLogEntry {
  id: string;
  timestamp: string;
  category: ActivityCategory;
  severity: ActivitySeverity;
  actor: string;
  action: string;
  summary: string;
  durationMs?: number;
  details?: Record<string, string | number | boolean>;
}
