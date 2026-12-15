import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { Dialog } from '../ui/Dialog';
import { Button } from '../ui/Button';
import { Input, Select, Textarea } from '../ui/FormControls';
import { Switch } from '../ui/Switch';
import { ConnectorLogo } from '../../features/connectors/components/ConnectorLogo';
import { useDynamicModels } from '../../features/chat/hooks/useDynamicModels';
import { useMultiAgentMcp } from '../../hooks/useMultiAgentMcp';
import { getRecommendedToolsForCategory } from '../../services/mcp/connectionManager';
import { AGENT_CATEGORIES, type AgentCategory, type AgentConfig } from '../../types/agent';

interface AgentFormDialogProps {
  open: boolean;
  onClose: () => void;
  editingAgent: AgentConfig | null;
  onSave: (data: Omit<AgentConfig, 'id' | 'createdAt' | 'updatedAt'>) => void;
}

export function AgentFormDialog({
  open,
  onClose,
  editingAgent,
  onSave,
}: AgentFormDialogProps) {
  const { inventory } = useMultiAgentMcp();
  const { models, isLive: modelsLive } = useDynamicModels();
  const allTools = inventory.tools;

  const [name, setName] = useState(editingAgent?.name ?? '');
  const [description, setDescription] = useState(editingAgent?.description ?? '');
  const [category, setCategory] = useState<AgentCategory>(editingAgent?.category ?? 'supervisor');
  const [model, setModel] = useState(editingAgent?.model ?? 'auto');
  const [systemInstructions, setSystemInstructions] = useState(
    editingAgent?.systemInstructions ?? ''
  );
  const [assignedMcpTools, setAssignedMcpTools] = useState<string[]>(
    editingAgent?.assignedMcpTools ?? []
  );
  const [memoryEnabled, setMemoryEnabled] = useState(editingAgent?.memory.enabled ?? true);
  const [memoryScope, setMemoryScope] = useState<'session' | 'persistent' | 'none'>(
    editingAgent?.memory.scope ?? 'session'
  );
  const [maxContextTokens, setMaxContextTokens] = useState(
    editingAgent?.memory.maxContextTokens ?? 8192
  );
  const [canExecuteExternalTools, setCanExecuteExternalTools] = useState(
    editingAgent?.permissions.canExecuteExternalTools ?? false
  );
  const [canModifyRecords, setCanModifyRecords] = useState(
    editingAgent?.permissions.canModifyRecords ?? false
  );
  const [canDeleteResources, setCanDeleteResources] = useState(
    editingAgent?.permissions.canDeleteResources ?? false
  );
  const [requireHumanApproval, setRequireHumanApproval] = useState(
    editingAgent?.permissions.requireHumanApproval ?? true
  );
  const [maxExecutionSteps, setMaxExecutionSteps] = useState(
    editingAgent?.maxExecutionSteps ?? 10
  );
  const [timeoutSeconds, setTimeoutSeconds] = useState(editingAgent?.timeoutSeconds ?? 45);
  const [maxRetries, setMaxRetries] = useState(editingAgent?.maxRetries ?? 2);
  const [enabled, setEnabled] = useState(editingAgent?.enabled ?? true);
  const [error, setError] = useState<string | null>(null);

  const toggleTool = (toolName: string) => {
    setAssignedMcpTools((prev) =>
      prev.includes(toolName) ? prev.filter((t) => t !== toolName) : [...prev, toolName]
    );
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError('Agent name is required.');
      return;
    }
    if (maxExecutionSteps < 1 || maxExecutionSteps > 100) {
      setError('Maximum execution steps must be between 1 and 100.');
      return;
    }
    if (timeoutSeconds < 5 || timeoutSeconds > 600) {
      setError('Timeout must be between 5 and 600 seconds.');
      return;
    }

    onSave({
      name: name.trim(),
      description: description.trim(),
      category,
      model,
      systemInstructions: systemInstructions.trim(),
      assignedMcpTools,
      memory: {
        enabled: memoryEnabled,
        scope: memoryEnabled ? memoryScope : 'none',
        maxContextTokens,
      },
      permissions: {
        canExecuteExternalTools,
        canModifyRecords,
        canDeleteResources,
        requireHumanApproval,
      },
      maxExecutionSteps,
      timeoutSeconds,
      maxRetries,
      enabled,
    });
    onClose();
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={editingAgent ? `Edit ${editingAgent.name}` : 'Create Agent Configuration'}
      description="Configure agent role, instructions, MCP tools, memory, and execution limits."
      maxWidthClass="max-w-2xl"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-500">
            {error}
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label className="text-xs font-medium" htmlFor="agent-name">
              Agent Name *
            </label>
            <Input
              id="agent-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g., Research Coordinator"
              required
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-medium" htmlFor="agent-category">
              Agent Type
            </label>
            <Select
              id="agent-category"
              value={category}
              onChange={(e) => setCategory(e.target.value as AgentCategory)}
            >
              {AGENT_CATEGORIES.map((c) => (
                <option key={c.value} value={c.value}>
                  {c.label}
                </option>
              ))}
            </Select>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label className="text-xs font-medium" htmlFor="agent-model">
              AI Model
            </label>
            <Select id="agent-model" value={model} onChange={(e) => setModel(e.target.value)}>
              <option value="auto">Backend Default (Auto-Routed)</option>
              {modelsLive &&
                models.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name} ({m.provider})
                  </option>
                ))}
            </Select>
          </div>

          <div className="flex items-center justify-between rounded-xl border border-border px-3 py-2 mt-auto">
            <span className="text-xs font-medium">Agent Enabled</span>
            <Switch checked={enabled} onCheckedChange={setEnabled} ariaLabel="Agent enabled" />
          </div>
        </div>

        <div className="space-y-1.5">
          <label className="text-xs font-medium" htmlFor="agent-desc">
            Description
          </label>
          <Input
            id="agent-desc"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Brief responsibility summary"
          />
        </div>

        <div className="space-y-1.5">
          <label className="text-xs font-medium" htmlFor="agent-instructions">
            System Instructions
          </label>
          <Textarea
            id="agent-instructions"
            value={systemInstructions}
            onChange={(e) => setSystemInstructions(e.target.value)}
            placeholder="Define behavior, constraints, and escalation guidelines..."
          />
        </div>

        {/* Assigned MCP Tools (from Shared Centralized Tool Registry) */}
        <div className="space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-medium">
              Assigned MCP Tools (Shared Registry · {allTools.length} discovered)
            </span>
            {allTools.length > 0 && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="h-7 text-[11px]"
                onClick={() => {
                  const recommended = getRecommendedToolsForCategory(category, allTools)
                    .filter((t) => t.permissionCategory === 'read_info' || t.permissionCategory === 'search_info')
                    .map((t) => t.internalId);
                  setAssignedMcpTools(recommended);
                }}
              >
                Select Recommended Read-Only
              </Button>
            )}
          </div>
          {allTools.length === 0 ? (
            <div className="rounded-xl border border-border bg-muted/30 p-3 text-xs text-muted-foreground">
              No MCP tools discovered yet.{' '}
              <Link to="/connectors" className="text-primary underline underline-offset-2" onClick={onClose}>
                Connect an app once
              </Link>{' '}
              in MCP Connectors to share its tools across authorized agents.
            </div>
          ) : (
            <div className="max-h-40 overflow-y-auto rounded-xl border border-border p-2.5 grid grid-cols-1 sm:grid-cols-2 gap-1.5">
              {allTools.map((t) => {
                const checked = assignedMcpTools.includes(t.internalId);
                return (
                  <label
                    key={t.internalId}
                    className="flex items-center justify-between gap-2 rounded-lg px-2 py-1.5 text-xs hover:bg-accent cursor-pointer"
                  >
                    <span className="flex items-center gap-2 min-w-0">
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleTool(t.internalId)}
                        className="rounded border-border"
                      />
                      <ConnectorLogo
                        slug={t.connectorSlug}
                        name={t.connectorName}
                        className="h-4 w-4 rounded"
                      />
                      <span className="font-mono truncate">{t.displayName || t.toolName}</span>
                    </span>
                    <span className="shrink-0 text-[10px] text-muted-foreground">
                      {t.connectorName}
                    </span>
                  </label>
                );
              })}
            </div>
          )}
        </div>

        {/* Memory & Limits */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="space-y-1.5">
            <label className="text-xs font-medium" htmlFor="agent-steps">
              Max Steps
            </label>
            <Input
              id="agent-steps"
              type="number"
              min={1}
              max={100}
              value={maxExecutionSteps}
              onChange={(e) => setMaxExecutionSteps(Number(e.target.value))}
            />
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-medium" htmlFor="agent-timeout">
              Timeout (s)
            </label>
            <Input
              id="agent-timeout"
              type="number"
              min={5}
              max={600}
              value={timeoutSeconds}
              onChange={(e) => setTimeoutSeconds(Number(e.target.value))}
            />
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-medium" htmlFor="agent-retries">
              Max Retries
            </label>
            <Input
              id="agent-retries"
              type="number"
              min={0}
              max={10}
              value={maxRetries}
              onChange={(e) => setMaxRetries(Number(e.target.value))}
            />
          </div>
        </div>

        {/* Memory Config */}
        <div className="rounded-xl border border-border p-3 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium">Memory Configuration</span>
            <Switch
              checked={memoryEnabled}
              onCheckedChange={setMemoryEnabled}
              ariaLabel="Memory enabled"
            />
          </div>
          {memoryEnabled && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Select
                aria-label="Memory scope"
                value={memoryScope}
                onChange={(e) =>
                  setMemoryScope(e.target.value as 'session' | 'persistent' | 'none')
                }
              >
                <option value="session">Session Scope</option>
                <option value="persistent">Persistent Scope</option>
              </Select>
              <Input
                type="number"
                min={512}
                max={128000}
                step={512}
                value={maxContextTokens}
                onChange={(e) => setMaxContextTokens(Number(e.target.value))}
                aria-label="Max context tokens"
              />
            </div>
          )}
        </div>

        {/* Permissions */}
        <div className="rounded-xl border border-border p-3 space-y-2.5">
          <span className="text-xs font-medium block">Execution Permissions</span>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
            <label className="flex items-center justify-between gap-2">
              <span>Execute External Tools</span>
              <Switch
                checked={canExecuteExternalTools}
                onCheckedChange={setCanExecuteExternalTools}
              />
            </label>
            <label className="flex items-center justify-between gap-2">
              <span>Modify Records</span>
              <Switch checked={canModifyRecords} onCheckedChange={setCanModifyRecords} />
            </label>
            <label className="flex items-center justify-between gap-2">
              <span>Delete Resources</span>
              <Switch checked={canDeleteResources} onCheckedChange={setCanDeleteResources} />
            </label>
            <label className="flex items-center justify-between gap-2">
              <span>Require Human Approval</span>
              <Switch
                checked={requireHumanApproval}
                onCheckedChange={setRequireHumanApproval}
              />
            </label>
          </div>
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit">{editingAgent ? 'Save Changes' : 'Create Agent'}</Button>
        </div>
      </form>
    </Dialog>
  );
}
