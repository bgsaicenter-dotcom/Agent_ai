import { describe, expect, it } from 'vitest';
import { API_ENDPOINTS } from '../src/services/api/endpoints';
import { formatBytes, formatDuration } from '../src/utils/format';
import { useAppDataStore } from '../src/stores/useAppDataStore';

describe('Frontend Core Utilities & Store', () => {
  it('formats byte sizes and durations accurately', () => {
    expect(formatBytes(0)).toBe('0 B');
    expect(formatBytes(1024)).toBe('1 KB');
    expect(formatDuration(undefined)).toBe('—');
    expect(formatDuration(450)).toBe('450ms');
    expect(formatDuration(1500)).toBe('1.50s');
  });

  it('exposes versioned backend API endpoint paths', () => {
    expect(API_ENDPOINTS.health).toBe('/health');
    expect(API_ENDPOINTS.agents.detail('a1')).toBe('/agents/a1');
    expect(API_ENDPOINTS.connectors.test('c1')).toBe('/mcp/connectors/c1/test');
  });

  it('starts with empty collections and catalogued MCP connectors', () => {
    const state = useAppDataStore.getState();
    expect(state.conversations).toEqual([]);
    expect(state.agents).toEqual([]);
    expect(state.documents).toEqual([]);
    expect(state.workflows).toEqual([]);
    expect(state.connectors.length).toBeGreaterThanOrEqual(13);
  });
});
