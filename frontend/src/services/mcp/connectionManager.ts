import type { DynamicModelInfo } from '../../features/chat/types/chat';
import type {
  ConnectedAccountRecord,
  ConnectorCatalogueItem,
  HumanPermissionCategory,
} from '../../features/connectors/types/connector';
import type { AgentCategory } from '../../types/agent';
import type {
  CentralizedToolRegistryEntry,
  EffectivePermissionDecision,
  McpPromptDescriptor,
  McpResourceDescriptor,
  MultiLayerPermissionContext,
  SharedCapabilityInventory,
  SharedMcpConnection,
} from '../../types/mcpOrchestration';

const CATEGORY_PERMISSION_FIT: Record<AgentCategory, HumanPermissionCategory[]> = {
  supervisor: ['read_info', 'search_info'],
  planning: ['read_info', 'search_info'],
  research: ['read_info', 'search_info'],
  execution: ['read_info', 'search_info', 'create_content', 'modify_info', 'send_comms', 'execute_external'],
  coding: ['read_info', 'search_info', 'create_content', 'modify_info', 'execute_external'],
  database: ['read_info', 'search_info', 'modify_info'],
  testing: ['read_info', 'search_info', 'execute_external'],
  evaluation: ['read_info', 'search_info'],
  custom: ['read_info', 'search_info'],
};

/**
 * Infers eligible agent categories from a tool's permission category so newly
 * discovered backend tools map dynamically without hardcoded connector/tool names.
 */
export function inferEligibleAgentCategories(
  permissionCategory: HumanPermissionCategory
): AgentCategory[] {
  return (Object.keys(CATEGORY_PERMISSION_FIT) as AgentCategory[]).filter((cat) =>
    CATEGORY_PERMISSION_FIT[cat].includes(permissionCategory)
  );
}

/**
 * Builds a single shared MCP Connection Manager & Centralized Tool Registry view
 * directly from authorized accounts without duplicating connections or auth.
 */
export function buildSharedCapabilityInventory(
  accounts: ConnectedAccountRecord[],
  resourcesByAccount: Record<string, McpResourceDescriptor[]> = {},
  promptsByAccount: Record<string, McpPromptDescriptor[]> = {}
): SharedCapabilityInventory {
  const connections: SharedMcpConnection[] = [];
  const tools: CentralizedToolRegistryEntry[] = [];
  const resources: McpResourceDescriptor[] = [];
  const prompts: McpPromptDescriptor[] = [];

  for (const acc of accounts) {
    const accResources = resourcesByAccount[acc.id] ?? [];
    const accPrompts = promptsByAccount[acc.id] ?? [];

    connections.push({
      connectionId: `shared_${acc.id}`,
      accountId: acc.id,
      connectorSlug: acc.connectorSlug,
      connectorName: acc.connectorName,
      accountLabel: acc.accountDisplayName,
      state: acc.state,
      transport: acc.transportType ?? 'streamable-http',
      protocolVersion: acc.protocolVersion,
      sessionReuseEnabled: true,
      maxConcurrentCalls: 4,
      activeCalls: 0,
      toolCount: acc.discoveredTools.length,
      resourceCount: accResources.length,
      promptCount: accPrompts.length,
      lastSyncedAt: acc.lastVerifiedAt,
    });

    for (const tool of acc.discoveredTools) {
      tools.push({
        internalId: tool.internalId,
        toolName: tool.name,
        displayName: tool.displayName,
        description: tool.description,
        connectorSlug: acc.connectorSlug,
        connectorName: acc.connectorName,
        accountId: acc.id,
        permissionCategory: tool.permissionCategory,
        requiresApproval: tool.requiresApproval,
        enabled: tool.enabled,
        inputSchema: tool.inputSchema,
        eligibleCategories: inferEligibleAgentCategories(tool.permissionCategory),
      });
    }

    resources.push(...accResources);
    prompts.push(...accPrompts);
  }

  return { connections, tools, resources, prompts };
}

/**
 * Evaluates the 5-layer permission hierarchy:
 * User/Harness -> Account -> Conversation -> Agent -> Tool.
 * Frontend evaluation mirrors future server-side enforcement; backend remains authoritative.
 */
