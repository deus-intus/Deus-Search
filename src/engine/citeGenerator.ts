import {
  ALL_SOURCES,
  KnowledgeDocument,
  SearchFilters,
  SOURCE_LABELS,
  SortBy,
  SourceType,
  ValidatedSearchResult,
} from './types';

/**
 * Cite-Generator Agent:
 * Exact format specified in the architecture blueprint:
 * [Title](vault-path#block-anchor) — *Source* — *Date*
 *
 * > Excerpt (first 200 chars)
 */
export function formatResultCitation(doc: KnowledgeDocument): string {
  const sourceLabel = SOURCE_LABELS[doc.source];
  const rawExcerpt = doc.excerpt.trim();
  const truncatedExcerpt =
    rawExcerpt.length > 200 ? `${rawExcerpt.slice(0, 197).trimEnd()}...` : rawExcerpt;

  const target =
    doc.dateVerified === false ? doc.url : `${doc.note_path}#${doc.block_anchor}`;
  const dateLabel = doc.dateVerified === false ? 'Live Web' : doc.last_modified;

  return `[${doc.title}](${target}) — *${sourceLabel}* — *${dateLabel}*\n\n> ${truncatedExcerpt}`;
}

export function attachCitations(
  items: Omit<ValidatedSearchResult, 'formattedCitation'>[]
): ValidatedSearchResult[] {
  return items.map((item) => ({
    ...item,
    formattedCitation: formatResultCitation(item.doc),
  }));
}

export function exportResultsAsMarkdown(
  query: string,
  results: ValidatedSearchResult[]
): string {
  const header = [
    `# Deus Search Export`,
    ``,
    `- **Query:** ${query || 'All indexed notes'}`,
    `- **Total Results:** ${results.length}`,
    `- **Exported At:** ${new Date().toISOString()}`,
    ``,
    `---`,
    ``,
  ].join('\n');

  const body = results
    .map((r, idx) => {
      const statusNote =
        r.validationStatus === 'wayback'
          ? `*(Wayback Machine snapshot: ${r.resolvedUrl})*`
          : `*(Source verified: ${r.resolvedUrl})*`;
      return `### ${idx + 1}. ${r.doc.title}\n\n${r.formattedCitation}\n\n- **Score:** ${r.scoreBreakdown.total.toFixed(1)} (BM25 ${r.scoreBreakdown.bm25}, Tags ${r.scoreBreakdown.tagBonus}, Recency ${r.scoreBreakdown.recencyBonus}, Authority ${r.scoreBreakdown.sourceAuthority})\n- **Tags:** ${r.doc.tags.join(', ')}\n- **Link Status:** ${statusNote}`;
    })
    .join('\n\n---\n\n');

  return `${header}${body}\n`;
}

export function exportResultsAsNotionBlocks(
  query: string,
  results: ValidatedSearchResult[]
): string {
  const lines: string[] = [
    `# Deus Search — ${query || 'Knowledge Base Digest'}`,
    ``,
    `> Summary: ${results.length} verified citations exported from deus-search-mcp`,
    ``,
    `| Rank | Title | Source | Date | Score | Path |`,
    `| --- | --- | --- | --- | --- | --- |`,
  ];

  results.forEach((r, idx) => {
    lines.push(
      `| ${idx + 1} | ${r.doc.title.replace(/\|/g, '-')} | ${SOURCE_LABELS[r.doc.source]} | ${r.doc.last_modified} | ${r.scoreBreakdown.total.toFixed(1)} | \`${r.doc.note_path}#${r.doc.block_anchor}\` |`
    );
  });

  lines.push('', '## Detailed Citations', '');
  results.forEach((r) => {
    lines.push(r.formattedCitation, '');
  });

  return lines.join('\n');
}

export function serializeSearchToParams(
  query: string,
  filters: SearchFilters
): string {
  const params = new URLSearchParams();
  if (query.trim()) params.set('q', query.trim());

  if (
    filters.sources.length > 0 &&
    filters.sources.length < ALL_SOURCES.length
  ) {
    params.set('sources', filters.sources.join(','));
  }
  if (filters.dateRange.start) {
    params.set('from', filters.dateRange.start);
  }
  if (filters.dateRange.end) {
    params.set('to', filters.dateRange.end);
  }
  if (filters.tags.length > 0) {
    params.set('tags', filters.tags.join(','));
  }
  if (filters.sortBy !== 'relevance') {
    params.set('sort', filters.sortBy);
  }
  const str = params.toString();
  return str ? `?${str}` : '';
}

export function parseSearchFromParams(
  searchString: string,
  defaultFilters: SearchFilters
): { query: string; filters: SearchFilters } {
  const params = new URLSearchParams(searchString);
  const query = params.get('q') ?? '';

  const rawSources = params.get('sources');
  const parsedSources = rawSources
    ? rawSources
        .split(',')
        .filter((s): s is SourceType => ALL_SOURCES.includes(s as SourceType))
    : defaultFilters.sources;

  const rawSort = params.get('sort');
  const sortBy: SortBy =
    rawSort === 'date' || rawSort === 'source' || rawSort === 'relevance'
      ? rawSort
      : defaultFilters.sortBy;

  const rawTags = params.get('tags');
  const tags = rawTags
    ? rawTags
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean)
    : [];

  return {
    query,
    filters: {
      sources: parsedSources.length > 0 ? parsedSources : [...ALL_SOURCES],
      dateRange: {
        start: params.get('from') || defaultFilters.dateRange.start,
        end: params.get('to') || defaultFilters.dateRange.end,
      },
      tags,
      sortBy,
      limit: defaultFilters.limit,
    },
  };
}
