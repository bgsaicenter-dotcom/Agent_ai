import type { VoiceControlAction } from '../api/assistantApi';

export interface RealtimeIntentEntry {
  id: string;
  handler?: string;
  utterances: string[];
  responses?: string[];
  requires_model?: boolean;
  requires_agent?: boolean;
  requires_mcp?: boolean;
  requires_permission?: boolean;
  requires_confirmation?: boolean;
  check_capability_status?: boolean;
  capability?: string;
  topic?: string;
  category?: string;
  on_unavailable?: string;
  response_mode?: string;
  action?: VoiceControlAction;
  guidance?: string;
}

export interface RealtimeRoutingConfig {
  normalize?: string[];
  matching?: string;
  priority?: string[];
  fallback_intent?: string;
  automatic_agent_execution?: boolean;
  automatic_mcp_execution?: boolean;
  capability_guidance?: string;
  response_selection?: string;
  voice?: string;
}

export interface RealtimeIntentDataset {
  version: number;
  purpose?: string;
  fallback_response?: string;
  ambiguity_prompt?: string;
  routing?: RealtimeRoutingConfig;
  counts?: { intents: number; utterances: number };
  intents: RealtimeIntentEntry[];
}

export interface LiveRuntimeContext {
  lastUserQuestion?: string;
  lastAssistantReply?: string;
  userDisplayName?: string;
  userEmail?: string;
  language?: string;
  timezone?: string;
  consentedLocation?: string;
  isBackendOnline?: boolean;
  hasModelConfigured?: boolean;
  configuredModelName?: string;
  agentMode?: boolean;
  activeConnectors?: string[];
  isMicEnabled?: boolean;
  isSessionActive?: boolean;
}

export interface IntentResolution {
  intentId: string;
  category: string;
  handler?: string;
  topic?: string;
  reply: string;
  confidence: number;
  ambiguous?: boolean;
  candidates?: string[];
  controlAction?: VoiceControlAction;
  requiresConfiguration?: boolean;
}

const DEFAULT_UNAVAILABLE =
  'I cannot access the required information right now. Please check the relevant service or permission.';
const DEFAULT_FALLBACK =
  'I do not have a predefined answer for that request. You can add more knowledge or configure a suitable model or integration.';

let activeDataset: RealtimeIntentDataset | null = null;
let loadPromise: Promise<RealtimeIntentDataset | null> | null = null;

export function validateIntentDataset(raw: unknown): RealtimeIntentDataset | null {
  if (!raw || typeof raw !== 'object') return null;
  const candidate = raw as Partial<RealtimeIntentDataset>;
  if (!Array.isArray(candidate.intents)) return null;
  const validIntents = candidate.intents.filter(
    (item): item is RealtimeIntentEntry =>
      Boolean(item && typeof item.id === 'string' && Array.isArray(item.utterances))
  );
  return {
    version: typeof candidate.version === 'number' ? candidate.version : 3,
    purpose: candidate.purpose,
    fallback_response: candidate.fallback_response,
    ambiguity_prompt: candidate.ambiguity_prompt,
    routing: candidate.routing,
    counts: candidate.counts,
    intents: validIntents,
  };
}

export function mergeIntentDatasets(
  base: RealtimeIntentDataset,
  incoming: RealtimeIntentDataset
): RealtimeIntentDataset {
  const byId = new Map<string, RealtimeIntentEntry>();
  for (const item of base.intents) {
    byId.set(item.id, item);
  }
  for (const item of incoming.intents) {
    const existing = byId.get(item.id);
    if (!existing) {
      byId.set(item.id, item);
    } else {
      const mergedUtterances = Array.from(new Set([...existing.utterances, ...item.utterances]));
      const mergedResponses = Array.from(
        new Set([...(existing.responses ?? []), ...(item.responses ?? [])])
      );
      byId.set(item.id, {
        ...existing,
        ...item,
        utterances: mergedUtterances,
        responses: mergedResponses.length > 0 ? mergedResponses : existing.responses,
      });
    }
  }
  const mergedIntents = Array.from(byId.values());
  return {
    ...base,
    ...incoming,
    intents: mergedIntents,
    counts: {
      intents: mergedIntents.length,
      utterances: mergedIntents.reduce((sum, i) => sum + i.utterances.length, 0),
    },
  };
}

export function setRealtimeIntentDataset(dataset: RealtimeIntentDataset | null): void {
  activeDataset = dataset;
}

