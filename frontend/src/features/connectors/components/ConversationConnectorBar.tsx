import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronDown, ExternalLink, Plug, Plus, Search } from 'lucide-react';
import { Badge } from '../../../components/ui/Badge';
import { Input } from '../../../components/ui/FormControls';
import { Switch } from '../../../components/ui/Switch';
import { resolveModelToolCompatibility } from '../../../services/mcp/connectionManager';
import { useAssistantStore } from '../../../stores/useAssistantStore';
import { useDynamicModels } from '../../chat/hooks/useDynamicModels';
import { useConnectorStore } from '../stores/useConnectorStore';
import type { ConnectorCatalogueItem } from '../types/connector';
import { getUserFriendlyStateLabel } from '../utils/stateLabels';
import { ConnectAppDialog } from './ConnectAppDialog';
import { ConnectorLogo } from './ConnectorLogo';

interface ConversationConnectorBarProps {
  placement?: 'top' | 'bottom';
}

export function ConversationConnectorBar({ placement = 'bottom' }: ConversationConnectorBarProps) {
  const { accounts, catalogue, toggleConversationAccess } = useConnectorStore();
  const selectedModel = useAssistantStore((s) => s.selectedModel);
  const { models, isLive: modelsLive } = useDynamicModels();
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [connectTarget, setConnectTarget] = useState<ConnectorCatalogueItem | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) return;
    const handleOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [open]);

  const activeCount = accounts.filter((a) => a.enabled && a.conversationEnabled).length;
  const activeToolsCount = accounts
    .filter((a) => a.enabled && a.conversationEnabled)
    .reduce((sum, a) => sum + a.discoveredTools.length, 0);
  const compatibility = modelsLive
    ? resolveModelToolCompatibility(selectedModel, models, activeToolsCount)
    : null;

  const q = search.trim().toLowerCase();
  const filteredCatalogue = catalogue.filter(
    (c) =>
      !c.isCustomTemplate &&
      (!q || c.name.toLowerCase().includes(q) || c.description.toLowerCase().includes(q))
  );

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="inline-flex h-8 shrink-0 items-center gap-1 rounded-lg border border-border px-2 sm:px-3 text-xs font-medium whitespace-nowrap hover:bg-accent transition-colors"
      >
        <Plug className="h-3.5 w-3.5 text-primary shrink-0" />
        <span>
          <span className="hidden sm:inline">Apps </span>({activeCount})
        </span>
        <ChevronDown className="h-3 w-3 text-muted-foreground shrink-0" />
      </button>

      {open && (
        <div
          className={`absolute left-0 z-40 w-80 max-w-[calc(100vw-2rem)] rounded-2xl border border-border bg-card p-3 shadow-2xl space-y-3 ${placement === 'top' ? 'bottom-10' : 'top-10'
            }`}
        >
          <div className="relative">
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search apps to use or connect..."
              className="h-8 pl-8 text-xs"
            />
          </div>

          {compatibility && !compatibility.toolCallingSupported && compatibility.reason && (
            <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 p-2 text-[11px] text-amber-700 dark:text-amber-300">
              {compatibility.reason}
            </div>
          )}

          {accounts.length > 0 && (
            <div className="space-y-1.5">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                Your Accounts
              </span>
              <div className="max-h-36 overflow-y-auto space-y-1">
                {accounts.map((acc) => {
                  const badge = getUserFriendlyStateLabel(acc.state);
                  return (
                    <div
                      key={acc.id}
                      className="flex items-center justify-between gap-2 rounded-lg border border-border px-2.5 py-1.5 text-xs"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <ConnectorLogo
                          slug={acc.connectorSlug}
                          name={acc.connectorName}
                          className="h-6 w-6 rounded-md"
                        />
                        <div className="min-w-0">
                          <p className="font-medium truncate">{acc.accountDisplayName}</p>
                          <div className="flex items-center gap-1.5 mt-0.5">
                            <Badge variant={badge.variant} className="text-[10px]">
                              {badge.label}
                            </Badge>
                            {acc.discoveredTools.length > 0 && (
                              <span className="text-[10px] text-muted-foreground">
                                {acc.discoveredTools.length} tools
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                      <Switch
                        checked={acc.conversationEnabled}
                        onCheckedChange={() => toggleConversationAccess(acc.id)}
                        ariaLabel={`Use ${acc.accountDisplayName} in this conversation`}
                      />
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          <div className="space-y-1.5">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
              Connect an App
            </span>
            <div className="max-h-40 overflow-y-auto space-y-1">
              {filteredCatalogue.slice(0, 8).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setConnectTarget(item);
                    setOpen(false);
                  }}
                  className="flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-xs hover:bg-accent text-left"
                >
                  <span className="flex items-center gap-2 font-medium truncate">
                    <ConnectorLogo
                      slug={item.slug}
                      name={item.name}
                      className="h-5 w-5 rounded-md"
                    />
                    <span className="truncate">{item.name}</span>
                  </span>
                  <span className="inline-flex items-center gap-1 text-[11px] text-primary shrink-0">
                    <Plus className="h-3 w-3" />
                    Connect
                  </span>
                </button>
              ))}
            </div>
          </div>
          <div className="flex items-center justify-between border-t border-border pt-2.5 text-[11px]">
            <Link
              to="/connectors"
              onClick={() => setOpen(false)}
              className="inline-flex items-center gap-1 text-muted-foreground hover:text-foreground"
            >
              <span>Manage Connectors</span>
              <ExternalLink className="h-3 w-3" />
            </Link>
            <Link
              to="/connectors"
              onClick={() => setOpen(false)}
              className="inline-flex items-center gap-1 font-medium text-primary hover:underline"
            >
              <Plus className="h-3 w-3" />
              <span>Add Connector</span>
            </Link>
          </div>
        </div>
      )}

      <ConnectAppDialog item={connectTarget} onClose={() => setConnectTarget(null)} />
    </div>
  );
}
