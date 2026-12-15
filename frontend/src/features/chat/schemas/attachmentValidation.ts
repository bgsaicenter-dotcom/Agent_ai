import { generateId } from '../../../utils/format';
import type { ChatAttachment } from '../types/chat';

const ALLOWED_EXTENSIONS = new Set([
  'pdf',
  'docx',
  'txt',
  'csv',
  'xlsx',
  'json',
  'md',
  'png',
  'jpg',
  'jpeg',
  'webp',
  'mp3',
  'wav',
  'webm',
  'ts',
  'tsx',
  'js',
  'jsx',
  'py',
]);

const MAX_FILE_SIZE_BYTES = 25 * 1024 * 1024; // 25 MB

export function validateChatAttachment(file: File): {
  valid: boolean;
  attachment?: ChatAttachment;
  error?: string;
} {
  const ext = file.name.split('.').pop()?.toLowerCase() ?? '';
  if (!ALLOWED_EXTENSIONS.has(ext)) {
    return {
      valid: false,
      error: `Unsupported file type ".${ext || 'unknown'}". Allowed: PDF, DOCX, TXT, CSV, XLSX, JSON, MD, PNG, JPG, audio, and code files.`,
    };
  }
  if (file.size > MAX_FILE_SIZE_BYTES) {
    return {
      valid: false,
      error: `"${file.name}" exceeds the 25 MB maximum file size limit.`,
    };
  }

  const isImage = ext === 'png' || ext === 'jpg' || ext === 'jpeg' || ext === 'webp';
  const previewUrl =
    isImage && typeof URL !== 'undefined' && typeof URL.createObjectURL === 'function'
      ? URL.createObjectURL(file)
      : undefined;

  return {
    valid: true,
    attachment: {
      id: generateId('att'),
      name: file.name,
      mimeType: file.type || 'application/octet-stream',
      sizeBytes: file.size,
      extension: ext,
      status: 'staged',
      previewUrl,
    },
  };
}
