import type { CanvasLayer, CutoutMaskConfig, ImageLayer } from '../types/editor';
import { isCutoutMaskActive, loadImageElement } from './cutoutMask';
import { computeImageCropRect } from './layoutUtils';

export type SelectSubTool = 'move' | 'mask-rect' | 'mask-ellipse' | 'mask-lasso';
export type AutoSelectMode = 'layer' | 'group';

export interface SelectionPoint {
  x: number;
  y: number;
}

export interface AreaMaskDraft {
  kind: 'rect' | 'ellipse' | 'lasso';
  targetLayerId: string;
  points: SelectionPoint[];
  feather: number;
  active: boolean;
}

export interface MeasureLine {
  orientation: 'h' | 'v';
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  label: string;
}

export function isMaskSubTool(tool: SelectSubTool): boolean {
  return tool !== 'move';
}

function isTextureName(layer: CanvasLayer): boolean {
  return Boolean(layer.type === 'image' && layer.name.toLowerCase().includes('texture'));
}

export function getSelectableLayers(layers: CanvasLayer[]): CanvasLayer[] {
  return layers.filter((l) => l.visible && !l.locked && !isTextureName(l));
}

export function getInvertSelectionIds(
  layers: CanvasLayer[],
  selectedIds: string[]
): string[] {
  const sel = new Set(selectedIds);
  return getSelectableLayers(layers)
    .filter((l) => !sel.has(l.id))
    .map((l) => l.id);
}

export function getSameTypeIds(layers: CanvasLayer[], ref: CanvasLayer): string[] {
  return getSelectableLayers(layers)
    .filter((l) => l.type === ref.type)
    .map((l) => l.id);
}

function getLayerPrimaryFill(layer: CanvasLayer): string | null {
  if (layer.type === 'image') return null;
  const fill = layer.fill;
  if (!fill || fill === 'transparent') return null;
  return fill.trim().toLowerCase();
}

export function getSameFillIds(layers: CanvasLayer[], ref: CanvasLayer): string[] {
  const target = getLayerPrimaryFill(ref);
  if (!target) return [];
  return getSelectableLayers(layers)
    .filter((l) => getLayerPrimaryFill(l) === target)
    .map((l) => l.id);
}

export function getSameFontIds(layers: CanvasLayer[], ref: CanvasLayer): string[] {
  if (ref.type !== 'text') return [];
  const targetFont = ref.fontFamily.trim().toLowerCase();
  return getSelectableLayers(layers)
    .filter((l) => l.type === 'text' && l.fontFamily.trim().toLowerCase() === targetFont)
    .map((l) => l.id);
}

export function pointInLayerBounds(layer: CanvasLayer, px: number, py: number): boolean {
  const cx = layer.x + layer.width / 2;
  const cy = layer.y + layer.height / 2;
  const rad = -((layer.rotation || 0) * Math.PI) / 180;
  const dx = px - cx;
  const dy = py - cy;
  const rx = dx * Math.cos(rad) - dy * Math.sin(rad);
  const ry = dx * Math.sin(rad) + dy * Math.cos(rad);
  return Math.abs(rx) <= layer.width / 2 && Math.abs(ry) <= layer.height / 2;
}

/**
 * Returns unlocked visible non-texture layers containing (px, py), ordered top-to-bottom (frontmost first).
 */
export function getLayersUnderCanvasPoint(
  layers: CanvasLayer[],
  px: number,
  py: number
): CanvasLayer[] {
  const hits: CanvasLayer[] = [];
  for (let i = layers.length - 1; i >= 0; i--) {
    const l = layers[i];
    if (!l.visible || l.locked || isTextureName(l)) continue;
    if (pointInLayerBounds(l, px, py)) {
      hits.push(l);
    }
  }
  return hits;
}

/**
 * Locks drag delta to horizontal, vertical, or 45-degree diagonal relative to drag origin (Shift+Drag).
 */
export function computeShiftLockedDelta(dx: number, dy: number): { dx: number; dy: number } {
  const dist = Math.hypot(dx, dy);
  if (dist < 1) return { dx, dy };
  const angle = Math.atan2(dy, dx);
  const snapStep = Math.PI / 4; // 45 degrees
  const snapped = Math.round(angle / snapStep) * snapStep;
  const proj = dx * Math.cos(snapped) + dy * Math.sin(snapped);
  return {
    dx: Math.cos(snapped) * proj,
    dy: Math.sin(snapped) * proj,
  };
}

export interface RectBox {
  x: number;
  y: number;
  width: number;
  height: number;
}

/**
 * Computes crisp Photoshop/Figma-style Alt-hover distance measurement lines between selection bounds
 * and either another hovered layer or the canvas boundaries.
 */
