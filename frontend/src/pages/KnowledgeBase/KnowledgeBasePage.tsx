import { useRef, useState, type DragEvent } from 'react';
import {
  BookOpen,
  Eye,
  FileText,
  Search,
  Trash2,
  UploadCloud,
} from 'lucide-react';
import { BackendNotice } from '../../components/common/BackendNotice';
import { ConfirmDialog } from '../../components/common/ConfirmDialog';
import { EmptyState } from '../../components/common/EmptyState';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Dialog } from '../../components/ui/Dialog';
import { Input, Select } from '../../components/ui/FormControls';
import { Switch } from '../../components/ui/Switch';
import { useAppDataStore } from '../../stores/useAppDataStore';
import type {
  KnowledgeCategory,
  KnowledgeDocument,
  KnowledgeFileFormat,
} from '../../types/knowledge';
import { formatBytes } from '../../utils/format';

const ACCEPTED_EXTENSIONS: Record<string, KnowledgeFileFormat> = {
  pdf: 'pdf',
  docx: 'docx',
  txt: 'txt',
  csv: 'csv',
  xlsx: 'xlsx',
  md: 'md',
};

const CATEGORIES: KnowledgeCategory[] = [
  'general',
  'documentation',
  'policies',
  'engineering',
  'operations',
];

