import { useState, type FormEvent } from 'react';
import { FolderKanban, Plus, Trash2 } from 'lucide-react';
import { ConfirmDialog } from '../../../components/common/ConfirmDialog';
import { EmptyState } from '../../../components/common/EmptyState';
import { Badge } from '../../../components/ui/Badge';
import { Button } from '../../../components/ui/Button';
import { Dialog } from '../../../components/ui/Dialog';
import { Input, Textarea } from '../../../components/ui/FormControls';
import { useChatStore } from '../stores/useChatStore';
import type { ChatProject } from '../types/chat';

export function ProjectsPage({ embedded = false }: { embedded?: boolean }) {
  const { projects, createProject, deleteProject } = useChatStore();
  const [createOpen, setCreateOpen] = useState(false);
  const [name, setName] = useState('');
  const [instructions, setInstructions] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<ChatProject | null>(null);

  const handleCreate = (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    createProject(name, instructions);
    setName('');
    setInstructions('');
    setCreateOpen(false);
  };

  return (
    <div className={embedded ? 'space-y-6' : 'mx-auto max-w-5xl px-4 py-6 sm:px-6 lg:px-8 space-y-6'}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          {!embedded ? (
            <h1 className="text-2xl font-semibold tracking-tight">Projects</h1>
          ) : (
            <h2 className="text-base font-semibold tracking-tight">Projects</h2>
          )}
          <p className="text-sm text-muted-foreground mt-0.5">
            Organize related chats with shared project instructions, knowledge sources, and connectors.
          </p>
        </div>
        <Button size="sm" className="shrink-0" onClick={() => setCreateOpen(true)}>
          <Plus className="h-4 w-4" />
          New Project
        </Button>
      </div>

      {projects.length === 0 ? (
        <EmptyState
          icon={FolderKanban}
          title="No projects created"
          description="Group related conversations, instructions, and authorized connectors into reusable project workspaces."
          action={
            <Button onClick={() => setCreateOpen(true)}>
              <Plus className="h-4 w-4" />
              Create First Project
            </Button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {projects.map((p) => (
            <div
              key={p.id}
              className="rounded-2xl border border-border bg-card/60 p-5 flex flex-col justify-between gap-4"
            >
              <div className="space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <h2 className="text-base font-semibold truncate">{p.name}</h2>
                  <Badge variant="outline">{p.conversationIds.length} chats</Badge>
                </div>
                <p className="text-xs text-muted-foreground line-clamp-3">
                  {p.instructions || 'No custom project instructions.'}
                </p>
              </div>
              <div className="flex justify-end border-t border-border pt-3">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setDeleteTarget(p)}
                  aria-label={`Delete ${p.name}`}
                >
                  <Trash2 className="h-3.5 w-3.5 text-rose-500" />
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}

      <Dialog
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Create Project"
        maxWidthClass="max-w-md"
      >
        <form onSubmit={handleCreate} className="space-y-4 text-xs">
          <div className="space-y-1.5">
            <label className="font-medium">Project Name *</label>
            <Input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g., Production Incident Triage"
              required
            />
          </div>
          <div className="space-y-1.5">
            <label className="font-medium">Project Instructions</label>
            <Textarea
              value={instructions}
              onChange={(e) => setInstructions(e.target.value)}
              placeholder="Shared context or guidelines for all chats in this project..."
            />
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setCreateOpen(false)}>
              Cancel
            </Button>
            <Button type="submit">Create Project</Button>
          </div>
        </form>
      </Dialog>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) deleteProject(deleteTarget.id);
        }}
        title="Delete Project"
        description={`Delete project "${deleteTarget?.name}"?`}
        confirmLabel="Delete"
      />
    </div>
  );
}