export function computeMeasureGuides(
  source: RectBox,
  target: RectBox | null,
  canvasW: number,
  canvasH: number
): MeasureLine[] {
  const lines: MeasureLine[] = [];
  const sL = source.x;
  const sR = source.x + source.width;
  const sT = source.y;
  const sB = source.y + source.height;
  const sCX = source.x + source.width / 2;
  const sCY = source.y + source.height / 2;

  if (!target) {
    // Measure to all 4 canvas edges
    if (sL > 0.5) {
      lines.push({ orientation: 'h', x1: 0, y1: sCY, x2: sL, y2: sCY, label: `${Math.round(sL)} px` });
    }
    if (canvasW - sR > 0.5) {
      lines.push({ orientation: 'h', x1: sR, y1: sCY, x2: canvasW, y2: sCY, label: `${Math.round(canvasW - sR)} px` });
    }
    if (sT > 0.5) {
      lines.push({ orientation: 'v', x1: sCX, y1: 0, x2: sCX, y2: sT, label: `${Math.round(sT)} px` });
    }
    if (canvasH - sB > 0.5) {
      lines.push({ orientation: 'v', x1: sCX, y1: sB, x2: sCX, y2: canvasH, label: `${Math.round(canvasH - sB)} px` });
    }
    return lines;
  }

  const tL = target.x;
  const tR = target.x + target.width;
  const tT = target.y;
  const tB = target.y + target.height;

  // Horizontal gap / offset
  const hY =
    sB >= tT && sT <= tB
      ? (Math.max(sT, tT) + Math.min(sB, tB)) / 2
      : sCY;

  if (sR < tL) {
    lines.push({ orientation: 'h', x1: sR, y1: hY, x2: tL, y2: hY, label: `${Math.round(tL - sR)} px` });
  } else if (tR < sL) {
    lines.push({ orientation: 'h', x1: tR, y1: hY, x2: sL, y2: hY, label: `${Math.round(sL - tR)} px` });
  } else {
    // Overlapping horizontally: measure left & right inset
    if (Math.abs(sL - tL) > 1) {
      lines.push({
        orientation: 'h',
        x1: Math.min(sL, tL),
        y1: hY,
        x2: Math.max(sL, tL),
        y2: hY,
        label: `${Math.round(Math.abs(sL - tL))} px`,
      });
    }
  }

  // Vertical gap / offset
  const vX =
    sR >= tL && sL <= tR
      ? (Math.max(sL, tL) + Math.min(sR, tR)) / 2
      : sCX;

  if (sB < tT) {
    lines.push({ orientation: 'v', x1: vX, y1: sB, x2: vX, y2: tT, label: `${Math.round(tT - sB)} px` });
  } else if (tB < sT) {
    lines.push({ orientation: 'v', x1: vX, y1: tB, x2: vX, y2: sT, label: `${Math.round(sT - tB)} px` });
  } else {
    if (Math.abs(sT - tT) > 1) {
      lines.push({
        orientation: 'v',
        x1: vX,
        y1: Math.min(sT, tT),
        x2: vX,
        y2: Math.max(sT, tT),
        label: `${Math.round(Math.abs(sT - tT))} px`,
      });
    }
  }

  return lines;
}

/**
 * Maps a canvas-space point into the image layer's unrotated, unflipped, crop-aligned natural pixel space.
 */
function canvasPointToImageMaskPoint(
  pt: SelectionPoint,
  layer: ImageLayer,
  maskW: number,
  maskH: number,
  imgNatW: number,
  imgNatH: number
): SelectionPoint {
  // Inverse layer rotation around top-left (Konva Group origin for Image layers is top-left)
  const rad = -((layer.rotation || 0) * Math.PI) / 180;
  const dx = pt.x - layer.x;
  const dy = pt.y - layer.y;
  let lx = dx * Math.cos(rad) - dy * Math.sin(rad);
  let ly = dx * Math.sin(rad) + dy * Math.cos(rad);

  // Account for horizontal / vertical flip
  if (layer.flipX) lx = layer.width - lx;
  if (layer.flipY) ly = layer.height - ly;

  // Map normalized layer coordinates into active cropRect inside natural image dimensions
  const u = lx / Math.max(1, layer.width);
  const v = ly / Math.max(1, layer.height);
  const crop = computeImageCropRect(layer);
  const natX = crop.x + u * crop.width;
  const natY = crop.y + v * crop.height;

  // Scale into working mask canvas dimensions
  return {
    x: (natX / Math.max(1, imgNatW)) * maskW,
    y: (natY / Math.max(1, imgNatH)) * maskH,
  };
}

