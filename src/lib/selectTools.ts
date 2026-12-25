import type { CanvasLayer } from '../types/editor';

export type AutoSelectMode = 'layer' | 'group';

export interface MeasureLine {
  orientation: 'h' | 'v';
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  label: string;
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
