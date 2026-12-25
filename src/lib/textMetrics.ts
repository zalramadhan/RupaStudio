import type { TextLayer } from '../types/editor';

export function buildFontCss(layer: Pick<TextLayer, 'fontStyle' | 'fontWeight' | 'fontSize' | 'fontFamily'>): string {
  return `${layer.fontStyle === 'italic' ? 'italic ' : ''}${layer.fontWeight} ${layer.fontSize}px "${layer.fontFamily}", sans-serif`;
}

export function getTransformedText(layer: Pick<TextLayer, 'text' | 'textTransform'>, override?: string): string {
  const raw = override !== undefined ? override : layer.text;
  if (layer.textTransform === 'uppercase') return raw.toUpperCase();
  if (layer.textTransform === 'lowercase') return raw.toLowerCase();
  return raw;
}

/**
 * Parse manual kerning pair overrides such as "AV:-8, To:-4, WA:6"
 */
export function parseKerningPairs(raw?: string): Map<string, number> {
  const map = new Map<string, number>();
  if (!raw || !raw.trim()) return map;
  const entries = raw.split(/[,;\n]+/);
  for (const entry of entries) {
    const idx = entry.indexOf(':');
    if (idx === -1) continue;
    const pair = entry.slice(0, idx).trim();
    const val = parseFloat(entry.slice(idx + 1).trim());
    if (pair.length >= 2 && Number.isFinite(val)) {
      map.set(pair.slice(0, 2), Math.max(-80, Math.min(80, val)));
    }
  }
  return map;
}

// Lightweight optical kerning table for common Latin capitals/pairs (scaled by fontSize / 100)
const OPTICAL_PAIR_RATIOS: Record<string, number> = {
  AV: -6.5,
  VA: -6.5,
  AW: -5,
  WA: -5,
  AT: -5.5,
  TA: -5.5,
  LT: -5,
  LV: -5,
  LW: -4,
  LY: -5,
  To: -5,
  Tr: -3.5,
  Te: -4,
  Tu: -3,
  Ta: -4,
  To_: -4,
  Yo: -5,
  Ya: -4.5,
  Ye: -4.5,
  Wo: -4,
  Wa: -3.5,
  We: -3.5,
  FA: -5,
  PA: -4,
  KO: -2.5,
  AC: -2,
  AG: -2,
  AO: -2,
};

export function getPairKernPx(
  prevChar: string,
  nextChar: string,
  fontSize: number,
  kerningMode: TextLayer['kerning'],
  manualPairs: Map<string, number>
): number {
  const pair = prevChar + nextChar;
  const manual = manualPairs.get(pair);
  if (manual !== undefined) {
    return manual * (fontSize / 100);
  }
  if (kerningMode === 'optical') {
    const opt = OPTICAL_PAIR_RATIOS[pair];
    if (opt !== undefined) return opt * (fontSize / 100);
  }
  return 0;
}

export function hasAdvancedTextStyling(layer: TextLayer): boolean {
  const wordSpacing = layer.wordSpacing ?? 0;
  const scaleX = layer.textScaleX ?? 1;
  const scaleY = layer.textScaleY ?? 1;
  const baselineShift = layer.baselineShift ?? 0;
  const decoration = layer.textDecoration ?? 'none';
  const hasPairs = Boolean(layer.kerningPairs && layer.kerningPairs.trim().length > 0);
  const optical = layer.kerning === 'optical';
  return (
    Math.abs(wordSpacing) > 0.01 ||
    Math.abs(scaleX - 1) > 0.005 ||
    Math.abs(scaleY - 1) > 0.005 ||
    Math.abs(baselineShift) > 0.01 ||
    decoration !== 'none' ||
    hasPairs ||
    optical ||
    Boolean(
      layer.effect3d?.enabled &&
        ((layer.effect3d.depth ?? 0) > 0 ||
          (layer.effect3d.outerStrokeWidth ?? 0) > 0 ||
          layer.effect3d.hollow ||
          layer.effect3d.neonEnabled)
    )
  );
}

let cachedMeasureCanvas: HTMLCanvasElement | null = null;
function getMeasureCtx(): CanvasRenderingContext2D | null {
  if (typeof document === 'undefined') return null;
  if (!cachedMeasureCanvas) {
    cachedMeasureCanvas = document.createElement('canvas');
  }
  return cachedMeasureCanvas.getContext('2d');
}

export interface MeasuredLine {
  text: string;
  chars: string[];
  advances: number[]; // step from char i to char i+1 (includes letter/word/kern spacing)
  glyphWidths: number[];
  width: number; // unscaled line width
}

