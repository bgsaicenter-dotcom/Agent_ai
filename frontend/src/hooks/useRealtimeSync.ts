import { useEffect, useRef } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { ConnectorRealtimeProcessor } from '../features/connectors/services/connectorsRealtime';
import type { ConnectorRealtimeEvent } from '../features/connectors/types/connector';
import { QUERY_KEYS, syncOnBackendAvailable } from '../services/backend/synchronization';
import { realtimeTransport } from '../services/websocket/realtimeService';
import { DEFAULT_POPUP_DURATION_MS, useNotificationStore } from '../stores/useNotificationStore';
import { useSettingsStore } from '../stores/useSettingsStore';
import { useBackendCapabilities } from './useBackendCapabilities';

function notifyFromRealtimeEvent(evt: ConnectorRealtimeEvent) {
  const prefs = useSettingsStore.getState().notifications;
  const push = useNotificationStore.getState().pushNotification;
  const payload = (evt.payload ?? {}) as Record<string, unknown>;
  const label =
    typeof payload.name === 'string'
      ? payload.name
      : typeof payload.connectorId === 'string'
        ? payload.connectorId
        : typeof payload.message === 'string'
          ? payload.message
          : evt.type;

  if (evt.type === 'authorization.completed' || evt.type === 'account.verified') {
    push({
      id: evt.eventId,
      title: 'Connector connected',
      body: `${label} is now ready for use.`,
      category: 'system',
      variant: 'success',
      durationMs: DEFAULT_POPUP_DURATION_MS,
      timestamp: evt.timestamp || new Date().toISOString(),
      route: '/connectors',
    });
  } else if (
    (evt.type === 'authorization.failed' || evt.type === 'execution.failed') &&
    prefs.connectorConnectionFailed
  ) {
    push({
      id: evt.eventId,
      title: evt.type === 'authorization.failed' ? 'Connector authorization failed' : 'Execution failed',
      body: typeof payload.error === 'string' ? payload.error : `${label} reported an error.`,
      category: 'system',
      variant: 'error',
      durationMs: DEFAULT_POPUP_DURATION_MS,
      timestamp: evt.timestamp || new Date().toISOString(),
      route: '/connectors',
    });
  } else if (evt.type === 'authorization.required' && prefs.connectorAuthExpired) {
    push({
      id: evt.eventId,
      title: 'Authorization required',
      body: `Authorize ${label} to continue.`,
      category: 'system',
      variant: 'warning',
      durationMs: DEFAULT_POPUP_DURATION_MS,
      timestamp: evt.timestamp || new Date().toISOString(),
      route: '/connectors',
    });
  } else if (evt.type === 'approval.requested' && prefs.approvalRequested) {
    push({
      id: evt.eventId,
      title: 'Approval required',
      body: `Action pending approval: ${label}.`,
      category: 'approval',
      variant: 'warning',
      durationMs: DEFAULT_POPUP_DURATION_MS,
      timestamp: evt.timestamp || new Date().toISOString(),
      route: '/activity-logs',
    });
  } else if (evt.type === 'execution.completed' && prefs.agentTaskCompleted) {
    push({
      id: evt.eventId,
      title: 'Task completed',
      body: `${label} finished.`,
      category: 'task',
      variant: 'success',
      durationMs: DEFAULT_POPUP_DURATION_MS,
      timestamp: evt.timestamp || new Date().toISOString(),
      route: '/activity-logs',
    });
  }
}

export function useRealtimeSync() {
  const queryClient = useQueryClient();
  const { capabilities } = useBackendCapabilities();
  const processorRef = useRef(new ConnectorRealtimeProcessor());

  useEffect(() => {
    if (!capabilities.websocket) {
      realtimeTransport.disconnect();
      return;
    }

    realtimeTransport.configure({
      onStatusChange: (status) => {
        if (status === 'connected') {
          void syncOnBackendAvailable(queryClient);
        }
      },
      onMessage: (raw) => {
        if (!raw || typeof raw !== 'object') return;
        const evt = raw as ConnectorRealtimeEvent;
        if (!evt.eventId || !evt.type) return;
        if (!processorRef.current.accept(evt)) return;

        notifyFromRealtimeEvent(evt);

        if (
          evt.type.startsWith('connector.') ||
          evt.type.startsWith('account.') ||
          evt.type.startsWith('authorization.') ||
          evt.type.startsWith('tools.')
        ) {
          void queryClient.invalidateQueries({ queryKey: QUERY_KEYS.connectedAccounts });
          void queryClient.invalidateQueries({ queryKey: QUERY_KEYS.connectorActivity });
        }
      },
    });

    realtimeTransport.connectWebSocket();
    return () => {
      realtimeTransport.disconnect();
    };
  }, [capabilities.websocket, queryClient]);
}
