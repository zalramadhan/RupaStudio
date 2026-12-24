import type {
  FilterGalleryBlendMode,
  FilterGalleryCategory,
  FilterGalleryConfig,
  FilterGalleryId,
  FilterGalleryStackItem,
} from '../types/editor';

export interface FilterGalleryPreset {
  id: FilterGalleryId;
  name: string;
  category: FilterGalleryCategory;
  description: string;
  defaultIntensity: number;
  defaultParamA: number;
  defaultParamB: number;
  labelA: string;
  labelB: string;
  supportsColors?: boolean;
  defaultColorA?: string;
  defaultColorB?: string;
}

export const FILTER_GALLERY_CATEGORIES: Array<{
  id: 'all' | FilterGalleryCategory;
  label: string;
}> = [
  { id: 'all', label: 'All' },
  { id: 'artistic', label: 'Artistic' },
  { id: 'sketch', label: 'Sketch' },
  { id: 'glitch', label: 'Glitch' },
  { id: 'halftone', label: 'Halftone' },
  { id: 'blur', label: 'Blur' },
  { id: 'tone', label: 'Tone' },
];

export const FILTER_GALLERY_PRESETS: FilterGalleryPreset[] = [
  // Artistic
  {
    id: 'oil-paint',
    name: 'Oil Paint',
    category: 'artistic',
    description: 'Smooth painterly strokes with simplified tonal blocks',
    defaultIntensity: 85,
    defaultParamA: 48,
    defaultParamB: 55,
    labelA: 'Brush Size',
    labelB: 'Coarseness',
  },
  {
    id: 'posterize',
    name: 'Posterize',
    category: 'artistic',
    description: 'Bold silkscreen flat color bands',
    defaultIntensity: 90,
    defaultParamA: 35,
    defaultParamB: 50,
    labelA: 'Color Levels',
    labelB: 'Contrast',
  },
  {
    id: 'watercolor',
    name: 'Watercolor',
    category: 'artistic',
    description: 'Soft pigment wash with subtle dark edge pooling',
    defaultIntensity: 80,
    defaultParamA: 55,
    defaultParamB: 42,
    labelA: 'Softness',
    labelB: 'Edge Pool',
  },
  {
    id: 'cutout',
    name: 'Cutout',
    category: 'artistic',
    description: 'Paper-collage silhouette with crisp color steps',
    defaultIntensity: 95,
    defaultParamA: 32,
    defaultParamB: 58,
    labelA: 'Steps',
    labelB: 'Edge Smooth',
  },

  // Sketch
  {
    id: 'charcoal',
    name: 'Charcoal',
    category: 'sketch',
    description: 'Gritty graphite shading and expressive dark strokes',
    defaultIntensity: 90,
    defaultParamA: 50,
    defaultParamB: 58,
    labelA: 'Thickness',
    labelB: 'Grain',
    supportsColors: true,
    defaultColorA: '#131713',
    defaultColorB: '#ECE8DF',
  },
  {
    id: 'pencil-edge',
    name: 'Pencil Edge',
    category: 'sketch',
    description: 'Crisp contour line drawing on matte paper tone',
    defaultIntensity: 92,
    defaultParamA: 52,
    defaultParamB: 48,
    labelA: 'Sensitivity',
    labelB: 'Line Weight',
    supportsColors: true,
    defaultColorA: '#1A1F1A',
    defaultColorB: '#F3F6F1',
  },
  {
    id: 'ink-stamp',
    name: 'Ink Stamp',
    category: 'sketch',
    description: 'High-contrast linocut stamp with crisp edges',
    defaultIntensity: 100,
    defaultParamA: 50,
    defaultParamB: 40,
    labelA: 'Threshold',
    labelB: 'Smoothness',
    supportsColors: true,
    defaultColorA: '#090B09',
    defaultColorB: '#F3F6F1',
  },

  // Glitch
  {
    id: 'rgb-split',
    name: 'RGB Split',
    category: 'glitch',
    description: 'Chromatic aberration separating red and blue channels',
    defaultIntensity: 90,
    defaultParamA: 42,
    defaultParamB: 25,
    labelA: 'Offset',
    labelB: 'Angle',
  },
  {
    id: 'vhs',
    name: 'VHS Tracking',
    category: 'glitch',
    description: 'Analog tape scanlines with subtle horizontal jitter',
    defaultIntensity: 85,
    defaultParamA: 45,
    defaultParamB: 50,
    labelA: 'Scanlines',
    labelB: 'Distortion',
  },
  {
    id: 'pixel-shift',
    name: 'Pixel Shift',
    category: 'glitch',
    description: 'Random horizontal slice displacement bands',
    defaultIntensity: 95,
    defaultParamA: 46,
    defaultParamB: 52,
    labelA: 'Shift Width',
    labelB: 'Slice Count',
  },

  // Halftone
  {
    id: 'dot-screen',
    name: 'Dot Screen',
    category: 'halftone',
    description: 'Pop-art luminance dot grid pattern',
    defaultIntensity: 95,
    defaultParamA: 42,
    defaultParamB: 60,
    labelA: 'Dot Scale',
    labelB: 'Contrast',
    supportsColors: true,
    defaultColorA: '#090B09',
    defaultColorB: '#F3F6F1',
  },
  {
    id: 'newspaper',
    name: 'Newspaper',
    category: 'halftone',
    description: 'Muted CMYK-style editorial newsprint texture',
    defaultIntensity: 88,
    defaultParamA: 34,
    defaultParamB: 45,
    labelA: 'Grain Size',
    labelB: 'Paper Tone',
  },
  {
    id: 'crosshatch',
    name: 'Crosshatch',
    category: 'halftone',
    description: 'Diagonal pen-and-ink shading lines',
    defaultIntensity: 90,
    defaultParamA: 40,
    defaultParamB: 55,
    labelA: 'Line Density',
    labelB: 'Threshold',
    supportsColors: true,
    defaultColorA: '#121512',
    defaultColorB: '#EFECE3',
  },

  // Blur
  {
    id: 'soft-glow',
    name: 'Soft Glow',
    category: 'blur',
    description: 'Dreamy bloom wrapping bright highlights',
    defaultIntensity: 78,
    defaultParamA: 52,
    defaultParamB: 58,
    labelA: 'Glow Radius',
    labelB: 'Brightness',
  },
  {
    id: 'zoom-blur',
    name: 'Zoom Blur',
    category: 'blur',
    description: 'High-energy radial speed burst from the center',
    defaultIntensity: 82,
    defaultParamA: 48,
    defaultParamB: 50,
    labelA: 'Burst Reach',
    labelB: 'Center X',
  },
  {
    id: 'tilt-focus',
    name: 'Tilt Focus',
    category: 'blur',
    description: 'Miniature shallow depth-of-field horizontal band',
    defaultIntensity: 88,
    defaultParamA: 50,
    defaultParamB: 38,
    labelA: 'Focus Position',
    labelB: 'Band Width',
  },

  // Tone
  {
    id: 'film-fade',
    name: 'Film Fade',
    category: 'tone',
    description: 'Lifted matte blacks with warm analog emulsion',
    defaultIntensity: 85,
    defaultParamA: 50,
    defaultParamB: 45,
    labelA: 'Black Lift',
    labelB: 'Warmth',
  },
  {
    id: 'duotone',
    name: 'Duotone',
    category: 'tone',
    description: 'Graphic two-ink tonal gradient map',
    defaultIntensity: 100,
    defaultParamA: 50,
    defaultParamB: 55,
    labelA: 'Midpoint',
    labelB: 'Contrast',
    supportsColors: true,
    defaultColorA: '#0E2414',
    defaultColorB: '#A3E635',
  },
  {
    id: 'noir-contrast',
    name: 'Noir Contrast',
    category: 'tone',
    description: 'Dramatic monochrome cinema contrast',
    defaultIntensity: 100,
    defaultParamA: 64,
    defaultParamB: 45,
    labelA: 'Contrast',
    labelB: 'Midtone',
  },
  {
    id: 'solarize',
    name: 'Solarize',
    category: 'tone',
    description: 'Surreal darkroom tonal inversion curve',
    defaultIntensity: 90,
    defaultParamA: 52,
    defaultParamB: 50,
    labelA: 'Threshold',
    labelB: 'Color Boost',
  },
];

