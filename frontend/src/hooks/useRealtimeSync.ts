import { useEffect, useRef } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { ConnectorRealtimeProcessor } from '../features/connectors/services/connectorsRealtime';
import type { ConnectorRealtimeEvent } from '../features/connectors/types/connector';
import { QUERY_KEYS, syncOnBackendAvailable } from '../services/backend/synchronization';
import { realtimeTransport } from '../services/websocket/realtimeService';
import { useBackendCapabilities } from './useBackendCapabilities';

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
