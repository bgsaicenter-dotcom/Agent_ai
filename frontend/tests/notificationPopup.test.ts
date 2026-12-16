import { beforeEach, describe, expect, it } from 'vitest';
import {
  DEFAULT_POPUP_DURATION_MS,
  useNotificationStore,
} from '../src/stores/useNotificationStore';

describe('useNotificationStore popup lifecycle', () => {
  beforeEach(() => {
    useNotificationStore.getState().clearAll();
  });

  it('defaults popup duration to 5000ms and enqueues popup', () => {
    useNotificationStore.getState().pushNotification({
      id: 'login-1',
      title: 'Welcome back, User',
      body: 'Signed in to Aether.',
      category: 'system',
      variant: 'success',
      timestamp: new Date().toISOString(),
    });

    const state = useNotificationStore.getState();
    expect(state.items).toHaveLength(1);
    expect(state.activePopups).toHaveLength(1);
    expect(state.activePopups[0]?.durationMs).toBe(DEFAULT_POPUP_DURATION_MS);
    expect(DEFAULT_POPUP_DURATION_MS).toBe(5000);
  });

  it('dismissPopup removes transient popup without deleting notification history', () => {
    useNotificationStore.getState().pushNotification({
      id: 'login-2',
      title: 'Account created',
      body: 'Ready.',
      category: 'system',
      variant: 'success',
      timestamp: new Date().toISOString(),
    });

    useNotificationStore.getState().dismissPopup('login-2');
    const state = useNotificationStore.getState();
    expect(state.activePopups).toHaveLength(0);
    expect(state.items).toHaveLength(1);
  });

  it('caps activePopups at 3 and supports showPopup: false', () => {
    for (let i = 1; i <= 4; i += 1) {
      useNotificationStore.getState().pushNotification({
        id: `n-${i}`,
        title: `Event ${i}`,
        body: 'Details',
        category: 'task',
        timestamp: new Date().toISOString(),
      });
    }
    expect(useNotificationStore.getState().activePopups).toHaveLength(3);

    useNotificationStore.getState().pushNotification({
      id: 'silent-1',
      title: 'Silent',
      body: 'History only',
      category: 'system',
      showPopup: false,
      timestamp: new Date().toISOString(),
    });
    expect(useNotificationStore.getState().activePopups.some((p) => p.id === 'silent-1')).toBe(false);
    expect(useNotificationStore.getState().items.some((i) => i.id === 'silent-1')).toBe(true);
  });
});
