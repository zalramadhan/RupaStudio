import type { BaseLayer, CanvasLayer } from '../types/editor';

export interface PolarShadowOffset {
  /** Shadow cast angle in degrees [0, 360). 0 = right, 90 = down, 180 = left, 270 = up. */
  angle: number;
  /** Radial shadow offset distance in pixels (>= 0). */
  distance: number;
}

export interface NormalizedShadowConfig {
  enabled: boolean;
  color: string;
  blur: number;
  spread: number;
  offsetX: number;
  offsetY: number;
  opacity: number;
  angle: number;
  distance: number;
  forStroke: boolean;
}

export function normalizeShadowAngle(deg: number): number {
  if (!Number.isFinite(deg)) return 90;
  const mod = ((deg % 360) + 360) % 360;
  return Math.round(mod);
}

/**
 * Convert cartesian shadow offset (x, y) to polar (angle in [0, 360), distance >= 0).
 * Uses standard canvas screen coordinates: 0° = right (+x), 90° = down (+y), 180° = left (-x), 270° = up (-y).
 */
export function offsetToPolar(offsetX: number, offsetY: number): PolarShadowOffset {
  const x = Number.isFinite(offsetX) ? offsetX : 0;
  const y = Number.isFinite(offsetY) ? offsetY : 0;
  const distance = Math.round(Math.hypot(x, y));
  if (distance === 0) {
    return { angle: 90, distance: 0 };
  }
  const angle = normalizeShadowAngle((Math.atan2(y, x) * 180) / Math.PI);
  return { angle, distance };
}

/**
 * Convert polar shadow vector (angle in degrees, distance in px) to rounded cartesian offsets.
 */
export function polarToOffset(
  angleDeg: number,
  distance: number
): { shadowOffsetX: number; shadowOffsetY: number } {
  const d = Math.max(0, Number.isFinite(distance) ? distance : 0);
  const rad = (angleDeg * Math.PI) / 180;
  const x = Math.round(Math.cos(rad) * d);
  const y = Math.round(Math.sin(rad) * d);
  // Avoid -0
  return {
    shadowOffsetX: x === 0 ? 0 : x,
    shadowOffsetY: y === 0 ? 0 : y,
  };
}

/**
 * Parse a hex (#RGB or #RRGGBB) or rgb/rgba color and apply an explicit opacity multiplier [0, 1].
 */
export function shadowColorWithOpacity(color: string | undefined, opacity: number): string {
  const alpha = Math.max(0, Math.min(1, Number.isFinite(opacity) ? opacity : 1));
  const raw = (color || '#000000').trim();

  if (raw.startsWith('#')) {
    let hex = raw.slice(1);
    if (hex.length === 3) {
      hex = hex
        .split('')
        .map((c) => c + c)
        .join('');
    }
    if (hex.length === 6 || hex.length === 8) {
      const r = parseInt(hex.slice(0, 2), 16);
      const g = parseInt(hex.slice(2, 4), 16);
      const b = parseInt(hex.slice(4, 6), 16);
      const baseA = hex.length === 8 ? parseInt(hex.slice(6, 8), 16) / 255 : 1;
      if ([r, g, b].every((n) => Number.isFinite(n))) {
        return `rgba(${r}, ${g}, ${b}, ${(alpha * baseA).toFixed(3)})`;
      }
    }
  }

  const rgbaMatch = raw.match(/^rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)(?:\s*,\s*([\d.]+))?\s*\)$/i);
  if (rgbaMatch) {
    const r = Math.round(Number(rgbaMatch[1]));
    const g = Math.round(Number(rgbaMatch[2]));
    const b = Math.round(Number(rgbaMatch[3]));
    const baseA = rgbaMatch[4] !== undefined ? Number(rgbaMatch[4]) : 1;
    return `rgba(${r}, ${g}, ${b}, ${(alpha * baseA).toFixed(3)})`;
  }

  return raw;
}

