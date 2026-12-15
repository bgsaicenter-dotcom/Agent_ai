import fs from 'node:fs';
import path from 'node:path';
import { beforeEach, describe, expect, it } from 'vitest';
import {
  buildAiDisclosure,
  extractCallSummary,
  processCallerUtterance,
} from '../src/features/caller/services/callPipelineService';
import {
  isEmergencyPhoneNumber,
  useCallerStore,
} from '../src/features/caller/stores/useCallerStore';
import {
  mergeIntentDatasets,
  validateIntentDataset,
  type RealtimeIntentDataset,
} from '../src/services/nlp/realtimeIntentEngine';

const v3Raw = JSON.parse(
  fs.readFileSync(path.resolve(__dirname, '../public/data/aether_realtime_intents_v3.json'), 'utf-8')
) as unknown;
const callRaw = JSON.parse(
  fs.readFileSync(path.resolve(__dirname, '../public/data/aether_call_intents.json'), 'utf-8')
) as unknown;

const mergedDataset = mergeIntentDatasets(
  validateIntentDataset(v3Raw) as RealtimeIntentDataset,
  validateIntentDataset(callRaw) as RealtimeIntentDataset
);

describe('Aether AI Caller & Call Assistant module', () => {
  beforeEach(() => {
    useCallerStore.setState({
      rules: {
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
      },
      activeCall: null,
      callHistory: [],
      callbacks: [],
    });
  });

  it('never intercepts emergency numbers even when AI assistant is enabled', () => {
    const store = useCallerStore.getState();
    store.setAiAssistantEnabled(true);
    store.updateRules({ answeringMode: 'all_eligible' });

    for (const num of ['911', '112', '999', '100', '108']) {
      expect(isEmergencyPhoneNumber(num)).toBe(true);
      const decision = useCallerStore.getState().evaluateCallEligibility(num, false);
      expect(decision.eligible).toBe(false);
    }
  });

  it('enforces AI ON/OFF, DND, excluded contacts, and unknown-only rules', () => {
    const store = useCallerStore.getState();
    expect(store.evaluateCallEligibility('+15550101', false).eligible).toBe(false);

    store.setAiAssistantEnabled(true);
    expect(useCallerStore.getState().evaluateCallEligibility('+15550101', false).eligible).toBe(
      true
    );

    store.updateRules({ excludedContacts: ['+15550101'] });
    expect(useCallerStore.getState().evaluateCallEligibility('+15550101', false).eligible).toBe(
      false
    );

    store.updateRules({ excludedContacts: [], answeringMode: 'unknown_only' });
    expect(useCallerStore.getState().evaluateCallEligibility('+15550202', true).eligible).toBe(
      false
    );
    expect(useCallerStore.getState().evaluateCallEligibility('+15550202', false).eligible).toBe(
      true
    );

    store.updateRules({ dndEnabled: true });
    expect(useCallerStore.getState().evaluateCallEligibility('+15550202', false).eligible).toBe(
      false
    );

    // Disabling AI immediately blocks auto-answering
    store.updateRules({ dndEnabled: false });
    store.setAiAssistantEnabled(false);
    expect(useCallerStore.getState().evaluateCallEligibility('+15550202', false).eligible).toBe(
      false
    );
  });

  it('integrates v3 and call intents with AI disclosure, handover, and message fallback', () => {
    const disclosure = buildAiDisclosure('Aditya', true);
    expect(disclosure).toContain('Aether');
    expect(disclosure).toContain('AI call assistant');
    expect(disclosure).toContain('Aditya');

    const tech = processCallerUtterance('What is React?', {}, mergedDataset);
    expect(tech.intentId).toBe('faq_react');
    expect(tech.reply).toContain('JavaScript library');

    const callback = processCallerUtterance('Can they call me back?', {}, mergedDataset);
    expect(callback.intentId).toBe('call_callback_request');

    const handover = processCallerUtterance('Let me speak to the user', {}, mergedDataset);
    expect(handover.shouldRequestHandover).toBe(true);

    const unsupported = processCallerUtterance(
      'Can you approve my wire transfer xyz999?',
      {},
      mergedDataset
    );
    expect(unsupported.reply).toContain('collect a message');
  });

  it('deterministically extracts call summaries without an LLM', () => {
    const summary = extractCallSummary([
      {
        id: '1',
        speaker: 'caller',
        text: 'Hi, my name is Priya Sharma and I am calling about the project meeting.',
        timestamp: '2026-12-15T12:00:00Z',
      },
      {
        id: '2',
        speaker: 'caller',
        text: 'Please ask them to call me back around 5 pm.',
        timestamp: '2026-12-15T12:00:10Z',
      },
    ]);

    expect(summary.callerName).toBe('Priya Sharma');
    expect(summary.callbackRequested).toBe(true);
    expect(summary.callbackPreferredTime).toBe('5 pm');
    expect(summary.purpose).toContain('project meeting');
    expect(summary.extractionMethod).toBe('deterministic');
  });

  it('handles incoming call popup actions, delayed auto-answering, decline, and takeover', () => {
    const store = useCallerStore.getState();
    store.setAiAssistantEnabled(true);
    store.updateRules({ answerDelaySeconds: 5, answeringMode: 'all_eligible' });

    const t0 = 1_700_000_000_000;
    store.handleIncomingCallEvent(
      {
        id: 'call_1',
        callerName: 'Rohan',
        phoneNumber: '+15550999',
        startedAt: new Date(t0).toISOString(),
        telephonyChannel: 'sip_voip',
      },
      t0
    );

    // Before delay expires, auto-answer must not trigger
    expect(useCallerStore.getState().tryAutoAnswerIfEligible(t0 + 4000)).toBe(false);
    expect(useCallerStore.getState().activeCall?.status).toBe('ringing');

    // After configured delay, eligible call is automatically answered
    expect(useCallerStore.getState().tryAutoAnswerIfEligible(t0 + 5000)).toBe(true);
    expect(useCallerStore.getState().activeCall?.status).toBe('ai_disclosing');

    // Duplicate incoming call event must not reset active call
    useCallerStore.getState().handleIncomingCallEvent(
      {
        id: 'call_1',
        callerName: 'Rohan',
        phoneNumber: '+15550999',
        startedAt: new Date(t0).toISOString(),
        telephonyChannel: 'sip_voip',
      },
      t0 + 5500
    );
    expect(useCallerStore.getState().activeCall?.status).toBe('ai_disclosing');

    // Manual takeover stops AI and keeps call active
    useCallerStore.getState().takeOverActiveCall();
    expect(useCallerStore.getState().activeCall?.status).toBe('manual_active');
    expect(useCallerStore.getState().activeCall?.aiSpeaking).toBe(false);

    // Explicit decline clears call and never triggers AI answering
    useCallerStore.getState().endActiveCall();
    useCallerStore.getState().handleIncomingCallEvent(
      {
        id: 'call_2',
        callerName: 'Caller 2',
        phoneNumber: '+15550888',
        startedAt: new Date(t0).toISOString(),
        telephonyChannel: 'sip_voip',
      },
      t0
    );
    useCallerStore.getState().declineCall();
    expect(useCallerStore.getState().activeCall).toBeNull();
    expect(useCallerStore.getState().tryAutoAnswerIfEligible(t0 + 10_000)).toBe(false);

    // Dismissing AI popup cancels pending auto-answer while preserving manual call
    useCallerStore.getState().handleIncomingCallEvent(
      {
        id: 'call_3',
        callerName: 'Caller 3',
        phoneNumber: '+15550777',
        startedAt: new Date(t0).toISOString(),
        telephonyChannel: 'sip_voip',
      },
      t0
    );
    useCallerStore.getState().dismissAiPopup();
    expect(useCallerStore.getState().activeCall?.aiPopupDismissed).toBe(true);
    expect(useCallerStore.getState().tryAutoAnswerIfEligible(t0 + 10_000)).toBe(false);
  });
});
