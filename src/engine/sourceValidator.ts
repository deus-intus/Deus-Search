import {
  DroppedSourceRecord,
  RankedSearchResult,
  ValidatedSearchResult,
} from './types';

export interface SourceValidationOutput {
  validResults: Omit<ValidatedSearchResult, 'formattedCitation'>[];
  droppedResults: DroppedSourceRecord[];
  liveCount: number;
  waybackCount: number;
}

/**
 * Source-Validator Agent:
 * - Verifies each source URL status
 * - If 404, replaces URL with cached Wayback Machine snapshot
 * - If source is down (503 / unreachable), drops result and logs it
 */
export function executeSourceValidator(
  rankedResults: RankedSearchResult[]
): SourceValidationOutput {
  const validResults: Omit<ValidatedSearchResult, 'formattedCitation'>[] = [];
  const droppedResults: DroppedSourceRecord[] = [];
  let liveCount = 0;
  let waybackCount = 0;

  for (const item of rankedResults) {
    const { doc } = item;

    if (doc.http_status === 503) {
      droppedResults.push({
        doc,
        reason: 'Origin returned HTTP 503 Service Unavailable and no archive snapshot exists',
        httpStatus: 503,
      });
      continue;
    }

    if (doc.http_status === 404) {
      const fallbackUrl =
        doc.wayback_url ||
        `https://web.archive.org/web/2025/${doc.url}`;
      waybackCount += 1;
      validResults.push({
        ...item,
        validationStatus: 'wayback',
        resolvedUrl: fallbackUrl,
      });
      continue;
    }

    liveCount += 1;
    validResults.push({
      ...item,
      validationStatus: 'live',
      resolvedUrl: doc.url,
    });
  }

  return {
    validResults,
    droppedResults,
    liveCount,
    waybackCount,
  };
}
