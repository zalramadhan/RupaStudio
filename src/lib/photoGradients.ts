import type {
  BlendMode,
  PhotoGradientFilterConfig,
  PhotoOpacityFadeConfig,
} from '../types/editor';

export const DEFAULT_OPACITY_FADE: PhotoOpacityFadeConfig = {
  enabled: false,
  mode: 'linear',
  startX: 0.5,
  startY: 0.35,
  endX: 0.5,
  endY: 1,
  softness: 0.65,
  invert: false,
};

export const DEFAULT_GRADIENT_FILTER: PhotoGradientFilterConfig = {
  enabled: false,
  presetId: 'sunset',
  mode: 'linear',
  from: '#F97316',
  to: '#EC4899',
  angle: 135,
  opacity: 0.45,
  blendMode: 'overlay',
};

export interface OpacityFadePreset {
  id: string;
  label: string;
  patch: Partial<PhotoOpacityFadeConfig>;
}

export const OPACITY_FADE_PRESETS: OpacityFadePreset[] = [
  {
    id: 'bottom',
    label: 'Bottom',
    patch: { mode: 'linear', startX: 0.5, startY: 0.3, endX: 0.5, endY: 1, invert: false },
  },
  {
    id: 'top',
    label: 'Top',
    patch: { mode: 'linear', startX: 0.5, startY: 0.7, endX: 0.5, endY: 0, invert: false },
  },
  {
    id: 'left',
    label: 'Left',
    patch: { mode: 'linear', startX: 0.7, startY: 0.5, endX: 0, endY: 0.5, invert: false },
  },
  {
    id: 'right',
    label: 'Right',
    patch: { mode: 'linear', startX: 0.3, startY: 0.5, endX: 1, endY: 0.5, invert: false },
  },
  {
    id: 'radial',
    label: 'Radial',
    patch: { mode: 'radial', startX: 0.5, startY: 0.5, endX: 0.5, endY: 0.04, invert: false },
  },
];

export interface GradientFilterPreset {
  id: string;
  label: string;
  from: string;
  to: string;
  mode: 'linear' | 'radial';
  angle: number;
  opacity: number;
  blendMode: BlendMode;
}

export const GRADIENT_FILTER_PRESETS: GradientFilterPreset[] = [
  {
    id: 'sunset',
    label: 'Sunset',
    from: '#F97316',
    to: '#EC4899',
    mode: 'linear',
    angle: 135,
    opacity: 0.45,
    blendMode: 'overlay',
  },
  {
    id: 'lime',
    label: 'Cyber Lime',
    from: '#84CC16',
    to: '#06B6D4',
    mode: 'linear',
    angle: 120,
    opacity: 0.42,
    blendMode: 'soft-light',
  },
  {
    id: 'ocean',
    label: 'Cool Blue',
    from: '#0EA5E9',
    to: '#312E81',
    mode: 'linear',
    angle: 180,
    opacity: 0.48,
    blendMode: 'multiply',
  },
  {
    id: 'vintage',
    label: 'Warm Film',
    from: '#F59E0B',
    to: '#78350F',
    mode: 'radial',
    angle: 135,
    opacity: 0.4,
    blendMode: 'soft-light',
  },
  {
    id: 'noir',
    label: 'Dark Scrim',
    from: '#00000000',
    to: '#090B09',
    mode: 'linear',
    angle: 180,
    opacity: 0.72,
    blendMode: 'source-over',
  },
  {
    id: 'berry',
    label: 'Berry Glow',
    from: '#A855F7',
    to: '#F43F5E',
    mode: 'linear',
    angle: 45,
    opacity: 0.44,
    blendMode: 'screen',
  },
];

export function normalizeOpacityFade(cfg?: PhotoOpacityFadeConfig | null): PhotoOpacityFadeConfig {
  if (!cfg) return { ...DEFAULT_OPACITY_FADE };
  return {
    enabled: Boolean(cfg.enabled),
    mode: cfg.mode === 'radial' ? 'radial' : 'linear',
    startX: clamp01(cfg.startX, DEFAULT_OPACITY_FADE.startX),
    startY: clamp01(cfg.startY, DEFAULT_OPACITY_FADE.startY),
    endX: clamp01(cfg.endX, DEFAULT_OPACITY_FADE.endX),
    endY: clamp01(cfg.endY, DEFAULT_OPACITY_FADE.endY),
    softness: clamp01(cfg.softness, DEFAULT_OPACITY_FADE.softness),
    invert: Boolean(cfg.invert),
  };
}