function traceDraftPath(
  ctx: CanvasRenderingContext2D,
  draft: AreaMaskDraft,
  layer: ImageLayer,
  maskW: number,
  maskH: number,
  imgNatW: number,
  imgNatH: number
): void {
  ctx.beginPath();
  if (draft.kind === 'lasso' && draft.points.length >= 3) {
    draft.points.forEach((pt, idx) => {
      const m = canvasPointToImageMaskPoint(pt, layer, maskW, maskH, imgNatW, imgNatH);
      if (idx === 0) ctx.moveTo(m.x, m.y);
      else ctx.lineTo(m.x, m.y);
    });
    ctx.closePath();
    return;
  }

  if (draft.points.length >= 2) {
    const p0 = draft.points[0];
    const p1 = draft.points[draft.points.length - 1];
    const x1 = Math.min(p0.x, p1.x);
    const y1 = Math.min(p0.y, p1.y);
    const x2 = Math.max(p0.x, p1.x);
    const y2 = Math.max(p0.y, p1.y);

    if (draft.kind === 'rect') {
      const corners = [
        { x: x1, y: y1 },
        { x: x2, y: y1 },
        { x: x2, y: y2 },
        { x: x1, y: y2 },
      ];
      corners.forEach((c, idx) => {
        const m = canvasPointToImageMaskPoint(c, layer, maskW, maskH, imgNatW, imgNatH);
        if (idx === 0) ctx.moveTo(m.x, m.y);
        else ctx.lineTo(m.x, m.y);
      });
      ctx.closePath();
      return;
    }

    // Ellipse approximated as smooth 48-point polygon so rotation + flip transform cleanly
    const cx = (x1 + x2) / 2;
    const cy = (y1 + y2) / 2;
    const rx = Math.max(1, (x2 - x1) / 2);
    const ry = Math.max(1, (y2 - y1) / 2);
    const steps = 48;
    for (let i = 0; i < steps; i++) {
      const theta = (i / steps) * Math.PI * 2;
      const cPt = { x: cx + Math.cos(theta) * rx, y: cy + Math.sin(theta) * ry };
      const m = canvasPointToImageMaskPoint(cPt, layer, maskW, maskH, imgNatW, imgNatH);
      if (i === 0) ctx.moveTo(m.x, m.y);
      else ctx.lineTo(m.x, m.y);
    }
    ctx.closePath();
  }
}

/**
 * Applies a canvas-space Rect / Ellipse / Lasso selection non-destructively to an ImageLayer's CutoutMaskConfig.
 * - mode === 'keep': keeps only pixels inside selection (respects any existing erased regions).
 * - mode === 'erase': punches out pixels inside selection transparently.
 */
export async function applyAreaMaskToImageLayer(
  layer: ImageLayer,
  draft: AreaMaskDraft,
  mode: 'keep' | 'erase'
): Promise<CutoutMaskConfig> {
  const srcImg = await loadImageElement(layer.src);
  const natW = Math.max(1, srcImg.naturalWidth || layer.naturalWidth);
  const natH = Math.max(1, srcImg.naturalHeight || layer.naturalHeight);
  const maxDim = 1200;
  const scale = Math.min(1, maxDim / Math.max(natW, natH));
  const maskW = Math.max(16, Math.round(natW * scale));
  const maskH = Math.max(16, Math.round(natH * scale));

  const maskCanvas = document.createElement('canvas');
  maskCanvas.width = maskW;
  maskCanvas.height = maskH;
  const mCtx = maskCanvas.getContext('2d');
  if (!mCtx) {
    throw new Error('Could not initialize mask canvas');
  }

  // Start from existing cutout mask if active, otherwise full white (keep all)
  if (isCutoutMaskActive(layer.cutoutMask) && layer.cutoutMask?.maskDataUrl) {
    try {
      const prevMask = await loadImageElement(layer.cutoutMask.maskDataUrl);
      mCtx.drawImage(prevMask, 0, 0, maskW, maskH);
    } catch {
      mCtx.fillStyle = '#ffffff';
      mCtx.fillRect(0, 0, maskW, maskH);
    }
  } else {
    mCtx.fillStyle = '#ffffff';
    mCtx.fillRect(0, 0, maskW, maskH);
  }

  if (mode === 'erase') {
    mCtx.save();
    mCtx.fillStyle = '#000000';
    traceDraftPath(mCtx, draft, layer, maskW, maskH, natW, natH);
    mCtx.fill();
    mCtx.restore();
  } else {
    // Keep only inside the drawn shape (intersect with existing mask)
    const shapeCanvas = document.createElement('canvas');
    shapeCanvas.width = maskW;
    shapeCanvas.height = maskH;
    const sCtx = shapeCanvas.getContext('2d');
    if (sCtx) {
      sCtx.fillStyle = '#000000';
      sCtx.fillRect(0, 0, maskW, maskH);
      sCtx.fillStyle = '#ffffff';
      traceDraftPath(sCtx, draft, layer, maskW, maskH, natW, natH);
      sCtx.fill();

      // Multiply grayscale channels (keep pixel only if BOTH previous mask and shape are white)
      const prev = mCtx.getImageData(0, 0, maskW, maskH);
      const next = sCtx.getImageData(0, 0, maskW, maskH);
      const pd = prev.data;
      const nd = next.data;
      for (let i = 0; i < pd.length; i += 4) {
        const v = Math.min(pd[i], nd[i]);
        pd[i] = v;
        pd[i + 1] = v;
        pd[i + 2] = v;
        pd[i + 3] = 255;
      }
      mCtx.putImageData(prev, 0, 0);
    }
  }

  return {
    enabled: true,
    maskDataUrl: maskCanvas.toDataURL('image/png'),
    feather: Math.max(0, Math.min(24, draft.feather)),
    edgeShift: layer.cutoutMask?.edgeShift ?? 0,
    invert: false,
  };
}