export const FILTER_GALLERY_MAP: Record<FilterGalleryId, FilterGalleryPreset> =
  FILTER_GALLERY_PRESETS.reduce(
    (acc, p) => {
      acc[p.id] = p;
      return acc;
    },
    {} as Record<FilterGalleryId, FilterGalleryPreset>
  );

export const MAX_FILTER_STACK_LAYERS = 8;

export const FILTER_BLEND_MODES: Array<{ id: FilterGalleryBlendMode; label: string }> = [
  { id: 'source-over', label: 'Normal' },
  { id: 'multiply', label: 'Multiply' },
  { id: 'screen', label: 'Screen' },
  { id: 'overlay', label: 'Overlay' },
  { id: 'soft-light', label: 'Soft Light' },
  { id: 'hard-light', label: 'Hard Light' },
  { id: 'color-dodge', label: 'Color Dodge' },
  { id: 'color-burn', label: 'Color Burn' },
  { id: 'difference', label: 'Difference' },
  { id: 'exclusion', label: 'Exclusion' },
  { id: 'hue', label: 'Hue' },
  { id: 'saturation', label: 'Saturation' },
  { id: 'luminosity', label: 'Luminosity' },
];

let filterUidCounter = 0;

export function makeFilterStackUid(): string {
  filterUidCounter += 1;
  return `fg-${Date.now().toString(36)}-${filterUidCounter}-${Math.random().toString(36).slice(2, 6)}`;
}

