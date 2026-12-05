import { FormEvent, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  ArrowRight,
  ChevronDown,
  ChevronRight,
  FolderOpen,
  Loader2,
  Plus,
  Search,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import {
  ALL_SOURCES,
  DateRange,
  KnowledgeDocument,
  PipelineExecutionResult,
  SearchFilters,
  SortBy,
  SourceType,
} from '../engine/types';
import { ResultCard } from './ResultCard';

interface SearchWorkspaceProps {
  queryInput: string;
  committedQuery: string;
  onChangeQueryInput: (value: string) => void;
  onSubmitQuery: (queryOverride?: string) => void;
  filters: SearchFilters;
  allTags: string[];
  vaultName: string | null;
  vaultNoteCount: number;
  onSelectSourceScope: (sources: SourceType[]) => void;
  onChangeDateRange: (range: DateRange) => void;
  onChangeSort: (sort: SortBy) => void;
  onToggleTag: (tag: string) => void;
  onOpenNote: (doc: KnowledgeDocument) => void;
  onOpenVault: () => void;
  onOpenAddNote: () => void;
  onResetFilters: () => void;
  onLoadMore: () => void;
  onInspectPipeline: () => void;
  visibleLimit: number;
  pipelineResult: PipelineExecutionResult;
  isWebSearching: boolean;
  webSummary: string;
  webSearchError: string | null;
  webQueryTimeMs: number | null;
}

type ScopePresetId = 'all' | 'my_notes' | 'government' | 'news' | 'social_media';

const SCOPE_TABS: Array<{ id: ScopePresetId; label: string; sources: SourceType[] }> = [
  { id: 'all', label: 'All', sources: [...ALL_SOURCES] },
  { id: 'my_notes', label: 'My Vault', sources: ['my_notes'] },
  { id: 'government', label: 'Government', sources: ['government'] },
  { id: 'news', label: 'News', sources: ['news'] },
  { id: 'social_media', label: 'Social', sources: ['social_media'] },
];

const SORT_OPTIONS: Array<{ id: SortBy; label: string }> = [
  { id: 'relevance', label: 'Relevance' },
  { id: 'date', label: 'Date' },
  { id: 'source', label: 'Source' },
];

function getActiveScopeId(sources: SourceType[]): ScopePresetId | 'custom' {
  if (sources.length === ALL_SOURCES.length) return 'all';
  if (sources.length === 1) return sources[0];
  return 'custom';
}

export function SearchWorkspace({
  queryInput,
  committedQuery,
  onChangeQueryInput,
  onSubmitQuery,
  filters,
  allTags,
  vaultName,
  vaultNoteCount,
  onSelectSourceScope,
  onChangeDateRange,
  onChangeSort,
  onToggleTag,
  onOpenNote,
  onOpenVault,
  onOpenAddNote,
  onResetFilters,
  onLoadMore,
  onInspectPipeline,
  visibleLimit,
  pipelineResult,
  isWebSearching,
  webSummary,
  webSearchError,
  webQueryTimeMs,
}: SearchWorkspaceProps) {
  const [toolsOpen, setToolsOpen] = useState(false);
  const [showDropped, setShowDropped] = useState(false);

  const activeScope = getActiveScopeId(filters.sources);
  const isVaultBrowseMode =
    committedQuery.trim() === '' && activeScope === 'my_notes' && vaultNoteCount > 0;
  const isLandingMode =
    committedQuery.trim() === '' &&
    !isVaultBrowseMode &&
    filters.tags.length === 0 &&
    !filters.dateRange.start &&
    !filters.dateRange.end;

  const { results, droppedResults, parsedQuery, mcpOutput } = pipelineResult;
  const visibleResults = results.slice(0, visibleLimit);
  const hasMore = results.length > visibleLimit;
  const displayedTimeMs = webQueryTimeMs
    ? mcpOutput.query_time_ms + webQueryTimeMs
    : mcpOutput.query_time_ms;

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    onSubmitQuery();
  };

  /* ------------------------------------------------------------------ */
  /* 1. CLEAN GOOGLE-STYLE CENTERED LANDING VIEW                         */
  /* ------------------------------------------------------------------ */
  if (isLandingMode) {
    return (
      <section
        aria-label="Deus Search home"
        className="w-full min-h-[calc(100vh-11rem)] flex flex-col items-center justify-center px-2 py-10"
      >
        <div className="w-full max-w-2xl text-center space-y-6">
          <div className="space-y-2">
            <h1 className="text-4xl sm:text-5xl font-bold tracking-tight text-slate-900">
              Deus Search
            </h1>
            <p className="text-sm text-slate-500">
              Live web search blended with your local Markdown vault
            </p>
          </div>

          <form onSubmit={handleSubmit} className="w-full">
            <div className="relative flex items-center bg-white border border-slate-300 rounded-full shadow-xs hover:shadow-sm focus-within:border-blue-600 focus-within:ring-2 focus-within:ring-blue-600/20 transition-all px-4 py-1.5">
              <Search
                className="w-5 h-5 text-slate-400 shrink-0 mr-3"
                aria-hidden="true"
              />
              <input
                type="search"
                aria-label="Search the web and your local vault"
                autoFocus
                value={queryInput}
                onChange={(e) => onChangeQueryInput(e.target.value)}
                placeholder="Search the web or your vault..."
                className="w-full h-11 text-base text-slate-900 bg-transparent focus:outline-none"
              />
              {queryInput && (
                <button
                  type="button"
                  aria-label="Clear search input"
                  onClick={() => onChangeQueryInput('')}
                  className="p-1.5 text-slate-400 hover:text-slate-700 rounded-full mr-1"
                >
                  <X className="w-4 h-4" aria-hidden="true" />
                </button>
              )}
              <button
                type="submit"
                aria-label="Run search"
                className="h-9 px-5 text-sm font-medium text-white bg-blue-600 rounded-full hover:bg-blue-700 transition-colors whitespace-nowrap shrink-0"
              >
                Search
              </button>
            </div>
          </form>

          {/* Clean inline scope selector */}
          <div
            role="tablist"
            aria-label="Search source scope"
            className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-xs sm:text-sm"
          >
            {SCOPE_TABS.map((tab) => {
              const active = activeScope === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => onSelectSourceScope(tab.sources)}
                  className={`pb-1 font-medium border-b-2 transition-colors whitespace-nowrap ${
                    active
                      ? 'text-blue-700 border-blue-600'
                      : 'text-slate-500 border-transparent hover:text-slate-900'
                  }`}
                >
                  {tab.label}
                  {tab.id === 'my_notes' && vaultNoteCount > 0 && (
                    <span className="ml-1 font-mono text-xs text-slate-400">
                      ({vaultNoteCount})
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {/* Quiet honest local vault connection status */}
          <div className="pt-2 flex flex-wrap items-center justify-center gap-x-2.5 gap-y-1 text-xs text-slate-500">
            <FolderOpen className="w-3.5 h-3.5 text-slate-400" aria-hidden="true" />
            {vaultNoteCount > 0 ? (
              <>
                <span>
                  Connected to{' '}
                  <strong className="font-medium text-slate-700">
                    {vaultName || 'Local Vault'}
                  </strong>{' '}
                  ({vaultNoteCount} {vaultNoteCount === 1 ? 'note' : 'notes'})
                </span>
                <span aria-hidden="true">·</span>
                <button
                  type="button"
                  onClick={onOpenVault}
                  className="text-blue-700 hover:underline font-medium"
                >
                  Manage vault
                </button>
              </>
            ) : (
              <>
                <span>No local vault connected yet</span>
                <span aria-hidden="true">·</span>
                <button
                  type="button"
                  onClick={onOpenVault}
                  className="text-blue-700 hover:underline font-medium"
                >
                  Connect local vault
                </button>
              </>
            )}
            <span aria-hidden="true">·</span>
            <button
              type="button"
              onClick={onOpenAddNote}
              className="inline-flex items-center gap-0.5 text-slate-600 hover:text-slate-900 hover:underline"
            >
              <Plus className="w-3 h-3" aria-hidden="true" />
              New note
            </button>
          </div>
        </div>
      </section>
    );
  }

  /* ------------------------------------------------------------------ */
  /* 2. CLEAN GOOGLE-STYLE RESULTS VIEW                                  */
  /* ------------------------------------------------------------------ */
  const hasToolFilters =
    Boolean(filters.dateRange.start) ||
    Boolean(filters.dateRange.end) ||
    filters.tags.length > 0 ||
    filters.sortBy !== 'relevance';

  return (
    <div className="w-full max-w-4xl mx-auto min-w-0 space-y-4">
      {/* Compact top search bar */}
      <form onSubmit={handleSubmit} className="w-full max-w-3xl">
        <div className="relative flex items-center bg-white border border-slate-300 rounded-full focus-within:border-blue-600 focus-within:ring-2 focus-within:ring-blue-600/20 transition-all px-4 py-1">
          <Search
            className="w-4 h-4 text-slate-400 shrink-0 mr-2.5"
            aria-hidden="true"
          />
          <input
            type="search"
            aria-label="Search the web and your local vault"
            value={queryInput}
            onChange={(e) => onChangeQueryInput(e.target.value)}
            placeholder="Search the web or your vault..."
            className="w-full h-10 text-sm text-slate-900 bg-transparent focus:outline-none"
          />
          {queryInput && (
            <button
              type="button"
              aria-label="Clear search query"
              onClick={() => {
                onChangeQueryInput('');
                onSubmitQuery('');
              }}
              className="p-1.5 text-slate-400 hover:text-slate-700 rounded-full mr-1"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          )}
          <button
            type="submit"
            aria-label="Run search"
            className="h-8 px-4 text-xs font-medium text-white bg-blue-600 rounded-full hover:bg-blue-700 transition-colors whitespace-nowrap shrink-0"
          >
            Search
          </button>
        </div>
      </form>

      {/* Google-style source category tabs + collapsible Tools toggle */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-0">
        <div
          role="tablist"
          aria-label="Filter results by source"
          className="flex items-center gap-5 overflow-x-auto min-w-0"
        >
          {SCOPE_TABS.map((tab) => {
            const active = activeScope === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => onSelectSourceScope(tab.sources)}
                className={`relative pb-2.5 text-xs sm:text-sm font-medium whitespace-nowrap transition-colors ${
                  active
                    ? 'text-blue-700'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {tab.label}
                {tab.id === 'my_notes' && vaultNoteCount > 0 && (
                  <span className="ml-1 font-mono text-xs text-slate-400">
                    ({vaultNoteCount})
                  </span>
                )}
                {active && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-0 bottom-0 h-0.5 bg-blue-600"
                  />
                )}
              </button>
            );
          })}
        </div>

        <button
          type="button"
          aria-expanded={toolsOpen}
          onClick={() => setToolsOpen((v) => !v)}
          className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 mb-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
            toolsOpen || hasToolFilters
              ? 'bg-slate-900 text-white'
              : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
          }`}
        >
          <SlidersHorizontal className="w-3.5 h-3.5" aria-hidden="true" />
          Tools
        </button>
      </div>

      {/* Collapsible Tools Bar (Date Range, Sort, Tags) */}
      {toolsOpen && (
        <div className="bg-white border border-slate-200 rounded-lg p-4 space-y-3">
          <div className="flex flex-wrap items-end gap-4">
            <label className="block">
              <span className="block text-[11px] font-medium text-slate-500 mb-1">
                From date
              </span>
              <input
                type="date"
                aria-label="Filter from date"
                value={filters.dateRange.start}
                onChange={(e) =>
                  onChangeDateRange({
                    ...filters.dateRange,
                    start: e.target.value,
                  })
                }
                className="px-2.5 py-1.5 text-xs font-mono text-slate-800 bg-slate-50 border border-slate-200 rounded-md focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </label>

            <label className="block">
              <span className="block text-[11px] font-medium text-slate-500 mb-1">
                To date
              </span>
              <input
                type="date"
                aria-label="Filter to date"
                value={filters.dateRange.end}
                onChange={(e) =>
                  onChangeDateRange({
                    ...filters.dateRange,
                    end: e.target.value,
                  })
                }
                className="px-2.5 py-1.5 text-xs font-mono text-slate-800 bg-slate-50 border border-slate-200 rounded-md focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </label>

            <div>
              <span className="block text-[11px] font-medium text-slate-500 mb-1">
                Sort by
              </span>
              <div
                role="group"
                aria-label="Sort results by"
                className="inline-flex items-center gap-1 p-0.5 bg-slate-100 rounded-md"
              >
                {SORT_OPTIONS.map((option) => {
                  const active = filters.sortBy === option.id;
                  return (
                    <button
                      key={option.id}
                      type="button"
                      aria-pressed={active}
                      onClick={() => onChangeSort(option.id)}
                      className={`px-2.5 py-1 text-xs font-medium rounded transition-colors ${
                        active
                          ? 'bg-white text-slate-900 shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {option.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {hasToolFilters && (
              <button
                type="button"
                onClick={onResetFilters}
                className="text-xs font-medium text-blue-700 hover:underline pb-1.5"
              >
                Reset tools
              </button>
            )}
          </div>

          {allTags.length > 0 && (
            <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs">
              <span className="text-slate-400">Tags:</span>
              {allTags.slice(0, 14).map((tag) => {
                const active = filters.tags.includes(tag);
                return (
                  <button
                    key={tag}
                    type="button"
                    aria-pressed={active}
                    onClick={() => onToggleTag(tag)}
                    className={`font-mono transition-colors ${
                      active
                        ? 'text-blue-700 font-semibold underline'
                        : 'text-slate-600 hover:text-slate-900 hover:underline'
                    }`}
                  >
                    #{tag}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Quiet result stats & pipeline link */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 min-w-0">
          {isWebSearching ? (
            <span className="inline-flex items-center gap-1.5 text-blue-700 font-medium">
              <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
              Searching live web sources...
            </span>
          ) : (
            <>
              <span className="font-mono tabular-nums text-slate-700 font-medium">
                {results.length} {results.length === 1 ? 'result' : 'results'}
              </span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">{displayedTimeMs} ms</span>
            </>
          )}

          {parsedQuery.inferredDatePhrase && (
            <>
              <span aria-hidden="true">·</span>
              <span className="font-mono text-blue-700 tabular-nums">
                Date: {parsedQuery.effectiveDateRange.start} to{' '}
                {parsedQuery.effectiveDateRange.end}
              </span>
            </>
          )}
        </div>

        <button
          type="button"
          onClick={onInspectPipeline}
          className="inline-flex items-center gap-1 text-blue-700 hover:underline font-medium whitespace-nowrap"
        >
          Inspect 6-agent pipeline
          <ArrowRight className="w-3 h-3" aria-hidden="true" />
        </button>
      </div>

      {/* Honest live web search error banner (never masked with mock data) */}
      {webSearchError && (
        <div
          role="alert"
          className="flex items-start gap-2.5 bg-amber-50 border border-amber-200 rounded-lg px-4 py-3 text-xs text-amber-900"
        >
          <AlertCircle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" aria-hidden="true" />
          <div className="space-y-0.5">
            <p className="font-medium">Live web search unavailable</p>
            <p className="text-amber-800">{webSearchError}</p>
          </div>
        </div>
      )}

      {/* Grounded Web Overview (only when real live search returned a summary) */}
      {webSummary && !isWebSearching && (
        <section
          aria-label="Grounded web overview"
          className="bg-white border border-slate-200 rounded-lg p-4 max-w-3xl space-y-1.5"
        >
          <p className="text-xs font-semibold text-slate-500">Web Overview</p>
          <p className="text-sm text-slate-800 leading-relaxed whitespace-pre-line">
            {webSummary}
          </p>
        </section>
      )}

      {/* Results Stream */}
      {isWebSearching && visibleResults.length === 0 ? (
        <div className="space-y-4 max-w-3xl pt-2" aria-busy="true">
          {[1, 2, 3].map((row) => (
            <div key={row} className="py-4 border-b border-slate-200/80 space-y-2.5 animate-pulse">
              <div className="h-3 w-56 bg-slate-200 rounded" />
              <div className="h-5 w-2/3 bg-slate-200 rounded" />
              <div className="h-4 w-full bg-slate-100 rounded" />
            </div>
          ))}
        </div>
      ) : visibleResults.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-lg p-10 max-w-3xl text-center space-y-3">
          <h2 className="text-base font-semibold text-slate-900">
            No matching results found
          </h2>
          <p className="text-sm text-slate-500 max-w-md mx-auto">
            {activeScope === 'my_notes' && vaultNoteCount === 0
              ? 'Your local vault has no notes indexed yet. Connect your Markdown vault folder or switch to All to search the live web.'
              : `No results matched "${committedQuery || 'active filters'}" in the selected sources.`}
          </p>
          <div className="pt-1 flex flex-wrap items-center justify-center gap-2">
            {activeScope === 'my_notes' && vaultNoteCount === 0 ? (
              <button
                type="button"
                onClick={onOpenVault}
                className="px-4 py-2 text-xs font-medium text-white bg-blue-600 rounded-md hover:bg-blue-700"
              >
                Connect Local Vault
              </button>
            ) : (
              <button
                type="button"
                onClick={onResetFilters}
                className="px-4 py-2 text-xs font-medium text-white bg-blue-600 rounded-md hover:bg-blue-700"
              >
                New Search
              </button>
            )}
          </div>
        </div>
      ) : (
        <div className="max-w-3xl">
          <div>
            {visibleResults.map((result, index) => (
              <ResultCard
                key={result.doc.id}
                result={result}
                rank={index + 1}
                highlightTerms={parsedQuery.expandedVariants}
                onClickTag={onToggleTag}
                onOpenNote={onOpenNote}
              />
            ))}
          </div>

          {droppedResults.length > 0 && (
            <div className="mt-4 bg-white border border-slate-200 rounded-lg px-4 py-3">
              <button
                type="button"
                aria-expanded={showDropped}
                onClick={() => setShowDropped((v) => !v)}
                className="w-full flex items-center justify-between text-left text-xs text-slate-600 hover:text-slate-900"
              >
                <span className="inline-flex items-center gap-2 font-medium">
                  <AlertTriangle className="w-3.5 h-3.5 text-amber-600" aria-hidden="true" />
                  Source-Validator removed {droppedResults.length} unreachable{' '}
                  {droppedResults.length === 1 ? 'source' : 'sources'}
                </span>
                {showDropped ? (
                  <ChevronDown className="w-3.5 h-3.5 text-slate-400" aria-hidden="true" />
                ) : (
                  <ChevronRight className="w-3.5 h-3.5 text-slate-400" aria-hidden="true" />
                )}
              </button>

              {showDropped && (
                <div className="mt-3 pt-3 border-t border-slate-100 space-y-2">
                  {droppedResults.map((dropped) => (
                    <div
                      key={dropped.doc.id}
                      className="text-xs text-slate-600 flex flex-col sm:flex-row sm:items-center justify-between gap-1"
                    >
                      <span className="font-medium text-slate-800">
                        {dropped.doc.title}
                      </span>
                      <span className="font-mono text-slate-500">
                        HTTP {dropped.httpStatus} · {dropped.doc.url}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-4 pb-6">
            <p className="text-xs text-slate-500 font-mono tabular-nums">
              Showing {visibleResults.length} of {results.length} results
            </p>
            {hasMore && (
              <button
                type="button"
                onClick={onLoadMore}
                className="px-5 py-2 text-xs font-medium text-slate-800 bg-white border border-slate-300 rounded-md hover:bg-slate-50 transition-colors"
              >
                Load more ({results.length - visibleResults.length} remaining)
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
