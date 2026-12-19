import express from 'express';
import http from 'http';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const IS_PROD = process.env.NODE_ENV === 'production';

// ---------------------------------------------------------------------------
// Google Fonts Catalog (Full live metadata proxy with curated fallback)
// ---------------------------------------------------------------------------

interface FontEntry {
  family: string;
  category: 'Sans Serif' | 'Serif' | 'Display' | 'Handwriting' | 'Monospace';
  weights: number[];
  popularity: number;
  hasItalic?: boolean;
}

const FALLBACK_FONTS: FontEntry[] = [
  ['Plus Jakarta Sans', 'Sans Serif', [300, 400, 500, 600, 700, 800], true],
  ['DM Sans', 'Sans Serif', [400, 500, 600, 700], true],
  ['Manrope', 'Sans Serif', [300, 400, 500, 600, 700, 800], false],
  ['Bricolage Grotesque', 'Display', [400, 500, 600, 700, 800], false],
  ['Outfit', 'Sans Serif', [300, 400, 500, 600, 700, 800, 900], false],
  ['Sora', 'Sans Serif', [300, 400, 500, 600, 700, 800], false],
  ['Urbanist', 'Sans Serif', [300, 400, 500, 600, 700, 800, 900], true],
  ['Poppins', 'Sans Serif', [300, 400, 500, 600, 700, 800, 900], true],
  ['Montserrat', 'Sans Serif', [300, 400, 500, 600, 700, 800, 900], true],
  ['Roboto', 'Sans Serif', [300, 400, 500, 700, 900], true],
  ['Open Sans', 'Sans Serif', [300, 400, 500, 600, 700, 800], true],
  ['Lato', 'Sans Serif', [300, 400, 700, 900], true],
  ['Nunito', 'Sans Serif', [300, 400, 500, 600, 700, 800, 900], true],
  ['Raleway', 'Sans Serif', [300, 400, 500, 600, 700, 800, 900], true],
  ['Work Sans', 'Sans Serif', [300, 400, 500, 600, 700, 800, 900], true],
  ['Archivo', 'Sans Serif', [400, 500, 600, 700, 800, 900], true],
  ['Barlow Condensed', 'Sans Serif', [400, 500, 600, 700, 800, 900], true],
  ['Space Grotesk', 'Sans Serif', [300, 400, 500, 600, 700], false],
  ['Syne', 'Display', [400, 500, 600, 700, 800], false],
  ['Public Sans', 'Sans Serif', [300, 400, 500, 600, 700, 800, 900], true],
  ['Be Vietnam Pro', 'Sans Serif', [300, 400, 500, 600, 700, 800, 900], true],
  ['Lexend', 'Sans Serif', [300, 400, 500, 600, 700, 800, 900], false],
  ['Playfair Display', 'Serif', [400, 500, 600, 700, 800, 900], true],
  ['Fraunces', 'Serif', [300, 400, 500, 600, 700, 800, 900], true],
  ['Cormorant Garamond', 'Serif', [300, 400, 500, 600, 700], true],
  ['Bodoni Moda', 'Serif', [400, 500, 600, 700, 800, 900], true],
  ['Instrument Serif', 'Serif', [400], true],
  ['Lora', 'Serif', [400, 500, 600, 700], true],
  ['Merriweather', 'Serif', [300, 400, 700, 900], true],
  ['Source Serif 4', 'Serif', [300, 400, 500, 600, 700, 800, 900], true],
  ['Cinzel', 'Serif', [400, 500, 600, 700, 800, 900], false],
  ['Bebas Neue', 'Display', [400], false],
  ['Oswald', 'Display', [300, 400, 500, 600, 700], false],
  ['Anton', 'Display', [400], false],
  ['Big Shoulders Display', 'Display', [400, 500, 600, 700, 800, 900], false],
  ['Unbounded', 'Display', [300, 400, 500, 600, 700, 800, 900], false],
  ['Abril Fatface', 'Display', [400], false],
  ['Caveat', 'Handwriting', [400, 500, 600, 700], false],
  ['Dancing Script', 'Handwriting', [400, 500, 600, 700], false],
  ['Pacifico', 'Handwriting', [400], false],
  ['Great Vibes', 'Handwriting', [400], false],
  ['JetBrains Mono', 'Monospace', [400, 500, 600, 700], true],
  ['IBM Plex Mono', 'Monospace', [300, 400, 500, 600, 700], true],
  ['Space Mono', 'Monospace', [400, 700], true],
].map((entry, idx) => ({
  family: entry[0] as string,
  category: entry[1] as FontEntry['category'],
  weights: entry[2] as number[],
  popularity: idx + 1,
  hasItalic: Boolean(entry[3]),
}));

