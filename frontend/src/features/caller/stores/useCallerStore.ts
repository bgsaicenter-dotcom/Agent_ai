import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type {
  ActiveCallSession,
  CallHandlingRules,
  CallPermissionDescriptor,
  CallPermissionKey,
  CallRecord,
  CallbackRequest,
  PermissionStatus,
} from '../types/caller';

const EMERGENCY_NUMBERS = new Set(['911', '112', '999', '100', '101', '102', '108', '110', '000']);

export function isEmergencyPhoneNumber(phoneNumber: string): boolean {
  const digits = phoneNumber.replace(/[^\d]/g, '');
  return EMERGENCY_NUMBERS.has(digits);
}

const DEFAULT_RULES: CallHandlingRules = {
  aiAssistantEnabled: false,
  answeringMode: 'manual_only',
  answerDelaySeconds: 5,
  workingHoursEnabled: false,
  workingHoursStart: '09:00',
  workingHoursEnd: '18:00',
  dndEnabled: false,
  excludedContacts: [],
  priorityContacts: [],
  selectedContacts: [],
  shareAvailabilityWithCallers: false,
  availabilityNote: '',
  requireRecordingConsent: true,
  retentionDays: 30,
  telephonyProvider: 'none_configured',
};

const INITIAL_PERMISSIONS: Record<CallPermissionKey, CallPermissionDescriptor> = {
  microphone: {
    key: 'microphone',
    label: 'Microphone Access',
    reason: 'Required to capture audio for VoIP/WebRTC calls and voice replies.',
    status: 'prompt',
    platformNote: 'Supported in Browser / PWA via Web Audio API.',
    requestableInBrowser: true,
  },
  notifications: {
    key: 'notifications',
    label: 'Notifications',
    reason: 'Required to alert you of incoming calls, AI handovers, missed calls, and callbacks.',
    status: 'prompt',
    platformNote: 'Supported in Browser / PWA via Web Notifications API.',
    requestableInBrowser: true,
  },
  contacts: {
    key: 'contacts',
    label: 'Authorized Contacts',
    reason: 'Required to identify known callers and enforce selected/excluded contact rules.',
    status: 'requires_native_app',
    platformNote: 'Requires Android/iOS Companion or explicit backend contact sync.',
    requestableInBrowser: false,
  },
  phone: {
    key: 'phone',
    label: 'Phone & Telecom State',
    reason: 'Required by Android Telecom / iOS CallKit to observe incoming call state.',
    status: 'requires_native_app',
    platformNote: 'Not accessible from web browsers or PWAs.',
    requestableInBrowser: false,
  },
  call_logs: {
    key: 'call_logs',
    label: 'Call Log Access',
    reason: 'Required to synchronize cellular call history when authorized on mobile.',
    status: 'requires_native_app',
    platformNote: 'Restricted to Native Android Companion.',
    requestableInBrowser: false,
  },
  background_service: {
    key: 'background_service',
    label: 'Background Service',
    reason: 'Required to maintain active VoIP/telephony signaling when the app is backgrounded.',
    status: 'requires_native_app',
    platformNote: 'Subject to Android battery optimization / iOS PushKit.',
    requestableInBrowser: false,
  },
  default_dialer: {
    key: 'default_dialer',
    label: 'Default Dialer / Call Screening Role',
    reason: 'Required on Android (ROLE_DIALER / CallScreeningService) to screen or manage calls.',
    status: 'requires_native_app',
    platformNote: 'Does not automatically grant cellular downlink audio injection on stock Android.',
    requestableInBrowser: false,
  },
};

export interface EligibilityDecision {
  eligible: boolean;
  reason: string;
}

interface CallerState {
  rules: CallHandlingRules;
  permissions: Record<CallPermissionKey, CallPermissionDescriptor>;
  activeCall: ActiveCallSession | null;
  callHistory: CallRecord[];
  callbacks: CallbackRequest[];
  updateRules: (patch: Partial<CallHandlingRules>) => void;
  setAiAssistantEnabled: (enabled: boolean) => void;
  setActiveCall: (call: ActiveCallSession | null) => void;
  handleIncomingCallEvent: (
    call: Omit<ActiveCallSession, 'status' | 'isMuted' | 'isSpeakerOn' | 'aiSpeaking' | 'consentGranted' | 'transcript'> & {
      isKnownContact?: boolean;
    },
    nowMs?: number
  ) => void;
  answerCallManually: () => void;
  answerCallWithAi: () => void;
  dismissAiPopup: () => void;
  declineCall: () => void;
  tryAutoAnswerIfEligible: (nowMs?: number) => boolean;
  takeOverActiveCall: () => void;
  endActiveCall: () => void;
  addCallRecord: (record: CallRecord) => void;
  deleteCallRecord: (id: string) => void;
  addCallbackRequest: (req: CallbackRequest) => void;
  toggleCallbackStatus: (id: string) => void;
  refreshBrowserPermissions: () => Promise<void>;
  requestBrowserPermission: (key: 'microphone' | 'notifications') => Promise<PermissionStatus>;
  evaluateCallEligibility: (
    phoneNumber: string,
    isKnownContact: boolean,
    now?: Date
  ) => EligibilityDecision;
}

