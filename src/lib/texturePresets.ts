import type { BlendMode, CanvasLayer } from '../types/editor';

export type TexturePresetId =
  | 'paper'
  | 'noise'
  | 'dust'
  | 'halftone'
  | 'grid'
  | 'fiber'
  | 'scanlines'
  | 'vignette';

export interface TexturePreset {
  id: TexturePresetId;
  name: string;
  description: string;
  blendMode: BlendMode;
  opacity: number;
  previewBg: string;
}

export const TEXTURE_PRESETS: TexturePreset[] = [
  {
    id: 'paper',
    name: 'Paper Grain',
    description: 'Warm tactile matte paper grain',
    blendMode: 'overlay',
    opacity: 0.32,
    previewBg: 'radial-gradient(circle at 30% 30%, #e5e0d5, #a39a8b)',
  },
  {
    id: 'noise',
    name: 'Fine Noise',
    description: 'Crisp analog film monochrome grain',
    blendMode: 'overlay',
    opacity: 0.24,
    previewBg: 'repeating-radial-gradient(circle at 40% 40%, #94a3b8 0 1px, #1e293b 1px 3px)',
  },
  {
    id: 'dust',
    name: 'Film Dust',
    description: 'Subtle vintage dust specks and scratches',
    blendMode: 'screen',
    opacity: 0.42,
    previewBg: 'radial-gradient(circle at 25% 30%, rgba(255,255,255,0.6) 0 1px, transparent 2px), radial-gradient(circle at 72% 64%, rgba(255,255,255,0.5) 0 1px, transparent 2px), #111611',
  },
  {
    id: 'halftone',
    name: 'Halftone Dots',
    description: 'Classic print screen dot matrix overlay',
    blendMode: 'multiply',
    opacity: 0.28,
    previewBg: 'radial-gradient(#090b09 1.6px, transparent 1.6px) 0 0 / 7px 7px, #d1d5db',
  },
  {
    id: 'grid',
    name: 'Grid Paper',
    description: 'Subtle drafting graph paper overlay',
    blendMode: 'overlay',
    opacity: 0.26,
    previewBg: 'linear-gradient(to right, rgba(255,255,255,0.22) 1px, transparent 1px) 0 0 / 10px 10px, linear-gradient(to bottom, rgba(255,255,255,0.22) 1px, transparent 1px) 0 0 / 10px 10px, #1a211a',
  },
  {
    id: 'fiber',
    name: 'Brushed Fiber',
    description: 'Directional cotton & linen fiber texture',
    blendMode: 'soft-light',
    opacity: 0.36,
    previewBg: 'repeating-linear-gradient(12deg, rgba(255,255,255,0.18) 0 1px, transparent 1px 4px), #374151',
  },
  {
    id: 'scanlines',
    name: 'Scanlines',
    description: 'Retro CRT horizontal line texture',
    blendMode: 'multiply',
    opacity: 0.3,
    previewBg: 'repeating-linear-gradient(0deg, #000000 0 1px, rgba(255,255,255,0.65) 1px 3px)',
  },
  {
    id: 'vignette',
    name: 'Soft Vignette',
    description: 'Smooth dark corner frame for focus',
    blendMode: 'multiply',
    opacity: 0.55,
    previewBg: 'radial-gradient(circle, #e2e8f0 32%, #090b09 100%)',
  },
];

