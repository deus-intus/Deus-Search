import { useState } from 'react';
import { Check, Copy, ExternalLink, X } from 'lucide-react';
import { formatResultCitation } from '../engine/citeGenerator';
import { KnowledgeDocument, SOURCE_LABELS } from '../engine/types';

interface NoteReaderModalProps {
  document: KnowledgeDocument | null;
  onClose: () => void;
}

export function NoteReaderModal({ document: doc, onClose }: NoteReaderModalProps) {
  const [copied, setCopied] = useState(false);

  if (!doc) return null;

  const citation = formatResultCitation(doc);

  const handleCopyCitation = async () => {
    try {
      await navigator.clipboard.writeText(citation);
    } catch {
      // Clipboard fallback
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="note-reader-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4"
    >
      <div className="w-full max-w-3xl max-h-[85vh] bg-white border border-slate-200 rounded-lg shadow-lg flex flex-col overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex items-start justify-between gap-4">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500 mb-1">
              <span className="font-semibold text-blue-700">
                {SOURCE_LABELS[doc.source]}
              </span>
              <span aria-hidden="true">·</span>
              <time dateTime={doc.last_modified} className="font-mono tabular-nums">
                {doc.last_modified}
              </time>
              <span aria-hidden="true">·</span>
              <span className="font-mono break-all">
                {doc.note_path}#{doc.block_anchor}
              </span>
            </div>
            <h2
              id="note-reader-title"
              className="text-lg font-bold text-slate-900 leading-snug"
            >
              {doc.title}
            </h2>
          </div>

          <button
            type="button"
            aria-label="Close note reader"
            onClick={onClose}
            className="p-1.5 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-md shrink-0"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5">
          <div className="text-xs font-mono text-slate-500">
            Tags: {doc.tags.join(' / ')}
          </div>

          <div className="text-sm text-slate-800 leading-relaxed whitespace-pre-wrap font-sans max-w-[75ch]">
            {doc.body}
          </div>
        </div>

        <div className="px-6 py-3.5 bg-slate-50 border-t border-slate-200 flex flex-wrap items-center justify-between gap-2">
          <a
            href={doc.url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-slate-900"
          >
            <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
            Open URI ({doc.url.startsWith('obsidian://') ? 'Obsidian' : 'Source'})
          </a>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleCopyCitation}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-800 bg-white border border-slate-200 rounded-md hover:bg-slate-100"
            >
              {copied ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-600" aria-hidden="true" />
                  Citation Copied
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                  Copy Citation
                </>
              )}
            </button>
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-medium text-white bg-blue-600 rounded-md hover:bg-blue-700"
            >
              Done
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
