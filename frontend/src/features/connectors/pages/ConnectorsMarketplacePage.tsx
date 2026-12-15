import { useMemo, useState } from 'react';
import {
  Activity,
  Compass,
  HelpCircle,
  Plug,
  Plus,
  Search,
  Terminal,
} from 'lucide-react';
import { BackendNotice } from '../../../components/common/BackendNotice';
import { EmptyState } from '../../../components/common/EmptyState';
import { Badge } from '../../../components/ui/Badge';
import { Button } from '../../../components/ui/Button';
import { Input } from '../../../components/ui/FormControls';
import { AccountDetailsDrawer } from '../components/AccountDetailsDrawer';
import { ConnectAppDialog } from '../components/ConnectAppDialog';
import { ConnectorLogo } from '../components/ConnectorLogo';
import { CustomMcpDialog } from '../components/CustomMcpDialog';
import { DeveloperSettingsDrawer } from '../components/DeveloperSettingsDrawer';
import { useConnectedAccounts } from '../../../hooks/useConnectedAccounts';
import { useConnectors } from '../../../hooks/useConnectors';
import { useConnectorStore } from '../stores/useConnectorStore';
import type {
  ConnectedAccountRecord,
  ConnectorCatalogueItem,
  ConnectorCategory,
} from '../types/connector';
import { getUserFriendlyStateLabel } from '../utils/stateLabels';

const ADAPTER_BADGE_LABELS: Record<string, string> = {
  native_mcp: 'MCP',
  composio: 'Managed',
  zapier: 'Zapier',
  backend_local: 'Local',
  custom_api: 'API',
};

type MarketplaceTab = 'discover' | 'connected' | 'activity';

