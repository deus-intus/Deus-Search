import { useState } from 'react';
import { ChevronDown, ChevronRight, Plus, RotateCcw } from 'lucide-react';
import {
  ALL_SOURCES,
  DateRange,
  SearchFilters,
  SOURCE_LABELS,
  SourceType,
} from '../engine/types';

interface FilterSidebarProps {
  filters: SearchFilters;
  allTags: string[];
  sourceCounts: Record<SourceType, number>;
  hasActiveFilters: boolean;
  onToggleSource: (source: SourceType) => void;
  onChangeDateRange: (range: DateRange) => void;
  onToggleTag: (tag: string) => void;
  onResetFilters: () => void;
  onOpenAddNote: () => void;
}

const DATE_PRESETS: Array<{ label: string; range: DateRange }> = [
  { label: 'All Time', range: { start: '2020-01-01', end: '2026-12-31' } },
  { label: '2026 Only', range: { start: '2026-01-01', end: '2026-12-31' } },
  { label: '2025 Only', range: { start: '2025-01-01', end: '2025-12-31' } },
  { label: 'Last 90 Days', range: { start: '2026-09-06', end: '2026-12-05' } },
];

export function FilterSidebar({
  filters,
  allTags,
  sourceCounts,
  hasActiveFilters,
  onToggleSource,
  onChangeDateRange,
  onToggleTag,
  onResetFilters,
  onOpenAddNote,
}: FilterSidebarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [openSources, setOpenSources] = useState(true);
  const [openDates, setOpenDates] = useState(true);
  const [openTags, setOpenTags] = useState(true);
  const [tagSearch, setTagSearch] = useState('');

  const filteredTags = allTags.filter((tag) =>
    tag.toLowerCase().includes(tagSearch.trim().toLowerCase())
  );

  return (
    <aside
      aria-label="Search filters"
      className="w-full lg:w-[264px] shrink-0 bg-white border border-slate-200 rounded-lg p-4 self-start"
    >
      <div className="flex items-center justify-between lg:pb-3 lg:border-b lg:border-slate-100">
        <button
          type="button"
          aria-expanded={mobileOpen}
          onClick={() => setMobileOpen((v) => !v)}
          className="lg:hidden flex items-center gap-1.5 text-sm font-semibold text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 rounded"
        >
          {mobileOpen ? (
            <ChevronDown className="w-4 h-4 text-slate-500" aria-hidden="true" />
          ) : (
            <ChevronRight className="w-4 h-4 text-slate-500" aria-hidden="true" />
          )}
          <span>Filters</span>
        </button>
        <h2 className="hidden lg:block text-sm font-semibold text-slate-900">Filters</h2>
        {hasActiveFilters && (
          <button
            type="button"
            onClick={onResetFilters}
            className="inline-flex items-center gap-1 text-xs font-medium text-blue-600 hover:text-blue-800 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 rounded"
          >
            <RotateCcw className="w-3 h-3" aria-hidden="true" />
            Reset
          </button>
        )}
      </div>

      <div className={`${mobileOpen ? 'block mt-3 pt-3 border-t border-slate-100' : 'hidden'} lg:block lg:mt-0 lg:pt-0 lg:border-t-0`}>

      {/* Collapsible Source Filter */}
      <div className="py-3 border-b border-slate-100">
        <button
          type="button"
          aria-expanded={openSources}
          onClick={() => setOpenSources((v) => !v)}
          className="w-full flex items-center justify-between text-left text-xs font-semibold text-slate-700 py-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 rounded"
        >
          <span>Source</span>
          {openSources ? (
            <ChevronDown className="w-3.5 h-3.5 text-slate-400" aria-hidden="true" />
          ) : (
            <ChevronRight className="w-3.5 h-3.5 text-slate-400" aria-hidden="true" />
          )}
        </button>

        {openSources && (
          <div className="mt-2 space-y-1.5">
            {ALL_SOURCES.map((source) => {
              const checked = filters.sources.includes(source);
              return (
                <label
                  key={source}
                  className="flex items-center justify-between gap-2 py-1 px-1.5 rounded hover:bg-slate-50 cursor-pointer text-sm text-slate-700"
                >
                  <span className="flex items-center gap-2 min-w-0">
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => onToggleSource(source)}
                      className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-600"
                    />
                    <span className="truncate">{SOURCE_LABELS[source]}</span>
                  </span>
                  <span className="text-xs font-mono tabular-nums text-slate-400">
                    {sourceCounts[source] ?? 0}
                  </span>
                </label>
              );
            })}
          </div>
        )}
      </div>

      {/* Collapsible Date Range Filter */}
      <div className="py-3 border-b border-slate-100">
        <button
          type="button"
          aria-expanded={openDates}
          onClick={() => setOpenDates((v) => !v)}
          className="w-full flex items-center justify-between text-left text-xs font-semibold text-slate-700 py-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 rounded"
        >
          <span>Date Range</span>
          {openDates ? (
            <ChevronDown className="w-3.5 h-3.5 text-slate-400" aria-hidden="true" />
          ) : (
            <ChevronRight className="w-3.5 h-3.5 text-slate-400" aria-hidden="true" />
          )}
        </button>

        {openDates && (
          <div className="mt-2.5 space-y-2.5">
            <div className="grid grid-cols-1 gap-2">
              <label className="block">
                <span className="block text-xs text-slate-500 mb-1">Start date</span>
                <input
                  type="date"
                  aria-label="Start date"
                  value={filters.dateRange.start}
                  onChange={(e) =>
                    onChangeDateRange({ ...filters.dateRange, start: e.target.value })
                  }
                  className="w-full px-2.5 py-1.5 text-xs font-mono tabular-nums text-slate-800 bg-slate-50 border border-slate-200 rounded-md focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </label>
              <label className="block">
                <span className="block text-xs text-slate-500 mb-1">End date</span>
                <input
                  type="date"
                  aria-label="End date"
                  value={filters.dateRange.end}
                  onChange={(e) =>
                    onChangeDateRange({ ...filters.dateRange, end: e.target.value })
                  }
                  className="w-full px-2.5 py-1.5 text-xs font-mono tabular-nums text-slate-800 bg-slate-50 border border-slate-200 rounded-md focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </label>
            </div>

            <div className="grid grid-cols-2 gap-1.5 pt-1">
              {DATE_PRESETS.map((preset) => {
                const isSelected =
                  filters.dateRange.start === preset.range.start &&
                  filters.dateRange.end === preset.range.end;
                return (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() => onChangeDateRange(preset.range)}
                    className={`px-2 py-1.5 text-xs font-medium rounded border text-left transition-colors whitespace-nowrap truncate ${
                      isSelected
                        ? 'bg-blue-50 border-blue-200 text-blue-700'
                        : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                    }`}
                  >
                    {preset.label}
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Collapsible Tags Filter */}
      <div className="py-3 border-b border-slate-100">
        <button
          type="button"
          aria-expanded={openTags}
          onClick={() => setOpenTags((v) => !v)}
          className="w-full flex items-center justify-between text-left text-xs font-semibold text-slate-700 py-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 rounded"
        >
          <span>
            Taxonomy Tags
            {filters.tags.length > 0 && (
              <span className="ml-1.5 font-mono text-blue-600">
                ({filters.tags.length})
              </span>
            )}
          </span>
          {openTags ? (
            <ChevronDown className="w-3.5 h-3.5 text-slate-400" aria-hidden="true" />
          ) : (
            <ChevronRight className="w-3.5 h-3.5 text-slate-400" aria-hidden="true" />
          )}
        </button>

        {openTags && (
          <div className="mt-2 space-y-2">
            <input
              type="text"
              aria-label="Filter taxonomy tags"
              placeholder="Filter tags..."
              value={tagSearch}
              onChange={(e) => setTagSearch(e.target.value)}
              className="w-full px-2.5 py-1.5 text-xs text-slate-800 bg-slate-50 border border-slate-200 rounded-md focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
            <div className="max-h-48 overflow-y-auto space-y-1 pr-1">
              {filteredTags.map((tag) => {
                const active = filters.tags.includes(tag);
                return (
                  <button
                    key={tag}
                    type="button"
                    aria-pressed={active}
                    onClick={() => onToggleTag(tag)}
                    className={`w-full flex items-center justify-between px-2 py-1.5 text-xs font-mono rounded text-left transition-colors ${
                      active
                        ? 'bg-blue-50 text-blue-700 font-medium'
                        : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                    }`}
                  >
                    <span className="truncate">{tag}</span>
                    {active && <span className="text-[11px] font-sans">Active</span>}
                  </button>
                );
              })}
              {filteredTags.length === 0 && (
                <p className="text-xs text-slate-400 py-2">No matching tags</p>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Add Note to Local Vault */}
      <div className="pt-3">
        <button
          type="button"
          onClick={onOpenAddNote}
          className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-slate-50 border border-slate-200 rounded-md hover:bg-slate-100 hover:text-slate-900 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
        >
          <Plus className="w-3.5 h-3.5" aria-hidden="true" />
          Add Note to Vault
        </button>
      </div>
      </div>
    </aside>
  );
}