export function createDefaultFilterConfig(id: FilterGalleryId): FilterGalleryConfig {
  const p = FILTER_GALLERY_MAP[id];
  return {
    id,
    intensity: p.defaultIntensity,
    paramA: p.defaultParamA,
    paramB: p.defaultParamB,
    colorA: p.defaultColorA,
    colorB: p.defaultColorB,
  };
}

export function createFilterStackItem(
  id: FilterGalleryId,
  overrides?: Partial<FilterGalleryStackItem>
): FilterGalleryStackItem {
  const p = FILTER_GALLERY_MAP[id];
  return {
    uid: overrides?.uid || makeFilterStackUid(),
    id,
    enabled: overrides?.enabled ?? true,
    blendMode: overrides?.blendMode ?? 'source-over',
    intensity: overrides?.intensity ?? p.defaultIntensity,
    paramA: overrides?.paramA ?? p.defaultParamA,
    paramB: overrides?.paramB ?? p.defaultParamB,
    colorA: overrides?.colorA ?? p.defaultColorA,
    colorB: overrides?.colorB ?? p.defaultColorB,
  };
}

export function normalizeFilterGalleryStack(
  cfg?: FilterGalleryConfig | null
): FilterGalleryStackItem[] {
  if (!cfg) return [];
  if (Array.isArray(cfg.stack)) {
    return cfg.stack
      .filter((item) => item && item.id && Boolean(FILTER_GALLERY_MAP[item.id]))
      .slice(0, MAX_FILTER_STACK_LAYERS)
      .map((item) => ({
        uid: item.uid || makeFilterStackUid(),
        id: item.id,
        enabled: item.enabled !== false,
        blendMode: item.blendMode || 'source-over',
        intensity: Number.isFinite(item.intensity) ? item.intensity : 75,
        paramA: Number.isFinite(item.paramA) ? item.paramA : 50,
        paramB: Number.isFinite(item.paramB) ? item.paramB : 50,
        colorA: item.colorA,
        colorB: item.colorB,
      }));
  }
  if (cfg.id && FILTER_GALLERY_MAP[cfg.id]) {
    return [
      {
        uid: makeFilterStackUid(),
        id: cfg.id,
        enabled: true,
        blendMode: 'source-over',
        intensity: Number.isFinite(cfg.intensity) ? cfg.intensity : 75,
        paramA: Number.isFinite(cfg.paramA) ? cfg.paramA : 50,
        paramB: Number.isFinite(cfg.paramB) ? cfg.paramB : 50,
        colorA: cfg.colorA,
        colorB: cfg.colorB,
      },
    ];
  }
  return [];
}

export function buildFilterGalleryConfigFromStack(
  stack: FilterGalleryStackItem[]
): FilterGalleryConfig | undefined {
  if (!stack.length) return undefined;
  const trimmed = stack.slice(0, MAX_FILTER_STACK_LAYERS);
  const topActive =
    [...trimmed].reverse().find((it) => it.enabled && it.intensity > 0) ||
    trimmed[trimmed.length - 1];
  return {
    id: topActive.id,
    intensity: topActive.intensity,
    paramA: topActive.paramA,
    paramB: topActive.paramB,
    colorA: topActive.colorA,
    colorB: topActive.colorB,
    stack: trimmed.map((it) => ({ ...it })),
  };
}

export function getActiveFilterStack(
  cfg?: FilterGalleryConfig | null
): FilterGalleryStackItem[] {
  return normalizeFilterGalleryStack(cfg).filter((it) => it.enabled && it.intensity > 0);
}

export function isFilterGalleryActive(cfg?: FilterGalleryConfig | null): boolean {
  return getActiveFilterStack(cfg).length > 0;
}

export function getFilterGallerySummary(cfg?: FilterGalleryConfig | null): string {
  const full = normalizeFilterGalleryStack(cfg);
  if (full.length === 0) return 'Open';
  const active = full.filter((it) => it.enabled && it.intensity > 0);
  if (active.length === 0) return `${full.length} off`;
  if (active.length === 1) return FILTER_GALLERY_MAP[active[0].id]?.name || 'Active';
  return `${active.length} effects`;
}