export function KnowledgeBasePage({ embedded = false }: { embedded?: boolean }) {
  const {
    documents,
    addDocument,
    updateDocumentCategory,
    toggleDocumentAccess,
    deleteDocument,
  } = useAppDataStore();

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [uploadCategory, setUploadCategory] = useState<KnowledgeCategory>('documentation');
  const [previewDoc, setPreviewDoc] = useState<KnowledgeDocument | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<KnowledgeDocument | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const handleFiles = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setUploadError(null);

    for (const file of Array.from(files)) {
      const ext = file.name.split('.').pop()?.toLowerCase() ?? '';
      const format = ACCEPTED_EXTENSIONS[ext];
      if (!format) {
        setUploadError(
          `Unsupported file "${file.name}". Allowed formats: PDF, DOCX, TXT, CSV, XLSX, MD.`
        );
        continue;
      }

      let previewText: string | undefined;
      if (format === 'txt' || format === 'md' || format === 'csv') {
        try {
          const text = await file.text();
          previewText = text.slice(0, 8000);
        } catch {
          previewText = undefined;
        }
      }

      addDocument({
        name: file.name,
        format,
        sizeBytes: file.size,
        category: uploadCategory,
        agentAccessible: true,
        previewText,
        sourceName: 'Local Upload Staging',
      });
    }
  };

  const onDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    void handleFiles(e.dataTransfer.files);
  };

  const filtered = documents.filter((d) => {
    if (categoryFilter !== 'all' && d.category !== categoryFilter) return false;
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return d.name.toLowerCase().includes(q);
  });

  return (
    <div className={embedded ? 'space-y-6' : 'mx-auto max-w-6xl px-4 py-6 sm:px-6 lg:px-8 space-y-6'}>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          {!embedded ? (
            <h1 className="text-2xl font-semibold tracking-tight">Knowledge Base</h1>
          ) : (
            <h2 className="text-base font-semibold tracking-tight">Knowledge Documents</h2>
          )}
          <p className="text-sm text-muted-foreground mt-0.5">
            Stage documents for future RAG indexing and control agent access permissions.
          </p>
        </div>
        <div className="flex items-center justify-between sm:justify-end gap-2 shrink-0">
          <Select
            aria-label="Default upload category"
            value={uploadCategory}
            onChange={(e) => setUploadCategory(e.target.value as KnowledgeCategory)}
            className="w-40"
          >
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c.charAt(0).toUpperCase() + c.slice(1)}
              </option>
            ))}
          </Select>
          <Button onClick={() => fileInputRef.current?.click()}>
            <UploadCloud className="h-4 w-4" />
            Upload Files
          </Button>
        </div>
      </div>

      <BackendNotice message="Files are staged locally in the browser for preview and access configuration. Embeddings, chunking, and vector indexing execute on the backend RAG service." />

      {/* Drag & Drop Zone */}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={onDrop}
        onClick={() => fileInputRef.current?.click()}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') fileInputRef.current?.click();
        }}
        aria-label="Drag and drop files to upload"
        className={`cursor-pointer rounded-2xl border-2 border-dashed p-8 text-center transition-colors ${
          isDragging
            ? 'border-primary bg-primary/5'
            : 'border-border bg-card/40 hover:bg-accent/30'
        }`}
      >
        <input
          ref={fileInputRef}
          type="file"
          multiple
          accept=".pdf,.docx,.txt,.csv,.xlsx,.md"
          className="hidden"
          onChange={(e) => {
            void handleFiles(e.target.files);
            e.target.value = '';
          }}
        />
        <UploadCloud className="mx-auto h-8 w-8 text-muted-foreground mb-2" />
        <p className="text-sm font-medium">Drag and drop documents here, or click to browse</p>
        <p className="text-xs text-muted-foreground mt-1">
          Supported formats: PDF, DOCX, TXT, CSV, XLSX, Markdown
        </p>
      </div>

      {uploadError && (
        <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-2.5 text-xs text-rose-500">
          {uploadError}
        </div>
      )}

      {/* Search & Category Filter */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[200px] max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search documents..."
            aria-label="Search documents"
            className="pl-9"
          />
        </div>
        <Select
          aria-label="Filter by category"
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          className="w-44"
        >
          <option value="all">All Categories</option>
          {CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {c.charAt(0).toUpperCase() + c.slice(1)}
            </option>
          ))}
        </Select>
      </div>

      {/* Documents List */}
      {filtered.length === 0 ? (
        <EmptyState
          icon={BookOpen}
          title="No knowledge documents"
          description="Upload PDF, DOCX, TXT, CSV, XLSX, or Markdown files to stage them for your agents."
        />
      ) : (
        <div className="space-y-2.5">
          {filtered.map((doc) => (
            <div
              key={doc.id}
              className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-2xl border border-border bg-card/60 p-4"
            >
              <div className="flex items-start gap-3 min-w-0">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-muted text-muted-foreground">
                  <FileText className="h-5 w-5" />
                </div>
                <div className="min-w-0 space-y-1">
                  <p className="text-sm font-medium truncate">{doc.name}</p>
                  <div className="flex flex-wrap items-center gap-1.5 text-xs">
                    <Badge variant="outline">{doc.format.toUpperCase()}</Badge>
                    <span className="text-muted-foreground">{formatBytes(doc.sizeBytes)}</span>
                    <Badge variant="warning">Awaiting Backend RAG</Badge>
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <Select
                  aria-label={`Category for ${doc.name}`}
                  value={doc.category}
                  onChange={(e) =>
                    updateDocumentCategory(doc.id, e.target.value as KnowledgeCategory)
                  }
                  className="h-8 text-xs w-32"
                >
                  {CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </Select>

                <label className="flex items-center gap-2 text-xs text-muted-foreground">
                  <span>Agent Access</span>
                  <Switch
                    checked={doc.agentAccessible}
                    onCheckedChange={() => toggleDocumentAccess(doc.id)}
                  />
                </label>

                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setPreviewDoc(doc)}
                  aria-label={`Preview ${doc.name}`}
                >
                  <Eye className="h-4 w-4" />
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setDeleteTarget(doc)}
                  aria-label={`Delete ${doc.name}`}
                >
                  <Trash2 className="h-4 w-4 text-rose-500" />
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Preview Dialog */}
      <Dialog
        open={Boolean(previewDoc)}
        onClose={() => setPreviewDoc(null)}
        title={previewDoc?.name ?? 'Document Preview'}
        description={
          previewDoc
            ? `${previewDoc.format.toUpperCase()} · ${formatBytes(previewDoc.sizeBytes)} · ${previewDoc.sourceName}`
            : undefined
        }
        maxWidthClass="max-w-2xl"
      >
        {previewDoc && (
          <div className="space-y-3">
            {previewDoc.previewText ? (
              <pre className="max-h-96 overflow-auto rounded-xl border border-border bg-muted/40 p-4 font-mono text-xs whitespace-pre-wrap">
                {previewDoc.previewText}
              </pre>
            ) : (
              <div className="rounded-xl border border-border bg-muted/40 p-6 text-center text-xs text-muted-foreground">
                Binary {previewDoc.format.toUpperCase()} preview is rendered on the backend after
                upload. File metadata is staged and ready for RAG ingestion.
              </div>
            )}
          </div>
        )}
      </Dialog>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) deleteDocument(deleteTarget.id);
        }}
        title="Delete Document"
        description={`Remove "${deleteTarget?.name}" from the Knowledge Base?`}
        confirmLabel="Delete"
      />
    </div>
  );
}
