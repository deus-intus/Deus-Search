import { DateRange, McpServerInput, ParsedQuery, SearchFilters } from './types';
import { DEFAULT_REFERENCE_DATE } from './corpus';

const STOP_WORDS = new Set([
  'the',
  'a',
  'an',
  'and',
  'or',
  'of',
  'to',
  'in',
  'on',
  'for',
  'with',
  'by',
  'at',
  'from',
  'about',
  'as',
  'is',
  'are',
  'was',
  'were',
  'be',
  'that',
  'this',
  'it',
  'into',
  'over',
  'under',
  'show',
  'find',
  'search',
  'me',
  'my',
  'all',
  'notes',
  'docs',
]);

/**
 * Taxonomy synonym expansion dictionary mirroring local LLM semantic variant generation.
 */
export const TAXONOMY_SYNONYMS: Record<string, string[]> = {
  'climate change': [
    'global_warming',
    'climate_crisis',
    'carbon_emissions',
    'extreme_weather',
    'decarbonization',
  ],
  climate: [
    'global_warming',
    'climate_crisis',
    'carbon_emissions',
    'extreme_weather',
  ],
  warming: ['global_warming', 'climate_crisis', 'extreme_weather'],
  carbon: ['carbon_emissions', 'decarbonization', 'climate_crisis'],
  emissions: ['carbon_emissions', 'decarbonization', 'global_warming'],
  weather: ['extreme_weather', 'climate_crisis', 'global_warming'],
  energy: [
    'grid_resilience',
    'renewable_storage',
    'solar_capacity',
    'energy_policy',
    'decarbonization',
  ],
  grid: ['grid_resilience', 'renewable_storage', 'solar_capacity'],
  battery: ['renewable_storage', 'grid_resilience', 'decarbonization'],
  solar: ['solar_capacity', 'renewable_storage', 'grid_resilience'],
  ai: [
    'llm_governance',
    'foundation_models',
    'agent_architecture',
    'semantic_search',
  ],
  agent: ['bluedot_agents', 'agent_architecture', 'mcp', 'model_context_protocol'],
  agents: ['bluedot_agents', 'agent_architecture', 'mcp'],
  bluedot: ['bluedot_agents', 'agent_architecture', 'mcp', 'semantic_search'],
  mcp: [
    'model_context_protocol',
    'semantic_search',
    'bluedot_agents',
    'knowledge_vault',
  ],
  search: ['semantic_search', 'knowledge_vault', 'mcp'],
  vault: ['knowledge_vault', 'semantic_search', 'mcp'],
  quantum: ['post_quantum', 'lattice_cryptography', 'nist_pqc'],
  cryptography: ['post_quantum', 'lattice_cryptography', 'nist_pqc'],
  semiconductor: ['chip_supply', 'lithography', 'foundry_capacity'],
  chips: ['chip_supply', 'lithography', 'foundry_capacity'],
  chip: ['chip_supply', 'lithography', 'foundry_capacity'],
  policy: ['regulation', 'federal_directive', 'compliance_framework', 'energy_policy'],
  regulation: ['compliance_framework', 'federal_directive', 'llm_governance'],
  rail: ['urban_transit', 'decarbonization', 'carbon_emissions'],
  transit: ['urban_transit', 'decarbonization'],
  biosecurity: ['biosecurity', 'compliance_framework', 'regulation'],
};

