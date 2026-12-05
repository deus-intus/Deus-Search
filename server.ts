import 'dotenv/config';
import express, { Request, Response } from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

type SourceType = 'my_notes' | 'government' | 'news' | 'social_media';

interface WebSearchRequestBody {
  query?: string;
  sourceFilter?: SourceType[];
  dateRange?: {
    start?: string;
    end?: string;
  };
  expandedVariants?: string[];
}

interface WebKnowledgeDocument {
  id: string;
  note_path: string;
  block_anchor: string;
  page_number: number;
  title: string;
  excerpt: string;
  body: string;
  source: SourceType;
  tags: string[];
  last_modified: string;
  dateVerified?: boolean;
  url: string;
  http_status: 200 | 404 | 503;
  wayback_url?: string;
}

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;

function getTodayIsoDate(): string {
  return new Date().toISOString().slice(0, 10);
}

const GOV_PATTERNS = [
  /\.gov(\.[a-z]{2})?(\/|$|\b)/i,
  /\.edu(\.[a-z]{2})?(\/|$|\b)/i,
  /\.mil(\/|$|\b)/i,
  /\beuropa\.eu\b/i,
  /\bwho\.int\b/i,
  /\bun\.org\b/i,
  /\boecd\.org\b/i,
  /\bipcc\.ch\b/i,
  /\bworldbank\.org\b/i,
  /\bimf\.org\b/i,
  /\bgov\.uk\b/i,
  /\bgc\.ca\b/i,
  /\bnasa\.gov\b/i,
  /\bnist\.gov\b/i,
  /\bnih\.gov\b/i,
  /\bcdc\.gov\b/i,
  /\bepa\.gov\b/i,
  /\benergy\.gov\b/i,
  /\bcongress\.gov\b/i,
];

const SOCIAL_PATTERNS = [
  /\breddit\.com\b/i,
  /\bx\.com\b/i,
  /\btwitter\.com\b/i,
  /\bnews\.ycombinator\.com\b/i,
  /\bhacker\s*news\b/i,
  /\bsubstack\.com\b/i,
  /\bbsky\.app\b/i,
  /\bmastodon\./i,
  /\bmedium\.com\b/i,
  /\bdev\.to\b/i,
  /\bgithub\.com\b/i,
  /\bstackoverflow\.com\b/i,
  /\byoutube\.com\b/i,
  /\blinkedin\.com\b/i,
];

function classifyWebSource(
  uri: string,
  title: string,
  allowedWebSources: SourceType[]
): SourceType {
  const haystack = `${uri} ${title}`;
  if (GOV_PATTERNS.some((re) => re.test(haystack))) {
    return 'government';
  }
  if (SOCIAL_PATTERNS.some((re) => re.test(haystack))) {
    return 'social_media';
  }
  if (allowedWebSources.length === 1) {
    return allowedWebSources[0];
  }
  return 'news';
}

function buildDisplayPath(uri: string, title: string): string {
  try {
    const parsed = new URL(uri);
    const host = parsed.hostname.replace(/^www\./, '');
    if (host.includes('vertexaisearch.cloud.google.com')) {
      const domainMatch = title.match(/\b([a-z0-9-]+\.[a-z]{2,}(?:\.[a-z]{2,})?)\b/i);
      if (domainMatch) {
        return `web/${domainMatch[1].toLowerCase()}`;
      }
      const slug = title
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '')
        .slice(0, 48);
      return `web/${slug || 'source'}`;
    }
    const cleanPath = parsed.pathname.replace(/\/+$/, '');
    return `${host}${cleanPath}`.slice(0, 80);
  } catch {
    return 'web/source';
  }
}

function extractTagsFromChunk(
  title: string,
  source: SourceType,
  expandedVariants: string[]
): string[] {
  const tags = new Set<string>();
  const lowerTitle = title.toLowerCase();

  for (const variant of expandedVariants) {
    const clean = variant.trim().toLowerCase().replace(/\s+/g, '_');
    if (clean.length >= 2 && lowerTitle.includes(clean.replace(/_/g, ' '))) {
      tags.add(clean);
    }
    if (tags.size >= 4) break;
  }

  if (tags.size === 0) {
    tags.add(source === 'government' ? 'official_source' : source === 'social_media' ? 'community' : 'web_source');
  }

  return Array.from(tags);
}

function buildSourceScopeInstruction(webSources: SourceType[]): string {
  if (webSources.length >= 3) {
    return 'Search broadly across authoritative government publications, reputable news outlets, technical documentation, and community discussions.';
  }
  const labels: string[] = [];
  if (webSources.includes('government')) {
    labels.push('official government agencies, .gov/.edu domains, and international institutions');
  }
  if (webSources.includes('news')) {
    labels.push('reputable news publications, journalism, and industry reports');
  }
  if (webSources.includes('social_media')) {
    labels.push('public community discussions such as Reddit, Hacker News, GitHub, Substack, and developer forums');
  }
  return `Focus results specifically on ${labels.join(' and ')}.`;
}

