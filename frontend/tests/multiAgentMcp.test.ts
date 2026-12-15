import { describe, expect, it } from 'vitest';
import type { ConnectedAccountRecord, DiscoveredTool } from '../src/features/connectors/types/connector';
import { ORCHESTRATION_ENDPOINTS } from '../src/services/api/orchestrationApi';
import {
  buildSharedCapabilityInventory,
  evaluateMultiLayerPermissions,
  getConnectorSuites,
  getRecommendedToolsForCategory,
  resolveModelToolCompatibility,
} from '../src/services/mcp/connectionManager';
import { CONNECTOR_CATALOGUE } from '../src/features/connectors/stores/useConnectorStore';
import type { AgentConfig, HarnessConfig } from '../src/types/agent';

const SAMPLE_TOOL_READ: DiscoveredTool = {
  internalId: 'acct_1:github.list_issues',
  name: 'github.list_issues',
  displayName: 'List Issues',
  description: 'List issues in a repository',
  permissionCategory: 'read_info',
  requiresApproval: false,
  enabled: true,
};

const SAMPLE_TOOL_DELETE: DiscoveredTool = {
  internalId: 'acct_1:github.delete_branch',
  name: 'github.delete_branch',
  displayName: 'Delete Branch',
  description: 'Delete a repository branch',
  permissionCategory: 'delete_info',
  requiresApproval: true,
  enabled: true,
};

const SAMPLE_ACCOUNT: ConnectedAccountRecord = {
  id: 'acct_1',
  connectorSlug: 'github',
  connectorName: 'GitHub',
  category: 'Source Code Management',
  iconName: 'GitBranch',
  providerAdapter: 'native_mcp',
  accountDisplayName: 'work-github',
  accountType: 'work',
  isDefault: true,
  state: 'connected',
  enabled: true,
  grantedCategories: ['read_info', 'delete_info'],
  scopes: ['repo'],
  isCustomMcp: false,
  discoveredTools: [SAMPLE_TOOL_READ, SAMPLE_TOOL_DELETE],
  conversationEnabled: true,
  createdAt: '2026-01-01T00:00:00Z',
  updatedAt: '2026-01-01T00:00:00Z',
};

const SAMPLE_HARNESS: HarnessConfig = {
  defaultRequireHumanApproval: false,
  sensitiveOperationsRequiringApproval: {
    sendingEmails: true,
    modifyingRecords: true,
    deletingFiles: true,
    executingExternalActions: true,
  },
  allowedTools: [],
  restrictedTools: [],
  maxGlobalExecutionSteps: 20,
  maxTokenBudget: 32000,
  rateLimitRequestsPerMinute: 30,
  maxRetryLimit: 2,
  globalTimeoutSeconds: 60,
  dataAccessRestrictions: {
    allowPiiAccess: false,
    allowFileSystemWrite: false,
    allowNetworkEgress: true,
    readOnlyDatabaseMode: true,
  },
  validationSettings: {
    validateToolInputs: true,
    validateToolOutputs: true,
    strictSchemaEnforcement: true,
  },
  errorHandlingPreference: 'retry_then_escalate',
};

const SAMPLE_AGENT: AgentConfig = {
  id: 'agent_research',
  name: 'Research Agent',
  description: 'Finds information safely',
  category: 'research',
  model: 'auto',
  systemInstructions: 'Read-only research',
  assignedMcpTools: ['acct_1:github.list_issues'],
  memory: { enabled: true, scope: 'session', maxContextTokens: 8192 },
  permissions: {
    canExecuteExternalTools: true,
    canModifyRecords: false,
    canDeleteResources: false,
    requireHumanApproval: false,
  },
  maxExecutionSteps: 10,
  timeoutSeconds: 45,
  maxRetries: 2,
  enabled: true,
  createdAt: '2026-01-01T00:00:00Z',
  updatedAt: '2026-01-01T00:00:00Z',
};

describe('Multi-Agent Shared MCP Connection Manager', () => {
  it('builds a single shared connection and centralized tool registry from authorized accounts', () => {
    const inventory = buildSharedCapabilityInventory([SAMPLE_ACCOUNT]);
    expect(inventory.connections).toHaveLength(1);
    expect(inventory.connections[0].sessionReuseEnabled).toBe(true);
    expect(inventory.tools).toHaveLength(2);

    const researchTools = getRecommendedToolsForCategory('research', inventory.tools);
    expect(researchTools.map((t) => t.toolName)).toEqual(['github.list_issues']);
  });

  it('enforces multi-layer permissions across agent, account, conversation, and harness', () => {
    const allowedRead = evaluateMultiLayerPermissions({
      account: SAMPLE_ACCOUNT,
      conversationAllowedConnectors: ['github'],
      agent: SAMPLE_AGENT,
      tool: SAMPLE_TOOL_READ,
      harness: SAMPLE_HARNESS,
    });
    expect(allowedRead.allowed).toBe(true);
    expect(allowedRead.requireHumanApproval).toBe(false);

    const blockedDelete = evaluateMultiLayerPermissions({
      account: SAMPLE_ACCOUNT,
      conversationAllowedConnectors: ['github'],
      agent: SAMPLE_AGENT,
      tool: SAMPLE_TOOL_DELETE,
      harness: SAMPLE_HARNESS,
    });
    expect(blockedDelete.allowed).toBe(false);

    const blockedConversation = evaluateMultiLayerPermissions({
      account: SAMPLE_ACCOUNT,
      conversationAllowedConnectors: ['slack'],
      agent: SAMPLE_AGENT,
      tool: SAMPLE_TOOL_READ,
      harness: SAMPLE_HARNESS,
    });
    expect(blockedConversation.allowed).toBe(false);
  });

  it('exposes typed orchestration REST endpoints', () => {
    expect(ORCHESTRATION_ENDPOINTS.sharedConnections).toBe('/mcp/connections/shared');
    expect(ORCHESTRATION_ENDPOINTS.sharedRegistry).toBe('/mcp/registry');
    expect(ORCHESTRATION_ENDPOINTS.supervisorPlan).toBe('/orchestration/supervisor/plan');
    expect(ORCHESTRATION_ENDPOINTS.toolSchema('acct_1', 'tool_a')).toBe(
      '/mcp/accounts/acct_1/tools/tool_a/schema'
    );
  });

  it('checks LLM tool-calling compatibility without losing connector authorizations', () => {
    const models = [
      { id: 'gemini-2.5-pro', name: 'Gemini 2.5 Pro', provider: 'Google', available: true, capabilities: { toolCalling: true } },
      { id: 'llama-chat-only', name: 'Llama Chat', provider: 'Ollama', available: true, capabilities: { toolCalling: false } },
    ];
    expect(resolveModelToolCompatibility('gemini-2.5-pro', models, 2).toolCallingSupported).toBe(true);
    const incompatible = resolveModelToolCompatibility('llama-chat-only', models, 2);
    expect(incompatible.toolCallingSupported).toBe(false);
    expect(incompatible.reason).toContain('preserv');
  });

  it('groups multi-service ecosystems dynamically into suites', () => {
    const suites = getConnectorSuites(CONNECTOR_CATALOGUE);
    const names = suites.map((s) => s.suiteName);
    expect(names).toContain('Google Workspace');
    expect(names).toContain('Microsoft 365');
    expect(names).toContain('AWS');
    expect(names).toContain('GitHub');
  });
});
