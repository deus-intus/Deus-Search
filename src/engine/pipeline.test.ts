import test from 'node:test';
import assert from 'node:assert/strict';
import { parseNaturalLanguageQuery } from './queryParser';
import { executeResultRanker, SOURCE_AUTHORITY_POINTS } from './resultRanker';
import { executeSourceValidator } from './sourceValidator';
import {
  formatResultCitation,
  parseSearchFromParams,
  serializeSearchToParams,
} from './citeGenerator';
import { runSearchPipelineSync } from './pipeline';
import { ALL_SOURCES, KnowledgeDocument, SearchFilters } from './types';

// Deterministic test-only fixtures (never shipped in app code)
const TEST_REF_DATE = '2026-06-15';

const TEST_FIXTURES: KnowledgeDocument[] = [
  {
    id: 'test-note-recent',
    note_path: 'vault/climate/carbon-note.md',
    block_anchor: 'sec-1',
    page_number: 1,
    title: 'Carbon Emissions Field Synthesis',
    excerpt: 'Measured carbon emissions across urban transit networks during 2025 and 2026.',
    body: 'Measured carbon emissions and global warming indicators across urban transit networks.',
    source: 'my_notes',
    tags: ['carbon_emissions', 'climate_crisis'],
    last_modified: '2026-05-20',
    url: 'obsidian://open?file=vault/climate/carbon-note.md',
    http_status: 200,
  },
  {
    id: 'test-gov-2025',
    note_path: 'gov/epa-2025.md',
    block_anchor: 'sec-2',
    page_number: 4,
    title: 'Annual Climate Crisis Assessment 2025',
    excerpt: 'Official 2025 assessment of global warming and carbon emissions trends.',
    body: 'Official 2025 government assessment of global warming and carbon emissions trends.',
    source: 'government',
    tags: ['global_warming', 'carbon_emissions'],
    last_modified: '2025-09-14',
    url: 'https://www.epa.gov/climate-2025',
    http_status: 404,
    wayback_url: 'https://web.archive.org/web/20250915/https://www.epa.gov/climate-2025',
  },
  {
    id: 'test-social-old',
    note_path: 'social/thread-old.md',
    block_anchor: 'sec-1',
    page_number: 1,
    title: 'Community Thread on Carbon Emissions',
    excerpt: 'Older community discussion comparing carbon emissions metrics.',
    body: 'Older community discussion comparing carbon emissions metrics.',
    source: 'social_media',
    tags: ['carbon_emissions'],
    last_modified: '2023-08-01',
    url: 'https://news.ycombinator.com/item?id=1',
    http_status: 200,
  },
  {
    id: 'test-offline-2025',
    note_path: 'news/offline-mirror.md',
    block_anchor: 'sec-1',
    page_number: 1,
    title: 'Offline Climate Mirror 2025',
    excerpt: 'Unavailable climate crisis report from 2025.',
    body: 'Unavailable climate crisis report from 2025.',
    source: 'news',
    tags: ['climate_crisis'],
    last_modified: '2025-04-10',
    url: 'https://offline.example/climate-2025',
    http_status: 503,
  },
];

const DEFAULT_FILTERS: SearchFilters = {
  sources: [...ALL_SOURCES],
  dateRange: { start: '', end: '' },
  tags: [],
  sortBy: 'relevance',
  limit: 20,
};

test('Query-Parser expands climate change synonyms and converts relative "last year" date to ISO range', () => {
  const { parsed, mcpInput } = parseNaturalLanguageQuery(
    'climate change last year',
    DEFAULT_FILTERS,
    TEST_REF_DATE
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
  const myNoteDoc = TEST_FIXTURES[0];
  const socialDoc = TEST_FIXTURES[2];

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
    TEST_REF_DATE
  );

  assert.equal(ranked[0].doc.id, 'test-note-recent');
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
  const liveDoc = TEST_FIXTURES[0];
  const missingDoc = TEST_FIXTURES[1];
  const offlineDoc = TEST_FIXTURES[3];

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
  const doc = TEST_FIXTURES[0];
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
    TEST_FIXTURES,
    'climate change last year',
    DEFAULT_FILTERS,
    TEST_REF_DATE
  );

  assert.equal(result.agentTraces.length, 6);
  assert.equal(result.results.length, 1);
  assert.equal(result.results[0].doc.id, 'test-gov-2025');
  assert.ok(result.droppedResults.some((d) => d.doc.id === 'test-offline-2025'));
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
