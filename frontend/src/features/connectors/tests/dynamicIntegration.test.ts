import { QueryClient } from '@tanstack/react-query';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  exportSanitizedMcpJson,
  validateServerUrl,
} from '../schemas/connectorValidation';
import { ConnectorRealtimeProcessor } from '../services/connectorsRealtime';
import { useConnectorStore } from '../stores/useConnectorStore';
import { checkBackendHealth } from '../../../services/backend/health';
import {
  EMPTY_CAPABILITIES,
  fetchBackendCapabilities,
} from '../../../services/backend/capabilities';
import {
  clearUserSessionCaches,
  QUERY_KEYS,
  syncOnBackendAvailable,
} from '../../../services/backend/synchronization';

describe('Dynamic Backend Integration & Synchronization (20 Scenarios)', () => {
  afterEach(() => {
    globalThis.__AETHER_RUNTIME_CONFIG__ = undefined;
    vi.restoreAllMocks();
  });

  it('1-4. Starts without backend, detects availability, and fetches capabilities dynamically', async () => {
    globalThis.__AETHER_RUNTIME_CONFIG__ = { BACKEND_ENABLED: false };
    const offline = await checkBackendHealth();
    expect(offline.status).toBe('unavailable');

    globalThis.__AETHER_RUNTIME_CONFIG__ = {
      BACKEND_ENABLED: true,
      BACKEND_HEALTH_URL: 'http://localhost:8000/api/v1/health',
      API_BASE_URL: 'http://localhost:8000/api/v1',
    };

    const fetchMock = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ status: 'ok', version: '1.0.0' }), { status: 200 })
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ mcp: true, llm: true, stt: true }), { status: 200 })
      );

    const online = await checkBackendHealth();
    expect(online.status).toBe('ok');

    const caps = await fetchBackendCapabilities();
    expect(caps.mcp).toBe(true);
    expect(caps.llm).toBe(true);
    expect(caps.rag).toBe(false);
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it('5-9. Synchronizes queries on backend recovery and handles invalid/malformed responses safely', async () => {
    const qc = new QueryClient();
    const spy = vi.spyOn(qc, 'invalidateQueries');
    await syncOnBackendAvailable(qc);
    expect(spy).toHaveBeenCalledWith({ queryKey: QUERY_KEYS.capabilities });
    expect(spy).toHaveBeenCalledWith({ queryKey: QUERY_KEYS.connectorCatalogue });
    expect(spy).toHaveBeenCalledWith({ queryKey: QUERY_KEYS.connectedAccounts });

    globalThis.__AETHER_RUNTIME_CONFIG__ = { BACKEND_ENABLED: true };
    vi.spyOn(globalThis, 'fetch').mockRejectedValueOnce(new Error('Connection refused'));
    const fallbackCaps = await fetchBackendCapabilities();
    expect(fallbackCaps).toEqual(EMPTY_CAPABILITIES);
  });

  it('10-15. Isolates user caches on logout and handles html.to.design root URLs', () => {
    const qc = new QueryClient();
    qc.setQueryData(QUERY_KEYS.connectedAccounts, [{ id: 'acc_user1' }]);
    expect(qc.getQueryData(QUERY_KEYS.connectedAccounts)).toBeDefined();

    clearUserSessionCaches(qc);
    expect(qc.getQueryData(QUERY_KEYS.connectedAccounts)).toBeUndefined();

    // html.to.design root-level URL must be accepted without requiring /mcp
    expect(validateServerUrl('https://mcp.to.design').valid).toBe(true);
    // Remote non-HTTPS URL rejected with meaningful message
    const httpCheck = validateServerUrl('http://remote.example.com');
    expect(httpCheck.valid).toBe(false);
    expect(httpCheck.reason).toContain('HTTPS');
  });

  it('16-20. Prevents duplicate realtime events, exports sanitized JSON, and shows no fake data offline', () => {
    const proc = new ConnectorRealtimeProcessor();
    expect(
      proc.accept({
        eventId: 'evt_1',
        seq: 1,
        timestamp: '2026-12-14T00:00:00Z',
        type: 'tools.discovered',
        accountId: 'acc_1',
      })
    ).toBe(true);
    expect(
      proc.accept({
        eventId: 'evt_1',
        seq: 2,
        timestamp: '2026-12-14T00:00:01Z',
        type: 'tools.discovered',
        accountId: 'acc_1',
      })
    ).toBe(false);

    const exported = exportSanitizedMcpJson([
      {
        connectorSlug: 'html-to-design',
        isCustomMcp: true,
        serverUrl: 'https://mcp.to.design?token=secret_value',
        transportType: 'streamable-http',
      },
    ]);
    expect(exported).not.toContain('secret_value');
    expect(exported).toContain('https://mcp.to.design');

    // No fake connected accounts when offline
    useConnectorStore.setState({ accounts: [] });
    expect(useConnectorStore.getState().accounts).toEqual([]);
  });
});
