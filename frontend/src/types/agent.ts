export type AgentCategory =
  | 'supervisor'
  | 'planning'
  | 'research'
  | 'execution'
  | 'coding'
  | 'database'
  | 'testing'
  | 'evaluation'
  | 'custom';

export const AGENT_CATEGORIES: { value: AgentCategory; label: string }[] = [
  { value: 'supervisor', label: 'Supervisor Agent' },
  { value: 'planning', label: 'Planning Agent' },
  { value: 'research', label: 'Research Agent' },
  { value: 'execution', label: 'Execution Agent' },
  { value: 'coding', label: 'Coding Agent' },
  { value: 'database', label: 'Database Agent' },
  { value: 'testing', label: 'Testing Agent' },
  { value: 'evaluation', label: 'Evaluation Agent' },
  { value: 'custom', label: 'Custom Agent' },
];

export interface AgentMemoryConfig {
  enabled: boolean;
  scope: 'session' | 'persistent' | 'none';
  maxContextTokens: number;
}

export interface AgentExecutionPermissions {
  canExecuteExternalTools: boolean;
  canModifyRecords: boolean;
  canDeleteResources: boolean;
  requireHumanApproval: boolean;
}

export interface AgentConfig {
  id: string;
  name: string;
  description: string;
  category: AgentCategory;
  model: string;
  systemInstructions: string;
  assignedMcpTools: string[];
  memory: AgentMemoryConfig;
  permissions: AgentExecutionPermissions;
  maxExecutionSteps: number;
  timeoutSeconds: number;
  maxRetries: number;
  enabled: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface HarnessConfig {
  defaultRequireHumanApproval: boolean;
  sensitiveOperationsRequiringApproval: {
    sendingEmails: boolean;
    modifyingRecords: boolean;
    deletingFiles: boolean;
    executingExternalActions: boolean;
  };
  allowedTools: string[];
  restrictedTools: string[];
  maxGlobalExecutionSteps: number;
  maxTokenBudget: number;
  rateLimitRequestsPerMinute: number;
  maxRetryLimit: number;
  globalTimeoutSeconds: number;
  dataAccessRestrictions: {
    allowPiiAccess: boolean;
    allowFileSystemWrite: boolean;
    allowNetworkEgress: boolean;
    readOnlyDatabaseMode: boolean;
  };
  validationSettings: {
    validateToolInputs: boolean;
    validateToolOutputs: boolean;
    strictSchemaEnforcement: boolean;
  };
  errorHandlingPreference: 'halt_on_error' | 'retry_then_escalate' | 'fallback_to_supervisor';
}
