import { useEffect, useState } from 'react';
import {
  Bell,
  CheckCircle2,
  Clock,
  Info,
  PhoneCall,
  PhoneIncoming,
  ShieldCheck,
  Smartphone,
  Trash2,
} from 'lucide-react';
import { Badge } from '../../../components/ui/Badge';
import { Button } from '../../../components/ui/Button';
import { Input, Select } from '../../../components/ui/FormControls';
import { Switch } from '../../../components/ui/Switch';
import { useBackendHealth } from '../../../hooks/useBackendHealth';
import { IncomingCallBanner } from '../components/IncomingCallBanner';
import { loadMergedCallDataset } from '../services/callPipelineService';
import { useCallerStore } from '../stores/useCallerStore';
import type { AnsweringMode, CallPermissionKey } from '../types/caller';

type CallerTab = 'overview' | 'rules' | 'permissions' | 'history' | 'platforms';

export function CallerPage() {
  const [activeTab, setActiveTab] = useState<CallerTab>('overview');
  const [excludedInput, setExcludedInput] = useState('');
  const [selectedInput, setSelectedInput] = useState('');
  const { isOnline } = useBackendHealth();

  const {
    rules,
    permissions,
    activeCall,
    callHistory,
    callbacks,
    updateRules,
    setAiAssistantEnabled,
    setActiveCall,
    answerCallManually,
    answerCallWithAi,
    dismissAiPopup,
    declineCall,
    takeOverActiveCall,
    endActiveCall,
    deleteCallRecord,
    toggleCallbackStatus,
    refreshBrowserPermissions,
    requestBrowserPermission,
  } = useCallerStore();

  useEffect(() => {
    void refreshBrowserPermissions();
    void loadMergedCallDataset();
  }, [refreshBrowserPermissions]);

  const permissionList = Object.values(permissions);

  return (
    <div className="mx-auto max-w-5xl px-4 py-6 space-y-6">
      {/* Header + Prominent AI Call Assistant Toggle */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-border pb-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <PhoneCall className="h-5 w-5 text-primary" />
            <h1 className="text-xl font-semibold tracking-tight">AI Caller &amp; Call Assistant</h1>
          </div>
          <p className="text-sm text-muted-foreground">
            Permission-based call screening, AI disclosure, live dataset Q&amp;A, and manual takeover.
          </p>
        </div>

        <label className="inline-flex items-center gap-3 rounded-xl border border-border bg-card px-4 py-2.5 cursor-pointer">
          <div className="text-right">
            <p className="text-xs font-semibold">AI Call Assistant</p>
            <p className="text-[11px] text-muted-foreground">
              {rules.aiAssistantEnabled ? 'Eligible calls enabled' : 'Manual answering only'}
            </p>
          </div>
          <Switch
            checked={rules.aiAssistantEnabled}
            onCheckedChange={setAiAssistantEnabled}
            ariaLabel="Toggle AI Call Assistant"
          />
        </label>
      </div>

      {/* Active Call Banner (shown only when an actual VoIP/telephony session is active) */}
      {activeCall && (
        <IncomingCallBanner
          call={activeCall}
          aiAssistantEnabled={rules.aiAssistantEnabled}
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
      )}

      {/* Tabs */}
      <div className="flex flex-wrap gap-1.5 border-b border-border pb-2">
        {(
          [
            ['overview', 'Overview'],
            ['rules', 'Answering Rules'],
            ['permissions', 'Permissions'],
            ['history', `History & Callbacks (${callHistory.length})`],
            ['platforms', 'Android / iOS / Web'],
          ] as const
        ).map(([id, label]) => (
          <Button
            key={id}
            size="sm"
            variant={activeTab === id ? 'secondary' : 'ghost'}
            onClick={() => setActiveTab(id)}
          >
            {label}
          </Button>
        ))}
      </div>

      {activeTab === 'overview' && (
        <div className="space-y-4">
          <div className="rounded-xl border border-border bg-card p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Info className="h-4 w-4 text-primary" />
                <h2 className="text-sm font-semibold">Telephony &amp; Backend Status</h2>
              </div>
              <Badge variant={isOnline ? 'secondary' : 'outline'}>
                {isOnline ? 'Backend Connected' : 'Backend Offline'}
              </Badge>
            </div>
            <p className="text-xs text-muted-foreground leading-relaxed">
              Web browsers and PWAs cannot intercept native cellular calls or inject audio into
              carrier voice channels. Connect a supported SIP/VoIP gateway or cloud telephony
              webhook in the backend, or pair the Native Android (Telecom/InCallService) or iOS
              (CallKit) companion app for live call handling.
            </p>
            <div className="grid gap-3 sm:grid-cols-3 pt-1">
              <div className="rounded-lg border border-border/70 p-3 space-y-1">
                <label className="text-[11px] text-muted-foreground block" htmlFor="telephony-provider">
                  Active Telephony / Automation Provider
                </label>
                <Select
                  id="telephony-provider"
                  value={rules.telephonyProvider}
                  onChange={(e) =>
                    updateRules({
                      telephonyProvider: e.target.value as typeof rules.telephonyProvider,
                    })
                  }
                >
                  <option value="none_configured">None configured</option>
                  <option value="n8n_webhook">n8n Telephony Automation</option>
                  <option value="sip_voip">SIP / VoIP Gateway</option>
                  <option value="cloud_telephony">Cloud Telephony (Twilio / Vonage)</option>
                  <option value="native_android_bridge">Native Android Companion</option>
                </Select>
              </div>
              <div className="rounded-lg border border-border/70 p-3">
                <p className="text-[11px] text-muted-foreground">Response Intelligence</p>
                <p className="text-xs font-medium mt-0.5">
                  aether_realtime_intents_v3 + aether_call_intents (Model-Free)
                </p>
              </div>
              <div className="rounded-lg border border-border/70 p-3">
                <p className="text-[11px] text-muted-foreground">Emergency Protection</p>
                <p className="text-xs font-medium mt-0.5 text-emerald-600 dark:text-emerald-400">
                  Always bypassed (Never intercepted)
                </p>
              </div>
            </div>
          </div>

          {rules.telephonyProvider === 'n8n_webhook' && (
            <div className="rounded-xl border border-primary/30 bg-primary/5 p-4 space-y-2">
              <h2 className="text-sm font-semibold">n8n Caller Automation Webhook</h2>
              <p className="text-xs text-muted-foreground leading-relaxed">
                Configure your n8n workflow (Twilio, Vonage, Telnyx, or SIP trigger) to send
                incoming call events to your backend webhook:{' '}
                <code className="rounded bg-muted px-1.5 py-0.5">
                  POST /api/v1/caller/webhooks/n8n
                </code>
                . Set <code>N8N_CALLER_WEBHOOK_URL</code> and <code>N8N_WEBHOOK_SECRET</code> in{' '}
                <code>backend/.env</code>, and import{' '}
                <code>docs/n8n_aether_caller_workflow.json</code> into n8n.
              </p>
            </div>
          )}

          <div className="rounded-xl border border-border bg-card p-4 space-y-2">
            <h2 className="text-sm font-semibold">Caller Disclosure &amp; Privacy Guardrails</h2>
            <ul className="text-xs text-muted-foreground space-y-1.5 list-disc pl-4">
              <li>
                Every AI-attended call begins by disclosing that Aether is an AI assistant acting on
                behalf of the user.
              </li>
              <li>
                Private user data, calendars, emails, and availability are never shared unless
                explicitly enabled below.
              </li>
              <li>
                Callers can request a human or opt out of AI interaction at any time, triggering
                immediate handover notification.
              </li>
            </ul>
          </div>
        </div>
      )}

      {activeTab === 'rules' && (
        <div className="rounded-xl border border-border bg-card p-5 space-y-5">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label className="text-xs font-medium" htmlFor="answering-mode">
                Answering Mode
              </label>
              <Select
                id="answering-mode"
                value={rules.answeringMode}
                onChange={(e) => updateRules({ answeringMode: e.target.value as AnsweringMode })}
              >
                <option value="manual_only">Manual Answering Only</option>
                <option value="all_eligible">All Eligible Incoming Calls</option>
                <option value="unknown_only">Unknown Callers Only</option>
                <option value="selected_contacts">Selected Contacts Only</option>
                <option value="unanswered_only">Unanswered Calls Only</option>
              </Select>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium" htmlFor="answer-delay">
                Answering Delay ({rules.answerDelaySeconds}s)
              </label>
              <Input
                id="answer-delay"
                type="number"
                min={0}
                max={30}
                value={rules.answerDelaySeconds}
                onChange={(e) =>
                  updateRules({ answerDelaySeconds: Math.max(0, Number(e.target.value) || 0) })
                }
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 border-t border-border pt-4">
            <div>
              <p className="text-xs font-medium">Do Not Disturb (DND)</p>
              <p className="text-[11px] text-muted-foreground">
                Pause automatic AI answering while DND is active.
              </p>
            </div>
            <Switch
              checked={rules.dndEnabled}
              onCheckedChange={(dndEnabled) => updateRules({ dndEnabled })}
              ariaLabel="Toggle Do Not Disturb"
            />
          </div>

          <div className="space-y-3 border-t border-border pt-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Clock className="h-4 w-4 text-muted-foreground" />
                <span className="text-xs font-medium">Working Hours Rule</span>
              </div>
              <Switch
                checked={rules.workingHoursEnabled}
                onCheckedChange={(workingHoursEnabled) => updateRules({ workingHoursEnabled })}
                ariaLabel="Toggle Working Hours"
              />
            </div>
            {rules.workingHoursEnabled && (
              <div className="grid grid-cols-2 gap-3 max-w-xs">
                <Input
                  type="time"
                  value={rules.workingHoursStart}
                  onChange={(e) => updateRules({ workingHoursStart: e.target.value })}
                  aria-label="Working hours start"
                />
                <Input
                  type="time"
                  value={rules.workingHoursEnd}
                  onChange={(e) => updateRules({ workingHoursEnd: e.target.value })}
                  aria-label="Working hours end"
                />
              </div>
            )}
          </div>

          <div className="grid gap-4 sm:grid-cols-2 border-t border-border pt-4">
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
                    updateRules({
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
                        updateRules({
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
              <p className="text-xs font-medium">Selected Contacts (For Selected Mode)</p>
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
                    updateRules({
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
                        updateRules({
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

          <div className="space-y-3 border-t border-border pt-4">
            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="text-xs font-medium">Share Availability Note with Callers</p>
                <p className="text-[11px] text-muted-foreground">
                  Off by default. When enabled, callers asking for availability receive only the
                  approved note below.
                </p>
              </div>
              <Switch
                checked={rules.shareAvailabilityWithCallers}
                onCheckedChange={(shareAvailabilityWithCallers) =>
                  updateRules({ shareAvailabilityWithCallers })
                }
                ariaLabel="Share Availability Note"
              />
            </div>
            {rules.shareAvailabilityWithCallers && (
              <Input
                placeholder="e.g. Available after 4:00 PM today."
                value={rules.availabilityNote}
                onChange={(e) => updateRules({ availabilityNote: e.target.value })}
              />
            )}
          </div>
        </div>
      )}

      {activeTab === 'permissions' && (
        <div className="space-y-3">
          {permissionList.map((perm) => (
            <div
              key={perm.key}
              className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-border bg-card p-4"
            >
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="h-4 w-4 text-primary" />
                  <p className="text-sm font-medium">{perm.label}</p>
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
                <p className="text-xs text-muted-foreground">{perm.reason}</p>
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
                  {perm.status === 'granted' ? 'Re-verify' : 'Request Access'}
                </Button>
              )}
            </div>
          ))}
        </div>
      )}

      {activeTab === 'history' && (
        <div className="space-y-4">
          {callbacks.length > 0 && (
            <div className="rounded-xl border border-border bg-card p-4 space-y-3">
              <h2 className="text-sm font-semibold">Callback Requests</h2>
              {callbacks.map((cb) => (
                <div
                  key={cb.id}
                  className="flex items-center justify-between gap-2 border-t border-border/60 pt-2 text-xs"
                >
                  <div>
                    <p className="font-medium">
                      {cb.callerName} ({cb.phoneNumber})
                    </p>
                    <p className="text-muted-foreground">
                      {cb.purpose}
                      {cb.preferredTime ? ` • Preferred: ${cb.preferredTime}` : ''}
                    </p>
                  </div>
                  <Button size="sm" variant="outline" onClick={() => toggleCallbackStatus(cb.id)}>
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    {cb.status === 'pending' ? 'Mark Done' : 'Completed'}
                  </Button>
                </div>
              ))}
            </div>
          )}

          {callHistory.length === 0 ? (
            <div className="rounded-xl border border-dashed border-border p-8 text-center space-y-2">
              <PhoneIncoming className="h-6 w-6 text-muted-foreground mx-auto" />
              <p className="text-sm font-medium">No Call Records Yet</p>
              <p className="text-xs text-muted-foreground max-w-md mx-auto">
                Real call logs, deterministic summaries, and callback requests appear here once a
                supported VoIP/telephony backend or mobile companion records an authorized call.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {callHistory.map((rec) => (
                <div
                  key={rec.id}
                  className="rounded-xl border border-border bg-card p-4 space-y-2 text-xs"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-sm">{rec.callerName}</span>
                      <span className="text-muted-foreground">{rec.phoneNumber}</span>
                      <Badge variant="outline">{rec.direction.replace(/_/g, ' ')}</Badge>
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
                  {rec.summary.purpose && (
                    <p className="text-muted-foreground">Purpose: {rec.summary.purpose}</p>
                  )}
                  {rec.summary.collectedMessage && (
                    <p className="text-muted-foreground">
                      Message: {rec.summary.collectedMessage}
                    </p>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {activeTab === 'platforms' && (
        <div className="grid gap-4 md:grid-cols-3">
          <div className="rounded-xl border border-border bg-card p-4 space-y-2">
            <div className="flex items-center gap-2">
              <Smartphone className="h-4 w-4 text-primary" />
              <h3 className="text-sm font-semibold">Native Android (Kotlin)</h3>
            </div>
            <p className="text-xs text-muted-foreground leading-relaxed">
              Uses Android Telecom APIs (<code>InCallService</code>,{' '}
              <code>CallScreeningService</code>, and <code>RoleManager.ROLE_DIALER</code>). Note:
              default dialer role does not automatically grant cellular downlink audio injection on
              stock Android; VoIP or cloud SIP bridging is used where cellular audio is restricted.
            </p>
          </div>

          <div className="rounded-xl border border-border bg-card p-4 space-y-2">
            <div className="flex items-center gap-2">
              <Smartphone className="h-4 w-4 text-primary" />
              <h3 className="text-sm font-semibold">iOS (CallKit + VoIP)</h3>
            </div>
            <p className="text-xs text-muted-foreground leading-relaxed">
              Uses Apple <code>CallKit</code> and <code>PushKit</code> for VoIP calls. Ordinary iOS
              apps cannot intercept native cellular calls or inject AI audio into carrier calls; use
              call forwarding to a backend SIP/cloud telephony endpoint.
            </p>
          </div>

          <div className="rounded-xl border border-border bg-card p-4 space-y-2">
            <div className="flex items-center gap-2">
              <PhoneCall className="h-4 w-4 text-primary" />
              <h3 className="text-sm font-semibold">Web &amp; PWA</h3>
            </div>
            <p className="text-xs text-muted-foreground leading-relaxed">
              Provides real-time call rules, browser microphone &amp; notification permissions, AI
              call disclosure, manual takeover controls, and call history synced to the FastAPI
              backend via authenticated REST and WebSockets.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
