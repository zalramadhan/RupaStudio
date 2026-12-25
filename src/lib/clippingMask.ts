import type { CanvasLayer, ImageLayer, ShapeLayer, TextLayer } from '../types/editor';
import { resolveRadialShapeConfig, traceRoundedRadialPolygon } from './radialShape';
import { traceSubPathsOnContext } from './vectorPath';
import { buildFontCss, measureStyledText } from './textMetrics';
import { computeCurvedTextGeometry, sampleCurvedTextPoint } from './curvedText';
import { VECTOR_ICON_MAP } from './vectorIcons';

export type ClipMaskTargetLayer = ShapeLayer | TextLayer;

/**
 * Any non-line Shape layer or Text layer can act as a non-destructive clipping mask.
 */
export function isValidClipMaskTarget(layer: CanvasLayer | null | undefined): layer is ClipMaskTargetLayer {
  if (!layer) return false;
  if (layer.type === 'text') return true;
  if (
    layer.type === 'rect' ||
    layer.type === 'circle' ||
    layer.type === 'star' ||
    layer.type === 'badge' ||
    layer.type === 'arrow' ||
    layer.type === 'path' ||
    layer.type === 'icon'
  ) {
    return true;
  }
  return false;
}

/**
 * Shape types that clip sharply via native Konva vector `clipFunc` at 60fps.
 * Text and vector Icon layers use exact offscreen `destination-in` alpha masking.
 */
export function usesVectorClipFunc(
  mask: ClipMaskTargetLayer | null | undefined
): mask is ShapeLayer {
  if (!mask) return false;
  return (
    mask.type === 'rect' ||
    mask.type === 'circle' ||
    mask.type === 'star' ||
    mask.type === 'badge' ||
    mask.type === 'arrow' ||
    mask.type === 'path'
  );
}

export function findClipMaskTarget(
  layers: CanvasLayer[],
  image: ImageLayer
): ClipMaskTargetLayer | null {
  if (!image.clipMaskId) return null;
  const target = layers.find((l) => l.id === image.clipMaskId);
  if (!target || !isValidClipMaskTarget(target)) return null;
  return target;
}

export function getClipMaskPairFromSelection(
  selectedLayers: CanvasLayer[]
): { image: ImageLayer; mask: ClipMaskTargetLayer } | null {
  if (selectedLayers.length !== 2) return null;
  const [a, b] = selectedLayers;
  if (a.type === 'image' && isValidClipMaskTarget(b)) {
    return { image: a, mask: b };
  }
  if (b.type === 'image' && isValidClipMaskTarget(a)) {
    return { image: b, mask: a };
  }
  return null;
}

/**
 * Computes aspect-fill cover placement so a photo completely covers the mask's bounding box.
 */
export function computeCoverPlacementForMask(
  image: ImageLayer,
  mask: ClipMaskTargetLayer
): { x: number; y: number; width: number; height: number; rotation: number } {
  const natW = Math.max(1, image.naturalWidth || image.width);
  const natH = Math.max(1, image.naturalHeight || image.height);
  const mw = Math.max(1, mask.width);
  const mh = Math.max(1, mask.height);
  const scale = Math.max(mw / natW, mh / natH);
  const nextW = Math.max(24, Math.round(natW * scale));
  const nextH = Math.max(24, Math.round(natH * scale));
  // Center relative to mask center in rotated space
  const rad = ((mask.rotation || 0) * Math.PI) / 180;
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);
  const mcx = mask.x + (mw / 2) * cos - (mh / 2) * sin;
  const mcy = mask.y + (mw / 2) * sin + (mh / 2) * cos;
  const x = Math.round(mcx - ((nextW / 2) * cos - (nextH / 2) * sin));
  const y = Math.round(mcy - ((nextW / 2) * sin + (nextH / 2) * cos));
  return { x, y, width: nextW, height: nextH, rotation: mask.rotation || 0 };
}

/**
 * Traces a Shape mask layer in its own local coordinates (0..width, 0..height).
 * Used for both Konva native vector clipFunc (transformed to stage coords) and dashed mask guides.
 */
