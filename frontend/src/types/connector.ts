export type ConnectorCategory =
  | 'developer'
  | 'communication'
  | 'productivity'
  | 'database'
  | 'infrastructure'
  | 'automation'
  | 'local_runtime'
  | 'custom';

export type ConnectorConnectionStatus =
  | 'disconnected'
  | 'backend_required'
  | 'configured'
  | 'error';

export type TransportType = 'streamable-http' | 'stdio-backend-managed';

export type AuthMethod = 'none' | 'oauth2' | 'bearer-ref' | 'api-key-ref' | 'mtls-ref';

export type ToolPermissionLevel = 'read' | 'write' | 'admin';

export interface McpToolDefinition {
  name: string;
  description: string;
  permissionLevel: ToolPermissionLevel;
  requiresApproval: boolean;
}

export interface McpConnector {
  id: string;
  slug: string;
  name: string;
  description: string;
  category: ConnectorCategory;
  iconName: string;
  status: ConnectorConnectionStatus;
  transportType: TransportType;
  serverUrl?: string;
  commandHint?: string;
  authMethod: AuthMethod;
  /** Reference identifier only (e.g. vault://mcp/github). Never store raw secrets in frontend. */
  credentialRef?: string;
  permissionLevel: ToolPermissionLevel;
  timeoutSeconds: number;
  availableTools: McpToolDefinition[];
  lastSyncedAt?: string;
  isCustom: boolean;
  enabled: boolean;
}

export interface CustomConnectorPayload {
  name: string;
  description: string;
  serverUrl: string;
  transportType: TransportType;
  authMethod: AuthMethod;
  credentialRef: string;
  timeoutSeconds: number;
  permissionLevel: ToolPermissionLevel;
  commandHint?: string;
}
