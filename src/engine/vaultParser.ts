import { KnowledgeDocument, SourceType } from './types';

export interface RawVaultFile {
  relativePath: string;
  content: string;
  lastModifiedMs: number;
}

export interface ParsedFrontmatter {
  title?: string;
  tags: string[];
  date?: string;
  source?: SourceType;
  url?: string;
  body: string;
}

const VALID_SOURCES = new Set<SourceType>([
  'my_notes',
  'government',
  'news',
  'social_media',
]);

function slugifyHeading(heading: string): string {
  const slug = heading
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-')
    .slice(0, 48);
  return slug || 'sec-1';
}

function formatDateFromMs(ms: number): string {
  const date = new Date(Number.isFinite(ms) && ms > 0 ? ms : Date.now());
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, '0');
  const d = String(date.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function normalizeTag(raw: string): string {
  return raw
    .trim()
    .replace(/^#/, '')
    .replace(/^['"]|['"]$/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9_\-/]+/g, '_')
    .replace(/^_+|_+$/g, '');
}

/**
 * Parses YAML frontmatter block (`--- ... ---`) at the start of a Markdown note.
 */
export function parseMarkdownFrontmatter(content: string): ParsedFrontmatter {
  const normalized = content.replace(/\r\n/g, '\n');
  const match = normalized.match(/^---\n([\s\S]*?)\n---\n?([\s\S]*)$/);

  if (!match) {
    return { tags: [], body: normalized };
  }

  const yamlBlock = match[1];
  const body = match[2];
  const result: ParsedFrontmatter = { tags: [], body };

  const lines = yamlBlock.split('\n');
  let inTagsList = false;

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;

    if (inTagsList) {
      if (line.startsWith('- ')) {
        const tag = normalizeTag(line.slice(2));
        if (tag) result.tags.push(tag);
        continue;
      } else {
        inTagsList = false;
      }
    }

    const kvMatch = line.match(/^([a-zA-Z0-9_-]+)\s*:\s*(.*)$/);
    if (!kvMatch) continue;

    const key = kvMatch[1].toLowerCase();
    const rawVal = kvMatch[2].trim();
    const unquoted = rawVal.replace(/^['"]|['"]$/g, '');

    if (key === 'title' && unquoted) {
      result.title = unquoted;
    } else if ((key === 'date' || key === 'updated' || key === 'modified') && /^\d{4}-\d{2}-\d{2}/.test(unquoted)) {
      result.date = unquoted.slice(0, 10);
    } else if (key === 'url' && unquoted) {
      result.url = unquoted;
    } else if (key === 'source' && VALID_SOURCES.has(unquoted as SourceType)) {
      result.source = unquoted as SourceType;
    } else if (key === 'tags') {
      if (!rawVal) {
        inTagsList = true;
      } else if (rawVal.startsWith('[') && rawVal.endsWith(']')) {
        const items = rawVal
          .slice(1, -1)
          .split(',')
          .map(normalizeTag)
          .filter(Boolean);
        result.tags.push(...items);
      } else {
        const items = rawVal
          .split(/[,\s]+/)
          .map(normalizeTag)
          .filter(Boolean);
        result.tags.push(...items);
      }
    }
  }

  return result;
}

/**
 * Extracts inline Obsidian/Markdown #tags (ignoring headings and code blocks).
 */
export function extractInlineTags(markdownBody: string): string[] {
  const withoutCode = markdownBody
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/`[^`]*`/g, ' ');

  const found = new Set<string>();
  const regex = /(?:^|[\s(])#([a-zA-Z][a-zA-Z0-9_\-/]{1,39})/g;
  let m: RegExpExecArray | null;
  while ((m = regex.exec(withoutCode)) !== null) {
    const tag = normalizeTag(m[1]);
    if (tag) found.add(tag);
  }
  return Array.from(found);
}

function stripMarkdownSyntax(text: string): string {
  return text
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/!\[[^\]]*\]\([^)]*\)/g, ' ')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/\[\[([^\]|]+)\|([^\]]+)\]\]/g, '$2')
    .replace(/\[\[([^\]]+)\]\]/g, '$1')
    .replace(/^#{1,6}\s+/gm, '')
    .replace(/^>\s?/gm, '')
    .replace(/[*_~`]+/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function inferTitleFromPath(relativePath: string): string {
  const filename = relativePath.split('/').pop() || 'Untitled Note';
  return filename
    .replace(/\.(md|markdown|txt)$/i, '')
    .replace(/[-_]+/g, ' ')
    .trim();
}

/**
 * Converts a local Markdown/text vault file into a KnowledgeDocument ready for deus-search-mcp.
 */
export function parseVaultFileToDocument(
  file: RawVaultFile,
  indexOffset: number = 0
): KnowledgeDocument {
  const normalizedPath = file.relativePath
    .replace(/\\/g, '/')
    .replace(/^\/+/, '');
  const fm = parseMarkdownFrontmatter(file.content);
  const inlineTags = extractInlineTags(fm.body);

  // Extract first H1/H2 heading for title & block anchor
  const headingMatch = fm.body.match(/^#{1,3}\s+(.+)$/m);
  const firstHeading = headingMatch ? headingMatch[1].trim() : null;

  const title = fm.title || firstHeading || inferTitleFromPath(normalizedPath);
  const blockAnchor = firstHeading ? slugifyHeading(firstHeading) : 'top';

  const plainBody = stripMarkdownSyntax(fm.body);
  const excerptSource = plainBody || title;
  const excerpt =
    excerptSource.length > 220
      ? `${excerptSource.slice(0, 217).trimEnd()}...`
      : excerptSource;

  const mergedTags = Array.from(new Set([...fm.tags, ...inlineTags]));
  if (mergedTags.length === 0) {
    // Derive folder-based tag if note has no explicit tags
    const parts = normalizedPath.split('/');
    if (parts.length > 1) {
      const folderTag = normalizeTag(parts[parts.length - 2]);
      if (folderTag) mergedTags.push(folderTag);
    }
    if (mergedTags.length === 0) {
      mergedTags.push('knowledge_vault');
    }
  }

  const lastModified = fm.date || formatDateFromMs(file.lastModifiedMs);
  const estimatedPage = Math.max(1, Math.ceil(Math.max(1, fm.body.length) / 2400));

  return {
    id: `vault-${normalizedPath.replace(/[^a-zA-Z0-9]/g, '-')}-${indexOffset}`,
    note_path: normalizedPath,
    block_anchor: blockAnchor,
    page_number: estimatedPage,
    title,
    excerpt,
    body: fm.body.trim() || file.content.trim(),
    source: fm.source ?? 'my_notes',
    tags: mergedTags,
    last_modified: lastModified,
    url: fm.url || `obsidian://open?file=${encodeURIComponent(normalizedPath)}`,
    http_status: 200,
  };
}

export function isSupportedVaultFile(filename: string): boolean {
  const lower = filename.toLowerCase();
  if (lower.includes('/.obsidian/') || lower.includes('/.git/') || lower.includes('/node_modules/')) {
    return false;
  }
  return (
    lower.endsWith('.md') ||
    lower.endsWith('.markdown') ||
    lower.endsWith('.txt')
  );
}
