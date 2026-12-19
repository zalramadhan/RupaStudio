import type { GoogleFontMeta } from '../types/editor';

const loadedFamilies = new Map<string, Promise<void>>();
const injectedStyles = new Set<string>();

function buildGoogleFontUrl(family: string, weights?: number[], italic = false): string {
  const safeFamily = family.trim().replace(/\s+/g, '+');
  const uniqueWeights = Array.from(
    new Set(
      (weights && weights.length > 0 ? weights : [400, 500, 600, 700]).filter(
        (w) => w >= 100 && w <= 900
      )
    )
  ).sort((a, b) => a - b);

  if (uniqueWeights.length === 0) {
    return `https://fonts.googleapis.com/css2?family=${safeFamily}&display=swap`;
  }

  if (italic) {
    const tuples: string[] = [];
    for (const w of uniqueWeights) {
      tuples.push(`0,${w}`);
    }
    for (const w of uniqueWeights) {
      tuples.push(`1,${w}`);
    }
    return `https://fonts.googleapis.com/css2?family=${safeFamily}:ital,wght@${tuples.join(';')}&display=swap`;
  }

  return `https://fonts.googleapis.com/css2?family=${safeFamily}:wght@${uniqueWeights.join(';')}&display=swap`;
}

function buildSafeSimpleUrl(family: string): string {
  const safeFamily = family.trim().replace(/\s+/g, '+');
  return `https://fonts.googleapis.com/css2?family=${safeFamily}&display=swap`;
}

/**
 * Dynamically injects a Google Font stylesheet and resolves once ready.
 * Safe against duplicate calls and missing weights (falls back to default axis).
 */
export function loadGoogleFont(
  family: string,
  meta?: Pick<GoogleFontMeta, 'weights' | 'hasItalic'>
): Promise<void> {
  const normalized = family.trim();
  if (!normalized) return Promise.resolve();

  const existing = loadedFamilies.get(normalized);
  if (existing) return existing;

  const promise = new Promise<void>((resolve) => {
    const key = normalized.toLowerCase();
    const primaryUrl = meta
      ? buildGoogleFontUrl(normalized, meta.weights, Boolean(meta.hasItalic))
      : buildGoogleFontUrl(normalized, [300, 400, 500, 600, 700, 800], false);

    const finalize = () => {
      if (typeof document !== 'undefined' && document.fonts && document.fonts.load) {
        const loads: Promise<unknown>[] = [
          document.fonts.load(`400 24px "${normalized}"`).catch(() => {}),
        ];
        if (!meta || meta.weights.includes(700)) {
          loads.push(document.fonts.load(`700 24px "${normalized}"`).catch(() => {}));
        }
        Promise.all(loads).finally(() => resolve());
      } else {
        resolve();
      }
    };

    if (injectedStyles.has(key) || typeof document === 'undefined') {
      finalize();
      return;
    }

    injectedStyles.add(key);

    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = primaryUrl;
    link.dataset.googleFont = normalized;

    const timeout = setTimeout(() => {
      resolve();
    }, 3500);

    link.onload = () => {
      clearTimeout(timeout);
      finalize();
    };

    link.onerror = () => {
      // Retry with bare family query for single-weight/display fonts that reject :wght@
      const fallbackLink = document.createElement('link');
      fallbackLink.rel = 'stylesheet';
      fallbackLink.href = buildSafeSimpleUrl(normalized);
      fallbackLink.onload = () => {
        clearTimeout(timeout);
        finalize();
      };
      fallbackLink.onerror = () => {
        clearTimeout(timeout);
        resolve();
      };
      document.head.appendChild(fallbackLink);
    };

    document.head.appendChild(link);
  });

  loadedFamilies.set(normalized, promise);
  return promise;
}

/**
 * Lightweight preview loader used inside the scrollable Google Fonts picker.
 * Uses &text= optimization when desired or standard CSS2 load.
 */
export function prefetchFontPreview(family: string, meta?: GoogleFontMeta): void {
  if (injectedStyles.has(family.toLowerCase()) || typeof document === 'undefined') return;
  const key = `preview:${family.toLowerCase()}`;
  if (injectedStyles.has(key)) return;
  injectedStyles.add(key);

  const link = document.createElement('link');
  link.rel = 'stylesheet';
  const safeFamily = family.trim().replace(/\s+/g, '+');
  const previewText = encodeURIComponent(family.slice(0, 28) + 'Aa');
  const weightPart =
    meta && meta.weights.length > 0 && !meta.weights.includes(400)
      ? `:wght@${meta.weights[0]}`
      : '';
  link.href = `https://fonts.googleapis.com/css2?family=${safeFamily}${weightPart}&text=${previewText}&display=swap`;
  link.dataset.googleFontPreview = family;
  document.head.appendChild(link);
}

/**
 * Ensures every font family used across the canvas layers is loaded before export.
 */
export async function ensureFontsLoaded(
  families: string[],
  catalogMap?: Map<string, GoogleFontMeta>
): Promise<void> {
  const unique = Array.from(new Set(families.filter(Boolean)));
  await Promise.all(unique.map((fam) => loadGoogleFont(fam, catalogMap?.get(fam))));
  if (typeof document !== 'undefined' && document.fonts) {
    try {
      await document.fonts.ready;
    } catch {
      // ignore
    }
  }
}

const BUNDLED_FALLBACK_FONTS: GoogleFontMeta[] = (
  [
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
  ] as const
).map((entry, idx) => ({
  family: entry[0],
  category: entry[1],
  weights: [...entry[2]],
  popularity: idx + 1,
  hasItalic: Boolean(entry[3]),
}));

async function tryFetchFontJson(url: string): Promise<{
  fonts: GoogleFontMeta[];
  source: 'live' | 'fallback';
} | null> {
  try {
    const response = await fetch(url);
    if (!response.ok) return null;
    const contentType = response.headers.get('content-type') || '';
    if (!contentType.includes('application/json')) return null;
    const data = (await response.json()) as {
      fonts?: GoogleFontMeta[];
      source?: 'live' | 'fallback';
    };
    if (!Array.isArray(data.fonts) || data.fonts.length === 0) return null;
    return {
      fonts: data.fonts,
      source: data.source === 'live' ? 'live' : 'fallback',
    };
  } catch {
    return null;
  }
}

export async function fetchGoogleFontsCatalog(): Promise<{
  fonts: GoogleFontMeta[];
  source: 'live' | 'fallback';
}> {
  const isGitHubPages =
    typeof window !== 'undefined' && window.location.hostname.endsWith('.github.io');

  if (!isGitHubPages) {
    const liveFromApi = await tryFetchFontJson('/api/fonts');
    if (liveFromApi) return liveFromApi;
  }

  const base = import.meta.env.BASE_URL || './';
  const staticCatalog = await tryFetchFontJson(`${base}fonts-catalog.json`);
  if (staticCatalog) return staticCatalog;

  return {
    fonts: BUNDLED_FALLBACK_FONTS,
    source: 'fallback',
  };
}
