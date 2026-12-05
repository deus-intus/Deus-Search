import { KnowledgeDocument, ParsedQuery, SearchCandidate, SearchFilters } from './types';

function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9_\s]/g, ' ')
    .split(/[\s_]+/)
    .filter((t) => t.length > 1);
}

/**
 * Computes a deterministic BM25-inspired relevance score for a single query variant
 * against a document's title, tags, excerpt, and body.
 */
function scoreDocumentForVariant(
  doc: KnowledgeDocument,
  variant: string,
  idfMap: Map<string, number>,
  avgDocLen: number
): number {
  const variantLower = variant.toLowerCase();
  const variantTokens = tokenize(variantLower);
  if (variantTokens.length === 0) return 0;

  const titleTokens = tokenize(doc.title);
  const tagTokens = doc.tags.flatMap((t) => tokenize(t));
  const excerptTokens = tokenize(doc.excerpt);
  const bodyTokens = tokenize(doc.body);
  const allTokens = [...titleTokens, ...tagTokens, ...excerptTokens, ...bodyTokens];

  const docLen = Math.max(1, allTokens.length);
  const k1 = 1.5;
  const b = 0.75;

  // Term frequency with field weighting (title 3x, tags 2.5x, excerpt 1.6x, body 1x)
  const tfMap = new Map<string, number>();
  const addTokens = (tokens: string[], weight: number) => {
    for (const tok of tokens) {
      tfMap.set(tok, (tfMap.get(tok) ?? 0) + weight);
    }
  };
  addTokens(titleTokens, 3.0);
  addTokens(tagTokens, 2.5);
  addTokens(excerptTokens, 1.6);
  addTokens(bodyTokens, 1.0);

  let score = 0;
  for (const qTok of variantTokens) {
    let tf = tfMap.get(qTok) ?? 0;
    // Allow prefix match for morphological stems (e.g. "electrif" -> "electrification")
    if (tf === 0 && qTok.length >= 4) {
      for (const [docTok, weight] of tfMap.entries()) {
        if (docTok.startsWith(qTok) || qTok.startsWith(docTok)) {
          tf += weight * 0.6;
        }
      }
    }
    if (tf > 0) {
      const idf = idfMap.get(qTok) ?? 1.4;
      const numerator = tf * (k1 + 1);
      const denominator = tf + k1 * (1 - b + b * (docLen / Math.max(1, avgDocLen)));
      score += idf * (numerator / denominator);
    }
  }

  // Exact tag or exact phrase boost
  if (doc.tags.some((t) => t.toLowerCase() === variantLower)) {
    score += 3.2;
  }
  const combinedText = `${doc.title} ${doc.excerpt} ${doc.body}`.toLowerCase();
  if (variantLower.includes(' ') && combinedText.includes(variantLower)) {
    score += 3.5;
  }

  return score;
}

function buildIdfMap(corpus: KnowledgeDocument[]): { idfMap: Map<string, number>; avgDocLen: number } {
  const N = Math.max(1, corpus.length);
  const df = new Map<string, number>();
  let totalLen = 0;

  for (const doc of corpus) {
    const tokens = tokenize(`${doc.title} ${doc.tags.join(' ')} ${doc.excerpt} ${doc.body}`);
    totalLen += tokens.length;
    const unique = new Set(tokens);
    for (const tok of unique) {
      df.set(tok, (df.get(tok) ?? 0) + 1);
    }
  }

  const idfMap = new Map<string, number>();
  for (const [tok, count] of df.entries()) {
    idfMap.set(tok, Math.log((N - count + 0.5) / (count + 0.5) + 1));
  }

  return { idfMap, avgDocLen: totalLen / N };
}

/**
 * Search-Agent:
 * - Filters corpus by source_filter, effective date_range, and tags
 * - Runs hybrid semantic_search across every expanded variant (top_k = 10 per variant)
 * - Deduplicates results by note_path keeping the highest-scoring version
 */
export function executeSearchAgent(
  corpus: KnowledgeDocument[],
  parsed: ParsedQuery,
  filters: SearchFilters
): { candidates: SearchCandidate[]; totalPreDedupHits: number } {
  const { idfMap, avgDocLen } = buildIdfMap(corpus);

  // Structural filtering
  const eligibleDocs = corpus.filter((doc) => {
    if (filters.sources.length > 0 && !filters.sources.includes(doc.source)) {
      return false;
    }
    if (doc.dateVerified !== false) {
      if (parsed.effectiveDateRange.start && doc.last_modified < parsed.effectiveDateRange.start) {
        return false;
      }
      if (parsed.effectiveDateRange.end && doc.last_modified > parsed.effectiveDateRange.end) {
        return false;
      }
    }
    if (filters.tags.length > 0) {
      const hasAnyTag = filters.tags.some((t) => doc.tags.includes(t));
      if (!hasAnyTag) return false;
    }
    return true;
  });

  // Empty query returns connected vault notes if any
  if (parsed.expandedVariants.length === 0) {
    return {
      candidates: eligibleDocs.map((doc) => ({
        doc,
        rawBm25: 5.0,
        matchedVariants: [],
      })),
      totalPreDedupHits: eligibleDocs.length,
    };
  }

  // Step 2: Hybrid search per semantic variant
  const dedupMap = new Map<string, SearchCandidate>();
  let totalPreDedupHits = 0;

  for (const variant of parsed.expandedVariants) {
    const variantHits: Array<{ doc: KnowledgeDocument; score: number }> = [];
    for (const doc of eligibleDocs) {
      const rawScore = scoreDocumentForVariant(doc, variant, idfMap, avgDocLen);
      const effectiveScore =
        doc.dateVerified === false ? Math.max(rawScore, 1.5) : rawScore;
      if (effectiveScore > 0.15) {
        variantHits.push({ doc, score: effectiveScore });
      }
    }

    // top_k per variant (12 to support rich recall & pagination)
    variantHits.sort((a, b) => b.score - a.score);
    const topK = variantHits.slice(0, 12);
    totalPreDedupHits += topK.length;

    // Step 3: Deduplication by note_path, keeping highest-scoring version
    for (const hit of topK) {
      const existing = dedupMap.get(hit.doc.note_path);
      if (!existing) {
        dedupMap.set(hit.doc.note_path, {
          doc: hit.doc,
          rawBm25: hit.score,
          matchedVariants: [variant],
        });
      } else {
        if (hit.score > existing.rawBm25) {
          existing.rawBm25 = hit.score;
        }
        if (!existing.matchedVariants.includes(variant)) {
          existing.matchedVariants.push(variant);
        }
      }
    }
  }

  return {
    candidates: Array.from(dedupMap.values()),
    totalPreDedupHits,
  };
}