export function evaluateMultiLayerPermissions(
  ctx: MultiLayerPermissionContext
): EffectivePermissionDecision {
  const { account, conversationAllowedConnectors, agent, tool, harness } = ctx;

  if (!agent.enabled) {
    return { allowed: false, requireHumanApproval: true, blockedReason: 'Agent is disabled.' };
  }

  if (!account.enabled || account.state !== 'connected') {
    return {
      allowed: false,
      requireHumanApproval: true,
      blockedReason: !account.enabled
        ? `Connector "${account.connectorName}" is disabled.`
        : `Connector "${account.connectorName}" is ${account.state}.`,
    };
  }

  if (!tool.enabled) {
    return {
      allowed: false,
      requireHumanApproval: true,
      blockedReason: `Tool "${tool.displayName}" is disabled on this account.`,
    };
  }

  if (harness.restrictedTools.includes(tool.name) || harness.restrictedTools.includes(tool.internalId)) {
    return {
      allowed: false,
      requireHumanApproval: true,
      blockedReason: 'Tool is restricted by Harness policy.',
    };
  }

  if (
    conversationAllowedConnectors &&
    !conversationAllowedConnectors.includes(account.connectorSlug)
  ) {
    return {
      allowed: false,
      requireHumanApproval: true,
      blockedReason: 'Connector is not enabled for this conversation.',
    };
  }

  const assignedToAgent =
    agent.assignedMcpTools.includes(tool.internalId) ||
    agent.assignedMcpTools.includes(tool.name);
  if (!assignedToAgent) {
    return {
      allowed: false,
      requireHumanApproval: true,
      blockedReason: `Tool "${tool.displayName}" is not assigned to ${agent.name}.`,
    };
  }

  if (!agent.permissions.canExecuteExternalTools) {
    return {
      allowed: false,
      requireHumanApproval: true,
      blockedReason: `${agent.name} does not have external tool execution permission.`,
    };
  }

  if (
    (tool.permissionCategory === 'modify_info' || tool.permissionCategory === 'create_content') &&
    !agent.permissions.canModifyRecords
  ) {
    return {
      allowed: false,
      requireHumanApproval: true,
      blockedReason: `${agent.name} is not permitted to create or modify records.`,
    };
  }

  if (tool.permissionCategory === 'delete_info' && !agent.permissions.canDeleteResources) {
    return {
      allowed: false,
      requireHumanApproval: true,
      blockedReason: `${agent.name} is not permitted to delete resources.`,
    };
  }

  const requireHumanApproval =
    harness.defaultRequireHumanApproval ||
    agent.permissions.requireHumanApproval ||
    tool.requiresApproval ||
    tool.permissionCategory === 'send_comms' ||
    tool.permissionCategory === 'modify_info' ||
    tool.permissionCategory === 'delete_info' ||
    tool.permissionCategory === 'execute_external';

  return {
    allowed: true,
    requireHumanApproval,
  };
}

/**
 * Returns discovered tools eligible for a given agent category without granting
 * unrestricted access automatically.
 */
export function getRecommendedToolsForCategory(
  category: AgentCategory,
  registry: CentralizedToolRegistryEntry[]
): CentralizedToolRegistryEntry[] {
  return registry.filter((entry) => entry.enabled && entry.eligibleCategories.includes(category));
}

export interface ModelToolCompatibility {
  toolCallingSupported: boolean;
  reason?: string;
  activeToolsCount: number;
}

/**
 * Evaluates whether the active LLM supports MCP tool execution without altering
 * or revoking any existing connector authorizations when switching models.
 */
export function resolveModelToolCompatibility(
  selectedModelId: string,
  models: DynamicModelInfo[],
  activeToolsCount: number
): ModelToolCompatibility {
  if (models.length === 0) {
    return {
      toolCallingSupported: false,
      reason: 'Connect backend to discover model tool-calling capabilities.',
      activeToolsCount,
    };
  }
  const active = models.find((m) => m.id === selectedModelId);
  if (!active) {
    return {
      toolCallingSupported: true,
      activeToolsCount,
    };
  }
  if (!active.capabilities.toolCalling) {
    return {
      toolCallingSupported: false,
      reason: `${active.name} does not support MCP tool calling. Your connector authorizations remain preserved—switch to a tool-capable model to run actions.`,
      activeToolsCount,
    };
  }
  return { toolCallingSupported: true, activeToolsCount };
}

export interface ConnectorSuiteGroup {
  suiteName: string;
  items: ConnectorCatalogueItem[];
}

const SUITE_RULES: { suiteName: string; match: (item: ConnectorCatalogueItem) => boolean }[] = [
  {
    suiteName: 'Google Workspace',
    match: (i) =>
      i.slug === 'gmail' ||
      i.slug.startsWith('google-') ||
      i.name.toLowerCase().includes('google '),
  },
  {
    suiteName: 'Microsoft 365',
    match: (i) => i.slug.startsWith('microsoft-') || i.slug.startsWith('azure'),
  },
  {
    suiteName: 'AWS',
    match: (i) => i.slug === 'aws' || i.slug.startsWith('aws-') || i.slug === 'route53',
  },
  {
    suiteName: 'GitHub',
    match: (i) => i.slug === 'github' || i.slug.startsWith('github-'),
  },
];

/**
 * Dynamically groups multi-service ecosystems (Google Workspace, Microsoft 365, AWS, GitHub)
 * from catalogue metadata without duplicating connector records.
 */
export function getConnectorSuites(catalogue: ConnectorCatalogueItem[]): ConnectorSuiteGroup[] {
  return SUITE_RULES.map((rule) => ({
    suiteName: rule.suiteName,
    items: catalogue.filter(rule.match),
  })).filter((group) => group.items.length > 0);
}