function clampByte(n: number): number {
  return n < 0 ? 0 : n > 255 ? 255 : Math.round(n);
}

function hexToRgb(hex: string | undefined, fallback: [number, number, number]): [number, number, number] {
  if (!hex || typeof hex !== 'string') return fallback;
  const clean = hex.replace('#', '').trim();
  if (clean.length === 3) {
    const r = parseInt(clean[0] + clean[0], 16);
    const g = parseInt(clean[1] + clean[1], 16);
    const b = parseInt(clean[2] + clean[2], 16);
    if (Number.isFinite(r) && Number.isFinite(g) && Number.isFinite(b)) return [r, g, b];
  }
  if (clean.length >= 6) {
    const r = parseInt(clean.slice(0, 2), 16);
    const g = parseInt(clean.slice(2, 4), 16);
    const b = parseInt(clean.slice(4, 6), 16);
    if (Number.isFinite(r) && Number.isFinite(g) && Number.isFinite(b)) return [r, g, b];
  }
  return fallback;
}

function hash2D(x: number, y: number): number {
  let n = Math.imul(x, 374761393) + Math.imul(y, 668265263);
  n = (n ^ (n >> 13)) >>> 0;
  n = Math.imul(n, 1274126177) >>> 0;
  return ((n ^ (n >> 16)) >>> 0) / 4294967295;
}

function cloneCanvas(src: HTMLCanvasElement): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = src.width;
  c.height = src.height;
  const ctx = c.getContext('2d');
  if (ctx) ctx.drawImage(src, 0, 0);
  return c;
}

function makeBlurredCanvas(src: HTMLCanvasElement, radiusPx: number): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = src.width;
  c.height = src.height;
  const ctx = c.getContext('2d');
  if (!ctx) return src;
  if ('filter' in ctx && radiusPx > 0.2) {
    ctx.filter = `blur(${radiusPx.toFixed(1)}px)`;
    ctx.drawImage(src, 0, 0);
    ctx.filter = 'none';
  } else {
    ctx.drawImage(src, 0, 0);
  }
  return c;
}

/**
 * Applies a single Filter Gallery stack item (running the filter pass and compositing with
 * blendMode while strictly preserving alpha transparency for text and background cutouts).
 */
export function applySingleFilterGalleryItem(
  source: HTMLCanvasElement,
  item: FilterGalleryStackItem
): HTMLCanvasElement {
  if (!item.enabled || item.intensity <= 0) return source;
  const blend = item.blendMode || 'source-over';
  if (blend === 'source-over') {
    return applySingleFilterPass(source, {
      id: item.id,
      intensity: item.intensity,
      paramA: item.paramA,
      paramB: item.paramB,
      colorA: item.colorA,
      colorB: item.colorB,
    });
  }

  const w = source.width;
  const h = source.height;
  if (w < 2 || h < 2) return source;

  // Render filter at full strength, then blend over cumulative source with exact alpha preservation
  const filtered = applySingleFilterPass(source, {
    id: item.id,
    intensity: 100,
    paramA: item.paramA,
    paramB: item.paramB,
    colorA: item.colorA,
    colorB: item.colorB,
  });

  const comp = document.createElement('canvas');
  comp.width = w;
  comp.height = h;
  const cCtx = comp.getContext('2d');
  if (!cCtx) return filtered;

  cCtx.drawImage(source, 0, 0);
  cCtx.save();
  cCtx.globalCompositeOperation = blend as GlobalCompositeOperation;
  cCtx.globalAlpha = Math.max(0, Math.min(1, item.intensity / 100));
  cCtx.drawImage(filtered, 0, 0);
  cCtx.restore();

  // Preserve original alpha silhouette so text/cutouts never show colored bounding boxes
  cCtx.save();
  cCtx.globalCompositeOperation = 'destination-in';
  cCtx.drawImage(source, 0, 0);
  cCtx.restore();

  return comp;
}

/**
 * Applies any Filter Gallery config (single legacy filter or ordered effect stack) non-destructively
 * to a canvas while preserving alpha transparency (critical for crisp text and cutout layers).
 */
export function applyFilterGalleryToCanvas(
  source: HTMLCanvasElement,
  config: FilterGalleryConfig
): HTMLCanvasElement {
  const activeStack = getActiveFilterStack(config);
  if (activeStack.length === 0) return source;
  let current = source;
  for (const item of activeStack) {
    current = applySingleFilterGalleryItem(current, item);
  }
  return current;
}

