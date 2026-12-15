import { apiRequest } from './client';
import type { DiscoveredTool } from '../../features/connectors/types/connector';
import type { AgentConfig } from '../../types/agent';
import type {
  LangGraphSupervisorPlan,
  SharedCapabilityInventory,
  SharedMcpConnection,
} from '../../types/mcpOrchestration';

export const ORCHESTRATION_ENDPOINTS = {
  sharedConnections: '/mcp/connections/shared',
  sharedRegistry: '/mcp/registry',
  toolSchema: (accountId: string, toolInternalId: string) =>
    `/mcp/accounts/${accountId}/tools/${encodeURIComponent(toolInternalId)}/schema`,
  agents: '/agents',
  agentAssignments: (agentId: string) => `/agents/${agentId}/assignments`,
  supervisorPlan: '/orchestration/supervisor/plan',
} as const;

export function fetchSharedMcpConnections(): Promise<SharedMcpConnection[]> {
  return apiRequest<SharedMcpConnection[]>(ORCHESTRATION_ENDPOINTS.sharedConnections);
}

export function fetchSharedCapabilityInventory(): Promise<SharedCapabilityInventory> {
  return apiRequest<SharedCapabilityInventory>(ORCHESTRATION_ENDPOINTS.sharedRegistry);
}

export function loadToolSchemaOnDemand(
  accountId: string,
  toolInternalId: string
): Promise<DiscoveredTool> {
  return apiRequest<DiscoveredTool>(ORCHESTRATION_ENDPOINTS.toolSchema(accountId, toolInternalId));
}

export function fetchDynamicAgents(): Promise<AgentConfig[]> {
  return apiRequest<AgentConfig[]>(ORCHESTRATION_ENDPOINTS.agents);
}

export function updateAgentToolAssignments(
  agentId: string,
  assignedMcpTools: string[]
): Promise<AgentConfig> {
  return apiRequest<AgentConfig>(ORCHESTRATION_ENDPOINTS.agentAssignments(agentId), {
    method: 'PUT',
    body: { assignedMcpTools },
  });
}

export function requestLangGraphSupervisorPlan(payload: {
  conversationId: string;
  objective: string;
  allowedConnectorSlugs?: string[];
}): Promise<LangGraphSupervisorPlan> {
  return apiRequest<LangGraphSupervisorPlan>(ORCHESTRATION_ENDPOINTS.supervisorPlan, {
    method: 'POST',
    body: payload,
  });
}
