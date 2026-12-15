import { useEffect, useState } from 'react';
import {
  Bell,
  Clock,
  Info,
  PhoneIncoming,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import { Badge } from '../../../components/ui/Badge';
import { Button } from '../../../components/ui/Button';
import { Input, Select } from '../../../components/ui/FormControls';
import { Switch } from '../../../components/ui/Switch';
import { useBackendHealth } from '../../../hooks/useBackendHealth';
import { callerApi } from '../services/callerApi';
import { loadMergedCallDataset } from '../services/callPipelineService';
import { useCallerStore } from '../stores/useCallerStore';
import type { AnsweringMode, CallPermissionKey } from '../types/caller';

export function CallAssistantSettingsSection() {
  const { isOnline } = useBackendHealth();
  const [excludedInput, setExcludedInput] = useState('');
  const [selectedInput, setSelectedInput] = useState('');

  const {
    rules,
    permissions,
    callHistory,
    callbacks,
    updateRules,
    setAiAssistantEnabled,
    deleteCallRecord,
    toggleCallbackStatus,
    refreshBrowserPermissions,
    requestBrowserPermission,
  } = useCallerStore();

  useEffect(() => {
    void refreshBrowserPermissions();
    void loadMergedCallDataset();
  }, [refreshBrowserPermissions]);

  const syncRules = (patch: Partial<typeof rules>) => {
    updateRules(patch);
    if (isOnline) {
      void callerApi.updateRules(patch).catch(() => undefined);
    }
  };

  const permissionList = Object.values(permissions);

  return (
    <div className="space-y-6">
      {/* Primary AI Call Assistant ON/OFF & Telephony Status */}
      <div className="rounded-xl border border-border bg-card p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h3 className="text-sm font-semibold">AI Call Assistant</h3>
            <p className="text-xs text-muted-foreground">
              Enable permission-based AI call screening, caller identification from contacts, and
              automatic answering for eligible unanswered calls.
            </p>
          </div>
          <Switch
            checked={rules.aiAssistantEnabled}
            onCheckedChange={(enabled) => {
              setAiAssistantEnabled(enabled);
              if (isOnline) {
                void callerApi.updateRules({ aiAssistantEnabled: enabled }).catch(() => undefined);
              }
            }}
            ariaLabel="Toggle AI Call Assistant"
          />
        </div>

        <div className="grid gap-3 sm:grid-cols-2 border-t border-border pt-4">
          <div className="space-y-1.5">
            <label className="text-xs font-medium" htmlFor="settings-telephony-provider">
              Telephony / Automation Connection
            </label>
            <Select
              id="settings-telephony-provider"
              value={rules.telephonyProvider}
              onChange={(e) =>
                syncRules({
                  telephonyProvider: e.target.value as typeof rules.telephonyProvider,
                })
              }
            >
              <option value="none_configured">None configured</option>
              <option value="native_android_bridge">Native Android (Telecom / InCallService)</option>
              <option value="sip_voip">SIP / VoIP Gateway</option>
              <option value="cloud_telephony">Cloud Telephony (Twilio / Vonage)</option>
              <option value="n8n_webhook">n8n Telephony Automation Webhook</option>
            </Select>
          </div>

          <div className="space-y-1.5">
            <p className="text-xs font-medium">Connection Status</p>
            <div className="flex items-center gap-2 h-9">
              <Badge variant={isOnline ? 'secondary' : 'outline'}>
                {isOnline ? 'Backend Synced' : 'Backend Offline'}
              </Badge>
              <Badge variant="outline">Emergency Calls Never Intercepted</Badge>
            </div>
          </div>
        </div>

        <div className="rounded-lg border border-border/70 bg-muted/30 p-3 flex items-start gap-2 text-xs text-muted-foreground">
          <Info className="h-4 w-4 text-primary shrink-0 mt-0.5" />
          <span>
            Native cellular call screening and contact identification require the Kotlin Android
            companion (<code>TelecomManager</code>, <code>InCallService</code>,{' '}
            <code>CallScreeningService</code>) or iOS CallKit + SIP/cloud telephony. Browser
            sessions sync preferences and display live status without simulating cellular calls.
          </span>
        </div>
      </div>

      {/* Automatic Answering & Contact Rules */}
      <div className="rounded-xl border border-border bg-card p-5 space-y-4">
        <h3 className="text-sm font-semibold">Automatic Answering &amp; Contact Rules</h3>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <label className="text-xs font-medium" htmlFor="settings-answering-mode">
              Answering Mode
            </label>
            <Select
              id="settings-answering-mode"
              value={rules.answeringMode}
              onChange={(e) => syncRules({ answeringMode: e.target.value as AnsweringMode })}
            >
              <option value="manual_only">Manual Answering Only</option>
              <option value="all_eligible">All Eligible Incoming Calls</option>
              <option value="unknown_only">Unknown Callers Only</option>
              <option value="selected_contacts">Selected Contacts Only</option>
              <option value="unanswered_only">Unanswered Calls Only</option>
            </Select>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-medium" htmlFor="settings-answer-delay">
              Waiting Period Before Auto-Answer ({rules.answerDelaySeconds}s)
            </label>
            <Input
              id="settings-answer-delay"
              type="number"
              min={0}
              max={30}
              value={rules.answerDelaySeconds}
              onChange={(e) =>
                syncRules({ answerDelaySeconds: Math.max(0, Number(e.target.value) || 0) })
              }
            />
          </div>
        </div>

        <div className="flex items-center justify-between border-t border-border pt-3">
          <div>
            <p className="text-xs font-medium">Do Not Disturb</p>
            <p className="text-[11px] text-muted-foreground">
              Suppress automatic AI answering while DND is enabled.
            </p>
          </div>
          <Switch
            checked={rules.dndEnabled}
            onCheckedChange={(dndEnabled) => syncRules({ dndEnabled })}
            ariaLabel="Toggle Do Not Disturb"
          />
        </div>

        <div className="space-y-2 border-t border-border pt-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Clock className="h-4 w-4 text-muted-foreground" />
              <span className="text-xs font-medium">Working Hours Window</span>
            </div>
            <Switch
              checked={rules.workingHoursEnabled}
              onCheckedChange={(workingHoursEnabled) => syncRules({ workingHoursEnabled })}
              ariaLabel="Toggle Working Hours"
            />
          </div>
          {rules.workingHoursEnabled && (
            <div className="grid grid-cols-2 gap-3 max-w-xs">
              <Input
                type="time"
                value={rules.workingHoursStart}
                onChange={(e) => syncRules({ workingHoursStart: e.target.value })}
                aria-label="Working hours start"
              />
              <Input
                type="time"
                value={rules.workingHoursEnd}
                onChange={(e) => syncRules({ workingHoursEnd: e.target.value })}
                aria-label="Working hours end"
              />
            </div>
          )}
        </div>

        <div className="grid gap-4 sm:grid-cols-2 border-t border-border pt-3">
          <div className="space-y-2">
            <p className="text-xs font-medium">Excluded Contacts (Never AI-Answered)</p>
            <div className="flex gap-2">
              <Input
                placeholder="+1 555 0100"
                value={excludedInput}
                onChange={(e) => setExcludedInput(e.target.value)}
              />
              <Button
                size="sm"
                variant="outline"
                onClick={() => {
                  const v = excludedInput.trim();
                  if (!v) return;
                  syncRules({
                    excludedContacts: Array.from(new Set([...rules.excludedContacts, v])),
                  });
                  setExcludedInput('');
                }}
              >
                Add
              </Button>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {rules.excludedContacts.map((num) => (
                <Badge key={num} variant="outline" className="gap-1">
                  {num}
                  <button
                    type="button"
                    onClick={() =>
                      syncRules({
                        excludedContacts: rules.excludedContacts.filter((c) => c !== num),
                      })
                    }
                    aria-label={`Remove ${num}`}
                    className="ml-1 hover:text-destructive"
                  >
                    ×
                  </button>
                </Badge>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <p className="text-xs font-medium">Selected Contacts</p>
            <div className="flex gap-2">
              <Input
                placeholder="+1 555 0200"
                value={selectedInput}
                onChange={(e) => setSelectedInput(e.target.value)}
              />
              <Button
                size="sm"
                variant="outline"
                onClick={() => {
                  const v = selectedInput.trim();
                  if (!v) return;
                  syncRules({
                    selectedContacts: Array.from(new Set([...rules.selectedContacts, v])),
                  });
                  setSelectedInput('');
                }}
              >
                Add
              </Button>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {rules.selectedContacts.map((num) => (
                <Badge key={num} variant="secondary" className="gap-1">
                  {num}
                  <button
                    type="button"
                    onClick={() =>
                      syncRules({
                        selectedContacts: rules.selectedContacts.filter((c) => c !== num),
                      })
                    }
                    aria-label={`Remove ${num}`}
                    className="ml-1 hover:text-destructive"
                  >
                    ×
                  </button>
                </Badge>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Native Phone & Contact Permissions */}
      <div className="rounded-xl border border-border bg-card p-5 space-y-3">
        <h3 className="text-sm font-semibold">Contacts &amp; Phone Permissions</h3>
        {permissionList.map((perm) => (
          <div
            key={perm.key}
            className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-t border-border/60 pt-3"
          >
            <div className="space-y-0.5">
              <div className="flex items-center gap-2">
                <ShieldCheck className="h-3.5 w-3.5 text-primary" />
                <span className="text-xs font-medium">{perm.label}</span>
                <Badge
                  variant={
                    perm.status === 'granted'
                      ? 'secondary'
                      : perm.status === 'denied'
                      ? 'destructive'
                      : 'outline'
                  }
                >
                  {perm.status.replace(/_/g, ' ')}
                </Badge>
              </div>
              <p className="text-[11px] text-muted-foreground">{perm.reason}</p>
              <p className="text-[11px] text-muted-foreground/80">{perm.platformNote}</p>
            </div>
            {perm.requestableInBrowser && (
              <Button
                size="sm"
                variant={perm.status === 'granted' ? 'outline' : 'default'}
                onClick={() =>
                  void requestBrowserPermission(
                    perm.key as Extract<CallPermissionKey, 'microphone' | 'notifications'>
                  )
                }
              >
                {perm.key === 'notifications' && <Bell className="h-3.5 w-3.5" />}
                {perm.status === 'granted' ? 'Re-verify' : 'Request'}
              </Button>
            )}
          </div>
        ))}
      </div>

      {/* Call History, Callbacks & Retention */}
      <div className="rounded-xl border border-border bg-card p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-semibold">Call History, Summaries &amp; Retention</h3>
          <div className="flex items-center gap-2 text-xs">
            <span className="text-muted-foreground">Retention (days):</span>
            <Input
              type="number"
              min={1}
              max={365}
              className="w-20 h-8"
              value={rules.retentionDays}
              onChange={(e) =>
                syncRules({ retentionDays: Math.max(1, Number(e.target.value) || 30) })
              }
            />
          </div>
        </div>

        {callbacks.map((cb) => (
          <div
            key={cb.id}
            className="flex items-center justify-between gap-2 border-t border-border/60 pt-2 text-xs"
          >
            <div>
              <p className="font-medium">
                Callback: {cb.callerName} ({cb.phoneNumber})
              </p>
              <p className="text-muted-foreground">{cb.purpose}</p>
            </div>
            <Button size="sm" variant="outline" onClick={() => toggleCallbackStatus(cb.id)}>
              {cb.status === 'pending' ? 'Mark Done' : 'Completed'}
            </Button>
          </div>
        ))}

        {callHistory.length === 0 ? (
          <div className="rounded-lg border border-dashed border-border p-5 text-center text-xs text-muted-foreground">
            <PhoneIncoming className="h-5 w-5 mx-auto mb-1.5 opacity-70" />
            No call records persisted yet. Real call summaries appear here once a supported native
            or cloud telephony call completes.
          </div>
        ) : (
          callHistory.map((rec) => (
            <div
              key={rec.id}
              className="flex items-center justify-between gap-2 border-t border-border/60 pt-2 text-xs"
            >
              <div>
                <p className="font-medium">
                  {rec.callerName} ({rec.phoneNumber})
                </p>
                {rec.summary.purpose && (
                  <p className="text-muted-foreground">{rec.summary.purpose}</p>
                )}
              </div>
              <Button
                size="sm"
                variant="ghost"
                onClick={() => deleteCallRecord(rec.id)}
                aria-label="Delete call record"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </Button>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
