import type { CSSProperties } from 'react';
import type { ChromePresetId, ChromeTextEffect, TextLayer } from '../types/editor';

export interface ChromeEffectPreset {
  id: Exclude<ChromePresetId, 'none' | 'custom'>;
  name: string;
  description: string;
  previewText: string;
  /** CSS gradient used on preset chips & carousel previews */
  cssGradient: string;
  /** Environment-map color stops [offset 0..1, hex] for metallic band synthesis */
  envStops: Array<[number, string]>;
  fontFamily?: string;
  fontWeight?: number;
  chromeEffect: ChromeTextEffect;
}

export const DEFAULT_CHROME_EFFECT: ChromeTextEffect = {
  enabled: false,
  presetId: 'none',
  angle: 112,
  reflectionScale: 1.0,
  bevelSize: 8,
  bevelStrength: 0.9,
  contrast: 1.35,
  gloss: 0.95,
  tintColor: '#FFFFFF',
  tintStrength: 0,
  grain: 0.14,
};

export const CHROME_EFFECT_PRESETS: ChromeEffectPreset[] = [
  {
    id: 'classic',
    name: 'Classic Silver',
    description: 'Mirror-polish liquid chrome with crisp horizon reflection',
    previewText: 'CHROME',
    cssGradient:
      'linear-gradient(178deg, #FFFFFF 0%, #D9E2EC 16%, #181D24 44%, #F8FAFC 50%, #7B8794 58%, #E6EEF5 78%, #101418 100%)',
    envStops: [
      [0.0, '#F8FAFC'],
      [0.18, '#CBD5E1'],
      [0.36, '#334155'],
      [0.46, '#0F172A'],
      [0.50, '#FFFFFF'],
      [0.55, '#E2E8F0'],
      [0.64, '#1E293B'],
      [0.78, '#94A3B8'],
      [0.88, '#F8FAFC'],
      [1.0, '#111827'],
    ],
    fontFamily: 'Space Grotesk',
    fontWeight: 800,
    chromeEffect: {
      enabled: true,
      presetId: 'classic',
      angle: 94,
      reflectionScale: 1.0,
      bevelSize: 9,
      bevelStrength: 1.05,
      contrast: 1.45,
      gloss: 1.1,
      tintColor: '#E2E8F0',
      tintStrength: 0.08,
      grain: 0.14,
    },
  },
  {
    id: 'gold',
    name: 'Liquid Gold',
    description: 'High-gloss 24k metallic gold with warm bevel highlights',
    previewText: 'GOLD',
    cssGradient:
      'linear-gradient(178deg, #FFFBEB 0%, #FCD34D 18%, #451A03 45%, #FEF3C7 51%, #B45309 62%, #FDE68A 82%, #291205 100%)',
    envStops: [
      [0.0, '#FFFBEB'],
      [0.18, '#FBBF24'],
      [0.36, '#78350F'],
      [0.46, '#291205'],
      [0.51, '#FEF9C3'],
      [0.58, '#F59E0B'],
      [0.68, '#451A03'],
      [0.82, '#FCD34D'],
      [0.92, '#FFFBEB'],
      [1.0, '#451A03'],
    ],
    fontFamily: 'Playfair Display',
    fontWeight: 800,
    chromeEffect: {
      enabled: true,
      presetId: 'gold',
      angle: 98,
      reflectionScale: 1.05,
      bevelSize: 8,
      bevelStrength: 0.95,
      contrast: 1.38,
      gloss: 1.0,
      tintColor: '#F59E0B',
      tintStrength: 0.25,
      grain: 0.12,
    },
  },
  {
    id: 'holographic',
    name: 'Holographic',
    description: 'Iridescent prism chrome with cyan, lilac, and pink sheen',
    previewText: 'PRISM',
    cssGradient:
      'linear-gradient(135deg, #F0ABFC 0%, #E0F2FE 22%, #1E1B4B 44%, #67E8F9 52%, #F472B6 66%, #C4B5FD 84%, #0F172A 100%)',
    envStops: [
      [0.0, '#F5D0FE'],
      [0.18, '#67E8F9'],
      [0.36, '#312E81'],
      [0.46, '#0F172A'],
      [0.51, '#ECFEFF'],
      [0.58, '#F472B6'],
      [0.70, '#4C1D95'],
      [0.84, '#A5F3FC'],
      [0.93, '#FDE68A'],
      [1.0, '#1E1B4B'],
    ],
    fontFamily: 'Syne',
    fontWeight: 800,
    chromeEffect: {
      enabled: true,
      presetId: 'holographic',
      angle: 118,
      reflectionScale: 1.15,
      bevelSize: 10,
      bevelStrength: 1.0,
      contrast: 1.3,
      gloss: 1.15,
      tintColor: '#C084FC',
      tintStrength: 0.16,
      grain: 0.16,
    },
  },
  {
    id: 'lime',
    name: 'Acid Lime',
    description: 'Signature anodized lime metal with dark obsidian mirror bands',
    previewText: 'ACID',
    cssGradient:
      'linear-gradient(178deg, #F7FEE7 0%, #BEF264 20%, #142207 46%, #ECFCCB 52%, #4D7C0F 64%, #A3E635 84%, #0B1206 100%)',
    envStops: [
      [0.0, '#F7FEE7'],
      [0.18, '#A3E635'],
      [0.36, '#365314'],
      [0.46, '#0B1206'],
      [0.51, '#ECFCCB'],
      [0.58, '#84CC16'],
      [0.70, '#1A2E05'],
      [0.84, '#BEF264'],
      [0.94, '#F7FEE7'],
      [1.0, '#0E1707'],
    ],
    fontFamily: 'Space Grotesk',
    fontWeight: 800,
    chromeEffect: {
      enabled: true,
      presetId: 'lime',
      angle: 96,
      reflectionScale: 1.0,
      bevelSize: 9,
      bevelStrength: 1.05,
      contrast: 1.4,
      gloss: 1.05,
      tintColor: '#84CC16',
      tintStrength: 0.22,
      grain: 0.15,
    },
  },
  {
    id: 'rose',
    name: 'Rose Metal',
    description: 'Brushed rose-copper chrome with satin highlight bands',
    previewText: 'ROSE',
    cssGradient:
      'linear-gradient(178deg, #FFF1F2 0%, #FDA4AF 20%, #4C0519 46%, #FFE4E6 52%, #BE123C 62%, #FECDD3 84%, #1F070E 100%)',
    envStops: [
      [0.0, '#FFF1F2'],
      [0.18, '#FB7185'],
      [0.36, '#881337'],
      [0.46, '#1F070E'],
      [0.51, '#FFE4E6'],
      [0.59, '#F43F5E'],
      [0.71, '#4C0519'],
      [0.84, '#FDA4AF'],
      [0.93, '#FFF1F2'],
      [1.0, '#2C0A14'],
    ],
    fontFamily: 'Montserrat',
    fontWeight: 900,
    chromeEffect: {
      enabled: true,
      presetId: 'rose',
      angle: 102,
      reflectionScale: 1.02,
      bevelSize: 8,
      bevelStrength: 0.92,
      contrast: 1.32,
      gloss: 0.98,
      tintColor: '#F43F5E',
      tintStrength: 0.2,
      grain: 0.14,
    },
  },
  {
    id: 'obsidian',
    name: 'Obsidian',
    description: 'Dark smoked titanium with razor-sharp edge specular glints',
    previewText: 'DARK',
    cssGradient:
      'linear-gradient(178deg, #E2E8F0 0%, #475569 18%, #020617 45%, #94A3B8 51%, #0F172A 62%, #64748B 82%, #020617 100%)',
    envStops: [
      [0.0, '#CBD5E1'],
      [0.16, '#475569'],
      [0.35, '#0F172A'],
      [0.45, '#020617'],
      [0.50, '#F1F5F9'],
      [0.54, '#64748B'],
      [0.65, '#020617'],
      [0.82, '#334155'],
      [0.92, '#CBD5E1'],
      [1.0, '#020617'],
    ],
    fontFamily: 'Anton',
    fontWeight: 400,
    chromeEffect: {
      enabled: true,
      presetId: 'obsidian',
      angle: 90,
      reflectionScale: 1.12,
      bevelSize: 10,
      bevelStrength: 1.18,
      contrast: 1.6,
      gloss: 1.25,
      tintColor: '#94A3B8',
      tintStrength: 0.12,
      grain: 0.2,
    },
  },
];

