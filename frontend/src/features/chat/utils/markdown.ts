export interface MarkdownBlock {
  type: 'text' | 'code';
  content: string;
  language?: string;
}

/**
 * Splits safe Markdown text into prose and fenced code blocks without executing HTML.
 */
export function parseSafeMarkdownBlocks(input: string): MarkdownBlock[] {
  const blocks: MarkdownBlock[] = [];
  const regex = /```([a-zA-Z0-9_-]*)\n([\s\S]*?)```/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = regex.exec(input)) !== null) {
    if (match.index > lastIndex) {
      const textPart = input.slice(lastIndex, match.index).trim();
      if (textPart) blocks.push({ type: 'text', content: textPart });
    }
    blocks.push({
      type: 'code',
      language: match[1] || 'plaintext',
      content: match[2].replace(/\n$/, ''),
    });
    lastIndex = regex.lastIndex;
  }

  if (lastIndex < input.length) {
    const tail = input.slice(lastIndex).trim();
    if (tail) blocks.push({ type: 'text', content: tail });
  }

  if (blocks.length === 0 && input.trim()) {
    blocks.push({ type: 'text', content: input });
  }

  return blocks;
}
