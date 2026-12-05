import { useState } from 'react';
import {
  Archive,
  BarChart2,
  BookOpen,
  Check,
  Copy,
  ExternalLink,
  Quote,
  ShieldCheck,
} from 'lucide-react';
import {
  KnowledgeDocument,
  SOURCE_LABELS,
  SourceType,
  ValidatedSearchResult,
} from '../engine/types';

interface ResultCardProps {
  result: ValidatedSearchResult;
  rank: number;
  highlightTerms: string[];
  onClickTag: (tag: string) => void;
  onOpenNote: (doc: KnowledgeDocument) => void;
}

const SOURCE_ACCENT_TEXT: Record<SourceType, string> = {
  my_notes: 'text-blue-700',
  government: 'text-emerald-700',
  news: 'text-amber-700',
  social_media: 'text-slate-600',
};

function highlightText(text: string, terms: string[]) {
  const cleanTerms = terms
    .flatMap((t) => t.split(/[_\s]+/))
    .map((t) => t.trim())
    .filter((t) => t.length >= 3);

  if (cleanTerms.length === 0) return text;

  const escaped = cleanTerms.map((t) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
  const regex = new RegExp(`(${escaped.join('|')})`, 'gi');
  const parts = text.split(regex);

  return parts.map((part, idx) =>
    idx % 2 === 1 ? (
      <mark
        key={idx}
        className="bg-blue-50 text-blue-900 font-medium px-0.5 rounded-xs"
      >
        {part}
      </mark>
    ) : (
      part
    )
  );
}

export function ResultCard({
  result,
  rank,
  highlightTerms,
  onClickTag,
  onOpenNote,
}: ResultCardProps) {
  const [activePanel, setActivePanel] = useState<'none' | 'score' | 'cite'>('none');
  const [copiedCite, setCopiedCite] = useState(false);

  const { doc, scoreBreakdown, validationStatus, resolvedUrl, formattedCitation } =
    result;
  const isLocalVaultNote = doc.source === 'my_notes';

  const handleCopyCitation = async () => {
    try {
      await navigator.clipboard.writeText(formattedCitation);
    } catch {
      // Clipboard fallback
    }
    setCopiedCite(true);
    window.setTimeout(() => setCopiedCite(false), 1800);
  };

  const togglePanel = (panel: 'score' | 'cite') => {
    setActivePanel((current) => (current === panel ? 'none' : panel));
  };

  return (
    <article
      data-testid="search-result-card"
      className="py-5 border-b border-slate-200/80 last:border-b-0"
    >
      {/* Top unboxed breadcrumb metadata row */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 mb-1">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 min-w-0">
          <span className="font-mono tabular-nums text-slate-400">
            {String(rank).padStart(2, '0')}
          </span>
          <span aria-hidden="true">·</span>
          <span className={`font-semibold ${SOURCE_ACCENT_TEXT[doc.source]}`}>
            {SOURCE_LABELS[doc.source]}
          </span>
          <span aria-hidden="true">·</span>
          {doc.dateVerified === false ? (
            <span className="font-mono text-slate-500">Live Web</span>
          ) : (
            <time dateTime={doc.last_modified} className="font-mono tabular-nums">
              {doc.last_modified}
            </time>
          )}
          <span aria-hidden="true">·</span>
          <span className="font-mono text-slate-500 truncate max-w-[220px] sm:max-w-[460px]">
            {isLocalVaultNote
              ? `${doc.note_path}#${doc.block_anchor}`
              : doc.note_path}
          </span>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          {validationStatus === 'wayback' ? (
            <span
              className="inline-flex items-center gap-1 text-amber-700 font-medium"
              title="Original URL returned 404; substituted with Wayback Machine archive"
            >
              <Archive className="w-3.5 h-3.5" aria-hidden="true" />
              Wayback Cached
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 text-emerald-700 font-medium">
              <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
              Verified
            </span>
          )}
        </div>
      </div>

      {/* Google-style clickable Title */}
      <h3 className="text-lg font-medium leading-snug mb-1.5">
        {isLocalVaultNote ? (
          <button
            type="button"
            onClick={() => onOpenNote(doc)}
            className="text-left text-blue-700 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 rounded"
          >
            {doc.title}
          </button>
        ) : (
          <a
            href={resolvedUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="text-blue-700 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 rounded"
          >
            {doc.title}
          </a>
        )}
      </h3>

      {/* Excerpt */}
      <p className="text-sm text-slate-600 leading-relaxed mb-2.5 max-w-[72ch]">
        {highlightText(doc.excerpt, highlightTerms)}
      </p>

      {/* Quiet bottom metadata + inline tools */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
          <span className="font-mono tabular-nums text-slate-700 font-medium">
            Score {scoreBreakdown.total.toFixed(1)}
          </span>
          {doc.tags.length > 0 && (
            <>
              <span aria-hidden="true">·</span>
              <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                {doc.tags.slice(0, 5).map((tag, i) => (
                  <span key={tag} className="inline-flex items-center gap-2">
                    {i > 0 && <span aria-hidden="true">/</span>}
                    <button
                      type="button"
                      onClick={() => onClickTag(tag)}
                      className="font-mono text-slate-500 hover:text-blue-700 hover:underline rounded"
                    >
                      {tag}
                    </button>
                  </span>
                ))}
              </div>
            </>
          )}
        </div>

        <div className="flex items-center gap-1 shrink-0">
          {isLocalVaultNote && (
            <button
              type="button"
              onClick={() => onOpenNote(doc)}
              className="inline-flex items-center gap-1 px-2 py-1 text-xs font-medium text-slate-600 hover:bg-slate-100 hover:text-slate-900 rounded transition-colors whitespace-nowrap"
            >
              <BookOpen className="w-3.5 h-3.5" aria-hidden="true" />
              Read
            </button>
          )}

          <button
            type="button"
            aria-expanded={activePanel === 'score'}
            onClick={() => togglePanel('score')}
            className={`inline-flex items-center gap-1 px-2 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap ${
              activePanel === 'score'
                ? 'bg-slate-900 text-white'
                : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
            }`}
          >
            <BarChart2 className="w-3.5 h-3.5" aria-hidden="true" />
            Ranking
          </button>

          <button
            type="button"
            aria-expanded={activePanel === 'cite'}
            onClick={() => togglePanel('cite')}
            className={`inline-flex items-center gap-1 px-2 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap ${
              activePanel === 'cite'
                ? 'bg-blue-600 text-white'
                : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
            }`}
          >
            <Quote className="w-3.5 h-3.5" aria-hidden="true" />
            Cite
          </button>

          {!isLocalVaultNote && (
            <a
              href={resolvedUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 px-2 py-1 text-xs font-medium text-slate-600 hover:bg-slate-100 hover:text-slate-900 rounded transition-colors whitespace-nowrap"
            >
              <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
              Open
            </a>
          )}
        </div>
      </div>

      {/* Expandable Result-Ranker Breakdown */}
      {activePanel === 'score' && (
        <div className="mt-3 pt-3 border-t border-slate-100 bg-slate-50/70 rounded-md p-3.5">
          <div className="flex items-center justify-between text-xs text-slate-500 mb-2.5">
            <span className="font-medium text-slate-700">
              Result-Ranker Composite Breakdown
            </span>
            <span className="font-mono tabular-nums font-semibold text-slate-900">
              {scoreBreakdown.total.toFixed(1)} / 100
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {[
              { label: 'BM25 Semantic (40%)', value: scoreBreakdown.bm25, max: 40 },
              { label: 'Tag Bonus (30%)', value: scoreBreakdown.tagBonus, max: 30 },
              { label: 'Recency Bonus (20%)', value: scoreBreakdown.recencyBonus, max: 20 },
              {
                label: 'Source Authority (10%)',
                value: scoreBreakdown.sourceAuthority,
                max: 10,
              },
            ].map((metric) => (
              <div key={metric.label} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-600">{metric.label}</span>
                  <span className="font-mono tabular-nums font-medium text-slate-900">
                    {metric.value.toFixed(1)}/{metric.max}
                  </span>
                </div>
                <div className="h-1.5 w-full bg-slate-200/70 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-blue-600 rounded-full"
                    style={{ width: `${Math.min(100, (metric.value / metric.max) * 100)}%` }}
                  />
                </div>
              </div>
            ))}
          </div>

          {result.matchedVariants.length > 0 && (
            <p className="mt-2.5 text-xs text-slate-500">
              Matched variants:{' '}
              <span className="font-mono text-slate-700">
                {result.matchedVariants.join(', ')}
              </span>
            </p>
          )}
        </div>
      )}

      {/* Expandable Cite-Generator Output */}
      {activePanel === 'cite' && (
        <div className="mt-3 pt-3 border-t border-slate-100">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-medium text-slate-700">
              Cite-Generator Markdown Citation
            </span>
            <button
              type="button"
              onClick={handleCopyCitation}
              className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-blue-700 bg-blue-50 hover:bg-blue-100 rounded transition-colors"
            >
              {copiedCite ? (
                <>
                  <Check className="w-3.5 h-3.5" aria-hidden="true" />
                  Copied
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                  Copy Citation
                </>
              )}
            </button>
          </div>
          <pre className="p-3 bg-slate-50 border border-slate-200 rounded-md text-xs font-mono text-slate-800 whitespace-pre-wrap break-words">
            {formattedCitation}
          </pre>
        </div>
      )}
    </article>
  );
}
