export type WorkflowNodeType =
  | 'voice_trigger'
  | 'manual_trigger'
  | 'schedule_trigger'
  | 'agent'
  | 'mcp_tool'
  | 'condition'
  | 'human_approval'
  | 'notification'
  | 'end';

export interface WorkflowNodeConfig {
  triggerPhrase?: string;
  cronExpression?: string;
  agentId?: string;
  connectorId?: string;
  toolName?: string;
  conditionExpression?: string;
  approvalMessage?: string;
  notificationChannel?: string;
  notes?: string;
}

export interface WorkflowNode {
  id: string;
  type: WorkflowNodeType;
  label: string;
  x: number;
  y: number;
  config: WorkflowNodeConfig;
}

export interface WorkflowEdge {
  id: string;
  sourceId: string;
  targetId: string;
  label?: string;
}

export interface WorkflowDefinition {
  id: string;
  name: string;
  description: string;
  enabled: boolean;
  nodes: WorkflowNode[];
  edges: WorkflowEdge[];
  updatedAt: string;
}