let fontsCache: { fonts: FontEntry[]; source: 'live' | 'fallback'; fetchedAt: number } | null = null;
const FONT_CACHE_TTL_MS = 12 * 60 * 60 * 1000;

function normalizeCategory(raw: string): FontEntry['category'] {
  const lower = (raw || '').toLowerCase();
  if (lower.includes('mono')) return 'Monospace';
  if (lower.includes('hand')) return 'Handwriting';
  if (lower.includes('display')) return 'Display';
  if (lower.includes('serif') && !lower.includes('sans')) return 'Serif';
  return 'Sans Serif';
}

async function getGoogleFontsCatalog(): Promise<{ fonts: FontEntry[]; source: 'live' | 'fallback' }> {
  const now = Date.now();
  if (fontsCache && now - fontsCache.fetchedAt < FONT_CACHE_TTL_MS) {
    return { fonts: fontsCache.fonts, source: fontsCache.source };
  }

  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 5000);
    const response = await fetch('https://fonts.google.com/metadata/fonts', {
      signal: controller.signal,
      headers: {
        'User-Agent': 'RupaStudio/1.0',
      },
    });
    clearTimeout(timeout);

    if (!response.ok) {
      throw new Error(`Metadata HTTP ${response.status}`);
    }

    const rawText = await response.text();
    const cleanText = rawText.replace(/^\)\]\}'\s*/, '');
    const parsed = JSON.parse(cleanText) as {
      familyMetadataList?: Array<{
        family: string;
        category: string;
        popularity?: number;
        fonts?: Record<string, unknown>;
      }>;
    };

    const list = parsed.familyMetadataList || [];
    if (list.length < 50) {
      throw new Error('Unexpectedly small font catalog');
    }

    const fonts: FontEntry[] = list
      .map((item, idx) => {
        const fontKeys = Object.keys(item.fonts || {});
        const weightsSet = new Set<number>();
        let hasItalic = false;
        for (const key of fontKeys) {
          if (key.endsWith('i')) hasItalic = true;
          const num = parseInt(key, 10);
          if (!Number.isNaN(num) && num >= 100 && num <= 900) {
            weightsSet.add(num);
          }
        }
        const weights = weightsSet.size > 0
          ? Array.from(weightsSet).sort((a, b) => a - b)
          : [400, 700];

        return {
          family: item.family,
          category: normalizeCategory(item.category),
          weights,
          popularity: typeof item.popularity === 'number' ? item.popularity : idx + 1,
          hasItalic,
        };
      })
      .sort((a, b) => a.popularity - b.popularity);

    fontsCache = { fonts, source: 'live', fetchedAt: now };
    return { fonts, source: 'live' };
  } catch (err) {
    console.warn('Google Fonts live catalog unavailable, using curated fallback:', (err as Error).message);
    if (fontsCache) {
      return { fonts: fontsCache.fonts, source: fontsCache.source };
    }
    fontsCache = { fonts: FALLBACK_FONTS, source: 'fallback', fetchedAt: now - FONT_CACHE_TTL_MS + 60_000 };
    return { fonts: FALLBACK_FONTS, source: 'fallback' };
  }
}

// ---------------------------------------------------------------------------
// Express Server Setup
// ---------------------------------------------------------------------------

async function startServer() {
  const app = express();

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  app.get('/api/fonts', async (_req, res) => {
    const catalog = await getGoogleFontsCatalog();
    res.setHeader('Cache-Control', 'public, max-age=3600');
    res.json({
      count: catalog.fonts.length,
      source: catalog.source,
      fonts: catalog.fonts,
    });
  });

  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get('*', (req, res, next) => {
        if (req.path.startsWith('/api/')) {
          next();
          return;
        }
        res.sendFile(path.join(distDir, 'index.html'));
      });
    }
  }

  const server = http.createServer(app);

  // Pre-warm Google Fonts cache in background without blocking boot
  getGoogleFontsCatalog().catch(() => {});

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`Rupa Studio server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
