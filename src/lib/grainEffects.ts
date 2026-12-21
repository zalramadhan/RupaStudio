import type { GrainEffect, GrainMode, GrainTextEffect } from '../types/editor';

export const DEFAULT_GRAIN_EFFECT: GrainTextEffect = {
  enabled: false,
  mode: 'dissolve',
  intensity: 85,
  size: 1.5,
  density: 58,
  softness: 0,
  seed: 42,
  invert: false,
  duotoneEnabled: false,
  shadowColor: '#0E120C',
  highlightColor: '#A3E635',
};

export function normalizeGrainEffect(cfg?: Partial<GrainEffect>): GrainTextEffect {
  const clamp = (val: unknown, min: number, max: number, fallback: number): number => {
    const n = typeof val === 'number' && Number.isFinite(val) ? val : fallback;
    return Math.max(min, Math.min(max, n));
  };
  const mode: GrainMode =
    cfg?.mode === 'halftone' ? 'halftone' : cfg?.mode === 'soft' ? 'soft' : 'dissolve';
  const defaultSoftness = mode === 'soft' ? 55 : 0;

  return {
    enabled: Boolean(cfg?.enabled),
    mode,
    intensity: clamp(cfg?.intensity, 0, 100, DEFAULT_GRAIN_EFFECT.intensity),
    size: clamp(cfg?.size, 0.5, 8, DEFAULT_GRAIN_EFFECT.size),
    density: clamp(cfg?.density, 0, 100, DEFAULT_GRAIN_EFFECT.density),
    softness: clamp(cfg?.softness, 0, 100, defaultSoftness),
    seed: Math.max(0, Math.round(clamp(cfg?.seed, 0, 999999, DEFAULT_GRAIN_EFFECT.seed))),
    invert: Boolean(cfg?.invert),
    duotoneEnabled: Boolean(cfg?.duotoneEnabled),
    shadowColor:
      typeof cfg?.shadowColor === 'string' && cfg.shadowColor.startsWith('#')
        ? cfg.shadowColor
        : DEFAULT_GRAIN_EFFECT.shadowColor!,
    highlightColor:
      typeof cfg?.highlightColor === 'string' && cfg.highlightColor.startsWith('#')
        ? cfg.highlightColor
        : DEFAULT_GRAIN_EFFECT.highlightColor!,
  };
}

export function isGrainEffectActive(layer: { grainEffect?: GrainEffect }): boolean {
  const g = layer.grainEffect;
  if (!g?.enabled) return false;
  return g.intensity > 0 || Boolean(g.invert) || Boolean(g.duotoneEnabled);
}

