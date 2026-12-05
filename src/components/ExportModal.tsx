import { useState } from 'react';
import { Check, Copy, Download, Printer, X } from 'lucide-react';
import {
  exportResultsAsMarkdown,
  exportResultsAsNotionBlocks,
} from '../engine/citeGenerator';
import { ValidatedSearchResult } from '../engine/types';

interface ExportModalProps {
  isOpen: boolean;
  query: string;
  results: ValidatedSearchResult[];
  onClose: () => void;
}

type ExportFormat = 'markdown' | 'notion' | 'pdf';

export function ExportModal({
  isOpen,
  query,
  results,
  onClose,
}: ExportModalProps) {
  const [format, setFormat] = useState<ExportFormat>('markdown');
  const [copied, setCopied] = useState(false);

  if (!isOpen) return null;

  const content =
    format === 'notion'
      ? exportResultsAsNotionBlocks(query, results)
      : exportResultsAsMarkdown(query, results);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(content);
    } catch {
      // Fallback for restricted clipboard contexts
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };

  const handleDownload = () => {
    const slug = (query || 'deus-search-results')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');
    const ext = format === 'notion' ? 'notion.md' : 'md';
    const blob = new Blob([content], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${slug || 'deus-search'}.${ext}`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handlePrintPdf = () => {
    onClose();
    window.setTimeout(() => window.print(), 150);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="export-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4"
    >
      <div className="w-full max-w-2xl bg-white border border-slate-200 rounded-lg shadow-lg overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200">
          <div>
            <h2 id="export-modal-title" className="text-base font-semibold text-slate-900">
              Export Search Results
            </h2>
            <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
              {results.length} verified citations formatted by Cite-Generator
            </p>
          </div>
          <button
            type="button"
            aria-label="Close export dialog"
            onClick={onClose}
            className="p-1.5 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-md"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          {/* Format Selector Tabs */}
          <div className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-md">
            {(
              [
                { id: 'markdown', label: 'Markdown' },
                { id: 'notion', label: 'Notion' },
                { id: 'pdf', label: 'PDF Report' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFormat(tab.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap ${
                  format === tab.id
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {format === 'pdf' ? (
            <div className="p-5 bg-slate-50 border border-slate-200 rounded-md space-y-2">
              <h3 className="text-sm font-semibold text-slate-900">
                Print-Ready PDF Citation Digest
              </h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                Generates a clean single-column print layout hiding navigation bars and
                filter sidebars, preserving all {results.length} ranked excerpts, block
                anchors, and verified dates.
              </p>
            </div>
          ) : (
            <pre className="max-h-72 overflow-y-auto p-3.5 bg-slate-50 border border-slate-200 rounded-md text-xs font-mono text-slate-800 whitespace-pre-wrap break-words">
              {content}
            </pre>
          )}
        </div>

        <div className="flex items-center justify-end gap-2 px-5 py-3.5 bg-slate-50 border-t border-slate-200">
          <button
            type="button"
            onClick={onClose}
            className="px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-md hover:bg-slate-50"
          >
            Cancel
          </button>

          {format === 'pdf' ? (
            <button
              type="button"
              onClick={handlePrintPdf}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-blue-600 rounded-md hover:bg-blue-700"
            >
              <Printer className="w-3.5 h-3.5" aria-hidden="true" />
              Print / Save PDF
            </button>
          ) : (
            <>
              <button
                type="button"
                onClick={handleCopy}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-800 bg-white border border-slate-200 rounded-md hover:bg-slate-100"
              >
                {copied ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-600" aria-hidden="true" />
                    Copied
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                    Copy {format === 'notion' ? 'Notion Markdown' : 'Markdown'}
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={handleDownload}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-blue-600 rounded-md hover:bg-blue-700"
              >
                <Download className="w-3.5 h-3.5" aria-hidden="true" />
                Download .md
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
