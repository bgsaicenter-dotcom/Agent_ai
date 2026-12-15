import { describe, expect, it } from 'vitest';
import { EMPTY_AUTOMATION_CAPABILITIES } from '../src/services/api/automationsApi';
import { API_ENDPOINTS } from '../src/services/api/endpoints';
import { EMPTY_CAPABILITIES } from '../src/services/backend/capabilities';
import { useAppDataStore } from '../src/stores/useAppDataStore';

describe('Automations & Preserved Workflow Architecture', () => {
  it('keeps automations disabled by default in backend capabilities', () => {
    expect(EMPTY_CAPABILITIES.automations).toBe(false);
    expect(EMPTY_AUTOMATION_CAPABILITIES.scheduled).toBe(false);
    expect(EMPTY_AUTOMATION_CAPABILITIES.recurring).toBe(false);
    expect(EMPTY_AUTOMATION_CAPABILITIES.eventTriggered).toBe(false);
    expect(EMPTY_AUTOMATION_CAPABILITIES.supportedProviders).toEqual([]);
  });

  it('exposes typed automations endpoints', () => {
    expect(API_ENDPOINTS.automations.list).toBe('/automations');
    expect(API_ENDPOINTS.automations.capabilities).toBe('/automations/capabilities');
    expect(API_ENDPOINTS.automations.detail('auto_1')).toBe('/automations/auto_1');
  });

  it('preserves existing workflow store actions for future compatibility', () => {
    const state = useAppDataStore.getState();
    expect(Array.isArray(state.workflows)).toBe(true);
    expect(typeof state.saveWorkflow).toBe('function');
    expect(typeof state.deleteWorkflow).toBe('function');
  });
});
