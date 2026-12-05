import { FormEvent, useEffect, useState } from 'react';
import { Check, Copy, Play } from 'lucide-react';
import {
  PipelineExecutionResult,
  QueryAnalyticsEntry,
  SortBy,
} from '../engine/types';

interface McpInspectorViewProps {
  pipelineResult: PipelineExecutionResult;
  analyticsLog: QueryAnalyticsEntry[];
  onExecuteMcpTool: (query: string, limit: number, sortBy: SortBy) => void;
}

export function McpInspectorView({
  pipelineResult,
  analyticsLog,
  onExecuteMcpTool,
}: McpInspectorViewProps) {
  const [toolQuery, setToolQuery] = useState(pipelineResult.parsedQuery.rawQuery);
  const [toolLimit, setToolLimit] = useState(pipelineResult.mcpInput.limit);
  const [toolSort, setToolSort] = useState<SortBy>(pipelineResult.mcpInput.sort_by);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  useEffect(() => {
    setToolQuery(pipelineResult.parsedQuery.rawQuery);
    setToolLimit(pipelineResult.mcpInput.limit);
    setToolSort(pipelineResult.mcpInput.sort_by);
  }, [
    pipelineResult.parsedQuery.rawQuery,
    pipelineResult.mcpInput.limit,
    pipelineResult.mcpInput.sort_by,
  ]);

  const handleCopyJson = async (key: string, payload: unknown) => {
    try {
      await navigator.clipboard.writeText(JSON.stringify(payload, null, 2));
    } catch {
      // Clipboard fallback
    }
    setCopiedKey(key);
    window.setTimeout(() => setCopiedKey(null), 1600);
  };

  const handleInvokeTool = (e: FormEvent) => {
    e.preventDefault();
    const clampedLimit = Math.max(1, Math.min(100, Number(toolLimit) || 20));
    onExecuteMcpTool(toolQuery, clampedLimit, toolSort);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold text-slate-900 tracking-tight">
          MCP Server Blueprint &amp; Inspector
        </h1>
        <p className="text-sm text-slate-600 mt-1">
          Inspect live <span className="font-mono text-slate-900">deus-search-mcp</span>{' '}
          tool contracts, invoke <span className="font-mono text-slate-900">semantic_search()</span>{' '}
          directly, and audit query analytics.
        </p>
      </div>

      {/* Direct MCP Tool Invoker */}
      <section className="bg-white border border-slate-200 rounded-lg p-5">
        <h2 className="text-sm font-semibold text-slate-900 mb-3">
          Invoke deus-search-mcp · semantic_search
        </h2>
        <form
          onSubmit={handleInvokeTool}
          className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end"
        >
          <label className="md:col-span-6 block">
            <span className="block text-xs font-medium text-slate-600 mb-1">
              query (string)
            </span>
            <input
              type="text"
              value={toolQuery}
              onChange={(e) => setToolQuery(e.target.value)}
              placeholder="e.g., climate change last year"
              className="w-full h-10 px-3 text-sm font-mono text-slate-900 bg-slate-50 border border-slate-200 rounded-md focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </label>

          <label className="md:col-span-2 block">
            <span className="block text-xs font-medium text-slate-600 mb-1">
              limit (1–100)
            </span>
            <input
              type="number"
              min={1}
              max={100}
              value={toolLimit}
              onChange={(e) => setToolLimit(Number(e.target.value))}
              className="w-full h-10 px-3 text-sm font-mono tabular-nums text-slate-900 bg-slate-50 border border-slate-200 rounded-md focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </label>

          <label className="md:col-span-2 block">
            <span className="block text-xs font-medium text-slate-600 mb-1">
              sort_by
            </span>
            <select
              value={toolSort}
              onChange={(e) => setToolSort(e.target.value as SortBy)}
              className="w-full h-10 px-3 text-sm font-mono text-slate-900 bg-slate-50 border border-slate-200 rounded-md focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-600"
            >
              <option value="relevance">relevance</option>
              <option value="date">date</option>
              <option value="source">source</option>
            </select>
          </label>

          <div className="md:col-span-2">
            <button
              type="submit"
              className="w-full h-10 inline-flex items-center justify-center gap-1.5 px-4 text-xs font-medium text-white bg-blue-600 rounded-md hover:bg-blue-700 transition-colors whitespace-nowrap"
            >
              <Play className="w-3.5 h-3.5" aria-hidden="true" />
              Run Tool
            </button>
          </div>
        </form>
      </section>

      {/* Client Request & Server Response JSON Side-by-Side */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
        <section className="bg-white border border-slate-200 rounded-lg p-5 flex flex-col min-w-0">
          <div className="flex items-center justify-between pb-3 mb-3 border-b border-slate-100">
            <div>
              <h2 className="text-sm font-semibold text-slate-900">
                Client Payload &amp; MCP Server Input
              </h2>
              <p className="text-xs text-slate-500">
                search_engine_client · deus-search-mcp
              </p>
            </div>
            <button
              type="button"
              onClick={() =>
                handleCopyJson('request', {
                  client: pipelineResult.clientRequest,
                  mcp_input: pipelineResult.mcpInput,
                })
              }
              className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded"
            >
              {copiedKey === 'request' ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-600" aria-hidden="true" />
                  Copied
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                  Copy JSON
                </>
              )}
            </button>
          </div>
          <pre className="flex-1 p-3.5 bg-slate-900 text-slate-100 rounded-md text-xs font-mono overflow-y-auto max-h-96 leading-relaxed whitespace-pre-wrap break-words">
            {JSON.stringify(
              {
                client: pipelineResult.clientRequest,
                mcp_tool_call: {
                  server: 'deus-search-mcp',
                  tool: 'semantic_search',
                  inputs: pipelineResult.mcpInput,
                },
              },
              null,
              2
            )}
          </pre>
        </section>

        <section className="bg-white border border-slate-200 rounded-lg p-5 flex flex-col min-w-0">
          <div className="flex items-center justify-between pb-3 mb-3 border-b border-slate-100">
            <div>
              <h2 className="text-sm font-semibold text-slate-900">
                MCP Server Output
              </h2>
              <p className="text-xs text-slate-500 font-mono tabular-nums">
                {pipelineResult.mcpOutput.total_matches} total_matches ·{' '}
                {pipelineResult.mcpOutput.query_time_ms} ms
              </p>
            </div>
            <button
              type="button"
              onClick={() => handleCopyJson('response', pipelineResult.mcpOutput)}
              className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded"
            >
              {copiedKey === 'response' ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-600" aria-hidden="true" />
                  Copied
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                  Copy JSON
                </>
              )}
            </button>
          </div>
          <pre className="flex-1 p-3.5 bg-slate-900 text-slate-100 rounded-md text-xs font-mono overflow-y-auto max-h-96 leading-relaxed whitespace-pre-wrap break-words">
            {JSON.stringify(pipelineResult.mcpOutput, null, 2)}
          </pre>
        </section>
      </div>

      {/* Query Analytics Log Table */}
      <section className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
          <div>
            <h2 className="text-sm font-semibold text-slate-900">
              Search-Agent Query Analytics Log
            </h2>
            <p className="text-xs text-slate-500">
              Session audit trail recorded by Search-Agent on each MCP invocation
            </p>
          </div>
          <span className="text-xs font-mono tabular-nums text-slate-500">
            {analyticsLog.length} {analyticsLog.length === 1 ? 'query' : 'queries'}
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-500">
                <th className="py-2.5 px-5">Query</th>
                <th className="py-2.5 px-4">Expanded Variants</th>
                <th className="py-2.5 px-4 text-right">Matches</th>
                <th className="py-2.5 px-4 text-right">Latency</th>
                <th className="py-2.5 px-5 text-right">Timestamp</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {analyticsLog.map((entry) => (
                <tr key={entry.id} className="hover:bg-slate-50/70">
                  <td className="py-2.5 px-5 font-medium text-slate-900">
                    {entry.query}
                  </td>
                  <td className="py-2.5 px-4 font-mono text-slate-500 max-w-xs truncate">
                    {entry.expandedTerms.length > 0
                      ? entry.expandedTerms.join(', ')
                      : '—'}
                  </td>
                  <td className="py-2.5 px-4 text-right font-mono tabular-nums text-slate-800">
                    {entry.totalMatches}
                  </td>
                  <td className="py-2.5 px-4 text-right font-mono tabular-nums text-slate-800">
                    {entry.queryTimeMs} ms
                  </td>
                  <td className="py-2.5 px-5 text-right font-mono tabular-nums text-slate-500 whitespace-nowrap">
                    {entry.timestamp.slice(11, 19)} UTC
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
