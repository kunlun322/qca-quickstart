/**
 * 将 API 返回的 content 块数组解析为纯文本。
 *
 * Qoder API 事件中的 content 字段可能是：
 * - string（直接返回）
 * - Array<{ type: 'text', text: string } | { type: 'file', file_id: string } | ...>
 * - undefined / null
 */
export function parseContent(content: unknown): string {
  if (!content) return '';
  if (typeof content === 'string') return content;
  if (Array.isArray(content)) {
    return content
      .filter((block: any) => block.type === 'text')
      .map((block: any) => block.text || '')
      .join('');
  }
  return String(content);
}

export interface FileBlock {
  file_id: string;
  filename?: string;
}

export interface ParsedContent {
  text: string;
  files: FileBlock[];
}

/**
 * 解析 content blocks，同时提取文本和文件块。
 */
export function parseContentBlocks(content: unknown): ParsedContent {
  if (!content) return { text: '', files: [] };
  if (typeof content === 'string') return { text: content, files: [] };
  if (Array.isArray(content)) {
    const text = content
      .filter((b: any) => b.type === 'text')
      .map((b: any) => b.text || '')
      .join('');
    const files = content
      .filter((b: any) => b.type === 'file' && b.file_id)
      .map((b: any) => ({ file_id: b.file_id, filename: b.filename || b.name }));
    return { text, files };
  }
  return { text: String(content), files: [] };
}
