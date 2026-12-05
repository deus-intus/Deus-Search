import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AddNoteModal } from './components/AddNoteModal';
import { AgentPipelineView } from './components/AgentPipelineView';
import { ExportModal } from './components/ExportModal';
import { McpInspectorView } from './components/McpInspectorView';
import { NoteReaderModal } from './components/NoteReaderModal';
import { SearchWorkspace } from './components/SearchWorkspace';
import { ActiveTab, TopBar } from './components/TopBar';
import { VaultManagerView } from './components/VaultManagerView';
import {
  parseSearchFromParams,
  serializeSearchToParams,
} from './engine/citeGenerator';
import {
  extractAllTags,
  getDefaultDateRange,
  getTodayIsoDate,
} from './engine/corpus';
import { runSearchPipelineSync } from './engine/pipeline';
import { parseNaturalLanguageQuery } from './engine/queryParser';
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
const VAULT_META_STORAGE_KEY = 'deus_search_vault_meta_v1';

const DEFAULT_FILTERS: SearchFilters = {
  sources: [...ALL_SOURCES],
  dateRange: getDefaultDateRange(),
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

function loadVaultName(): string | null {
  try {
    const raw = window.localStorage.getItem(VAULT_META_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return typeof parsed.vaultName === 'string' ? parsed.vaultName : null;
  } catch {
    return null;
  }
}

interface LiveWebSearchResponse {
  webResults?: KnowledgeDocument[];
  summary?: string;
  webSearchQueries?: string[];
  queryTimeMs?: number;
  error?: string;
}

export default function App() {
  const initialState = useMemo(
    () => parseSearchFromParams(window.location.search, DEFAULT_FILTERS),
    []
  );

  const [activeTab, setActiveTab] = useState<ActiveTab>('search');
  const [vaultDocuments, setVaultDocuments] = useState<KnowledgeDocument[]>(() =>
    loadSavedNotes()
  );
  const [vaultName, setVaultName] = useState<string | null>(() => loadVaultName());
  const [webDocuments, setWebDocuments] = useState<KnowledgeDocument[]>([]);
  const [webSummary, setWebSummary] = useState<string>('');
  const [webSearchError, setWebSearchError] = useState<string | null>(null);
  const [webQueryTimeMs, setWebQueryTimeMs] = useState<number | null>(null);
  const [isWebSearching, setIsWebSearching] = useState<boolean>(false);

  const [readingDocument, setReadingDocument] = useState<KnowledgeDocument | null>(
    null
  );
  const [queryInput, setQueryInput] = useState<string>(initialState.query);
  const [committedQuery, setCommittedQuery] = useState<string>(initialState.query);
  const [filters, setFilters] = useState<SearchFilters>(initialState.filters);
  const [visibleLimit, setVisibleLimit] = useState<number>(20);
  const [activeReplayIndex, setActiveReplayIndex] = useState<number | null>(null);
  const [isExportOpen, setIsExportOpen] = useState<boolean>(false);
  const [isAddNoteOpen, setIsAddNoteOpen] = useState<boolean>(false);
  const [shareCopied, setShareCopied] = useState<boolean>(false);

  const abortControllerRef = useRef<AbortController | null>(null);
  const replayTimersRef = useRef<number[]>([]);

  const fetchLiveWebResults = useCallback(
    async (query: string, activeFilters: SearchFilters) => {
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }

      const trimmed = query.trim();
      const wantsWeb = activeFilters.sources.some((s) => s !== 'my_notes');

      if (!trimmed || !wantsWeb) {
        setWebDocuments([]);
        setWebSummary('');
        setWebSearchError(null);
        setWebQueryTimeMs(null);
        setIsWebSearching(false);
        return;
      }

      const controller = new AbortController();
      abortControllerRef.current = controller;

      setIsWebSearching(true);
      setWebSearchError(null);

      try {
        const { parsed } = parseNaturalLanguageQuery(
          trimmed,
          activeFilters,
          getTodayIsoDate()
        );

        const response = await fetch('/api/search', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          signal: controller.signal,
          body: JSON.stringify({
            query: parsed.cleanedQuery || trimmed,
            sourceFilter: activeFilters.sources,
            dateRange: parsed.effectiveDateRange,
            expandedVariants: parsed.expandedVariants,
          }),
        });

        const payload = (await response.json()) as LiveWebSearchResponse;

        if (!response.ok) {
          setWebDocuments([]);
          setWebSummary('');
          setWebQueryTimeMs(null);
          setWebSearchError(
            payload.error || `Live web search failed with status ${response.status}.`
          );
          return;
        }

        setWebDocuments(Array.isArray(payload.webResults) ? payload.webResults : []);
        setWebSummary(typeof payload.summary === 'string' ? payload.summary : '');
        setWebQueryTimeMs(
          typeof payload.queryTimeMs === 'number' ? payload.queryTimeMs : null
        );
      } catch (err: unknown) {
        if ((err as { name?: string })?.name === 'AbortError') {
          return;
        }
        setWebDocuments([]);
        setWebSummary('');
        setWebQueryTimeMs(null);
        setWebSearchError(
          'Unable to reach the live search endpoint. Check your network connection or server status.'
        );
      } finally {
        if (abortControllerRef.current === controller) {
          setIsWebSearching(false);
        }
      }
    },
    []
  );

  // Trigger live web search on initial mount if URL already had a query
  const didInitFetchRef = useRef(false);
  useEffect(() => {
    if (!didInitFetchRef.current) {
      didInitFetchRef.current = true;
      if (initialState.query.trim()) {
        void fetchLiveWebResults(initialState.query, initialState.filters);
      }
    }
  }, [fetchLiveWebResults, initialState.filters, initialState.query]);

  // Cleanup timers and pending requests on unmount
  useEffect(() => {
    return () => {
      if (abortControllerRef.current) abortControllerRef.current.abort();
      replayTimersRef.current.forEach((id) => window.clearTimeout(id));
    };
  }, []);

  const combinedCorpus = useMemo(
    () => [...vaultDocuments, ...webDocuments],
    [vaultDocuments, webDocuments]
  );

  const allTags = useMemo(() => extractAllTags(combinedCorpus), [combinedCorpus]);

  const pipelineResult = useMemo(
    () =>
      runSearchPipelineSync(
        combinedCorpus,
        committedQuery,
        filters,
        getTodayIsoDate()
      ),
    [combinedCorpus, committedQuery, filters]
  );

  const [analyticsLog, setAnalyticsLog] = useState<QueryAnalyticsEntry[]>([]);

  const lastLoggedKeyRef = useRef<string>('');
  useEffect(() => {
    if (!committedQuery.trim()) return;
    const key = `${committedQuery}|${JSON.stringify(filters)}|${webDocuments.length}`;
    if (key !== lastLoggedKeyRef.current) {
      lastLoggedKeyRef.current = key;
      setAnalyticsLog((prev) => [pipelineResult.analyticsEntry, ...prev].slice(0, 25));
    }
  }, [committedQuery, filters, webDocuments.length, pipelineResult.analyticsEntry]);

  const handleSubmitQuery = (queryOverride?: string) => {
    const nextQuery = queryOverride !== undefined ? queryOverride : queryInput;
    setCommittedQuery(nextQuery);
    setVisibleLimit(20);
    void fetchLiveWebResults(nextQuery, filters);
  };

  const handleSelectSourceScope = (sources: SourceType[]) => {
    const nextFilters: SearchFilters = { ...filters, sources };
    setFilters(nextFilters);
    setVisibleLimit(20);
    if (committedQuery.trim()) {
      void fetchLiveWebResults(committedQuery, nextFilters);
    }
  };

  const handleChangeDateRange = (dateRange: DateRange) => {
    const nextFilters: SearchFilters = { ...filters, dateRange };
    setFilters(nextFilters);
    setVisibleLimit(20);
    if (committedQuery.trim()) {
      void fetchLiveWebResults(committedQuery, nextFilters);
    }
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
    if (abortControllerRef.current) abortControllerRef.current.abort();
    setQueryInput('');
    setCommittedQuery('');
    setFilters({ ...DEFAULT_FILTERS, sources: [...ALL_SOURCES] });
    setWebDocuments([]);
    setWebSummary('');
    setWebSearchError(null);
    setWebQueryTimeMs(null);
    setIsWebSearching(false);
    setVisibleLimit(20);
  };

  const persistVault = (nextDocs: KnowledgeDocument[], nextName: string | null) => {
    try {
      window.localStorage.setItem(CUSTOM_NOTES_STORAGE_KEY, JSON.stringify(nextDocs));
      window.localStorage.setItem(
        VAULT_META_STORAGE_KEY,
        JSON.stringify({ vaultName: nextName })
      );
    } catch {
      // Ignore storage quota errors for very large vaults
    }
  };

  const handleAddDocument = (doc: KnowledgeDocument) => {
    setVaultDocuments((prev) => {
      const next = [doc, ...prev];
      const nextName = vaultName || 'Local Vault';
      setVaultName(nextName);
      persistVault(next, nextName);
      return next;
    });
  };

  const handleImportVaultDocuments = (
    docs: KnowledgeDocument[],
    folderName: string | null
  ) => {
    const nextVaultName = folderName || vaultName || 'Connected Vault';
    setVaultName(nextVaultName);
    setVaultDocuments((prev) => {
      const byPath = new Map<string, KnowledgeDocument>();
      for (const existing of prev) {
        byPath.set(existing.note_path, existing);
      }
      for (const incoming of docs) {
        byPath.set(incoming.note_path, incoming);
      }
      const next = Array.from(byPath.values());
      persistVault(next, nextVaultName);
      return next;
    });
  };

  const handleRemoveVaultDocument = (id: string) => {
    setVaultDocuments((prev) => {
      const next = prev.filter((d) => d.id !== id);
      const nextName = next.length === 0 ? null : vaultName;
      if (next.length === 0) setVaultName(null);
      persistVault(next, nextName);
      return next;
    });
  };

  const handleClearVault = () => {
    setVaultDocuments([]);
    setVaultName(null);
    persistVault([], null);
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
    const nextFilters: SearchFilters = { ...filters, limit, sortBy };
    setQueryInput(query);
    setCommittedQuery(query);
    setFilters(nextFilters);
    setVisibleLimit(limit);
    void fetchLiveWebResults(query, nextFilters);
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col">
      <TopBar
        activeTab={activeTab}
        onSelectTab={(tab) => {
          if (tab === 'search' && activeTab === 'search' && committedQuery) {
            handleResetFilters();
          } else {
            setActiveTab(tab);
          }
        }}
        onOpenExport={() => setIsExportOpen(true)}
        onShareUrl={handleShareUrl}
        shareCopied={shareCopied}
      />

      <main className="flex-1 w-full max-w-[1440px] mx-auto px-4 sm:px-6 py-6">
        {activeTab === 'search' && (
          <SearchWorkspace
            queryInput={queryInput}
            committedQuery={committedQuery}
            onChangeQueryInput={setQueryInput}
            onSubmitQuery={handleSubmitQuery}
            filters={filters}
            allTags={allTags}
            vaultName={vaultName}
            vaultNoteCount={vaultDocuments.length}
            onSelectSourceScope={handleSelectSourceScope}
            onChangeDateRange={handleChangeDateRange}
            onChangeSort={handleChangeSort}
            onToggleTag={handleToggleTag}
            onOpenNote={setReadingDocument}
            onOpenVault={() => setActiveTab('vault')}
            onOpenAddNote={() => setIsAddNoteOpen(true)}
            onResetFilters={handleResetFilters}
            onLoadMore={() => setVisibleLimit((v) => v + 20)}
            onInspectPipeline={() => setActiveTab('pipeline')}
            visibleLimit={visibleLimit}
            pipelineResult={pipelineResult}
            isWebSearching={isWebSearching}
            webSummary={webSummary}
            webSearchError={webSearchError}
            webQueryTimeMs={webQueryTimeMs}
          />
        )}

        {activeTab === 'vault' && (
          <VaultManagerView
            vaultName={vaultName}
            vaultDocuments={vaultDocuments}
            onImportVaultDocuments={handleImportVaultDocuments}
            onRemoveVaultDocument={handleRemoveVaultDocument}
            onClearVault={handleClearVault}
            onOpenNote={setReadingDocument}
            onOpenAddNote={() => setIsAddNoteOpen(true)}
            onGoToSearch={() => setActiveTab('search')}
          />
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

      <NoteReaderModal
        document={readingDocument}
        onClose={() => setReadingDocument(null)}
      />
    </div>
  );
}
