import { useState } from 'react';
import { BookOpen, FolderKanban } from 'lucide-react';
import { useChatStore } from '../../features/chat/stores/useChatStore';
import { ProjectsPage } from '../../features/chat/pages/ProjectsPage';
import { useAppDataStore } from '../../stores/useAppDataStore';
import { cn } from '../../utils/cn';
import { KnowledgeBasePage } from '../KnowledgeBase/KnowledgeBasePage';

export type WorkspaceTab = 'projects' | 'knowledge';

export function WorkspacesPage({ initialTab = 'projects' }: { initialTab?: WorkspaceTab }) {
  const [tab, setTab] = useState<WorkspaceTab>(initialTab);
  const projectCount = useChatStore((s) => s.projects.length);
  const documentCount = useAppDataStore((s) => s.documents.length);

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 lg:px-8 space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Workspaces</h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            Manage project instructions and knowledge documents used by your assistant and agents.
          </p>
        </div>

        <div
          role="tablist"
          aria-label="Workspaces sections"
          className="grid w-full grid-cols-2 sm:inline-flex sm:w-auto rounded-xl border border-border bg-card/60 p-1"
        >
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'projects'}
            onClick={() => setTab('projects')}
            className={cn(
              'inline-flex items-center justify-center gap-2 rounded-lg px-3 py-1.5 text-xs sm:text-sm font-medium transition-colors whitespace-nowrap',
              tab === 'projects'
                ? 'bg-primary text-primary-foreground shadow-sm'
                : 'text-muted-foreground hover:text-foreground'
            )}
          >
            <FolderKanban className="h-4 w-4 shrink-0" />
            <span>Projects ({projectCount})</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'knowledge'}
            onClick={() => setTab('knowledge')}
            className={cn(
              'inline-flex items-center justify-center gap-2 rounded-lg px-3 py-1.5 text-xs sm:text-sm font-medium transition-colors whitespace-nowrap',
              tab === 'knowledge'
                ? 'bg-primary text-primary-foreground shadow-sm'
                : 'text-muted-foreground hover:text-foreground'
            )}
          >
            <BookOpen className="h-4 w-4 shrink-0" />
            <span>Knowledge Base ({documentCount})</span>
          </button>
        </div>
      </div>

      {tab === 'projects' ? <ProjectsPage embedded /> : <KnowledgeBasePage embedded />}
    </div>
  );
}
