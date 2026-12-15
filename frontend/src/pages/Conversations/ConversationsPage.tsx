import { useMemo, useState } from 'react';
import {
  Archive,
  ArchiveRestore,
  Check,
  Copy,
  Download,
  Edit2,
  MessageSquare,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import { BackendNotice } from '../../components/common/BackendNotice';
import { ConfirmDialog } from '../../components/common/ConfirmDialog';
import { EmptyState } from '../../components/common/EmptyState';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Dialog } from '../../components/ui/Dialog';
import { Input } from '../../components/ui/FormControls';
import { useAppDataStore } from '../../stores/useAppDataStore';
import { useAssistantStore } from '../../stores/useAssistantStore';
import type { Conversation } from '../../types/conversation';
import { formatRelativeDateGroup, formatTime } from '../../utils/format';

export function ConversationsPage() {
  const {
    conversations,
    createConversation,
    renameConversation,
    toggleArchiveConversation,
    deleteConversation,
  } = useAppDataStore();
  const { selectedModel, selectedLanguage, setActiveConversationId } = useAssistantStore();

  const [search, setSearch] = useState('');
  const [showArchived, setShowArchived] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(conversations[0]?.id ?? null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Conversation | null>(null);
  const [renameTarget, setRenameTarget] = useState<Conversation | null>(null);
  const [renameDraft, setRenameDraft] = useState('');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return conversations.filter((c) => {
      if (c.archived !== showArchived) return false;
      if (!q) return true;
      return (
        c.title.toLowerCase().includes(q) ||
        c.messages.some((m) => m.content.toLowerCase().includes(q))
      );
    });
  }, [conversations, search, showArchived]);

  const grouped = useMemo(() => {
    const map = new Map<string, Conversation[]>();
    for (const conv of filtered) {
      const group = formatRelativeDateGroup(conv.updatedAt);
      const list = map.get(group) ?? [];
      list.push(conv);
      map.set(group, list);
    }
    return Array.from(map.entries());
  }, [filtered]);

  const selected = conversations.find((c) => c.id === selectedId) ?? filtered[0] ?? null;

  const handleNew = () => {
    const conv = createConversation(selectedModel, selectedLanguage);
    setSelectedId(conv.id);
    setActiveConversationId(conv.id);
  };

  const handleCopy = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 1500);
    } catch {
      // Clipboard API may be restricted in non-HTTPS contexts
    }
  };

  const handleExport = (conv: Conversation, format: 'json' | 'md') => {
    const content =
      format === 'json'
        ? JSON.stringify(conv, null, 2)
        : `# ${conv.title}\n\nModel: ${conv.model} | Language: ${conv.language}\n\n` +
          conv.messages
            .map((m) => `### ${m.role.toUpperCase()} (${formatTime(m.timestamp)})\n${m.content}`)
            .join('\n\n');

    const blob = new Blob([content], {
      type: format === 'json' ? 'application/json' : 'text/markdown',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${conv.title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.${format}`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 lg:px-8 space-y-6">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <h1 className="text-2xl font-semibold tracking-tight">Conversations</h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            Search, inspect, rename, archive, and export voice or text sessions.
          </p>
        </div>
        <Button size="sm" className="shrink-0" onClick={handleNew}>
          <Plus className="h-4 w-4" />
          <span className="sm:hidden">New</span>
          <span className="hidden sm:inline">New Conversation</span>
        </Button>
      </div>

      <BackendNotice message="Showing locally created sessions. Remote conversation history will sync automatically when connected to the FastAPI + PostgreSQL backend." />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Conversation List */}
        <div className="lg:col-span-4 space-y-3">
          <div className="flex items-center gap-2">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search conversations..."
                aria-label="Search conversations"
                className="pl-9"
              />
            </div>
            <Button
              variant={showArchived ? 'secondary' : 'outline'}
              size="sm"
              onClick={() => setShowArchived((v) => !v)}
            >
              {showArchived ? 'Archived' : 'Active'}
            </Button>
          </div>

          {grouped.length === 0 ? (
            <EmptyState
              icon={MessageSquare}
              title={showArchived ? 'No archived conversations' : 'No conversations yet'}
              description={
                showArchived
                  ? 'Archived sessions will appear here.'
                  : 'Start a new conversation here or from the Voice Assistant.'
              }
            />
          ) : (
            <div className="space-y-4">
              {grouped.map(([groupLabel, items]) => (
                <div key={groupLabel} className="space-y-1.5">
                  <h2 className="px-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    {groupLabel}
                  </h2>
                  {items.map((conv) => (
                    <button
                      key={conv.id}
                      type="button"
                      onClick={() => setSelectedId(conv.id)}
                      className={`w-full rounded-xl border p-3 text-left transition-colors ${
                        selected?.id === conv.id
                          ? 'border-primary/50 bg-primary/5'
                          : 'border-border bg-card/50 hover:bg-accent/50'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-medium truncate">{conv.title}</span>
                        <span className="font-mono text-[11px] text-muted-foreground shrink-0">
                          {formatTime(conv.updatedAt)}
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-muted-foreground truncate">
                        {conv.messages.length > 0
                          ? conv.messages[conv.messages.length - 1].content
                          : 'Empty session'}
                      </p>
                    </button>
                  ))}
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Conversation Detail */}
        <div className="lg:col-span-8">
          {!selected ? (
            <EmptyState
              icon={MessageSquare}
              title="Select a conversation"
              description="Choose a conversation from the list to view messages, tool results, and export options."
              className="h-full min-h-[340px]"
            />
          ) : (
            <div className="rounded-2xl border border-border bg-card/60 flex flex-col min-h-[420px]">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border p-4">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <h2 className="text-base font-semibold truncate">{selected.title}</h2>
                    <Badge variant="outline">{selected.source}</Badge>
                  </div>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    {selected.model} · {selected.language} · {selected.messages.length} messages
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setRenameTarget(selected);
                      setRenameDraft(selected.title);
                    }}
                    aria-label="Rename conversation"
                  >
                    <Edit2 className="h-3.5 w-3.5" />
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => toggleArchiveConversation(selected.id)}
                    aria-label={selected.archived ? 'Unarchive conversation' : 'Archive conversation'}
                  >
                    {selected.archived ? (
                      <ArchiveRestore className="h-3.5 w-3.5" />
                    ) : (
                      <Archive className="h-3.5 w-3.5" />
                    )}
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleExport(selected, 'md')}
                    aria-label="Export Markdown"
                  >
                    <Download className="h-3.5 w-3.5" />
                    MD
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleExport(selected, 'json')}
                    aria-label="Export JSON"
                  >
                    JSON
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setDeleteTarget(selected)}
                    aria-label="Delete conversation"
                  >
                    <Trash2 className="h-3.5 w-3.5 text-rose-500" />
                  </Button>
                </div>
              </div>

              <div className="flex-1 overflow-y-auto p-4 space-y-3">
                {selected.messages.length === 0 ? (
                  <p className="text-center text-xs text-muted-foreground py-12">
                    No messages recorded in this session yet.
                  </p>
                ) : (
                  selected.messages.map((msg) => (
                    <div
                      key={msg.id}
                      className="rounded-xl border border-border/70 bg-background/70 p-3.5 text-sm space-y-1.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <Badge variant={msg.role === 'user' ? 'default' : 'secondary'}>
                            {msg.role}
                          </Badge>
                          <span className="text-xs text-muted-foreground">{msg.inputMode}</span>
                          {msg.toolName && (
                            <span className="font-mono text-xs text-primary">{msg.toolName}</span>
                          )}
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-[11px] text-muted-foreground">
                            {formatTime(msg.timestamp)}
                          </span>
                          <button
                            type="button"
                            onClick={() => handleCopy(msg.id, msg.content)}
                            aria-label="Copy message"
                            className="rounded p-1 text-muted-foreground hover:bg-accent hover:text-foreground"
                          >
                            {copiedId === msg.id ? (
                              <Check className="h-3.5 w-3.5 text-emerald-500" />
                            ) : (
                              <Copy className="h-3.5 w-3.5" />
                            )}
                          </button>
                        </div>
                      </div>
                      <p className="whitespace-pre-wrap text-sm leading-relaxed">{msg.content}</p>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Rename Dialog */}
      <Dialog
        open={Boolean(renameTarget)}
        onClose={() => setRenameTarget(null)}
        title="Rename Conversation"
        maxWidthClass="max-w-md"
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (renameTarget && renameDraft.trim()) {
              renameConversation(renameTarget.id, renameDraft.trim());
              setRenameTarget(null);
            }
          }}
          className="space-y-4"
        >
          <Input
            value={renameDraft}
            onChange={(e) => setRenameDraft(e.target.value)}
            placeholder="Conversation title"
            required
          />
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setRenameTarget(null)}>
              Cancel
            </Button>
            <Button type="submit" disabled={!renameDraft.trim()}>
              Save Title
            </Button>
          </div>
        </form>
      </Dialog>

      {/* Delete Confirmation */}
      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) {
            deleteConversation(deleteTarget.id);
            if (selectedId === deleteTarget.id) setSelectedId(null);
          }
        }}
        title="Delete Conversation"
        description={`Are you sure you want to permanently delete "${deleteTarget?.title}"?`}
        confirmLabel="Delete"
      />
    </div>
  );
}
