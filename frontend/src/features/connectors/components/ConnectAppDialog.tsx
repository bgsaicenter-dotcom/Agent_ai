import { useState } from 'react';
import { CheckCircle2, Info, ShieldCheck } from 'lucide-react';
import { Badge } from '../../../components/ui/Badge';
import { Button } from '../../../components/ui/Button';
import { Dialog } from '../../../components/ui/Dialog';
import { Input } from '../../../components/ui/FormControls';
import { ENV } from '../../../utils/env';
import { useConnectorStore } from '../stores/useConnectorStore';
import type { ConnectorCatalogueItem, HumanPermissionCategory } from '../types/connector';
import { HUMAN_PERMISSION_LABELS } from '../utils/stateLabels';
import { ConnectorLogo } from './ConnectorLogo';

interface ConnectAppDialogProps {
  item: ConnectorCatalogueItem | null;
  onClose: () => void;
  onConnectedOrQueued?: () => void;
}

export function ConnectAppDialog({
  item,
  onClose,
  onConnectedOrQueued,
}: ConnectAppDialogProps) {
  const { accounts, initiateStandardConnection } = useConnectorStore();

  const [accountType, setAccountType] = useState<'personal' | 'work'>('personal');
  const [accountLabel, setAccountLabel] = useState('');
  const [selectedPerms, setSelectedPerms] = useState<HumanPermissionCategory[]>(() =>
    item
      ? item.supportedPermissions.filter((p) => p === 'read_info' || p === 'search_info')
      : ['read_info']
  );

  if (!item) return null;

  const existingAccounts = accounts.filter((a) => a.connectorSlug === item.slug);

  const togglePerm = (perm: HumanPermissionCategory) => {
    setSelectedPerms((prev) =>
      prev.includes(perm) ? prev.filter((p) => p !== perm) : [...prev, perm]
    );
  };

  const handleConnect = () => {
    initiateStandardConnection(item, selectedPerms, accountLabel, accountType);
    onConnectedOrQueued?.();
    onClose();
  };

  return (
    <Dialog
      open={Boolean(item)}
      onClose={onClose}
      title={`Connect ${item.name}`}
      description={item.description}
      maxWidthClass="max-w-md"
    >
      <div className="space-y-4 text-xs">
        <div className="flex items-center gap-3 rounded-xl border border-border bg-muted/30 p-3">
          <ConnectorLogo slug={item.slug} name={item.name} />
          <div className="min-w-0">
            <p className="font-semibold text-sm text-foreground">{item.name}</p>
            <p className="text-[11px] text-muted-foreground">{item.category}</p>
          </div>
        </div>
        {item.availability === 'admin_setup_required' && (
          <div className="flex items-start gap-2.5 rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-amber-700 dark:text-amber-300">
            <Info className="h-4 w-4 shrink-0 mt-0.5" />
            <span>
              This integration requires administrator setup on your backend before it can be used.
              You do not need developer credentials as an end user.
            </span>
          </div>
        )}

        {existingAccounts.length > 0 && (
          <div className="rounded-xl border border-border bg-muted/40 p-3 space-y-1.5">
            <p className="font-medium text-foreground">Existing Account Found</p>
            {existingAccounts.map((acc) => (
              <div key={acc.id} className="flex items-center justify-between">
                <span>{acc.accountDisplayName}</span>
                <Badge variant="outline">{acc.state.replace(/_/g, ' ')}</Badge>
              </div>
            ))}
            <p className="text-[11px] text-muted-foreground">
              You can reuse your existing account in the Connected tab or add another account below.
            </p>
          </div>
        )}

        {item.supportsMultipleAccounts && (
          <div className="space-y-2">
            <span className="font-medium block">Account Type</span>
            <div className="grid grid-cols-2 gap-2">
              {(['personal', 'work'] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setAccountType(t)}
                  className={`rounded-xl border py-2 px-3 font-medium capitalize transition-colors ${
                    accountType === t
                      ? 'border-primary bg-primary/10 text-primary'
                      : 'border-border hover:bg-accent/40'
                  }`}
                >
                  {t} Account
                </button>
              ))}
            </div>
            <Input
              value={accountLabel}
              onChange={(e) => setAccountLabel(e.target.value)}
              placeholder={`Optional label (e.g., ${item.name} ${accountType === 'work' ? 'Work' : 'Personal'})`}
              aria-label="Account display label"
            />
          </div>
        )}

        <div className="space-y-2">
          <div className="flex items-center gap-1.5 font-medium">
            <ShieldCheck className="h-4 w-4 text-primary" />
            <span>What the assistant can do</span>
          </div>
          <div className="space-y-1.5">
            {item.supportedPermissions.map((perm) => {
              const info = HUMAN_PERMISSION_LABELS[perm];
              const checked = selectedPerms.includes(perm);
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

        {!ENV.BACKEND_ENABLED && (
          <p className="rounded-xl bg-muted/60 px-3 py-2 text-[11px] text-muted-foreground">
            Backend is currently offline. Saving will record your preference as{' '}
            <strong>Backend Offline</strong> until your server is connected.
          </p>
        )}

        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button type="button" onClick={handleConnect} disabled={selectedPerms.length === 0}>
            <CheckCircle2 className="h-4 w-4" />
            {ENV.BACKEND_ENABLED ? 'Continue to Authorize' : 'Save & Queue Connection'}
          </Button>
        </div>
      </div>
    </Dialog>
  );
}
