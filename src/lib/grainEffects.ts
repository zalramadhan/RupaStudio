import type { GrainEffect, GrainMode, GrainTextEffect } from '../types/editor';

export const DEFAULT_GRAIN_EFFECT: GrainTextEffect = {
  enabled: false,
  mode: 'dissolve',
  intensity: 85,
  size: 2,
  density: 58,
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
  const mode: GrainMode = cfg?.mode === 'halftone' ? 'halftone' : 'dissolve';

  return {
    enabled: Boolean(cfg?.enabled),
    mode,
    intensity: clamp(cfg?.intensity, 0, 100, DEFAULT_GRAIN_EFFECT.intensity),
    size: clamp(cfg?.size, 1, 8, DEFAULT_GRAIN_EFFECT.size),
    density: clamp(cfg?.density, 0, 100, DEFAULT_GRAIN_EFFECT.density),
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

/**
 * Applies either a Photoshop-style Dissolve stipple pass or an angled Halftone
 * dot screen over the source canvas, with optional Duotone mapping and RGB invert
 * while preserving canvas transparency.
 */
export function applyGrainDissolveToCanvas(
  sourceCanvas: HTMLCanvasElement,
  rawEffect: GrainEffect,
  scaleRatio = 1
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
  const cellPx = Math.max(1, Math.round(fx.size * Math.max(0.5, scaleRatio)));
  const halftoneStep = Math.max(3, Math.round((fx.size * 2.2 + 2) * Math.max(0.55, scaleRatio)));
  const t = fx.intensity / 100;
  const d = fx.density / 100;
  const exponent = 1.65 - d * 1.15;
  const gain = 0.45 + d * 0.85;
  const seed = fx.seed | 0;
  const invert = fx.invert;
  const duotone = Boolean(fx.duotoneEnabled);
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

  for (let y = 0; y < h; y++) {
    const by = (y / cellPx) | 0;
    const rowOffset = y * w * 4;
    for (let x = 0; x < w; x++) {
      const idx = rowOffset + x * 4;
      const origA = data[idx + 3];
      if (origA === 0) continue;

      let rVal = data[idx];
      let gVal = data[idx + 1];
      let bVal = data[idx + 2];

      let finalA = origA;
      if (t > 0) {
        const aNorm = origA / 255;
        if (isHalftone) {
          const lum = (0.299 * rVal + 0.587 * gVal + 0.114 * bVal) / 255;
          // Combine luminance & alpha so both dark/light photos and soft text edges form crisp dots
          const weight = Math.max(0, Math.min(1, aNorm * (0.35 + lum * 0.65) * (0.55 + d * 0.9)));
          const rx = x * cosA - y * sinA;
          const ry = x * sinA + y * cosA;
          const localX = ((rx % halftoneStep) + halftoneStep) % halftoneStep - halftoneStep / 2;
          const localY = ((ry % halftoneStep) + halftoneStep) % halftoneStep - halftoneStep / 2;
          const dist = Math.sqrt(localX * localX + localY * localY);
          const maxR = halftoneStep * 0.62;
          const dotR = Math.sqrt(weight) * maxR;
          const halftoneA = dist <= dotR ? 255 : dist <= dotR + 0.85 ? Math.round(((dotR + 0.85 - dist) / 0.85) * 255) : 0;
          finalA = Math.round(origA * (1 - t) + halftoneA * t);
        } else {
          const keepProb = aNorm <= 0.004 ? 0 : Math.min(1, Math.pow(aNorm, exponent) * gain);
          const bx = (x / cellPx) | 0;
          const rnd = hashCell(bx, by, seed);
          const dissolvedA = rnd < keepProb ? 255 : 0;
          finalA = Math.round(origA * (1 - t) + dissolvedA * t);
        }
      }

      if (finalA <= 0) {
        data[idx + 3] = 0;
        continue;
      }

      if (duotone) {
        const lum = (0.299 * rVal + 0.587 * gVal + 0.114 * bVal) / 255;
        const mix = Math.max(0, Math.min(1, lum));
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
