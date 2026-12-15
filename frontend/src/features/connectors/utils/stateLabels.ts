import type { ConnectorAccountState, HumanPermissionCategory } from '../types/connector';

export const HUMAN_PERMISSION_LABELS: Record<
  HumanPermissionCategory,
  { label: string; description: string; risk: 'low' | 'medium' | 'high' }
> = {
  read_info: {
    label: 'Read information',
    description: 'View messages, files, issues, or records without making changes.',
    risk: 'low',
  },
  search_info: {
    label: 'Search information',
    description: 'Find relevant items across your connected application.',
    risk: 'low',
  },
  create_content: {
    label: 'Create content',
    description: 'Create drafts, tasks, events, or new documents.',
    risk: 'medium',
  },
  modify_info: {
    label: 'Modify existing information',
    description: 'Update existing records, pages, or issue details.',
    risk: 'medium',
  },
  send_comms: {
    label: 'Send communications',
    description: 'Send emails, chat messages, or external notifications.',
    risk: 'high',
  },
  delete_info: {
    label: 'Delete information',
    description: 'Permanently remove files, messages, or records.',
    risk: 'high',
  },
  execute_external: {
    label: 'Execute external operations',
    description: 'Trigger workflows, cloud actions, or external automations.',
    risk: 'high',
  },
};

export function getUserFriendlyStateLabel(state: ConnectorAccountState): {
  label: string;
  variant: 'default' | 'secondary' | 'outline' | 'success' | 'warning' | 'destructive';
} {
  switch (state) {
    case 'connected':
      return { label: 'Connected', variant: 'success' };
    case 'connecting':
    case 'verifying':
    case 'discovering':
    case 'reconnecting':
      return { label: 'Connecting...', variant: 'default' };
    case 'awaiting_authorization':
      return { label: 'Sign-in Required', variant: 'warning' };
    case 'authorization_expired':
      return { label: 'Reconnect Needed', variant: 'warning' };
    case 'degraded':
      return { label: 'Limited', variant: 'warning' };
    case 'disabled':
      return { label: 'Paused', variant: 'secondary' };
    case 'disconnected':
    case 'revoked':
      return { label: 'Disconnected', variant: 'outline' };
    case 'backend_unavailable':
      return { label: 'Backend Offline', variant: 'warning' };
    case 'error':
      return { label: 'Attention Needed', variant: 'destructive' };
    default:
      return { label: 'Not Connected', variant: 'outline' };
  }
}

const ALLOWED_TRANSITIONS: Record<ConnectorAccountState, ConnectorAccountState[]> = {
  available: ['not_configured', 'connecting', 'awaiting_authorization', 'backend_unavailable'],
  not_configured: ['connecting', 'awaiting_authorization', 'disabled', 'backend_unavailable'],
  connecting: [
    'awaiting_authorization',
    'verifying',
    'discovering',
    'connected',
    'backend_unavailable',
    'error',
    'disconnected',
  ],
  awaiting_authorization: ['verifying', 'connected', 'disconnected', 'error', 'backend_unavailable'],
  verifying: ['discovering', 'connected', 'error', 'backend_unavailable'],
  discovering: ['connected', 'degraded', 'error', 'backend_unavailable'],
  connected: [
    'discovering',
    'degraded',
    'reconnecting',
    'authorization_expired',
    'disconnected',
    'revoked',
    'disabled',
    'error',
  ],
  disabled: ['connected', 'disconnected', 'not_configured'],
  degraded: ['connected', 'reconnecting', 'disconnected', 'error'],
  reconnecting: ['connected', 'degraded', 'disconnected', 'error', 'backend_unavailable'],
  authorization_expired: ['awaiting_authorization', 'connecting', 'disconnected', 'revoked'],
  disconnected: ['connecting', 'awaiting_authorization', 'disabled', 'backend_unavailable'],
  revoked: ['connecting', 'awaiting_authorization', 'not_configured'],
  error: ['connecting', 'reconnecting', 'disconnected', 'disabled', 'backend_unavailable'],
  backend_unavailable: ['connecting', 'not_configured', 'disconnected', 'disabled'],
};

export function canTransitionAccountState(
  from: ConnectorAccountState,
  to: ConnectorAccountState
): boolean {
  if (from === to) return true;
  return ALLOWED_TRANSITIONS[from]?.includes(to) ?? false;
}