export function normalizeGradientFilter(
  cfg?: PhotoGradientFilterConfig | null
): PhotoGradientFilterConfig {
  if (!cfg) return { ...DEFAULT_GRADIENT_FILTER };
  return {
    enabled: Boolean(cfg.enabled),
    presetId: cfg.presetId,
    mode: cfg.mode === 'radial' ? 'radial' : 'linear',
    from: cfg.from || DEFAULT_GRADIENT_FILTER.from,
    to: cfg.to || DEFAULT_GRADIENT_FILTER.to,
    angle: Number.isFinite(cfg.angle) ? cfg.angle : DEFAULT_GRADIENT_FILTER.angle,
    opacity: clamp01(cfg.opacity, DEFAULT_GRADIENT_FILTER.opacity),
    blendMode: cfg.blendMode || DEFAULT_GRADIENT_FILTER.blendMode,
  };
}

export function isOpacityFadeActive(cfg?: PhotoOpacityFadeConfig | null): boolean {
  return Boolean(cfg && cfg.enabled);
}

export function isGradientFilterActive(cfg?: PhotoGradientFilterConfig | null): boolean {
  return Boolean(cfg && cfg.enabled && (cfg.opacity ?? 0) > 0.005);
}

function clamp01(val: number | undefined, fallback: number): number {
  if (typeof val !== 'number' || !Number.isFinite(val)) return fallback;
  return Math.max(0, Math.min(1, val));
}

function buildBoxLinearGradientCoords(w: number, h: number, angleDeg: number) {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  const cx = w / 2;
  const cy = h / 2;
  const halfLen = (Math.abs(Math.cos(rad)) * w + Math.abs(Math.sin(rad)) * h) / 2;
  return {
    x1: cx - Math.cos(rad) * halfLen,
    y1: cy - Math.sin(rad) * halfLen,
    x2: cx + Math.cos(rad) * halfLen,
    y2: cy + Math.sin(rad) * halfLen,
  };
}

/**
 * Applies a non-destructive color gradient overlay filter directly onto a canvas
 * using the chosen blend mode and opacity (supports both Linear and Radial).
 */
export function applyGradientFilterToCanvas(
  source: HTMLCanvasElement,
  cfg: PhotoGradientFilterConfig
): HTMLCanvasElement {
  if (!cfg.enabled || cfg.opacity <= 0.005) return source;
  const w = source.width;
  const h = source.height;
  const out = document.createElement('canvas');
  out.width = w;
  out.height = h;
  const ctx = out.getContext('2d');
  if (!ctx) return source;

  ctx.drawImage(source, 0, 0);

  // Build gradient on an isolated pass clipped to source alpha so transparent cutouts stay clean
  const overlay = document.createElement('canvas');
  overlay.width = w;
  overlay.height = h;
  const oCtx = overlay.getContext('2d');
  if (!oCtx) return out;

  let grad: CanvasGradient;
  if (cfg.mode === 'radial') {
    const r = Math.hypot(w, h) * 0.55;
    grad = oCtx.createRadialGradient(w / 2, h / 2, r * 0.06, w / 2, h / 2, r);
  } else {
    const { x1, y1, x2, y2 } = buildBoxLinearGradientCoords(w, h, cfg.angle);
    grad = oCtx.createLinearGradient(x1, y1, x2, y2);
  }
  grad.addColorStop(0, cfg.from);
  grad.addColorStop(1, cfg.to);
  oCtx.fillStyle = grad;
  oCtx.fillRect(0, 0, w, h);

  // Restrict color overlay to non-transparent pixels of source (respects Remove BG cutouts!)
  oCtx.globalCompositeOperation = 'destination-in';
  oCtx.drawImage(source, 0, 0);

  ctx.save();
  ctx.globalAlpha = Math.max(0, Math.min(1, cfg.opacity));
  ctx.globalCompositeOperation = cfg.blendMode || 'source-over';
  ctx.drawImage(overlay, 0, 0);
  ctx.restore();
  return out;
}