export function traceShapeMaskLocal(
  ctx: {
    beginPath: () => void;
    moveTo: (x: number, y: number) => void;
    lineTo: (x: number, y: number) => void;
    arcTo: (x1: number, y1: number, x2: number, y2: number, r: number) => void;
    quadraticCurveTo: (cpx: number, cpy: number, x: number, y: number) => void;
    bezierCurveTo: (
      cp1x: number,
      cp1y: number,
      cp2x: number,
      cp2y: number,
      x: number,
      y: number
    ) => void;
    ellipse: (
      x: number,
      y: number,
      rx: number,
      ry: number,
      rot: number,
      start: number,
      end: number
    ) => void;
    closePath: () => void;
  },
  mask: ShapeLayer
): void {
  const w = Math.max(1, mask.width);
  const h = Math.max(1, mask.height);

  if (mask.type === 'circle') {
    ctx.beginPath();
    ctx.ellipse(w / 2, h / 2, w / 2, h / 2, 0, 0, Math.PI * 2);
    ctx.closePath();
    return;
  }

  if (mask.type === 'star' || mask.type === 'badge') {
    traceRoundedRadialPolygon(ctx, resolveRadialShapeConfig(mask));
    return;
  }

  if (mask.type === 'arrow') {
    ctx.beginPath();
    ctx.moveTo(0, h * 0.3);
    ctx.lineTo(w * 0.62, h * 0.3);
    ctx.lineTo(w * 0.62, 0);
    ctx.lineTo(w, h * 0.5);
    ctx.lineTo(w * 0.62, h);
    ctx.lineTo(w * 0.62, h * 0.7);
    ctx.lineTo(0, h * 0.7);
    ctx.closePath();
    return;
  }

  if (mask.type === 'path') {
    traceSubPathsOnContext(
      ctx as CanvasRenderingContext2D,
      mask.pathSubPaths,
      mask.pathNodes,
      w,
      h,
      mask.pathClosed !== false
    );
    return;
  }

  // Default: rect (supports per-corner cornerRadii)
  const maxR = Math.min(w, h) / 2;
  const [rTL, rTR, rBR, rBL] = (
    mask.cornerRadii || [
      mask.cornerRadius || 0,
      mask.cornerRadius || 0,
      mask.cornerRadius || 0,
      mask.cornerRadius || 0,
    ]
  ).map((r) => Math.max(0, Math.min(maxR, r)));

  ctx.beginPath();
  ctx.moveTo(rTL, 0);
  ctx.lineTo(w - rTR, 0);
  if (rTR > 0) ctx.quadraticCurveTo(w, 0, w, rTR);
  ctx.lineTo(w, h - rBR);
  if (rBR > 0) ctx.quadraticCurveTo(w, h, w - rBR, h);
  ctx.lineTo(rBL, h);
  if (rBL > 0) ctx.quadraticCurveTo(0, h, 0, h - rBL);
  ctx.lineTo(0, rTL);
  if (rTL > 0) ctx.quadraticCurveTo(0, 0, rTL, 0);
  ctx.closePath();
}

/**
 * Draws a Shape mask layer transformed into Canvas/Stage coordinates for Konva `clipFunc`.
 */
export function traceShapeMaskInStageCoords(
  ctx: CanvasRenderingContext2D & { save: () => void; restore: () => void },
  mask: ShapeLayer
): void {
  const rad = ((mask.rotation || 0) * Math.PI) / 180;
  ctx.translate(mask.x, mask.y);
  if (rad) ctx.rotate(rad);
  traceShapeMaskLocal(ctx, mask);
  if (rad) ctx.rotate(-rad);
  ctx.translate(-mask.x, -mask.y);
}

/**
 * Draws a Text or Icon mask solidly onto an alpha-mask canvas in its local space.
 */
function drawAlphaMaskLayer(ctx: CanvasRenderingContext2D, mask: ClipMaskTargetLayer): void {
  ctx.fillStyle = '#FFFFFF';
  ctx.strokeStyle = '#FFFFFF';

  if (mask.type === 'icon') {
    const def = mask.iconId ? VECTOR_ICON_MAP[mask.iconId] : undefined;
    if (!def || typeof Path2D === 'undefined') return;
    const sx = mask.width / 24;
    const sy = mask.height / 24;
    ctx.save();
    ctx.scale(sx, sy);
    for (const p of def.paths) {
      const path = new Path2D(p.d);
      if (p.mode === 'stroke') {
        ctx.lineWidth = p.strokeOnlyWidth || 2;
        ctx.lineCap = p.strokeLinecap || 'round';
        ctx.lineJoin = 'round';
        ctx.stroke(path);
      } else {
        ctx.fill(path);
      }
    }
    ctx.restore();
    return;
  }

  if (mask.type !== 'text') {
    traceShapeMaskLocal(ctx, mask);
    ctx.fill();
    return;
  }

  const textLayer = mask;
  const sx = Math.max(0.5, Math.min(2, textLayer.textScaleX ?? 1));
  const sy = Math.max(0.5, Math.min(2, textLayer.textScaleY ?? 1));
  const baselineShift = textLayer.baselineShift ?? 0;
  const isCurved = Math.abs(textLayer.curveAngle ?? 0) >= 2;

  ctx.save();
  if (isCurved) {
    const geom = computeCurvedTextGeometry(textLayer, textLayer.height);
    if (geom) {
      ctx.font = geom.fontStr;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      if ('fontKerning' in ctx) {
        (ctx as CanvasRenderingContext2D & { fontKerning: string }).fontKerning =
          textLayer.kerning === 'none' ? 'none' : 'normal';
      }
      let dist = 0;
      for (let i = 0; i < geom.chars.length; i++) {
        const ch = geom.chars[i];
        const gw = geom.glyphWidths[i];
        const adv = geom.advances[i];
        const ratio = geom.totalLen > 0 ? (dist + gw / 2) / geom.totalLen : 0.5;
        const { x: px, y: py, rot } = sampleCurvedTextPoint(geom, ratio);
        ctx.save();
        ctx.translate(px, py);
        ctx.rotate(rot);
        if (baselineShift) ctx.translate(0, -baselineShift);
        if (sx !== 1 || sy !== 1) ctx.scale(sx, sy);
        if (textLayer.strokeWidth > 0) {
          ctx.lineWidth = textLayer.strokeWidth;
          ctx.lineJoin = 'round';
          ctx.strokeText(ch, 0, 0);
        }
        ctx.fillText(ch, 0, 0);
        ctx.restore();
        dist += adv;
      }
    }
    ctx.restore();
    return;
  }

  const layout = measureStyledText(textLayer, { maxWrapWidth: textLayer.width + 2 });
  ctx.font = buildFontCss(textLayer);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  if ('fontKerning' in ctx) {
    (ctx as CanvasRenderingContext2D & { fontKerning: string }).fontKerning =
      textLayer.kerning === 'none' ? 'none' : 'normal';
  }
  const unscaledBoxW = textLayer.width / sx;
  ctx.scale(sx, sy);
  layout.lines.forEach((line, lineIdx) => {
    const baseY = lineIdx * layout.lineHeightPx - baselineShift / sy;
    let cursorX = 0;
    if (textLayer.textAlign === 'center') {
      cursorX = Math.max(0, (unscaledBoxW - line.width) / 2);
    } else if (textLayer.textAlign === 'right') {
      cursorX = Math.max(0, unscaledBoxW - line.width);
    }
    if (line.chars.length === 0) return;
    for (let i = 0; i < line.chars.length; i++) {
      const ch = line.chars[i];
      if (textLayer.strokeWidth > 0) {
        ctx.lineWidth = textLayer.strokeWidth;
        ctx.lineJoin = 'round';
        ctx.strokeText(ch, cursorX, baseY);
      }
      ctx.fillText(ch, cursorX, baseY);
      cursorX += line.advances[i];
    }
  });
  ctx.restore();
}