function applySingleFilterPass(
  source: HTMLCanvasElement,
  config: FilterGalleryConfig
): HTMLCanvasElement {
  if (!config || !config.id || config.intensity <= 0) return source;
  const w = source.width;
  const h = source.height;
  if (w < 2 || h < 2) return source;

  const out = document.createElement('canvas');
  out.width = w;
  out.height = h;
  const ctx = out.getContext('2d');
  if (!ctx) return source;

  const mix = Math.max(0, Math.min(1, config.intensity / 100));
  const pA = Math.max(0, Math.min(1, (config.paramA ?? 50) / 100));
  const pB = Math.max(0, Math.min(1, (config.paramB ?? 50) / 100));
  const id = config.id;

  // Fast canvas-composite blur presets
  if (id === 'soft-glow') {
    const blurRad = Math.max(2, (w + h) * 0.008 * (0.4 + pA * 1.8));
    const glow = makeBlurredCanvas(source, blurRad);
    ctx.drawImage(source, 0, 0);
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    ctx.globalAlpha = Math.min(1, mix * (0.45 + pB * 0.7));
    ctx.drawImage(glow, 0, 0);
    ctx.restore();
    // Preserve original alpha mask so text never turns into a rectangle
    ctx.save();
    ctx.globalCompositeOperation = 'destination-in';
    const mask = makeBlurredCanvas(source, blurRad * 0.7);
    ctx.drawImage(mask, 0, 0);
    ctx.restore();
    return out;
  }

  if (id === 'zoom-blur') {
    const steps = 10;
    const reach = 0.015 + pA * 0.14 * mix;
    const cx = w * (0.2 + pB * 0.6);
    const cy = h * 0.5;
    ctx.drawImage(source, 0, 0);
    for (let i = 1; i <= steps; i++) {
      const s = 1 + (reach * i) / steps;
      ctx.save();
      ctx.globalAlpha = (mix * 0.24) / Math.sqrt(i);
      ctx.translate(cx, cy);
      ctx.scale(s, s);
      ctx.drawImage(source, -cx, -cy);
      ctx.restore();
    }
    return out;
  }

  if (id === 'tilt-focus') {
    const focusY = h * (0.1 + pA * 0.8);
    const bandHalf = Math.max(h * 0.06, h * (0.08 + pB * 0.25));
    const blurRad = Math.max(2, Math.min(w, h) * 0.022 * mix);
    const blurred = makeBlurredCanvas(source, blurRad);
    ctx.drawImage(blurred, 0, 0);
    // Punch sharp horizontal band back in with smooth gradient mask
    const sharpMask = document.createElement('canvas');
    sharpMask.width = w;
    sharpMask.height = h;
    const smCtx = sharpMask.getContext('2d');
    if (smCtx) {
      smCtx.drawImage(source, 0, 0);
      smCtx.globalCompositeOperation = 'destination-in';
      const grad = smCtx.createLinearGradient(0, focusY - bandHalf * 1.8, 0, focusY + bandHalf * 1.8);
      grad.addColorStop(0, 'rgba(0,0,0,0)');
      grad.addColorStop(0.35, 'rgba(0,0,0,1)');
      grad.addColorStop(0.65, 'rgba(0,0,0,1)');
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      smCtx.fillStyle = grad;
      smCtx.fillRect(0, 0, w, h);
      ctx.drawImage(sharpMask, 0, 0);
    }
    return out;
  }

  // Pixel-level filters
  ctx.drawImage(source, 0, 0);
  const srcData = ctx.getImageData(0, 0, w, h);
  const orig = srcData.data;
  const dstData = ctx.createImageData(w, h);
  const dst = dstData.data;

  // Prepare optional auxiliary canvas for painterly/watercolor/sketch
  let aux: Uint8ClampedArray | null = null;
  if (id === 'watercolor' || id === 'oil-paint' || id === 'charcoal') {
    const blurRad =
      id === 'oil-paint'
        ? Math.max(1.2, 1 + pA * 4.5)
        : id === 'watercolor'
          ? Math.max(1.5, 1 + pA * 6)
          : Math.max(1.0, 0.8 + pA * 2.6);
    const auxCanvas = makeBlurredCanvas(source, blurRad);
    const auxCtx = auxCanvas.getContext('2d');
    if (auxCtx) aux = auxCtx.getImageData(0, 0, w, h).data;
  }

  const colA = hexToRgb(config.colorA, [18, 22, 18]);
  const colB = hexToRgb(config.colorB, [243, 246, 241]);

  if (id === 'rgb-split') {
    const shift = Math.max(1, Math.round((w * 0.032) * (0.2 + pA * 1.4)));
    const angle = pB * Math.PI * 2;
    const dx = Math.round(Math.cos(angle) * shift);
    const dy = Math.round(Math.sin(angle) * shift);
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const i = (y * w + x) * 4;
        const rx = Math.max(0, Math.min(w - 1, x - dx));
        const ry = Math.max(0, Math.min(h - 1, y - dy));
        const bx = Math.max(0, Math.min(w - 1, x + dx));
        const by = Math.max(0, Math.min(h - 1, y + dy));
        const ri = (ry * w + rx) * 4;
        const bi = (by * w + bx) * 4;
        const r = orig[ri];
        const g = orig[i + 1];
        const b = orig[bi + 2];
        const a = Math.max(orig[i + 3], Math.round((orig[ri + 3] + orig[bi + 3]) * 0.45));
        dst[i] = clampByte(orig[i] * (1 - mix) + r * mix);
        dst[i + 1] = clampByte(orig[i + 1] * (1 - mix) + g * mix);
        dst[i + 2] = clampByte(orig[i + 2] * (1 - mix) + b * mix);
        dst[i + 3] = Math.round(orig[i + 3] * (1 - mix) + a * mix);
      }
    }
    ctx.putImageData(dstData, 0, 0);
    return out;
  }

  if (id === 'pixel-shift') {
    const bandCount = Math.max(4, Math.round(6 + pB * 28));
    const bandH = Math.max(2, Math.floor(h / bandCount));
    const maxShift = Math.round(w * (0.02 + pA * 0.14) * mix);
    const splitCh = Math.max(1, Math.round(maxShift * 0.18));
    for (let y = 0; y < h; y++) {
      const band = Math.floor(y / bandH);
      const rVal = hash2D(band, 91);
      const rowShift = rVal > 0.48 ? Math.round((hash2D(band, 217) - 0.5) * 2 * maxShift) : 0;
      for (let x = 0; x < w; x++) {
        const sx = Math.max(0, Math.min(w - 1, x - rowShift));
        const rx = Math.max(0, Math.min(w - 1, sx - (rowShift !== 0 ? splitCh : 0)));
        const i = (y * w + x) * 4;
        const si = (y * w + sx) * 4;
        const ri = (y * w + rx) * 4;
        dst[i] = orig[ri];
        dst[i + 1] = orig[si + 1];
        dst[i + 2] = orig[si + 2];
        dst[i + 3] = orig[si + 3];
      }
    }
    ctx.putImageData(dstData, 0, 0);
    return out;
  }

  if (id === 'vhs') {
    const scanPeriod = Math.max(2, Math.round(2 + (1 - pA) * 5));
    const jitterAmp = Math.round(w * 0.015 * pB * mix);
    const chroma = Math.max(1, Math.round(w * 0.008 * pB * mix));
    for (let y = 0; y < h; y++) {
      const wave = Math.sin(y * 0.08) * jitterAmp * (hash2D(Math.floor(y / 6), 41) > 0.62 ? 1.4 : 0.25);
      const rowShift = Math.round(wave);
      const scanDark = y % scanPeriod === 0 ? 1 - 0.28 * mix : 1;
      for (let x = 0; x < w; x++) {
        const sx = Math.max(0, Math.min(w - 1, x - rowShift));
        const rx = Math.max(0, Math.min(w - 1, sx - chroma));
        const bx = Math.max(0, Math.min(w - 1, sx + chroma));
        const i = (y * w + x) * 4;
        const si = (y * w + sx) * 4;
        const ri = (y * w + rx) * 4;
        const bi = (y * w + bx) * 4;
        const a = orig[si + 3];
        if (a === 0) {
          dst[i + 3] = 0;
          continue;
        }
        const grain = (hash2D(x, y) - 0.5) * 24 * mix;
        const r = clampByte((orig[ri] * 0.8 + orig[si] * 0.2) * scanDark + grain);
        const g = clampByte(orig[si + 1] * scanDark + grain);
        const b = clampByte((orig[bi + 2] * 0.8 + orig[si + 2] * 0.2) * scanDark + grain);
        dst[i] = clampByte(orig[i] * (1 - mix) + r * mix);
        dst[i + 1] = clampByte(orig[i + 1] * (1 - mix) + g * mix);
        dst[i + 2] = clampByte(orig[i + 2] * (1 - mix) + b * mix);
        dst[i + 3] = a;
      }
    }
    ctx.putImageData(dstData, 0, 0);
    return out;
  }

  // Per-pixel / neighborhood filters
  const levels = Math.max(2, Math.round(2 + pA * 6));
  const oilStep = Math.max(2, Math.round(2 + pB * 14));
  const dotCell = Math.max(4, Math.round(4 + pA * 14));
  const thresholdVal = 40 + pA * 175;

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      const r0 = orig[i];
      const g0 = orig[i + 1];
      const b0 = orig[i + 2];
      const a0 = orig[i + 3];
      if (a0 === 0) {
        dst[i + 3] = 0;
        continue;
      }

      let r = r0;
      let g = g0;
      let b = b0;
      const lum = 0.299 * r0 + 0.587 * g0 + 0.114 * b0;

      if (id === 'posterize' || id === 'cutout') {
        const srcR = id === 'cutout' && aux ? aux[i] : r0;
        const srcG = id === 'cutout' && aux ? aux[i + 1] : g0;
        const srcB = id === 'cutout' && aux ? aux[i + 2] : b0;
        const q = (v: number) => Math.round((v / 255) * (levels - 1)) * (255 / (levels - 1));
        r = q(srcR);
        g = q(srcG);
        b = q(srcB);
        if (id === 'posterize') {
          const ct = 0.8 + pB * 0.8;
          r = clampByte((r - 128) * ct + 128);
          g = clampByte((g - 128) * ct + 128);
          b = clampByte((b - 128) * ct + 128);
        }
      } else if (id === 'oil-paint') {
        const br = aux ? aux[i] : r0;
        const bg = aux ? aux[i + 1] : g0;
        const bb = aux ? aux[i + 2] : b0;
        const q = (v: number) => Math.round(v / oilStep) * oilStep;
        r = q(br) * 1.04;
        g = q(bg) * 1.04;
        b = q(bb) * 1.04;
      } else if (id === 'watercolor') {
        const sr = aux ? aux[i] : r0;
        const sg = aux ? aux[i + 1] : g0;
        const sb = aux ? aux[i + 2] : b0;
        const rx = Math.min(w - 1, x + 1);
        const dy = Math.min(h - 1, y + 1);
        const iR = (y * w + rx) * 4;
        const iD = (dy * w + x) * 4;
        const edge =
          Math.abs(r0 - orig[iR]) +
          Math.abs(g0 - orig[iR + 1]) +
          Math.abs(r0 - orig[iD]) +
          Math.abs(g0 - orig[iD + 1]);
        const pool = Math.min(1, (edge / 260) * (0.5 + pB * 1.5));
        const wobble = (hash2D(Math.floor(x / 3), Math.floor(y / 3)) - 0.5) * 14;
        r = (sr + wobble) * (1 - pool * 0.45);
        g = (sg + wobble) * (1 - pool * 0.45);
        b = (sb + wobble) * (1 - pool * 0.45);
      } else if (id === 'pencil-edge' || id === 'charcoal') {
        const lx = Math.max(0, x - 1);
        const rx = Math.min(w - 1, x + 1);
        const uy = Math.max(0, y - 1);
        const dy = Math.min(h - 1, y + 1);
        const lL = 0.299 * orig[(y * w + lx) * 4] + 0.587 * orig[(y * w + lx) * 4 + 1] + 0.114 * orig[(y * w + lx) * 4 + 2];
        const lR = 0.299 * orig[(y * w + rx) * 4] + 0.587 * orig[(y * w + rx) * 4 + 1] + 0.114 * orig[(y * w + rx) * 4 + 2];
        const lU = 0.299 * orig[(uy * w + x) * 4] + 0.587 * orig[(uy * w + x) * 4 + 1] + 0.114 * orig[(uy * w + x) * 4 + 2];
        const lD = 0.299 * orig[(dy * w + x) * 4] + 0.587 * orig[(dy * w + x) * 4 + 1] + 0.114 * orig[(dy * w + x) * 4 + 2];
        const grad = Math.sqrt((lR - lL) ** 2 + (lD - lU) ** 2);
        if (id === 'pencil-edge') {
          const strength = Math.min(1, (grad / Math.max(12, 90 - pA * 65)) * (0.6 + pB * 1.1));
          const t = 1 - strength;
          r = colA[0] * (1 - t) + colB[0] * t;
          g = colA[1] * (1 - t) + colB[1] * t;
          b = colA[2] * (1 - t) + colB[2] * t;
        } else {
          const baseLum = aux
            ? 0.299 * aux[i] + 0.587 * aux[i + 1] + 0.114 * aux[i + 2]
            : lum;
          const grit = (hash2D(x, y) - 0.5) * 90 * pB;
          const shade = Math.max(0, Math.min(1, (baseLum - grad * 1.4 + grit) / 255));
          r = colA[0] * (1 - shade) + colB[0] * shade;
          g = colA[1] * (1 - shade) + colB[1] * shade;
          b = colA[2] * (1 - shade) + colB[2] * shade;
        }
      } else if (id === 'ink-stamp') {
        const noise = (hash2D(x, y) - 0.5) * 28 * (1 - pB);
        const ink = lum + noise < thresholdVal ? 0 : 1;
        r = ink === 0 ? colA[0] : colB[0];
        g = ink === 0 ? colA[1] : colB[1];
        b = ink === 0 ? colA[2] : colB[2];
      } else if (id === 'dot-screen') {
        const cx = (Math.floor(x / dotCell) + 0.5) * dotCell;
        const cy = (Math.floor(y / dotCell) + 0.5) * dotCell;
        const sx = Math.max(0, Math.min(w - 1, Math.round(cx)));
        const sy = Math.max(0, Math.min(h - 1, Math.round(cy)));
        const si = (sy * w + sx) * 4;
        const sLum = (0.299 * orig[si] + 0.587 * orig[si + 1] + 0.114 * orig[si + 2]) / 255;
        const dark = Math.pow(Math.max(0, Math.min(1, 1 - sLum)), 0.65 + pB * 0.9);
        const dist = Math.hypot(x - cx, y - cy);
        const radius = dark * dotCell * 0.58;
        const inside = dist <= radius ? 0 : 1;
        r = inside === 0 ? colA[0] : colB[0];
        g = inside === 0 ? colA[1] : colB[1];
        b = inside === 0 ? colA[2] : colB[2];
      } else if (id === 'newspaper') {
        const cell = Math.max(3, Math.round(3 + pA * 6));
        const mod = Math.sin(((x + y) / cell) * Math.PI) * Math.sin(((x - y) / cell) * Math.PI);
        const ink = (lum / 255 + mod * 0.14) * 0.9 + 0.08 * pB;
        const gray = clampByte(ink * 245);
        r = gray * 1.03;
        g = gray * 0.99;
        b = gray * 0.91;
      } else if (id === 'crosshatch') {
        const pitch = Math.max(3, Math.round(3 + (1 - pA) * 7));
        const norm = lum / 255;
        const t = 0.2 + pB * 0.7;
        let isInk = false;
        if (norm < t * 0.9 && (x + y) % pitch <= 1) isInk = true;
        if (norm < t * 0.62 && (x - y + 4096) % pitch <= 1) isInk = true;
        if (norm < t * 0.34 && y % pitch <= 1) isInk = true;
        r = isInk ? colA[0] : colB[0];
        g = isInk ? colA[1] : colB[1];
        b = isInk ? colA[2] : colB[2];
      } else if (id === 'film-fade') {
        const lift = 12 + pA * 44;
        const warm = pB * 22;
        r = lift + r0 * (1 - lift / 255) + warm * 0.65;
        g = lift + g0 * (1 - lift / 255) + warm * 0.22;
        b = lift + b0 * (1 - lift / 255) - warm * 0.35;
      } else if (id === 'duotone') {
        const ct = 0.75 + pB * 1.1;
        let t = lum / 255;
        t = Math.max(0, Math.min(1, (t - (0.3 + pA * 0.4)) * ct + 0.5));
        r = colA[0] * (1 - t) + colB[0] * t;
        g = colA[1] * (1 - t) + colB[1] * t;
        b = colA[2] * (1 - t) + colB[2] * t;
      } else if (id === 'noir-contrast') {
        const ct = 0.9 + pA * 1.4;
        const mid = (pB - 0.5) * 60;
        const v = clampByte((lum + mid - 128) * ct + 128);
        r = v;
        g = v;
        b = v;
      } else if (id === 'solarize') {
        const th = 50 + pA * 165;
        r = r0 > th ? 255 - r0 : r0;
        g = g0 > th ? 255 - g0 : g0;
        b = b0 > th ? 255 - b0 : b0;
        const boost = 0.9 + pB * 0.5;
        const nLum = 0.299 * r + 0.587 * g + 0.114 * b;
        r = nLum + (r - nLum) * boost;
        g = nLum + (g - nLum) * boost;
        b = nLum + (b - nLum) * boost;
      }

      dst[i] = clampByte(r0 * (1 - mix) + r * mix);
      dst[i + 1] = clampByte(g0 * (1 - mix) + g * mix);
      dst[i + 2] = clampByte(b0 * (1 - mix) + b * mix);
      dst[i + 3] = a0;
    }
  }

  ctx.putImageData(dstData, 0, 0);
  // Subtle film grain on top of Film Fade / Newspaper
  if (id === 'film-fade' || id === 'newspaper') {
    const cloned = cloneCanvas(out);
    const cCtx = cloned.getContext('2d');
    if (cCtx) return cloned;
  }
  return out;
}
