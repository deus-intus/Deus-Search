import { DateRange, KnowledgeDocument } from './types';

/**
 * Returns today's real UTC date in ISO YYYY-MM-DD format.
 */
export function getTodayIsoDate(): string {
  return new Date().toISOString().slice(0, 10);
}

/**
 * Default open date range ("Any time").
 */
export function getDefaultDateRange(): DateRange {
  return { start: '', end: '' };
}

export function extractAllTags(docs: KnowledgeDocument[]): string[] {
  const counts = new Map<string, number>();
  for (const doc of docs) {
    for (const tag of doc.tags) {
      counts.set(tag, (counts.get(tag) ?? 0) + 1);
    }
  }
  return Array.from(counts.entries())
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .map(([tag]) => tag);
}
