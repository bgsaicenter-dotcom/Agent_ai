import { beforeEach, describe, expect, it } from 'vitest';
import { AUTH_ENDPOINTS } from '../src/services/api/authApi';
import { useAuthStore } from '../src/stores/useAuthStore';

describe('useAuthStore & Auth Contracts', () => {
  beforeEach(() => {
    useAuthStore.getState().signOut();
  });

  it('starts unauthenticated and transitions cleanly between preview, authenticated, and signed-out states', () => {
    expect(useAuthStore.getState().status).toBe('unauthenticated');

    useAuthStore.getState().enterPreviewMode();
    expect(useAuthStore.getState().status).toBe('preview');
    expect(useAuthStore.getState().user).toBeNull();

    useAuthStore.getState().setAuthenticatedUser({
      id: 'usr_1',
      displayName: 'Aditya',
      email: 'aditya@example.com',
    });
    expect(useAuthStore.getState().status).toBe('authenticated');
    expect(useAuthStore.getState().user?.email).toBe('aditya@example.com');

    useAuthStore.getState().signOut();
    expect(useAuthStore.getState().status).toBe('unauthenticated');
    expect(useAuthStore.getState().user).toBeNull();
  });

  it('exposes typed auth endpoints', () => {
    expect(AUTH_ENDPOINTS.session).toBe('/auth/session');
    expect(AUTH_ENDPOINTS.login).toBe('/auth/login');
    expect(AUTH_ENDPOINTS.register).toBe('/auth/register');
    expect(AUTH_ENDPOINTS.logout).toBe('/auth/logout');
    expect(AUTH_ENDPOINTS.oauthStart('google')).toBe('/auth/oauth/google');
  });
});