/**
 * Composites a photo source through a Text or Icon alpha mask in the image's own local space
 * using `destination-in`, preserving exact transforms when moving or resizing inside the mask.
 */
export function renderAlphaMaskedImageCanvas(
  source: HTMLImageElement | HTMLCanvasElement,
  image: ImageLayer,
  mask: ClipMaskTargetLayer,
  opts: {
    cropRect?: { x: number; y: number; width: number; height: number };
    flipX?: boolean;
    flipY?: boolean;
    filterCss?: string;
    maxSide?: number;
  }
): HTMLCanvasElement | null {
  if (typeof document === 'undefined') return null;
  const maxSide = opts.maxSide ?? 1400;
  const iw = Math.max(1, image.width);
  const ih = Math.max(1, image.height);
  const scale = Math.min(1, maxSide / Math.max(iw, ih));
  const cw = Math.max(8, Math.round(iw * scale));
  const ch = Math.max(8, Math.round(ih * scale));

  const outCanvas = document.createElement('canvas');
  outCanvas.width = cw;
  outCanvas.height = ch;
  const outCtx = outCanvas.getContext('2d');
  if (!outCtx) return null;
  outCtx.imageSmoothingEnabled = true;
  outCtx.imageSmoothingQuality = 'high';

  // Draw photo in local image space
  outCtx.save();
  if (opts.filterCss && 'filter' in outCtx) {
    outCtx.filter = opts.filterCss;
  }
  outCtx.translate(opts.flipX ? cw : 0, opts.flipY ? ch : 0);
  outCtx.scale(opts.flipX ? -1 : 1, opts.flipY ? -1 : 1);
  if (opts.cropRect) {
    outCtx.drawImage(
      source,
      opts.cropRect.x,
      opts.cropRect.y,
      opts.cropRect.width,
      opts.cropRect.height,
      0,
      0,
      cw,
      ch
    );
  } else {
    outCtx.drawImage(source, 0, 0, cw, ch);
  }
  outCtx.restore();

  // Build aligned mask canvas in image's unrotated local space
  const maskCanvas = document.createElement('canvas');
  maskCanvas.width = cw;
  maskCanvas.height = ch;
  const mCtx = maskCanvas.getContext('2d');
  if (!mCtx) return outCanvas;
  mCtx.imageSmoothingEnabled = true;
  mCtx.imageSmoothingQuality = 'high';

  mCtx.save();
  mCtx.scale(scale, scale);
  // Inverse image transform (Stage -> Image local)
  const imgRad = ((image.rotation || 0) * Math.PI) / 180;
  mCtx.rotate(-imgRad);
  mCtx.translate(-image.x, -image.y);
  // Forward mask transform (Mask local -> Stage)
  const maskRad = ((mask.rotation || 0) * Math.PI) / 180;
  mCtx.translate(mask.x, mask.y);
  mCtx.rotate(maskRad);
  drawAlphaMaskLayer(mCtx, mask);
  mCtx.restore();

  outCtx.globalCompositeOperation = 'destination-in';
  outCtx.drawImage(maskCanvas, 0, 0);
  outCtx.globalCompositeOperation = 'source-over';
  return outCanvas;
}
