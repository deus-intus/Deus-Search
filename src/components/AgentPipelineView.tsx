import { useState } from 'react';
import { ArrowDown, CheckCircle2, Play } from 'lucide-react';
import { AgentId, PipelineExecutionResult } from '../engine/types';

interface AgentPipelineViewProps {
  pipelineResult: PipelineExecutionResult;
  onReplayPipeline: () => void;
  activeReplayIndex: number | null;
}

const AGENT_BLUEPRINTS: Record<
  AgentId,
  {
    folder: string;
    responsibilities: string[];
    snippet: string;
  }
> = {
  'ui-agent': {
    folder: 'agents/ui-agent/index.js',
    responsibilities: [
      'Display search results in a clean, scrollable list with source indicators and excerpts',
      'Provide collapsible panels for source, date range, and taxonomy tag filters',
      'Dispatch Search-Agent on submit and paginate results 20 at a time with Load More',
      'Expose Export (Markdown, PDF, Notion) and Share URL actions in the top header',
    ],
    snippet: `export async function execute({ mcplib, settings }) {
  const ui = new Mcplib({ el: settings.ui_container });
  ui.on('search submitted', async () => {
    const searchAgent = new SearchAgent({
      mcplib, query: settings.query, filters: settings.filters
    });
    searchAgent.on('results', (results) => {
      const ranked = executeRanker({ results, settings });
      ui.setResults(ranked.slice(0, settings.limit));
      ui.setLoadMore(ranked.length > settings.limit);
    });
  });
}`,
  },
  'query-parser': {
    folder: 'agents/query-parser-agent/index.js',
    responsibilities: [
      'Extract meaningful keywords from natural language queries',
      'Expand 5–10 semantic taxonomy variants (e.g. climate change -> global_warming, climate_crisis)',
      'Convert relative date phrases ("last year", "past 90 days") to ISO start/end dates',
      'Construct the structured deus-search-mcp query payload',
    ],
    snippet: `export async function execute({ query, filters }) {
  const { dateRange, cleaned } = parseRelativeDates(query);
  const variants = expandTaxonomySynonyms(cleaned, { max: 10 });
  return {
    query: cleaned,
    variants,
    source_filter: filters.sources,
    date_range: dateRange ?? filters.dateRange,
    tags: filters.tags,
    limit: filters.limit,
  };
}`,
  },
  'search-agent': {
    folder: 'agents/search-agent/index.js',
    responsibilities: [
      'Invoke deus-search-mcp semantic_search() for each expanded query variant',
      'Stream results incrementally as matches return rather than blocking on all 100',
      'Deduplicate merged results by note_path, preserving the highest-scoring hit',
      'Log query, timestamp, latency, and match count for analytics',
    ],
    snippet: `export async function execute({ mcplib, query, filters }) {
  const startTime = Date.now();
  const results = await mcplib.invoke_mcp_server({
    server: 'deus-search-mcp',
    tool: 'semantic_search',
    arguments: { query, source_filter: filters.sources, limit: filters.limit }
  });
  for (const result of results) mcplib.emit('result', result);
  mcplib.emit('finished', { results, query_time_ms: Date.now() - startTime });
}`,
  },
  'result-ranker': {
    folder: 'agents/result-ranker-agent/index.js',
    responsibilities: [
      '40% BM25 semantic similarity across title, tags, excerpt, and body',
      '30% tag match bonus (+20 pts when matching selected search tags)',
      '20% recency bonus (+10 pts if modified within the last 90 days)',
      '10% source authority ordering (My Notes > News > Government > Social Media)',
    ],
    snippet: `export function rankResults(candidates, filters) {
  return candidates
    .map((c) => ({
      ...c,
      score:
        c.bm25Norm * 40 +
        calcTagBonus(c, filters.tags) +
        calcRecencyBonus(c.last_modified) +
        SOURCE_AUTHORITY[c.source],
    }))
    .sort((a, b) => b.score - a.score);
}`,
  },
  'source-validator': {
    folder: 'agents/source-validator-agent/index.js',
    responsibilities: [
      'Verify reachability for every external and vault source URL',
      'Replace HTTP 404 sources automatically with cached Wayback Machine snapshots',
      'Drop offline (HTTP 503) sources and record them in the validation audit trail',
    ],
    snippet: `export async function validateSources(ranked) {
  const valid = [];
  for (const item of ranked) {
    const status = await probeUrl(item.url);
    if (status === 200) valid.push({ ...item, validation: 'live' });
    else if (status === 404) {
      valid.push({ ...item, validation: 'wayback', url: waybackLookup(item.url) });
    }
  }
  return valid;
}`,
  },
  'cite-generator': {
    folder: 'agents/cite-generator-agent/index.js',
    responsibilities: [
      'Format every result as [Title](vault-path#block-anchor) — *Source* — *Date*',
      'Append a clean > Excerpt blockquote capped to 200 characters',
      'Compile full export bundles for Markdown, Notion tables, and printable PDF reports',
    ],
    snippet: `export function formatCitation(doc) {
  const excerpt = doc.excerpt.slice(0, 200);
  return \`[\${doc.title}](\${doc.note_path}#\${doc.block_anchor}) — *\${doc.source}* — *\${doc.last_modified}*\\n\\n> \${excerpt}\`;
}`,
  },
};

