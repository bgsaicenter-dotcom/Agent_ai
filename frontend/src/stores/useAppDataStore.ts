import { create } from 'zustand';
import type { ActivityCategory, ActivityLogEntry, ActivitySeverity } from '../types/activity';
import type { AgentConfig, HarnessConfig } from '../types/agent';
import type { TranscriptEntry } from '../types/assistant';
import type { CustomConnectorPayload, McpConnector } from '../types/connector';
import type { Conversation } from '../types/conversation';
import type { KnowledgeCategory, KnowledgeDocument } from '../types/knowledge';
import type { WorkflowDefinition } from '../types/workflow';
import { generateId } from '../utils/format';

const CATALOG_CONNECTORS: McpConnector[] = [
  {
    id: 'mcp_github',
    slug: 'github',
    name: 'GitHub',
    description: 'Repositories, pull requests, issues, code search, and workflow runs.',
    category: 'developer',
    iconName: 'Github',
    status: 'backend_required',
    transportType: 'streamable-http',
    serverUrl: '',
    authMethod: 'oauth2',
    credentialRef: '',
    permissionLevel: 'read',
    timeoutSeconds: 30,
    availableTools: [
      { name: 'github.search_repositories', description: 'Search repositories', permissionLevel: 'read', requiresApproval: false },
      { name: 'github.list_issues', description: 'List repository issues', permissionLevel: 'read', requiresApproval: false },
      { name: 'github.create_pull_request', description: 'Open a pull request', permissionLevel: 'write', requiresApproval: true },
    ],
    isCustom: false,
    enabled: false,
  },
  {
    id: 'mcp_gmail',
    slug: 'gmail',
    name: 'Gmail',
    description: 'Read threads, search messages, draft replies, and send emails with approval.',
    category: 'communication',
    iconName: 'Mail',
    status: 'backend_required',
    transportType: 'streamable-http',
    authMethod: 'oauth2',
    permissionLevel: 'read',
    timeoutSeconds: 30,
    availableTools: [
      { name: 'gmail.search_messages', description: 'Search inbox threads', permissionLevel: 'read', requiresApproval: false },
      { name: 'gmail.draft_email', description: 'Create email draft', permissionLevel: 'write', requiresApproval: false },
      { name: 'gmail.send_email', description: 'Send email message', permissionLevel: 'write', requiresApproval: true },
    ],
    isCustom: false,
    enabled: false,
  },
  {
    id: 'mcp_gcal',
    slug: 'google-calendar',
    name: 'Google Calendar',
    description: 'Inspect schedules, check availability, and manage calendar events.',
    category: 'productivity',
    iconName: 'Calendar',
    status: 'backend_required',
    transportType: 'streamable-http',
    authMethod: 'oauth2',
    permissionLevel: 'read',
    timeoutSeconds: 30,
    availableTools: [
      { name: 'gcal.list_events', description: 'List upcoming events', permissionLevel: 'read', requiresApproval: false },
      { name: 'gcal.create_event', description: 'Schedule calendar event', permissionLevel: 'write', requiresApproval: true },
    ],
    isCustom: false,
    enabled: false,
  },
  {
    id: 'mcp_gdrive',
    slug: 'google-drive',
    name: 'Google Drive',
    description: 'Browse folders, search documents, and retrieve file contents.',
    category: 'productivity',
    iconName: 'HardDrive',
    status: 'backend_required',
    transportType: 'streamable-http',
    authMethod: 'oauth2',
    permissionLevel: 'read',
    timeoutSeconds: 30,
    availableTools: [
      { name: 'gdrive.search_files', description: 'Search Drive files', permissionLevel: 'read', requiresApproval: false },
      { name: 'gdrive.read_file', description: 'Read document content', permissionLevel: 'read', requiresApproval: false },
    ],
    isCustom: false,
    enabled: false,
  },
  {
    id: 'mcp_postgres',
    slug: 'postgresql',
    name: 'PostgreSQL',
    description: 'Schema inspection and parameterized SQL queries managed via backend.',
    category: 'database',
    iconName: 'Database',
    status: 'backend_required',
    transportType: 'stdio-backend-managed',
    commandHint: 'backend-managed: @modelcontextprotocol/server-postgres',
    authMethod: 'bearer-ref',
    permissionLevel: 'read',
    timeoutSeconds: 20,
    availableTools: [
      { name: 'postgres.describe_schema', description: 'Inspect tables and columns', permissionLevel: 'read', requiresApproval: false },
      { name: 'postgres.query_readonly', description: 'Execute read-only SQL query', permissionLevel: 'read', requiresApproval: false },
    ],
    isCustom: false,
    enabled: false,
  },
  {
    id: 'mcp_mongodb',
    slug: 'mongodb',
    name: 'MongoDB',
    description: 'Collection inspection and aggregation pipelines via backend host.',
    category: 'database',
    iconName: 'Layers',
    status: 'backend_required',
    transportType: 'stdio-backend-managed',
    commandHint: 'backend-managed: mongodb-mcp-server',
    authMethod: 'bearer-ref',
    permissionLevel: 'read',
    timeoutSeconds: 20,
    availableTools: [
      { name: 'mongo.list_collections', description: 'List database collections', permissionLevel: 'read', requiresApproval: false },
      { name: 'mongo.find_documents', description: 'Query documents', permissionLevel: 'read', requiresApproval: false },
    ],
    isCustom: false,
    enabled: false,
  },
  {
    id: 'mcp_filesystem',
    slug: 'file-system',
    name: 'File System',
    description: 'Sandboxed workspace file operations executed strictly by the backend.',
    category: 'local_runtime',
    iconName: 'FolderOpen',
    status: 'backend_required',
    transportType: 'stdio-backend-managed',
    commandHint: 'backend-managed: @modelcontextprotocol/server-filesystem',
    authMethod: 'none',
    permissionLevel: 'read',
    timeoutSeconds: 15,
    availableTools: [
      { name: 'fs.list_directory', description: 'List allowed directory', permissionLevel: 'read', requiresApproval: false },
      { name: 'fs.read_file', description: 'Read file content', permissionLevel: 'read', requiresApproval: false },
      { name: 'fs.delete_file', description: 'Delete file', permissionLevel: 'admin', requiresApproval: true },
    ],
    isCustom: false,
    enabled: false,
  },
  {
    id: 'mcp_browser',
    slug: 'browser',
    name: 'Browser',
    description: 'Headless browser navigation, DOM inspection, and web research.',
    category: 'local_runtime',
    iconName: 'Globe',
    status: 'backend_required',
    transportType: 'stdio-backend-managed',
    commandHint: 'backend-managed: playwright-mcp',
    authMethod: 'none',
    permissionLevel: 'read',
    timeoutSeconds: 45,
    availableTools: [
      { name: 'browser.navigate', description: 'Navigate to URL', permissionLevel: 'read', requiresApproval: false },
      { name: 'browser.extract_text', description: 'Extract page content', permissionLevel: 'read', requiresApproval: false },
    ],
    isCustom: false,
    enabled: false,
  },
  {
    id: 'mcp_slack',
    slug: 'slack',
    name: 'Slack',
    description: 'Read channels, summarize threads, and post messages with approval.',
    category: 'communication',
    iconName: 'MessageSquare',
    status: 'backend_required',
    transportType: 'streamable-http',
    authMethod: 'oauth2',
    permissionLevel: 'read',
    timeoutSeconds: 25,
    availableTools: [
      { name: 'slack.list_channels', description: 'List workspace channels', permissionLevel: 'read', requiresApproval: false },
      { name: 'slack.post_message', description: 'Post message to channel', permissionLevel: 'write', requiresApproval: true },
    ],
    isCustom: false,
    enabled: false,
  },
  {
    id: 'mcp_aws',
    slug: 'aws',
    name: 'AWS',
    description: 'Cloud infrastructure inspection, logs, and resource status.',
    category: 'infrastructure',
    iconName: 'Cloud',
    status: 'backend_required',
    transportType: 'streamable-http',
    authMethod: 'api-key-ref',
    permissionLevel: 'read',
    timeoutSeconds: 30,
    availableTools: [
      { name: 'aws.cloudwatch_logs', description: 'Query CloudWatch logs', permissionLevel: 'read', requiresApproval: false },
      { name: 'aws.s3_list', description: 'List S3 buckets/objects', permissionLevel: 'read', requiresApproval: false },
    ],
    isCustom: false,
    enabled: false,
  },
  {
    id: 'mcp_n8n',
    slug: 'n8n',
    name: 'n8n',
    description: 'Trigger and inspect automated n8n workflows via MCP.',
    category: 'automation',
    iconName: 'Workflow',
    status: 'backend_required',
    transportType: 'streamable-http',
    authMethod: 'api-key-ref',
    permissionLevel: 'write',
    timeoutSeconds: 30,
    availableTools: [
      { name: 'n8n.list_workflows', description: 'List n8n workflows', permissionLevel: 'read', requiresApproval: false },
      { name: 'n8n.trigger_workflow', description: 'Trigger workflow execution', permissionLevel: 'write', requiresApproval: true },
    ],
    isCustom: false,
    enabled: false,
  },
  {
    id: 'mcp_custom_api',
    slug: 'custom-api',
    name: 'Custom APIs',
    description: 'Connect OpenAPI / REST services wrapped as backend MCP tools.',
    category: 'custom',
    iconName: 'Webhook',
    status: 'disconnected',
    transportType: 'streamable-http',
    authMethod: 'bearer-ref',
    permissionLevel: 'read',
    timeoutSeconds: 30,
    availableTools: [],
    isCustom: false,
    enabled: false,
  },
  {
    id: 'mcp_custom_server',
    slug: 'custom-mcp-server',
    name: 'Custom MCP Servers',
    description: 'Register any Streamable HTTP or backend-managed stdio MCP server.',
    category: 'custom',
    iconName: 'Server',
    status: 'disconnected',
    transportType: 'streamable-http',
    authMethod: 'none',
    permissionLevel: 'read',
    timeoutSeconds: 30,
    availableTools: [],
    isCustom: false,
    enabled: false,
  },
];