export const CHROME_EFFECT_PRESET_MAP: Record<string, ChromeEffectPreset> = Object.fromEntries(
  CHROME_EFFECT_PRESETS.map((p) => [p.id, p])
);

export function normalizeChromeEffect(cfg?: Partial<ChromeTextEffect>): ChromeTextEffect {
  return {
    enabled: Boolean(cfg?.enabled),
    presetId: cfg?.presetId ?? (cfg?.enabled ? 'custom' : 'none'),
    angle: ((Number(cfg?.angle ?? DEFAULT_CHROME_EFFECT.angle) % 360) + 360) % 360,
    reflectionScale: Math.max(
      0.4,
      Math.min(2.5, Number(cfg?.reflectionScale ?? DEFAULT_CHROME_EFFECT.reflectionScale))
    ),
    bevelSize: Math.max(1, Math.min(24, Number(cfg?.bevelSize ?? DEFAULT_CHROME_EFFECT.bevelSize))),
    bevelStrength: Math.max(
      0,
      Math.min(1.5, Number(cfg?.bevelStrength ?? DEFAULT_CHROME_EFFECT.bevelStrength))
    ),
    contrast: Math.max(0.6, Math.min(2.4, Number(cfg?.contrast ?? DEFAULT_CHROME_EFFECT.contrast))),
    gloss: Math.max(0, Math.min(1.5, Number(cfg?.gloss ?? DEFAULT_CHROME_EFFECT.gloss))),
    tintColor: cfg?.tintColor || DEFAULT_CHROME_EFFECT.tintColor,
    tintStrength: Math.max(
      0,
      Math.min(1, Number(cfg?.tintStrength ?? DEFAULT_CHROME_EFFECT.tintStrength))
    ),
    grain: Math.max(0, Math.min(1, Number(cfg?.grain ?? DEFAULT_CHROME_EFFECT.grain))),
  };
}

