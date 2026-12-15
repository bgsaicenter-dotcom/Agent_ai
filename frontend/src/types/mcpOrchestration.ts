import type {
  ConnectedAccountRecord,
  ConnectorAccountState,
  DiscoveredTool,
  HumanPermissionCategory,
  McpTransportType,
} from '../features/connectors/types/connector';

export interface McpResourceDescriptor {
  uri: string;
  name: string;
  description?: string;
  mimeType?: string;
  accountId: string;
}

export interface McpPromptDescriptor {
  name: string;
  description?: string;
  accountId: string;
}
import type { AgentCategory, AgentConfig, HarnessConfig } from './agent';
import type { TaskExecutionMode } from './assistant';

export interface SharedMcpConnection {
  connectionId: string;
  accountId: string;
  connectorSlug: string;
  connectorName: string;
  accountLabel: string;
  state: ConnectorAccountState;
  transport: McpTransportType;
  protocolVersion?: string;
  sessionReuseEnabled: boolean;
  maxConcurrentCalls: number;
  activeCalls: number;
  toolCount: number;
  resourceCount: number;
  promptCount: number;
  lastSyncedAt?: string;
}

export interface CentralizedToolRegistryEntry {
  internalId: string;
  toolName: string;
  displayName: string;
  description: string;
  connectorSlug: string;
  connectorName: string;
  accountId: string;
  permissionCategory: HumanPermissionCategory;
  requiresApproval: boolean;
  enabled: boolean;
  inputSchema?: DiscoveredTool['inputSchema'];
  eligibleCategories: AgentCategory[];
}

export interface MultiLayerPermissionContext {
  userId?: string;
  account: ConnectedAccountRecord;
  conversationId?: string;
  conversationAllowedConnectors?: string[];
  agent: AgentConfig;
  tool: DiscoveredTool;
  harness: HarnessConfig;
}

export interface EffectivePermissionDecision {
  allowed: boolean;
  requireHumanApproval: boolean;
  blockedReason?: string;
}

export interface LangGraphSupervisorAgentStep {
  agentId: string;
  agentName: string;
  category: AgentCategory;
  objective: string;
  assignedToolIds: string[];
  executionMode: TaskExecutionMode;
}

export interface LangGraphSupervisorPlan {
  planId: string;
  conversationId: string;
  objective: string;
  orchestrator: 'langgraph';
  sharedConnectionIds: string[];
  steps: LangGraphSupervisorAgentStep[];
  concurrencyLimit: number;
  timeoutSeconds: number;
  validationRequired: boolean;
  status: 'planned' | 'awaiting_approval' | 'executing' | 'completed' | 'failed';
}

export interface SharedCapabilityInventory {
  connections: SharedMcpConnection[];
  tools: CentralizedToolRegistryEntry[];
  resources: McpResourceDescriptor[];
  prompts: McpPromptDescriptor[];
}
