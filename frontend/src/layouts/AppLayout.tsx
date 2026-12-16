import { useEffect, useMemo, useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import {
  AudioLines,
  Blocks,
  BrainCircuit,
  ChevronLeft,
  ChevronRight,
  Layers,
  LogOut,
  Menu,
  MessageSquarePlus,
  Moon,
  Pin,
  RefreshCw,
  ScrollText,
  Search,
  SlidersHorizontal,
  Sun,
  X,
} from 'lucide-react';
import { BrandLogo } from '../components/common/BrandLogo';
import { NotificationCenter } from '../components/common/NotificationCenter';
import { PwaStatusBanner } from '../components/common/PwaStatusBanner';
import { IncomingCallBanner } from '../features/caller/components/IncomingCallBanner';
import { useCallerStore } from '../features/caller/stores/useCallerStore';
import { useBackendCapabilities } from '../hooks/useBackendCapabilities';
import { useBackendHealth } from '../hooks/useBackendHealth';
import { useRealtimeSync } from '../hooks/useRealtimeSync';
import { BrowserAudioEngine } from '../services/audio/audioEngine';
import { authApi } from '../services/api/authApi';
import { clearUserSessionCaches } from '../services/backend/synchronization';
import { useAppDataStore } from '../stores/useAppDataStore';
import { useAssistantStore } from '../stores/useAssistantStore';
import { useAuthStore } from '../stores/useAuthStore';
import { useSettingsStore } from '../stores/useSettingsStore';
import { cn } from '../utils/cn';
import { ENV } from '../utils/env';
import { formatRelativeDateGroup } from '../utils/format';

const NAV_ITEMS = [
  { to: '/', label: 'Chat & Voice', icon: AudioLines, end: true },
  { to: '/connectors', label: 'MCP Connectors', icon: Blocks, end: false },
  { to: '/agents', label: 'Agents', icon: BrainCircuit, end: false },
  { to: '/workspaces', label: 'Workspaces', icon: Layers, end: false },
  { to: '/activity-logs', label: 'Activity Logs', icon: ScrollText, end: false },
  { to: '/settings', label: 'Settings', icon: SlidersHorizontal, end: false },
] as const;

export function AppLayout() {
  const { general, appearance, setTheme, updateAppearance } = useSettingsStore();
  const isPinnedCollapsed = appearance.sidebarCollapsedByDefault;
  const [isHovered, setIsHovered] = useState(false);
  const collapsed = isPinnedCollapsed && !isHovered;
  const setCollapsed = (next: boolean | ((prev: boolean) => boolean)) => {
    const resolved = typeof next === 'function' ? next(isPinnedCollapsed) : next;
    setIsHovered(false);
    updateAppearance({ sidebarCollapsedByDefault: resolved });
  };
  const [statusExpanded, setStatusExpanded] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const queryClient = useQueryClient();
  const { user: authUser, signOut } = useAuthStore();
  const {
    activeCall,
    rules: callerRules,
    setActiveCall,
    setAiAssistantEnabled,
    answerCallManually,
    answerCallWithAi,
    dismissAiPopup,
    declineCall,
    takeOverActiveCall,
    endActiveCall,
    tryAutoAnswerIfEligible,
  } = useCallerStore();
  const { isOnline, isChecking, retry } = useBackendHealth();

  useEffect(() => {
    if (!isOnline) return;
    void import('../features/caller/services/callerApi').then(({ callerApi }) => {
      void callerApi
        .reconcileActiveCall()
        .then((remote) => {
          if (remote && !useCallerStore.getState().activeCall) {
            setActiveCall({
              id: remote.id,
              callerName: remote.callerName,
              phoneNumber: remote.phoneNumber,
              status: remote.status,
              startedAt: remote.startedAt,
              isMuted: false,
              isSpeakerOn: false,
              aiSpeaking: remote.aiAttended,
              listeningState: remote.aiAttended ? 'listening' : 'idle',
              consentGranted: false,
              telephonyChannel: remote.telephonyChannel,
              transcript: [],
            });
          }
        })
        .catch(() => undefined);
    });
  }, [isOnline, setActiveCall]);

  useEffect(() => {
    if (
      !activeCall ||
      activeCall.status !== 'ringing' ||
      activeCall.autoAnswerCancelled ||
      activeCall.autoAnswerDeadlineAt == null
    ) {
      return;
    }
    const timer = window.setInterval(() => {
      tryAutoAnswerIfEligible();
    }, 500);
    return () => window.clearInterval(timer);
  }, [activeCall, tryAutoAnswerIfEligible]);
  const { capabilities } = useBackendCapabilities();
  useRealtimeSync();

  const conversations = useAppDataStore((s) => s.conversations);
  const { activeConversationId, setActiveConversationId } = useAssistantStore();
  const [chatSearch, setChatSearch] = useState('');
  const location = useLocation();
  const navigate = useNavigate();

  const groupedChats = useMemo(() => {
    const q = chatSearch.trim().toLowerCase();
    const active = conversations.filter((c) => {
      if (c.archived) return false;
      if (!q) return true;
      return c.title.toLowerCase().includes(q);
    });
    const map = new Map<string, typeof active>();
    for (const c of active) {
      const grp = formatRelativeDateGroup(c.updatedAt);
      const list = map.get(grp) ?? [];
      list.push(c);
      map.set(grp, list);
    }
    return Array.from(map.entries());
  }, [chatSearch, conversations]);

  const audioSupport = BrowserAudioEngine.checkSupport();

  const isDark =
    general.theme === 'dark' ||
    (general.theme === 'system' &&
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-color-scheme: dark)').matches);

  const toggleTheme = () => {
    setTheme(isDark ? 'light' : 'dark');
  };

  const currentTitle =
    NAV_ITEMS.find((item) =>
      item.end ? location.pathname === item.to : location.pathname.startsWith(item.to)
    )?.label ?? ENV.APP_NAME;

  useEffect(() => {
    document.title = `${ENV.APP_NAME} — ${currentTitle}`;
  }, [currentTitle]);

  const handleNewConversation = () => {
    setActiveConversationId(null);
    setMobileOpen(false);
    navigate('/');
  };

  const handleSignOut = () => {
    if (isOnline) {
      void authApi.logout().catch(() => undefined);
    }
    clearUserSessionCaches(queryClient);
    signOut();
    setMobileOpen(false);
    navigate('/auth', { replace: true });
  };

  const serviceStatuses = [
    {
      label: 'MCP Service',
      ready: capabilities.mcp,
      statusText: capabilities.mcp ? 'Online' : 'Offline',
    },
    {
      label: 'LLM Service',
      ready: capabilities.llm,
      statusText: capabilities.llm ? 'Online' : 'Offline',
    },
    {
      label: 'Voice Service',
      ready: capabilities.stt || audioSupport.mediaDevices,
      statusText: capabilities.stt
        ? 'Online'
        : audioSupport.mediaDevices
          ? 'Browser Ready'
          : 'Unsupported',
    },
    {
      label: 'Database',
      ready: capabilities.memory || capabilities.rag,
      statusText: capabilities.memory || capabilities.rag ? 'Online' : 'Offline',
    },
  ];

  return (
    <div className="flex min-h-[100dvh] w-full bg-background text-foreground bg-[radial-gradient(ellipse_at_top,rgba(99,102,241,0.10),transparent_55%)]">
      {/* Desktop Sidebar (reserves 68px when auto-collapsing so hover-expand overlays without layout shift) */}
      <div
        className={cn(
          'hidden md:block shrink-0 transition-all duration-200',
          isPinnedCollapsed ? 'w-[68px]' : 'w-64'
        )}
      >
        <aside
          onMouseEnter={() => {
            if (isPinnedCollapsed) setIsHovered(true);
          }}
          onMouseLeave={() => {
            if (isHovered) setIsHovered(false);
          }}
          className={cn(
            'fixed top-0 left-0 z-40 flex h-[100dvh] flex-col border-r border-border bg-card/90 backdrop-blur-xl transition-all duration-200',
            collapsed ? 'w-[68px]' : 'w-64',
            isPinnedCollapsed && isHovered && 'shadow-2xl'
          )}
        >
          <div className="flex h-14 items-center justify-between px-3 border-b border-border">
            {!collapsed && (
              <div className="flex items-center gap-2.5 px-1.5">
                <BrandLogo />
                <div className="min-w-0">
                  <span className="font-semibold tracking-tight text-sm block truncate">
                    {ENV.APP_NAME}
                  </span>
                </div>
              </div>
            )}
            {collapsed && <BrandLogo className="mx-auto" />}
            <button
              type="button"
              onClick={() => setCollapsed(!isPinnedCollapsed)}
              aria-label={isPinnedCollapsed ? 'Pin sidebar open' : 'Auto-collapse sidebar'}
              title={isPinnedCollapsed ? 'Keep sidebar open permanently' : 'Auto-collapse when cursor leaves'}
              className={cn(
                'rounded-lg p-1.5 text-muted-foreground hover:bg-accent hover:text-foreground transition-colors',
                collapsed && 'hidden'
              )}
            >
              {isPinnedCollapsed ? (
                <Pin className="h-4 w-4" />
              ) : (
                <ChevronLeft className="h-4 w-4" />
              )}
            </button>
          </div>

          {/* New Chat CTA & Search */}
          <div className="p-2.5 space-y-2">
            <button
              type="button"
              onClick={handleNewConversation}
              title="New Chat"
              className={cn(
                'flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 px-3 py-2 text-xs font-semibold text-white shadow-sm hover:brightness-110 transition-all',
                collapsed && 'px-0'
              )}
            >
              <MessageSquarePlus className="h-4 w-4 shrink-0" />
              {!collapsed && <span>New Chat</span>}
            </button>

            {!collapsed && (
              <div className="relative">
                <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
                <input
                  type="search"
                  value={chatSearch}
                  onChange={(e) => setChatSearch(e.target.value)}
                  placeholder="Search chats..."
                  aria-label="Search chats"
                  className="h-8 w-full rounded-lg border border-border bg-background/60 pl-8 pr-2.5 text-xs placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-ring"
                />
              </div>
            )}
          </div>

          <nav className="flex-1 space-y-1 p-2.5 overflow-y-auto" aria-label="Main Navigation">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  title={collapsed ? item.label : undefined}
                  className={({ isActive }) =>
                    cn(
                      'flex items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium transition-all',
                      isActive
                        ? 'bg-gradient-to-r from-indigo-500/20 to-violet-500/10 text-primary border border-primary/25 shadow-sm'
                        : 'text-muted-foreground hover:bg-accent/70 hover:text-foreground border border-transparent',
                      collapsed && 'justify-center px-2'
                    )
                  }
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  {!collapsed && <span className="truncate">{item.label}</span>}
                </NavLink>
              );
            })}

            {/* Dynamic Date-Grouped Conversation History (only non-empty groups shown) */}
            {!collapsed && groupedChats.length > 0 && (
              <div className="pt-3 mt-2 border-t border-border/70 space-y-2.5">
                {groupedChats.map(([group, items]) => (
                  <div key={group} className="space-y-1">
                    <span className="px-2 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                      {group}
                    </span>
                    {items.slice(0, 6).map((c) => (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => {
                          setActiveConversationId(c.id);
                          navigate('/');
                        }}
                        className={cn(
                          'block w-full truncate rounded-lg px-2.5 py-1.5 text-left text-xs transition-colors',
                          activeConversationId === c.id && location.pathname === '/'
                            ? 'bg-accent text-foreground font-medium'
                            : 'text-muted-foreground hover:bg-accent/50 hover:text-foreground'
                        )}
                      >
                        {c.title}
                      </button>
                    ))}
                  </div>
                ))}
              </div>
            )}
          </nav>

          {/* Compact Dynamic Status & Theme Footer */}
          <div className="mt-auto border-t border-border p-2.5 space-y-2">
            {collapsed && (
              <button
                type="button"
                onClick={() => setCollapsed(false)}
                aria-label="Expand sidebar"
                className="flex w-full items-center justify-center rounded-lg p-2 text-muted-foreground hover:bg-accent hover:text-foreground"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            )}

            {!collapsed && (
              <div className="rounded-xl border border-border bg-background/50 p-2.5 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => setStatusExpanded((v) => !v)}
                    className="flex flex-1 items-center justify-between text-left text-[11px] font-medium text-muted-foreground hover:text-foreground"
                  >
                    <span className="inline-flex items-center gap-1.5">
                      <span
                        className={cn(
                          'h-2 w-2 rounded-full',
                          isOnline ? 'bg-emerald-500' : 'bg-emerald-500/80'
                        )}
                      />
                      <span>{isOnline ? 'All Systems Online' : 'Voice Ready · Offline'}</span>
                    </span>
                    <ChevronRight
                      className={cn(
                        'h-3 w-3 transition-transform',
                        statusExpanded && 'rotate-90'
                      )}
                    />
                  </button>
                  {ENV.BACKEND_ENABLED && !isOnline && (
                    <button
                      type="button"
                      onClick={() => void retry()}
                      aria-label="Retry backend connection"
                      className="rounded p-0.5 text-muted-foreground hover:bg-accent hover:text-foreground"
                    >
                      <RefreshCw className={cn('h-3 w-3', isChecking && 'animate-spin')} />
                    </button>
                  )}
                </div>

                {statusExpanded && (
                  <div className="space-y-1.5 border-t border-border/60 pt-2 text-[11px]">
                    {serviceStatuses.map((svc) => (
                      <div key={svc.label} className="flex items-center justify-between">
                        <span className="text-muted-foreground">{svc.label}</span>
                        <span className="inline-flex items-center gap-1.5 font-medium">
                          <span
                            className={cn(
                              'h-1.5 w-1.5 rounded-full',
                              svc.ready ? 'bg-emerald-500' : 'bg-amber-500'
                            )}
                          />
                          <span className={svc.ready ? 'text-emerald-500' : 'text-muted-foreground'}>
                            {svc.statusText}
                          </span>
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            <div className="flex items-center justify-between gap-1">
              {!collapsed && (
                <div className="flex min-w-0 items-center gap-2 px-1.5">
                  <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary/15 text-[11px] font-semibold text-primary">
                    {(authUser?.displayName || general.displayName || 'U').slice(0, 1).toUpperCase()}
                  </div>
                  <span className="truncate text-xs font-medium text-foreground">
                    {authUser?.displayName || general.displayName || 'Workspace User'}
                  </span>
                </div>
              )}
              <div className={cn('flex items-center gap-0.5', collapsed && 'w-full justify-center')}>
                <button
                  type="button"
                  onClick={toggleTheme}
                  aria-label="Toggle color theme"
                  title={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
                  className="rounded-xl p-2 text-xs font-medium text-muted-foreground hover:bg-accent hover:text-foreground transition-colors"
                >
                  {isDark ? <Sun className="h-4 w-4 shrink-0" /> : <Moon className="h-4 w-4 shrink-0" />}
                </button>
                {!collapsed && (
                  <button
                    type="button"
                    onClick={handleSignOut}
                    aria-label="Sign out"
                    title="Sign out"
                    className="rounded-xl p-2 text-xs font-medium text-muted-foreground hover:bg-accent hover:text-foreground transition-colors"
                  >
                    <LogOut className="h-4 w-4 shrink-0" />
                  </button>
                )}
              </div>
            </div>
          </div>
        </aside>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 md:hidden">
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-sm"
            onClick={() => setMobileOpen(false)}
            aria-hidden="true"
          />
          <aside className="fixed inset-y-0 left-0 z-10 flex w-72 flex-col border-r border-border bg-card p-4 pt-[max(1rem,env(safe-area-inset-top))] pb-[max(1rem,env(safe-area-inset-bottom))] shadow-2xl">
            <div className="flex items-center justify-between pb-4 border-b border-border">
              <div className="flex items-center gap-2.5">
                <BrandLogo />
                <span className="font-semibold tracking-tight text-sm">{ENV.APP_NAME}</span>
              </div>
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                aria-label="Close navigation menu"
                className="rounded-lg p-1.5 text-muted-foreground hover:bg-accent"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="pt-3 space-y-2">
              <button
                type="button"
                onClick={handleNewConversation}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 px-3 py-2 text-xs font-semibold text-white shadow-sm"
              >
                <MessageSquarePlus className="h-4 w-4" />
                <span>New Chat</span>
              </button>
              <div className="relative">
                <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
                <input
                  type="search"
                  value={chatSearch}
                  onChange={(e) => setChatSearch(e.target.value)}
                  placeholder="Search chats..."
                  aria-label="Search chats"
                  className="h-8 w-full rounded-lg border border-border bg-background/60 pl-8 pr-2.5 text-xs placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-ring"
                />
              </div>
            </div>
            <nav className="flex-1 space-y-1 py-4 overflow-y-auto" aria-label="Mobile Navigation">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.end}
                    onClick={() => setMobileOpen(false)}
                    className={({ isActive }) =>
                      cn(
                        'flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors',
                        isActive
                          ? 'bg-primary/15 text-primary'
                          : 'text-muted-foreground hover:bg-accent hover:text-foreground'
                      )
                    }
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    <span>{item.label}</span>
                  </NavLink>
                );
              })}

              {groupedChats.length > 0 && (
                <div className="pt-3 mt-2 border-t border-border/70 space-y-2.5">
                  {groupedChats.map(([group, items]) => (
                    <div key={group} className="space-y-1">
                      <span className="px-2 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                        {group}
                      </span>
                      {items.slice(0, 6).map((c) => (
                        <button
                          key={c.id}
                          type="button"
                          onClick={() => {
                            setActiveConversationId(c.id);
                            setMobileOpen(false);
                            navigate('/');
                          }}
                          className={cn(
                            'block w-full truncate rounded-lg px-2.5 py-1.5 text-left text-xs transition-colors',
                            activeConversationId === c.id && location.pathname === '/'
                              ? 'bg-accent text-foreground font-medium'
                              : 'text-muted-foreground hover:bg-accent/50 hover:text-foreground'
                          )}
                        >
                          {c.title}
                        </button>
                      ))}
                    </div>
                  ))}
                </div>
              )}
            </nav>
            <div className="mt-auto border-t border-border pt-3 flex items-center justify-between">
              <div className="flex min-w-0 items-center gap-2">
                <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary/15 text-[11px] font-semibold text-primary">
                  {(general.displayName || 'U').slice(0, 1).toUpperCase()}
                </div>
                <span className="truncate text-xs text-muted-foreground">
                  {isOnline ? 'Backend Connected' : general.displayName || 'Local UI Mode'}
                </span>
              </div>
              <button
                type="button"
                onClick={toggleTheme}
                aria-label="Toggle color theme"
                className="rounded-lg p-2 text-muted-foreground hover:bg-accent hover:text-foreground"
              >
                {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex flex-1 flex-col min-w-0">
        {/* Desktop Top Utility Bar */}
        <header className="hidden md:flex h-14 items-center justify-between border-b border-border bg-card/40 px-6 backdrop-blur-md sticky top-0 z-30">
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <span className="font-medium text-foreground">{currentTitle}</span>
          </div>
          <div className="flex items-center gap-2.5">
            <div className="inline-flex items-center gap-2 rounded-full border border-border bg-background/70 px-3 py-1 text-xs">
              <span
                className={cn(
                  'h-2 w-2 rounded-full',
                  isOnline ? 'bg-emerald-500' : 'bg-amber-500'
                )}
              />
              <span className="text-muted-foreground">
                {isOnline
                  ? 'Backend: Online'
                  : ENV.BACKEND_ENABLED
                    ? 'Backend: Offline'
                    : 'Backend: Offline'}
              </span>
            </div>
            <NotificationCenter />
            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Toggle color theme"
              className="rounded-lg border border-border p-1.5 text-muted-foreground hover:bg-accent hover:text-foreground transition-colors"
            >
              {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
          </div>
        </header>

        {/* Mobile Header */}
        <header className="flex md:hidden min-h-14 pt-[env(safe-area-inset-top)] items-center justify-between border-b border-border bg-card/60 px-4 backdrop-blur-md sticky top-0 z-30">
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            aria-label="Open navigation menu"
            className="rounded-lg p-2 -ml-2 text-muted-foreground hover:bg-accent hover:text-foreground"
          >
            <Menu className="h-5 w-5" />
          </button>
          <span className="text-sm font-semibold tracking-tight truncate">{currentTitle}</span>
          <div className="flex items-center gap-1.5 -mr-1">
            <NotificationCenter />
            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Toggle color theme"
              className="rounded-lg p-2 text-muted-foreground hover:bg-accent hover:text-foreground"
            >
              {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
          </div>
        </header>

        <PwaStatusBanner />
        {activeCall && (
          <div className="fixed right-4 top-16 z-50 w-[min(28rem,calc(100vw-2rem))]">
            <IncomingCallBanner
              call={activeCall}
              aiAssistantEnabled={callerRules.aiAssistantEnabled}
              onAnswerManual={answerCallManually}
              onAnswerWithAi={answerCallWithAi}
              onDismissAiPopup={dismissAiPopup}
              onDecline={declineCall}
              onToggleMute={() => setActiveCall({ ...activeCall, isMuted: !activeCall.isMuted })}
              onToggleSpeaker={() =>
                setActiveCall({ ...activeCall, isSpeakerOn: !activeCall.isSpeakerOn })
              }
              onTakeOver={takeOverActiveCall}
              onDisableAi={() => {
                setAiAssistantEnabled(false);
                takeOverActiveCall();
              }}
              onEndCall={endActiveCall}
            />
          </div>
        )}
        <main className="flex-1 min-w-0 overflow-x-hidden pb-[env(safe-area-inset-bottom)]">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