export function isChromeEffectActive(layer: Pick<TextLayer, 'chromeEffect'>): boolean {
  return Boolean(layer.chromeEffect?.enabled);
}

/** Lightweight CSS metallic gradient styling for preset buttons and carousel overview thumbnails */
export function buildCssChromeStyle(
  chrome?: ChromeTextEffect,
  presetOverrideId?: string
): CSSProperties {
  if (!chrome?.enabled && !presetOverrideId) return {};
  const preset =
    CHROME_EFFECT_PRESET_MAP[presetOverrideId || chrome?.presetId || 'classic'] ||
    CHROME_EFFECT_PRESETS[0];

  const baseAngle = chrome?.angle ?? preset.chromeEffect.angle;
  // Convert sheen direction into CSS linear-gradient angle
  const cssAngle = Math.round(baseAngle + 90);
  const stops = preset.envStops
    .map(([pos, color]) => `${color} ${Math.round(pos * 100)}%`)
    .join(', ');

  return {
    backgroundImage: `linear-gradient(${cssAngle}deg, ${stops})`,
    WebkitBackgroundClip: 'text',
    backgroundClip: 'text',
    color: 'transparent',
    WebkitTextFillColor: 'transparent',
    filter: chrome
      ? `contrast(${Math.max(0.75, Math.min(1.8, chrome.contrast)).toFixed(2)}) drop-shadow(0 1px 1px rgba(0,0,0,0.45))`
      : 'contrast(1.25) drop-shadow(0 1px 1px rgba(0,0,0,0.45))',
  };
}