export interface MeasuredTextLayout {
  lines: MeasuredLine[];
  lineHeightPx: number;
  width: number; // scaled width (textScaleX applied)
  height: number; // scaled height (textScaleY applied)
}

export function measureLineGlyphs(
  ctx: CanvasRenderingContext2D | null,
  lineText: string,
  layer: TextLayer,
  manualPairs: Map<string, number>
): MeasuredLine {
  const chars = Array.from(lineText);
  const letterSpacing = layer.letterSpacing || 0;
  const wordSpacing = layer.wordSpacing || 0;
  const glyphWidths: number[] = [];
  const advances: number[] = [];

  let total = 0;
  for (let i = 0; i < chars.length; i++) {
    const ch = chars[i];
    const w = ctx ? ctx.measureText(ch).width : layer.fontSize * (ch === ' ' ? 0.3 : 0.56);
    glyphWidths.push(w);
    let adv = w;
    if (i < chars.length - 1) {
      adv += letterSpacing;
      if (ch === ' ') adv += wordSpacing;
      adv += getPairKernPx(ch, chars[i + 1], layer.fontSize, layer.kerning, manualPairs);
    }
    advances.push(adv);
    total += adv;
  }

  return {
    text: lineText,
    chars,
    advances,
    glyphWidths,
    width: Math.max(0, total),
  };
}

/**
 * Measures styled text with optional word-wrap constraint.
 */
export function measureStyledText(
  layer: TextLayer,
  options?: { overrideText?: string; maxWrapWidth?: number }
): MeasuredTextLayout {
  const ctx = getMeasureCtx();
  const fontCss = buildFontCss(layer);
  if (ctx) {
    ctx.font = fontCss;
    if ('fontKerning' in ctx) {
      (ctx as CanvasRenderingContext2D & { fontKerning: string }).fontKerning =
        layer.kerning === 'none' ? 'none' : 'normal';
    }
  }

  const manualPairs = parseKerningPairs(layer.kerningPairs);
  const rawText = getTransformedText(layer, options?.overrideText);
  const paragraphs = rawText.split(/\r?\n/);
  const scaleX = Math.max(0.5, Math.min(2, layer.textScaleX ?? 1));
  const scaleY = Math.max(0.5, Math.min(2, layer.textScaleY ?? 1));
  const unscaledWrap =
    options?.maxWrapWidth && options.maxWrapWidth > 20
      ? options.maxWrapWidth / scaleX
      : undefined;

  const lines: MeasuredLine[] = [];

  for (const para of paragraphs) {
    if (!unscaledWrap || para.length === 0) {
      lines.push(measureLineGlyphs(ctx, para, layer, manualPairs));
      continue;
    }

    const words = para.split(/(\s+)/);
    let current = '';
    for (const token of words) {
      if (!token) continue;
      const candidate = current + token;
      const m = measureLineGlyphs(ctx, candidate, layer, manualPairs);
      if (current.length > 0 && m.width > unscaledWrap) {
        lines.push(measureLineGlyphs(ctx, current.trimEnd(), layer, manualPairs));
        current = token.trimStart();
      } else {
        current = candidate;
      }
    }
    lines.push(measureLineGlyphs(ctx, current, layer, manualPairs));
  }

  if (lines.length === 0) {
    lines.push(measureLineGlyphs(ctx, ' ', layer, manualPairs));
  }

  const maxLineW = lines.reduce((acc, l) => Math.max(acc, l.width), 0);
  const lineHeightPx = Math.max(layer.fontSize * 0.7, layer.fontSize * (layer.lineHeight || 1.2));
  const strokePad = layer.strokeWidth > 0 ? layer.strokeWidth : 0;
  const baselinePad = Math.abs(layer.baselineShift ?? 0);
  const trackingTailPad = Math.max(4, Math.ceil(Math.max(0, layer.letterSpacing || 0)));

  return {
    lines,
    lineHeightPx,
    width: Math.max(16, Math.ceil(maxLineW * scaleX + strokePad + trackingTailPad)),
    height: Math.max(
      16,
      Math.ceil((lines.length * lineHeightPx + layer.fontSize * 0.14) * scaleY + strokePad + baselinePad)
    ),
  };
}

/**
 * Computes an updated X coordinate so resizing width preserves the visual anchor
 * matching text alignment (left stays pinned, center stays centered, right stays pinned).
 */
export function computeAnchoredX(
  prevX: number,
  prevWidth: number,
  nextWidth: number,
  textAlign: TextLayer['textAlign'],
  rotationDeg = 0
): number {
  const dw = nextWidth - prevWidth;
  if (Math.abs(dw) < 0.01) return prevX;
  const factor = textAlign === 'center' ? 0.5 : textAlign === 'right' ? 1 : 0;
  if (factor === 0) return prevX;
  const rad = (rotationDeg * Math.PI) / 180;
  return Math.round(prevX - dw * factor * Math.cos(rad));
}

