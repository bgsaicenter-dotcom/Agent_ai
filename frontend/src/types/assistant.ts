export type AssistantState =
  | 'ready'
  | 'listening'
  | 'processing'
  | 'planning'
  | 'executing'
  | 'awaiting_approval'
  | 'speaking'
  | 'completed'
  | 'error'
  | 'disconnected';

export type MessageRole = 'user' | 'assistant' | 'system' | 'tool';

export interface TranscriptEntry {
  id: string;
  role: MessageRole;
  content: string;
  timestamp: string;
  inputMode: 'voice' | 'text';
  agentName?: string;
  toolName?: string;
  connectorName?: string;
  status?: 'pending' | 'completed' | 'error' | 'awaiting_backend';
  approvalRequest?: ApprovalRequest;
}

export interface ApprovalRequest {
  id: string;
  actionTitle: string;
  description: string;
  connectorName: string;
  toolName: string;
  riskLevel: 'low' | 'medium' | 'high';
  parametersSummary: string;
  status: 'pending' | 'approved' | 'rejected';
  requestedAt: string;
}

export type TaskExecutionMode = 'sequential' | 'parallel' | 'conditional';
export type TaskOrchestrator = 'langgraph' | 'n8n' | 'composio' | 'zapier' | 'native_mcp';

export interface ExecutionStep {
  id: string;
  title: string;
  agentName: string;
  connectorName?: string;
  toolName?: string;
  executionMode?: TaskExecutionMode;
  conditionLabel?: string;
  orchestrator?: TaskOrchestrator;
  status: 'pending' | 'running' | 'completed' | 'failed' | 'awaiting_approval' | 'skipped';
  durationMs?: number;
  summary?: string;
  validationStatus?: 'pending' | 'passed' | 'failed';
  retryCount: number;
  maxRetries: number;
  errorMessage?: string;
  startedAt?: string;
  completedAt?: string;
}

export interface ExecutionTrace {
  id: string;
  objective: string;
  planSummary: string[];
  selectedAgent: string;
  orchestrator?: TaskOrchestrator;
  steps: ExecutionStep[];
  startedAt: string;
  completedAt?: string;
}

export interface AudioDeviceInfo {
  deviceId: string;
  label: string;
  kind: 'audioinput' | 'audiooutput';
}

export type MicrophonePermissionState = 'prompt' | 'granted' | 'denied' | 'unsupported';