export function normalizeHexColor(input: string, fallback = '#000000'): string {
  const trimmed = input.trim();
  if (/^#[0-9a-fA-F]{6}$/.test(trimmed)) return trimmed.toUpperCase();
  if (/^#[0-9a-fA-F]{3}$/.test(trimmed)) {
    const h = trimmed.slice(1);
    return `#${h[0]}${h[0]}${h[1]}${h[1]}${h[2]}${h[2]}`.toUpperCase();
  }
  return fallback;
}

export function clampShadowSpread(spread: number | undefined): number {
  if (!Number.isFinite(spread)) return 0;
  return Math.max(-20, Math.min(40, Math.round(spread as number)));
}

export function getNormalizedShadow(layer: BaseLayer): NormalizedShadowConfig {
  const enabled = Boolean(layer.shadowEnabled);
  const color =
    layer.shadowColor && layer.shadowColor.startsWith('#') ? layer.shadowColor : '#000000';
  const blur = Math.max(0, layer.shadowBlur ?? 16);
  const spread = clampShadowSpread(layer.shadowSpread);
  const offsetX = layer.shadowOffsetX ?? 0;
  const offsetY = layer.shadowOffsetY ?? 8;
  const opacity = Math.max(0, Math.min(1, layer.shadowOpacity ?? 0.55));
  const { angle, distance } = offsetToPolar(offsetX, offsetY);
  const forStroke = layer.shadowForStroke ?? true;
  return { enabled, color, blur, spread, offsetX, offsetY, opacity, angle, distance, forStroke };
}

export function formatShadowSummary(layer: BaseLayer): string {
  if (!layer.shadowEnabled) return 'Off';
  const cfg = getNormalizedShadow(layer);
  if (cfg.distance === 0) {
    return `Glow · ${Math.round(cfg.blur)}px`;
  }
  return `${cfg.angle}° · ${cfg.distance}px`;
}

/**
 * Compute updated shadow offsets for a Global Light sync:
 * keeps each layer's existing distance, blur, color, and opacity while aligning its cast angle.
 */
export function buildGlobalLightUpdates(
  layers: CanvasLayer[],
  angleDeg: number
): Array<{ id: string; patch: Partial<CanvasLayer> }> {
  const angle = normalizeShadowAngle(angleDeg);
  const updates: Array<{ id: string; patch: Partial<CanvasLayer> }> = [];
  for (const layer of layers) {
    if (!layer.shadowEnabled || layer.locked) continue;
    const { distance } = offsetToPolar(layer.shadowOffsetX ?? 0, layer.shadowOffsetY ?? 8);
    if (distance === 0) continue;
    const { shadowOffsetX, shadowOffsetY } = polarToOffset(angle, distance);
    if (shadowOffsetX === (layer.shadowOffsetX ?? 0) && shadowOffsetY === (layer.shadowOffsetY ?? 8)) {
      continue;
    }
    updates.push({
      id: layer.id,
      patch: { shadowOffsetX, shadowOffsetY },
    });
  }
  return updates;
}

export interface GlobalShadowSummary {
  angle: number;
  count: number;
  synced: boolean;
}

/** Smallest angular difference in degrees [0..180] accounting for 360° wrap-around. */
export function circularAngleDiff(a: number, b: number): number {
  const diff = Math.abs(normalizeShadowAngle(a) - normalizeShadowAngle(b)) % 360;
  return diff > 180 ? 360 - diff : diff;
}

/**
 * Inspects unlocked layers with directional drop shadows (distance > 0) and reports
 * their count, representative angle (circular mean when mixed), and whether all match within 2°.
 */
export function getGlobalShadowSummary(
  layers: CanvasLayer[],
  fallbackAngle = 90
): GlobalShadowSummary {
  const angles: number[] = [];
  for (const layer of layers) {
    if (!layer.shadowEnabled || layer.locked) continue;
    const { angle, distance } = offsetToPolar(layer.shadowOffsetX ?? 0, layer.shadowOffsetY ?? 8);
    if (distance === 0) continue;
    angles.push(angle);
  }
  if (angles.length === 0) {
    return { angle: normalizeShadowAngle(fallbackAngle), count: 0, synced: true };
  }
  if (angles.length === 1) {
    return { angle: angles[0], count: 1, synced: true };
  }
  let sumSin = 0;
  let sumCos = 0;
  for (const a of angles) {
    const rad = (a * Math.PI) / 180;
    sumSin += Math.sin(rad);
    sumCos += Math.cos(rad);
  }
  const ref = angles[0];
  const synced = angles.every((a) => circularAngleDiff(a, ref) <= 2);
  const meanAngle = synced
    ? ref
    : Math.hypot(sumCos, sumSin) < 1e-4
      ? ref
      : normalizeShadowAngle((Math.atan2(sumSin, sumCos) * 180) / Math.PI);
  return { angle: meanAngle, count: angles.length, synced };
}

/**
 * Build an SVG <filter> element matching Canvas2D/Konva shadow rendering.
 * Uses <feDropShadow> when spread is 0, and <feMorphology operator="dilate|erode"> when spread != 0.
 */
export function buildSvgDropShadowFilterDef(filterId: string, layer: BaseLayer): string {
  const cfg = getNormalizedShadow(layer);
  // Canvas2D shadowBlur is roughly 2× SVG stdDeviation
  const stdDev = Math.max(0, cfg.blur * 0.5);
  if (cfg.spread === 0) {
    return `<filter id="${filterId}" x="-60%" y="-60%" width="220%" height="220%" color-interpolation-filters="sRGB"><feDropShadow dx="${cfg.offsetX.toFixed(2)}" dy="${cfg.offsetY.toFixed(2)}" stdDeviation="${stdDev.toFixed(2)}" flood-color="${cfg.color}" flood-opacity="${cfg.opacity.toFixed(3)}" /></filter>`;
  }
  const op = cfg.spread > 0 ? 'dilate' : 'erode';
  const radius = Math.abs(cfg.spread).toFixed(2);
  return `<filter id="${filterId}" x="-80%" y="-80%" width="260%" height="260%" color-interpolation-filters="sRGB"><feMorphology in="SourceAlpha" operator="${op}" radius="${radius}" result="spreadMask" /><feGaussianBlur in="spreadMask" stdDeviation="${stdDev.toFixed(2)}" result="blurred" /><feOffset in="blurred" dx="${cfg.offsetX.toFixed(2)}" dy="${cfg.offsetY.toFixed(2)}" result="offset" /><feFlood flood-color="${cfg.color}" flood-opacity="${cfg.opacity.toFixed(3)}" result="flood" /><feComposite in="flood" in2="offset" operator="in" result="shadow" /><feMerge><feMergeNode in="shadow" /><feMergeNode in="SourceGraphic" /></feMerge></filter>`;
}

export interface SpreadShadowCanvasOptions {
  /** Logical layer width (px). */
  layerWidth: number;
  /** Logical layer height (px). */
  layerHeight: number;
  /** Logical padding around the layer already present on `srcCanvas`. */
  srcPad: number;
  /** Desired logical padding around the layer in the returned shadow canvas. */
  outPad: number;
  /** Pixel scale factor used when rasterizing `srcCanvas` and the output shadow canvas. */
  scale: number;
  /** Shadow color (hex or rgb/rgba). */
  color: string;
  /** Shadow opacity [0..1]. */
  opacity: number;
  /** Shadow blur radius (logical px). */
  blur: number;
  /** Shadow spread radius (logical px): >0 dilates silhouette, <0 contracts toward center. */
  spread: number;
  /** Offset X in the layer's LOCAL coordinate space (already counter-rotated if layer is rotated). */
  localOffsetX: number;
  /** Offset Y in the layer's LOCAL coordinate space (already counter-rotated if layer is rotated). */
  localOffsetY: number;
}

/**
 * Generates an offscreen canvas containing a crisp dilated (spread > 0) or contracted (spread < 0)
 * drop shadow from any arbitrary rendered layer alpha silhouette.
 * Uses a cross-browser off-canvas shadow caster so blur + opacity never double-darken or fail on Safari.
 */
export function buildSpreadShadowCanvas(
  srcCanvas: HTMLCanvasElement,
  opts: SpreadShadowCanvasOptions
): HTMLCanvasElement {
  const {
    layerWidth,
    layerHeight,
    srcPad,
    outPad,
    scale,
    color,
    opacity,
    blur,
    spread,
    localOffsetX,
    localOffsetY,
  } = opts;

  const outW = Math.max(1, Math.round((layerWidth + outPad * 2) * scale));
  const outH = Math.max(1, Math.round((layerHeight + outPad * 2) * scale));
  const srcW = srcCanvas.width;
  const srcH = srcCanvas.height;

  // Step 1: build solid tinted mask with spread applied
  const maskCanvas = document.createElement('canvas');
  maskCanvas.width = outW;
  maskCanvas.height = outH;
  const mctx = maskCanvas.getContext('2d');
  if (!mctx) return maskCanvas;

  const drawBaseX = (outPad - srcPad) * scale;
  const drawBaseY = (outPad - srcPad) * scale;
  const rPx = Math.abs(spread) * scale;

  if (spread > 0) {
    // Stamp concentric circular rings to create a smooth, rounded morphological dilation
    mctx.drawImage(srcCanvas, drawBaseX, drawBaseY, srcW, srcH);
    const ringStep = Math.max(1.5, Math.min(3.5, rPx / 3));
    const rings = Math.max(1, Math.ceil(rPx / ringStep));
    for (let ring = 1; ring <= rings; ring++) {
      const rr = (ring / rings) * rPx;
      const samples = Math.max(12, Math.min(32, Math.ceil((2 * Math.PI * rr) / Math.max(2, ringStep * 1.1))));
      for (let i = 0; i < samples; i++) {
        const theta = (i / samples) * Math.PI * 2;
        mctx.drawImage(
          srcCanvas,
          drawBaseX + Math.cos(theta) * rr,
          drawBaseY + Math.sin(theta) * rr,
          srcW,
          srcH
        );
      }
    }
  } else if (spread < 0) {
    // Contract silhouette evenly toward the layer's center (matches CSS/Figma negative spread)
    const cx = (outPad + layerWidth / 2) * scale;
    const cy = (outPad + layerHeight / 2) * scale;
    const scaleX = Math.max(0.05, (layerWidth - 2 * Math.abs(spread)) / Math.max(1, layerWidth));
    const scaleY = Math.max(0.05, (layerHeight - 2 * Math.abs(spread)) / Math.max(1, layerHeight));
    mctx.save();
    mctx.translate(cx, cy);
    mctx.scale(scaleX, scaleY);
    mctx.drawImage(
      srcCanvas,
      -(srcPad + layerWidth / 2) * scale,
      -(srcPad + layerHeight / 2) * scale,
      srcW,
      srcH
    );
    mctx.restore();
  } else {
    mctx.drawImage(srcCanvas, drawBaseX, drawBaseY, srcW, srcH);
  }

  // Tint entire silhouette solid black for crisp shadow casting
  mctx.globalCompositeOperation = 'source-in';
  mctx.fillStyle = '#000000';
  mctx.fillRect(0, 0, outW, outH);
  mctx.globalCompositeOperation = 'source-over';

  // Step 2: cast the tinted mask onto the output canvas with blur, color, opacity, and offset
  const outCanvas = document.createElement('canvas');
  outCanvas.width = outW;
  outCanvas.height = outH;
  const octx = outCanvas.getContext('2d');
  if (!octx) return outCanvas;

  if (blur > 0.05) {
    const farOff = Math.max(outW, outH) + 2048;
    octx.shadowColor = shadowColorWithOpacity(color, opacity);
    octx.shadowBlur = blur * scale;
    octx.shadowOffsetX = farOff + localOffsetX * scale;
    octx.shadowOffsetY = localOffsetY * scale;
    octx.drawImage(maskCanvas, -farOff, 0);
  } else {
    // Hard shadow (blur === 0): tint directly and stamp at offset
    mctx.globalCompositeOperation = 'source-in';
    mctx.fillStyle = shadowColorWithOpacity(color, opacity);
    mctx.fillRect(0, 0, outW, outH);
    mctx.globalCompositeOperation = 'source-over';
    octx.drawImage(maskCanvas, localOffsetX * scale, localOffsetY * scale);
  }

  return outCanvas;
}