export function getRealtimeIntentDataset(): RealtimeIntentDataset | null {
  return activeDataset;
}

export async function reloadRealtimeIntentDataset(
  url = '/data/aether_realtime_intents_v3.json'
): Promise<RealtimeIntentDataset | null> {
  activeDataset = null;
  loadPromise = null;
  return loadRealtimeIntentDataset(url);
}

export async function loadRealtimeIntentDataset(
  url = '/data/aether_realtime_intents_v3.json'
): Promise<RealtimeIntentDataset | null> {
  if (activeDataset) return activeDataset;
  if (loadPromise) return loadPromise;

  loadPromise = (async () => {
    try {
      if (typeof fetch !== 'function') return null;
      const res = await fetch(url, { cache: 'no-store' });
      if (!res.ok) return null;
      const parsed = validateIntentDataset(await res.json());
      if (parsed) {
        activeDataset = parsed;
        return parsed;
      }
      return null;
    } catch {
      return null;
    } finally {
      loadPromise = null;
    }
  })();

  return loadPromise;
}

export function normalizeUtterance(text: string): string {
  return text
    .normalize('NFKC')
    .replace(/[’‘]/g, "'")
    .replace(/[“”]/g, '"')
    .toLowerCase()
    .replace(/'s\b/g, 's')
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function bigrams(clean: string): Set<string> {
  const grams = new Set<string>();
  for (let i = 0; i < clean.length - 1; i += 1) {
    grams.add(clean.slice(i, i + 2));
  }
  return grams;
}

function scoreMatch(inputNorm: string, targetNorm: string, isConversation: boolean): number {
  if (!inputNorm || !targetNorm) return 0;
  if (inputNorm === targetNorm) return 1;

  // Never use substring greeting matches for compound requests
  if (isConversation && inputNorm.split(' ').length > targetNorm.split(' ').length + 2) {
    return 0;
  }

  if (inputNorm.includes(targetNorm) || targetNorm.includes(inputNorm)) {
    const ratio =
      Math.min(inputNorm.length, targetNorm.length) / Math.max(inputNorm.length, targetNorm.length);
    if (ratio >= 0.55) {
      return 0.78 + ratio * 0.18;
    }
  }

  const ta = new Set(inputNorm.split(' ').filter(Boolean));
  const tb = new Set(targetNorm.split(' ').filter(Boolean));
  let overlap = 0;
  for (const w of ta) {
    if (tb.has(w)) overlap += 1;
  }
  const tokenScore = ta.size && tb.size ? overlap / Math.max(ta.size, tb.size) : 0;

  const ga = bigrams(inputNorm);
  const gb = bigrams(targetNorm);
  let gramOverlap = 0;
  for (const g of ga) {
    if (gb.has(g)) gramOverlap += 1;
  }
  const gramScore = ga.size && gb.size ? (2 * gramOverlap) / (ga.size + gb.size) : 0;

  return Math.max(tokenScore, gramScore * 0.88);
}

function evaluateSafeArithmetic(raw: string): string | null {
  const normalizedWords = raw
    .replace(/\bplus\b/gi, '+')
    .replace(/\bminus\b/gi, '-')
    .replace(/\b(?:times|multiplied by)\b/gi, '*')
    .replace(/\b(?:divided by|over)\b/gi, '/');

  const m = normalizedWords.match(
    /^\s*(?:what is|calculate|compute|solve)?\s*(-?\d+(?:\.\d+)?)\s*([+\-*/x×÷%])\s*(-?\d+(?:\.\d+)?)\s*\??\s*$/i
  );
  if (!m) return null;
  const a = Number.parseFloat(m[1]);
  const op = m[2].toLowerCase();
  const b = Number.parseFloat(m[3]);
  let result: number | null = null;
  if (op === '+') result = a + b;
  else if (op === '-') result = a - b;
  else if (op === '*' || op === 'x' || op === '×') result = a * b;
  else if ((op === '/' || op === '÷') && b !== 0) result = a / b;
  else if (op === '%' && b !== 0) result = a % b;
  if (result === null || !Number.isFinite(result)) return null;
  const formatted = Number.isInteger(result) ? String(result) : result.toFixed(4).replace(/\.?0+$/, '');
  return `${a} ${m[2]} ${b} = ${formatted}`;
}

function detectBrowserInfo(ua: string): { device: string; os: string; browser: string } {
  const isPhone = /iphone|android.*mobile|windows phone/i.test(ua);
  const isTablet = /ipad|android(?!.*mobile)/i.test(ua);
  const device = isPhone
    ? 'You appear to be using a mobile phone.'
    : isTablet
    ? 'You appear to be using a tablet.'
    : 'You appear to be using a desktop or laptop computer.';

  let os = 'an unknown operating system';
  if (/windows/i.test(ua)) os = 'Windows';
  else if (/macintosh|mac os x/i.test(ua)) os = 'macOS';
  else if (/android/i.test(ua)) os = 'Android';
  else if (/iphone|ipad|ios/i.test(ua)) os = 'iOS';
  else if (/linux/i.test(ua)) os = 'Linux';

  let browser = 'an unknown browser';
  if (/edg\//i.test(ua)) browser = 'Microsoft Edge';
  else if (/chrome\//i.test(ua) && !/edg\//i.test(ua)) browser = 'Google Chrome';
  else if (/firefox\//i.test(ua)) browser = 'Mozilla Firefox';
  else if (/safari\//i.test(ua) && !/chrome\//i.test(ua)) browser = 'Safari';

  return { device, os, browser };
}

function executeLiveHandler(
  intent: RealtimeIntentEntry,
  utterance: string,
  ctx: LiveRuntimeContext,
  dataset: RealtimeIntentDataset
): string | null {
  const handler = intent.handler;
  const now = new Date();
  const locale = ctx.language && ctx.language !== 'auto' ? ctx.language : undefined;
  const tzOpt = ctx.timezone ? { timeZone: ctx.timezone } : {};

  if (handler === 'clock') {
    switch (intent.id) {
      case 'current_date':
        return `Today's date is ${now.toLocaleDateString(locale, {
          year: 'numeric',
          month: 'long',
          day: 'numeric',
          ...tzOpt,
        })}.`;
      case 'current_day':
        return `Today is ${now.toLocaleDateString(locale, { weekday: 'long', ...tzOpt })}.`;
      case 'current_time':
        return `The current time is ${now.toLocaleTimeString(locale, {
          hour: '2-digit',
          minute: '2-digit',
          ...tzOpt,
        })}.`;
      case 'current_month':
        return `The current month is ${now.toLocaleDateString(locale, { month: 'long', ...tzOpt })}.`;
      case 'current_year':
        return `The current year is ${now.toLocaleDateString(locale, { year: 'numeric', ...tzOpt })}.`;
      case 'timezone': {
        const tzName =
          ctx.timezone || Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
        const offsetMin = -now.getTimezoneOffset();
        const sign = offsetMin >= 0 ? '+' : '-';
        const abs = Math.abs(offsetMin);
        const hh = String(Math.floor(abs / 60)).padStart(2, '0');
        const mm = String(abs % 60).padStart(2, '0');
        return `Your time zone is ${tzName} (UTC${sign}${hh}:${mm}).`;
      }
      default:
        return now.toLocaleString(locale, tzOpt);
    }
  }

  if (handler === 'calendar') {
    if (intent.id === 'weekend') {
      const day = now.getDay();
      return day === 0 || day === 6 ? 'Yes, today is a weekend.' : 'No, today is a weekday.';
    }
    if (intent.id === 'leap_year') {
      const y = now.getFullYear();
      const isLeap = (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;
      return isLeap
        ? `Yes, ${y} is a leap year (366 days).`
        : `No, ${y} is not a leap year (365 days).`;
    }
    if (intent.id === 'tomorrow' || intent.id === 'yesterday') {
      const offsetDays = intent.id === 'tomorrow' ? 1 : -1;
      const target = new Date(now.getTime() + offsetDays * 86_400_000);
      const label = intent.id === 'tomorrow' ? 'Tomorrow' : 'Yesterday';
      const verb = intent.id === 'yesterday' ? 'was' : 'is';
      return `${label} ${verb} ${target.toLocaleDateString(locale, {
        weekday: 'long',
        year: 'numeric',
        month: 'long',
        day: 'numeric',
        ...tzOpt,
      })}.`;
    }
    // date_difference / age require explicit input dates or profile DOB not present
    return null;
  }

  if (handler === 'calculator') {
    return evaluateSafeArithmetic(utterance);
  }

  if (handler === 'profile') {
    if (intent.id === 'user_language') {
      if (!ctx.language) return null;
      return `Your selected language is ${ctx.language}.`;
    }
    if (!ctx.userDisplayName && !ctx.userEmail) return null;
    const parts = [];
    if (ctx.userDisplayName) parts.push(`Name: ${ctx.userDisplayName}`);
    if (ctx.userEmail) parts.push(`Email: ${ctx.userEmail}`);
    return `Your profile: ${parts.join(', ')}.`;
  }

  if (handler === 'consented_location') {
    return ctx.consentedLocation ? `Your current location is ${ctx.consentedLocation}.` : null;
  }

  if (handler === 'browser') {
    if (typeof navigator === 'undefined') return null;
    const info = detectBrowserInfo(navigator.userAgent || '');
    switch (intent.id) {
      case 'device':
        return info.device;
      case 'operating_system':
        return `You are using ${info.os}.`;
      case 'browser':
        return `You are using ${info.browser}.`;
      case 'connectivity':
        return navigator.onLine
          ? 'Yes, your browser reports that you are online.'
          : 'No, your browser reports that you are offline.';
      case 'microphone_status':
        return ctx.isSessionActive && ctx.isMicEnabled
          ? 'Your microphone is enabled and listening.'
          : 'Your microphone is currently not active.';
      default:
        return `${info.browser} on ${info.os}.`;
    }
  }

  if (handler === 'session') {
    if (intent.id === 'previous_question') {
      return ctx.lastUserQuestion ? `You previously asked: "${ctx.lastUserQuestion}"` : null;
    }
    if (intent.id === 'previous_answer') {
      return ctx.lastAssistantReply ? ctx.lastAssistantReply : null;
    }
  }

  if (handler === 'health') {
    if (intent.id === 'model_status') {
      if (ctx.isBackendOnline && ctx.hasModelConfigured) {
        return `Configured AI model: ${ctx.configuredModelName || 'Backend LLM active'}.`;
      }
      return 'No LLM is currently running. Aether is operating in model-free intent and live-service mode.';
    }
    if (intent.id === 'backend_status') {
      return ctx.isBackendOnline
        ? 'The backend server is connected and online.'
        : 'The backend server is currently offline.';
    }
  }

  if (handler === 'local_faq_search') {
    const queryNorm = normalizeUtterance(utterance);
    let bestFaq: RealtimeIntentEntry | null = null;
    let bestScore = 0;
    for (const item of dataset.intents) {
      if (item.category !== 'basic_knowledge' || item.id === 'knowledge_question') continue;
      for (const u of item.utterances) {
        const s = scoreMatch(queryNorm, normalizeUtterance(u), false);
        if (s > bestScore) {
          bestScore = s;
          bestFaq = item;
        }
      }
    }
    if (bestFaq && bestScore >= 0.55 && bestFaq.responses?.[0]) {
      return bestFaq.responses[0];
    }
    return null;
  }

  // weather_api, reminder_database, scheduler have no live backend service wired here
  return null;
}

function getFallbackResponse(dataset: RealtimeIntentDataset): string {
  const fallbackId = dataset.routing?.fallback_intent || 'unknown_request';
  const fallbackEntry = dataset.intents.find((i) => i.id === fallbackId);
  return fallbackEntry?.responses?.[0] || dataset.fallback_response || DEFAULT_FALLBACK;
}

export function resolveRealtimeIntent(
  utterance: string,
  ctx: LiveRuntimeContext = {},
  datasetOverride?: RealtimeIntentDataset | null
): IntentResolution {
  const dataset = datasetOverride ?? activeDataset;
  const normInput = normalizeUtterance(utterance);

  // Safe direct arithmetic works even with natural phrasing ("25 plus 17", "12 times 8")
  const directMath = evaluateSafeArithmetic(utterance);
  if (directMath) {
    return {
      intentId: 'calculation',
      category: 'live_context',
      handler: 'calculator',
      reply: directMath,
      confidence: 0.98,
    };
  }

  if (!dataset || !Array.isArray(dataset.intents) || dataset.intents.length === 0) {
    return {
      intentId: 'dataset_unavailable',
      category: 'system',
      reply: DEFAULT_FALLBACK,
      confidence: 0,
    };
  }

  // 1. Exact normalized utterance match first (highest precision)
  for (const intent of dataset.intents) {
    for (const sample of intent.utterances ?? []) {
      if (normalizeUtterance(sample) === normInput) {
        return finalizeIntentResolution(intent, 1.0, utterance, ctx, dataset);
      }
    }
  }

  // 2. Conservative fuzzy matching across all intents
  const scored: Array<{ intent: RealtimeIntentEntry; score: number }> = [];
  for (const intent of dataset.intents) {
    if (intent.id === (dataset.routing?.fallback_intent || 'unknown_request')) continue;
    const isConv = intent.category === 'conversation';
    let bestForIntent = 0;
    for (const sample of intent.utterances ?? []) {
      const s = scoreMatch(normInput, normalizeUtterance(sample), isConv);
      if (s > bestForIntent) bestForIntent = s;
    }
    if (bestForIntent > 0) {
      scored.push({ intent, score: bestForIntent });
    }
  }

  scored.sort((a, b) => b.score - a.score);
  const top = scored[0];
  const second = scored[1];

  const MATCH_THRESHOLD = 0.58;
  if (!top || top.score < MATCH_THRESHOLD) {
    return {
      intentId: dataset.routing?.fallback_intent || 'unknown_request',
      category: 'fallback',
      reply: getFallbackResponse(dataset),
      confidence: top ? top.score : 0,
    };
  }

  // Conservative ambiguity rejection when two distinct intents score closely
  if (
    top.score < 0.96 &&
    second &&
    second.score >= MATCH_THRESHOLD &&
    top.score - second.score <= 0.05 &&
    top.intent.id !== second.intent.id
  ) {
    const prompt =
      dataset.ambiguity_prompt ||
      `Your question could refer to "${top.intent.id.replace(/_/g, ' ')}" or "${second.intent.id.replace(/_/g, ' ')}". Please clarify which one you mean.`;
    return {
      intentId: 'ambiguous',
      category: 'clarification',
      reply: prompt,
      confidence: top.score,
      ambiguous: true,
      candidates: [top.intent.id, second.intent.id],
    };
  }

  return finalizeIntentResolution(top.intent, top.score, utterance, ctx, dataset);
}

function finalizeIntentResolution(
  matched: RealtimeIntentEntry,
  confidence: number,
  utterance: string,
  ctx: LiveRuntimeContext,
  dataset: RealtimeIntentDataset
): IntentResolution {
  // Voice control intents
  if (matched.handler === 'voice_control' || matched.action) {
    const action: VoiceControlAction =
      matched.action || 'cancel_active_audio_and_generation';
    return {
      intentId: matched.id,
      category: matched.category || 'voice_control',
      handler: matched.handler,
      reply: '',
      confidence,
      controlAction: action,
    };
  }

  // Capability guidance (never auto-executes agents or MCP connectors)
  if (matched.handler === 'capability_guidance' || matched.category === 'integration_required') {
    const hasConfigured =
      Boolean(ctx.isBackendOnline && ctx.hasModelConfigured) &&
      Boolean(ctx.agentMode || (ctx.activeConnectors && ctx.activeConnectors.length > 0));
    const reply = hasConfigured
      ? dataset.routing?.capability_guidance ||
        'Required capabilities are configured, but automatic execution is disabled in this mode. Enable Agent Mode or run the request explicitly.'
      : matched.responses?.[0] ||
        'This task requires configuring an appropriate agent, model, or MCP connector. Automatic execution is disabled.';
    return {
      intentId: matched.id,
      category: matched.category || 'integration_required',
      handler: matched.handler,
      reply,
      confidence,
      requiresConfiguration: true,
    };
  }

  // Live service dispatch
  if (matched.handler && matched.handler !== 'static_response') {
    const liveResult = executeLiveHandler(matched, utterance, ctx, dataset);
    if (liveResult !== null) {
      return {
        intentId: matched.id,
        category: matched.category || 'live_context',
        handler: matched.handler,
        topic: matched.topic,
        reply: liveResult,
        confidence,
      };
    }
    if (matched.response_mode === 'service_result_only') {
      return {
        intentId: matched.id,
        category: matched.category || 'live_context',
        handler: matched.handler,
        topic: matched.topic,
        reply: matched.on_unavailable || DEFAULT_UNAVAILABLE,
        confidence,
      };
    }
  }

  // Predefined JSON response variations (avoid repeating back-to-back)
  const variations = matched.responses ?? [];
  if (variations.length > 0) {
    const selected = variations.find((r) => r !== ctx.lastAssistantReply) ?? variations[0];
    return {
      intentId: matched.id,
      category: matched.category || 'basic_knowledge',
      handler: matched.handler,
      topic: matched.topic,
      reply: selected,
      confidence,
    };
  }

  return {
    intentId: matched.id,
    category: matched.category || 'fallback',
    handler: matched.handler,
    reply: matched.on_unavailable || getFallbackResponse(dataset),
    confidence,
  };
}
