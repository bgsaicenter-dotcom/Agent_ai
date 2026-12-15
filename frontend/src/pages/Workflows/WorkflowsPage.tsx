import { useMemo, useRef, useState, type DragEvent } from 'react';
import {
  AlertTriangle,
  Bell,
  Bot,
  CheckCircle2,
  Clock,
  Flag,
  GitBranch,
  Link2,
  Mic,
  Play,
  Plus,
  Save,
  ShieldCheck,
  Trash2,
  Wrench,
} from 'lucide-react';
import { BackendNotice } from '../../components/common/BackendNotice';
import { ConfirmDialog } from '../../components/common/ConfirmDialog';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Input, Select } from '../../components/ui/FormControls';
import { useAppDataStore } from '../../stores/useAppDataStore';
import type { WorkflowEdge, WorkflowNode, WorkflowNodeType } from '../../types/workflow';
import { generateId } from '../../utils/format';

const NODE_PALETTE: { type: WorkflowNodeType; label: string; icon: typeof Mic }[] = [
  { type: 'voice_trigger', label: 'Voice Trigger', icon: Mic },
  { type: 'manual_trigger', label: 'Manual Trigger', icon: Play },
  { type: 'schedule_trigger', label: 'Schedule Trigger', icon: Clock },
  { type: 'agent', label: 'AI Agent', icon: Bot },
  { type: 'mcp_tool', label: 'MCP Tool', icon: Wrench },
  { type: 'condition', label: 'Condition', icon: GitBranch },
  { type: 'human_approval', label: 'Human Approval', icon: ShieldCheck },
  { type: 'notification', label: 'Notification', icon: Bell },
  { type: 'end', label: 'Completion', icon: Flag },
];

