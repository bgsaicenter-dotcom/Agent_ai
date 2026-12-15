import { describe, expect, it } from 'vitest';
import { normalizeSpokenTranscript } from '../src/services/audio/transcriptNormalizer';

describe('normalizeSpokenTranscript (silent auto-correction)', () => {
  it('collapses stutters, capitalizes, and formats questions cleanly', () => {
    expect(normalizeSpokenTranscript('  hello   hello   how are you  ')).toBe(
      'Hello how are you?'
    );
    expect(normalizeSpokenTranscript('can you check my github issues')).toBe(
      'Can you check my github issues?'
    );
  });

  it('adds statement punctuation and preserves non-Latin scripts', () => {
    expect(normalizeSpokenTranscript('build a landing page for my store')).toBe(
      'Build a landing page for my store.'
    );
    expect(normalizeSpokenTranscript('ನಮಸ್ಕಾರ ಹೇಗಿದ್ದೀರಾ', 'kn-IN')).toBe(
      'ನಮಸ್ಕಾರ ಹೇಗಿದ್ದೀರಾ.'
    );
  });
});
