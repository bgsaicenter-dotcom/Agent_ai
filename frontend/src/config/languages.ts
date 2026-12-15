import type { VoiceLanguageOption } from '../services/api/settingsApi';

export interface LanguageOption {
  code: string;
  label: string;
}

const DEFAULT_MULTILINGUAL_LOCALES: LanguageOption[] = [
  { code: 'en-US', label: 'English (US)' },
  { code: 'en-IN', label: 'English (India)' },
  { code: 'en-GB', label: 'English (UK)' },
  { code: 'kn-IN', label: 'Kannada (ಕನ್ನಡ)' },
  { code: 'hi-IN', label: 'Hindi (हिन्दी)' },
  { code: 'te-IN', label: 'Telugu (తెలుగు)' },
  { code: 'ta-IN', label: 'Tamil (தமிழ்)' },
  { code: 'ml-IN', label: 'Malayalam (മലയാളം)' },
  { code: 'mr-IN', label: 'Marathi (मराठी)' },
  { code: 'bn-IN', label: 'Bengali (বাংলা)' },
  { code: 'gu-IN', label: 'Gujarati (ગુજરાતી)' },
  { code: 'pa-IN', label: 'Punjabi (ਪੰਜਾਬੀ)' },
  { code: 'ur-IN', label: 'Urdu (اردو)' },
  { code: 'es-ES', label: 'Spanish (Español)' },
  { code: 'fr-FR', label: 'French (Français)' },
  { code: 'de-DE', label: 'German (Deutsch)' },
  { code: 'pt-BR', label: 'Portuguese (Português)' },
  { code: 'ar-SA', label: 'Arabic (العربية)' },
  { code: 'ja-JP', label: 'Japanese (日本語)' },
  { code: 'ko-KR', label: 'Korean (한국어)' },
  { code: 'zh-CN', label: 'Chinese (中文)' },
];

/**
 * Returns backend-discovered languages when connected; otherwise merges
 * browser-configured navigator.languages with supported multilingual locales.
 */
export function getAvailableLanguages(remoteLanguages?: VoiceLanguageOption[]): LanguageOption[] {
  if (remoteLanguages && remoteLanguages.length > 0) {
    return remoteLanguages.map((l) => ({ code: l.code, label: l.label }));
  }

  const seen = new Set<string>();
  const result: LanguageOption[] = [];

  if (typeof navigator !== 'undefined' && Array.isArray(navigator.languages)) {
    const displayNames =
      typeof Intl !== 'undefined' && typeof Intl.DisplayNames !== 'undefined'
        ? new Intl.DisplayNames([navigator.language || 'en-US'], { type: 'language' })
        : null;

    for (const code of navigator.languages) {
      if (!code || seen.has(code)) continue;
      seen.add(code);
      const preset = DEFAULT_MULTILINGUAL_LOCALES.find((l) => l.code === code);
      result.push({
        code,
        label: preset?.label ?? displayNames?.of(code) ?? code,
      });
    }
  }

  for (const item of DEFAULT_MULTILINGUAL_LOCALES) {
    if (!seen.has(item.code)) {
      seen.add(item.code);
      result.push(item);
    }
  }

  return result;
}
