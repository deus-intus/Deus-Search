import { DEFAULT_REFERENCE_DATE } from './corpus';
import { attachCitations } from './citeGenerator';
import { parseNaturalLanguageQuery } from './queryParser';
import { executeResultRanker } from './resultRanker';
import { executeSearchAgent } from './searchAgent';
import { executeSourceValidator } from './sourceValidator';
import {
  AgentStepTrace,
  KnowledgeDocument,
  McpClientRequest,
  McpServerOutput,
  PipelineExecutionResult,
  QueryAnalyticsEntry,
  SearchFilters,
  ValidatedSearchResult,
} from './types';

export function buildClientRequest(
  query: string,
  filters: SearchFilters
): McpClientRequest {
  return {
    type: 'search_engine_client',
    version: '1.0.0',
    auth: {
      type: 'api_key',
      value: 'sk-deus-••••-••••-9f2a',
    },
    query,
    filters: {
      source_filter: filters.sources,
      date_range: filters.dateRange,
      tags: filters.tags,
      sort_by: filters.sortBy,
    },
    limit: filters.limit,
  };
}

/**
 * Runs the complete 6-agent Bluedot pipeline synchronously.
 * Used both directly in unit tests and as the deterministic computational core
 * for the streaming UI pipeline.
 */
export function runSearchPipelineSync(
  corpus: KnowledgeDocument[],
  query: string,
  filters: SearchFilters,
  referenceDateIso: string = DEFAULT_REFERENCE_DATE
): PipelineExecutionResult {
  const t0 = performance.now();
  const clientRequest = buildClientRequest(query, filters);

  // Stage 1: UI-Agent
  const uiStart = performance.now();
  const uiDuration = Math.max(1, Math.round((performance.now() - uiStart) * 10) / 10);

  // Stage 2: Query-Parser
  const qpStart = performance.now();
  const { parsed, mcpInput } = parseNaturalLanguageQuery(
    query,
    filters,
    referenceDateIso
  );
  const qpDuration = Math.max(2, Math.round((performance.now() - qpStart) * 10) / 10);

  // Stage 3: Search-Agent
  const saStart = performance.now();
  const { candidates, totalPreDedupHits } = executeSearchAgent(
    corpus,
    parsed,
    filters
  );
  const saDuration = Math.max(4, Math.round((performance.now() - saStart) * 10) / 10);

  // Stage 4: Result-Ranker
  const rrStart = performance.now();
  const ranked = executeResultRanker(
    candidates,
    filters,
    parsed.expandedVariants,
    referenceDateIso
  );
  const rrDuration = Math.max(2, Math.round((performance.now() - rrStart) * 10) / 10);

  // Stage 5: Source-Validator
  const svStart = performance.now();
  const validation = executeSourceValidator(ranked);
  const svDuration = Math.max(3, Math.round((performance.now() - svStart) * 10) / 10);

  // Stage 6: Cite-Generator
  const cgStart = performance.now();
  const results: ValidatedSearchResult[] = attachCitations(validation.validResults);
  const cgDuration = Math.max(1, Math.round((performance.now() - cgStart) * 10) / 10);

  const totalQueryTimeMs = Math.max(
    13,
    Math.round(performance.now() - t0 + uiDuration + qpDuration + saDuration + rrDuration + svDuration + cgDuration)
  );

  const mcpOutput: McpServerOutput = {
    results: results.slice(0, filters.limit).map((r) => ({
      note_path: r.doc.note_path,
      title: r.doc.title,
      excerpt: r.doc.excerpt,
      source: r.doc.source,
      tags: r.doc.tags,
      last_modified: r.doc.last_modified,
    })),
    query_time_ms: totalQueryTimeMs,
    total_matches: results.length,
  };

  const agentTraces: AgentStepTrace[] = [
    {
      id: 'ui-agent',
      name: 'UI-Agent',
      role: 'Captures natural language query, filter panels, pagination, and dispatches Search-Agent',
      status: 'completed',
      durationMs: uiDuration,
      summary: `Dispatched query "${query || '(all notes)'}" with ${filters.sources.length} sources & limit ${filters.limit}`,
      details: {
        clientType: clientRequest.type,
        activeSources: filters.sources,
        activeTags: filters.tags,
        sortBy: filters.sortBy,
        pageSize: filters.limit,
      },
    },
    {
      id: 'query-parser',
      name: 'Query-Parser',
      role: 'Extracts keywords, maps taxonomy synonyms, converts relative dates to ISO',
      status: 'completed',
      durationMs: qpDuration,
      summary: parsed.inferredDatePhrase
        ? `Expanded ${parsed.expandedVariants.length} variants · parsed "${parsed.inferredDatePhrase}" -> ${parsed.effectiveDateRange.start}..${parsed.effectiveDateRange.end}`
        : `Extracted ${parsed.keywords.length} keywords -> ${parsed.expandedVariants.length} taxonomy variants`,
      details: {
        keywords: parsed.keywords,
        expandedVariants: parsed.expandedVariants,
        inferredDatePhrase: parsed.inferredDatePhrase,
        effectiveDateRange: parsed.effectiveDateRange,
        mcpQuery: mcpInput,
      },
    },
    {
      id: 'search-agent',
      name: 'Search-Agent',
      role: 'Invokes deus-search-mcp semantic_search() across variants and deduplicates by note_path',
      status: 'completed',
      durationMs: saDuration,
      summary: `${totalPreDedupHits} variant hits deduplicated to ${candidates.length} unique documents`,
      details: {
        mcpServer: 'deus-search-mcp',
        mcpTool: 'semantic_search',
        variantSearchesExecuted: Math.max(1, parsed.expandedVariants.length),
        preDedupHits: totalPreDedupHits,
        deduplicatedCount: candidates.length,
      },
    },
    {
      id: 'result-ranker',
      name: 'Result-Ranker',
      role: 'Computes 40% BM25 + 30% tag match + 20% recency + 10% source authority score',
      status: 'completed',
      durationMs: rrDuration,
      summary:
        ranked.length > 0
          ? `Ranked ${ranked.length} results by ${filters.sortBy} (top score ${ranked[0].scoreBreakdown.total.toFixed(1)})`
          : `No candidate documents to rank`,
      details: {
        weights: {
          bm25: '40%',
          tagMatchBonus: '30% (+20 active tag match)',
          recencyBonus: '20% (+10 within 90 days)',
          sourceAuthority: '10% (My Notes > News > Government > Social)',
        },
        sortBy: filters.sortBy,
        topScore: ranked[0]?.scoreBreakdown.total ?? 0,
      },
    },
    {
      id: 'source-validator',
      name: 'Source-Validator',
      role: 'Verifies source reachability, swaps 404s with Wayback Machine, drops offline sources',
      status: 'completed',
      durationMs: svDuration,
      summary: `${validation.liveCount} live · ${validation.waybackCount} Wayback cached · ${validation.droppedResults.length} dropped`,
      details: {
        liveCount: validation.liveCount,
        waybackSubstitutions: validation.waybackCount,
        droppedSources: validation.droppedResults.map((d) => ({
          title: d.doc.title,
          url: d.doc.url,
          httpStatus: d.httpStatus,
          reason: d.reason,
        })),
      },
    },
    {
      id: 'cite-generator',
      name: 'Cite-Generator',
      role: 'Formats block-anchored Markdown citations and prepares Markdown, PDF, and Notion exports',
      status: 'completed',
      durationMs: cgDuration,
      summary: `Generated ${results.length} block-anchored citations`,
      details: {
        template: '[Title](vault-path#block-anchor) — *Source* — *Date*\\n\\n> Excerpt (200 chars)',
        sampleCitation: results[0]?.formattedCitation ?? 'No results to cite',
      },
    },
  ];

  const analyticsEntry: QueryAnalyticsEntry = {
    id: `q-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    query: query.trim() || '(All Indexed Notes)',
    timestamp: new Date().toISOString(),
    totalMatches: results.length,
    returnedCount: Math.min(results.length, filters.limit),
    queryTimeMs: totalQueryTimeMs,
    expandedTerms: parsed.expandedVariants,
    sources: filters.sources,
  };

  return {
    clientRequest,
    mcpInput,
    mcpOutput,
    parsedQuery: parsed,
    results,
    droppedResults: validation.droppedResults,
    agentTraces,
    analyticsEntry,
  };
}
