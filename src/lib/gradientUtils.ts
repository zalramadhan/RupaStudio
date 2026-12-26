import type { GradientFill, GradientStop, GradientType } from '../types/editor';

export const DEFAULT_GRADIENT_FILL: GradientFill = {
  enabled: false,
  type: 'linear',
  from: '#84CC16',
  to: '#10B981',
  angle: 135,
  stops: [
    { id: 's-0', offset: 0, color: '#84CC16', opacity: 1 },
    { id: 's-1', offset: 1, color: '#10B981', opacity: 1 },
  ],
};

let stopSeq = 1;
export function createGradientStopId(): string {
  stopSeq += 1;
  return `gs-${Date.now().toString(36)}-${stopSeq}`;
}

export function clamp01(n: number): number {
  if (!Number.isFinite(n)) return 0;
  return Math.max(0, Math.min(1, n));
}

export function getGradientType(grad?: GradientFill | null): GradientType {
  return grad?.type === 'radial' ? 'radial' : 'linear';
}

export function normalizeHex(hex: string | undefined, fallback = '#84CC16'): string {
  if (!hex || typeof hex !== 'string') return fallback;
  const trimmed = hex.trim();
  if (/^#[0-9a-fA-F]{6}$/.test(trimmed)) return trimmed.toUpperCase();
  if (/^#[0-9a-fA-F]{3}$/.test(trimmed)) {
    const [, r, g, b] = trimmed;
    return `#${r}${r}${g}${g}${b}${b}`.toUpperCase();
  }
  return fallback;
}

function hexToRgb(hex: string): [number, number, number] {
  const norm = normalizeHex(hex, '#000000');
  const r = parseInt(norm.slice(1, 3), 16);
  const g = parseInt(norm.slice(3, 5), 16);
  const b = parseInt(norm.slice(5, 7), 16);
  return [r, g, b];
}

function rgbToHex(r: number, g: number, b: number): string {
  const to = (v: number) =>
    Math.max(0, Math.min(255, Math.round(v)))
      .toString(16)
      .padStart(2, '0');
  return `#${to(r)}${to(g)}${to(b)}`.toUpperCase();
}

export function stopColorToCss(color: string, opacity = 1): string {
  const op = clamp01(opacity);
  const hex = normalizeHex(color, '#FFFFFF');
  if (op >= 0.999) return hex;
  const [r, g, b] = hexToRgb(hex);
  return `rgba(${r}, ${g}, ${b}, ${Math.round(op * 1000) / 1000})`;
}

export function getNormalizedStops(grad?: GradientFill | null): GradientStop[] {
  if (grad?.stops && grad.stops.length >= 2) {
    return grad.stops
      .map((s, idx) => ({
        id: s.id || `s-${idx}`,
        offset: clamp01(s.offset),
        color: normalizeHex(s.color, idx === 0 ? grad.from || '#84CC16' : grad.to || '#10B981'),
        opacity: s.opacity === undefined ? 1 : clamp01(s.opacity),
      }))
      .sort((a, b) => a.offset - b.offset);
  }
  const from = normalizeHex(grad?.from, '#84CC16');
  const to = normalizeHex(grad?.to, '#10B981');
  return [
    { id: 's-0', offset: 0, color: from, opacity: 1 },
    { id: 's-1', offset: 1, color: to, opacity: 1 },
  ];
}

export function cloneGradientFill(grad: GradientFill): GradientFill {
  return {
    ...grad,
    stops: grad.stops ? grad.stops.map((s) => ({ ...s })) : undefined,
  };
}

export function syncGradientWithStops(grad: GradientFill, stops: GradientStop[]): GradientFill {
  const sorted = [...stops]
    .map((s, idx) => ({
      id: s.id || `s-${idx}`,
      offset: Math.round(clamp01(s.offset) * 1000) / 1000,
      color: normalizeHex(s.color, '#84CC16'),
      opacity: s.opacity === undefined ? 1 : Math.round(clamp01(s.opacity) * 100) / 100,
    }))
    .sort((a, b) => a.offset - b.offset);

  const safeStops =
    sorted.length >= 2
      ? sorted
      : [
          sorted[0] || { id: createGradientStopId(), offset: 0, color: grad.from || '#84CC16', opacity: 1 },
          { id: createGradientStopId(), offset: 1, color: grad.to || '#10B981', opacity: 1 },
        ];

  return {
    ...grad,
    from: safeStops[0].color,
    to: safeStops[safeStops.length - 1].color,
    stops: safeStops,
  };
}

export function interpolateStopsAt(stops: GradientStop[], offset: number): {
  color: string;
  opacity: number;
} {
  const t = clamp01(offset);
  const sorted = [...stops].sort((a, b) => a.offset - b.offset);
  if (sorted.length === 0) return { color: '#84CC16', opacity: 1 };
  if (t <= sorted[0].offset) return { color: sorted[0].color, opacity: sorted[0].opacity ?? 1 };
  if (t >= sorted[sorted.length - 1].offset) {
    const last = sorted[sorted.length - 1];
    return { color: last.color, opacity: last.opacity ?? 1 };
  }

  for (let i = 0; i < sorted.length - 1; i++) {
    const a = sorted[i];
    const b = sorted[i + 1];
    if (t >= a.offset && t <= b.offset) {
      const span = b.offset - a.offset;
      const local = span > 1e-5 ? (t - a.offset) / span : 0;
      const [r1, g1, b1] = hexToRgb(a.color);
      const [r2, g2, b2] = hexToRgb(b.color);
      const op1 = a.opacity ?? 1;
      const op2 = b.opacity ?? 1;
      return {
        color: rgbToHex(r1 + (r2 - r1) * local, g1 + (g2 - g1) * local, b1 + (b2 - b1) * local),
        opacity: Math.round((op1 + (op2 - op1) * local) * 100) / 100,
      };
    }
  }

  return { color: sorted[0].color, opacity: sorted[0].opacity ?? 1 };
}

export function addGradientStop(
  grad: GradientFill,
  offset: number,
  overrideColor?: string
): { gradient: GradientFill; stopId: string } {
  const stops = getNormalizedStops(grad);
  const clamped = Math.round(clamp01(offset) * 1000) / 1000;
  const sampled = interpolateStopsAt(stops, clamped);
  const stopId = createGradientStopId();
  const nextStops: GradientStop[] = [
    ...stops,
    {
      id: stopId,
      offset: clamped,
      color: overrideColor ? normalizeHex(overrideColor, sampled.color) : sampled.color,
      opacity: sampled.opacity,
    },
  ];
  return {
    gradient: syncGradientWithStops({ ...grad, enabled: true }, nextStops),
    stopId,
  };
}

export function updateGradientStop(
  grad: GradientFill,
  stopId: string,
  patch: Partial<Omit<GradientStop, 'id'>>
): GradientFill {
  const stops = getNormalizedStops(grad);
  const nextStops = stops.map((s) =>
    s.id === stopId
      ? {
          ...s,
          ...(patch.offset !== undefined ? { offset: clamp01(patch.offset) } : {}),
          ...(patch.color !== undefined ? { color: normalizeHex(patch.color, s.color) } : {}),
          ...(patch.opacity !== undefined ? { opacity: clamp01(patch.opacity) } : {}),
        }
      : s
  );
  return syncGradientWithStops({ ...grad, enabled: true }, nextStops);
}

export function removeGradientStop(grad: GradientFill, stopId: string): GradientFill {
  const stops = getNormalizedStops(grad);
  if (stops.length <= 2) return grad;
  const nextStops = stops.filter((s) => s.id !== stopId);
  if (nextStops.length < 2) return grad;
  return syncGradientWithStops({ ...grad, enabled: true }, nextStops);
}

export function reverseGradientStops(grad: GradientFill): GradientFill {
  const stops = getNormalizedStops(grad);
  const reversed = stops.map((s) => ({
    ...s,
    offset: Math.round((1 - s.offset) * 1000) / 1000,
  }));
  return syncGradientWithStops({ ...grad, enabled: true }, reversed);
}

export function setGradientType(grad: GradientFill, nextType: GradientType): GradientFill {
  const stops = getNormalizedStops(grad);
  const base = syncGradientWithStops({ ...grad, enabled: true, type: nextType }, stops);
  if (nextType === 'radial') {
    return {
      ...base,
      centerX: grad.centerX ?? 0.5,
      centerY: grad.centerY ?? 0.5,
      radius: grad.radius ?? 0.85,
    };
  }
  return base;
}

export function resetGradientAnchors(grad: GradientFill): GradientFill {
  if (getGradientType(grad) === 'radial') {
    return {
      ...grad,
      centerX: 0.5,
      centerY: 0.5,
      radius: 0.85,
    };
  }
  const { startX: _sx, startY: _sy, endX: _ex, endY: _ey, ...rest } = grad;
  void _sx;
  void _sy;
  void _ex;
  void _ey;
  return {
    ...rest,
    angle: rest.angle ?? 135,
  };
}

export interface LinearBoxGeometry {
  type: 'linear';
  start: { x: number; y: number };
  end: { x: number; y: number };
  startNorm: { x: number; y: number };
  endNorm: { x: number; y: number };
}

export interface RadialBoxGeometry {
  type: 'radial';
  center: { x: number; y: number };
  radius: number;
  centerNorm: { x: number; y: number };
  radiusNorm: number;
  /** End handle position along the right/current axis in pixels & normalized coords */
  edge: { x: number; y: number };
}

export type GradientBoxGeometry = LinearBoxGeometry | RadialBoxGeometry;

/** Computes pixel & normalized handle geometry for linear or radial gradients. */
export function getGradientBoxGeometry(
  grad: GradientFill,
  width: number,
  height: number
): GradientBoxGeometry {
  const w = Math.max(1, width);
  const h = Math.max(1, height);

  if (getGradientType(grad) === 'radial') {
    const cxNorm = grad.centerX ?? 0.5;
    const cyNorm = grad.centerY ?? 0.5;
    const rNorm = Math.max(0.05, Math.min(2.5, grad.radius ?? 0.85));
    const maxHalf = Math.max(w, h) / 2;
    const radiusPx = Math.max(4, rNorm * maxHalf);
    const angleRad = (((grad.angle ?? 0) * Math.PI) / 180);
    return {
      type: 'radial',
      center: { x: cxNorm * w, y: cyNorm * h },
      radius: radiusPx,
      centerNorm: { x: cxNorm, y: cyNorm },
      radiusNorm: rNorm,
      edge: {
        x: cxNorm * w + Math.cos(angleRad) * radiusPx,
        y: cyNorm * h + Math.sin(angleRad) * radiusPx,
      },
    };
  }

  const hasCustomAnchors =
    grad.startX !== undefined &&
    grad.startY !== undefined &&
    grad.endX !== undefined &&
    grad.endY !== undefined;

  if (hasCustomAnchors) {
    const sx = grad.startX as number;
    const sy = grad.startY as number;
    const ex = grad.endX as number;
    const ey = grad.endY as number;
    return {
      type: 'linear',
      start: { x: sx * w, y: sy * h },
      end: { x: ex * w, y: ey * h },
      startNorm: { x: sx, y: sy },
      endNorm: { x: ex, y: ey },
    };
  }

  // Fallback to classic diagonal angle calculation so existing gradients stay pixel-identical
  const angleRad = ((grad.angle ?? 135) * Math.PI) / 180;
  const cx = w / 2;
  const cy = h / 2;
  const len = Math.sqrt(w * w + h * h) / 2;
  const start = { x: cx - Math.cos(angleRad) * len, y: cy - Math.sin(angleRad) * len };
  const end = { x: cx + Math.cos(angleRad) * len, y: cy + Math.sin(angleRad) * len };
  return {
    type: 'linear',
    start,
    end,
    startNorm: { x: start.x / w, y: start.y / h },
    endNorm: { x: end.x / w, y: end.y / h },
  };
}

/**
 * Returns Konva-compatible gradient fill props for both linear and radial multi-stop gradients.
 * Pass `originOffset` when the Konva shape is center-pivoted (e.g. Circle uses { x: r, y: r }).
 */
export function getKonvaGradientProps(
  grad: GradientFill,
  width: number,
  height: number,
  originOffset?: { x: number; y: number }
): Record<string, unknown> {
  const ox = originOffset?.x ?? 0;
  const oy = originOffset?.y ?? 0;
  const geom = getGradientBoxGeometry(grad, width, height);
  const stops = getNormalizedStops(grad);
  const flatStops: Array<number | string> = [];
  for (const s of stops) {
    flatStops.push(s.offset, stopColorToCss(s.color, s.opacity ?? 1));
  }

  if (geom.type === 'radial') {
    const cx = geom.center.x - ox;
    const cy = geom.center.y - oy;
    return {
      fillRadialGradientStartPoint: { x: cx, y: cy },
      fillRadialGradientEndPoint: { x: cx, y: cy },
      fillRadialGradientStartRadius: 0,
      fillRadialGradientEndRadius: geom.radius,
      fillRadialGradientColorStops: flatStops,
      fillLinearGradientColorStops: undefined,
      fill: undefined,
    };
  }

  return {
    fillLinearGradientStartPoint: { x: geom.start.x - ox, y: geom.start.y - oy },
    fillLinearGradientEndPoint: { x: geom.end.x - ox, y: geom.end.y - oy },
    fillLinearGradientColorStops: flatStops,
    fillRadialGradientColorStops: undefined,
    fill: undefined,
  };
}

/** Creates a Canvas2D CanvasGradient (linear or radial, multi-stop, alpha-aware). */
export function createCanvasGradient(
  ctx: CanvasRenderingContext2D,
  grad: GradientFill,
  width: number,
  height: number,
  originOffset?: { x: number; y: number }
): CanvasGradient {
  const ox = originOffset?.x ?? 0;
  const oy = originOffset?.y ?? 0;
  const geom = getGradientBoxGeometry(grad, width, height);
  const stops = getNormalizedStops(grad);

  const canvasGrad =
    geom.type === 'radial'
      ? ctx.createRadialGradient(
          geom.center.x - ox,
          geom.center.y - oy,
          0,
          geom.center.x - ox,
          geom.center.y - oy,
          geom.radius
        )
      : ctx.createLinearGradient(
          geom.start.x - ox,
          geom.start.y - oy,
          geom.end.x - ox,
          geom.end.y - oy
        );

  for (const s of stops) {
    canvasGrad.addColorStop(clamp01(s.offset), stopColorToCss(s.color, s.opacity ?? 1));
  }
  return canvasGrad;
}

/** Returns CSS gradient string matching either linear or radial multi-stop gradient. */
export function gradientToCss(grad?: GradientFill | null): string {
  if (!grad) return 'linear-gradient(135deg, #84CC16, #10B981)';
  const stops = getNormalizedStops(grad);
  const stopsCss = stops
    .map((s) => `${stopColorToCss(s.color, s.opacity ?? 1)} ${Math.round(s.offset * 1000) / 10}%`)
    .join(', ');

  if (getGradientType(grad) === 'radial') {
    const cx = Math.round((grad.centerX ?? 0.5) * 1000) / 10;
    const cy = Math.round((grad.centerY ?? 0.5) * 1000) / 10;
    return `radial-gradient(circle at ${cx}% ${cy}%, ${stopsCss})`;
  }

  let deg = grad.angle ?? 135;
  if (
    grad.startX !== undefined &&
    grad.startY !== undefined &&
    grad.endX !== undefined &&
    grad.endY !== undefined
  ) {
    // Convert Canvas vector angle (0=right, 90=down) to CSS gradient angle (0=up, 90=right)
    deg = Math.round(((Math.atan2(grad.endY - grad.startY, grad.endX - grad.startX) * 180) / Math.PI + 450) % 360);
  } else {
    deg = Math.round((deg + 90) % 360);
  }
  return `linear-gradient(${deg}deg, ${stopsCss})`;
}

/** Horizontal CSS gradient strictly for the interactive stop-bar track preview. */
export function gradientToRampCss(grad?: GradientFill | null): string {
  const stops = getNormalizedStops(grad);
  const stopsCss = stops
    .map((s) => `${stopColorToCss(s.color, s.opacity ?? 1)} ${Math.round(s.offset * 1000) / 10}%`)
    .join(', ');
  return `linear-gradient(90deg, ${stopsCss})`;
}

/** Helper to construct a full GradientFill from a gradient preset. */
export function presetToGradientFill(preset: {
  name: string;
  from: string;
  to: string;
  angle: number;
  type?: GradientType;
  stops?: Array<{ offset: number; color: string; opacity?: number }>;
  centerX?: number;
  centerY?: number;
  radius?: number;
}): GradientFill {
  const stops: GradientStop[] = preset.stops
    ? preset.stops.map((s, idx) => ({
        id: `p-${idx}`,
        offset: clamp01(s.offset),
        color: normalizeHex(s.color, preset.from),
        opacity: s.opacity === undefined ? 1 : clamp01(s.opacity),
      }))
    : [
        { id: 'p-0', offset: 0, color: normalizeHex(preset.from), opacity: 1 },
        { id: 'p-1', offset: 1, color: normalizeHex(preset.to), opacity: 1 },
      ];

  const base: GradientFill = {
    enabled: true,
    type: preset.type ?? 'linear',
    from: stops[0].color,
    to: stops[stops.length - 1].color,
    angle: preset.angle,
    stops,
  };

  if (base.type === 'radial') {
    base.centerX = preset.centerX ?? 0.5;
    base.centerY = preset.centerY ?? 0.5;
    base.radius = preset.radius ?? 0.85;
  }

  return base;
}
