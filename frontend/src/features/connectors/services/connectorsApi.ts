import { apiRequest } from '../../../services/api/client';
import type {
  ConnectedAccountRecord,
  ConnectorActivityEntry,
  ConnectorApprovalRequest,
  ConnectorCatalogueItem,
  DiscoveredTool,
  HumanPermissionCategory,
} from '../types/connector';

export const CONNECTOR_ENDPOINTS = {
  catalogue: '/connectors/catalogue',
  availability: (slug: string) => `/connectors/catalogue/${slug}/availability`,
  accounts: '/connectors/accounts',
  account: (id: string) => `/connectors/accounts/${id}`,
  initiateAuth: (slug: string) => `/connectors/authorize/${slug}`,
  authStatus: (sessionId: string) => `/connectors/authorize/status/${sessionId}`,
  reauthorize: (id: string) => `/connectors/accounts/${id}/reauthorize`,
  disconnect: (id: string) => `/connectors/accounts/${id}/disconnect`,
  revoke: (id: string) => `/connectors/accounts/${id}/revoke`,
  discoverTools: (id: string) => `/connectors/accounts/${id}/discover`,
  updatePermissions: (id: string) => `/connectors/accounts/${id}/permissions`,
  conversationToggle: (id: string) => `/connectors/accounts/${id}/conversation`,
  customMcp: '/connectors/custom-mcp',
  executeTool: '/connectors/tools/execute',
  cancelExecution: (id: string) => `/connectors/executions/${id}/cancel`,
  approvals: '/connectors/approvals',
  approve: (id: string) => `/connectors/approvals/${id}/approve`,
  reject: (id: string) => `/connectors/approvals/${id}/reject`,
  activity: '/connectors/activity',
  health: '/connectors/health',
} as const;

export const connectorsApi = {
  getCatalogue: () => apiRequest<ConnectorCatalogueItem[]>(CONNECTOR_ENDPOINTS.catalogue),
  checkAvailability: (slug: string) =>
    apiRequest<{ available: boolean; reason?: string }>(CONNECTOR_ENDPOINTS.availability(slug)),
  listAccounts: () => apiRequest<ConnectedAccountRecord[]>(CONNECTOR_ENDPOINTS.accounts),
  initiateAuthorization: (payload: {
    slug: string;
    grantedCategories: HumanPermissionCategory[];
    returnPath: string;
  }) =>
    apiRequest<{ sessionId: string; authorizationUrl?: string; reuseExistingAccountId?: string }>(
      CONNECTOR_ENDPOINTS.initiateAuth(payload.slug),
      { method: 'POST', body: payload }
    ),
  getAuthorizationStatus: (sessionId: string) =>
    apiRequest<{ status: string; account?: ConnectedAccountRecord }>(
      CONNECTOR_ENDPOINTS.authStatus(sessionId)
    ),
  reauthorizeAccount: (id: string) =>
    apiRequest<{ authorizationUrl?: string }>(CONNECTOR_ENDPOINTS.reauthorize(id), {
      method: 'POST',
    }),
  disconnectAccount: (id: string) =>
    apiRequest<ConnectedAccountRecord>(CONNECTOR_ENDPOINTS.disconnect(id), { method: 'POST' }),
  revokeAccount: (id: string) =>
    apiRequest<{ revoked: boolean }>(CONNECTOR_ENDPOINTS.revoke(id), { method: 'POST' }),
  removeAccount: (id: string) =>
    apiRequest<{ deleted: boolean }>(CONNECTOR_ENDPOINTS.account(id), { method: 'DELETE' }),
  discoverTools: (id: string) =>
    apiRequest<DiscoveredTool[]>(CONNECTOR_ENDPOINTS.discoverTools(id), { method: 'POST' }),
  updatePermissions: (id: string, grantedCategories: HumanPermissionCategory[]) =>
    apiRequest<ConnectedAccountRecord>(CONNECTOR_ENDPOINTS.updatePermissions(id), {
      method: 'PATCH',
      body: { grantedCategories },
    }),
  registerCustomMcp: (payload: Partial<ConnectedAccountRecord>) =>
    apiRequest<ConnectedAccountRecord>(CONNECTOR_ENDPOINTS.customMcp, {
      method: 'POST',
      body: payload,
    }),
  approveOperation: (id: string, parameterHash: string) =>
    apiRequest<ConnectorApprovalRequest>(CONNECTOR_ENDPOINTS.approve(id), {
      method: 'POST',
      body: { parameterHash },
    }),
  rejectOperation: (id: string) =>
    apiRequest<ConnectorApprovalRequest>(CONNECTOR_ENDPOINTS.reject(id), { method: 'POST' }),
  listActivity: () => apiRequest<ConnectorActivityEntry[]>(CONNECTOR_ENDPOINTS.activity),
};
