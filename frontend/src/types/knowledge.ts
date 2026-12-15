export type KnowledgeFileFormat = 'pdf' | 'docx' | 'txt' | 'csv' | 'xlsx' | 'md';

export type KnowledgeProcessingStatus =
  | 'awaiting_backend_indexing'
  | 'queued'
  | 'indexed'
  | 'failed';

export type KnowledgeCategory =
  | 'documentation'
  | 'policies'
  | 'engineering'
  | 'operations'
  | 'general';

export interface KnowledgeDocument {
  id: string;
  name: string;
  format: KnowledgeFileFormat;
  sizeBytes: number;
  category: KnowledgeCategory;
  status: KnowledgeProcessingStatus;
  agentAccessible: boolean;
  uploadedAt: string;
  /** Local text preview if readable in browser (TXT/MD/CSV); binary files show metadata only */
  previewText?: string;
  sourceName: string;
}
