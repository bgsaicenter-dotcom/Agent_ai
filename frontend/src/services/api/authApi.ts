import { apiRequest } from './client';
import { API_ENDPOINTS } from './endpoints';

export interface AuthUser {
  id: string;
  displayName: string;
  email: string;
  phoneNumber?: string | null;
}

export interface AuthSessionResponse {
  authenticated: boolean;
  user: AuthUser | null;
}

export const AUTH_ENDPOINTS = {
  session: API_ENDPOINTS.auth.session,
  login: '/auth/login',
  register: '/auth/register',
  logout: '/auth/logout',
  oauthStart: (provider: 'google' | 'github') => `/auth/oauth/${provider}`,
} as const;

export const authApi = {
  getSession: () => apiRequest<AuthSessionResponse>(AUTH_ENDPOINTS.session),
  login: (payload: { email: string; password: string }) =>
    apiRequest<AuthSessionResponse>(AUTH_ENDPOINTS.login, {
      method: 'POST',
      body: payload,
    }),
  register: (payload: {
    displayName: string;
    email: string;
    phoneNumber?: string;
    password: string;
  }) =>
    apiRequest<AuthSessionResponse>(AUTH_ENDPOINTS.register, {
      method: 'POST',
      body: payload,
    }),
  updateNotificationContact: (payload: { phoneNumber?: string; email?: string }) =>
    apiRequest<AuthUser>('/auth/notification-contact', {
      method: 'PATCH',
      body: payload,
    }),
  logout: () =>
    apiRequest<{ success: boolean }>(AUTH_ENDPOINTS.logout, {
      method: 'POST',
    }),
};
