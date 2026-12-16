import { create } from 'zustand';

export type NotificationVariant = 'info' | 'success' | 'warning' | 'error';

export interface AppNotification {
  id: string;
  title: string;
  body: string;
  category: 'call' | 'task' | 'approval' | 'system';
  variant?: NotificationVariant;
  durationMs?: number;
  timestamp: string;
  route?: string;
  read: boolean;
}

export type PushNotificationInput = Omit<AppNotification, 'read'> & {
  showPopup?: boolean;
};

interface NotificationState {
  items: AppNotification[];
  activePopups: AppNotification[];
  pushNotification: (n: PushNotificationInput) => void;
  markRead: (id: string) => void;
  markAllRead: () => void;
  dismissNotification: (id: string) => void;
  dismissPopup: (id: string) => void;
  clearAll: () => void;
}

export const DEFAULT_POPUP_DURATION_MS = 5000;

export const useNotificationStore = create<NotificationState>((set) => ({
  items: [],
  activePopups: [],

  pushNotification: ({ showPopup = true, ...n }) =>
    set((state) => {
      if (state.items.some((existing) => existing.id === n.id)) {
        return state;
      }
      const record: AppNotification = {
        ...n,
        durationMs: n.durationMs ?? DEFAULT_POPUP_DURATION_MS,
        variant: n.variant ?? 'info',
        read: false,
      };
      return {
        items: [record, ...state.items].slice(0, 30),
        activePopups: showPopup
          ? [record, ...state.activePopups.filter((p) => p.id !== record.id)].slice(0, 3)
          : state.activePopups,
      };
    }),

  markRead: (id) =>
    set((state) => ({
      items: state.items.map((item) => (item.id === id ? { ...item, read: true } : item)),
    })),

  markAllRead: () =>
    set((state) => ({
      items: state.items.map((item) => ({ ...item, read: true })),
    })),

  dismissNotification: (id) =>
    set((state) => ({
      items: state.items.filter((item) => item.id !== id),
      activePopups: state.activePopups.filter((item) => item.id !== id),
    })),

  dismissPopup: (id) =>
    set((state) => ({
      activePopups: state.activePopups.filter((item) => item.id !== id),
    })),

  clearAll: () => set({ items: [], activePopups: [] }),
}));