/**
 * Given a previous text layer and a version with updated typography (e.g. letterSpacing),
 * returns the minimum box width needed to keep the previous explicit/wrapped lines
 * from breaking onto additional lines.
 */
export function computeMinWidthToKeepLines(prevLayer: TextLayer, nextLayer: TextLayer): number {
  const prevMeasured = measureStyledText(prevLayer, {
    maxWrapWidth: prevLayer.autoFitBox === false ? prevLayer.width : undefined,
  });
  const ctx = getMeasureCtx();
  if (ctx) {
    ctx.font = buildFontCss(nextLayer);
    if ('fontKerning' in ctx) {
      (ctx as CanvasRenderingContext2D & { fontKerning: string }).fontKerning =
        nextLayer.kerning === 'none' ? 'none' : 'normal';
    }
  }
  const manualPairs = parseKerningPairs(nextLayer.kerningPairs);
  const scaleX = Math.max(0.5, Math.min(2, nextLayer.textScaleX ?? 1));
  const strokePad = nextLayer.strokeWidth > 0 ? nextLayer.strokeWidth : 0;
  const trackingTailPad = Math.max(4, Math.ceil(Math.max(0, nextLayer.letterSpacing || 0)));
  let maxLineW = 0;
  for (const line of prevMeasured.lines) {
    const m = measureLineGlyphs(ctx, line.text, nextLayer, manualPairs);
    if (m.width > maxLineW) maxLineW = m.width;
  }
  return Math.max(16, Math.ceil(maxLineW * scaleX + strokePad + trackingTailPad));
}

/**
 * Computes tight bounding box for a TextLayer (straight or curved).
 */
export function fitTextLayerBox(
  layer: TextLayer,
  options?: { overrideText?: string; preserveWrapWidth?: boolean }
): { width: number; height: number } {
  const curveAngle = layer.curveAngle ?? 0;
  const isCurved = Math.abs(curveAngle) >= 2;

  if (isCurved) {
    const rawText = getTransformedText(layer, options?.overrideText).replace(/\r?\n/g, ' ').trim() || ' ';
    const ctx = getMeasureCtx();
    if (ctx) ctx.font = buildFontCss(layer);
    const manualPairs = parseKerningPairs(layer.kerningPairs);
    const line = measureLineGlyphs(ctx, rawText, layer, manualPairs);
    const clampedDeg = Math.max(-360, Math.min(360, curveAngle));
    const arcRad = (Math.abs(clampedDeg) * Math.PI) / 180;
    const minFullCircleR = (line.width + (layer.letterSpacing || 0) + layer.fontSize * 0.45) / (Math.PI * 2);
    const rawR = line.width / Math.max(0.05, arcRad);
    const autoRadius =
      Math.abs(clampedDeg) >= 340
        ? Math.max(layer.fontSize * 1.1, minFullCircleR)
        : Math.max(layer.fontSize * 0.9, rawR);
    const hasManualR = Boolean(layer.curveRadius && layer.curveRadius > 10);
    const radius = hasManualR
      ? Math.max(layer.fontSize * 0.9, Math.min(2000, layer.curveRadius!))
      : autoRadius;
    const effectiveArcRad = hasManualR
      ? Math.min(Math.PI * 2, line.width / Math.max(1, radius))
      : Math.abs(clampedDeg) >= 340
        ? (line.width / Math.max(1, radius)) * (Math.abs(clampedDeg) / 360)
        : arcRad;

    const halfSpan = Math.min(Math.PI / 2, effectiveArcRad / 2);
    const arcWidth =
      Math.abs(clampedDeg) >= 180 || hasManualR
        ? (radius + layer.fontSize * 0.85) * 2
        : 2 * Math.sin(halfSpan) * (radius + layer.fontSize * 0.65) + layer.fontSize * 0.8;
    const arcHeight =
      Math.abs(clampedDeg) >= 200 || hasManualR
        ? (radius + layer.fontSize * 0.85) * 2
        : radius * (1 - Math.cos(Math.min(Math.PI, effectiveArcRad / 2))) + layer.fontSize * 1.6;

    return {
      width: Math.max(48, Math.ceil(arcWidth)),
      height: Math.max(48, Math.ceil(arcHeight)),
    };
  }

  const measured = measureStyledText(layer, {
    overrideText: options?.overrideText,
    maxWrapWidth: options?.preserveWrapWidth ? layer.width : undefined,
  });

  return {
    width: options?.preserveWrapWidth ? Math.max(24, Math.round(layer.width)) : measured.width,
    height: measured.height,
  };
}
