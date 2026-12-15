export type CallPermissionKey =
  | 'microphone'
  | 'notifications'
  | 'contacts'
  | 'phone'
  | 'call_logs'
  | 'background_service'
  | 'default_dialer';

export type PermissionStatus =
  | 'granted'
  | 'denied'
  | 'prompt'
  | 'unsupported'
  | 'requires_native_app';

export type AnsweringMode =
  | 'all_eligible'
  | 'unknown_only'
  | 'selected_contacts'
  | 'unanswered_only'
  | 'manual_only';

export type CallDirection = 'incoming' | 'outgoing' | 'missed' | 'ai_attended';

export type ActiveCallStatus =
  | 'ringing'
  | 'ai_disclosing'
  | 'ai_active'
  | 'manual_active'
  | 'handover_requested'
  | 'ended';

export interface CallPermissionDescriptor {
  key: CallPermissionKey;
  label: string;
  reason: string;
  status: PermissionStatus;
  platformNote: string;
  requestableInBrowser: boolean;
}

export interface CallHandlingRules {
  aiAssistantEnabled: boolean;
  answeringMode: AnsweringMode;
  answerDelaySeconds: number;
  workingHoursEnabled: boolean;
  workingHoursStart: string; // HH:MM
  workingHoursEnd: string;   // HH:MM
  dndEnabled: boolean;
  excludedContacts: string[];
  priorityContacts: string[];
  selectedContacts: string[];
  shareAvailabilityWithCallers: boolean;
  availabilityNote: string;
  requireRecordingConsent: boolean;
  retentionDays: number;
  telephonyProvider:
    | 'none_configured'
    | 'n8n_webhook'
    | 'sip_voip'
    | 'cloud_telephony'
    | 'native_android_bridge';
}

export interface CallTranscriptTurn {
  id: string;
  speaker: 'caller' | 'ai' | 'user';
  text: string;
  timestamp: string;
  intentId?: string;
}

export interface CallSummary {
  callerName: string | null;
  purpose: string | null;
  collectedMessage: string | null;
  callbackRequested: boolean;
  callbackPreferredTime: string | null;
  extractionMethod: 'deterministic';
}

export interface CallRecord {
  id: string;
  callerName: string;
  phoneNumber: string;
  direction: CallDirection;
  startedAt: string;
  durationSeconds: number;
  aiAttended: boolean;
  handoverOccurred: boolean;
  summary: CallSummary;
  transcript: CallTranscriptTurn[];
}

export interface CallbackRequest {
  id: string;
  callId: string;
  callerName: string;
  phoneNumber: string;
  purpose: string;
  preferredTime: string | null;
  createdAt: string;
  status: 'pending' | 'completed';
}

export interface ActiveCallSession {
  id: string;
  callerName: string;
  phoneNumber: string;
  contactAvatarUrl?: string;
  status: ActiveCallStatus;
  startedAt: string;
  answeredAt?: string;
  autoAnswerDeadlineAt?: number | null;
  autoAnswerCancelled?: boolean;
  aiPopupDismissed?: boolean;
  isMuted: boolean;
  isSpeakerOn: boolean;
  aiSpeaking: boolean;
  listeningState?: 'listening' | 'idle';
  consentGranted: boolean;
  telephonyChannel: 'sip_voip' | 'cloud_telephony' | 'native_android_bridge';
  transcript: CallTranscriptTurn[];
}
