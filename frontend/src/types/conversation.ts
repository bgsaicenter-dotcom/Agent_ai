import type { TranscriptEntry } from './assistant';

export interface Conversation {
  id: string;
  title: string;
  createdAt: string;
  updatedAt: string;
  archived: boolean;
  model: string;
  language: string;
  messages: TranscriptEntry[];
  source: 'local' | 'backend';
}
