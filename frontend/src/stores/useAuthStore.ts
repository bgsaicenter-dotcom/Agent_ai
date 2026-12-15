import { create } from 'zustand';
import type { AuthUser } from '../services/api/authApi';

export type AuthSessionStatus = 'unauthenticated' | 'authenticated' | 'preview';

const PREVIEW_SESSION_KEY = 'aether_preview_session';

function readInitialPreviewStatus(): AuthSessionStatus {
  if (typeof sessionStorage === 'undefined') return 'unauthenticated';
  return sessionStorage.getItem(PREVIEW_SESSION_KEY) === '1'
    ? 'preview'
    : 'unauthenticated';
}

interface AuthStore {
  status: AuthSessionStatus;
  user: AuthUser | null;
  setAuthenticatedUser: (user: AuthUser) => void;
  enterPreviewMode: () => void;
  signOut: () => void;
}

export const useAuthStore = create<AuthStore>((set) => ({
  status: readInitialPreviewStatus(),
  user: null,

  setAuthenticatedUser: (user) => {
    if (typeof sessionStorage !== 'undefined') {
      sessionStorage.removeItem(PREVIEW_SESSION_KEY);
    }
    set({ status: 'authenticated', user });
  },

  enterPreviewMode: () => {
    if (typeof sessionStorage !== 'undefined') {
      sessionStorage.setItem(PREVIEW_SESSION_KEY, '1');
    }
    set({ status: 'preview', user: null });
  },

  signOut: () => {
    if (typeof sessionStorage !== 'undefined') {
      sessionStorage.removeItem(PREVIEW_SESSION_KEY);
    }
    set({ status: 'unauthenticated', user: null });
  },
}));
