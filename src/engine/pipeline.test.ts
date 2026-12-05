import test from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_REFERENCE_DATE, INITIAL_CORPUS } from './corpus';
import { parseNaturalLanguageQuery } from './queryParser';
import { executeResultRanker, SOURCE_AUTHORITY_POINTS } from './resultRanker';
import { executeSourceValidator } from './sourceValidator';
import {
  formatResultCitation,
  parseSearchFromParams,
  serializeSearchToParams,
} from './citeGenerator';
import { runSearchPipelineSync } from './pipeline';
import { ALL_SOURCES, SearchFilters } from './types';

const DEFAULT_FILTERS: SearchFilters = {
  sources: [...ALL_SOURCES],
  dateRange: { start: '2020-01-01', end: '2026-12-31' },
  tags: [],
  sortBy: 'relevance',
  limit: 20,
};

test('Query-Parser expands climate change synonyms and converts relative "last year" date to 2025 ISO range', () => {
  const { parsed, mcpInput } = parseNaturalLanguageQuery(
    'climate change last year',
    DEFAULT_FILTERS,
    DEFAULT_REFERENCE_DATE
  );

  assert.equal(parsed.inferredDatePhrase, 'last year');
  assert.deepEqual(parsed.effectiveDateRange, {
    start: '2025-01-01',
    end: '2025-12-31',
  });
  assert.ok(parsed.expandedVariants.includes('global_warming'));
  assert.ok(parsed.expandedVariants.includes('climate_crisis'));
  assert.ok(parsed.expandedVariants.includes('carbon_emissions'));
  assert.ok(parsed.expandedVariants.includes('extreme_weather'));
  assert.deepEqual(mcpInput.date_range, {
    start: '2025-01-01',
    end: '2025-12-31',
  });
});

test('Result-Ranker applies 40% BM25, 30% tag bonus (+20 on active tag), 20% recency (+10 <= 90d), and 10% source authority', () => {
  const myNoteDoc = INITIAL_CORPUS.find((d) => d.id === 'doc-01')!; // my_notes, 2026-11-18 (<= 90 days)
  const socialDoc = INITIAL_CORPUS.find((d) => d.id === 'doc-27')!; // social_media, 2024-11-09 (> 90 days)

  const filtersWithTag: SearchFilters = {
    ...DEFAULT_FILTERS,
    tags: ['carbon_emissions'],
  };

  const ranked = executeResultRanker(
    [
      { doc: socialDoc, rawBm25: 10, matchedVariants: ['carbon_emissions'] },
      { doc: myNoteDoc, rawBm25: 10, matchedVariants: ['carbon_emissions'] },
    ],
    filtersWithTag,
    ['carbon_emissions'],
    DEFAULT_REFERENCE_DATE
  );

  assert.equal(ranked[0].doc.id, 'doc-01');
  assert.equal(ranked[0].scoreBreakdown.bm25, 40);
  assert.ok(ranked[0].scoreBreakdown.tagBonus >= 20);
  assert.ok(ranked[0].scoreBreakdown.recencyBonus >= 10);
  assert.equal(
    ranked[0].scoreBreakdown.sourceAuthority,
    SOURCE_AUTHORITY_POINTS.my_notes
  );
  assert.ok(
    ranked[0].scoreBreakdown.sourceAuthority >
      ranked[1].scoreBreakdown.sourceAuthority
  );
});

test('Source-Validator replaces 404 sources with Wayback Machine snapshot and drops 503 offline sources', () => {
  const liveDoc = INITIAL_CORPUS.find((d) => d.http_status === 200)!;
  const missingDoc = INITIAL_CORPUS.find((d) => d.http_status === 404)!;
  const offlineDoc = INITIAL_CORPUS.find((d) => d.http_status === 503)!;

  const stubScore = {
    bm25: 30,
    tagBonus: 10,
    recencyBonus: 10,
    sourceAuthority: 5.5,
    total: 55.5,
  };

  const validation = executeSourceValidator([
    { doc: liveDoc, scoreBreakdown: stubScore, matchedVariants: [] },
    { doc: missingDoc, scoreBreakdown: stubScore, matchedVariants: [] },
    { doc: offlineDoc, scoreBreakdown: stubScore, matchedVariants: [] },
  ]);

  assert.equal(validation.validResults.length, 2);
  assert.equal(validation.droppedResults.length, 1);
  assert.equal(validation.droppedResults[0].doc.id, offlineDoc.id);
  assert.equal(validation.waybackCount, 1);

  const waybackEntry = validation.validResults.find((r) => r.doc.id === missingDoc.id)!;
  assert.equal(waybackEntry.validationStatus, 'wayback');
  assert.ok(waybackEntry.resolvedUrl.startsWith('https://web.archive.org/'));
});

test('Cite-Generator outputs exact Markdown link, block anchor, source, date, and <=200 char excerpt', () => {
  const doc = INITIAL_CORPUS[0];
  const citation = formatResultCitation(doc);

  assert.ok(
    citation.startsWith(
      `[${doc.title}](${doc.note_path}#${doc.block_anchor}) — *My Notes* — *${doc.last_modified}*`
    )
  );
  const blockquoteLine = citation.split('\n\n> ')[1];
  assert.ok(blockquoteLine.length <= 200);
});

test('Full 6-agent pipeline returns deduplicated validated results, 6 traces, and respects filters', () => {
  const result = runSearchPipelineSync(
    INITIAL_CORPUS,
    'climate change last year',
    DEFAULT_FILTERS,
    DEFAULT_REFERENCE_DATE
  );

  assert.equal(result.agentTraces.length, 6);
  assert.ok(result.results.length > 0);
  // All returned items must fall within 2025 due to "last year"
  for (const item of result.results) {
    assert.ok(item.doc.last_modified >= '2025-01-01');
    assert.ok(item.doc.last_modified <= '2025-12-31');
  }
  // The 503 offline mirror from 2025 should have been dropped by Source-Validator
  assert.ok(result.droppedResults.some((d) => d.doc.id === 'doc-28'));
});

test('Share URL serializer round-trips query, sources, tags, dates, and sort mode', () => {
  const filters: SearchFilters = {
    sources: ['my_notes', 'government'],
    dateRange: { start: '2025-01-01', end: '2025-12-31' },
    tags: ['climate_crisis', 'mcp'],
    sortBy: 'date',
    limit: 20,
  };
  const qs = serializeSearchToParams('climate change', filters);
  const restored = parseSearchFromParams(qs, DEFAULT_FILTERS);

  assert.equal(restored.query, 'climate change');
  assert.deepEqual(restored.filters.sources, ['my_notes', 'government']);
  assert.deepEqual(restored.filters.tags, ['climate_crisis', 'mcp']);
  assert.deepEqual(restored.filters.dateRange, {
    start: '2025-01-01',
    end: '2025-12-31',
  });
  assert.equal(restored.filters.sortBy, 'date');
});