export function ConnectorsMarketplacePage() {
  const { activities, clearActivities } = useConnectorStore();
  const { catalogue, isLive: isLiveCatalogue } = useConnectors();
  const { accounts } = useConnectedAccounts();

  const [activeTab, setActiveTab] = useState<MarketplaceTab>('discover');
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState<'All' | ConnectorCategory>('All');
  const [showHelp, setShowHelp] = useState(false);

  const [connectTarget, setConnectTarget] = useState<ConnectorCatalogueItem | null>(null);
  const [customMcpOpen, setCustomMcpOpen] = useState(false);
  const [devSettingsOpen, setDevSettingsOpen] = useState(false);
  const [manageAccountId, setManageAccountId] = useState<string | null>(null);

  const dynamicCategories = useMemo(
    () => ['All', ...Array.from(new Set(catalogue.map((c) => c.category)))] as ('All' | ConnectorCategory)[],
    [catalogue]
  );

  const managedAccount: ConnectedAccountRecord | null =
    accounts.find((a) => a.id === manageAccountId) ?? null;

  const filteredCatalogue = useMemo(() => {
    const q = search.trim().toLowerCase();
    return catalogue.filter((item) => {
      if (category !== 'All' && item.category !== category) return false;
      if (!q) return true;
      return (
        item.name.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q)
      );
    });
  }, [catalogue, category, search]);

  const filteredActivities = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return activities;
    return activities.filter(
      (a) =>
        a.applicationName.toLowerCase().includes(q) ||
        a.actionDescription.toLowerCase().includes(q) ||
        a.resultSummary.toLowerCase().includes(q)
    );
  }, [activities, search]);

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 lg:px-8 space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Connectors</h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            Connect your everyday apps so the assistant can read context and act with your approval.
          </p>
        </div>
        <div className="flex items-center gap-1.5 sm:gap-2 w-full sm:w-auto">
          <Button
            variant="ghost"
            size="sm"
            className="px-2.5 sm:px-3 shrink-0"
            onClick={() => setShowHelp((v) => !v)}
            aria-expanded={showHelp}
            aria-label="How it works"
            title="How it works"
          >
            <HelpCircle className="h-4 w-4" />
            <span className="hidden sm:inline">How it works</span>
          </Button>
          <Button
            variant="outline"
            size="sm"
            className="px-2.5 sm:px-3 shrink-0"
            onClick={() => setDevSettingsOpen(true)}
            aria-label="Developer Settings"
            title="Developer Settings"
          >
            <Terminal className="h-4 w-4" />
            <span className="hidden sm:inline">Developer Settings</span>
          </Button>
          <Button
            size="sm"
            className="ml-auto sm:ml-0 shrink-0"
            onClick={() => setCustomMcpOpen(true)}
          >
            <Plus className="h-4 w-4" />
            <span className="sm:hidden">Add Custom</span>
            <span className="hidden sm:inline">Add Custom Connector</span>
          </Button>
        </div>
      </div>

      {isLiveCatalogue && (
        <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-2.5 text-xs text-emerald-700 dark:text-emerald-300">
          Live backend catalogue synchronized automatically.
        </div>
      )}

      {showHelp && (
        <div className="rounded-2xl border border-border bg-muted/40 p-4 text-xs text-muted-foreground space-y-1.5">
          <p className="font-medium text-foreground">Simple 3-Step Connection</p>
          <p>
            1. Pick an app below and click <strong>Connect</strong>. 2. Choose what the assistant
            is allowed to do and sign in securely with your provider. 3. Return right back to your
            voice or text conversation.
          </p>
        </div>
      )}

      <BackendNotice message="Apps shown below are ready for integration. Actual sign-in, token storage, and live actions run securely on your backend once connected." />

      {/* 3 Primary Segmented Tabs */}
      <div className="grid grid-cols-3 gap-2 rounded-2xl border border-border bg-card/40 p-1.5">
        <button
          type="button"
          onClick={() => setActiveTab('discover')}
          className={`inline-flex items-center justify-center gap-2 rounded-xl px-3 py-2 text-xs sm:text-sm font-medium transition-all ${
            activeTab === 'discover'
              ? 'bg-gradient-to-r from-indigo-500/20 to-violet-500/15 text-foreground border border-primary/40 shadow-[0_0_18px_-6px_rgba(99,102,241,0.55)]'
              : 'text-muted-foreground hover:bg-accent/60 hover:text-foreground border border-transparent'
          }`}
        >
          <Compass className="h-4 w-4 text-primary" />
          Discover
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('connected')}
          className={`inline-flex items-center justify-center gap-2 rounded-xl px-3 py-2 text-xs sm:text-sm font-medium transition-all ${
            activeTab === 'connected'
              ? 'bg-gradient-to-r from-indigo-500/20 to-violet-500/15 text-foreground border border-primary/40 shadow-[0_0_18px_-6px_rgba(99,102,241,0.55)]'
              : 'text-muted-foreground hover:bg-accent/60 hover:text-foreground border border-transparent'
          }`}
        >
          <Plug className="h-4 w-4" />
          Connected ({accounts.length})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('activity')}
          className={`inline-flex items-center justify-center gap-2 rounded-xl px-3 py-2 text-xs sm:text-sm font-medium transition-all ${
            activeTab === 'activity'
              ? 'bg-gradient-to-r from-indigo-500/20 to-violet-500/15 text-foreground border border-primary/40 shadow-[0_0_18px_-6px_rgba(99,102,241,0.55)]'
              : 'text-muted-foreground hover:bg-accent/60 hover:text-foreground border border-transparent'
          }`}
        >
          <Activity className="h-4 w-4" />
          Activity ({activities.length})
        </button>
      </div>

      {/* Search Bar & Dynamic Category Pills */}
      <div className="space-y-3">
        <div className="relative w-full">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={
              activeTab === 'activity'
                ? 'Search activity...'
                : 'Search connectors (e.g., Gmail, GitHub, Drive, MCP)...'
            }
            aria-label="Search applications"
            className="h-10 pl-10 rounded-xl bg-card/50"
          />
        </div>

        {activeTab === 'discover' && (
          <div className="flex items-center gap-2 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {dynamicCategories.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                className={`rounded-full border px-3.5 py-1 text-xs font-medium whitespace-nowrap transition-all ${
                  category === cat
                    ? 'border-primary/60 bg-primary/20 text-foreground shadow-sm'
                    : 'border-border bg-card/50 text-muted-foreground hover:bg-accent hover:text-foreground'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Tab 1: Discover */}
      {activeTab === 'discover' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3.5">
          {filteredCatalogue.map((item) => {
            const existingAccount = accounts.find((a) => a.connectorSlug === item.slug);
            const stateBadge = existingAccount
              ? getUserFriendlyStateLabel(existingAccount.state)
              : {
                  label: ADAPTER_BADGE_LABELS[item.providerAdapter] ?? 'MCP',
                  variant: 'outline' as const,
                };

            return (
              <div
                key={item.id}
                className="rounded-2xl border border-border bg-card/70 backdrop-blur-sm p-4 flex flex-col justify-between gap-3.5 hover:border-primary/40 transition-all"
              >
                <div className="space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <ConnectorLogo slug={item.slug} name={item.name} className="h-9 w-9" />
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <h2 className="text-sm font-semibold truncate">{item.name}</h2>
                          <Badge variant={stateBadge.variant} className="text-[10px] px-1.5 py-0">
                            {stateBadge.label}
                          </Badge>
                        </div>
                      </div>
                    </div>
                  </div>
                  <p className="text-xs text-muted-foreground leading-relaxed line-clamp-2">
                    {item.description}
                  </p>
                </div>

                <div>
                  {item.isCustomTemplate ? (
                    <Button
                      size="sm"
                      variant="secondary"
                      className="w-full rounded-xl"
                      onClick={() => setCustomMcpOpen(true)}
                    >
                      Configure
                    </Button>
                  ) : existingAccount ? (
                    <Button
                      size="sm"
                      variant="outline"
                      className="w-full rounded-xl"
                      onClick={() => setManageAccountId(existingAccount.id)}
                    >
                      Manage
                    </Button>
                  ) : (
                    <Button
                      size="sm"
                      variant="secondary"
                      className="w-full rounded-xl hover:bg-primary hover:text-primary-foreground"
                      onClick={() => setConnectTarget(item)}
                    >
                      Connect
                    </Button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Tab 2: Connected */}
      {activeTab === 'connected' && (
        <div className="space-y-4">
          {accounts.length === 0 ? (
            <EmptyState
              icon={Plug}
              title="No connected applications yet"
              description="Browse the Discover tab to connect an app with one click, or add a custom MCP server."
              action={
                <Button onClick={() => setActiveTab('discover')}>
                  <Compass className="h-4 w-4" />
                  Browse Applications
                </Button>
              }
            />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {accounts.map((acc) => {
                const badge = getUserFriendlyStateLabel(acc.state);
                return (
                  <div
                    key={acc.id}
                    className="rounded-2xl border border-border bg-card/60 p-5 flex items-center justify-between gap-4"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <ConnectorLogo slug={acc.connectorSlug} name={acc.connectorName} />
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <h2 className="text-sm font-semibold truncate">
                            {acc.accountDisplayName}
                          </h2>
                          {acc.isDefault && <Badge variant="secondary">Default</Badge>}
                        </div>
                        <div className="flex items-center gap-2 mt-1">
                          <Badge variant={badge.variant}>{badge.label}</Badge>
                          <span className="text-[11px] text-muted-foreground">
                            {acc.grantedCategories.length} permissions
                          </span>
                        </div>
                      </div>
                    </div>

                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => setManageAccountId(acc.id)}
                    >
                      Manage
                    </Button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Tab 3: Activity */}
      {activeTab === 'activity' && (
        <div className="space-y-4">
          {activities.length > 0 && (
            <div className="flex justify-end">
              <Button variant="outline" size="sm" onClick={clearActivities}>
                Clear Activity
              </Button>
            </div>
          )}

          {filteredActivities.length === 0 ? (
            <EmptyState
              icon={Activity}
              title="No connector activity yet"
              description="When you connect an app or the assistant uses a connected tool, a plain-English summary will appear here."
            />
          ) : (
            <div className="space-y-2">
              {filteredActivities.map((entry) => (
                <div
                  key={entry.id}
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 rounded-2xl border border-border bg-card/60 px-4 py-3 text-xs"
                >
                  <div className="space-y-0.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold">{entry.applicationName}</span>
                      {entry.accountDisplayName && (
                        <span className="text-muted-foreground">
                          ({entry.accountDisplayName})
                        </span>
                      )}
                      <Badge
                        variant={
                          entry.status === 'success'
                            ? 'success'
                            : entry.status === 'failed' || entry.status === 'denied'
                            ? 'destructive'
                            : 'outline'
                        }
                      >
                        {entry.status.replace('_', ' ')}
                      </Badge>
                    </div>
                    <p className="text-foreground/90">{entry.actionDescription}</p>
                    <p className="text-muted-foreground">{entry.resultSummary}</p>
                  </div>
                  <span className="font-mono text-[11px] text-muted-foreground shrink-0">
                    {new Date(entry.timestamp).toLocaleString()}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      <ConnectAppDialog
        item={connectTarget}
        onClose={() => setConnectTarget(null)}
        onConnectedOrQueued={() => setActiveTab('connected')}
      />

      <CustomMcpDialog open={customMcpOpen} onClose={() => setCustomMcpOpen(false)} />

      <DeveloperSettingsDrawer
        open={devSettingsOpen}
        onClose={() => setDevSettingsOpen(false)}
      />

      <AccountDetailsDrawer
        account={managedAccount}
        onClose={() => setManageAccountId(null)}
      />
    </div>
  );
}