const DEFAULT_HARNESS: HarnessConfig = {
  defaultRequireHumanApproval: true,
  sensitiveOperationsRequiringApproval: {
    sendingEmails: true,
    modifyingRecords: true,
    deletingFiles: true,
    executingExternalActions: true,
  },
  allowedTools: [],
  restrictedTools: ['fs.delete_file', 'gmail.send_email'],
  maxGlobalExecutionSteps: 12,
  maxTokenBudget: 16000,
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

interface AppDataStore {
  conversations: Conversation[];
  agents: AgentConfig[];
  harness: HarnessConfig;
  connectors: McpConnector[];
  documents: KnowledgeDocument[];
  workflows: WorkflowDefinition[];
  activityLogs: ActivityLogEntry[];

  logActivity: (
    category: ActivityCategory,
    severity: ActivitySeverity,
    actor: string,
    action: string,
    summary: string,
    durationMs?: number,
    details?: Record<string, string | number | boolean>
  ) => void;
  clearActivityLogs: () => void;

  // Conversations
  createConversation: (model: string, language: string, title?: string) => Conversation;
  appendMessageToConversation: (conversationId: string, entry: TranscriptEntry) => void;
  renameConversation: (id: string, title: string) => void;
  toggleArchiveConversation: (id: string) => void;
  deleteConversation: (id: string) => void;
  clearAllConversations: () => void;

  // Agents
  createAgent: (agent: Omit<AgentConfig, 'id' | 'createdAt' | 'updatedAt'>) => AgentConfig;
  updateAgent: (id: string, partial: Partial<AgentConfig>) => void;
  deleteAgent: (id: string) => void;
  toggleAgentEnabled: (id: string) => void;

  // Harness
  updateHarness: (partial: Partial<HarnessConfig>) => void;

  // Connectors
  addCustomConnector: (payload: CustomConnectorPayload) => McpConnector;
  updateConnector: (id: string, partial: Partial<McpConnector>) => void;
  removeCustomConnector: (id: string) => void;

  // Knowledge Base
  addDocument: (doc: Omit<KnowledgeDocument, 'id' | 'uploadedAt' | 'status'>) => KnowledgeDocument;
  updateDocumentCategory: (id: string, category: KnowledgeCategory) => void;
  toggleDocumentAccess: (id: string) => void;
  deleteDocument: (id: string) => void;

  // Workflows
  saveWorkflow: (workflow: Omit<WorkflowDefinition, 'id' | 'updatedAt'> & { id?: string }) => WorkflowDefinition;
  deleteWorkflow: (id: string) => void;
  toggleWorkflowEnabled: (id: string) => void;
}

export const useAppDataStore = create<AppDataStore>((set, get) => ({
  conversations: [],
  agents: [],
  harness: DEFAULT_HARNESS,
  connectors: CATALOG_CONNECTORS,
  documents: [],
  workflows: [],
  activityLogs: [],

  logActivity: (category, severity, actor, action, summary, durationMs, details) => {
    const entry: ActivityLogEntry = {
      id: generateId('log'),
      timestamp: new Date().toISOString(),
      category,
      severity,
      actor,
      action,
      summary,
      durationMs,
      details,
    };
    set((state) => ({
      activityLogs: [entry, ...state.activityLogs].slice(0, 500),
    }));
  },

  clearActivityLogs: () => set({ activityLogs: [] }),

  createConversation: (model, language, title) => {
    const now = new Date().toISOString();
    const conv: Conversation = {
      id: generateId('conv'),
      title: title || `Session ${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`,
      createdAt: now,
      updatedAt: now,
      archived: false,
      model,
      language,
      messages: [],
      source: 'local',
    };
    set((state) => ({ conversations: [conv, ...state.conversations] }));
    get().logActivity('user_activity', 'info', 'User', 'conversation.created', `Started local session "${conv.title}"`);
    return conv;
  },

  appendMessageToConversation: (conversationId, entry) => {
    set((state) => ({
      conversations: state.conversations.map((c) =>
        c.id === conversationId
          ? {
              ...c,
              updatedAt: new Date().toISOString(),
              messages: [...c.messages, entry],
            }
          : c
      ),
    }));
  },

  renameConversation: (id, title) => {
    set((state) => ({
      conversations: state.conversations.map((c) =>
        c.id === id ? { ...c, title, updatedAt: new Date().toISOString() } : c
      ),
    }));
    get().logActivity('user_activity', 'info', 'User', 'conversation.renamed', `Renamed conversation to "${title}"`);
  },

  toggleArchiveConversation: (id) => {
    set((state) => ({
      conversations: state.conversations.map((c) =>
        c.id === id ? { ...c, archived: !c.archived, updatedAt: new Date().toISOString() } : c
      ),
    }));
  },

  deleteConversation: (id) => {
    set((state) => ({
      conversations: state.conversations.filter((c) => c.id !== id),
    }));
    get().logActivity('user_activity', 'warning', 'User', 'conversation.deleted', `Deleted local conversation ${id}`);
  },

  clearAllConversations: () => {
    set({ conversations: [] });
    get().logActivity('user_activity', 'warning', 'User', 'conversation.cleared', 'Cleared all local conversation history');
  },

  createAgent: (agentInput) => {
    const now = new Date().toISOString();
    const agent: AgentConfig = {
      ...agentInput,
      id: generateId('agent'),
      createdAt: now,
      updatedAt: now,
    };
    set((state) => ({ agents: [agent, ...state.agents] }));
    get().logActivity('agent_execution', 'info', 'User', 'agent.created', `Configured ${agent.category} agent "${agent.name}"`);
    return agent;
  },

  updateAgent: (id, partial) => {
    set((state) => ({
      agents: state.agents.map((a) =>
        a.id === id ? { ...a, ...partial, updatedAt: new Date().toISOString() } : a
      ),
    }));
    get().logActivity('agent_execution', 'info', 'User', 'agent.updated', `Updated agent configuration (${id})`);
  },

  deleteAgent: (id) => {
    set((state) => ({
      agents: state.agents.filter((a) => a.id !== id),
    }));
    get().logActivity('agent_execution', 'warning', 'User', 'agent.deleted', `Removed agent configuration (${id})`);
  },

  toggleAgentEnabled: (id) => {
    set((state) => ({
      agents: state.agents.map((a) =>
        a.id === id ? { ...a, enabled: !a.enabled, updatedAt: new Date().toISOString() } : a
      ),
    }));
  },

  updateHarness: (partial) => {
    set((state) => ({ harness: { ...state.harness, ...partial } }));
    get().logActivity('system', 'info', 'User', 'harness.updated', 'Updated Harness Engineering execution policy');
  },

  addCustomConnector: (payload) => {
    const connector: McpConnector = {
      id: generateId('mcp'),
      slug: payload.name.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
      name: payload.name,
      description: payload.description,
      category: 'custom',
      iconName: 'Server',
      status: 'configured',
      transportType: payload.transportType,
      serverUrl: payload.serverUrl,
      commandHint: payload.commandHint,
      authMethod: payload.authMethod,
      credentialRef: payload.credentialRef,
      permissionLevel: payload.permissionLevel,
      timeoutSeconds: payload.timeoutSeconds,
      availableTools: [],
      isCustom: true,
      enabled: true,
    };
    set((state) => ({ connectors: [connector, ...state.connectors] }));
    get().logActivity(
      'mcp_connector',
      'info',
      'User',
      'connector.registered',
      `Registered custom MCP connector "${connector.name}" (${connector.transportType})`
    );
    return connector;
  },

  updateConnector: (id, partial) => {
    set((state) => ({
      connectors: state.connectors.map((c) => (c.id === id ? { ...c, ...partial } : c)),
    }));
  },

  removeCustomConnector: (id) => {
    set((state) => ({
      connectors: state.connectors.filter((c) => c.id !== id || !c.isCustom),
    }));
    get().logActivity('mcp_connector', 'warning', 'User', 'connector.removed', `Removed custom MCP connector (${id})`);
  },

  addDocument: (docInput) => {
    const doc: KnowledgeDocument = {
      ...docInput,
      id: generateId('doc'),
      uploadedAt: new Date().toISOString(),
      status: 'awaiting_backend_indexing',
    };
    set((state) => ({ documents: [doc, ...state.documents] }));
    get().logActivity(
      'user_activity',
      'info',
      'User',
      'knowledge.staged',
      `Staged "${doc.name}" (${doc.format.toUpperCase()}) for backend RAG indexing`
    );
    return doc;
  },

  updateDocumentCategory: (id, category) => {
    set((state) => ({
      documents: state.documents.map((d) => (d.id === id ? { ...d, category } : d)),
    }));
  },

  toggleDocumentAccess: (id) => {
    set((state) => ({
      documents: state.documents.map((d) =>
        d.id === id ? { ...d, agentAccessible: !d.agentAccessible } : d
      ),
    }));
  },

  deleteDocument: (id) => {
    set((state) => ({
      documents: state.documents.filter((d) => d.id !== id),
    }));
    get().logActivity('user_activity', 'warning', 'User', 'knowledge.deleted', `Removed document (${id}) from local staging`);
  },

  saveWorkflow: (input) => {
    const now = new Date().toISOString();
    if (input.id) {
      const updated: WorkflowDefinition = {
        id: input.id,
        name: input.name,
        description: input.description,
        enabled: input.enabled,
        nodes: input.nodes,
        edges: input.edges,
        updatedAt: now,
      };
      set((state) => ({
        workflows: state.workflows.map((w) => (w.id === input.id ? updated : w)),
      }));
      get().logActivity('system', 'info', 'User', 'workflow.updated', `Saved workflow "${updated.name}"`);
      return updated;
    }

    const created: WorkflowDefinition = {
      id: generateId('wf'),
      name: input.name,
      description: input.description,
      enabled: input.enabled,
      nodes: input.nodes,
      edges: input.edges,
      updatedAt: now,
    };
    set((state) => ({ workflows: [created, ...state.workflows] }));
    get().logActivity('system', 'info', 'User', 'workflow.created', `Created workflow "${created.name}"`);
    return created;
  },

  deleteWorkflow: (id) => {
    set((state) => ({ workflows: state.workflows.filter((w) => w.id !== id) }));
    get().logActivity('system', 'warning', 'User', 'workflow.deleted', `Deleted workflow (${id})`);
  },

  toggleWorkflowEnabled: (id) => {
    set((state) => ({
      workflows: state.workflows.map((w) =>
        w.id === id ? { ...w, enabled: !w.enabled, updatedAt: new Date().toISOString() } : w
      ),
    }));
  },
}));
