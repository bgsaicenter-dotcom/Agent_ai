import { apiRequest } from '../../../services/api/client';
import type { ActiveCallSession, CallHandlingRules, CallRecord, CallbackRequest } from '../types/caller';

export const callerApi = {
  getCapabilities: () =>
    apiRequest<{
      nativeCellularInBrowser: boolean;
      voipSupported: boolean;
      androidCompanionSupported: boolean;
      iosCallKitSupported: boolean;
      emergencyNumbersBypassed: string[];
      requiresExplicitConsent: boolean;
    }>('/caller/capabilities'),

  getRules: () => apiRequest<Partial<CallHandlingRules>>('/caller/rules'),

  updateRules: (rules: Partial<CallHandlingRules>) =>
    apiRequest<CallHandlingRules>('/caller/rules', {
      method: 'PUT',
      body: JSON.stringify(rules),
    }),

  reconcileActiveCall: () =>
    apiRequest<{
      id: string;
      callerName: string;
      phoneNumber: string;
      status: ActiveCallSession['status'];
      telephonyChannel: ActiveCallSession['telephonyChannel'];
      aiAttended: boolean;
      startedAt: string;
    } | null>('/caller/active'),

  sendCallEvent: (payload: {
    callId: string;
    callerName: string;
    phoneNumber: string;
    event: 'incoming' | 'answer_ai' | 'answer_manual' | 'decline' | 'takeover' | 'ended';
    telephonyChannel: ActiveCallSession['telephonyChannel'];
  }) =>
    apiRequest<{ callId: string; status: string; aiAttended: boolean }>('/caller/events', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  listHistory: () => apiRequest<CallRecord[]>('/caller/history'),

  saveCallRecord: (record: Omit<CallRecord, 'id' | 'startedAt'>) =>
    apiRequest<{ id: string; saved: boolean }>('/caller/history', {
      method: 'POST',
      body: JSON.stringify(record),
    }),

  deleteCallRecord: (callId: string) =>
    apiRequest<{ deleted: boolean }>(`/caller/history/${callId}`, {
      method: 'DELETE',
    }),

  listCallbacks: () => apiRequest<CallbackRequest[]>('/caller/callbacks'),
};
