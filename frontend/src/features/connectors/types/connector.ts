export type IntegrationProviderAdapter =
  | 'native_mcp'
  | 'composio'
  | 'zapier'
  | 'backend_local'
  | 'custom_api';

export type ConnectorCategory =
  | 'Communication'
  | 'Productivity'
  | 'Development'
  | 'Source Code Management'
  | 'Deployment'
  | 'Cloud Infrastructure'
  | 'CI/CD'
  | 'Container Management'
  | 'Infrastructure as Code'
  | 'Database'
  | 'Domain & Networking'
  | 'Monitoring & Observability'
  | 'Automation'
  | 'Cloud & Browser'
  | 'Custom';

export type DeploymentEnvironment =
  | 'development'
  | 'testing'
  | 'staging'
  | 'preview'
  | 'production';

export interface ConnectorProject {
  id: string;
  name: string;
  organizationOrTeam?: string;
  environments: DeploymentEnvironment[];
}

export type ConnectorAvailability =
  | 'available'
  | 'admin_setup_required'
  | 'template'
  | 'unavailable';

export type ConnectorAccountState =
  | 'available'
  | 'not_configured'
  | 'connecting'
  | 'awaiting_authorization'
  | 'verifying'
  | 'discovering'
  | 'connected'
  | 'disabled'
  | 'degraded'
  | 'reconnecting'
  | 'authorization_expired'
  | 'disconnected'
  | 'revoked'
  | 'error'
  | 'backend_unavailable';

export type HumanPermissionCategory =
  | 'read_info'
  | 'search_info'
  | 'create_content'
  | 'modify_info'
  | 'send_comms'
  | 'delete_info'
  | 'execute_external';

export type McpTransportType =
  | 'streamable-http'
  | 'stdio-backend-managed'
  | 'legacy-sse';

export type CustomAuthMethod =
  | 'auto'
  | 'oauth2.1'
  | 'bearer-ref'
  | 'api-key-ref'
  | 'public';

export interface ConnectorCatalogueItem {
  id: string;
  slug: string;
  name: string;
  description: string;
  category: ConnectorCategory;
  iconName: string;
  providerAdapter: IntegrationProviderAdapter;
  availability: ConnectorAvailability;
  supportedPermissions: HumanPermissionCategory[];
  supportsMultipleAccounts: boolean;
  supportsProjectSelection?: boolean;
  remoteMcpEndpoint?: string;
  isCustomTemplate?: boolean;
  documentationUrl: string;
}

export interface DiscoveredTool {
  internalId: string;
  name: string;
  displayName: string;
  description: string;
  permissionCategory: HumanPermissionCategory;
  requiresApproval: boolean;
  enabled: boolean;
  inputSchema?: {
    type: 'object';
    properties: Record<
      string,
      {
        type?: 'string' | 'number' | 'integer' | 'boolean' | 'array' | 'object';
        description?: string;
        enum?: string[];
      }
    >;
    required?: string[];
  };
}

export interface ConnectedAccountRecord {
  id: string;
  connectorSlug: string;
  connectorName: string;
  category: ConnectorCategory;
  iconName: string;
  providerAdapter: IntegrationProviderAdapter;
  accountDisplayName: string;
  accountType: 'personal' | 'work' | 'custom_server';
  isDefault: boolean;
  state: ConnectorAccountState;
  enabled: boolean;
  grantedCategories: HumanPermissionCategory[];
  scopes: string[];
  /** Custom MCP server fields (optional for standard apps) */
  isCustomMcp: boolean;
  serverUrl?: string;
  transportType?: McpTransportType;
  authMethod?: CustomAuthMethod;
  credentialRef?: string;
  stdioPresetId?: string;
  protocolVersion?: string;
  timeoutSeconds?: number;
  /** Discovered dynamically by backend only */
  discoveredTools: DiscoveredTool[];
  projects?: ConnectorProject[];
  defaultProjectId?: string;
  defaultEnvironment?: DeploymentEnvironment;
  supportsProjectSelection?: boolean;
  lastVerifiedAt?: string;
  lastErrorUserMessage?: string;
  lastErrorTechnical?: string;
  conversationEnabled: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface ConnectorApprovalRequest {
  id: string;
  accountId: string;
  applicationName: string;
  accountDisplayName: string;
  whatWillHappen: string;
  targetOrRecipient: string;
  proposedChanges: Record<string, unknown>;
  expectedConsequences: string;
  toolName: string;
  parameterHash: string;
  expiresAt: string;
  status: 'pending' | 'approved' | 'rejected' | 'expired';
  deploymentMetadata?: {
    platform: string;
    organizationOrTeam?: string;
    projectName: string;
    targetEnvironment: DeploymentEnvironment;
    repository?: string;
    branch?: string;
    commitOrRelease?: string;
    potentialDowntime?: string;
    estimatedCostImpact?: string;
    rollbackAvailable?: boolean;
  };
}

export interface ConnectorActivityEntry {
  id: string;
  timestamp: string;
  applicationName: string;
  accountDisplayName?: string;
  actionDescription: string;
  status: 'success' | 'failed' | 'pending_approval' | 'denied' | 'info';
  resultSummary: string;
  approvalStatus?: 'not_required' | 'approved' | 'rejected' | 'pending';
  failureReason?: string;
  technicalDetails?: string;
}

export type ConnectorRealtimeEventType =
  | 'connection.initiated'
  | 'authorization.required'
  | 'authorization.completed'
  | 'authorization.failed'
  | 'account.verified'
  | 'tools.discovered'
  | 'tools.availability_changed'
  | 'connector.status_changed'
  | 'execution.started'
  | 'execution.progress'
  | 'approval.requested'
  | 'approval.completed'
  | 'execution.completed'
  | 'execution.failed'
  | 'account.disconnected'
  | 'account.revoked'
  | 'deployment.started'
  | 'build.started'
  | 'build.completed'
  | 'build.failed'
  | 'deployment.completed'
  | 'deployment.failed'
  | 'deployment.cancelled'
  | 'rollback.started'
  | 'rollback.completed'
  | 'pipeline.status_changed'
  | 'server.health_changed'
  | 'monitoring.alert_received';

export interface ConnectorRealtimeEvent {
  eventId: string;
  seq: number;
  timestamp: string;
  type: ConnectorRealtimeEventType;
  accountId: string;
  payload?: Record<string, unknown>;
}
