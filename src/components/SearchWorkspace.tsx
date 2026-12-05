import { FormEvent, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  ChevronDown,
  ChevronRight,
  Search,
  X,
} from 'lucide-react';
import {
  PipelineExecutionResult,
  SearchFilters,
  SortBy,
} from '../engine/types';
import { ResultCard } from './ResultCard';

interface SearchWorkspaceProps {
  queryInput: string;
  onChangeQueryInput: (value: string) => void;
  onSubmitQuery: (queryOverride?: string) => void;
  filters: SearchFilters;
  onChangeSort: (sort: SortBy) => void;
  onClickTag: (tag: string) => void;
  onResetFilters: () => void;
  onLoadMore: () => void;
  onInspectPipeline: () => void;
  visibleLimit: number;
  pipelineResult: PipelineExecutionResult;
  isStreaming: boolean;
}

const EXAMPLE_QUERIES = [
  'climate change last year',
  'post quantum cryptography',
  'deus mcp agents',
  'grid battery storage',
  'semiconductor lithography',
];

const SORT_OPTIONS: Array<{ id: SortBy; label: string }> = [
  { id: 'relevance', label: 'Relevance' },
  { id: 'date', label: 'Date' },
  { id: 'source', label: 'Source' },
];

export function SearchWorkspace({
  queryInput,
  onChangeQueryInput,
  onSubmitQuery,
  filters,
  onChangeSort,
  onClickTag,
  onResetFilters,
  onLoadMore,
  onInspectPipeline,
  visibleLimit,
  pipelineResult,
  isStreaming,
}: SearchWorkspaceProps) {
  const [showDropped, setShowDropped] = useState(false);

  const { results, droppedResults, parsedQuery, mcpOutput } = pipelineResult;
  const visibleResults = results.slice(0, visibleLimit);
  const hasMore = results.length > visibleLimit;

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    onSubmitQuery();
  };

  return (
    <div className="w-full flex-1 min-w-0 space-y-5">
      {/* Primary Search Surface (Single Dominant Focal Anchor) */}
      <section aria-label="Natural language search" className="bg-white border border-slate-200 rounded-lg p-5">
        <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row gap-2.5">
          <div className="relative flex-1 min-w-0">
            <Search
              className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              aria-label="Search the Deus knowledge base"
              value={queryInput}
              onChange={(e) => onChangeQueryInput(e.target.value)}
              placeholder='Search naturally, e.g. "climate change last year" or "post quantum cryptography"'
              className="w-full h-11 pl-10 pr-9 text-sm text-slate-900 bg-slate-50 border border-slate-200 rounded-md focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600 transition-colors"
            />
            {queryInput && (
              <button
                type="button"
                aria-label="Clear search query"
                onClick={() => {
                  onChangeQueryInput('');
                  onSubmitQuery('');
                }}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-700 rounded"
              >
                <X className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            )}
          </div>
          <button
            type="submit"
            aria-label="Run semantic search"
            className="h-11 px-5 text-sm font-medium text-white bg-blue-600 rounded-md hover:bg-blue-700 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-1"
          >
            Search
          </button>
        </form>

        {/* Quiet typographic quick-query examples (zero pills) */}
        <div className="mt-3 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-slate-500">
          <span className="text-slate-400">Try:</span>
          {EXAMPLE_QUERIES.map((example, idx) => (
            <span key={example} className="inline-flex items-center gap-2.5">
              {idx > 0 && <span aria-hidden="true" className="text-slate-300">·</span>}
              <button
                type="button"
                onClick={() => {
                  onChangeQueryInput(example);
                  onSubmitQuery(example);
                }}
                className="text-slate-600 hover:text-blue-700 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 rounded"
              >
                {example}
              </button>
            </span>
          ))}
        </div>
      </section>

      {/* Query-Parser Expansion & Sort Controls Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-1">
        <div className="space-y-1 min-w-0">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-slate-700">
            <span className="font-semibold text-slate-900 font-mono tabular-nums">
              {results.length} {results.length === 1 ? 'match' : 'matches'}
            </span>
            <span aria-hidden="true" className="text-slate-300">·</span>
            <span className="font-mono tabular-nums text-xs text-slate-500">
              {mcpOutput.query_time_ms} ms
            </span>
            {parsedQuery.inferredDatePhrase && (
              <>
                <span aria-hidden="true" className="text-slate-300">·</span>
                <span className="text-xs text-blue-700 font-mono tabular-nums">
                  Date parsed: {parsedQuery.effectiveDateRange.start} to{' '}
                  {parsedQuery.effectiveDateRange.end}
                </span>
              </>
            )}
          </div>

          {parsedQuery.expandedVariants.length > 0 && (
            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-500">
              <span>Query-Parser variants:</span>
              <span className="font-mono text-slate-700 break-words">
                {parsedQuery.expandedVariants.slice(0, 6).join(', ')}
              </span>
              <button
                type="button"
                onClick={onInspectPipeline}
                className="inline-flex items-center gap-0.5 font-medium text-blue-600 hover:text-blue-800 whitespace-nowrap"
              >
                Inspect pipeline
                <ArrowRight className="w-3 h-3" aria-hidden="true" />
              </button>
            </div>
          )}
        </div>

        {/* Sort Segmented Control */}
        <div
          role="group"
          aria-label="Sort results by"
          className="inline-flex items-center gap-1 p-1 bg-slate-200/70 rounded-md self-start sm:self-center shrink-0"
        >
          {SORT_OPTIONS.map((option) => {
            const active = filters.sortBy === option.id;
            return (
              <button
                key={option.id}
                type="button"
                aria-pressed={active}
                onClick={() => onChangeSort(option.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap ${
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

      {/* Loading / Streaming Skeleton State */}
      {isStreaming ? (
        <div className="space-y-3" aria-busy="true" aria-label="Running Bluedot search agents">
          {[1, 2, 3].map((row) => (
            <div
              key={row}
              className="bg-white border border-slate-200 rounded-lg p-5 space-y-3 animate-pulse"
            >
              <div className="h-3 w-72 bg-slate-100 rounded" />
              <div className="h-5 w-2/3 bg-slate-200 rounded" />
              <div className="h-4 w-full bg-slate-100 rounded" />
              <div className="h-4 w-4/5 bg-slate-100 rounded" />
            </div>
          ))}
        </div>
      ) : visibleResults.length === 0 ? (
        /* Empty State */
        <div className="bg-white border border-slate-200 rounded-lg p-10 text-center space-y-3">
          <h3 className="text-base font-semibold text-slate-900">
            No matching documents found
          </h3>
          <p className="text-sm text-slate-500 max-w-md mx-auto">
            No indexed notes matched{' '}
            <span className="font-mono text-slate-700">
              &ldquo;{parsedQuery.rawQuery || 'active filters'}&rdquo;
            </span>{' '}
            within the current source, date range, and tag filters.
          </p>
          <div className="pt-1">
            <button
              type="button"
              onClick={onResetFilters}
              className="px-4 py-2 text-xs font-medium text-white bg-blue-600 rounded-md hover:bg-blue-700 transition-colors"
            >
              Clear Filters &amp; Show All Notes
            </button>
          </div>
        </div>
      ) : (
        /* Results Stream */
        <div className="space-y-3">
          {visibleResults.map((result, index) => (
            <ResultCard
              key={result.doc.id}
              result={result}
              rank={index + 1}
              highlightTerms={parsedQuery.expandedVariants}
              onClickTag={onClickTag}
            />
          ))}

          {/* Source-Validator Dropped Sources Audit Disclosure */}
          {droppedResults.length > 0 && (
            <div className="bg-white border border-slate-200 rounded-lg px-4 py-3">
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

          {/* Pagination Footer */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-2 pb-4 px-1">
            <p className="text-xs text-slate-500 font-mono tabular-nums">
              Showing {visibleResults.length} of {results.length} results
            </p>
            {hasMore && (
              <button
                type="button"
                onClick={onLoadMore}
                className="px-5 py-2 text-xs font-medium text-slate-800 bg-white border border-slate-300 rounded-md hover:bg-slate-50 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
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