function makeOffscreen(w: number, h: number): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(w));
  c.height = Math.max(1, Math.round(h));
  return c;
}

// Cached monochrome film grain tile for fast, consistent metallic texture synthesis
let cachedGrainTile: HTMLCanvasElement | null = null;
function getGrainTile(): HTMLCanvasElement {
  if (cachedGrainTile) return cachedGrainTile;
  const size = 128;
  const c = makeOffscreen(size, size);
  const ctx = c.getContext('2d');
  if (ctx) {
    const img = ctx.createImageData(size, size);
    const px = img.data;
    // Deterministic pseudo-random pattern so exports stay consistent across redraws
    let seed = 133742;
    const nextRand = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967295;
    };
    for (let i = 0; i < px.length; i += 4) {
      const v = Math.round(nextRand() * 255);
      px[i] = v;
      px[i + 1] = v;
      px[i + 2] = v;
      px[i + 3] = 255;
    }
    ctx.putImageData(img, 0, 0);
  }
  cachedGrainTile = c;
  return c;
}

/** Finds non-transparent bounds so metallic reflection bands align tightly to the glyphs */
function findAlphaBounds(
  canvas: HTMLCanvasElement
): { minX: number; minY: number; maxX: number; maxY: number } | null {
  const w = canvas.width;
  const h = canvas.height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  const data = ctx.getImageData(0, 0, w, h).data;
  let minX = w;
  let minY = h;
  let maxX = -1;
  let maxY = -1;
  // Stride by 2px for speed on very large text canvases
  const step = w * h > 500_000 ? 2 : 1;
  for (let y = 0; y < h; y += step) {
    const rowOffset = y * w;
    for (let x = 0; x < w; x += step) {
      const a = data[(rowOffset + x) * 4 + 3];
      if (a > 8) {
        if (x < minX) minX = x;
        if (y < minY) minY = y;
        if (x > maxX) maxX = x;
        if (y > maxY) maxY = y;
      }
    }
  }
  if (maxX < minX || maxY < minY) return null;
  return { minX, minY, maxX, maxY };
}

function buildBlurredMask(source: HTMLCanvasElement, radius: number): HTMLCanvasElement {
  const out = makeOffscreen(source.width, source.height);
  const ctx = out.getContext('2d');
  if (!ctx) return out;
  if (radius <= 0.4) {
    ctx.drawImage(source, 0, 0);
    return out;
  }
  const supportsFilter = typeof (ctx as Partial<CanvasRenderingContext2D>).filter === 'string';
  if (supportsFilter) {
    ctx.filter = `blur(${radius.toFixed(1)}px)`;
    ctx.drawImage(source, 0, 0);
    ctx.filter = 'none';
  } else {
    ctx.drawImage(source, 0, 0);
  }
  return out;
}

/**
 * Transforms an offscreen transparent mask canvas (containing the rendered front text glyphs)
 * into a multi-stage liquid chrome face:
 *   1. Environment-map metallic gradient bands (angled & scaled)
 *   2. Glass/Blobilize inner specular bevel (highlight ridge + dark bottom rim)
 *   3. Specular gloss edge glint
 *   4. Curves-style contrast amplification (pixel LUT inside glyph alpha)
 *   5. Optional color tint overlay
 *   6. Procedural film grain texture
 */
