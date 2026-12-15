export const API_ENDPOINTS = {
  health: '/health',
  databasesHealth: '/health/databases',
  auth: {
    session: '/auth/session',
  },
  assistant: {
    turn: '/assistant/turn',
    interrupt: '/assistant/interrupt',
    approve: (id: string) => `/assistant/approvals/${id}`,
  },
  conversations: {
    list: '/conversations',
    detail: (id: string) => `/conversations/${id}`,
    export: (id: string) => `/conversations/${id}/export`,
  },
  agents: {
    list: '/agents',
    detail: (id: string) => `/agents/${id}`,
  },
  harness: {
    config: '/harness/config',
  },
  connectors: {
    list: '/mcp/connectors',
    detail: (id: string) => `/mcp/connectors/${id}`,
    test: (id: string) => `/mcp/connectors/${id}/test`,
    connect: (id: string) => `/mcp/connectors/${id}/connect`,
    disconnect: (id: string) => `/mcp/connectors/${id}/disconnect`,
  },
  knowledge: {
    list: '/knowledge/documents',
    upload: '/knowledge/documents/upload',
    detail: (id: string) => `/knowledge/documents/${id}`,
  },
  workflows: {
    list: '/workflows',
    detail: (id: string) => `/workflows/${id}`,
  },
  automations: {
    list: '/automations',
    capabilities: '/automations/capabilities',
    detail: (id: string) => `/automations/${id}`,
  },
  activity: {
    list: '/activity-logs',
  },
  speech: {
    transcribe: '/speech/stt',
    synthesize: '/speech/tts',
  },
  settings: {
    root: '/settings',
  },
} as const;
