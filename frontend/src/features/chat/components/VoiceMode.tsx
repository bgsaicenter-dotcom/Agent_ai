import { Mic, MicOff, PhoneOff, Play, Square, Volume2, VolumeX, X } from 'lucide-react';
import { AudioWaveform } from '../../../components/voice/AudioWaveform';
import { VoiceOrb } from '../../../components/voice/VoiceOrb';
import { Button } from '../../../components/ui/Button';
import type { VoiceSessionController } from '../../../hooks/useVoiceSession';
import { useAssistantStore } from '../../../stores/useAssistantStore';

interface VoiceModeProps {
  voiceSession: VoiceSessionController;
  onClose: () => void;
}

export function VoiceMode({ voiceSession, onClose }: VoiceModeProps) {
  const {
    state,
    isSessionActive,
    isMicEnabled,
    isSpeakerMuted,
    latestMetricsRef,
    startSession,
    stopSession,
    toggleMic,
    toggleSpeaker,
    interrupt,
  } = voiceSession;
  const { audioLevel, interimTranscript } = useAssistantStore();

  return (
    <div className="rounded-2xl border border-border bg-card/80 backdrop-blur-md p-4 space-y-3">
      <div className="flex items-center justify-between">
        <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          Unified Voice Mode (Same Conversation)
        </span>
        <button
          type="button"
          onClick={() => {
            stopSession();
            onClose();
          }}
          aria-label="Close voice mode"
          className="rounded-lg p-1 text-muted-foreground hover:bg-accent"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="flex flex-col sm:flex-row items-center gap-4">
        <div className="shrink-0 scale-75 -my-6">
          <VoiceOrb
            state={state}
            audioLevel={audioLevel}
            isMicEnabled={isMicEnabled}
            isSessionActive={isSessionActive}
            onToggleSession={() => (isSessionActive ? stopSession() : void startSession())}
          />
        </div>

        <div className="flex-1 w-full space-y-3">
          <AudioWaveform
            metricsRef={latestMetricsRef}
            isActive={isSessionActive}
            isMuted={!isMicEnabled}
          />
          {interimTranscript && (
            <p className="text-xs italic text-primary text-center">
              Listening: {interimTranscript}
            </p>
          )}
          <div className="flex flex-wrap items-center justify-center gap-2">
            {!isSessionActive ? (
              <Button size="sm" onClick={() => void startSession()}>
                <Play className="h-3.5 w-3.5" />
                Start Listening
              </Button>
            ) : (
              <Button size="sm" variant="destructive" onClick={stopSession}>
                <PhoneOff className="h-3.5 w-3.5" />
                Stop
              </Button>
            )}
            <Button
              type="button"
              size="sm"
              variant={isMicEnabled ? 'outline' : 'destructive'}
              onClick={() => {
                if (!isSessionActive) {
                  void startSession();
                } else {
                  toggleMic();
                }
              }}
              aria-label={isMicEnabled ? 'Mute microphone' : 'Unmute microphone'}
              title={
                !isSessionActive
                  ? 'Start microphone'
                  : isMicEnabled
                  ? 'Mute microphone'
                  : 'Unmute microphone'
              }
            >
              {isMicEnabled ? <Mic className="h-3.5 w-3.5" /> : <MicOff className="h-3.5 w-3.5" />}
            </Button>
            <Button
              type="button"
              size="sm"
              variant={isSpeakerMuted ? 'destructive' : 'outline'}
              onClick={toggleSpeaker}
              aria-label={isSpeakerMuted ? 'Unmute speaker' : 'Mute speaker'}
              title={isSpeakerMuted ? 'Unmute speaker' : 'Mute speaker'}
            >
              {isSpeakerMuted ? (
                <VolumeX className="h-3.5 w-3.5" />
              ) : (
                <Volume2 className="h-3.5 w-3.5" />
              )}
            </Button>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={interrupt}
              disabled={!isSessionActive && state !== 'speaking'}
              aria-label="Interrupt assistant"
              title="Interrupt / Stop Speaking"
            >
              <Square className="h-3.5 w-3.5" />
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
