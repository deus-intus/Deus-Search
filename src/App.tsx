import { useEffect, useMemo, useRef, useState } from 'react';
import { AddNoteModal } from './components/AddNoteModal';
import { AgentPipelineView } from './components/AgentPipelineView';
import { ExportModal } from './components/ExportModal';
import { FilterSidebar } from './components/FilterSidebar';
import { McpInspectorView } from './components/McpInspectorView';
import { SearchWorkspace } from './components/SearchWorkspace';
import { ActiveTab, TopBar } from './components/TopBar';
import {
  parseSearchFromParams,
  serializeSearchToParams,
} from './engine/citeGenerator';
import {
  DEFAULT_REFERENCE_DATE,
  extractAllTags,
  INITIAL_CORPUS,
} from './engine/corpus';
import { runSearchPipelineSync } from './engine/pipeline';
import {
  ALL_SOURCES,
  DateRange,
  KnowledgeDocument,
  QueryAnalyticsEntry,
  SearchFilters,
  SortBy,
  SourceType,
} from './engine/types';

const CUSTOM_NOTES_STORAGE_KEY = 'deus_search_custom_notes_v1';

const DEFAULT_FILTERS: SearchFilters = {
  sources: [...ALL_SOURCES],
  dateRange: { start: '2020-01-01', end: '2026-12-31' },
  tags: [],
  sortBy: 'relevance',
  limit: 20,
};

