import { useEffect, useState } from 'react';
import {
  Bot,
  Mic,
  MicOff,
  Phone,
  PhoneOff,
  ShieldAlert,
  UserCheck,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { Badge } from '../../../components/ui/Badge';
import { Button } from '../../../components/ui/Button';
import type { ActiveCallSession } from '../types/caller';

interface IncomingCallBannerProps {
  call: ActiveCallSession;
  aiAssistantEnabled?: boolean;
  onAnswerManual: () => void;
  onAnswerWithAi: () => void;
  onDismissAiPopup?: () => void;
  onDecline: () => void;
  onToggleMute: () => void;
  onToggleSpeaker: () => void;
  onTakeOver: () => void;
  onDisableAi: () => void;
  onEndCall: () => void;
}

function formatDuration(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  const mm = String(Math.floor(s / 60)).padStart(2, '0');
  const ss = String(s % 60).padStart(2, '0');
  return `${mm}:${ss}`;
}

export function IncomingCallBanner({
  call,
  aiAssistantEnabled = true,
  onAnswerManual,
  onAnswerWithAi,
  onDismissAiPopup,
  onDecline,
  onToggleMute,
  onToggleSpeaker,
  onTakeOver,
  onDisableAi,
  onEndCall,
}: IncomingCallBannerProps) {
  const isRinging = call.status === 'ringing';
  const isAiActive = call.status === 'ai_disclosing' || call.status === 'ai_active';
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    const timer = window.setInterval(() => setNowMs(Date.now()), 500);
    return () => window.clearInterval(timer);
  }, []);

  const remainingAutoSec =
    isRinging && call.autoAnswerDeadlineAt && !call.autoAnswerCancelled
      ? Math.max(0, Math.ceil((call.autoAnswerDeadlineAt - nowMs) / 1000))
      : null;

  const durationSec = call.answeredAt
    ? Math.max(0, (nowMs - new Date(call.answeredAt).getTime()) / 1000)
    : 0;

  return (
    <div className="rounded-2xl border border-primary/30 bg-card/95 backdrop-blur-md p-4 shadow-lg space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          {call.contactAvatarUrl ? (
            <img
              src={call.contactAvatarUrl}
              alt={call.callerName}
              className="h-11 w-11 rounded-full object-cover border border-border"
            />
          ) : (
            <div className="flex h-11 w-11 items-center justify-center rounded-full bg-primary/15 text-primary font-semibold text-sm">
              {(call.callerName || '?').slice(0, 2).toUpperCase()}
            </div>
          )}
          <div>
            <div className="flex items-center gap-2">
              <p className="text-sm font-semibold">{call.callerName || 'Unknown Caller'}</p>
              <Badge variant={isAiActive ? 'secondary' : 'outline'}>
                {call.status.replace(/_/g, ' ')}
              </Badge>
              {!isRinging && call.answeredAt && (
                <span className="text-xs font-mono text-muted-foreground">
                  {formatDuration(durationSec)}
                </span>
              )}
            </div>
            <p className="text-xs text-muted-foreground">{call.phoneNumber}</p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Badge variant="outline">{call.telephonyChannel.replace(/_/g, ' ')}</Badge>
          <Button size="sm" variant="ghost" onClick={onDisableAi}>
            <ShieldAlert className="h-3.5 w-3.5" />
            Disable AI
          </Button>
        </div>
      </div>

      {/* Compact Native-Style AI Answering Prompt */}
      {isRinging && aiAssistantEnabled && !call.aiPopupDismissed && (
        <div className="rounded-xl border border-primary/25 bg-primary/5 px-3 py-2.5 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Bot className="h-4 w-4 text-primary shrink-0" />
            <span className="text-xs font-medium">Let Aether answer your call?</span>
            {remainingAutoSec !== null && (
              <Badge variant="secondary" className="text-[11px]">
                Auto-answering in {remainingAutoSec}s
              </Badge>
            )}
          </div>
          <div className="flex items-center gap-1.5">
            <Button size="sm" variant="secondary" onClick={onAnswerWithAi}>
              <Bot className="h-3.5 w-3.5" />
              Answer with AI
            </Button>
            {onDismissAiPopup && (
              <Button
                size="sm"
                variant="ghost"
                onClick={onDismissAiPopup}
                aria-label="Dismiss AI popup"
                title="Dismiss AI popup"
              >
                <X className="h-3.5 w-3.5" />
                Dismiss
              </Button>
            )}
          </div>
        </div>
      )}

      {/* AI-Attended Call Live Status & Takeover */}
      {isAiActive && (
        <div className="rounded-xl border border-border/70 bg-muted/40 px-3 py-2 text-xs flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant={call.listeningState === 'listening' ? 'secondary' : 'outline'}>
              {call.listeningState === 'listening' ? 'Listening' : 'Idle'}
            </Badge>
            <Badge variant={call.aiSpeaking ? 'secondary' : 'outline'}>
              {call.aiSpeaking ? 'AI Speaking' : 'AI Quiet'}
            </Badge>
            <span className="text-muted-foreground">
              AI disclosed identity on your behalf.
            </span>
          </div>
          <Button size="sm" variant="default" onClick={onTakeOver}>
            <UserCheck className="h-3.5 w-3.5" />
            Take Over Call
          </Button>
        </div>
      )}

      {/* Standard Phone Controls (Never covered by AI prompt) */}
      <div className="flex flex-wrap items-center gap-2">
        {isRinging ? (
          <>
            <Button size="sm" onClick={onAnswerManual}>
              <Phone className="h-3.5 w-3.5" />
              Answer manually
            </Button>
            <Button size="sm" variant="destructive" onClick={onDecline}>
              <PhoneOff className="h-3.5 w-3.5" />
              Decline call
            </Button>
          </>
        ) : (
          <>
            <Button
              size="sm"
              variant={call.isMuted ? 'destructive' : 'outline'}
              onClick={onToggleMute}
              aria-label={call.isMuted ? 'Unmute call' : 'Mute call'}
            >
              {call.isMuted ? <MicOff className="h-3.5 w-3.5" /> : <Mic className="h-3.5 w-3.5" />}
              {call.isMuted ? 'Unmute' : 'Mute'}
            </Button>
            <Button
              size="sm"
              variant={call.isSpeakerOn ? 'secondary' : 'outline'}
              onClick={onToggleSpeaker}
              aria-label={call.isSpeakerOn ? 'Disable speaker' : 'Enable speaker'}
            >
              {call.isSpeakerOn ? (
                <Volume2 className="h-3.5 w-3.5" />
              ) : (
                <VolumeX className="h-3.5 w-3.5" />
              )}
              Speaker
            </Button>
            <Button size="sm" variant="destructive" onClick={onEndCall}>
              <PhoneOff className="h-3.5 w-3.5" />
              End Call
            </Button>
          </>
        )}
      </div>
    </div>
  );
}