function createSeededRng(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/**
 * Generates a crisp, CORS-free procedural texture data URL matched to the target canvas aspect.
 */
export function generateTextureDataUrl(
  presetId: TexturePresetId,
  canvasWidth: number,
  canvasHeight: number
): { src: string; width: number; height: number } {
  const maxDim = 960;
  const scale = Math.min(1, maxDim / Math.max(canvasWidth, canvasHeight, 1));
  const w = Math.max(240, Math.round(canvasWidth * scale));
  const h = Math.max(240, Math.round(canvasHeight * scale));

  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');
  if (!ctx) return { src: '', width: w, height: h };

  const rng = createSeededRng(
    presetId.split('').reduce((acc, ch) => acc * 31 + ch.charCodeAt(0), 1337)
  );

  if (presetId === 'paper') {
    const img = ctx.createImageData(w, h);
    const d = img.data;
    for (let i = 0; i < d.length; i += 4) {
      const n = 128 + (rng() - 0.5) * 95 + (rng() - 0.5) * 50;
      const clamped = Math.max(0, Math.min(255, Math.round(n)));
      d[i] = Math.min(255, clamped + 6);
      d[i + 1] = clamped;
      d[i + 2] = Math.max(0, clamped - 8);
      d[i + 3] = 255;
    }
    ctx.putImageData(img, 0, 0);
    // Add subtle warm organic blotches
    ctx.globalAlpha = 0.08;
    for (let k = 0; k < 18; k++) {
      const rx = rng() * w;
      const ry = rng() * h;
      const rr = (0.08 + rng() * 0.22) * Math.min(w, h);
      const grad = ctx.createRadialGradient(rx, ry, 0, rx, ry, rr);
      grad.addColorStop(0, k % 2 === 0 ? '#ffffff' : '#000000');
      grad.addColorStop(1, 'rgba(128,128,128,0)');
      ctx.fillStyle = grad;
      ctx.fillRect(rx - rr, ry - rr, rr * 2, rr * 2);
    }
  } else if (presetId === 'noise') {
    const img = ctx.createImageData(w, h);
    const d = img.data;
    for (let i = 0; i < d.length; i += 4) {
      const v = rng() > 0.5 ? 200 + rng() * 55 : rng() * 75;
      const clamped = Math.round(v);
      d[i] = clamped;
      d[i + 1] = clamped;
      d[i + 2] = clamped;
      d[i + 3] = 255;
    }
    ctx.putImageData(img, 0, 0);
  } else if (presetId === 'dust') {
    ctx.fillStyle = '#000000';
    ctx.fillRect(0, 0, w, h);
    // Fine white dust specks
    for (let i = 0; i < 420; i++) {
      const x = rng() * w;
      const y = rng() * h;
      const r = 0.5 + Math.pow(rng(), 3) * 2.2;
      ctx.fillStyle = `rgba(255,255,255,${(0.25 + rng() * 0.7).toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
    // Delicate vintage vertical hairlines
    for (let s = 0; s < 14; s++) {
      ctx.strokeStyle = `rgba(255,255,255,${(0.14 + rng() * 0.28).toFixed(2)})`;
      ctx.lineWidth = 0.7 + rng() * 0.9;
      ctx.beginPath();
      const x0 = rng() * w;
      const y0 = rng() * h;
      const len = 30 + rng() * 140;
      ctx.moveTo(x0, y0);
      ctx.quadraticCurveTo(x0 + (rng() - 0.5) * 14, y0 + len * 0.5, x0 + (rng() - 0.5) * 8, y0 + len);
      ctx.stroke();
    }
  } else if (presetId === 'halftone') {
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, w, h);
    const step = Math.max(8, Math.round(Math.min(w, h) / 68));
    ctx.fillStyle = '#111111';
    for (let y = 0; y < h + step; y += step) {
      const rowOffset = (Math.floor(y / step) % 2) * (step / 2);
      for (let x = -step; x < w + step; x += step) {
        const radius = step * (0.18 + rng() * 0.08);
        ctx.beginPath();
        ctx.arc(x + rowOffset, y, radius, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  } else if (presetId === 'grid') {
    ctx.fillStyle = '#808080';
    ctx.fillRect(0, 0, w, h);
    const step = Math.max(24, Math.round(Math.min(w, h) / 20));
    ctx.strokeStyle = 'rgba(255,255,255,0.42)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let x = 0; x <= w; x += step) {
      ctx.moveTo(x + 0.5, 0);
      ctx.lineTo(x + 0.5, h);
    }
    for (let y = 0; y <= h; y += step) {
      ctx.moveTo(0, y + 0.5);
      ctx.lineTo(w, y + 0.5);
    }
    ctx.stroke();
    // Minor crosshairs
    ctx.strokeStyle = 'rgba(0,0,0,0.22)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let x = step / 2; x <= w; x += step) {
      ctx.moveTo(x + 0.5, 0);
      ctx.lineTo(x + 0.5, h);
    }
    for (let y = step / 2; y <= h; y += step) {
      ctx.moveTo(0, y + 0.5);
      ctx.lineTo(w, y + 0.5);
    }
    ctx.stroke();
  } else if (presetId === 'fiber') {
    ctx.fillStyle = '#808080';
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 900; i++) {
      const y = rng() * h;
      const x = rng() * w;
      const len = 24 + rng() * 110;
      const bright = rng() > 0.5;
      ctx.strokeStyle = bright
        ? `rgba(255,255,255,${(0.08 + rng() * 0.16).toFixed(2)})`
        : `rgba(0,0,0,${(0.08 + rng() * 0.16).toFixed(2)})`;
      ctx.lineWidth = 0.6 + rng() * 1.1;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + len, y + (rng() - 0.5) * 8);
      ctx.stroke();
    }
  } else if (presetId === 'scanlines') {
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#111111';
    for (let y = 0; y < h; y += 4) {
      ctx.fillRect(0, y, w, 1.5);
    }
  } else if (presetId === 'vignette') {
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, w, h);
    const cx = w / 2;
    const cy = h / 2;
    const r = Math.hypot(cx, cy);
    const grad = ctx.createRadialGradient(cx, cy, r * 0.34, cx, cy, r);
    grad.addColorStop(0, 'rgba(255,255,255,0)');
    grad.addColorStop(0.68, 'rgba(0,0,0,0.28)');
    grad.addColorStop(1, 'rgba(0,0,0,0.92)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);
  }

  return { src: c.toDataURL('image/png'), width: w, height: h };
}

/**
 * Identifies texture preset overlay layers so canvas clicks pass through them automatically.
 * Includes legacy saved texture layers ending in " Texture".
 */
export function isTextureLayer(layer: CanvasLayer): boolean {
  return (
    layer.type === 'image' &&
    (Boolean(layer.isTexture) || /\sTexture$/i.test(layer.name || ''))
  );
}

