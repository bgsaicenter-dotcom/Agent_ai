import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Bot, Edit2, Eye, Plug, Plus, Shield, Trash2 } from 'lucide-react';
import { AgentFormDialog } from '../../components/agents/AgentFormDialog';
import { AGENT_CATEGORIES, type AgentConfig } from '../../types/agent';
import { HarnessPanel } from '../../components/agents/HarnessPanel';
import { BackendNotice } from '../../components/common/BackendNotice';
import { ConfirmDialog } from '../../components/common/ConfirmDialog';
import { EmptyState } from '../../components/common/EmptyState';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Dialog } from '../../components/ui/Dialog';
import { Switch } from '../../components/ui/Switch';
import { useMultiAgentMcp } from '../../hooks/useMultiAgentMcp';
import { useAppDataStore } from '../../stores/useAppDataStore';

export function AgentsPage() {
  const { agents, createAgent, updateAgent, deleteAgent, toggleAgentEnabled } = useAppDataStore();
  const { activeConnections, totalTools, isBackendSynced } = useMultiAgentMcp();
  const [activeTab, setActiveTab] = useState<'agents' | 'harness'>('agents');
  const [formOpen, setFormOpen] = useState(false);
  const [editingAgent, setEditingAgent] = useState<AgentConfig | null>(null);
  const [viewingAgent, setViewingAgent] = useState<AgentConfig | null>(null);
  const [deletingAgent, setDeletingAgent] = useState<AgentConfig | null>(null);

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 lg:px-8 space-y-6">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <h1 className="text-2xl font-semibold tracking-tight">Agent Management</h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            Configure specialized AI agents, tool permissions, and Harness Engineering controls.
          </p>
        </div>
        {activeTab === 'agents' && (
          <Button
            size="sm"
            className="shrink-0"
            onClick={() => {
              setEditingAgent(null);
              setFormOpen(true);
            }}
          >
            <Plus className="h-4 w-4" />
            New Agent
          </Button>
        )}
      </div>

      {/* Sub-navigation Tabs */}
      <div className="flex items-center gap-2 border-b border-border pb-2">
        <button
          type="button"
          onClick={() => setActiveTab('agents')}
          className={`inline-flex items-center gap-2 rounded-lg px-3 py-1.5 text-sm font-medium transition-colors ${
            activeTab === 'agents'
              ? 'bg-primary/10 text-primary'
              : 'text-muted-foreground hover:bg-accent hover:text-foreground'
          }`}
        >
          <Bot className="h-4 w-4" />
          Agents ({agents.length})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('harness')}
          className={`inline-flex items-center gap-2 rounded-lg px-3 py-1.5 text-sm font-medium transition-colors ${
            activeTab === 'harness'
              ? 'bg-primary/10 text-primary'
              : 'text-muted-foreground hover:bg-accent hover:text-foreground'
          }`}
        >
          <Shield className="h-4 w-4" />
          Harness Engineering
        </button>
      </div>

      {activeTab === 'harness' ? (
        <HarnessPanel />
      ) : (
        <>
          <BackendNotice message="Agent configurations are managed locally in the UI and ready to sync with your LangGraph / FastAPI backend." />

          <div className="rounded-xl border border-border bg-card/60 px-3.5 py-3 text-xs space-y-2.5 sm:space-y-0 sm:flex sm:items-center sm:justify-between sm:gap-3">
            <div className="flex items-center justify-between gap-2 sm:justify-start">
              <div className="flex items-center gap-2 min-w-0">
                <Plug className="h-4 w-4 text-primary shrink-0" />
                <span className="font-medium text-foreground truncate">
                  Shared MCP Connection Manager
                </span>
              </div>
              <Link to="/connectors" className="sm:hidden shrink-0">
                <Button variant="outline" size="sm">
                  Manage
                </Button>
              </Link>
            </div>
            <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
              <Badge variant={activeConnections.length > 0 ? 'success' : 'secondary'}>
                {activeConnections.length} Shared Connections
              </Badge>
              <Badge variant="outline">{totalTools} Discovered Tools</Badge>
              <Badge variant="outline">
                {isBackendSynced ? 'Registry Synced' : 'Local Registry'}
              </Badge>
              <Link to="/connectors" className="hidden sm:inline-flex shrink-0 ml-1">
                <Button variant="outline" size="sm">
                  Manage Shared Connectors
                </Button>
              </Link>
            </div>
          </div>

          {agents.length === 0 ? (
            <EmptyState
              icon={Bot}
              title="No agents configured"
              description="Create a Supervisor, Planning, Research, Coding, Database, Testing, Evaluation, or Custom agent to define its instructions and MCP tools."
              action={
                <Button
                  onClick={() => {
                    setEditingAgent(null);
                    setFormOpen(true);
                  }}
                >
                  <Plus className="h-4 w-4" />
                  Create First Agent
                </Button>
              }
            />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {agents.map((agent) => {
                const catLabel =
                  AGENT_CATEGORIES.find((c) => c.value === agent.category)?.label ?? agent.category;
                return (
                  <div
                    key={agent.id}
                    className="rounded-2xl border border-border bg-card/60 p-5 flex flex-col justify-between gap-4"
                  >
                    <div className="space-y-2">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <h2 className="text-base font-semibold truncate">{agent.name}</h2>
                          <div className="flex flex-wrap items-center gap-1.5 mt-1">
                            <Badge variant="default">{catLabel}</Badge>
                            <Badge variant="outline">{agent.model}</Badge>
                          </div>
                        </div>
                        <Switch
                          checked={agent.enabled}
                          onCheckedChange={() => toggleAgentEnabled(agent.id)}
                          ariaLabel={`Toggle ${agent.name}`}
                        />
                      </div>
                      <p className="text-xs text-muted-foreground line-clamp-2">
                        {agent.description || 'No description provided.'}
                      </p>
                      <div className="flex flex-wrap gap-3 pt-1 text-[11px] text-muted-foreground">
                        <span>Tools: {agent.assignedMcpTools.length}</span>
                        <span>Max steps: {agent.maxExecutionSteps}</span>
                        <span>Timeout: {agent.timeoutSeconds}s</span>
                      </div>
                    </div>

                    <div className="flex items-center justify-end gap-1.5 border-t border-border pt-3">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setViewingAgent(agent)}
                        aria-label={`View ${agent.name}`}
                      >
                        <Eye className="h-3.5 w-3.5" />
                        View
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => {
                          setEditingAgent(agent);
                          setFormOpen(true);
                        }}
                        aria-label={`Edit ${agent.name}`}
                      >
                        <Edit2 className="h-3.5 w-3.5" />
                        Edit
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setDeletingAgent(agent)}
                        aria-label={`Delete ${agent.name}`}
                      >
                        <Trash2 className="h-3.5 w-3.5 text-rose-500" />
                      </Button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </>
      )}

      <AgentFormDialog
        key={`${editingAgent?.id ?? 'new'}_${formOpen ? 'open' : 'closed'}`}
        open={formOpen}
        onClose={() => setFormOpen(false)}
        editingAgent={editingAgent}
        onSave={(data) => {
          if (editingAgent) {
            updateAgent(editingAgent.id, data);
          } else {
            createAgent(data);
          }
        }}
      />

      {/* View Agent Details Dialog */}
      <Dialog
        open={Boolean(viewingAgent)}
        onClose={() => setViewingAgent(null)}
        title={viewingAgent?.name ?? 'Agent Details'}
        description={viewingAgent?.description}
      >
        {viewingAgent && (
          <div className="space-y-4 text-xs">
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-xl bg-muted/40 p-3">
                <span className="text-muted-foreground block">Category</span>
                <span className="font-medium mt-0.5 block">{viewingAgent.category}</span>
              </div>
              <div className="rounded-xl bg-muted/40 p-3">
                <span className="text-muted-foreground block">Model</span>
                <span className="font-medium mt-0.5 block">{viewingAgent.model}</span>
              </div>
            </div>
            <div className="rounded-xl bg-muted/40 p-3 space-y-1">
              <span className="text-muted-foreground block">System Instructions</span>
              <p className="whitespace-pre-wrap text-foreground">
                {viewingAgent.systemInstructions || 'None specified.'}
              </p>
            </div>
            <div className="rounded-xl bg-muted/40 p-3 space-y-1">
              <span className="text-muted-foreground block">Assigned MCP Tools</span>
              <div className="flex flex-wrap gap-1.5 pt-1">
                {viewingAgent.assignedMcpTools.length === 0 ? (
                  <span className="text-muted-foreground">None</span>
                ) : (
                  viewingAgent.assignedMcpTools.map((t) => (
                    <Badge key={t} variant="outline" className="font-mono">
                      {t}
                    </Badge>
                  ))
                )}
              </div>
            </div>
          </div>
        )}
      </Dialog>

      <ConfirmDialog
        open={Boolean(deletingAgent)}
        onClose={() => setDeletingAgent(null)}
        onConfirm={() => {
          if (deletingAgent) deleteAgent(deletingAgent.id);
        }}
        title="Delete Agent"
        description={`Delete agent configuration "${deletingAgent?.name}"?`}
        confirmLabel="Delete"
      />
    </div>
  );
}
