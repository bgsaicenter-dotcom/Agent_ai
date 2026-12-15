import { ENV } from '../../utils/env';

export type RealtimeTransportStatus = 'disconnected' | 'connecting' | 'connected' | 'error';

export interface RealtimeEventHandlers {
  onStatusChange?: (status: RealtimeTransportStatus) => void;
  onMessage?: (payload: unknown) => void;
  onError?: (error: Error) => void;
}

/**
 * Typed WebSocket & WebRTC signaling interface for future FastAPI / LiveKit / Realtime API integration.
 */
export class RealtimeVoiceTransport {
  private ws: WebSocket | null = null;
  private peerConnection: RTCPeerConnection | null = null;
  private handlers: RealtimeEventHandlers = {};

  configure(handlers: RealtimeEventHandlers): void {
    this.handlers = handlers;
  }

  connectWebSocket(): void {
    if (!ENV.BACKEND_ENABLED) {
      this.handlers.onStatusChange?.('disconnected');
      return;
    }

    this.handlers.onStatusChange?.('connecting');
    try {
      this.ws = new WebSocket(ENV.WS_URL);
      this.ws.onopen = () => this.handlers.onStatusChange?.('connected');
      this.ws.onclose = () => this.handlers.onStatusChange?.('disconnected');
      this.ws.onerror = () => {
        this.handlers.onStatusChange?.('error');
        this.handlers.onError?.(new Error('WebSocket connection failed'));
      };
      this.ws.onmessage = (event) => {
        try {
          const parsed = JSON.parse(event.data as string);
          this.handlers.onMessage?.(parsed);
        } catch {
          this.handlers.onMessage?.(event.data);
        }
      };
    } catch (err) {
      this.handlers.onStatusChange?.('error');
      this.handlers.onError?.(err instanceof Error ? err : new Error('WebSocket init failed'));
    }
  }

  async initWebRtcPeer(iceServers: RTCIceServer[] = []): Promise<RTCPeerConnection> {
    this.peerConnection = new RTCPeerConnection({ iceServers });
    return this.peerConnection;
  }

  sendJson(payload: Record<string, unknown>): boolean {
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN) {
      return false;
    }
    this.ws.send(JSON.stringify(payload));
    return true;
  }

  disconnect(): void {
    if (this.ws) {
      this.ws.close();
      this.ws = null;
    }
    if (this.peerConnection) {
      this.peerConnection.close();
      this.peerConnection = null;
    }
    this.handlers.onStatusChange?.('disconnected');
  }
}

export const realtimeTransport = new RealtimeVoiceTransport();
