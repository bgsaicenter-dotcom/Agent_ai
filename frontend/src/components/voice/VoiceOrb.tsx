import type { AssistantState } from '../../types/assistant';
import { cn } from '../../utils/cn';

interface VoiceOrbProps {
  state: AssistantState;
  audioLevel: number;
  isMicEnabled: boolean;
  isSessionActive?: boolean;
  onToggleSession?: () => void;
}

const STATE_CONFIG: Record<
  AssistantState,
  { label: string; ringClass: string; coreGradient: string }
> = {
  ready: {
    label: 'Ready',
    ringClass: 'border-primary/30',
    coreGradient: 'from-indigo-500/80 via-violet-500/70 to-sky-500/70',
  },
  listening: {
    label: 'Listening',
    ringClass: 'border-emerald-500/50',
    coreGradient: 'from-emerald-400/90 via-teal-500/80 to-indigo-500/80',
  },
  processing: {
    label: 'Processing',
    ringClass: 'border-sky-500/50',
    coreGradient: 'from-sky-400/90 via-indigo-500/85 to-violet-600/85',
  },
  planning: {
    label: 'Planning',
    ringClass: 'border-violet-500/50',
    coreGradient: 'from-violet-400/90 via-purple-500/85 to-indigo-600/85',
  },
  executing: {
    label: 'Executing',
    ringClass: 'border-amber-500/50',
    coreGradient: 'from-amber-400/90 via-orange-500/80 to-indigo-500/80',
  },
  awaiting_approval: {
    label: 'Awaiting Approval',
    ringClass: 'border-amber-500/70',
    coreGradient: 'from-amber-500/90 via-yellow-500/80 to-orange-500/80',
  },
  speaking: {
    label: 'Speaking',
    ringClass: 'border-indigo-400/60',
    coreGradient: 'from-indigo-400/95 via-blue-500/85 to-cyan-400/85',
  },
  completed: {
    label: 'Completed',
    ringClass: 'border-emerald-500/40',
    coreGradient: 'from-emerald-500/80 via-indigo-500/70 to-violet-500/70',
  },
  error: {
    label: 'Error',
    ringClass: 'border-rose-500/60',
    coreGradient: 'from-rose-500/90 via-red-500/80 to-orange-500/80',
  },
  disconnected: {
    label: 'Disconnected',
    ringClass: 'border-zinc-500/40',
    coreGradient: 'from-zinc-500/60 via-zinc-600/60 to-zinc-700/60',
  },
};

export function VoiceOrb({
  state,
  audioLevel,
  isMicEnabled,
  isSessionActive = false,
  onToggleSession,
}: VoiceOrbProps) {
  const cfg = STATE_CONFIG[state];
  // Scale strictly from voice-gated speech-band level when listening
  const effectiveLevel = state === 'listening' && isMicEnabled ? audioLevel : 0;
  const coreScale = 1 + effectiveLevel * 0.34;
  const midScale = 1 + effectiveLevel * 0.28;
  const outerScale = 1 + effectiveLevel * 0.56;
  const outerOpacity = effectiveLevel > 0.02 ? 0.3 + effectiveLevel * 0.6 : 0.14;

  return (
    <div className="relative flex flex-col items-center justify-center py-1 select-none">
      <button
        type="button"
        onClick={onToggleSession}
        aria-label={isSessionActive ? 'Stop voice conversation' : 'Start voice conversation'}
        title={isSessionActive ? 'Tap to stop voice' : 'Tap to Voice'}
        className="relative flex h-36 w-36 sm:h-44 sm:w-44 items-center justify-center rounded-full cursor-pointer active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-4 focus-visible:ring-offset-background"
      >
        {/* Outer voice-reactive aura */}
        <div
          style={{
            transform: `scale(${outerScale.toFixed(3)})`,
            opacity: outerOpacity,
          }}
          className={cn(
            'pointer-events-none absolute inset-0 rounded-full border-2 blur-[1px] transition-all duration-75 ease-out will-change-transform',
            cfg.ringClass
          )}
        />

        {/* Secondary geometric ring */}
        <div
          style={{ transform: `scale(${midScale.toFixed(3)})` }}
          className={cn(
            'pointer-events-none absolute inset-4 rounded-full border transition-transform duration-75 ease-out will-change-transform',
            cfg.ringClass
          )}
        />

        {/* Core orb */}
        <div
          style={{ transform: `scale(${coreScale.toFixed(3)})` }}
          className={cn(
            'relative flex h-24 w-24 sm:h-28 sm:w-28 items-center justify-center rounded-full bg-gradient-to-br shadow-2xl transition-transform duration-75 ease-out will-change-transform',
            cfg.coreGradient
          )}
        >
          <div className="absolute inset-1 rounded-full bg-background/15 backdrop-blur-md" />
          <div className="relative z-10 text-center px-2">
            <span className="block text-[11px] font-semibold uppercase tracking-widest text-white/95 drop-shadow">
              {cfg.label}
            </span>
            {state === 'listening' && (
              <span className="mt-0.5 block font-mono text-[10px] text-white/80">
                {isMicEnabled ? `${Math.round(effectiveLevel * 100)}%` : 'MUTED'}
              </span>
            )}
          </div>
        </div>
      </button>

      <span className="mt-1 text-xs font-medium tracking-wide text-muted-foreground transition-colors">
        {isSessionActive ? 'Tap orb to stop' : 'Tap to Voice'}
      </span>
    </div>
  );
}