export function AgentPipelineView({
  pipelineResult,
  onReplayPipeline,
  activeReplayIndex,
}: AgentPipelineViewProps) {
  const [selectedAgentId, setSelectedAgentId] = useState<AgentId>('query-parser');

  const selectedTrace =
    pipelineResult.agentTraces.find((t) => t.id === selectedAgentId) ??
    pipelineResult.agentTraces[0];
  const blueprint = AGENT_BLUEPRINTS[selectedTrace.id];

  return (
    <div className="space-y-5">
      {/* Header Row */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900 tracking-tight">
            Bluedot Six-Agent Architecture
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Interactive execution flow for query{' '}
            <span className="font-mono text-slate-900">
              &ldquo;{pipelineResult.parsedQuery.rawQuery || 'All Indexed Notes'}&rdquo;
            </span>
            . Select any agent to inspect its live inputs, outputs, and Bluedot module.
          </p>
        </div>

        <button
          type="button"
          onClick={onReplayPipeline}
          disabled={activeReplayIndex !== null}
          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-blue-600 rounded-md hover:bg-blue-700 disabled:opacity-60 transition-colors whitespace-nowrap shrink-0 self-start sm:self-auto"
        >
          <Play className="w-3.5 h-3.5" aria-hidden="true" />
          {activeReplayIndex !== null ? 'Running Pipeline...' : 'Replay Agent Flow'}
        </button>
      </div>

      {/* 2-Column Split: Bluedot Flow Diagram + Live Agent Inspector */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Left: Interactive Bluedot Diagram */}
        <section
          aria-label="Bluedot agent architecture diagram"
          className="lg:col-span-5 bg-white border border-slate-200 rounded-lg p-5"
        >
          <div className="flex items-center justify-between pb-3 mb-4 border-b border-slate-100">
            <h2 className="text-sm font-semibold text-slate-900">
              Execution Graph
            </h2>
            <span className="text-xs font-mono tabular-nums text-slate-500">
              Total {pipelineResult.mcpOutput.query_time_ms} ms
            </span>
          </div>

          <div className="flex flex-col items-stretch">
            {pipelineResult.agentTraces.map((trace, index) => {
              const isSelected = trace.id === selectedAgentId;
              const isReplayingThis = activeReplayIndex === index;
              const isPendingReplay =
                activeReplayIndex !== null && index > activeReplayIndex;

              return (
                <div key={trace.id} className="flex flex-col items-center">
                  <button
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() => setSelectedAgentId(trace.id)}
                    className={`w-full text-left p-3.5 rounded-lg border transition-colors duration-75 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 ${
                      isReplayingThis
                        ? 'bg-blue-50 border-blue-600 ring-1 ring-blue-600'
                        : isSelected
                          ? 'bg-blue-50/70 border-blue-600 ring-1 ring-blue-600'
                          : 'bg-white border-slate-200 hover:border-slate-300 hover:bg-slate-50/50'
                    } ${isPendingReplay ? 'opacity-50' : 'opacity-100'}`}
                  >
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <div className="flex items-center gap-2.5 min-w-0">
                        {/* Crisp Bluedot geometric node index */}
                        <span
                          className={`w-5 h-5 rounded-full text-[11px] font-mono tabular-nums font-semibold inline-flex items-center justify-center shrink-0 ${
                            isSelected || isReplayingThis
                              ? 'bg-blue-600 text-white'
                              : 'bg-slate-100 text-slate-700'
                          }`}
                        >
                          {index + 1}
                        </span>
                        <span className="text-sm font-semibold text-slate-900 truncate">
                          {trace.name}
                        </span>
                      </div>

                      <span className="inline-flex items-center gap-1.5 text-xs font-mono tabular-nums text-slate-500 shrink-0">
                        <CheckCircle2
                          className={`w-3.5 h-3.5 ${
                            isPendingReplay ? 'text-slate-300' : 'text-emerald-600'
                          }`}
                          aria-hidden="true"
                        />
                        {trace.durationMs} ms
                      </span>
                    </div>

                    <p className="text-xs text-slate-600 pl-7 leading-snug">
                      {trace.summary}
                    </p>
                  </button>

                  {index < pipelineResult.agentTraces.length - 1 && (
                    <div
                      aria-hidden="true"
                      className="flex flex-col items-center py-1 text-slate-300"
                    >
                      <ArrowDown
                        className={`w-4 h-4 ${
                          activeReplayIndex !== null && index < activeReplayIndex
                            ? 'text-blue-500'
                            : 'text-slate-300'
                        }`}
                      />
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>

        {/* Right: Selected Agent Live Inspector */}
        <section
          aria-label="Selected agent inspector"
          className="lg:col-span-7 bg-white border border-slate-200 rounded-lg p-6 flex flex-col justify-between gap-6"
        >
          <div className="space-y-5">
            <div className="flex flex-wrap items-baseline justify-between gap-2 pb-4 border-b border-slate-100">
              <div>
                <h2 className="text-lg font-bold text-slate-900">
                  {selectedTrace.name}
                </h2>
                <p className="text-sm text-slate-600 mt-0.5">
                  {selectedTrace.role}
                </p>
              </div>
              <span className="text-xs font-mono text-slate-500">
                {blueprint.folder}
              </span>
            </div>

            {/* Responsibilities */}
            <div>
              <h3 className="text-xs font-semibold text-slate-500 mb-2">
                Agent Responsibilities
              </h3>
              <ul className="space-y-1.5 text-sm text-slate-700 list-disc pl-5">
                {blueprint.responsibilities.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </div>

            {/* Live Stage Output */}
            <div>
              <h3 className="text-xs font-semibold text-slate-500 mb-2">
                Live Execution Output (Current Search)
              </h3>
              <pre className="p-3.5 bg-slate-50 border border-slate-200 rounded-md text-xs font-mono text-slate-800 overflow-x-auto max-h-56">
                {JSON.stringify(selectedTrace.details, null, 2)}
              </pre>
            </div>

            {/* Bluedot Module Implementation */}
            <div>
              <h3 className="text-xs font-semibold text-slate-500 mb-2">
                Bluedot Module Blueprint
              </h3>
              <pre className="p-3.5 bg-slate-900 text-slate-100 rounded-md text-xs font-mono overflow-x-auto leading-relaxed">
                {blueprint.snippet}
              </pre>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
