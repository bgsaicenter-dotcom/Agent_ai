import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import {
  Bell,
  Bot,
  ChevronDown,
  ChevronRight,
  Code2,
  Cpu,
  Database,
  Download,
  ExternalLink,
  HardDrive,
  Lock,
  Mic,
  Palette,
  PhoneCall,
  Plug,
  RefreshCw,
  ShieldCheck,
  Sliders,
  Trash2,
  User,
  Volume2,
  Wifi,
  WifiOff,
} from 'lucide-react';
import { ConfirmDialog } from '../../components/common/ConfirmDialog';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Input, Select, Textarea } from '../../components/ui/FormControls';
import { Switch } from '../../components/ui/Switch';
import { getEnvironmentConfig } from '../../config/environment';
import { getAvailableLanguages } from '../../config/languages';
import { useDynamicModels } from '../../features/chat/hooks/useDynamicModels';
import { useChatStore } from '../../features/chat/stores/useChatStore';
import { DeveloperSettingsDrawer } from '../../features/connectors/components/DeveloperSettingsDrawer';
import { CallAssistantSettingsSection } from '../../features/caller/components/CallAssistantSettingsSection';
import { useConnectorStore } from '../../features/connectors/stores/useConnectorStore';
import { useBackendAutomations } from '../../hooks/useBackendAutomations';
import { useBackendCapabilities } from '../../hooks/useBackendCapabilities';
import { useBackendHealth } from '../../hooks/useBackendHealth';
import { useBackendSettings } from '../../hooks/useBackendSettings';
import { usePwaStatus } from '../../hooks/usePwaStatus';
import { BrowserAudioEngine } from '../../services/audio/audioEngine';
import { authApi } from '../../services/api/authApi';
import { clearUserSessionCaches } from '../../services/backend/synchronization';
import { useAppDataStore } from '../../stores/useAppDataStore';
import { useAuthStore } from '../../stores/useAuthStore';
import { useSettingsStore } from '../../stores/useSettingsStore';
import type { AudioDeviceInfo } from '../../types/assistant';
import type {
  ConversationDensity,
  DefaultAssistantMode,
  TextSize,
  ThemeMode,
} from '../../types/settings';
import { cn } from '../../utils/cn';

type SettingsSection =
  | 'general'
  | 'account'
  | 'appearance'
  | 'voice'
  | 'caller'
  | 'ai'
  | 'connectors'
  | 'agents'
  | 'memory'
  | 'notifications'
  | 'security'
  | 'privacy'
  | 'developer';

interface SectionMeta {
  id: SettingsSection;
  label: string;
  icon: typeof Sliders;
  description: string;
}

const BASE_SECTIONS: SectionMeta[] = [
  { id: 'general', label: 'General', icon: Sliders, description: 'Language, startup behavior, and regional preferences' },
  { id: 'account', label: 'Account', icon: User, description: 'Profile identity, active sessions, and authentication' },
  { id: 'appearance', label: 'Appearance', icon: Palette, description: 'Theme, typography scale, density, and motion' },
  { id: 'voice', label: 'Voice & Audio', icon: Mic, description: 'Microphone, speaker test, speech detection, and privacy' },
  { id: 'caller', label: 'AI Call Assistant', icon: PhoneCall, description: 'Native contacts, call permissions, automatic answering, and takeover' },
  { id: 'ai', label: 'AI Models', icon: Cpu, description: 'Default model, capabilities, and advanced parameters' },
  { id: 'connectors', label: 'MCP Connectors', icon: Plug, description: 'Connected apps and external tool permissions' },
  { id: 'agents', label: 'Agentic AI', icon: Bot, description: 'Default agent, execution mode, and guardrails' },
  { id: 'memory', label: 'Memory', icon: Database, description: 'Conversation context, custom instructions, and retention' },
  { id: 'notifications', label: 'Notifications', icon: Bell, description: 'Alerts for tasks, approvals, deployments, and connectors' },
  { id: 'security', label: 'Security & Approvals', icon: Lock, description: 'Sensitive action gates and session timeouts' },
  { id: 'privacy', label: 'Data & Privacy', icon: HardDrive, description: 'Retention controls, data export, and cleanup' },
];

const DEVELOPER_SECTION: SectionMeta = {
  id: 'developer',
  label: 'Developer',
  icon: Code2,
  description: 'Backend diagnostics, endpoints, and MCP server configuration',
};

function SettingRow({
  title,
  description,
  children,
  className,
}: {
  title: string;
  description?: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        'flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between',
        className
      )}
    >
      <div className="min-w-0 flex-1 pr-4">
        <p className="text-sm font-medium text-foreground">{title}</p>
        {description ? (
          <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">{description}</p>
        ) : null}
      </div>
      <div className="shrink-0 sm:min-w-[200px] sm:flex sm:justify-end">{children}</div>
    </div>
  );
}

function SectionCard({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div className={cn('divide-y divide-border rounded-xl border border-border bg-card px-5', className)}>
      {children}
    </div>
  );
}