function formatIsoDate(date: Date): string {
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, '0');
  const d = String(date.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function subtractDays(isoRef: string, days: number): string {
  const dt = new Date(`${isoRef}T00:00:00Z`);
  dt.setUTCDate(dt.getUTCDate() - days);
  return formatIsoDate(dt);
}

export function extractRelativeDate(
  rawQuery: string,
  referenceDateIso: string = DEFAULT_REFERENCE_DATE
): { dateRange: DateRange | null; phrase: string | null; strippedQuery: string } {
  const refYear = Number(referenceDateIso.slice(0, 4));
  let working = rawQuery;
  let dateRange: DateRange | null = null;
  let phrase: string | null = null;

  const patterns: Array<{
    regex: RegExp;
    resolve: (match: RegExpMatchArray) => DateRange;
  }> = [
    {
      regex: /\blast\s+year\b/i,
      resolve: () => ({
        start: `${refYear - 1}-01-01`,
        end: `${refYear - 1}-12-31`,
      }),
    },
    {
      regex: /\bthis\s+year\b/i,
      resolve: () => ({
        start: `${refYear}-01-01`,
        end: `${refYear}-12-31`,
      }),
    },
    {
      regex: /\b(?:past|last)\s+(\d{1,3})\s+days?\b/i,
      resolve: (m) => ({
        start: subtractDays(referenceDateIso, Math.min(365, Number(m[1]))),
        end: referenceDateIso,
      }),
    },
    {
      regex: /\bsince\s+(20\d{2})\b/i,
      resolve: (m) => ({
        start: `${m[1]}-01-01`,
        end: `${refYear}-12-31`,
      }),
    },
    {
      regex: /\bin\s+(20\d{2})\b/i,
      resolve: (m) => ({
        start: `${m[1]}-01-01`,
        end: `${m[1]}-12-31`,
      }),
    },
  ];

  for (const p of patterns) {
    const match = working.match(p.regex);
    if (match) {
      dateRange = p.resolve(match);
      phrase = match[0];
      working = working.replace(p.regex, ' ').replace(/\s+/g, ' ').trim();
      break;
    }
  }

  return { dateRange, phrase, strippedQuery: working };
}

export function parseNaturalLanguageQuery(
  rawQuery: string,
  filters: SearchFilters,
  referenceDateIso: string = DEFAULT_REFERENCE_DATE
): { parsed: ParsedQuery; mcpInput: McpServerInput } {
  const { dateRange: inferredDateRange, phrase: inferredDatePhrase, strippedQuery } =
    extractRelativeDate(rawQuery, referenceDateIso);

  const normalized = strippedQuery.toLowerCase();
  const rawTokens = normalized
    .replace(/[^a-z0-9_\-\s]/g, ' ')
    .split(/\s+/)
    .filter((token) => token.length > 1 && !STOP_WORDS.has(token));

  const keywords = Array.from(new Set(rawTokens));
  const variantSet = new Set<string>();

  if (strippedQuery.trim().length > 0) {
    variantSet.add(strippedQuery.trim().toLowerCase());
  }

  // Multi-word phrase taxonomy matches first
  for (const [phraseKey, synonyms] of Object.entries(TAXONOMY_SYNONYMS)) {
    if (phraseKey.includes(' ') && normalized.includes(phraseKey)) {
      for (const syn of synonyms) {
        variantSet.add(syn);
      }
    }
  }

  // Single-token taxonomy matches
  for (const kw of keywords) {
    variantSet.add(kw);
    const syns = TAXONOMY_SYNONYMS[kw];
    if (syns) {
      for (const syn of syns) {
        variantSet.add(syn);
      }
    }
  }

  // Cap expanded variants to 10 (per spec: 5-10 semantic variants)
  const expandedVariants = Array.from(variantSet).slice(0, 10);

  // If user didn't explicitly narrow date range away from default, apply inferred relative date
  const effectiveDateRange: DateRange = inferredDateRange
    ? {
        start:
          filters.dateRange.start && filters.dateRange.start > inferredDateRange.start
            ? filters.dateRange.start
            : inferredDateRange.start,
        end:
          filters.dateRange.end && filters.dateRange.end < inferredDateRange.end
            ? filters.dateRange.end
            : inferredDateRange.end,
      }
    : { ...filters.dateRange };

  const parsed: ParsedQuery = {
    rawQuery,
    cleanedQuery: strippedQuery,
    keywords,
    expandedVariants,
    inferredDateRange,
    inferredDatePhrase,
    effectiveDateRange,
  };

  const mcpInput: McpServerInput = {
    query: strippedQuery || rawQuery,
    source_filter: filters.sources,
    date_range: effectiveDateRange,
    tags: filters.tags,
    limit: filters.limit,
    sort_by: filters.sortBy,
  };

  return { parsed, mcpInput };
}