async function createApp() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({
      status: 'ok',
      hasGeminiKey: Boolean(
        process.env.GEMINI_API_KEY &&
          process.env.GEMINI_API_KEY.trim() !== '' &&
          process.env.GEMINI_API_KEY !== 'MY_GEMINI_API_KEY'
      ),
      serverDate: getTodayIsoDate(),
    });
  });

  app.post('/api/search', async (req: Request, res: Response) => {
    const startedAt = performance.now();
    const body = (req.body ?? {}) as WebSearchRequestBody;
    const rawQuery = typeof body.query === 'string' ? body.query.trim() : '';

    if (!rawQuery) {
      res.status(400).json({ error: 'Search query must not be empty.' });
      return;
    }

    const requestedSources = Array.isArray(body.sourceFilter)
      ? body.sourceFilter
      : (['government', 'news', 'social_media'] as SourceType[]);
    const webSources = requestedSources.filter((s) => s !== 'my_notes');

    if (webSources.length === 0) {
      res.json({
        webResults: [],
        summary: '',
        webSearchQueries: [],
        queryTimeMs: Math.round(performance.now() - startedAt),
      });
      return;
    }

    const apiKey = process.env.GEMINI_API_KEY?.trim();
    if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
      res.status(503).json({
        error:
          'Live web search requires a GEMINI_API_KEY. Configure it in Settings > Secrets to search live web sources alongside your local vault.',
      });
      return;
    }

    const dateStart = body.dateRange?.start?.trim() || '';
    const dateEnd = body.dateRange?.end?.trim() || '';
    const dateInstruction =
      dateStart || dateEnd
        ? `Prioritize sources published between ${dateStart || 'any start date'} and ${dateEnd || getTodayIsoDate()}.`
        : '';

    const expandedVariants = Array.isArray(body.expandedVariants)
      ? body.expandedVariants.filter((v): v is string => typeof v === 'string').slice(0, 8)
      : [];

    const scopeInstruction = buildSourceScopeInstruction(webSources);

    const prompt = [
      `Search the live web for: "${rawQuery}".`,
      scopeInstruction,
      dateInstruction,
      'Provide a concise, factual 2 to 4 sentence overview grounded strictly in the retrieved web sources. Do not fabricate URLs or dates.',
    ]
      .filter(Boolean)
      .join(' ');

    try {
      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: {
          headers: {
            'User-Agent': 'aistudio-build',
          },
        },
      });

      const modelsToTry = ['gemini-4-hydrogen', 'gemini-3.1-flash-lite'];
      let response: Awaited<ReturnType<typeof ai.models.generateContent>> | null = null;
      let lastError: unknown = null;

      for (const model of modelsToTry) {
        try {
          response = await ai.models.generateContent({
            model,
            contents: prompt,
            config: {
              tools: [{ googleSearch: {} }],
            },
          });
          break;
        } catch (modelErr: unknown) {
          lastError = modelErr;
          const status = (modelErr as { status?: number })?.status;
          if (status !== 429) {
            throw modelErr;
          }
        }
      }

      if (!response) {
        throw lastError ?? new Error('Live web search failed.');
      }

      const summary = (response.text ?? '').trim();
      const candidate = response.candidates?.[0];
      const groundingMetadata = candidate?.groundingMetadata;
      const chunks = groundingMetadata?.groundingChunks ?? [];
      const supports = groundingMetadata?.groundingSupports ?? [];
      const webSearchQueries = groundingMetadata?.webSearchQueries ?? [];

      // Collect grounded text segments indexed by chunk index
      const segmentsByChunk = new Map<number, string[]>();
      for (const support of supports) {
        const segText = support.segment?.text?.trim();
        const indices = support.groundingChunkIndices ?? [];
        if (!segText) continue;
        for (const idx of indices) {
          const list = segmentsByChunk.get(idx) ?? [];
          if (!list.includes(segText)) {
            list.push(segText);
          }
          segmentsByChunk.set(idx, list);
        }
      }

      const todayIso = getTodayIsoDate();
      const seenUrls = new Set<string>();
      const webResults: WebKnowledgeDocument[] = [];

      chunks.forEach((chunk, index) => {
        const uri = chunk.web?.uri?.trim();
        const title = chunk.web?.title?.trim();
        if (!uri || !title) return;
        if (seenUrls.has(uri)) return;
        seenUrls.add(uri);

        const source = classifyWebSource(uri, title, webSources);
        const matchedSegments = segmentsByChunk.get(index) ?? [];
        const rawExcerpt =
          matchedSegments.join(' ').trim() ||
          (summary.length > 220 ? `${summary.slice(0, 217).trimEnd()}...` : summary) ||
          `Grounded live web source retrieved for "${rawQuery}".`;

        const excerpt =
          rawExcerpt.length > 260 ? `${rawExcerpt.slice(0, 257).trimEnd()}...` : rawExcerpt;
        const fullBody =
          matchedSegments.length > 0
            ? `${matchedSegments.join('\n\n')}\n\nSource URL: ${uri}`
            : `${summary}\n\nSource URL: ${uri}`;

        webResults.push({
          id: `web-${Date.now()}-${index}`,
          note_path: buildDisplayPath(uri, title),
          block_anchor: 'web',
          page_number: 1,
          title,
          excerpt,
          body: fullBody,
          source,
          tags: extractTagsFromChunk(title, source, expandedVariants),
          last_modified: todayIso,
          dateVerified: false,
          url: uri,
          http_status: 200,
        });
      });

      res.json({
        webResults,
        summary,
        webSearchQueries,
        queryTimeMs: Math.max(1, Math.round(performance.now() - startedAt)),
      });
    } catch (err: unknown) {
      const errorObj = err as { status?: number; message?: string };
      const status = typeof errorObj?.status === 'number' ? errorObj.status : 500;
      const rawMessage = errorObj?.message || 'Live web search request failed.';

      if (status === 403 || status === 400 || /api key|permission|unauthorized/i.test(rawMessage)) {
        res.status(status === 400 ? 400 : 403).json({
          error:
            'Live web search was rejected by the Gemini API. Verify that GEMINI_API_KEY in Settings > Secrets is valid and has Google Search grounding enabled.',
        });
        return;
      }

      if (status === 429) {
        res.status(429).json({
          error: 'Live web search rate limit reached. Wait a moment and retry your search.',
        });
        return;
      }

      res.status(502).json({
        error: `Live web search failed: ${rawMessage}`,
      });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Deus Search server listening on http://0.0.0.0:${PORT}`);
  });
}

createApp();
