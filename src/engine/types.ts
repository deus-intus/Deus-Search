export type SourceType = 'my_notes' | 'government' | 'news' | 'social_media';

export type SortBy = 'relevance' | 'date' | 'source';

export type AgentId =
  | 'ui-agent'
  | 'query-parser'
  | 'search-agent'
  | 'result-ranker'
  | 'source-validator'
  | 'cite-generator';

export interface DateRange {
  start: string;
  end: string;
}

export interface SearchFilters {
  sources: SourceType[];
  dateRange: DateRange;
  tags: string[];
  sortBy: SortBy;
  limit: number;
}

export interface KnowledgeDocument {
  id: string;
  note_path: string;
  block_anchor: string;
  page_number: number;
  title: string;
  excerpt: string;
  body: string;
  source: SourceType;
  tags: string[];
  last_modified: string; // ISO YYYY-MM-DD
  dateVerified?: boolean; // false when external web grounding has no structured publish date
  url: string;
  http_status: 200 | 404 | 503;
  wayback_url?: string;
}

export interface ParsedQuery {
  rawQuery: string;
  cleanedQuery: string;
  keywords: string[];
  expandedVariants: string[];
  inferredDateRange: DateRange | null;
  inferredDatePhrase: string | null;
  effectiveDateRange: DateRange;
}

export interface McpClientRequest {
  type: 'search_engine_client';
  version: '1.0.0';
  auth: {
    type: 'api_key';
    value: string;
  };
  query: string;
  filters: {
    source_filter: SourceType[];
    date_range: DateRange;
    tags: string[];
    sort_by: SortBy;
  };
  limit: number;
}

export interface McpServerInput {
  query: string;
  source_filter: SourceType[];
  date_range: DateRange;
  tags: string[];
  limit: number;
  sort_by: SortBy;
}

export interface McpResultItem {
  note_path: string;
  title: string;
  excerpt: string;
  source: SourceType;
  tags: string[];
  last_modified: string;
}

export interface McpServerOutput {
  results: McpResultItem[];
  query_time_ms: number;
  total_matches: number;
}

export interface ScoreBreakdown {
  bm25: number; // 0 - 40
  tagBonus: number; // 0 - 30
  recencyBonus: number; // 0 - 20
  sourceAuthority: number; // 0 - 10
  total: number; // 0 - 100
}

export interface SearchCandidate {
  doc: KnowledgeDocument;
  rawBm25: number;
  matchedVariants: string[];
}

export interface RankedSearchResult {
  doc: KnowledgeDocument;
  scoreBreakdown: ScoreBreakdown;
  matchedVariants: string[];
}

export interface ValidatedSearchResult extends RankedSearchResult {
  validationStatus: 'live' | 'wayback';
  resolvedUrl: string;
  formattedCitation: string;
}

export interface DroppedSourceRecord {
  doc: KnowledgeDocument;
  reason: string;
  httpStatus: number;
}

export interface AgentStepTrace {
  id: AgentId;
  name: string;
  role: string;
  status: 'idle' | 'running' | 'completed';
  durationMs: number;
  summary: string;
  details: Record<string, unknown>;
}

export interface QueryAnalyticsEntry {
  id: string;
  query: string;
  timestamp: string;
  totalMatches: number;
  returnedCount: number;
  queryTimeMs: number;
  expandedTerms: string[];
  sources: SourceType[];
}

export interface PipelineExecutionResult {
  clientRequest: McpClientRequest;
  mcpInput: McpServerInput;
  mcpOutput: McpServerOutput;
  parsedQuery: ParsedQuery;
  results: ValidatedSearchResult[];
  droppedResults: DroppedSourceRecord[];
  agentTraces: AgentStepTrace[];
  analyticsEntry: QueryAnalyticsEntry;
}

export const SOURCE_LABELS: Record<SourceType, string> = {
  my_notes: 'My Notes',
  government: 'Government',
  news: 'News',
  social_media: 'Social Media',
};

export const ALL_SOURCES: SourceType[] = [
  'my_notes',
  'government',
  'news',
  'social_media',
];
