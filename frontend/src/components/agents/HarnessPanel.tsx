import { useState } from 'react';
import { ShieldCheck, AlertTriangle } from 'lucide-react';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';
import { Dialog } from '../ui/Dialog';
import { Input, Select } from '../ui/FormControls';
import { Switch } from '../ui/Switch';
import { useAppDataStore } from '../../stores/useAppDataStore';

export function HarnessPanel() {
  const { harness, updateHarness, connectors } = useAppDataStore();
  const [approvalPreviewOpen, setApprovalPreviewOpen] = useState(false);
  const [approvalDecision, setApprovalDecision] = useState<string | null>(null);

  const allTools = connectors.flatMap((c) => c.availableTools.map((t) => t.name));

  const toggleRestrictedTool = (tool: string) => {
    const exists = harness.restrictedTools.includes(tool);
    updateHarness({
      restrictedTools: exists
        ? harness.restrictedTools.filter((t) => t !== tool)
        : [...harness.restrictedTools, tool],
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex items-start gap-3 rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-xs text-amber-700 dark:text-amber-300">
        <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
        <div>
          <p className="font-semibold">Server-Side Enforcement Required</p>
          <p className="mt-0.5">
            These Harness Engineering policies are configured in the frontend for synchronization
            with your backend policy engine. Frontend restrictions alone are never treated as
            security enforcement.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Human Approval Requirements */}
        <section className="rounded-2xl border border-border bg-card/60 p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold">Human Approval Gates</h3>
            <Button
              size="sm"
              variant="outline"
              onClick={() => {
                setApprovalDecision(null);
                setApprovalPreviewOpen(true);
              }}
            >
              Preview Approval Dialog
            </Button>
          </div>
          <div className="space-y-3 text-sm">
            <label className="flex items-center justify-between">
              <span>Require approval by default</span>
              <Switch
                checked={harness.defaultRequireHumanApproval}
                onCheckedChange={(v) => updateHarness({ defaultRequireHumanApproval: v })}
              />
            </label>
            <label className="flex items-center justify-between">
              <span>Sending emails</span>
              <Switch
                checked={harness.sensitiveOperationsRequiringApproval.sendingEmails}
                onCheckedChange={(v) =>
                  updateHarness({
                    sensitiveOperationsRequiringApproval: {
                      ...harness.sensitiveOperationsRequiringApproval,
                      sendingEmails: v,
                    },
                  })
                }
              />
            </label>
            <label className="flex items-center justify-between">
              <span>Modifying records</span>
              <Switch
                checked={harness.sensitiveOperationsRequiringApproval.modifyingRecords}
                onCheckedChange={(v) =>
                  updateHarness({
                    sensitiveOperationsRequiringApproval: {
                      ...harness.sensitiveOperationsRequiringApproval,
                      modifyingRecords: v,
                    },
                  })
                }
              />
            </label>
            <label className="flex items-center justify-between">
              <span>Deleting files</span>
              <Switch
                checked={harness.sensitiveOperationsRequiringApproval.deletingFiles}
                onCheckedChange={(v) =>
                  updateHarness({
                    sensitiveOperationsRequiringApproval: {
                      ...harness.sensitiveOperationsRequiringApproval,
                      deletingFiles: v,
                    },
                  })
                }
              />
            </label>
            <label className="flex items-center justify-between">
              <span>Executing external actions</span>
              <Switch
                checked={harness.sensitiveOperationsRequiringApproval.executingExternalActions}
                onCheckedChange={(v) =>
                  updateHarness({
                    sensitiveOperationsRequiringApproval: {
                      ...harness.sensitiveOperationsRequiringApproval,
                      executingExternalActions: v,
                    },
                  })
                }
              />
            </label>
          </div>
        </section>

        {/* Execution Limits & Error Handling */}
        <section className="rounded-2xl border border-border bg-card/60 p-5 space-y-4">
          <h3 className="text-sm font-semibold">Execution Limits & Error Handling</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label className="text-xs text-muted-foreground" htmlFor="harness-steps">
                Max Steps
              </label>
              <Input
                id="harness-steps"
                type="number"
                min={1}
                max={100}
                value={harness.maxGlobalExecutionSteps}
                onChange={(e) =>
                  updateHarness({ maxGlobalExecutionSteps: Number(e.target.value) })
                }
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs text-muted-foreground" htmlFor="harness-tokens">
                Token Budget
              </label>
              <Input
                id="harness-tokens"
                type="number"
                min={1000}
                max={200000}
                step={1000}
                value={harness.maxTokenBudget}
                onChange={(e) => updateHarness({ maxTokenBudget: Number(e.target.value) })}
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs text-muted-foreground" htmlFor="harness-retries">
                Retry Limit
              </label>
              <Input
                id="harness-retries"
                type="number"
                min={0}
                max={10}
                value={harness.maxRetryLimit}
                onChange={(e) => updateHarness({ maxRetryLimit: Number(e.target.value) })}
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs text-muted-foreground" htmlFor="harness-timeout">
                Timeout (s)
              </label>
              <Input
                id="harness-timeout"
                type="number"
                min={5}
                max={600}
                value={harness.globalTimeoutSeconds}
                onChange={(e) => updateHarness({ globalTimeoutSeconds: Number(e.target.value) })}
              />
            </div>
            <div className="space-y-1.5 sm:col-span-2">
              <label className="text-xs text-muted-foreground" htmlFor="harness-rate">
                Rate Limit (Requests / Minute)
              </label>
              <Input
                id="harness-rate"
                type="number"
                min={1}
                max={300}
                value={harness.rateLimitRequestsPerMinute}
                onChange={(e) =>
                  updateHarness({ rateLimitRequestsPerMinute: Number(e.target.value) })
                }
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs text-muted-foreground" htmlFor="harness-err-pref">
              Error Handling Preference
            </label>
            <Select
              id="harness-err-pref"
              value={harness.errorHandlingPreference}
              onChange={(e) =>
                updateHarness({
                  errorHandlingPreference: e.target.value as
                    | 'halt_on_error'
                    | 'retry_then_escalate'
                    | 'fallback_to_supervisor',
                })
              }
            >
              <option value="halt_on_error">Halt immediately on error</option>
              <option value="retry_then_escalate">Retry up to limit, then escalate</option>
              <option value="fallback_to_supervisor">Fallback to Supervisor Agent</option>
            </Select>
          </div>
        </section>

        {/* Data Access & Validation */}
        <section className="rounded-2xl border border-border bg-card/60 p-5 space-y-4">
          <h3 className="text-sm font-semibold">Data Access & Validation</h3>
          <div className="space-y-3 text-sm">
            <label className="flex items-center justify-between">
              <span>Allow PII access</span>
              <Switch
                checked={harness.dataAccessRestrictions.allowPiiAccess}
                onCheckedChange={(v) =>
                  updateHarness({
                    dataAccessRestrictions: {
                      ...harness.dataAccessRestrictions,
                      allowPiiAccess: v,
                    },
                  })
                }
              />
            </label>
            <label className="flex items-center justify-between">
              <span>Allow file system writes</span>
              <Switch
                checked={harness.dataAccessRestrictions.allowFileSystemWrite}
                onCheckedChange={(v) =>
                  updateHarness({
                    dataAccessRestrictions: {
                      ...harness.dataAccessRestrictions,
                      allowFileSystemWrite: v,
                    },
                  })
                }
              />
            </label>
            <label className="flex items-center justify-between">
              <span>Read-only database mode</span>
              <Switch
                checked={harness.dataAccessRestrictions.readOnlyDatabaseMode}
                onCheckedChange={(v) =>
                  updateHarness({
                    dataAccessRestrictions: {
                      ...harness.dataAccessRestrictions,
                      readOnlyDatabaseMode: v,
                    },
                  })
                }
              />
            </label>
            <label className="flex items-center justify-between">
              <span>Validate tool inputs & outputs</span>
              <Switch
                checked={
                  harness.validationSettings.validateToolInputs &&
                  harness.validationSettings.validateToolOutputs
                }
                onCheckedChange={(v) =>
                  updateHarness({
                    validationSettings: {
                      ...harness.validationSettings,
                      validateToolInputs: v,
                      validateToolOutputs: v,
                    },
                  })
                }
              />
            </label>
          </div>
        </section>

        {/* Restricted Tools */}
        <section className="rounded-2xl border border-border bg-card/60 p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold">Restricted MCP Tools</h3>
            <Badge variant="outline">{harness.restrictedTools.length} blocked</Badge>
          </div>
          <div className="max-h-48 overflow-y-auto space-y-1.5 pr-1">
            {allTools.map((tool) => {
              const restricted = harness.restrictedTools.includes(tool);
              return (
                <label
                  key={tool}
                  className="flex items-center justify-between rounded-lg border border-border/60 px-3 py-2 text-xs cursor-pointer hover:bg-accent/40"
                >
                  <span className="font-mono">{tool}</span>
                  <Switch
                    checked={restricted}
                    onCheckedChange={() => toggleRestrictedTool(tool)}
                  />
                </label>
              );
            })}
          </div>
        </section>
      </div>

      {/* Evaluation Summary */}
      <section className="rounded-2xl border border-border bg-card/60 p-5">
        <div className="flex items-center gap-2 mb-2">
          <ShieldCheck className="h-4 w-4 text-primary" />
          <h3 className="text-sm font-semibold">Agent Evaluation Summaries</h3>
        </div>
        <p className="text-xs text-muted-foreground">
          No evaluation runs recorded yet. When connected to the backend Evaluation Agent,
          success rates, latency percentiles, and policy compliance metrics will populate here.
        </p>
      </section>

      {/* Sensitive Operation Approval Preview Dialog */}
      <Dialog
        open={approvalPreviewOpen}
        onClose={() => setApprovalPreviewOpen(false)}
        title="Human Approval Required (UI Preview)"
        description="Example confirmation gate shown before executing sensitive backend operations."
        maxWidthClass="max-w-md"
      >
        <div className="space-y-4 text-sm">
          <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3.5 text-xs space-y-1">
            <p className="font-semibold text-foreground">Operation: Send External Email</p>
            <p className="text-muted-foreground">
              Tool: <span className="font-mono">gmail.send_email</span> · Risk: High
            </p>
          </div>
          {approvalDecision && (
            <p className="text-xs font-medium text-primary">
              Preview decision recorded: {approvalDecision}
            </p>
          )}
          <div className="flex justify-end gap-2">
            <Button
              variant="outline"
              onClick={() => setApprovalDecision('Rejected by user')}
            >
              Reject
            </Button>
            <Button onClick={() => setApprovalDecision('Approved by user')}>
              Approve Action
            </Button>
          </div>
        </div>
      </Dialog>
    </div>
  );
}
