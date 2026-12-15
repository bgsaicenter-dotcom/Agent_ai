import { useMemo } from 'react';
import {
  BookOpen,
  Code2,
  Compass,
  HelpCircle,
  Plug,
  Rocket,
  Workflow,
} from 'lucide-react';
import { BrandLogo } from '../../../components/common/BrandLogo';
import { AudioWaveform } from '../../../components/voice/AudioWaveform';
import { VoiceOrb } from '../../../components/voice/VoiceOrb';
import { useMultiAgentMcp } from '../../../hooks/useMultiAgentMcp';
import type { VoiceSessionController } from '../../../hooks/useVoiceSession';
import { useAppDataStore } from '../../../stores/useAppDataStore';
import { useAssistantStore } from '../../../stores/useAssistantStore';
import { useSettingsStore } from '../../../stores/useSettingsStore';

interface ChatWelcomeProps {
  onSelectPrompt: (prompt: string) => void;
  voiceSession: VoiceSessionController;
}

export function ChatWelcome({
  onSelectPrompt,
  voiceSession,
}: ChatWelcomeProps) {
  const displayName = useSettingsStore((s) => s.general.displayName);
  const { activeConnections } = useMultiAgentMcp();
  const documents = useAppDataStore((s) => s.documents);

  const suggestions = useMemo(() => {
    const appNames = activeConnections.map((c) => c.connectorName).slice(0, 2);
    const deployConn = activeConnections.find(
      (c) => c.connectorSlug === 'vercel' || c.connectorSlug === 'netlify' || c.connectorSlug === 'railway'
    );

    return [
      {
        label: 'Ask a question',
        prompt: 'Explain how Model Context Protocol handles tool permissions.',
        icon: HelpCircle,
      },
      {
        label: 'Write code',
        prompt: 'Write a TypeScript helper to validate JSON Schema payloads.',
        icon: Code2,
      },
      {
        label: 'Analyze documents',
        prompt:
          documents.length > 0
            ? `Summarize "${documents[0].name}" from my Knowledge Base.`
            : 'Summarize the key requirements from my uploaded Knowledge Base documents.',
        icon: BookOpen,
      },
      {
        label: 'Research a topic',
        prompt: 'Compare Streamable HTTP and stdio transports for MCP servers.',
        icon: Compass,
      },
      {
        label: 'Use connected apps',
        prompt:
          appNames.length > 0
            ? `Check ${appNames.join(' and ')} for recent updates.`
            : 'Check my connected applications for recent updates.',
        icon: Plug,
      },
      {
        label: 'Manage deployments',
        prompt: deployConn
          ? `Check the latest deployment status and build logs on ${deployConn.connectorName}.`
          : 'Check the latest deployment status and build logs for my connected deployment provider.',
        icon: Rocket,
      },
      {
        label: 'Automate a task',
        prompt: 'Plan and automate a multi-step task across my connected apps with approval gates.',
        icon: Workflow,
      },
    ];
  }, [activeConnections, documents]);
  const {
    state,
    isSessionActive,
    isMicEnabled,
    latestMetricsRef,
    startSession,
    stopSession,
  } = voiceSession;
  const { audioLevel, interimTranscript } = useAssistantStore();

  const hasCustomName =
    displayName && displayName !== 'Workspace User' && displayName.trim().length > 0;

  return (
    <div className="flex w-full flex-col items-center justify-center py-1 px-2 text-center space-y-3">
      <div className="flex flex-col items-center gap-1.5">
        <BrandLogo className="h-9 w-9 rounded-xl shadow-lg" />
        {hasCustomName && (
          <p className="text-xs font-medium text-muted-foreground">
            Welcome back, {displayName}
          </p>
        )}
        <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight">
          How can I help you today?
        </h1>
      </div>

      <div className="flex flex-wrap items-center justify-center gap-2 max-w-2xl">
        {suggestions.map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.label}
              type="button"
              onClick={() => onSelectPrompt(item.prompt)}
              className="inline-flex items-center gap-2 rounded-full border border-border bg-card/60 px-3.5 py-1.5 text-xs font-medium text-muted-foreground"
            >
              <Icon className="h-3.5 w-3.5 text-primary" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </div>

      {/* Interactive Dynamic Voice Orb with fixed-height waveform slot to prevent vertical layout shift */}
      <div className="w-full max-w-md flex flex-col items-center">
        <VoiceOrb
          state={state}
          audioLevel={audioLevel}
          isMicEnabled={isMicEnabled}
          isSessionActive={isSessionActive}
          onToggleSession={() => (isSessionActive ? stopSession() : void startSession())}
        />
        <div className="h-12 w-full flex flex-col items-center justify-center">
          {isSessionActive ? (
            <AudioWaveform
              metricsRef={latestMetricsRef}
              isActive={isSessionActive}
              isMuted={!isMicEnabled}
            />
          ) : null}
        </div>
        <div className="h-5 w-full flex items-center justify-center">
          {isSessionActive && interimTranscript ? (
            <p className="text-xs italic text-primary truncate max-w-full">
              {interimTranscript}
            </p>
          ) : null}
        </div>
      </div>
    </div>
  );
}
