import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { Bot, ChevronDown, ChevronUp, Shield, Trash2, X } from 'lucide-react';
import { ConfirmDialog } from '../../../components/common/ConfirmDialog';
import { Badge } from '../../../components/ui/Badge';
import { Button } from '../../../components/ui/Button';
import { Select } from '../../../components/ui/FormControls';
import { Switch } from '../../../components/ui/Switch';
import { useBackendHealth } from '../../../hooks/useBackendHealth';
import { QUERY_KEYS } from '../../../services/backend/synchronization';
import { useAppDataStore } from '../../../stores/useAppDataStore';
import { connectorsApi } from '../services/connectorsApi';
import { useConnectorStore } from '../stores/useConnectorStore';
import type {
  ConnectedAccountRecord,
  DeploymentEnvironment,
  HumanPermissionCategory,
} from '../types/connector';
import {
  getUserFriendlyStateLabel,
  HUMAN_PERMISSION_LABELS,
} from '../utils/stateLabels';
import { ConnectionProgressStepper } from './ConnectionProgressStepper';
import { ConnectorLogo } from './ConnectorLogo';
import { DynamicToolSchemaForm } from './DynamicToolSchemaForm';

interface AccountDetailsDrawerProps {
  account: ConnectedAccountRecord | null;
  onClose: () => void;
}

