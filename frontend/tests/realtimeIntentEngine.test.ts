import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  mergeIntentDatasets,
  resolveRealtimeIntent,
  validateIntentDataset,
  type RealtimeIntentDataset,
} from '../src/services/nlp/realtimeIntentEngine';

const V3_PATH = path.resolve(__dirname, '../public/data/aether_realtime_intents_v3.json');
const rawV3 = JSON.parse(fs.readFileSync(V3_PATH, 'utf-8')) as unknown;
const v3Dataset = validateIntentDataset(rawV3) as RealtimeIntentDataset;

describe('realtimeIntentEngine with aether_realtime_intents_v3.json (370 intents)', () => {
  it('validates all 370 intents and 1462 utterances from v3 JSON', () => {
    expect(v3Dataset).not.toBeNull();
    expect(v3Dataset.version).toBe(3);
    expect(v3Dataset.intents.length).toBe(370);
    const totalUtterances = v3Dataset.intents.reduce((sum, i) => sum + i.utterances.length, 0);
    expect(totalUtterances).toBe(1462);
  });

  it('achieves 100% intent resolution across all 370 intents and 1462 utterances', () => {
    let passedUtterances = 0;
    let totalUtterances = 0;
    const ctx = {
      userDisplayName: 'Aditya',
      language: 'en-US',
      lastUserQuestion: 'What is CPU?',
      lastAssistantReply: 'CPU stands for Central Processing Unit.',
      isBackendOnline: false,
      isMicEnabled: true,
      isSessionActive: true,
    };

    for (const intent of v3Dataset.intents) {
      for (const utt of intent.utterances) {
        totalUtterances += 1;
        const res = resolveRealtimeIntent(utt, ctx, v3Dataset);
        if (res.intentId === intent.id) {
          passedUtterances += 1;
        }
      }
    }

    expect(totalUtterances).toBe(1462);
    expect(passedUtterances).toBe(1462);
  });

  it('dispatches live services, arithmetic, unavailable services, and voice control accurately', () => {
    expect(resolveRealtimeIntent('What is today’s date?', {}, v3Dataset).reply).toContain("Today's date is");
    expect(resolveRealtimeIntent('Is this a leap year?', {}, v3Dataset).intentId).toBe('leap_year');
    expect(resolveRealtimeIntent('What is my time zone?', {}, v3Dataset).reply).toContain('UTC');
    expect(resolveRealtimeIntent('What is 25 plus 17?', {}, v3Dataset).reply).toContain('42');
    expect(resolveRealtimeIntent('Calculate 12 times 8', {}, v3Dataset).reply).toContain('96');

    const weather = resolveRealtimeIntent('What is the weather now?', {}, v3Dataset);
    expect(weather.intentId).toBe('weather');
    expect(weather.reply).toContain('cannot access');

    const stop = resolveRealtimeIntent('Stop talking', {}, v3Dataset);
    expect(stop.controlAction).toBe('cancel_active_audio_and_generation');
  });

  it('handles compound requests, capability guidance, ambiguity, and unsupported queries', () => {
    // Must not match greeting for compound request
    const compound = resolveRealtimeIntent('Hello, can you create a website for me?', {}, v3Dataset);
    expect(compound.intentId).not.toBe('greeting');

    const website = resolveRealtimeIntent('Build me a website', {}, v3Dataset);
    expect(website.requiresConfiguration).toBe(true);
    expect(website.reply).toContain('will not execute');

    const unsupported = resolveRealtimeIntent('quantum flux capacitor recipe xyz123', {}, v3Dataset);
    expect(unsupported.intentId).toBe('unknown_request');
    expect(unsupported.reply).toContain('do not have a predefined answer');

    // Conservative ambiguity detection on custom close-tie intents
    const customTie: RealtimeIntentDataset = {
      version: 3,
      intents: [
        { id: 'alpha_status', utterances: ['system status alpha'], responses: ['Alpha'] },
        { id: 'beta_status', utterances: ['system status beta'], responses: ['Beta'] },
      ],
    };
    const ambig = resolveRealtimeIntent('system status', {}, customTie);
    expect(ambig.ambiguous).toBe(true);
  });

  it('supports dynamic merging of future JSON datasets without code changes', () => {
    const patch: RealtimeIntentDataset = {
      version: 3,
      intents: [
        {
          id: 'custom_faq_test',
          handler: 'static_response',
          category: 'basic_knowledge',
          utterances: ['What is Aether custom merge?'],
          responses: ['Merged dynamically at runtime.'],
        },
      ],
    };
    const merged = mergeIntentDatasets(v3Dataset, patch);
    expect(merged.intents.length).toBe(371);
    const res = resolveRealtimeIntent('What is Aether custom merge?', {}, merged);
    expect(res.reply).toBe('Merged dynamically at runtime.');
  });
});
