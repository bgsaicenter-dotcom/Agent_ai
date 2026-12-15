export interface DynamicModelInfo {
  id: string;
  name: string;
  provider: string;
  available: boolean;
  capabilities: {
    reasoning?: boolean;
    toolCalling?: boolean;
    multilingual?: boolean;
    vision?: boolean;
    streaming?: boolean;
  };
  contextWindow?: number;
}

export interface ChatAttachment {
  id: string;
  name: string;
  mimeType: string;
  sizeBytes: number;
  extension: string;
  status: 'staged' | 'uploading' | 'ready' | 'awaiting_backend' | 'error';
  progress?: number;
  previewUrl?: string;
  knowledgeDocId?: string;
}

export interface ChatToolActivity {
  id: string;
  connectorSlug: string;
  connectorName: string;
  actionDescription: string;
  status: 'pending' | 'running' | 'completed' | 'failed' | 'cancelled';
  durationMs?: number;
  resultSummary?: string;
  technicalDetails?: string;
}

export interface ChatProject {
  id: string;
  name: string;
  instructions: string;
  conversationIds: string[];
  knowledgeDocIds: string[];
  connectorSlugs: string[];
  defaultAgentId?: string;
  archived: boolean;
  createdAt: string;
  updatedAt: string;
}

export type AgentExecutionStage =
  | 'idle'
  | 'understanding_request'
  | 'searching_connectors'
  | 'retrieving_info'
  | 'executing_action'
  | 'waiting_for_approval'
  | 'validating_result'
  | 'completed'
  | 'failed';

export interface ChatPreviewItem {
  id: string;
  title: string;
  kind: 'command' | 'code' | 'document' | 'execution';
  language?: string;
  content: string;
  status?: string;
  attachments?: string[];
  connectors?: string[];
  timestamp: string;
}