/**
 * Paints a smooth photographic multi-stop Linear or Radial alpha fade mask
 * onto a Canvas2D context using `destination-in` compositing.
 * The gradient anchors map to [0..boxW, 0..boxH], while `fillRect` covers
 * the padded bounds [padX, padY, fillW, fillH] so shadows/strokes fade cleanly.
 */
export function drawOpacityFadeMaskOnCtx(
  ctx: CanvasRenderingContext2D,
  cfg: PhotoOpacityFadeConfig,
  boxW: number,
  boxH: number,
  fillRect?: { x: number; y: number; w: number; h: number }
): void {
  if (!cfg.enabled) return;
  const w = Math.max(1, boxW);
  const h = Math.max(1, boxH);
  const sx = cfg.startX * w;
  const sy = cfg.startY * h;
  const ex = cfg.endX * w;
  const ey = cfg.endY * h;

  const alphaStart = cfg.invert ? 0 : 1;
  const alphaEnd = cfg.invert ? 1 : 0;
  // Softness controls where the transition begins (0 = crisp mid split, 1 = full smooth feather)
  const soft = Math.max(0.02, Math.min(1, cfg.softness));
  const holdStop = Math.max(0, Math.min(0.92, (1 - soft) * 0.48));
  const endStop = Math.min(1, Math.max(holdStop + 0.04, 1 - (1 - soft) * 0.48));

  let maskGrad: CanvasGradient;
  if (cfg.mode === 'radial') {
    const r = Math.max(4, Math.hypot(ex - sx, ey - sy));
    maskGrad = ctx.createRadialGradient(sx, sy, 0, sx, sy, r);
  } else {
    const dist = Math.hypot(ex - sx, ey - sy);
    if (dist < 1) {
      maskGrad = ctx.createLinearGradient(0, 0, 0, h);
    } else {
      maskGrad = ctx.createLinearGradient(sx, sy, ex, ey);
    }
  }

  // Smooth multi-stop ease so fade transitions feel photographic and silky (no harsh linear banding)
  const aMid = (alphaStart + alphaEnd) * 0.5;
  maskGrad.addColorStop(0, `rgba(255,255,255,${alphaStart})`);
  if (holdStop > 0.01) {
    maskGrad.addColorStop(holdStop, `rgba(255,255,255,${alphaStart})`);
  }
  const midStop = (holdStop + endStop) * 0.5;
  maskGrad.addColorStop(midStop, `rgba(255,255,255,${aMid.toFixed(3)})`);
  if (endStop < 0.99) {
    maskGrad.addColorStop(endStop, `rgba(255,255,255,${alphaEnd})`);
  }
  maskGrad.addColorStop(1, `rgba(255,255,255,${alphaEnd})`);

  const rx = fillRect?.x ?? 0;
  const ry = fillRect?.y ?? 0;
  const rw = fillRect?.w ?? w;
  const rh = fillRect?.h ?? h;

  ctx.save();
  ctx.globalCompositeOperation = 'destination-in';
  ctx.fillStyle = maskGrad;
  ctx.fillRect(rx, ry, rw, rh);
  ctx.restore();
}

/**
 * Applies a non-destructive Photoshop-style Linear or Radial Opacity Fade mask
 * onto a canvas using smooth `destination-in` alpha compositing.
 */
export function applyOpacityFadeToCanvas(
  source: HTMLCanvasElement,
  cfg: PhotoOpacityFadeConfig
): HTMLCanvasElement {
  if (!cfg.enabled) return source;
  const w = source.width;
  const h = source.height;
  const out = document.createElement('canvas');
  out.width = w;
  out.height = h;
  const ctx = out.getContext('2d');
  if (!ctx) return source;

  ctx.drawImage(source, 0, 0);
  drawOpacityFadeMaskOnCtx(ctx, cfg, w, h);
  return out;
}