export function SettingsPage() {
  const {
    general,
    appearance,
    voice,
    aiModel,
    memory,
    notifications,
    security,
    privacy,
    showDeveloperSettings,
    setTheme,
    updateGeneral,
    updateAppearance,
    updateVoice,
    updateAIModel,
    updateMemory,
    updateNotifications,
    updateSecurity,
    updatePrivacy,
    setShowDeveloperSettings,
    resetDefaults,
  } = useSettingsStore();

  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { status: authStatus, user: authUser, signOut } = useAuthStore();
  const { agents, conversations, clearAllConversations, clearActivityLogs } = useAppDataStore();
  const accounts = useConnectorStore((s) => s.accounts);
  const { agentMode, selectedAgentId, setAgentMode, setSelectedAgentId } = useChatStore();

  const { status: healthStatus, isOnline, isChecking, retry: retryHealth } = useBackendHealth();
  const { capabilities } = useBackendCapabilities();
  const { isAvailable: automationsAvailable, automationCapabilities } = useBackendAutomations();
  const {
    voiceLanguages,
    memorySummary,
    saveRemoteSettings,
    isSavingRemote,
    remoteSaveSuccess,
  } = useBackendSettings();
  const { models, isLive: modelsLive, isLoading: modelsLoading } = useDynamicModels();
  const { isStandalone, isIosSafari, canInstall, updateAvailable, applyUpdate, promptInstall } =
    usePwaStatus();

  const envConfig = getEnvironmentConfig();
  const sections = showDeveloperSettings ? [...BASE_SECTIONS, DEVELOPER_SECTION] : BASE_SECTIONS;

  const [section, setSection] = useState<SettingsSection>('general');
  const [devices, setDevices] = useState<AudioDeviceInfo[]>([]);
  const [advancedAiOpen, setAdvancedAiOpen] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);

  // Confirmations
  const [clearMemoryOpen, setClearMemoryOpen] = useState(false);
  const [clearLogsOpen, setClearLogsOpen] = useState(false);
  const [resetDefaultsOpen, setResetDefaultsOpen] = useState(false);

  // Live microphone & speaker testing state
  const audioEngineRef = useRef<BrowserAudioEngine | null>(null);
  const micPollRef = useRef<number | null>(null);
  const [micTesting, setMicTesting] = useState(false);
  const [micLevel, setMicLevel] = useState(0);
  const [micVoiceActive, setMicVoiceActive] = useState(false);
  const [micError, setMicError] = useState<string | null>(null);
  const [speakerTesting, setSpeakerTesting] = useState(false);

  // Browser notification permission state
  const [notificationPermission, setNotificationPermission] = useState<string>(() => {
    if (typeof window === 'undefined' || !('Notification' in window)) return 'unsupported';
    return Notification.permission;
  });

  const loadDevices = () => {
    BrowserAudioEngine.listAudioDevices().then(setDevices);
  };

  useEffect(() => {
    loadDevices();
  }, []);

  const stopMicTest = () => {
    if (micPollRef.current !== null) {
      window.clearInterval(micPollRef.current);
      micPollRef.current = null;
    }
    if (audioEngineRef.current) {
      audioEngineRef.current.stopCapture();
      audioEngineRef.current = null;
    }
    setMicTesting(false);
    setMicLevel(0);
    setMicVoiceActive(false);
  };

  useEffect(() => {
    return () => {
      if (micPollRef.current !== null) {
        window.clearInterval(micPollRef.current);
      }
      audioEngineRef.current?.stopCapture();
    };
  }, []);

  const toggleMicTest = async () => {
    if (micTesting) {
      stopMicTest();
      return;
    }
    setMicError(null);
    const engine = new BrowserAudioEngine();
    audioEngineRef.current = engine;
    try {
      await engine.startCapture(voice.selectedMicId || undefined, {
        quietVoiceEnhancement: voice.quietVoiceEnhancement,
        inputGainBoost: voice.inputGainBoost,
      });
      setMicTesting(true);
      loadDevices();
      micPollRef.current = window.setInterval(() => {
        const metrics = engine.readMetrics();
        setMicLevel(metrics.level);
        setMicVoiceActive(metrics.isVoiceActive);
      }, 80);
    } catch (err) {
      setMicError(err instanceof Error ? err.message : 'Unable to access microphone.');
      stopMicTest();
    }
  };

  const playSpeakerTest = () => {
    if (speakerTesting || typeof window === 'undefined') return;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    setSpeakerTesting(true);
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(523.25, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(659.25, ctx.currentTime + 0.25);

    gain.gain.setValueAtTime(0.001, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.18, ctx.currentTime + 0.05);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.65);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.7);
    osc.onended = () => {
      void ctx.close();
      setSpeakerTesting(false);
    };
  };

  const requestNotificationPermission = async () => {
    if (typeof window === 'undefined' || !('Notification' in window)) return;
    const result = await Notification.requestPermission();
    setNotificationPermission(result);
  };

  const handleExportLocalData = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      source: 'local-browser-state',
      conversations,
      settings: { general, appearance, voice, aiModel, memory, notifications, security, privacy },
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `aether-local-export-${new Date().toISOString().slice(0, 10)}.json`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const activeMeta = sections.find((s) => s.id === section) ?? BASE_SECTIONS[0];
  const selectedModelMeta = models.find((m) => m.id === aiModel.model);
  const availableLanguages = getAvailableLanguages(voiceLanguages);
  const inputDevices = devices.filter((d) => d.kind === 'audioinput');
  const outputDevices = devices.filter((d) => d.kind === 'audiooutput');
  const configuredAccountsCount = accounts.length;

  return (
      <div className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-6 lg:px-8 space-y-6">
        {/* Header */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-xl font-semibold text-foreground">Settings</h1>
            <p className="mt-1 text-sm text-muted-foreground">
              Personalize your assistant, voice audio, AI models, and privacy controls.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Badge variant={isOnline ? 'success' : 'secondary'} className="gap-1.5 px-2.5 py-1">
              {isOnline ? <Wifi className="h-3 w-3" /> : <WifiOff className="h-3 w-3" />}
              {isOnline ? 'Backend Synced' : 'Local Preferences'}
            </Badge>

            {isOnline ? (
              <Button
                variant="outline"
                size="sm"
                disabled={isSavingRemote}
                onClick={() =>
                  saveRemoteSettings({
                    general,
                    appearance,
                    voice,
                    aiModel,
                    memory,
                    notifications,
                    security,
                    privacy,
                  })
                }
              >
                {isSavingRemote ? 'Syncing...' : remoteSaveSuccess ? 'Synced' : 'Sync to Backend'}
              </Button>
            ) : null}

            <Button variant="outline" size="sm" onClick={() => setResetDefaultsOpen(true)}>
              Reset Defaults
            </Button>
          </div>
        </div>

        {/* Main layout: left section navigation + right content */}
        <div className="flex flex-col gap-6 lg:flex-row">
          {/* Mobile section selector */}
          <div className="lg:hidden">
            <Select
              aria-label="Settings section"
              value={section}
              onChange={(e) => {
                stopMicTest();
                setSection(e.target.value as SettingsSection);
              }}
            >
              {sections.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.label}
                </option>
              ))}
            </Select>
          </div>

          {/* Desktop section sidebar */}
          <nav
            aria-label="Settings sections"
            className="hidden w-56 shrink-0 space-y-1 lg:block lg:sticky lg:top-20 lg:self-start"
          >
              {sections.map((s) => {
                const Icon = s.icon;
                const active = section === s.id;
                return (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => {
                      stopMicTest();
                      setSection(s.id);
                    }}
                    className={cn(
                      'flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm transition-colors',
                      active
                        ? 'bg-primary/15 font-medium text-foreground'
                        : 'text-muted-foreground hover:bg-muted/60 hover:text-foreground'
                    )}
                  >
                    <Icon className={cn('h-4 w-4 shrink-0', active && 'text-primary')} />
                    <span className="truncate">{s.label}</span>
                  </button>
                );
              })}
            </nav>

            {/* Active Section Content */}
            <div className="min-w-0 flex-1 space-y-5">
              <div>
                <h2 className="text-base font-semibold text-foreground">{activeMeta.label}</h2>
                <p className="mt-0.5 text-xs text-muted-foreground">{activeMeta.description}</p>
              </div>

              {section === 'general' && (
                <div className="space-y-4">
                  <SectionCard>
                    <SettingRow
                      title="Display Name"
                      description="Used for personalized greetings when no backend profile is active."
                    >
                      <Input
                        value={general.displayName}
                        onChange={(e) => updateGeneral({ displayName: e.target.value })}
                        placeholder="Your name"
                        className="sm:w-56"
                      />
                    </SettingRow>

                    <SettingRow
                      title="Application Language"
                      description="Interface and default speech recognition language."
                    >
                      <Select
                        value={general.language}
                        onChange={(e) => updateGeneral({ language: e.target.value })}
                        className="sm:w-56"
                      >
                        {availableLanguages.map((lang) => (
                          <option key={lang.code} value={lang.code}>
                            {lang.label}
                          </option>
                        ))}
                      </Select>
                    </SettingRow>

                    <SettingRow
                      title="Preferred Response Language"
                      description="Match spoken input automatically or lock responses to a specific language."
                    >
                      <Select
                        value={general.responseLanguage}
                        onChange={(e) => updateGeneral({ responseLanguage: e.target.value })}
                        className="sm:w-56"
                      >
                        <option value="auto">Match Input Language</option>
                        {availableLanguages.map((lang) => (
                          <option key={lang.code} value={lang.code}>
                            {lang.label}
                          </option>
                        ))}
                      </Select>
                    </SettingRow>

                    <SettingRow
                      title="Default Assistant Mode"
                      description="Choose whether new sessions prioritize Chat Space or Voice Assistant."
                    >
                      <Select
                        value={general.defaultAssistantMode}
                        onChange={(e) =>
                          updateGeneral({ defaultAssistantMode: e.target.value as DefaultAssistantMode })
                        }
                        className="sm:w-56"
                      >
                        <option value="chat">Unified Chat Space</option>
                        <option value="voice">Voice-First Assistant</option>
                      </Select>
                    </SettingRow>

                    <SettingRow
                      title="Time Zone"
                      description="Automatically detected from your device location and locale."
                    >
                      <Badge variant="secondary">{general.timezone}</Badge>
                    </SettingRow>

                    <SettingRow
                      title="Time Format"
                      description="Automatically set based on your system region."
                    >
                      <Badge variant="secondary">
                        {general.dateTimeFormat === '24h' ? '24-hour' : '12-hour (AM / PM)'}
                      </Badge>
                    </SettingRow>

                    <SettingRow
                      title="Sound Effects"
                      description="Play subtle audio cues when voice listening starts or stops."
                    >
                      <Switch
                        checked={general.soundEffects}
                        onCheckedChange={(v) => updateGeneral({ soundEffects: v })}
                      />
                    </SettingRow>

                    <SettingRow
                      title="Install Aether App (PWA)"
                      description={
                        isStandalone
                          ? 'Aether is currently running as an installed standalone app.'
                          : isIosSafari
                          ? 'On iOS Safari, tap the Share button and choose "Add to Home Screen".'
                          : 'Install Aether for offline access, standalone window mode, and app shortcuts.'
                      }
                    >
                      <div className="flex items-center gap-2">
                        {isStandalone ? (
                          <Badge variant="secondary">Installed</Badge>
                        ) : canInstall ? (
                          <Button size="sm" variant="outline" onClick={() => void promptInstall()}>
                            <Download className="h-3.5 w-3.5" />
                            Install Aether
                          </Button>
                        ) : (
                          <Badge variant="outline">
                            {isIosSafari ? 'Use Safari Share' : 'Browser Mode'}
                          </Badge>
                        )}
                        {updateAvailable && (
                          <Button size="sm" variant="secondary" onClick={applyUpdate}>
                            <RefreshCw className="h-3.5 w-3.5" />
                            Update
                          </Button>
                        )}
                      </div>
                    </SettingRow>
                  </SectionCard>

                  <SectionCard>
                    <SettingRow
                      title="Developer Settings"
                      description="Show technical backend diagnostics, endpoints, and raw MCP configuration."
                    >
                      <Switch
                        checked={showDeveloperSettings}
                        onCheckedChange={(checked) => {
                          setShowDeveloperSettings(checked);
                          if (!checked) setSection('general');
                        }}
                      />
                    </SettingRow>
                  </SectionCard>
                </div>
              )}

              {section === 'account' && (
                <div className="space-y-4">
                  {!isOnline ? (
                    <div className="rounded-xl border border-border bg-muted/30 p-4 text-xs text-muted-foreground">
                      Authentication and cloud account sync require an active backend server. Profile details shown here are local-only until you sign in.
                    </div>
                  ) : null}

                  <SectionCard>
                    <SettingRow
                      title="Profile Identity"
                      description="Account email and verification status are managed by the backend auth service."
                    >
                      <div className="flex items-center gap-3">
                        <div className="flex h-9 w-9 items-center justify-center rounded-full bg-primary/15 text-sm font-semibold text-primary">
                          {(general.displayName || 'U').slice(0, 1).toUpperCase()}
                        </div>
                        <div className="text-right sm:text-left">
                          <p className="text-sm font-medium text-foreground">
                            {general.displayName || 'Local User'}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            {isOnline ? 'Authenticated session' : 'No backend account connected'}
                          </p>
                        </div>
                      </div>
                    </SettingRow>

                    <SettingRow
                      title="Active Sessions"
                      description="View and revoke devices signed into your assistant account."
                    >
                      <Badge variant="secondary">{isOnline ? 'Current Browser' : 'Offline Mode'}</Badge>
                    </SettingRow>

                    <SettingRow
                      title="Sign Out"
                      description={
                        authStatus === 'preview'
                          ? 'Exit Local Preview Mode and return to the sign-in screen.'
                          : 'End your current authenticated session on this device.'
                      }
                    >
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          if (isOnline && authStatus === 'authenticated') {
                            void authApi.logout().catch(() => undefined);
                          }
                          clearUserSessionCaches(queryClient);
                          signOut();
                          navigate('/auth', { replace: true });
                        }}
                      >
                        {authUser ? 'Sign Out' : 'Exit Preview'}
                      </Button>
                    </SettingRow>
                  </SectionCard>
                </div>
              )}

              {section === 'appearance' && (
                <SectionCard>
                  <SettingRow
                    title="Theme"
                    description="Choose Light, Dark, or follow your operating system preference."
                  >
                    <Select
                      value={general.theme}
                      onChange={(e) => setTheme(e.target.value as ThemeMode)}
                      className="sm:w-56"
                    >
                      <option value="dark">Dark</option>
                      <option value="light">Light</option>
                      <option value="system">System</option>
                    </Select>
                  </SettingRow>

                  <SettingRow
                    title="Text Size"
                    description="Adjust base typography scale across the interface."
                  >
                    <Select
                      value={appearance.textSize}
                      onChange={(e) => updateAppearance({ textSize: e.target.value as TextSize })}
                      className="sm:w-56"
                    >
                      <option value="small">Small</option>
                      <option value="medium">Medium (Default)</option>
                      <option value="large">Large</option>
                    </Select>
                  </SettingRow>

                  <SettingRow
                    title="Conversation Density"
                    description="Control spacing between messages in Chat Space."
                  >
                    <Select
                      value={appearance.conversationDensity}
                      onChange={(e) =>
                        updateAppearance({ conversationDensity: e.target.value as ConversationDensity })
                      }
                      className="sm:w-56"
                    >
                      <option value="comfortable">Comfortable</option>
                      <option value="compact">Compact</option>
                    </Select>
                  </SettingRow>

                  <SettingRow
                    title="Collapse Sidebar by Default"
                    description="Start new sessions with a compact icon-only navigation sidebar."
                  >
                    <Switch
                      checked={appearance.sidebarCollapsedByDefault}
                      onCheckedChange={(v) => updateAppearance({ sidebarCollapsedByDefault: v })}
                    />
                  </SettingRow>

                  <SettingRow
                    title="Reduced Motion"
                    description="Minimize non-essential transitions and animations."
                  >
                    <Switch
                      checked={appearance.reducedMotion}
                      onCheckedChange={(v) => updateAppearance({ reducedMotion: v })}
                    />
                  </SettingRow>
                </SectionCard>
              )}

              {section === 'caller' && <CallAssistantSettingsSection />}

              {section === 'voice' && (
                <div className="space-y-4">
                  {/* Live Microphone & Speaker Test */}
                  <SectionCard>
                    <div className="space-y-3 py-4">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <p className="text-sm font-medium text-foreground">Hardware & Audio Test</p>
                          <p className="text-xs text-muted-foreground">
                            Test your real microphone input level and speaker output in the browser.
                          </p>
                        </div>
                        <div className="flex flex-wrap items-center gap-2">
                          <Button variant="outline" size="sm" onClick={loadDevices}>
                            <RefreshCw className="mr-1.5 h-3.5 w-3.5" />
                            Refresh Devices
                          </Button>
                          <Button
                            variant={micTesting ? 'destructive' : 'default'}
                            size="sm"
                            onClick={toggleMicTest}
                          >
                            <Mic className="mr-1.5 h-3.5 w-3.5" />
                            {micTesting ? 'Stop Mic Test' : 'Test Microphone'}
                          </Button>
                          <Button
                            variant="outline"
                            size="sm"
                            disabled={speakerTesting}
                            onClick={playSpeakerTest}
                          >
                            <Volume2 className="mr-1.5 h-3.5 w-3.5" />
                            {speakerTesting ? 'Playing...' : 'Test Speaker'}
                          </Button>
                        </div>
                      </div>

                      {/* Real input level bar */}
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between text-xs text-muted-foreground">
                          <span>
                            {micTesting
                              ? micVoiceActive
                                ? 'Speech detected'
                                : 'Listening (ambient level)'
                              : 'Microphone idle'}
                          </span>
                          <span>{Math.round(micLevel * 100)}%</span>
                        </div>
                        <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
                          <div
                            className={cn(
                              'h-full transition-all duration-75',
                              micVoiceActive ? 'bg-emerald-500' : 'bg-primary'
                            )}
                            style={{ width: `${Math.min(100, Math.round(micLevel * 100))}%` }}
                          />
                        </div>
                      </div>

                      {micError ? (
                        <p className="text-xs text-destructive">{micError}</p>
                      ) : null}
                    </div>

                    <SettingRow title="Microphone Input" description="Select the audio input device for voice capture.">
                      <Select
                        value={voice.selectedMicId}
                        onChange={(e) => updateVoice({ selectedMicId: e.target.value })}
                        className="sm:w-64"
                      >
                        <option value="">System Default Microphone</option>
                        {inputDevices.map((d) => (
                          <option key={d.deviceId} value={d.deviceId}>
                            {d.label}
                          </option>
                        ))}
                      </Select>
                    </SettingRow>

                    <SettingRow
                      title="Speaker Output"
                      description="Select output device where supported by your browser."
                    >
                      <Select
                        value={voice.selectedSpeakerId}
                        onChange={(e) => updateVoice({ selectedSpeakerId: e.target.value })}
                        className="sm:w-64"
                      >
                        <option value="">System Default Speaker</option>
                        {outputDevices.map((d) => (
                          <option key={d.deviceId} value={d.deviceId}>
                            {d.label}
                          </option>
                        ))}
                      </Select>
                    </SettingRow>
                  </SectionCard>

                  <SectionCard>
                    <SettingRow
                      title="Interaction Mode"
                      description="Choose continuous hands-free listening or push-to-talk."
                    >
                      <Select
                        value={voice.interactionMode}
                        onChange={(e) =>
                          updateVoice({
                            interactionMode: e.target.value as 'continuous' | 'push_to_talk',
                          })
                        }
                        className="sm:w-56"
                      >
                        <option value="continuous">Continuous Conversation</option>
                        <option value="push_to_talk">Push-to-Talk</option>
                      </Select>
                    </SettingRow>

                    <SettingRow
                      title="Automatic Language Detection"
                      description="Allow Whisper / STT to auto-detect English, Kannada, Hindi, Telugu, Tamil, and more."
                    >
                      <Switch
                        checked={voice.autoLanguageDetection}
                        onCheckedChange={(v) => updateVoice({ autoLanguageDetection: v })}
                      />
                    </SettingRow>

                    {voiceLanguages.length > 0 ? (
                      <SettingRow
                        title="Backend STT Language"
                        description="Manual speech recognition language when auto-detection is turned off."
                      >
                        <Select
                          value={general.language}
                          disabled={voice.autoLanguageDetection}
                          onChange={(e) => updateGeneral({ language: e.target.value })}
                          className="sm:w-56"
                        >
                          {voiceLanguages.map((l) => (
                            <option key={l.code} value={l.code}>
                              {l.label}
                            </option>
                          ))}
                        </Select>
                      </SettingRow>
                    ) : null}

                    <SettingRow
                      title="Voice Activity Detection (VAD)"
                      description="Automatically detect when you start and stop speaking."
                    >
                      <Switch
                        checked={voice.autoVoiceDetection}
                        onCheckedChange={(v) => updateVoice({ autoVoiceDetection: v })}
                      />
                    </SettingRow>

                    <SettingRow
                      title="Low-Volume Speech Enhancement"
                      description="Boost quiet microphones using Web Audio gain normalization."
                    >
                      <Switch
                        checked={voice.quietVoiceEnhancement}
                        onCheckedChange={(v) => updateVoice({ quietVoiceEnhancement: v })}
                      />
                    </SettingRow>

                    <SettingRow
                      title="Automatic Gain Control (AGC)"
                      description="Browser constraint to normalize microphone input volume."
                    >
                      <Switch
                        checked={voice.automaticGainControl}
                        onCheckedChange={(v) => updateVoice({ automaticGainControl: v })}
                      />
                    </SettingRow>

                    <SettingRow
                      title="Noise Suppression"
                      description="Reduce steady background noise during microphone capture."
                    >
                      <Switch
                        checked={voice.noiseSuppression}
                        onCheckedChange={(v) => updateVoice({ noiseSuppression: v })}
                      />
                    </SettingRow>

                    <SettingRow
                      title="Acoustic Echo Cancellation"
                      description="Prevent speaker playback from feeding back into your microphone."
                    >
                      <Switch
                        checked={voice.echoCancellation}
                        onCheckedChange={(v) => updateVoice({ echoCancellation: v })}
                      />
                    </SettingRow>

                    <SettingRow
                      title="Speaking Speed"
                      description={`Playback rate: ${voice.speakingSpeed.toFixed(1)}x`}
                    >
                      <input
                        type="range"
                        min={0.6}
                        max={1.8}
                        step={0.1}
                        value={voice.speakingSpeed}
                        onChange={(e) => updateVoice({ speakingSpeed: Number(e.target.value) })}
                        className="w-44 accent-primary"
                      />
                    </SettingRow>

                    <SettingRow
                      title="Save Audio Recordings"
                      description="Allow backend audio retention for playback and review when connected."
                    >
                      <Switch
                        checked={voice.saveAudioRecordings}
                        onCheckedChange={(v) => updateVoice({ saveAudioRecordings: v })}
                      />
                    </SettingRow>
                  </SectionCard>
                </div>
              )}

              {section === 'ai' && (
                <div className="space-y-4">
                  <SectionCard>
                    <SettingRow
                      title="Default AI Model"
                      description={
                        modelsLive
                          ? 'Models discovered dynamically from your connected backend.'
                          : 'Connect your backend to discover available LLM providers and models.'
                      }
                    >
                      {modelsLive && models.length > 0 ? (
                        <Select
                          value={aiModel.model}
                          onChange={(e) => {
                            const found = models.find((m) => m.id === e.target.value);
                            updateAIModel({
                              model: e.target.value,
                              provider: found?.provider ?? aiModel.provider,
                            });
                          }}
                          className="sm:w-64"
                        >
                          {models.map((m) => (
                            <option key={m.id} value={m.id}>
                              {m.name} ({m.provider})
                            </option>
                          ))}
                        </Select>
                      ) : (
                        <Badge variant="secondary">
                          {modelsLoading ? 'Discovering models...' : 'Backend Offline'}
                        </Badge>
                      )}
                    </SettingRow>

                    {selectedModelMeta ? (
                      <div className="flex flex-wrap items-center gap-1.5 py-3">
                        <span className="mr-1 text-xs text-muted-foreground">Capabilities:</span>
                        {selectedModelMeta.capabilities.streaming && <Badge variant="secondary">Streaming</Badge>}
                        {selectedModelMeta.capabilities.toolCalling && <Badge variant="secondary">Tool Calling</Badge>}
                        {selectedModelMeta.capabilities.multilingual && <Badge variant="secondary">Multilingual</Badge>}
                        {selectedModelMeta.capabilities.vision && <Badge variant="secondary">Vision</Badge>}
                        {selectedModelMeta.capabilities.reasoning && <Badge variant="secondary">Reasoning</Badge>}
                      </div>
                    ) : null}

                    <SettingRow
                      title="Context Window Strategy"
                      description="Balance conversation depth against response latency."
                    >
                      <Select
                        value={aiModel.contextWindowMode}
                        onChange={(e) =>
                          updateAIModel({
                            contextWindowMode: e.target.value as 'minimal' | 'balanced' | 'extended',
                          })
                        }
                        className="sm:w-56"
                      >
                        <option value="minimal">Minimal</option>
                        <option value="balanced">Balanced</option>
                        <option value="extended">Extended</option>
                      </Select>
                    </SettingRow>
                  </SectionCard>

                  {/* Progressive disclosure for advanced parameters */}
                  <div className="rounded-xl border border-border bg-card">
                    <button
                      type="button"
                      onClick={() => setAdvancedAiOpen((v) => !v)}
                      className="flex w-full items-center justify-between px-5 py-3.5 text-left text-sm font-medium text-foreground hover:bg-muted/30"
                    >
                      <span>Advanced Model Parameters</span>
                      {advancedAiOpen ? (
                        <ChevronDown className="h-4 w-4 text-muted-foreground" />
                      ) : (
                        <ChevronRight className="h-4 w-4 text-muted-foreground" />
                      )}
                    </button>

                    {advancedAiOpen ? (
                      <div className="divide-y divide-border border-t border-border px-5">
                        <SettingRow
                          title="Temperature"
                          description={`Controls randomness (${aiModel.temperature.toFixed(1)}). Lower values are more deterministic.`}
                        >
                          <input
                            type="range"
                            min={0}
                            max={2}
                            step={0.1}
                            value={aiModel.temperature}
                            onChange={(e) => updateAIModel({ temperature: Number(e.target.value) })}
                            className="w-44 accent-primary"
                          />
                        </SettingRow>

                        <SettingRow title="Maximum Output Tokens" description="Upper token limit per assistant turn.">
                          <Input
                            type="number"
                            min={256}
                            max={32768}
                            value={aiModel.maxResponseTokens}
                            onChange={(e) =>
                              updateAIModel({ maxResponseTokens: Number(e.target.value) || 2048 })
                            }
                            className="sm:w-36"
                          />
                        </SettingRow>

                        <SettingRow
                          title="Reasoning Effort"
                          description="Depth of multi-step reasoning for reasoning-capable models."
                        >
                          <Select
                            value={aiModel.reasoningEffort}
                            onChange={(e) =>
                              updateAIModel({
                                reasoningEffort: e.target.value as 'low' | 'medium' | 'high',
                              })
                            }
                            className="sm:w-36"
                          >
                            <option value="low">Low</option>
                            <option value="medium">Medium</option>
                            <option value="high">High</option>
                          </Select>
                        </SettingRow>

                        <SettingRow title="Request Timeout (seconds)" description="Maximum wait before cancelling a model request.">
                          <Input
                            type="number"
                            min={10}
                            max={300}
                            value={aiModel.timeoutSeconds}
                            onChange={(e) => updateAIModel({ timeoutSeconds: Number(e.target.value) || 60 })}
                            className="sm:w-36"
                          />
                        </SettingRow>

                        <SettingRow title="Retry Attempts" description="Automatic retries on transient provider errors.">
                          <Input
                            type="number"
                            min={0}
                            max={5}
                            value={aiModel.maxRetries}
                            onChange={(e) => updateAIModel({ maxRetries: Number(e.target.value) || 0 })}
                            className="sm:w-36"
                          />
                        </SettingRow>
                      </div>
                    ) : null}
                  </div>
                </div>
              )}

              {section === 'connectors' && (
                <SectionCard>
                  <SettingRow
                    title="Connected Applications"
                    description="Apps, MCP servers, and tool permissions are managed centrally in the MCP Connectors marketplace."
                  >
                    <div className="flex items-center gap-2">
                      <Badge variant={configuredAccountsCount > 0 ? 'success' : 'secondary'}>
                        {configuredAccountsCount} Configured
                      </Badge>
                      <Link to="/connectors">
                        <Button size="sm">
                          Manage Connectors
                          <ExternalLink className="ml-1.5 h-3.5 w-3.5" />
                        </Button>
                      </Link>
                    </div>
                  </SettingRow>
                </SectionCard>
              )}

              {section === 'agents' && (
                <SectionCard>
                  <SettingRow
                    title="Enable Agent Mode by Default"
                    description="Allow multi-step planning and authorized MCP tool execution in new chats."
                  >
                    <Switch checked={agentMode} onCheckedChange={setAgentMode} />
                  </SettingRow>

                  <SettingRow
                    title="Default Assistant Agent"
                    description="Select which configured agent handles requests when Agent Mode is enabled."
                  >
                    <Select
                      value={selectedAgentId ?? ''}
                      onChange={(e) => setSelectedAgentId(e.target.value || null)}
                      className="sm:w-56"
                    >
                      <option value="">Automatic Routing</option>
                      {agents
                        .filter((a) => a.enabled)
                        .map((a) => (
                          <option key={a.id} value={a.id}>
                            {a.name}
                          </option>
                        ))}
                    </Select>
                  </SettingRow>

                  <SettingRow
                    title="Scheduled & Event Automations"
                    description={
                      automationsAvailable
                        ? `Active providers: ${automationCapabilities.supportedProviders.join(', ') || 'Backend Ready'}`
                        : 'Disabled until the backend automations service (LangGraph, n8n, Composio, Zapier) is online.'
                    }
                  >
                    <Badge variant={automationsAvailable ? 'success' : 'secondary'}>
                      {automationsAvailable ? 'Capabilities Ready' : 'Awaiting Backend'}
                    </Badge>
                  </SettingRow>

                  <SettingRow
                    title="Agent & Harness Configuration"
                    description="Configure custom agents, execution limits, and tool policies."
                  >
                    <div className="flex gap-2">
                      <Link to="/agents">
                        <Button variant="outline" size="sm">
                          Agents
                        </Button>
                      </Link>
                      <Link to="/harness">
                        <Button variant="outline" size="sm">
                          Harness Controls
                        </Button>
                      </Link>
                    </div>
                  </SettingRow>
                </SectionCard>
              )}

              {section === 'memory' && (
                <SectionCard>
                  <SettingRow
                    title="Save Conversation History"
                    description="Keep local conversation transcripts accessible in your sidebar."
                  >
                    <Switch
                      checked={memory.saveConversationHistory}
                      onCheckedChange={(v) => updateMemory({ saveConversationHistory: v })}
                    />
                  </SettingRow>

                  <SettingRow
                    title="Long-Term Memory"
                    description={
                      isOnline
                        ? 'Allow the assistant to remember helpful preferences across sessions.'
                        : 'Memory persistence activates when your backend database is connected.'
                    }
                  >
                    <Switch
                      checked={memory.memoryEnabled}
                      onCheckedChange={(v) => updateMemory({ memoryEnabled: v })}
                    />
                  </SettingRow>

                  <SettingRow title="Memory Retention (days)" description="Automatically expire stored memory items after this period.">
                    <Input
                      type="number"
                      min={1}
                      max={365}
                      value={memory.retentionDays}
                      onChange={(e) => updateMemory({ retentionDays: Number(e.target.value) || 30 })}
                      className="sm:w-36"
                    />
                  </SettingRow>

                  <div className="space-y-2 py-4">
                    <p className="text-sm font-medium text-foreground">Custom Assistant Instructions</p>
                    <p className="text-xs text-muted-foreground">
                      Guidance applied to future responses (for example, tone, formatting, or domain preferences).
                    </p>
                    <Textarea
                      value={memory.customInstructions}
                      onChange={(e) => updateMemory({ customInstructions: e.target.value })}
                      placeholder="e.g., Keep voice responses concise and summarize tool outputs clearly."
                    />
                  </div>

                  {memorySummary ? (
                    <div className="py-3 text-xs text-muted-foreground">
                      Stored backend memory items: <strong className="text-foreground">{memorySummary.count}</strong>
                    </div>
                  ) : null}

                  <SettingRow
                    title="Clear Stored Conversations"
                    description="Remove locally cached conversations from this browser."
                  >
                    <Button variant="destructive" size="sm" onClick={() => setClearMemoryOpen(true)}>
                      <Trash2 className="mr-1.5 h-3.5 w-3.5" />
                      Clear Memory
                    </Button>
                  </SettingRow>
                </SectionCard>
              )}

              {section === 'notifications' && (
                <SectionCard>
                  <SettingRow
                    title="Desktop Notifications"
                    description={`Current browser permission: ${notificationPermission}`}
                  >
                    <div className="flex items-center gap-2">
                      <Switch
                        checked={general.desktopNotifications}
                        onCheckedChange={(v) => updateGeneral({ desktopNotifications: v })}
                      />
                      {notificationPermission === 'default' ? (
                        <Button variant="outline" size="sm" onClick={requestNotificationPermission}>
                          Allow
                        </Button>
                      ) : null}
                    </div>
                  </SettingRow>

                  <SettingRow title="Agent Task Completion" description="Notify when long-running agent tasks finish.">
                    <Switch
                      checked={notifications.agentTaskCompleted}
                      onCheckedChange={(v) => updateNotifications({ agentTaskCompleted: v })}
                    />
                  </SettingRow>

                  <SettingRow title="Human Approval Requests" description="Alert immediately when an action awaits your approval.">
                    <Switch
                      checked={notifications.approvalRequested}
                      onCheckedChange={(v) => updateNotifications({ approvalRequested: v })}
                    />
                  </SettingRow>

                  <SettingRow title="Connector Authorization Expiration" description="Warn when OAuth tokens or sessions need reauthorization.">
                    <Switch
                      checked={notifications.connectorAuthExpired}
                      onCheckedChange={(v) => updateNotifications({ connectorAuthExpired: v })}
                    />
                  </SettingRow>

                  <SettingRow title="Connector Failures" description="Notify when a connected MCP server becomes unreachable.">
                    <Switch
                      checked={notifications.connectorConnectionFailed}
                      onCheckedChange={(v) => updateNotifications({ connectorConnectionFailed: v })}
                    />
                  </SettingRow>

                  <SettingRow title="Workflow Completion" description="Alert when scheduled or manual workflows complete.">
                    <Switch
                      checked={notifications.workflowCompleted}
                      onCheckedChange={(v) => updateNotifications({ workflowCompleted: v })}
                    />
                  </SettingRow>

                  <SettingRow title="Deployment Completed" description="Notify when a deployment finishes successfully.">
                    <Switch
                      checked={notifications.deploymentCompleted}
                      onCheckedChange={(v) => updateNotifications({ deploymentCompleted: v })}
                    />
                  </SettingRow>

                  <SettingRow title="Deployment Failed" description="Alert immediately if a build or deployment fails.">
                    <Switch
                      checked={notifications.deploymentFailed}
                      onCheckedChange={(v) => updateNotifications({ deploymentFailed: v })}
                    />
                  </SettingRow>

                  <SettingRow title="Infrastructure Alerts" description="Receive alerts from connected cloud and monitoring tools.">
                    <Switch
                      checked={notifications.infrastructureAlerts}
                      onCheckedChange={(v) => updateNotifications({ infrastructureAlerts: v })}
                    />
                  </SettingRow>
                </SectionCard>
              )}

              {section === 'security' && (
                <div className="space-y-4">
                  <div className="flex items-start gap-2.5 rounded-xl border border-border bg-muted/30 p-4 text-xs text-muted-foreground">
                    <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                    <span>
                      Approval preferences here sync with the backend harness policy engine. Mandatory server-side security rules cannot be bypassed from the browser.
                    </span>
                  </div>

                  <SectionCard>
                    <SettingRow title="Session Timeout (minutes)" description="Automatically lock or expire idle sessions.">
                      <Input
                        type="number"
                        min={5}
                        max={480}
                        value={security.sessionTimeoutMinutes}
                        onChange={(e) =>
                          updateSecurity({ sessionTimeoutMinutes: Number(e.target.value) || 60 })
                        }
                        className="sm:w-36"
                      />
                    </SettingRow>

                    <SettingRow
                      title="Require Approval for Sensitive Tools"
                      description="Prompt for confirmation before sending external communications, deleting files, or modifying records."
                    >
                      <Switch
                        checked={security.requireApprovalForSensitiveTools}
                        onCheckedChange={(v) =>
                          updateSecurity({ requireApprovalForSensitiveTools: v })
                        }
                      />
                    </SettingRow>

                    <SettingRow
                      title="Strict Credential Redaction"
                      description="Redact tokens, secret keys, and authorization headers from logs and transcripts."
                    >
                      <Switch
                        checked={security.strictCredentialRedaction}
                        onCheckedChange={(v) => updateSecurity({ strictCredentialRedaction: v })}
                      />
                    </SettingRow>

                    <SettingRow
                      title="Manual Production Deployment Approval"
                      description="Require explicit human confirmation before production deployments or DNS changes."
                    >
                      <Switch
                        checked={security.manualProductionDeployApproval}
                        onCheckedChange={(v) => updateSecurity({ manualProductionDeployApproval: v })}
                      />
                    </SettingRow>
                  </SectionCard>
                </div>
              )}

              {section === 'privacy' && (
                <SectionCard>
                  <SettingRow
                    title="Audio Recording Retention (days)"
                    description="Backend retention period when audio recording storage is enabled."
                  >
                    <Input
                      type="number"
                      min={0}
                      max={365}
                      value={privacy.audioRetentionDays}
                      onChange={(e) => updatePrivacy({ audioRetentionDays: Number(e.target.value) || 0 })}
                      className="sm:w-36"
                    />
                  </SettingRow>

                  <SettingRow
                    title="Document Retention (days)"
                    description="Retention period for uploaded Knowledge Base documents."
                  >
                    <Input
                      type="number"
                      min={1}
                      max={365}
                      value={privacy.documentRetentionDays}
                      onChange={(e) =>
                        updatePrivacy({ documentRetentionDays: Number(e.target.value) || 90 })
                      }
                      className="sm:w-36"
                    />
                  </SettingRow>

                  <SettingRow
                    title="Export Local Data"
                    description="Download locally stored conversations and preferences as JSON."
                  >
                    <Button variant="outline" size="sm" onClick={handleExportLocalData}>
                      <Download className="mr-1.5 h-3.5 w-3.5" />
                      Export JSON
                    </Button>
                  </SettingRow>

                  <SettingRow
                    title="Clear Local Activity Logs"
                    description="Remove locally recorded activity log entries from this browser."
                  >
                    <Button variant="outline" size="sm" onClick={() => setClearLogsOpen(true)}>
                      Clear Logs
                    </Button>
                  </SettingRow>

                  <SettingRow
                    title="Delete Account"
                    description="Permanent account deletion is processed exclusively through the authenticated backend."
                  >
                    <Button variant="destructive" size="sm" disabled={!isOnline}>
                      Request Deletion
                    </Button>
                  </SettingRow>
                </SectionCard>
              )}

              {section === 'developer' && showDeveloperSettings && (
                <SectionCard>
                  <SettingRow
                    title="Backend Connection Status"
                    description={`Health endpoint: ${envConfig.BACKEND_HEALTH_URL}`}
                  >
                    <div className="flex items-center gap-2">
                      <Badge variant={isOnline ? 'success' : 'secondary'}>
                        {isChecking ? 'Checking...' : healthStatus}
                      </Badge>
                      <Button variant="outline" size="sm" onClick={retryHealth}>
                        <RefreshCw className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </SettingRow>

                  <SettingRow title="Configured API Endpoint" description="Public REST API base URL from Vite environment.">
                    <code className="rounded bg-muted px-2 py-1 text-xs text-foreground">
                      {envConfig.API_BASE_URL}
                    </code>
                  </SettingRow>

                  <SettingRow title="Configured WebSocket Endpoint" description="Real-time voice and agent event stream.">
                    <code className="rounded bg-muted px-2 py-1 text-xs text-foreground">
                      {envConfig.WS_URL}
                    </code>
                  </SettingRow>

                  <SettingRow
                    title="Discovered Capabilities"
                    description="Services advertised by the backend capability endpoint."
                  >
                    <div className="flex flex-wrap gap-1.5">
                      <Badge variant={capabilities.mcp ? 'success' : 'secondary'}>MCP</Badge>
                      <Badge variant={capabilities.llm ? 'success' : 'secondary'}>LLM</Badge>
                      <Badge variant={capabilities.stt ? 'success' : 'secondary'}>STT</Badge>
                      <Badge variant={capabilities.tts ? 'success' : 'secondary'}>TTS</Badge>
                      <Badge variant={capabilities.rag ? 'success' : 'secondary'}>RAG</Badge>
                    </div>
                  </SettingRow>

                  <SettingRow
                    title="MCP Server & Preset Configuration"
                    description="Inspect or import sanitized MCP server configurations and stdio presets."
                  >
                    <Button variant="outline" size="sm" onClick={() => setDrawerOpen(true)}>
                      Open MCP Developer Drawer
                    </Button>
                  </SettingRow>
                </SectionCard>
              )}
            </div>
        </div>

        {/* Confirmation Dialogs */}
        <ConfirmDialog
          open={clearMemoryOpen}
          title="Clear Local Conversations"
          description="This will remove all locally stored conversations from this browser. Backend records (when connected) are managed separately."
          confirmLabel="Clear Conversations"
          destructive
          onConfirm={() => {
            clearAllConversations();
            setClearMemoryOpen(false);
          }}
          onClose={() => setClearMemoryOpen(false)}
        />

        <ConfirmDialog
          open={clearLogsOpen}
          title="Clear Local Activity Logs"
          description="Remove all locally recorded activity log entries from this browser?"
          confirmLabel="Clear Logs"
          destructive
          onConfirm={() => {
            clearActivityLogs();
            setClearLogsOpen(false);
          }}
          onClose={() => setClearLogsOpen(false)}
        />

        <ConfirmDialog
          open={resetDefaultsOpen}
          title="Reset Settings to Defaults"
          description="Restore all local preferences (appearance, voice, model, notifications, and security) to their default values?"
          confirmLabel="Reset Defaults"
          destructive
          onConfirm={() => {
            resetDefaults();
            setResetDefaultsOpen(false);
          }}
          onClose={() => setResetDefaultsOpen(false)}
        />

        <DeveloperSettingsDrawer open={drawerOpen} onClose={() => setDrawerOpen(false)} />
      </div>
      );
}
