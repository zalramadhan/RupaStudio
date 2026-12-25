import type { TextLayer } from '../types/editor';
import { buildFontCss, getTransformedText, measureLineGlyphs, parseKerningPairs } from './textMetrics';

export interface CurvedTextArcGeometry {
  chars: string[];
  glyphWidths: number[];
  advances: number[];
  fontStr: string;
  totalLen: number;
  radius: number;
  autoRadius: number;
  hasManualRadius: boolean;
  effectiveArcRad: number;
  positive: boolean;
  flipped: boolean;
  clockwise: boolean;
  centerTheta: number;
  offsetRad: number;
  cx: number;
  cy: number;
  hitWidth: number;
  hitHeight: number;
  guideStartTheta: number;
  guideEndTheta: number;
}

export function computeCurvedTextGeometry(
  layer: TextLayer,
  textH: number
): CurvedTextArcGeometry | null {
  const curveAngle = layer.curveAngle ?? 0;
  if (Math.abs(curveAngle) < 2) return null;

  const displayedText = getTransformedText(layer);
  const raw = displayedText.replace(/\r?\n/g, ' ').trim() || ' ';
  const fontStr = buildFontCss(layer);
  const ctx =
    typeof document !== 'undefined' ? document.createElement('canvas').getContext('2d') : null;
  if (ctx) ctx.font = fontStr;
  const manualPairs = parseKerningPairs(layer.kerningPairs);
  const line = measureLineGlyphs(ctx, raw, layer, manualPairs);

  const clampedDeg = Math.max(-360, Math.min(360, curveAngle));
  const arcRad = (Math.abs(clampedDeg) * Math.PI) / 180;
  const minFullCircleR =
    (line.width + (layer.letterSpacing || 0) + layer.fontSize * 0.45) / (Math.PI * 2);
  const rawR = line.width / Math.max(0.05, arcRad);
  const autoRadius =
    Math.abs(clampedDeg) >= 340
      ? Math.max(layer.fontSize * 1.1, minFullCircleR)
      : Math.max(layer.fontSize * 0.9, rawR);

  const hasManualRadius = Boolean(layer.curveRadius && layer.curveRadius > 10);
  const radius = hasManualRadius
    ? Math.max(layer.fontSize * 0.9, Math.min(2000, layer.curveRadius!))
    : autoRadius;

  const effectiveArcRad = hasManualRadius
    ? Math.min(Math.PI * 2, line.width / Math.max(1, radius))
    : Math.abs(clampedDeg) >= 340
      ? (line.width / Math.max(1, radius)) * (Math.abs(clampedDeg) / 360)
      : arcRad;

  const positive = clampedDeg > 0;
  const flipped = Boolean(layer.curveFlip);
  const clockwise = (positive && !flipped) || (!positive && flipped);
  const offsetRad = (Math.max(-100, Math.min(100, layer.curveOffset ?? 0)) / 100) * Math.PI;
  const centerTheta = (positive ? -Math.PI / 2 : Math.PI / 2) + offsetRad;

  const cx = layer.width / 2;
  const cy = positive
    ? radius + layer.fontSize * 0.65
    : Math.max(layer.fontSize * 0.75, textH / 2) - radius + layer.fontSize * 0.45;

  const boxSize = Math.ceil((radius + layer.fontSize * 0.9) * 2);
  const guideHalf = Math.max(Math.min(Math.PI, Math.max(arcRad, effectiveArcRad) / 2), 0.35);

  return {
    chars: line.chars,
    glyphWidths: line.glyphWidths,
    advances: line.advances,
    fontStr,
    totalLen: line.width,
    radius,
    autoRadius,
    hasManualRadius,
    effectiveArcRad,
    positive,
    flipped,
    clockwise,
    centerTheta,
    offsetRad,
    cx,
    cy,
    hitWidth: Math.max(layer.width, Math.abs(clampedDeg) >= 180 || hasManualRadius ? boxSize : layer.width),
    hitHeight: Math.max(textH, Math.abs(clampedDeg) >= 200 || hasManualRadius ? boxSize : textH),
    guideStartTheta: centerTheta - guideHalf,
    guideEndTheta: centerTheta + guideHalf,
  };
}

/**
 * Returns the exact position and rotation angle (radians) for a glyph ratio (0..1) along the arc.
 */
export function sampleCurvedTextPoint(
  geom: CurvedTextArcGeometry,
  ratio: number
): { x: number; y: number; theta: number; rot: number } {
  const theta = geom.clockwise
    ? geom.centerTheta - geom.effectiveArcRad / 2 + ratio * geom.effectiveArcRad
    : geom.centerTheta + geom.effectiveArcRad / 2 - ratio * geom.effectiveArcRad;
  return {
    x: geom.cx + Math.cos(theta) * geom.radius,
    y: geom.cy + Math.sin(theta) * geom.radius,
    theta,
    rot: geom.clockwise ? theta + Math.PI / 2 : theta - Math.PI / 2,
  };
}
