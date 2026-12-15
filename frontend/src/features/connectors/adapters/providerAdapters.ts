import type { IntegrationProviderAdapter } from '../types/connector';

export interface ProviderAdapterInfo {
  id: IntegrationProviderAdapter;
  displayName: string;
  supportsManagedOAuth: boolean;
  supportsHostedConnectLink: boolean;
  description: string;
}

export const PROVIDER_ADAPTERS: Record<IntegrationProviderAdapter, ProviderAdapterInfo> = {
  native_mcp: {
    id: 'native_mcp',
    displayName: 'Native MCP',
    supportsManagedOAuth: true,
    supportsHostedConnectLink: false,
    description: 'Direct Model Context Protocol server integration over Streamable HTTP.',
  },
  composio: {
    id: 'composio',
    displayName: 'Managed Auth (Composio-style)',
    supportsManagedOAuth: true,
    supportsHostedConnectLink: true,
    description:
      'Backend-managed OAuth & hosted Connect Links for seamless multi-account access.',
  },
  zapier: {
    id: 'zapier',
    displayName: 'Zapier MCP',
    supportsManagedOAuth: true,
    supportsHostedConnectLink: true,
    description: 'User-configured Zapier MCP server exposing authorized application actions.',
  },
  backend_local: {
    id: 'backend_local',
    displayName: 'Backend Local Preset',
    supportsManagedOAuth: false,
    supportsHostedConnectLink: false,
    description: 'Administrator-approved sandboxed stdio MCP server executed on the backend.',
  },
  custom_api: {
    id: 'custom_api',
    displayName: 'Custom API Adapter',
    supportsManagedOAuth: false,
    supportsHostedConnectLink: false,
    description: 'Organization-specific REST/OpenAPI service wrapped behind backend MCP.',
  },
};
