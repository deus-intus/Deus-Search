import {
  RankedSearchResult,
  ScoreBreakdown,
  SearchCandidate,
  SearchFilters,
  SourceType,
} from './types';
import { getTodayIsoDate } from './corpus';

/**
 * Source authority order per architecture spec:
 * your notes > news > government > social_media/web (10% weight = 0..10 points)
 */
export const SOURCE_AUTHORITY_POINTS: Record<SourceType, number> = {
  my_notes: 10.0,
  news: 7.5,
  government: 5.5,
  social_media: 3.0,
};

const SOURCE_SORT_RANK: Record<SourceType, number> = {
  my_notes: 0,
  news: 1,
  government: 2,
  social_media: 3,
};

function daysBetween(olderIso: string, newerIso: string): number {
  const older = new Date(`${olderIso}T00:00:00Z`).getTime();
  const newer = new Date(`${newerIso}T00:00:00Z`).getTime();
  return Math.max(0, Math.round((newer - older) / (1000 * 60 * 60 * 24)));
}

function roundOne(val: number): number {
  return Math.round(val * 10) / 10;
}

/**
 * Result-Ranker Agent:
 * - 40% BM25 semantic similarity (0..40)
 * - 30% tag match bonus (+20 if matches active search tags, plus semantic variant tag overlap up to 30)
 * - 20% recency bonus (+10 if modified in last 90 days, plus gradual age score up to 20)
 * - 10% source authority (my_notes > news > government > social_media)
 */
export function executeResultRanker(
  candidates: SearchCandidate[],
  filters: SearchFilters,
  expandedVariants: string[],
  referenceDateIso: string = getTodayIsoDate()
): RankedSearchResult[] {
  const maxRawBm25 = Math.max(
    1,
    ...candidates.map((c) => c.rawBm25)
  );

  const ranked: RankedSearchResult[] = candidates.map((candidate) => {
    const { doc, rawBm25, matchedVariants } = candidate;

    // 1. 40% BM25 semantic similarity
    const normalizedBm25 = Math.min(1, rawBm25 / maxRawBm25);
    const bm25 = roundOne(normalizedBm25 * 40);

    // 2. 30% tag match bonus (+20 if matches active search tags; +10 proportional semantic tag alignment)
    const activeTagMatches = filters.tags.filter((t) => doc.tags.includes(t)).length;
    const semanticTagMatches = expandedVariants.filter((v) =>
      doc.tags.some((t) => t.toLowerCase() === v.toLowerCase())
    ).length;

    let tagBonus = 0;
    if (activeTagMatches > 0) {
      tagBonus += 20;
    }
    if (semanticTagMatches > 0) {
      tagBonus += Math.min(10, semanticTagMatches * 4);
    } else if (filters.tags.length === 0 && doc.tags.length > 0 && expandedVariants.length === 0) {
      tagBonus += 6;
    }
    tagBonus = roundOne(Math.min(30, tagBonus));

    // 3. 20% recency bonus (+10 if modified in last 90 days + 0..10 decay over 3 years)
    let recencyBonus: number;
    if (doc.dateVerified === false) {
      recencyBonus = 10;
    } else {
      const ageDays = daysBetween(doc.last_modified, referenceDateIso);
      const within90DaysBonus = ageDays <= 90 ? 10 : 0;
      const decayScore = Math.max(0, 10 * (1 - ageDays / 1095));
      recencyBonus = roundOne(Math.min(20, within90DaysBonus + decayScore));
    }

    // 4. 10% source authority
    const sourceAuthority = SOURCE_AUTHORITY_POINTS[doc.source];

    const total = roundOne(bm25 + tagBonus + recencyBonus + sourceAuthority);

    const scoreBreakdown: ScoreBreakdown = {
      bm25,
      tagBonus,
      recencyBonus,
      sourceAuthority,
      total,
    };

    return {
      doc,
      scoreBreakdown,
      matchedVariants,
    };
  });

  // Sort according to sortBy
  ranked.sort((a, b) => {
    if (filters.sortBy === 'date') {
      const dateCmp = b.doc.last_modified.localeCompare(a.doc.last_modified);
      return dateCmp !== 0 ? dateCmp : b.scoreBreakdown.total - a.scoreBreakdown.total;
    }
    if (filters.sortBy === 'source') {
      const srcCmp = SOURCE_SORT_RANK[a.doc.source] - SOURCE_SORT_RANK[b.doc.source];
      return srcCmp !== 0 ? srcCmp : b.scoreBreakdown.total - a.scoreBreakdown.total;
    }
    // Default: relevance
    const scoreCmp = b.scoreBreakdown.total - a.scoreBreakdown.total;
    return scoreCmp !== 0 ? scoreCmp : b.doc.last_modified.localeCompare(a.doc.last_modified);
  });

  return ranked;
}