export function WorkflowsPage() {
  const { workflows, agents, connectors, saveWorkflow, deleteWorkflow } = useAppDataStore();

  const [activeWorkflowId, setActiveWorkflowId] = useState<string | undefined>(workflows[0]?.id);
  const [name, setName] = useState(workflows[0]?.name ?? 'Untitled Workflow');
  const [description, setDescription] = useState(workflows[0]?.description ?? '');
  const [nodes, setNodes] = useState<WorkflowNode[]>(workflows[0]?.nodes ?? []);
  const [edges, setEdges] = useState<WorkflowEdge[]>(workflows[0]?.edges ?? []);
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const [connectFromId, setConnectFromId] = useState<string | null>(null);
  const [deleteTargetId, setDeleteTargetId] = useState<string | null>(null);
  const [validationMessages, setValidationMessages] = useState<string[]>([]);

  const canvasRef = useRef<HTMLDivElement | null>(null);
  const draggingNodeRef = useRef<{ id: string; offsetX: number; offsetY: number } | null>(null);

  const loadWorkflow = (id: string) => {
    const wf = workflows.find((w) => w.id === id);
    if (!wf) return;
    setActiveWorkflowId(wf.id);
    setName(wf.name);
    setDescription(wf.description);
    setNodes(wf.nodes);
    setEdges(wf.edges);
    setSelectedNodeId(null);
    setConnectFromId(null);
    setValidationMessages([]);
  };

  const startNewWorkflow = () => {
    setActiveWorkflowId(undefined);
    setName('New Agentic Workflow');
    setDescription('');
    setNodes([]);
    setEdges([]);
    setSelectedNodeId(null);
    setConnectFromId(null);
    setValidationMessages([]);
  };

  const addNodeAt = (type: WorkflowNodeType, x: number, y: number) => {
    const meta = NODE_PALETTE.find((p) => p.type === type);
    const node: WorkflowNode = {
      id: generateId('node'),
      type,
      label: meta?.label ?? type,
      x: Math.max(16, x),
      y: Math.max(16, y),
      config: {},
    };
    setNodes((prev) => [...prev, node]);
    setSelectedNodeId(node.id);
  };

  const handleCanvasDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    const nodeType = e.dataTransfer.getData('application/workflow-node-type') as WorkflowNodeType;
    if (!nodeType || !canvasRef.current) return;
    const rect = canvasRef.current.getBoundingClientRect();
    addNodeAt(nodeType, e.clientX - rect.left - 80, e.clientY - rect.top - 24);
  };

  const validateWorkflow = (): string[] => {
    const issues: string[] = [];
    if (!name.trim()) issues.push('Workflow name is required.');
    if (nodes.length === 0) issues.push('Add at least one node to the workflow.');
    const hasTrigger = nodes.some((n) => n.type.endsWith('_trigger'));
    if (nodes.length > 0 && !hasTrigger) {
      issues.push('Workflow must include a Voice, Manual, or Schedule trigger node.');
    }
    const hasEnd = nodes.some((n) => n.type === 'end');
    if (nodes.length > 1 && !hasEnd) {
      issues.push('Include a Completion node to mark workflow termination.');
    }
    setValidationMessages(issues);
    return issues;
  };

  const handleSave = () => {
    const issues = validateWorkflow();
    if (issues.length > 0) return;
    const saved = saveWorkflow({
      id: activeWorkflowId,
      name: name.trim(),
      description: description.trim(),
      enabled: true,
      nodes,
      edges,
    });
    setActiveWorkflowId(saved.id);
  };

  const selectedNode = useMemo(
    () => nodes.find((n) => n.id === selectedNodeId) ?? null,
    [nodes, selectedNodeId]
  );

  const updateSelectedNode = (partial: Partial<WorkflowNode>) => {
    if (!selectedNodeId) return;
    setNodes((prev) => prev.map((n) => (n.id === selectedNodeId ? { ...n, ...partial } : n)));
  };

  const deleteSelectedNode = () => {
    if (!selectedNodeId) return;
    setNodes((prev) => prev.filter((n) => n.id !== selectedNodeId));
    setEdges((prev) =>
      prev.filter((e) => e.sourceId !== selectedNodeId && e.targetId !== selectedNodeId)
    );
    setSelectedNodeId(null);
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Workflows</h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            Design node-based agentic workflows with triggers, MCP tools, conditions, and approvals.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" size="sm" onClick={startNewWorkflow}>
            <Plus className="h-4 w-4" />
            New
          </Button>
          <Button variant="outline" size="sm" onClick={() => validateWorkflow()}>
            <CheckCircle2 className="h-4 w-4" />
            Validate
          </Button>
          <Button size="sm" onClick={handleSave}>
            <Save className="h-4 w-4" />
            Save Workflow
          </Button>
        </div>
      </div>

      <BackendNotice message="Visual workflow definitions are validated and saved locally. Workflow orchestration and scheduled execution run on the future backend engine." />

      {/* Saved Workflows Bar */}
      {workflows.length > 0 && (
        <div className="flex flex-wrap items-center gap-2">
          {workflows.map((wf) => (
            <div
              key={wf.id}
              className={`inline-flex items-center gap-2 rounded-xl border px-3 py-1.5 text-xs ${
                activeWorkflowId === wf.id
                  ? 'border-primary bg-primary/10 text-primary'
                  : 'border-border bg-card/60'
              }`}
            >
              <button type="button" onClick={() => loadWorkflow(wf.id)} className="font-medium">
                {wf.name}
              </button>
              <button
                type="button"
                aria-label={`Delete workflow ${wf.name}`}
                onClick={() => setDeleteTargetId(wf.id)}
                className="text-muted-foreground hover:text-rose-500"
              >
                <Trash2 className="h-3 w-3" />
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Metadata & Validation */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <Input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Workflow name"
          aria-label="Workflow name"
        />
        <Input
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Workflow description (optional)"
          aria-label="Workflow description"
        />
      </div>

      {validationMessages.length > 0 && (
        <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-700 dark:text-amber-300 space-y-1">
          {validationMessages.map((msg, i) => (
            <div key={i} className="flex items-center gap-2">
              <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
              <span>{msg}</span>
            </div>
          ))}
        </div>
      )}

      {/* Editor Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Node Palette */}
        <div className="lg:col-span-3 rounded-2xl border border-border bg-card/60 p-4 space-y-3">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Node Palette (Drag or Click)
          </h2>
          <div className="grid grid-cols-2 lg:grid-cols-1 gap-2">
            {NODE_PALETTE.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.type}
                  type="button"
                  draggable
                  onDragStart={(e) =>
                    e.dataTransfer.setData('application/workflow-node-type', item.type)
                  }
                  onClick={() =>
                    addNodeAt(item.type, 40 + (nodes.length % 4) * 40, 40 + nodes.length * 25)
                  }
                  className="flex items-center gap-2.5 rounded-xl border border-border bg-background/70 px-3 py-2 text-xs font-medium hover:border-primary/50 hover:bg-accent/50 transition-colors text-left"
                >
                  <Icon className="h-3.5 w-3.5 text-primary shrink-0" />
                  <span className="truncate">{item.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Visual Canvas */}
        <div className="lg:col-span-6">
          <div
            ref={canvasRef}
            onDragOver={(e) => e.preventDefault()}
            onDrop={handleCanvasDrop}
            onPointerMove={(e) => {
              if (!draggingNodeRef.current || !canvasRef.current) return;
              const rect = canvasRef.current.getBoundingClientRect();
              const { id, offsetX, offsetY } = draggingNodeRef.current;
              const x = Math.max(8, Math.min(rect.width - 170, e.clientX - rect.left - offsetX));
              const y = Math.max(8, Math.min(rect.height - 60, e.clientY - rect.top - offsetY));
              setNodes((prev) => prev.map((n) => (n.id === id ? { ...n, x, y } : n)));
            }}
            onPointerUp={() => {
              draggingNodeRef.current = null;
            }}
            className="relative h-[440px] w-full overflow-hidden rounded-2xl border border-border bg-muted/20"
            style={{
              backgroundImage:
                'radial-gradient(circle, rgba(113,113,122,0.22) 1px, transparent 1px)',
              backgroundSize: '20px 20px',
            }}
          >
            {/* SVG Edges */}
            <svg className="pointer-events-none absolute inset-0 h-full w-full">
              {edges.map((edge) => {
                const src = nodes.find((n) => n.id === edge.sourceId);
                const tgt = nodes.find((n) => n.id === edge.targetId);
                if (!src || !tgt) return null;
                return (
                  <line
                    key={edge.id}
                    x1={src.x + 80}
                    y1={src.y + 24}
                    x2={tgt.x + 80}
                    y2={tgt.y + 24}
                    stroke="currentColor"
                    className="text-primary/60"
                    strokeWidth={2}
                  />
                );
              })}
            </svg>

            {nodes.length === 0 && (
              <div className="absolute inset-0 flex items-center justify-center p-6 text-center text-xs text-muted-foreground">
                Drag nodes from the palette or click them to add to the workflow canvas.
              </div>
            )}

            {nodes.map((node) => {
              const isSelected = node.id === selectedNodeId;
              const isConnecting = node.id === connectFromId;
              return (
                <div
                  key={node.id}
                  onPointerDown={(e) => {
                    const targetRect = e.currentTarget.getBoundingClientRect();
                    draggingNodeRef.current = {
                      id: node.id,
                      offsetX: e.clientX - targetRect.left,
                      offsetY: e.clientY - targetRect.top,
                    };
                    if (connectFromId && connectFromId !== node.id) {
                      setEdges((prev) => [
                        ...prev,
                        { id: generateId('edge'), sourceId: connectFromId, targetId: node.id },
                      ]);
                      setConnectFromId(null);
                    } else {
                      setSelectedNodeId(node.id);
                    }
                  }}
                  style={{ left: node.x, top: node.y }}
                  className={`absolute w-40 cursor-grab active:cursor-grabbing rounded-xl border bg-card p-2.5 shadow-sm select-none transition-shadow ${
                    isSelected
                      ? 'border-primary ring-2 ring-primary/25'
                      : isConnecting
                      ? 'border-amber-500 ring-2 ring-amber-500/25'
                      : 'border-border'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-xs font-semibold truncate">{node.label}</span>
                    <Badge variant="outline" className="text-[9px] px-1.5 py-0">
                      {node.type.replace('_trigger', '')}
                    </Badge>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Node Inspector */}
        <div className="lg:col-span-3 rounded-2xl border border-border bg-card/60 p-4 space-y-4">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Node Configuration
          </h2>

          {!selectedNode ? (
            <p className="text-xs text-muted-foreground">
              Select a node on the canvas to configure its parameters or connect it to another node.
            </p>
          ) : (
            <div className="space-y-3 text-xs">
              <div className="space-y-1">
                <label className="font-medium">Label</label>
                <Input
                  value={selectedNode.label}
                  onChange={(e) => updateSelectedNode({ label: e.target.value })}
                />
              </div>

              {selectedNode.type === 'voice_trigger' && (
                <div className="space-y-1">
                  <label className="font-medium">Trigger Phrase</label>
                  <Input
                    value={selectedNode.config.triggerPhrase ?? ''}
                    onChange={(e) =>
                      updateSelectedNode({
                        config: { ...selectedNode.config, triggerPhrase: e.target.value },
                      })
                    }
                    placeholder="e.g., Summarize my morning inbox"
                  />
                </div>
              )}

              {selectedNode.type === 'schedule_trigger' && (
                <div className="space-y-1">
                  <label className="font-medium">Cron Expression</label>
                  <Input
                    value={selectedNode.config.cronExpression ?? ''}
                    onChange={(e) =>
                      updateSelectedNode({
                        config: { ...selectedNode.config, cronExpression: e.target.value },
                      })
                    }
                    placeholder="0 9 * * 1-5"
                  />
                </div>
              )}

              {selectedNode.type === 'agent' && (
                <div className="space-y-1">
                  <label className="font-medium">Select Agent</label>
                  <Select
                    value={selectedNode.config.agentId ?? ''}
                    onChange={(e) =>
                      updateSelectedNode({
                        config: { ...selectedNode.config, agentId: e.target.value },
                      })
                    }
                  >
                    <option value="">Choose configured agent...</option>
                    {agents.map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.name} ({a.category})
                      </option>
                    ))}
                  </Select>
                </div>
              )}

              {selectedNode.type === 'mcp_tool' && (
                <div className="space-y-1">
                  <label className="font-medium">Select MCP Connector</label>
                  <Select
                    value={selectedNode.config.connectorId ?? ''}
                    onChange={(e) =>
                      updateSelectedNode({
                        config: { ...selectedNode.config, connectorId: e.target.value },
                      })
                    }
                  >
                    <option value="">Choose connector...</option>
                    {connectors.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </Select>
                </div>
              )}

              {selectedNode.type === 'condition' && (
                <div className="space-y-1">
                  <label className="font-medium">Condition Expression</label>
                  <Input
                    value={selectedNode.config.conditionExpression ?? ''}
                    onChange={(e) =>
                      updateSelectedNode({
                        config: { ...selectedNode.config, conditionExpression: e.target.value },
                      })
                    }
                    placeholder="result.status == 'ok'"
                  />
                </div>
              )}

              {selectedNode.type === 'human_approval' && (
                <div className="space-y-1">
                  <label className="font-medium">Approval Prompt</label>
                  <Input
                    value={selectedNode.config.approvalMessage ?? ''}
                    onChange={(e) =>
                      updateSelectedNode({
                        config: { ...selectedNode.config, approvalMessage: e.target.value },
                      })
                    }
                    placeholder="Confirm before proceeding"
                  />
                </div>
              )}

              <div className="flex flex-wrap gap-2 pt-2">
                <Button
                  variant={connectFromId === selectedNode.id ? 'default' : 'outline'}
                  size="sm"
                  onClick={() =>
                    setConnectFromId(connectFromId === selectedNode.id ? null : selectedNode.id)
                  }
                >
                  <Link2 className="h-3.5 w-3.5" />
                  {connectFromId === selectedNode.id ? 'Click target node...' : 'Connect'}
                </Button>
                <Button variant="outline" size="sm" onClick={deleteSelectedNode}>
                  <Trash2 className="h-3.5 w-3.5 text-rose-500" />
                  Remove
                </Button>
              </div>
            </div>
          )}
        </div>
      </div>

      <ConfirmDialog
        open={Boolean(deleteTargetId)}
        onClose={() => setDeleteTargetId(null)}
        onConfirm={() => {
          if (deleteTargetId) {
            deleteWorkflow(deleteTargetId);
            if (activeWorkflowId === deleteTargetId) startNewWorkflow();
          }
        }}
        title="Delete Workflow"
        description="Are you sure you want to delete this workflow?"
        confirmLabel="Delete"
      />
    </div>
  );
}
