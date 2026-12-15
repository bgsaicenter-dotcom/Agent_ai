const QUESTION_PREFIXES = [
  'who',
  'what',
  'when',
  'where',
  'why',
  'how',
  'is',
  'are',
  'can',
  'could',
  'would',
  'should',
  'do',
  'does',
  'did',
  'will',
  'have',
  'has',
];

/**
 * Silently normalizes raw STT transcripts (collapsing stutters, spacing,
 * capitalization, and terminal punctuation) without exposing correction UI.
 */
export function normalizeSpokenTranscript(raw: string, language = 'en-US'): string {
  const collapsed = raw.replace(/\s+/g, ' ').trim();
  if (!collapsed) return '';

  // Remove immediate word-level speech stutters (e.g. "hello hello" -> "hello")
  const words = collapsed.split(' ');
  const deduped: string[] = [];
  for (const w of words) {
    const prev = deduped[deduped.length - 1];
    if (prev && prev.toLowerCase() === w.toLowerCase()) continue;
    deduped.push(w);
  }

  let text = deduped.join(' ').trim();
  if (!text) return '';

  // Capitalize first letter for Latin-script languages
  if (language === 'auto' || language.startsWith('en') || /^[a-z]/.test(text)) {
    text = text.charAt(0).toUpperCase() + text.slice(1);
  }

  // Append terminal punctuation if missing
  if (!/[.!?।]$/.test(text)) {
    const firstWord = text.split(' ')[0]?.toLowerCase().replace(/[^a-z]/g, '') ?? '';
    const isQuestion =
      QUESTION_PREFIXES.includes(firstWord) ||
      /\b(how are you|can you|could you|would you|what is|what are)\b/i.test(text);
    text = `${text}${isQuestion ? '?' : '.'}`;
  }

  return text;
}