export function renderChromeFaceCanvas(
  maskCanvas: HTMLCanvasElement,
  rawEffect: ChromeTextEffect,
  scaleFactor = 1
): HTMLCanvasElement {
  const w = maskCanvas.width;
  const h = maskCanvas.height;
  const out = makeOffscreen(w, h);
  const ctx = out.getContext('2d');
  if (!ctx) return out;

  const fx = normalizeChromeEffect(rawEffect);
  const preset =
    CHROME_EFFECT_PRESET_MAP[fx.presetId || 'classic'] || CHROME_EFFECT_PRESETS[0];

  const bounds = findAlphaBounds(maskCanvas);
  if (!bounds) return out;

  const bw = Math.max(12, bounds.maxX - bounds.minX);
  const bh = Math.max(12, bounds.maxY - bounds.minY);
  const cx = (bounds.minX + bounds.maxX) / 2;
  const cy = (bounds.minY + bounds.maxY) / 2;

  // 1. Metallic environment-map reflection fill
  const rad = (fx.angle * Math.PI) / 180;
  const projSpan =
    Math.abs(Math.cos(rad)) * bw + Math.abs(Math.sin(rad)) * bh;
  const halfSpan = Math.max(16, (projSpan * 0.56) / Math.max(0.4, fx.reflectionScale));
  const gx0 = cx - Math.cos(rad) * halfSpan;
  const gy0 = cy - Math.sin(rad) * halfSpan;
  const gx1 = cx + Math.cos(rad) * halfSpan;
  const gy1 = cy + Math.sin(rad) * halfSpan;

  const envGrad = ctx.createLinearGradient(gx0, gy0, gx1, gy1);
  for (const [offset, color] of preset.envStops) {
    envGrad.addColorStop(Math.max(0, Math.min(1, offset)), color);
  }

  // Draw base alpha mask, then fill metallic bands inside it
  ctx.drawImage(maskCanvas, 0, 0);
  ctx.globalCompositeOperation = 'source-in';
  ctx.fillStyle = envGrad;
  ctx.fillRect(0, 0, w, h);

  // Subtle cross-band wave reflection simulating curved liquid chrome surface
  const waveGrad = ctx.createRadialGradient(
    cx - bw * 0.14,
    cy - bh * 0.24,
    Math.min(bw, bh) * 0.04,
    cx,
    cy,
    Math.max(bw, bh) * 0.65
  );
  waveGrad.addColorStop(0, `rgba(255,255,255,${Math.min(0.65, 0.28 * fx.gloss).toFixed(2)})`);
  waveGrad.addColorStop(0.42, 'rgba(255,255,255,0)');
  waveGrad.addColorStop(0.75, 'rgba(0,0,0,0.22)');
  waveGrad.addColorStop(1, `rgba(255,255,255,${Math.min(0.32, 0.14 * fx.gloss).toFixed(2)})`);
  ctx.globalCompositeOperation = 'source-atop';
  ctx.fillStyle = waveGrad;
  ctx.fillRect(0, 0, w, h);

  // 2. Glass / Blobilize inner bevel (directional specular highlight + shadow rim)
  const scaledBevel = Math.max(1, fx.bevelSize * Math.max(0.5, scaleFactor));
  if (fx.bevelStrength > 0.02 || fx.gloss > 0.02) {
    const blurred = buildBlurredMask(maskCanvas, scaledBevel * 0.55);
    const shift = Math.max(1.2, scaledBevel * 0.38);
    const sDx = Math.cos(rad - Math.PI * 0.15) * shift;
    const sDy = Math.sin(rad - Math.PI * 0.15) * shift;

    // Build edge-only bevel highlight (mask - shifted blurred mask)
    const hiCanvas = makeOffscreen(w, h);
    const hCtx = hiCanvas.getContext('2d');
    if (hCtx) {
      hCtx.drawImage(maskCanvas, 0, 0);
      hCtx.globalCompositeOperation = 'destination-out';
      hCtx.drawImage(blurred, sDx, sDy);
      hCtx.globalCompositeOperation = 'source-in';
      hCtx.fillStyle = '#FFFFFF';
      hCtx.fillRect(0, 0, w, h);

      ctx.save();
      ctx.globalCompositeOperation = 'source-atop';
      ctx.globalAlpha = Math.min(0.95, 0.62 * fx.bevelStrength + 0.18 * fx.gloss);
      ctx.drawImage(hiCanvas, 0, 0);
      ctx.restore();
    }

    // Build edge-only dark bevel rim (opposite side)
    const shCanvas = makeOffscreen(w, h);
    const sCtx = shCanvas.getContext('2d');
    if (sCtx) {
      sCtx.drawImage(maskCanvas, 0, 0);
      sCtx.globalCompositeOperation = 'destination-out';
      sCtx.drawImage(blurred, -sDx, -sDy);
      sCtx.globalCompositeOperation = 'source-in';
      sCtx.fillStyle = '#05070A';
      sCtx.fillRect(0, 0, w, h);

      ctx.save();
      ctx.globalCompositeOperation = 'source-atop';
      ctx.globalAlpha = Math.min(0.88, 0.56 * fx.bevelStrength);
      ctx.drawImage(shCanvas, 0, 0);
      ctx.restore();
    }

    // Razor-sharp inner specular rim glint along the entire letter edge
    if (fx.gloss > 0.05) {
      const innerRim = makeOffscreen(w, h);
      const rCtx = innerRim.getContext('2d');
      if (rCtx) {
        const tightBlur = buildBlurredMask(maskCanvas, Math.max(0.9, scaledBevel * 0.22));
        rCtx.drawImage(maskCanvas, 0, 0);
        rCtx.globalCompositeOperation = 'destination-out';
        rCtx.drawImage(tightBlur, 0, 0);
        rCtx.globalCompositeOperation = 'source-in';
        rCtx.fillStyle = '#FFFFFF';
        rCtx.fillRect(0, 0, w, h);

        ctx.save();
        ctx.globalCompositeOperation = 'source-atop';
        ctx.globalAlpha = Math.min(0.85, 0.42 * fx.gloss);
        ctx.drawImage(innerRim, 0, 0);
        ctx.restore();
      }
    }
  }

  // 3. Curves-style metallic contrast LUT inside visible glyph pixels
  if (Math.abs(fx.contrast - 1) > 0.03) {
    const imgData = ctx.getImageData(0, 0, w, h);
    const px = imgData.data;
    const c = fx.contrast;
    const lut = new Uint8ClampedArray(256);
    for (let i = 0; i < 256; i++) {
      const norm = i / 255;
      // Smooth S-curve metallic tone mapping pivoted around 0.48
      const centered = (norm - 0.48) * c + 0.5;
      lut[i] = Math.round(Math.max(0, Math.min(1, centered)) * 255);
    }
    for (let i = 0; i < px.length; i += 4) {
      if (px[i + 3] > 2) {
        px[i] = lut[px[i]];
        px[i + 1] = lut[px[i + 1]];
        px[i + 2] = lut[px[i + 2]];
      }
    }
    ctx.putImageData(imgData, 0, 0);
  }

  // 4. Optional metallic color tint
  if (fx.tintStrength > 0.01 && fx.tintColor) {
    ctx.save();
    ctx.globalCompositeOperation = 'source-atop';
    ctx.globalAlpha = Math.min(0.85, fx.tintStrength * 0.72);
    ctx.fillStyle = fx.tintColor;
    ctx.fillRect(0, 0, w, h);
    ctx.restore();

    // Preserve crisp specular peaks after tinting
    ctx.save();
    ctx.globalCompositeOperation = 'source-atop';
    ctx.globalAlpha = Math.min(0.32, fx.tintStrength * 0.25);
    ctx.fillStyle = envGrad;
    ctx.fillRect(0, 0, w, h);
    ctx.restore();
  }

  // 5. Procedural film grain texture (After Effects Noise overlay feel)
  if (fx.grain > 0.01) {
    const pattern = ctx.createPattern(getGrainTile(), 'repeat');
    if (pattern) {
      ctx.save();
      ctx.globalCompositeOperation = 'source-atop';
      ctx.globalAlpha = Math.min(0.45, fx.grain * 0.34);
      ctx.fillStyle = pattern;
      ctx.fillRect(0, 0, w, h);
      ctx.restore();
    }
  }

  ctx.globalCompositeOperation = 'source-over';
  return out;
}