function isWithinWorkingHours(now: Date, startHHMM: string, endHHMM: string): boolean {
  const [sh, sm] = startHHMM.split(':').map((n) => Number.parseInt(n, 10));
  const [eh, em] = endHHMM.split(':').map((n) => Number.parseInt(n, 10));
  if (!Number.isFinite(sh) || !Number.isFinite(eh)) return true;
  const curMin = now.getHours() * 60 + now.getMinutes();
  const startMin = sh * 60 + (sm || 0);
  const endMin = eh * 60 + (em || 0);
  if (startMin <= endMin) return curMin >= startMin && curMin <= endMin;
  return curMin >= startMin || curMin <= endMin;
}

export const useCallerStore = create<CallerState>()(
  persist(
    (set, get) => ({
      rules: DEFAULT_RULES,
      permissions: INITIAL_PERMISSIONS,
      activeCall: null,
      callHistory: [],
      callbacks: [],

      updateRules: (patch) =>
        set((state) => ({
          rules: { ...state.rules, ...patch },
        })),

      setAiAssistantEnabled: (enabled) =>
        set((state) => ({
          rules: {
            ...state.rules,
            aiAssistantEnabled: enabled,
            answeringMode:
              enabled && state.rules.answeringMode === 'manual_only'
                ? 'all_eligible'
                : !enabled
                ? 'manual_only'
                : state.rules.answeringMode,
          },
          // Immediately cancel any pending automatic answering when AI is disabled
          activeCall:
            !enabled && state.activeCall && state.activeCall.status === 'ringing'
              ? {
                  ...state.activeCall,
                  autoAnswerDeadlineAt: null,
                  autoAnswerCancelled: true,
                }
              : state.activeCall,
        })),

      setActiveCall: (call) => set({ activeCall: call }),

      handleIncomingCallEvent: (call, nowMs = Date.now()) => {
        const current = get().activeCall;
        if (current && current.id === call.id) return;
        const eligibility = get().evaluateCallEligibility(
          call.phoneNumber,
          Boolean(call.isKnownContact),
          new Date(nowMs)
        );
        const delayMs = Math.max(0, get().rules.answerDelaySeconds) * 1000;
        set({
          activeCall: {
            id: call.id,
            callerName: call.callerName,
            phoneNumber: call.phoneNumber,
            contactAvatarUrl: call.contactAvatarUrl,
            telephonyChannel: call.telephonyChannel,
            startedAt: call.startedAt,
            status: 'ringing',
            autoAnswerDeadlineAt: eligibility.eligible ? nowMs + delayMs : null,
            autoAnswerCancelled: !eligibility.eligible,
            aiPopupDismissed: false,
            isMuted: false,
            isSpeakerOn: false,
            aiSpeaking: false,
            listeningState: 'idle',
            consentGranted: false,
            transcript: [],
          },
        });
      },

      answerCallManually: () => {
        if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
          window.speechSynthesis.cancel();
        }
        set((state) => {
          if (!state.activeCall) return state;
          return {
            activeCall: {
              ...state.activeCall,
              status: 'manual_active',
              answeredAt: state.activeCall.answeredAt || new Date().toISOString(),
              autoAnswerDeadlineAt: null,
              autoAnswerCancelled: true,
              aiSpeaking: false,
              listeningState: 'idle',
            },
          };
        });
      },

      answerCallWithAi: () => {
        set((state) => {
          if (!state.activeCall || state.activeCall.status !== 'ringing') return state;
          if (state.activeCall.autoAnswerCancelled && !state.rules.aiAssistantEnabled) {
            return state;
          }
          return {
            activeCall: {
              ...state.activeCall,
              status: 'ai_disclosing',
              answeredAt: new Date().toISOString(),
              autoAnswerDeadlineAt: null,
              aiSpeaking: true,
              listeningState: 'listening',
            },
          };
        });
      },

      dismissAiPopup: () =>
        set((state) => {
          if (!state.activeCall) return state;
          return {
            activeCall: {
              ...state.activeCall,
              aiPopupDismissed: true,
              autoAnswerDeadlineAt: null,
              autoAnswerCancelled: true,
            },
          };
        }),

      declineCall: () => {
        if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
          window.speechSynthesis.cancel();
        }
        // Explicit decline immediately cancels pending AI answering and ends ringing
        set({ activeCall: null });
      },

      tryAutoAnswerIfEligible: (nowMs = Date.now()) => {
        const state = get();
        const call = state.activeCall;
        if (
          !call ||
          call.status !== 'ringing' ||
          call.autoAnswerCancelled ||
          call.autoAnswerDeadlineAt == null ||
          !state.rules.aiAssistantEnabled
        ) {
          return false;
        }
        if (nowMs < call.autoAnswerDeadlineAt) {
          return false;
        }
        const eligibility = state.evaluateCallEligibility(
          call.phoneNumber,
          false,
          new Date(nowMs)
        );
        if (!eligibility.eligible) {
          set({
            activeCall: {
              ...call,
              autoAnswerDeadlineAt: null,
              autoAnswerCancelled: true,
            },
          });
          return false;
        }
        set({
          activeCall: {
            ...call,
            status: 'ai_disclosing',
            answeredAt: new Date(nowMs).toISOString(),
            autoAnswerDeadlineAt: null,
            aiSpeaking: true,
            listeningState: 'listening',
          },
        });
        return true;
      },

      takeOverActiveCall: () => {
        if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
          window.speechSynthesis.cancel();
        }
        set((state) => {
          if (!state.activeCall) return state;
          return {
            activeCall: {
              ...state.activeCall,
              status: 'manual_active',
              aiSpeaking: false,
            },
          };
        });
      },

      endActiveCall: () => {
        if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
          window.speechSynthesis.cancel();
        }
        set({ activeCall: null });
      },

      addCallRecord: (record) =>
        set((state) => ({
          callHistory: [record, ...state.callHistory],
        })),

      deleteCallRecord: (id) =>
        set((state) => ({
          callHistory: state.callHistory.filter((c) => c.id !== id),
        })),

      addCallbackRequest: (req) =>
        set((state) => ({
          callbacks: [req, ...state.callbacks],
        })),

      toggleCallbackStatus: (id) =>
        set((state) => ({
          callbacks: state.callbacks.map((c) =>
            c.id === id ? { ...c, status: c.status === 'pending' ? 'completed' : 'pending' } : c
          ),
        })),

      refreshBrowserPermissions: async () => {
        if (typeof navigator === 'undefined') return;
        let micStatus: PermissionStatus = navigator.mediaDevices ? 'prompt' : 'unsupported';
        if (navigator.permissions?.query) {
          try {
            const res = await navigator.permissions.query({
              name: 'microphone' as PermissionName,
            });
            micStatus = res.state as PermissionStatus;
          } catch {
            // Fallback
          }
        }

        let notifStatus: PermissionStatus = 'unsupported';
        if (typeof Notification !== 'undefined') {
          notifStatus =
            Notification.permission === 'default'
              ? 'prompt'
              : (Notification.permission as PermissionStatus);
        }

        set((state) => ({
          permissions: {
            ...state.permissions,
            microphone: { ...state.permissions.microphone, status: micStatus },
            notifications: { ...state.permissions.notifications, status: notifStatus },
          },
        }));
      },

      requestBrowserPermission: async (key) => {
        let nextStatus: PermissionStatus = 'unsupported';
        if (key === 'microphone' && typeof navigator !== 'undefined' && navigator.mediaDevices) {
          try {
            const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
            stream.getTracks().forEach((t) => t.stop());
            nextStatus = 'granted';
          } catch {
            nextStatus = 'denied';
          }
        } else if (key === 'notifications' && typeof Notification !== 'undefined') {
          try {
            const res = await Notification.requestPermission();
            nextStatus = res === 'default' ? 'prompt' : (res as PermissionStatus);
          } catch {
            nextStatus = 'denied';
          }
        }

        set((state) => ({
          permissions: {
            ...state.permissions,
            [key]: { ...state.permissions[key], status: nextStatus },
          },
        }));
        return nextStatus;
      },

      evaluateCallEligibility: (phoneNumber, isKnownContact, now = new Date()) => {
        if (isEmergencyPhoneNumber(phoneNumber)) {
          return {
            eligible: false,
            reason: 'Emergency numbers are never intercepted by AI.',
          };
        }

        const { rules } = get();
        if (!rules.aiAssistantEnabled || rules.answeringMode === 'manual_only') {
          return {
            eligible: false,
            reason: 'AI Call Assistant is disabled or set to manual answering.',
          };
        }

        if (rules.dndEnabled) {
          return {
            eligible: false,
            reason: 'Do Not Disturb is active.',
          };
        }

        const normalized = phoneNumber.replace(/[^\d+]/g, '');
        if (rules.excludedContacts.some((c) => c.replace(/[^\d+]/g, '') === normalized)) {
          return {
            eligible: false,
            reason: 'Caller is in excluded contacts.',
          };
        }

        if (
          rules.workingHoursEnabled &&
          !isWithinWorkingHours(now, rules.workingHoursStart, rules.workingHoursEnd)
        ) {
          return {
            eligible: false,
            reason: 'Outside configured working hours.',
          };
        }

        if (rules.answeringMode === 'unknown_only' && isKnownContact) {
          return {
            eligible: false,
            reason: 'Configured to answer unknown callers only.',
          };
        }

        if (
          rules.answeringMode === 'selected_contacts' &&
          !rules.selectedContacts.some((c) => c.replace(/[^\d+]/g, '') === normalized)
        ) {
          return {
            eligible: false,
            reason: 'Caller is not in selected contacts.',
          };
        }

        return {
          eligible: true,
          reason: `Eligible under "${rules.answeringMode}" rule.`,
        };
      },
    }),
    {
      name: 'aether_caller_preferences',
      partialize: (state) => ({
        rules: state.rules,
        callHistory: state.callHistory,
        callbacks: state.callbacks,
      }),
    }
  )
);