export function AccountDetailsDrawer({ account, onClose }: AccountDetailsDrawerProps) {
  const {
    accounts,
    setDefaultAccount,
    setDefaultProjectAndEnvironment,
    toggleAccountEnabled,
    updateAccountPermissions,
    disconnectAccount,
    revokeAccount,
    removeAccount,
  } = useConnectorStore();
  const queryClient = useQueryClient();
  const { agents, updateAgent } = useAppDataStore();
  const { isOnline } = useBackendHealth();

  const [showDiagnostics, setShowDiagnostics] = useState(false);
  const [showAdvancedTools, setShowAdvancedTools] = useState(false);
  const [showAgentAccess, setShowAgentAccess] = useState(false);
  const [confirmRemove, setConfirmRemove] = useState(false);

  if (!account) return null;

  const badge = getUserFriendlyStateLabel(account.state);
  const siblingAccounts = accounts.filter((a) => a.connectorSlug === account.connectorSlug);

  const togglePerm = (perm: HumanPermissionCategory) => {
    const exists = account.grantedCategories.includes(perm);
    const next = exists
      ? account.grantedCategories.filter((p) => p !== perm)
      : [...account.grantedCategories, perm];
    updateAccountPermissions(account.id, next);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-label={`Manage ${account.accountDisplayName}`}
    >
      <div className="fixed inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} />
      <aside className="relative z-10 flex h-full w-full max-w-lg flex-col border-l border-border bg-card shadow-2xl">
        <div className="flex items-start justify-between gap-4 border-b border-border p-5">
          <div className="flex items-center gap-3 min-w-0">
            <ConnectorLogo slug={account.connectorSlug} name={account.connectorName} />
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-lg font-semibold truncate">{account.accountDisplayName}</h2>
                <Badge variant={badge.variant}>{badge.label}</Badge>
              </div>
              <p className="text-xs text-muted-foreground mt-0.5">{account.connectorName}</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <Switch
              checked={account.enabled}
              onCheckedChange={() => toggleAccountEnabled(account.id)}
              ariaLabel="Enable or pause connector"
            />
            <button
              type="button"
              onClick={onClose}
              aria-label="Close drawer"
              className="rounded-lg p-1.5 text-muted-foreground hover:bg-accent"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-5 text-xs">
          {/* Backend-Driven Connection Progress */}
          {account.state !== 'connected' && (
            <ConnectionProgressStepper
              state={account.state}
              errorMessage={account.lastErrorUserMessage}
              onRetry={
                isOnline
                  ? () => {
                      void connectorsApi.discoverTools(account.id).then(() =>
                        queryClient.invalidateQueries({ queryKey: QUERY_KEYS.connectedAccounts })
                      );
                    }
                  : undefined
              }
              onReauthorize={
                isOnline
                  ? () => {
                      void connectorsApi.reauthorizeAccount(account.id).then(() =>
                        queryClient.invalidateQueries({ queryKey: QUERY_KEYS.connectedAccounts })
                      );
                    }
                  : undefined
              }
            />
          )}

          {/* User-friendly recovery message */}
          {account.lastErrorUserMessage && (
            <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3.5 space-y-2 text-amber-800 dark:text-amber-300">
              <p>{account.lastErrorUserMessage}</p>
              {account.lastErrorTechnical && (
                <div>
                  <button
                    type="button"
                    onClick={() => setShowDiagnostics((v) => !v)}
                    className="inline-flex items-center gap-1 font-medium underline"
                  >
                    {showDiagnostics ? 'Hide technical details' : 'Show technical details'}
                  </button>
                  {showDiagnostics && (
                    <pre className="mt-2 rounded-lg bg-background/80 p-2 font-mono text-[11px] overflow-x-auto">
                      {account.lastErrorTechnical}
                    </pre>
                  )}
                </div>
              )}
            </div>
          )}

          {/* Default account selector if multiple accounts exist */}
          {siblingAccounts.length > 1 && (
            <div className="flex items-center justify-between rounded-xl border border-border p-3.5">
              <div>
                <p className="font-medium text-foreground">Default Account</p>
                <p className="text-muted-foreground">
                  Used automatically when you don&apos;t specify which account to use.
                </p>
              </div>
              {account.isDefault ? (
                <Badge variant="success">Default</Badge>
              ) : (
                <Button size="sm" variant="outline" onClick={() => setDefaultAccount(account.id)}>
                  Make Default
                </Button>
              )}
            </div>
          )}

          {/* Dynamic Project & Environment Selection (Deployment / Cloud / CI/CD) */}
          {(account.supportsProjectSelection || (account.projects && account.projects.length > 0)) && (
            <div className="rounded-xl border border-border p-3.5 space-y-3">
              <div>
                <p className="font-medium text-foreground">Default Project & Environment</p>
                <p className="text-[11px] text-muted-foreground">
                  Production operations always require explicit confirmation and never run from ambiguous defaults.
                </p>
              </div>
              {account.projects && account.projects.length > 0 ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <Select
                    aria-label="Default project"
                    value={account.defaultProjectId ?? ''}
                    onChange={(e) =>
                      setDefaultProjectAndEnvironment(
                        account.id,
                        e.target.value,
                        account.defaultEnvironment ?? 'preview'
                      )
                    }
                  >
                    <option value="">Select project...</option>
                    {account.projects.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name}
                      </option>
                    ))}
                  </Select>
                  <Select
                    aria-label="Default environment"
                    value={account.defaultEnvironment ?? 'preview'}
                    onChange={(e) =>
                      setDefaultProjectAndEnvironment(
                        account.id,
                        account.defaultProjectId ?? '',
                        e.target.value as DeploymentEnvironment
                      )
                    }
                  >
                    <option value="development">Development</option>
                    <option value="testing">Testing</option>
                    <option value="staging">Staging</option>
                    <option value="preview">Preview</option>
                    <option value="production">Production (Approval Required)</option>
                  </Select>
                </div>
              ) : (
                <p className="text-[11px] text-muted-foreground">
                  Projects, teams, and environments are retrieved dynamically after backend authorization.
                </p>
              )}
            </div>
          )}

          {/* Human-readable permissions */}
          <div className="space-y-2">
            <h3 className="text-sm font-semibold flex items-center gap-1.5">
              <Shield className="h-4 w-4 text-primary" />
              Permissions
            </h3>
            <div className="space-y-1.5">
              {(Object.keys(HUMAN_PERMISSION_LABELS) as HumanPermissionCategory[]).map((perm) => {
                const info = HUMAN_PERMISSION_LABELS[perm];
                const checked = account.grantedCategories.includes(perm);
                return (
                  <label
                    key={perm}
                    className="flex items-start justify-between gap-3 rounded-xl border border-border p-2.5 cursor-pointer hover:bg-accent/40"
                  >
                    <div>
                      <span className="font-medium text-foreground block">{info.label}</span>
                      <span className="text-[11px] text-muted-foreground">{info.description}</span>
                    </div>
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => togglePerm(perm)}
                      className="mt-0.5"
                    />
                  </label>
                );
              })}
            </div>
          </div>

          {/* Expandable Advanced / Discovered Actions */}
          <div className="rounded-xl border border-border overflow-hidden">
            <button
              type="button"
              onClick={() => setShowAdvancedTools((v) => !v)}
              className="flex w-full items-center justify-between px-4 py-3 font-medium hover:bg-accent/40"
            >
              <span>
                Available Actions & Technical Details ({account.discoveredTools.length})
              </span>
              {showAdvancedTools ? (
                <ChevronUp className="h-4 w-4" />
              ) : (
                <ChevronDown className="h-4 w-4" />
              )}
            </button>
            {showAdvancedTools && (
              <div className="border-t border-border p-4 space-y-2 bg-muted/20 text-muted-foreground">
                {account.discoveredTools.length === 0 ? (
                  <p>
                    No actions discovered yet. Actions are discovered automatically once your
                    backend verifies the connection.
                  </p>
                ) : (
                  account.discoveredTools.map((t) => (
                    <DynamicToolSchemaForm
                      key={t.internalId}
                      tool={t}
                      accountState={account.state}
                      backendOnline={isOnline}
                    />
                  ))
                )}
              </div>
            )}
          </div>

          {/* Manage Agent Access (Connect Once -> Share Across Authorized Agents) */}
          <div className="rounded-xl border border-border overflow-hidden">
            <button
              type="button"
              onClick={() => setShowAgentAccess((v) => !v)}
              className="flex w-full items-center justify-between px-4 py-3 font-medium hover:bg-accent/40"
            >
              <span className="inline-flex items-center gap-1.5">
                <Bot className="h-4 w-4 text-primary" />
                Manage Agent Access ({agents.length} agents)
              </span>
              {showAgentAccess ? (
                <ChevronUp className="h-4 w-4" />
              ) : (
                <ChevronDown className="h-4 w-4" />
              )}
            </button>
            {showAgentAccess && (
              <div className="border-t border-border p-4 space-y-2 bg-muted/20">
                {agents.length === 0 ? (
                  <p className="text-muted-foreground">
                    No custom agents configured yet. Create agents in Agent Management to assign shared connector tools.
                  </p>
                ) : (
                  agents.map((ag) => {
                    const accountToolIds = account.discoveredTools.map((t) => t.internalId);
                    const hasAccess =
                      accountToolIds.length > 0 &&
                      accountToolIds.some((id) => ag.assignedMcpTools.includes(id));

                    return (
                      <div
                        key={ag.id}
                        className="flex items-center justify-between gap-3 rounded-lg border border-border bg-card p-2.5"
                      >
                        <div className="min-w-0">
                          <p className="font-medium text-foreground truncate">{ag.name}</p>
                          <p className="text-[11px] text-muted-foreground capitalize">
                            {ag.category} agent
                          </p>
                        </div>
                        <Switch
                          checked={hasAccess}
                          disabled={accountToolIds.length === 0}
                          ariaLabel={`Grant ${ag.name} access to ${account.connectorName}`}
                          onCheckedChange={(grant) => {
                            const nextTools = grant
                              ? Array.from(new Set([...ag.assignedMcpTools, ...accountToolIds]))
                              : ag.assignedMcpTools.filter((id) => !accountToolIds.includes(id));
                            updateAgent(ag.id, { assignedMcpTools: nextTools });
                          }}
                        />
                      </div>
                    );
                  })
                )}
              </div>
            )}
          </div>

          {/* Account Lifecycle Actions */}
          <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-border">
            <Button
              size="sm"
              variant="outline"
              onClick={() => disconnectAccount(account.id)}
            >
              Disconnect
            </Button>
            <Button size="sm" variant="outline" onClick={() => revokeAccount(account.id)}>
              Revoke Access
            </Button>
            <Button
              size="sm"
              variant="ghost"
              onClick={() => setConfirmRemove(true)}
              className="ml-auto text-rose-500 hover:text-rose-500"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Remove
            </Button>
          </div>
        </div>
      </aside>

      <ConfirmDialog
        open={confirmRemove}
        onClose={() => setConfirmRemove(false)}
        onConfirm={() => {
          removeAccount(account.id);
          onClose();
        }}
        title="Remove Integration"
        description={`Remove "${account.accountDisplayName}" from your connected applications?`}
        confirmLabel="Remove"
      />
    </div>
  );
}
