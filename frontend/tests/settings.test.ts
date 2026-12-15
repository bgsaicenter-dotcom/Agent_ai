import { beforeEach, describe, expect, it } from 'vitest';
import { SETTINGS_ENDPOINTS } from '../src/services/api/settingsApi';
import { useSettingsStore } from '../src/stores/useSettingsStore';

describe('useSettingsStore', () => {
  beforeEach(() => {
    useSettingsStore.getState().resetDefaults();
  });

  it('updates appearance preferences', () => {
    useSettingsStore.getState().updateAppearance({
      textSize: 'large',
      conversationDensity: 'compact',
      sidebarCollapsedByDefault: true,
      reducedMotion: true,
    });

    const { appearance } = useSettingsStore.getState();
    expect(appearance.textSize).toBe('large');
    expect(appearance.conversationDensity).toBe('compact');
    expect(appearance.sidebarCollapsedByDefault).toBe(true);
    expect(appearance.reducedMotion).toBe(true);
  });

  it('updates notification preferences', () => {
    useSettingsStore.getState().updateNotifications({
      browserNotifications: true,
      deploymentEvents: false,
    });

    const { notifications } = useSettingsStore.getState();
    expect(notifications.browserNotifications).toBe(true);
    expect(notifications.deploymentEvents).toBe(false);
  });

  it('updates privacy retention preferences', () => {
    useSettingsStore.getState().updatePrivacy({
      audioRetentionDays: 14,
      documentRetentionDays: 30,
    });

    const { privacy } = useSettingsStore.getState();
    expect(privacy.audioRetentionDays).toBe(14);
    expect(privacy.documentRetentionDays).toBe(30);
  });

  it('toggles developer settings visibility and resets defaults', () => {
    useSettingsStore.getState().setShowDeveloperSettings(true);
    expect(useSettingsStore.getState().showDeveloperSettings).toBe(true);

    useSettingsStore.getState().resetDefaults();
    expect(useSettingsStore.getState().showDeveloperSettings).toBe(false);
    expect(useSettingsStore.getState().appearance.textSize).toBe('medium');
  });

  it('exposes typed backend settings endpoints', () => {
    expect(SETTINGS_ENDPOINTS.root).toBe('/settings');
    expect(SETTINGS_ENDPOINTS.voiceProviders).toBe('/voice/providers');
    expect(SETTINGS_ENDPOINTS.voiceLanguages).toBe('/voice/languages');
    expect(SETTINGS_ENDPOINTS.notifications).toBe('/notifications/preferences');
    expect(SETTINGS_ENDPOINTS.memory).toBe('/memory');
    expect(SETTINGS_ENDPOINTS.permissions).toBe('/permissions');
  });
});