function loadSavedNotes(): KnowledgeDocument[] {
  try {
    const raw = window.localStorage.getItem(CUSTOM_NOTES_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export default function App() {
  const initialState = useMemo(
    () => parseSearchFromParams(window.location.search, DEFAULT_FILTERS),
    []
  );

  const [activeTab, setActiveTab] = useState<ActiveTab>('search');
  const [customNotes, setCustomNotes] = useState<KnowledgeDocument[]>(() =>
    loadSavedNotes()
  );
  const [queryInput, setQueryInput] = useState<string>(initialState.query);
  const [committedQuery, setCommittedQuery] = useState<string>(initialState.query);
  const [filters, setFilters] = useState<SearchFilters>(initialState.filters);
  const [visibleLimit, setVisibleLimit] = useState<number>(20);
  const [isStreaming, setIsStreaming] = useState<boolean>(false);
  const [activeReplayIndex, setActiveReplayIndex] = useState<number | null>(null);
  const [isExportOpen, setIsExportOpen] = useState<boolean>(false);
  const [isAddNoteOpen, setIsAddNoteOpen] = useState<boolean>(false);
  const [shareCopied, setShareCopied] = useState<boolean>(false);

  const streamTimerRef = useRef<number | null>(null);
  const replayTimersRef = useRef<number[]>([]);

  const corpus = useMemo(
    () => [...customNotes, ...INITIAL_CORPUS],
    [customNotes]
  );

  const allTags = useMemo(() => extractAllTags(corpus), [corpus]);

  const sourceCounts = useMemo(() => {
    const counts: Record<SourceType, number> = {
      my_notes: 0,
      government: 0,
      news: 0,
      social_media: 0,
    };
    for (const doc of corpus) {
      counts[doc.source] = (counts[doc.source] ?? 0) + 1;
    }
    return counts;
  }, [corpus]);

  const pipelineResult = useMemo(
    () =>
      runSearchPipelineSync(
        corpus,
        committedQuery,
        filters,
        DEFAULT_REFERENCE_DATE
      ),
    [corpus, committedQuery, filters]
  );

  const [analyticsLog, setAnalyticsLog] = useState<QueryAnalyticsEntry[]>(() => [
    pipelineResult.analyticsEntry,
  ]);

  // Keep analytics log updated whenever the user commits a new search or filter change
  const lastLoggedKeyRef = useRef<string>(
    `${committedQuery}|${JSON.stringify(filters)}`
  );
  useEffect(() => {
    const key = `${committedQuery}|${JSON.stringify(filters)}`;
    if (key !== lastLoggedKeyRef.current) {
      lastLoggedKeyRef.current = key;
      setAnalyticsLog((prev) => [pipelineResult.analyticsEntry, ...prev].slice(0, 25));
    }
  }, [committedQuery, filters, pipelineResult.analyticsEntry]);

  // Cleanup timers on unmount
  useEffect(() => {
    return () => {
      if (streamTimerRef.current) window.clearTimeout(streamTimerRef.current);
      replayTimersRef.current.forEach((id) => window.clearTimeout(id));
    };
  }, []);

  const triggerStreamingTransition = () => {
    if (streamTimerRef.current) window.clearTimeout(streamTimerRef.current);
    setIsStreaming(true);
    streamTimerRef.current = window.setTimeout(() => {
      setIsStreaming(false);
    }, 160);
  };

  const handleSubmitQuery = (queryOverride?: string) => {
    const nextQuery = queryOverride !== undefined ? queryOverride : queryInput;
    setCommittedQuery(nextQuery);
    setVisibleLimit(20);
    triggerStreamingTransition();
  };

  const handleToggleSource = (source: SourceType) => {
    setFilters((prev) => {
      const exists = prev.sources.includes(source);
      const nextSources = exists
        ? prev.sources.filter((s) => s !== source)
        : [...prev.sources, source];
      return { ...prev, sources: nextSources };
    });
    setVisibleLimit(20);
  };

  const handleChangeDateRange = (dateRange: DateRange) => {
    setFilters((prev) => ({ ...prev, dateRange }));
    setVisibleLimit(20);
  };

  const handleToggleTag = (tag: string) => {
    setFilters((prev) => {
      const exists = prev.tags.includes(tag);
      const nextTags = exists
        ? prev.tags.filter((t) => t !== tag)
        : [...prev.tags, tag];
      return { ...prev, tags: nextTags };
    });
    setVisibleLimit(20);
  };

  const handleChangeSort = (sortBy: SortBy) => {
    setFilters((prev) => ({ ...prev, sortBy }));
  };

  const handleResetFilters = () => {
    setQueryInput('');
    setCommittedQuery('');
    setFilters({ ...DEFAULT_FILTERS, sources: [...ALL_SOURCES] });
    setVisibleLimit(20);
  };

  const handleAddDocument = (doc: KnowledgeDocument) => {
    setCustomNotes((prev) => {
      const next = [doc, ...prev];
      try {
        window.localStorage.setItem(CUSTOM_NOTES_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // Ignore storage quota errors
      }
      return next;
    });
    setActiveTab('search');
  };

  const handleShareUrl = async () => {
    const qs = serializeSearchToParams(committedQuery, filters);
    const shareUrl = `${window.location.origin}${window.location.pathname}${qs}`;
    window.history.replaceState(null, '', `${window.location.pathname}${qs}`);
    try {
      await navigator.clipboard.writeText(shareUrl);
    } catch {
      // Clipboard fallback
    }
    setShareCopied(true);
    window.setTimeout(() => setShareCopied(false), 2000);
  };

  const handleReplayPipeline = () => {
    replayTimersRef.current.forEach((id) => window.clearTimeout(id));
    replayTimersRef.current = [];
    setActiveReplayIndex(0);

    for (let step = 1; step <= 6; step++) {
      const timerId = window.setTimeout(() => {
        if (step < 6) {
          setActiveReplayIndex(step);
        } else {
          setActiveReplayIndex(null);
        }
      }, step * 240);
      replayTimersRef.current.push(timerId);
    }
  };

  const handleExecuteMcpTool = (query: string, limit: number, sortBy: SortBy) => {
    setQueryInput(query);
    setCommittedQuery(query);
    setFilters((prev) => ({ ...prev, limit, sortBy }));
    setVisibleLimit(limit);
  };

  const hasActiveFilters =
    committedQuery.trim().length > 0 ||
    filters.sources.length !== ALL_SOURCES.length ||
    filters.tags.length > 0 ||
    filters.dateRange.start !== DEFAULT_FILTERS.dateRange.start ||
    filters.dateRange.end !== DEFAULT_FILTERS.dateRange.end;

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col">
      <TopBar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        onOpenExport={() => setIsExportOpen(true)}
        onShareUrl={handleShareUrl}
        shareCopied={shareCopied}
      />

      <main className="flex-1 w-full max-w-[1440px] mx-auto px-4 sm:px-6 py-6">
        {activeTab === 'search' && (
          <div className="flex flex-col lg:flex-row gap-6 items-start">
            <FilterSidebar
              filters={filters}
              allTags={allTags}
              sourceCounts={sourceCounts}
              hasActiveFilters={hasActiveFilters}
              onToggleSource={handleToggleSource}
              onChangeDateRange={handleChangeDateRange}
              onToggleTag={handleToggleTag}
              onResetFilters={handleResetFilters}
              onOpenAddNote={() => setIsAddNoteOpen(true)}
            />

            <SearchWorkspace
              queryInput={queryInput}
              onChangeQueryInput={setQueryInput}
              onSubmitQuery={handleSubmitQuery}
              filters={filters}
              onChangeSort={handleChangeSort}
              onClickTag={handleToggleTag}
              onResetFilters={handleResetFilters}
              onLoadMore={() => setVisibleLimit((v) => v + 20)}
              onInspectPipeline={() => setActiveTab('pipeline')}
              visibleLimit={visibleLimit}
              pipelineResult={pipelineResult}
              isStreaming={isStreaming}
            />
          </div>
        )}

        {activeTab === 'pipeline' && (
          <AgentPipelineView
            pipelineResult={pipelineResult}
            onReplayPipeline={handleReplayPipeline}
            activeReplayIndex={activeReplayIndex}
          />
        )}

        {activeTab === 'mcp' && (
          <McpInspectorView
            pipelineResult={pipelineResult}
            analyticsLog={analyticsLog}
            onExecuteMcpTool={handleExecuteMcpTool}
          />
        )}
      </main>

      <ExportModal
        isOpen={isExportOpen}
        query={committedQuery}
        results={pipelineResult.results}
        onClose={() => setIsExportOpen(false)}
      />

      <AddNoteModal
        isOpen={isAddNoteOpen}
        onClose={() => setIsAddNoteOpen(false)}
        onAddDocument={handleAddDocument}
      />
    </div>
  );
}
