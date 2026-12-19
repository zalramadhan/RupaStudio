import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const outFile = path.resolve(__dirname, '../public/fonts-catalog.json');

function normalizeCategory(raw) {
  const lower = String(raw || '').toLowerCase();
  if (lower.includes('mono')) return 'Monospace';
  if (lower.includes('hand')) return 'Handwriting';
  if (lower.includes('display')) return 'Display';
  if (lower.includes('serif') && !lower.includes('sans')) return 'Serif';
  return 'Sans Serif';
}

async function main() {
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 12000);
    const res = await fetch('https://fonts.google.com/metadata/fonts', {
      signal: controller.signal,
      headers: { 'User-Agent': 'RupaStudioBuild/1.0' },
    });
    clearTimeout(timeout);

    if (!res.ok) {
      console.warn(`[build:fonts] HTTP ${res.status}, skipping static catalog generation.`);
      return;
    }

    const rawText = await res.text();
    const cleanText = rawText.replace(/^\)\]\}'\s*/, '');
    const parsed = JSON.parse(cleanText);
    const list = Array.isArray(parsed?.familyMetadataList) ? parsed.familyMetadataList : [];

    if (list.length < 50) {
      console.warn('[build:fonts] Unexpectedly small catalog, skipping.');
      return;
    }

    const fonts = list
      .map((item, idx) => {
        const fontKeys = Object.keys(item.fonts || {});
        const weightsSet = new Set();
        let hasItalic = false;
        for (const key of fontKeys) {
          if (key.endsWith('i')) hasItalic = true;
          const num = parseInt(key, 10);
          if (!Number.isNaN(num) && num >= 100 && num <= 900) {
            weightsSet.add(num);
          }
        }
        const weights =
          weightsSet.size > 0 ? Array.from(weightsSet).sort((a, b) => a - b) : [400, 700];

        return {
          family: item.family,
          category: normalizeCategory(item.category),
          weights,
          popularity: typeof item.popularity === 'number' ? item.popularity : idx + 1,
          hasItalic,
        };
      })
      .sort((a, b) => a.popularity - b.popularity);

    fs.mkdirSync(path.dirname(outFile), { recursive: true });
    fs.writeFileSync(
      outFile,
      JSON.stringify({ count: fonts.length, source: 'live', fonts }),
      'utf8'
    );
    console.log(`[build:fonts] Saved ${fonts.length} Google Fonts to public/fonts-catalog.json`);
  } catch (err) {
    console.warn(`[build:fonts] Skipped (${err?.message || 'unknown error'}). App will use fallback fonts.`);
  }
}

main();
