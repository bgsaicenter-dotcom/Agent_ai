import { beforeEach, describe, expect, it } from 'vitest';
import { ConnectorRealtimeProcessor } from '../services/connectorsRealtime';
import { useConnectorStore } from '../stores/useConnectorStore';

describe('Deployment, Cloud, CI/CD, Database & Monitoring Connectors', () => {
  beforeEach(() => {
    useConnectorStore.setState({
      accounts: [],
      approvals: [],
      activities: [],
    });
  });

  it('includes all required DevOps & Cloud categories without duplicating existing connectors', () => {
    const catalogue = useConnectorStore.getState().catalogue;
    const slugs = catalogue.map((c) => c.slug);
    // Ensure no duplicate slugs exist
    expect(new Set(slugs).size).toBe(slugs.length);

    const categories = new Set(catalogue.map((c) => c.category));
    expect(categories.has('Deployment')).toBe(true);
    expect(categories.has('Cloud Infrastructure')).toBe(true);
    expect(categories.has('CI/CD')).toBe(true);
    expect(categories.has('Source Code Management')).toBe(true);
    expect(categories.has('Container Management')).toBe(true);
    expect(categories.has('Infrastructure as Code')).toBe(true);
    expect(categories.has('Database')).toBe(true);
    expect(categories.has('Domain & Networking')).toBe(true);
    expect(categories.has('Monitoring & Observability')).toBe(true);
  });

  it('configures Vercel with official remote MCP endpoint and project selection support', () => {
    const store = useConnectorStore.getState();
    const vercel = store.catalogue.find((c) => c.slug === 'vercel');
    expect(vercel).toBeDefined();
    expect(vercel?.remoteMcpEndpoint).toBe('https://mcp.vercel.com');
    expect(vercel?.supportsProjectSelection).toBe(true);

    const acc = store.initiateStandardConnection(vercel!, ['read_info', 'search_info']);
    expect(acc.serverUrl).toBe('https://mcp.vercel.com');
    expect(acc.supportsProjectSelection).toBe(true);

    useConnectorStore.getState().setDefaultProjectAndEnvironment(acc.id, 'prj_web', 'preview');
    const updated = useConnectorStore.getState().accounts[0];
    expect(updated.defaultProjectId).toBe('prj_web');
    expect(updated.defaultEnvironment).toBe('preview');
  });

  it('processes real-time deployment and rollback events with deduplication', () => {
    const proc = new ConnectorRealtimeProcessor();
    expect(
      proc.accept({
        eventId: 'dep_1',
        seq: 1,
        timestamp: '2026-12-14T14:45:00Z',
        type: 'deployment.started',
        accountId: 'acc_vercel_1',
      })
    ).toBe(true);
    expect(
      proc.accept({
        eventId: 'dep_1',
        seq: 2,
        timestamp: '2026-12-14T14:45:05Z',
        type: 'deployment.completed',
        accountId: 'acc_vercel_1',
      })
    ).toBe(false);
  });
});
