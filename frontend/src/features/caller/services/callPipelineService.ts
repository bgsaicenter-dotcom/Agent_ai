import {
  loadRealtimeIntentDataset,
  mergeIntentDatasets,
  resolveRealtimeIntent,
  validateIntentDataset,
  type IntentResolution,
  type LiveRuntimeContext,
  type RealtimeIntentDataset,
} from '../../../services/nlp/realtimeIntentEngine';
import type { CallSummary, CallTranscriptTurn } from '../types/caller';

let mergedCallDataset: RealtimeIntentDataset | null = null;

export async function loadMergedCallDataset(): Promise<RealtimeIntentDataset | null> {
  if (mergedCallDataset) return mergedCallDataset;

  const base = await loadRealtimeIntentDataset('/data/aether_realtime_intents_v3.json');
  let callJson: RealtimeIntentDataset | null = null;
  try {
    if (typeof fetch === 'function') {
      const res = await fetch('/data/aether_call_intents.json', { cache: 'no-store' });
      if (res.ok) {
        callJson = validateIntentDataset(await res.json());
      }
    }
  } catch {
    callJson = null;
  }

  if (base && callJson) {
    mergedCallDataset = mergeIntentDatasets(base, callJson);
  } else {
    mergedCallDataset = base || callJson;
  }
  return mergedCallDataset;
}

export function setMergedCallDatasetForTest(dataset: RealtimeIntentDataset | null): void {
  mergedCallDataset = dataset;
}

export function buildAiDisclosure(userDisplayName?: string, requireConsent = true): string {
  const owner = userDisplayName?.trim() || 'the user';
  const consentClause = requireConsent
    ? ' Please note this call may be transcribed if you continue, or you may ask to speak with them directly.'
    : '';
  return `Hello, I am Aether, an AI call assistant answering on behalf of ${owner}.${consentClause}`;
}

export interface CallTurnContext extends LiveRuntimeContext {
  shareAvailabilityWithCallers?: boolean;
  availabilityNote?: string;
}

export interface CallTurnResult extends IntentResolution {
  shouldRequestHandover?: boolean;
}

export function processCallerUtterance(
  utterance: string,
  ctx: CallTurnContext,
  datasetOverride?: RealtimeIntentDataset | null
): CallTurnResult {
  const dataset = datasetOverride ?? mergedCallDataset;
  const res = resolveRealtimeIntent(utterance, ctx, dataset);

  if (res.intentId === 'call_availability_inquiry') {
    if (ctx.shareAvailabilityWithCallers && ctx.availabilityNote?.trim()) {
      return {
        ...res,
        reply: ctx.availabilityNote.trim(),
      };
    }
    return {
      ...res,
      reply:
        'I cannot share private availability details right now, but I can take a message or record a callback request.',
    };
  }

  if (res.handler === 'call_handover' || res.intentId === 'call_request_human' || res.intentId === 'call_decline_ai') {
    return {
      ...res,
      shouldRequestHandover: true,
    };
  }

  if (res.intentId === 'unknown_request' || res.category === 'fallback') {
    return {
      ...res,
      reply:
        'I do not have an answer for that question. Would you like me to collect a message or notify the user to take over the call?',
    };
  }

  return res;
}

/**
 * Deterministic call summary extraction without an LLM.
 * Extracts only information actually present in caller turns.
 */
export function extractCallSummary(
  turns: CallTranscriptTurn[],
  fallbackCallerName: string | null = null
): CallSummary {
  const callerTurns = turns.filter((t) => t.speaker === 'caller');
  const combined = callerTurns.map((t) => t.text).join(' ');

  let callerName: string | null = fallbackCallerName;
  const nameMatch = combined.match(/\b(?:my name is|this is|i am|i'm)\s+([A-Z][a-z]+(?:\s+[A-Z][a-z]+)?)/);
  if (nameMatch?.[1]) {
    callerName = nameMatch[1].trim();
  }

  const callbackRequested = /\b(call\s*(?:me)?\s*back|callback|return my call|ring me)\b/i.test(combined);

  let callbackPreferredTime: string | null = null;
  const timeMatch = combined.match(/\b(?:at|around|after|before)\s+(\d{1,2}(?::\d{2})?\s*(?:am|pm)?|tomorrow|tonight|this evening|this afternoon)\b/i);
  if (timeMatch?.[1]) {
    callbackPreferredTime = timeMatch[1].trim();
  }

  const purposeTurn = callerTurns.find((t) =>
    /\b(calling about|regarding|appointment|question|urgent|message|callback|meeting|project|issue)\b/i.test(
      t.text
    )
  );
  const purpose = purposeTurn ? purposeTurn.text.trim() : callerTurns[0]?.text.trim() ?? null;

  const messageTurn = callerTurns.find((t) =>
    /\b(tell them|message|let them know|please ask)\b/i.test(t.text)
  );
  const collectedMessage = messageTurn ? messageTurn.text.trim() : null;

  return {
    callerName,
    purpose,
    collectedMessage,
    callbackRequested,
    callbackPreferredTime,
    extractionMethod: 'deterministic',
  };
}