function parseHexRgb(hex: string, fallback: [number, number, number]): [number, number, number] {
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

/** Fast deterministic 2D cell hash returning a uniform float in [0, 1). */
function hashCell(bx: number, by: number, seed: number): number {
  let h = (Math.imul(bx, 374761393) + Math.imul(by, 668265263) + Math.imul(seed | 0, 1442695041)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h = h ^ (h >>> 16);
  return (h >>> 0) / 4294967296;
}

/** Smooth Hermite interpolation for organic sub-pixel noise transitions. */
function smoothValueNoise(x: number, y: number, seed: number): number {
  const x0 = Math.floor(x);
  const y0 = Math.floor(y);
  const fx = x - x0;
  const fy = y - y0;
  const ux = fx * fx * (3 - 2 * fx);
  const uy = fy * fy * (3 - 2 * fy);

  const n00 = hashCell(x0, y0, seed);
  const n10 = hashCell(x0 + 1, y0, seed);
  const n01 = hashCell(x0, y0 + 1, seed);
  const n11 = hashCell(x0 + 1, y0 + 1, seed);

  const nx0 = n00 + (n10 - n00) * ux;
  const nx1 = n01 + (n11 - n01) * ux;
  return nx0 + (nx1 - nx0) * uy;
}

function clamp01(v: number): number {
  return v <= 0 ? 0 : v >= 1 ? 1 : v;
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  if (edge1 <= edge0) return x < edge0 ? 0 : 1;
  const t = clamp01((x - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
}

/**
 * Applies Dissolve stipple, Soft/Fine film grain, or an angled Halftone dot screen
 * over the source canvas with optional softness feathering, Duotone mapping, and
 * RGB invert while preserving canvas transparency.
 */
export function applyGrainDissolveToCanvas(
  sourceCanvas: HTMLCanvasElement,
  rawEffect: GrainEffect,
  scaleRatio = 1,
  solidFillHex?: string
): HTMLCanvasElement {
  const fx = normalizeGrainEffect(rawEffect);
  if (!fx.enabled || (fx.intensity <= 0 && !fx.invert && !fx.duotoneEnabled)) {
    return sourceCanvas;
  }

  const w = sourceCanvas.width;
  const h = sourceCanvas.height;
  if (w <= 0 || h <= 0) return sourceCanvas;

  const outCanvas = document.createElement('canvas');
  outCanvas.width = w;
  outCanvas.height = h;
  const outCtx = outCanvas.getContext('2d');
  if (!outCtx) return sourceCanvas;

  outCtx.drawImage(sourceCanvas, 0, 0);
  const imgData = outCtx.getImageData(0, 0, w, h);
  const data = imgData.data;

  const isHalftone = fx.mode === 'halftone';
  const isSoft = fx.mode === 'soft';
  // Fractional cell size enables genuine fine/sub-pixel grain down to 0.5px
  const cellSize = Math.max(0.5, fx.size * Math.max(0.5, scaleRatio));
  const invCell = 1 / cellSize;
  const halftoneStep = Math.max(2.6, (fx.size * 2.2 + 1.8) * Math.max(0.55, scaleRatio));
  const t = fx.intensity / 100;
  const d = fx.density / 100;
  const s = (fx.softness ?? 0) / 100;
  // Density >= 50% keeps solid interiors (aNorm = 1) 100% opaque; lower density intentionally erodes cores
  const exponent = 1.85 - d * 1.3;
  const gain = d < 0.5 ? 0.35 + (d / 0.5) * 0.65 : 1.0 + ((d - 0.5) / 0.5) * 0.45;
  const seed = fx.seed | 0;
  const invert = fx.invert;
  const duotone = Boolean(fx.duotoneEnabled);
  const hasSolidFill = typeof solidFillHex === 'string' && solidFillHex.startsWith('#');
  const [solidR, solidG, solidB] = hasSolidFill
    ? parseHexRgb(solidFillHex!, [255, 255, 255])
    : [0, 0, 0];
  const [shR, shG, shB] = duotone
    ? parseHexRgb(fx.shadowColor || '#0E120C', [14, 18, 12])
    : [0, 0, 0];
  const [hiR, hiG, hiB] = duotone
    ? parseHexRgb(fx.highlightColor || '#A3E635', [163, 230, 53])
    : [255, 255, 255];

  // Rotated 45° halftone screen matrix (seed shifts the screen phase slightly)
  const angle = Math.PI / 4 + ((seed % 37) * 0.015);
  const cosA = Math.cos(angle);
  const sinA = Math.sin(angle);
  // Half-width factor for smooth alpha transition (scaled by distance from 0/1 so solid blacks stay pure black)
  const dissolveFeather = s * 0.5;
  const softFeather = Math.max(0.08, s * 0.65);
  const halftoneFeather = 0.55 + s * Math.max(1.1, halftoneStep * 0.28);

  for (let y = 0; y < h; y++) {
    const sy = y * invCell;
    const by = Math.floor(sy);
    const rowOffset = y * w * 4;
    for (let x = 0; x < w; x++) {
      const idx = rowOffset + x * 4;
      const origA = data[idx + 3];
      if (origA === 0) continue;

      let rVal = hasSolidFill ? solidR : data[idx];
      let gVal = hasSolidFill ? solidG : data[idx + 1];
      let bVal = hasSolidFill ? solidB : data[idx + 2];

      let finalA = origA;
      if (t > 0) {
        const aNorm = origA / 255;
        if (isHalftone) {
          // Use luminance modulation mainly for opaque photos; fade transparent/blurred edges strictly by alpha
          const lum = (0.299 * rVal + 0.587 * gVal + 0.114 * bVal) / 255;
          const lumFactor = hasSolidFill ? 1 : 0.35 + lum * 0.65;
          const htGain = d < 0.5 ? 0.4 + (d / 0.5) * 0.6 : 1.0 + ((d - 0.5) / 0.5) * 0.32;
          const rawWeight =
            aNorm <= 0.004 ? 0 : clamp01(Math.pow(aNorm, exponent) * htGain * lumFactor);
          const rx = x * cosA - y * sinA;
          const ry = x * sinA + y * cosA;
          const localX = ((rx % halftoneStep) + halftoneStep) % halftoneStep - halftoneStep / 2;
          const localY = ((ry % halftoneStep) + halftoneStep) % halftoneStep - halftoneStep / 2;
          const dist = Math.sqrt(localX * localX + localY * localY);
          const maxR = halftoneStep * 0.58;
          // Sub-linear falloff near 0 prevents tiny blur halos from inflating into solid edge crusts
          const dotR = rawWeight >= 0.999 ? halftoneStep : Math.pow(rawWeight, 0.72) * maxR;
          // Scale feather with dotR so vanishing dots actually shrink to 0px / transparent
          const effFeather = Math.min(halftoneFeather, Math.max(0.05, dotR * 1.15));
          const dotMask =
            dotR <= 0.04
              ? 0
              : dist <= dotR - effFeather * 0.15
                ? 1
                : dist >= dotR + effFeather
                  ? 0
                  : 1 - smoothstep(dotR - effFeather * 0.15, dotR + effFeather, dist);
          // Smoothly taper outer low-alpha dots into full transparency (eliminates hard bumpy crust)
          const edgeFade = smoothstep(0.02, 0.28, aNorm);
          const halftoneA = Math.round(dotMask * edgeFade * 255);
          finalA = Math.round(origA * (1 - t) + halftoneA * t);
        } else if (isSoft) {
          // Fine film grain: dissolves soft/blurred alpha cleanly while keeping kept pixels at full color (255)
          const keepProb = aNorm <= 0.004 ? 0 : Math.min(1, Math.pow(aNorm, exponent) * gain);
          if (keepProb >= 0.999) {
            finalA = Math.round(origA * (1 - t) + 255 * t);
          } else if (keepProb <= 0.001) {
            finalA = Math.round(origA * (1 - t));
          } else {
            const sx = x * invCell;
            const nFine = smoothValueNoise(sx * 1.9, sy * 1.9, seed);
            const micro = hashCell(x, y, seed + 3571);
            const blendNoise = nFine * 0.58 + micro * 0.42;
            const span = softFeather * Math.min(keepProb, 1 - keepProb) * 2;
            const alphaFactor =
              1 - smoothstep(keepProb - span, keepProb + span, blendNoise);
            const targetA = Math.round(alphaFactor * 255);
            finalA = Math.round(origA * (1 - t) + targetA * t);
          }
        } else {
          // Classic Dissolve with optional softness feathering and decimal cell size
          const keepProb = aNorm <= 0.004 ? 0 : Math.min(1, Math.pow(aNorm, exponent) * gain);
          if (keepProb >= 0.999) {
            finalA = Math.round(origA * (1 - t) + 255 * t);
          } else if (keepProb <= 0.001) {
            finalA = Math.round(origA * (1 - t));
          } else {
            const bx = Math.floor(x * invCell);
            const rnd = hashCell(bx, by, seed);
            let dissolvedA: number;
            if (dissolveFeather <= 0.001) {
              dissolvedA = rnd < keepProb ? 255 : 0;
            } else {
              const span = dissolveFeather * Math.min(keepProb, 1 - keepProb) * 2;
              const factor =
                1 - smoothstep(keepProb - span, keepProb + span, rnd);
              dissolvedA = Math.round(factor * 255);
            }
            finalA = Math.round(origA * (1 - t) + dissolvedA * t);
          }
        }
      }

      if (finalA <= 0) {
        data[idx + 3] = 0;
        continue;
      }

      if (duotone) {
        const lum = (0.299 * rVal + 0.587 * gVal + 0.114 * bVal) / 255;
        const mix = clamp01(lum);
        rVal = Math.round(shR + (hiR - shR) * mix);
        gVal = Math.round(shG + (hiG - shG) * mix);
        bVal = Math.round(shB + (hiB - shB) * mix);
      }

      if (invert) {
        rVal = 255 - rVal;
        gVal = 255 - gVal;
        bVal = 255 - bVal;
      }

      data[idx] = rVal;
      data[idx + 1] = gVal;
      data[idx + 2] = bVal;
      data[idx + 3] = finalA;
    }
  }

  outCtx.putImageData(imgData, 0, 0);
  return outCanvas;
}
