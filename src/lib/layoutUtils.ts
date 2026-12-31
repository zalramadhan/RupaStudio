import type {
  CanvasConfig,
  CanvasLayer,
  ImageBlurConfig,
  ImageLayer,
  PhotoFilterPresetId,
  TextLayer,
} from '../types/editor';
import { isTextureLayer } from './texturePresets';

export interface PhotoFilterPreset {
  id: PhotoFilterPresetId;
  label: string;
  swatch: string;
  brightness: number;
  contrast: number;
  saturation: number;
  hue: number;
  blur: number;
  grayscale: boolean;
}

export const PHOTO_FILTER_PRESETS: PhotoFilterPreset[] = [
  {
    id: 'none',
    label: 'Normal',
    swatch: 'linear-gradient(135deg, #64748b, #cbd5e1)',
    brightness: 0,
    contrast: 0,
    saturation: 0,
    hue: 0,
    blur: 0,
    grayscale: false,
  },
  {
    id: 'warm',
    label: 'Warm',
    swatch: 'linear-gradient(135deg, #92400e, #fbbf24)',
    brightness: 0.05,
    contrast: 8,
    saturation: 0.25,
    hue: -12,
    blur: 0,
    grayscale: false,
  },
  {
    id: 'cool',
    label: 'Cool',
    swatch: 'linear-gradient(135deg, #1e3a8a, #67e8f9)',
    brightness: 0.02,
    contrast: 10,
    saturation: -0.1,
    hue: 16,
    blur: 0,
    grayscale: false,
  },
  {
    id: 'golden',
    label: 'Golden',
    swatch: 'linear-gradient(135deg, #b45309, #fde68a)',
    brightness: 0.08,
    contrast: 12,
    saturation: 0.4,
    hue: -18,
    blur: 0,
    grayscale: false,
  },
  {
    id: 'cinema',
    label: 'Cinema',
    swatch: 'linear-gradient(135deg, #0f766e, #f97316)',
    brightness: -0.02,
    contrast: 20,
    saturation: 0.15,
    hue: 12,
    blur: 0,
    grayscale: false,
  },
  {
    id: 'emerald',
    label: 'Emerald',
    swatch: 'linear-gradient(135deg, #064e3b, #34d399)',
    brightness: -0.03,
    contrast: 16,
    saturation: 0.18,
    hue: 28,
    blur: 0,
    grayscale: false,
  },
  {
    id: 'sunset',
    label: 'Sunset',
    swatch: 'linear-gradient(135deg, #be123c, #fb923c)',
    brightness: 0.04,
    contrast: 14,
    saturation: 0.48,
    hue: -22,
    blur: 0,
    grayscale: false,
  },
  {
    id: 'analog',
    label: 'Analog',
    swatch: 'linear-gradient(135deg, #44403c, #a8a29e)',
    brightness: 0.05,
    contrast: -10,
    saturation: -0.22,
    hue: -6,
    blur: 0,
    grayscale: false,
  },
  {
    id: 'sepia',
    label: 'Sepia',
    swatch: 'linear-gradient(135deg, #451a03, #d6b28e)',
    brightness: 0.04,
    contrast: 6,
    saturation: -0.68,
    hue: -24,
    blur: 0,
    grayscale: false,
  },
  {
    id: 'vintage',
    label: 'Vintage',
    swatch: 'linear-gradient(135deg, #78350f, #d6c5a3)',
    brightness: 0.06,
    contrast: -8,
    saturation: -0.45,
    hue: -14,
    blur: 0,
    grayscale: false,
  },
  {
    id: 'matte',
    label: 'Matte',
    swatch: 'linear-gradient(135deg, #334155, #94a3b8)',
    brightness: 0.08,
    contrast: -18,
    saturation: -0.25,
    hue: 4,
    blur: 0,
    grayscale: false,
  },
  {
    id: 'vivid',
    label: 'Vivid',
    swatch: 'linear-gradient(135deg, #db2777, #3b82f6)',
    brightness: 0.04,
    contrast: 18,
    saturation: 0.65,
    hue: 0,
    blur: 0,
    grayscale: false,
  },
  {
    id: 'fadebw',
    label: 'Fade B&W',
    swatch: 'linear-gradient(135deg, #3f3f46, #d4d4d8)',
    brightness: 0.1,
    contrast: -16,
    saturation: 0,
    hue: 0,
    blur: 0,
    grayscale: true,
  },
  {
    id: 'noir',
    label: 'Noir',
    swatch: 'linear-gradient(135deg, #09090b, #71717a)',
    brightness: -0.04,
    contrast: 26,
    saturation: 0,
    hue: 0,
    blur: 0,
    grayscale: true,
  },
];

function scaleBlurAmount(val: number, factor: number): number {
  return Math.round(Math.max(0, Math.min(50, val * factor)) * 10) / 10;
}

function scaleBlurConfig(cfg: ImageBlurConfig, factor: number): ImageBlurConfig {
  return {
    ...cfg,
    amount: scaleBlurAmount(cfg.amount, factor),
    pins: Array.isArray(cfg.pins)
      ? cfg.pins.map((p) => ({
          ...p,
          blur: scaleBlurAmount(p.blur, factor),
        }))
      : [],
    stack: Array.isArray(cfg.stack)
      ? cfg.stack.map((item) => ({
          ...item,
          amount: scaleBlurAmount(item.amount, factor),
          pins: Array.isArray(item.pins)
            ? item.pins.map((p) => ({
                ...p,
                blur: scaleBlurAmount(p.blur, factor),
              }))
            : [],
        }))
      : cfg.stack,
  };
}

export function buildScaledTextEffectsPatch(
  layer: TextLayer,
  scaleFactor: number
): Partial<TextLayer> {
  if (!Number.isFinite(scaleFactor) || scaleFactor <= 0 || Math.abs(scaleFactor - 1) < 0.005) {
    return {};
  }

  const patch: Partial<TextLayer> = {
    letterSpacing: Math.round(layer.letterSpacing * scaleFactor * 10) / 10,
    backgroundPadding: Math.round(Math.max(0, Math.min(120, layer.backgroundPadding * scaleFactor))),
    backgroundRadius: Math.round(Math.max(0, Math.min(120, layer.backgroundRadius * scaleFactor))),
    shadowBlur: Math.round(Math.max(0, Math.min(120, layer.shadowBlur * scaleFactor)) * 10) / 10,
    shadowOffsetY: Math.round(Math.max(-120, Math.min(120, layer.shadowOffsetY * scaleFactor)) * 10) / 10,
    strokeWidth: Math.round(Math.max(0, Math.min(40, layer.strokeWidth * scaleFactor)) * 10) / 10,
  };

  if (layer.shadowOffsetX !== undefined) {
    patch.shadowOffsetX =
      Math.round(Math.max(-120, Math.min(120, layer.shadowOffsetX * scaleFactor)) * 10) / 10;
  }

  if (layer.wordSpacing !== undefined) {
    patch.wordSpacing =
      Math.round(Math.max(-10, Math.min(40, layer.wordSpacing * scaleFactor)) * 10) / 10;
  }

  if (layer.blur !== undefined && layer.blur > 0) {
    patch.blur = scaleBlurAmount(layer.blur, scaleFactor);
  }

  if (layer.blurConfig) {
    patch.blurConfig = scaleBlurConfig(layer.blurConfig, scaleFactor);
  }

  if (layer.grainEffect) {
    patch.grainEffect = {
      ...layer.grainEffect,
      size: Math.round(Math.max(0.1, Math.min(16, layer.grainEffect.size * scaleFactor)) * 100) / 100,
    };
  }

  if (layer.effect3d) {
    patch.effect3d = {
      ...layer.effect3d,
      depth: Math.round(Math.max(0, Math.min(60, layer.effect3d.depth * scaleFactor)) * 10) / 10,
      outerStrokeWidth:
        Math.round(Math.max(0, Math.min(32, layer.effect3d.outerStrokeWidth * scaleFactor)) * 10) /
        10,
      neonBlur: Math.round(Math.max(0, Math.min(60, layer.effect3d.neonBlur * scaleFactor)) * 10) / 10,
    };
  }

  return patch;
}

export function scaleLayersForResize(
  layers: CanvasLayer[],
  oldW: number,
  oldH: number,
  newW: number,
  newH: number
): CanvasLayer[] {
  if (oldW <= 0 || oldH <= 0 || (oldW === newW && oldH === newH)) return layers;

  const scaleX = newW / oldW;
  const scaleY = newH / oldH;
  const uniformScale = Math.min(scaleX, scaleY);
  const offsetX = (newW - oldW * uniformScale) / 2;
  const offsetY = (newH - oldH * uniformScale) / 2;

  return layers.map((layer) => {
    const isFullBleed =
      layer.type === 'image' &&
      layer.x <= 8 &&
      layer.y <= 8 &&
      layer.width >= oldW - 16 &&
      layer.height >= oldH - 16;

    if (isFullBleed) {
      return {
        ...layer,
        x: 0,
        y: 0,
        width: newW,
        height: newH,
      };
    }

    const nextX = Math.round(layer.x * uniformScale + offsetX);
    const nextY = Math.round(layer.y * uniformScale + offsetY);
    const nextW = Math.max(layer.type === 'line' ? 16 : 12, Math.round(layer.width * uniformScale));
    const nextH = Math.max(layer.type === 'line' ? 2 : 12, Math.round(layer.height * uniformScale));

    if (layer.type === 'text') {
      const nextFontSize = Math.max(10, Math.round(layer.fontSize * uniformScale));
      const effScale = nextFontSize / Math.max(1, layer.fontSize);
      return {
        ...layer,
        x: nextX,
        y: nextY,
        width: nextW,
        height: nextH,
        fontSize: nextFontSize,
        ...buildScaledTextEffectsPatch(layer, effScale),
      };
    }

    if (layer.type === 'image') {
      return {
        ...layer,
        x: nextX,
        y: nextY,
        width: nextW,
        height: nextH,
        cornerRadius: Math.round(layer.cornerRadius * uniformScale),
      };
    }

    return {
      ...layer,
      x: nextX,
      y: nextY,
      width: nextW,
      height: nextH,
      cornerRadius: Math.round(layer.cornerRadius * uniformScale),
      strokeWidth: Math.round(layer.strokeWidth * uniformScale * 10) / 10,
    };
  });
}

export function computeImageCropRect(layer: ImageLayer): {
  x: number;
  y: number;
  width: number;
  height: number;
} {
  const natW = Math.max(1, layer.naturalWidth || layer.width);
  const natH = Math.max(1, layer.naturalHeight || layer.height);
  const boxRatio = Math.max(0.05, layer.width / Math.max(1, layer.height));
  const natRatio = natW / natH;

  let baseCropW = natW;
  let baseCropH = natH;
  if (natRatio > boxRatio) {
    baseCropW = natH * boxRatio;
  } else {
    baseCropH = natW / boxRatio;
  }

  const cropScale = Math.max(1, Math.min(3, layer.cropScale ?? 1));
  const cropW = baseCropW / cropScale;
  const cropH = baseCropH / cropScale;

  const maxPanX = Math.max(0, natW - cropW);
  const maxPanY = Math.max(0, natH - cropH);

  const normX = Math.max(-0.5, Math.min(0.5, layer.cropX ?? 0));
  const normY = Math.max(-0.5, Math.min(0.5, layer.cropY ?? 0));

  return {
    x: (normX + 0.5) * maxPanX,
    y: (normY + 0.5) * maxPanY,
    width: cropW,
    height: cropH,
  };
}

export type AlignAction =
  | 'left'
  | 'center-h'
  | 'right'
  | 'top'
  | 'center-v'
  | 'bottom'
  | 'dist-h'
  | 'dist-v';

export function computeAlignmentPatches(
  layers: CanvasLayer[],
  selectedIds: string[],
  canvas: CanvasConfig,
  action: AlignAction
): Map<string, Partial<CanvasLayer>> {
  const patches = new Map<string, Partial<CanvasLayer>>();
  const targets = layers.filter((l) => selectedIds.includes(l.id) && !l.locked);
  if (targets.length === 0) return patches;

  if (targets.length === 1) {
    const l = targets[0];
    switch (action) {
      case 'left':
        patches.set(l.id, { x: 0 });
        break;
      case 'center-h':
        patches.set(l.id, { x: Math.round((canvas.width - l.width) / 2) });
        break;
      case 'right':
        patches.set(l.id, { x: Math.round(canvas.width - l.width) });
        break;
      case 'top':
        patches.set(l.id, { y: 0 });
        break;
      case 'center-v':
        patches.set(l.id, { y: Math.round((canvas.height - l.height) / 2) });
        break;
      case 'bottom':
        patches.set(l.id, { y: Math.round(canvas.height - l.height) });
        break;
      default:
        break;
    }
    return patches;
  }

  const minX = Math.min(...targets.map((l) => l.x));
  const maxX = Math.max(...targets.map((l) => l.x + l.width));
  const minY = Math.min(...targets.map((l) => l.y));
  const maxY = Math.max(...targets.map((l) => l.y + l.height));
  const midX = (minX + maxX) / 2;
  const midY = (minY + maxY) / 2;

  if (action === 'dist-h' && targets.length >= 3) {
    const sorted = [...targets].sort((a, b) => a.x - b.x);
    const totalW = sorted.reduce((acc, l) => acc + l.width, 0);
    const gap = (maxX - minX - totalW) / (sorted.length - 1);
    let cursorX = minX;
    for (const l of sorted) {
      patches.set(l.id, { x: Math.round(cursorX) });
      cursorX += l.width + gap;
    }
    return patches;
  }

  if (action === 'dist-v' && targets.length >= 3) {
    const sorted = [...targets].sort((a, b) => a.y - b.y);
    const totalH = sorted.reduce((acc, l) => acc + l.height, 0);
    const gap = (maxY - minY - totalH) / (sorted.length - 1);
    let cursorY = minY;
    for (const l of sorted) {
      patches.set(l.id, { y: Math.round(cursorY) });
      cursorY += l.height + gap;
    }
    return patches;
  }

  for (const l of targets) {
    switch (action) {
      case 'left':
        patches.set(l.id, { x: Math.round(minX) });
        break;
      case 'center-h':
        patches.set(l.id, { x: Math.round(midX - l.width / 2) });
        break;
      case 'right':
        patches.set(l.id, { x: Math.round(maxX - l.width) });
        break;
      case 'top':
        patches.set(l.id, { y: Math.round(minY) });
        break;
      case 'center-v':
        patches.set(l.id, { y: Math.round(midY - l.height / 2) });
        break;
      case 'bottom':
        patches.set(l.id, { y: Math.round(maxY - l.height) });
        break;
    }
  }
  return patches;
}

export interface SnapGuideLine {
  orientation: 'v' | 'h';
  position: number;
  start: number;
  end: number;
  kind: 'canvas' | 'layer' | 'thirds' | 'grid';
  label?: 'Center' | 'Edge' | 'Margin' | 'Thirds' | 'Grid' | 'Equal';
  /** Cross-axis coordinates where participating layer edges/centers touch this guide. */
  anchors?: number[];
}

export interface GapIndicator {
  orientation: 'h' | 'v';
  from: number;
  to: number;
  cross: number;
  distance: number;
  /** Distinguish layer-to-layer gaps, canvas boundary margins, and equal-spacing highlights. */
  kind: 'layer' | 'canvas' | 'equal';
  /** Present when measuring to a canvas boundary. */
  edge?: 'left' | 'right' | 'top' | 'bottom';
}

export interface SmartSnapOptions {
  snapToGrid?: boolean;
  gridSize?: number;
  showThirds?: boolean;
}

export interface RectBox {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface SmartSnapResult {
  x: number;
  y: number;
  guides: SnapGuideLine[];
  gaps: GapIndicator[];
  /** Visual bounding boxes of sibling layers currently aligned with an active snap guide. */
  alignedBoxes: RectBox[];
}

/**
 * Skips invisible layers, overlay textures, unclipped full-canvas seamless patterns,
 * and unclipped full-canvas background images so they never pollute snap lines or
 * hide real canvas margin distance badges.
 */
export function isSnapIgnoredLayer(
  layer: CanvasLayer,
  canvasW: number,
  canvasH: number
): boolean {
  if (!layer.visible || isTextureLayer(layer)) return true;
  if (layer.type === 'image' && !layer.clipMaskId) {
    const coversCanvas =
      layer.x <= 4 &&
      layer.y <= 4 &&
      layer.x + layer.width >= canvasW - 4 &&
      layer.y + layer.height >= canvasH - 4;
    if (coversCanvas) return true;
  }
  return false;
}

/**
 * Computes the accurate axis-aligned bounding box (AABB) of a layer in canvas space,
 * matching Konva's rotation pivot convention (center for circle/ellipse, top-left for others).
 */
export function getLayerSnapBox(
  layer: CanvasLayer,
  overrideX?: number,
  overrideY?: number
): RectBox {
  const x = overrideX ?? layer.x;
  const y = overrideY ?? layer.y;
  const w = Math.max(0, layer.width);
  const h = Math.max(0, layer.height);
  const rot = layer.rotation || 0;

  if (Math.abs(rot % 360) < 0.01) {
    return { x, y, width: w, height: h };
  }

  const rad = (rot * Math.PI) / 180;
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);

  if (layer.type === 'circle') {
    const cx = x + w / 2;
    const cy = y + h / 2;
    const rx = w / 2;
    const ry = h / 2;
    const halfW = Math.hypot(rx * cos, ry * sin);
    const halfH = Math.hypot(rx * sin, ry * cos);
    return { x: cx - halfW, y: cy - halfH, width: halfW * 2, height: halfH * 2 };
  }

  // Konva rotates rect/text/image/path/icon layers around their top-left (x, y) origin.
  const corners = [
    { px: 0, py: 0 },
    { px: w, py: 0 },
    { px: w, py: h },
    { px: 0, py: h },
  ];
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const c of corners) {
    const rx = x + c.px * cos - c.py * sin;
    const ry = y + c.px * sin + c.py * cos;
    if (rx < minX) minX = rx;
    if (ry < minY) minY = ry;
    if (rx > maxX) maxX = rx;
    if (ry > maxY) maxY = ry;
  }
  return { x: minX, y: minY, width: maxX - minX, height: maxY - minY };
}

/**
 * Formats a compact, human-readable alignment snap badge summary for the live drag HUD.
 */
export function getSnapFeedbackLabel(
  guides: SnapGuideLine[],
  gaps: GapIndicator[],
  bypassed = false
): string | null {
  if (bypassed) return 'Alt · Free';
  const tokens: string[] = [];
  for (const g of guides) {
    if (g.label && !tokens.includes(g.label)) {
      tokens.push(g.label);
    }
  }
  const eqGap = gaps.find((g) => g.kind === 'equal');
  if (eqGap) {
    const eqToken = `Equal ${eqGap.distance}px`;
    if (!tokens.includes(eqToken)) tokens.push(eqToken);
  }
  if (tokens.length === 0) return null;
  return tokens.slice(0, 2).join(' · ');
}

export interface DragDistanceSide {
  distance: number;
  kind: GapIndicator['kind'];
}

export interface DragDistanceTelemetry {
  x: number;
  y: number;
  width: number;
  height: number;
  left: DragDistanceSide | null;
  right: DragDistanceSide | null;
  top: DragDistanceSide | null;
  bottom: DragDistanceSide | null;
  snapLabel: string | null;
  bypassed: boolean;
}

/**
 * Classifies live gap measurements into left/right/top/bottom pixel readouts relative
 * to the dragged box for compact display above the canvas stage.
 */
export function buildDragDistanceTelemetry(
  box: RectBox,
  gaps: GapIndicator[],
  guides: SnapGuideLine[],
  bypassed = false
): DragDistanceTelemetry {
  let left: DragDistanceSide | null = null;
  let right: DragDistanceSide | null = null;
  let top: DragDistanceSide | null = null;
  let bottom: DragDistanceSide | null = null;

  for (const g of gaps) {
    if (g.orientation === 'h') {
      if (g.edge === 'left' || g.to <= box.x + 1.5) {
        if (!left || g.distance < left.distance) left = { distance: g.distance, kind: g.kind };
      } else if (g.edge === 'right' || g.from >= box.x + box.width - 1.5) {
        if (!right || g.distance < right.distance) right = { distance: g.distance, kind: g.kind };
      }
    } else {
      if (g.edge === 'top' || g.to <= box.y + 1.5) {
        if (!top || g.distance < top.distance) top = { distance: g.distance, kind: g.kind };
      } else if (g.edge === 'bottom' || g.from >= box.y + box.height - 1.5) {
        if (!bottom || g.distance < bottom.distance) bottom = { distance: g.distance, kind: g.kind };
      }
    }
  }

  return {
    x: Math.round(box.x),
    y: Math.round(box.y),
    width: Math.round(box.width),
    height: Math.round(box.height),
    left,
    right,
    top,
    bottom,
    snapLabel: getSnapFeedbackLabel(guides, gaps, bypassed),
    bypassed,
  };
}

function dedupeNumbers(values: number[], tol = 1): number[] {
  const sorted = [...values].sort((a, b) => a - b);
  const out: number[] = [];
  for (const v of sorted) {
    if (out.length === 0 || Math.abs(v - out[out.length - 1]) > tol) {
      out.push(v);
    }
  }
  return out;
}

/**
 * Computes live distance indicators (in px) from a moving box to the nearest
 * overlapping layer on each cardinal side, falling back to the canvas boundary
 * when no layer lies between the box and that edge.
 * Marks opposing gaps as `kind: 'equal'` when their distances match within 1px.
 */
export function computeLiveDistanceBadges(
  box: RectBox,
  others: CanvasLayer[],
  canvasW: number,
  canvasH: number
): GapIndicator[] {
  const bL = box.x;
  const bR = box.x + box.width;
  const bT = box.y;
  const bB = box.y + box.height;
  const bCX = bL + box.width / 2;
  const bCY = bT + box.height / 2;

  let nearestLeft: GapIndicator | null = null;
  let nearestRight: GapIndicator | null = null;
  let nearestTop: GapIndicator | null = null;
  let nearestBottom: GapIndicator | null = null;

  for (const o of others) {
    if (isSnapIgnoredLayer(o, canvasW, canvasH)) continue;
    const ob = getLayerSnapBox(o);
    const oL = ob.x;
    const oR = ob.x + ob.width;
    const oT = ob.y;
    const oB = ob.y + ob.height;

    const vOverlap = bT < oB && bB > oT;
    if (vOverlap) {
      const crossY = (Math.max(bT, oT) + Math.min(bB, oB)) / 2;
      if (oR <= bL) {
        const d = Math.round(bL - oR);
        if (d >= 2 && (!nearestLeft || d < nearestLeft.distance)) {
          nearestLeft = { orientation: 'h', from: oR, to: bL, cross: crossY, distance: d, kind: 'layer' };
        }
      } else if (oL >= bR) {
        const d = Math.round(oL - bR);
        if (d >= 2 && (!nearestRight || d < nearestRight.distance)) {
          nearestRight = { orientation: 'h', from: bR, to: oL, cross: crossY, distance: d, kind: 'layer' };
        }
      }
    }

    const hOverlap = bL < oR && bR > oL;
    if (hOverlap) {
      const crossX = (Math.max(bL, oL) + Math.min(bR, oR)) / 2;
      if (oB <= bT) {
        const d = Math.round(bT - oB);
        if (d >= 2 && (!nearestTop || d < nearestTop.distance)) {
          nearestTop = { orientation: 'v', from: oB, to: bT, cross: crossX, distance: d, kind: 'layer' };
        }
      } else if (oT >= bB) {
        const d = Math.round(oT - bB);
        if (d >= 2 && (!nearestBottom || d < nearestBottom.distance)) {
          nearestBottom = { orientation: 'v', from: bB, to: oT, cross: crossX, distance: d, kind: 'layer' };
        }
      }
    }
  }

  // Fallback to canvas boundaries when no overlapping layer sits on that side
  const clampedCrossY = Math.max(12, Math.min(canvasH - 12, bCY));
  const clampedCrossX = Math.max(12, Math.min(canvasW - 12, bCX));

  if (!nearestLeft && bL >= 2 && bL < canvasW) {
    nearestLeft = {
      orientation: 'h',
      from: 0,
      to: bL,
      cross: clampedCrossY,
      distance: Math.round(bL),
      kind: 'canvas',
      edge: 'left',
    };
  }
  if (!nearestRight && canvasW - bR >= 2 && bR > 0) {
    nearestRight = {
      orientation: 'h',
      from: bR,
      to: canvasW,
      cross: clampedCrossY,
      distance: Math.round(canvasW - bR),
      kind: 'canvas',
      edge: 'right',
    };
  }
  if (!nearestTop && bT >= 2 && bT < canvasH) {
    nearestTop = {
      orientation: 'v',
      from: 0,
      to: bT,
      cross: clampedCrossX,
      distance: Math.round(bT),
      kind: 'canvas',
      edge: 'top',
    };
  }
  if (!nearestBottom && canvasH - bB >= 2 && bB > 0) {
    nearestBottom = {
      orientation: 'v',
      from: bB,
      to: canvasH,
      cross: clampedCrossX,
      distance: Math.round(canvasH - bB),
      kind: 'canvas',
      edge: 'bottom',
    };
  }

  const gaps: GapIndicator[] = [];

  // Highlight matching opposing pairs (equal layer spacing or centered canvas margins)
  if (
    nearestLeft &&
    nearestRight &&
    nearestLeft.kind === nearestRight.kind &&
    Math.abs(nearestLeft.distance - nearestRight.distance) <= 1
  ) {
    gaps.push(
      { ...nearestLeft, kind: 'equal' },
      { ...nearestRight, kind: 'equal' }
    );
  } else {
    if (nearestLeft) gaps.push(nearestLeft);
    if (nearestRight) gaps.push(nearestRight);
  }

  if (
    nearestTop &&
    nearestBottom &&
    nearestTop.kind === nearestBottom.kind &&
    Math.abs(nearestTop.distance - nearestBottom.distance) <= 1
  ) {
    gaps.push(
      { ...nearestTop, kind: 'equal' },
      { ...nearestBottom, kind: 'equal' }
    );
  } else {
    if (nearestTop) gaps.push(nearestTop);
    if (nearestBottom) gaps.push(nearestBottom);
  }

  return gaps;
}

export function computeSmartSnap(
  movingBox: RectBox,
  others: CanvasLayer[],
  canvasW: number,
  canvasH: number,
  threshold: number,
  options: SmartSnapOptions = {}
): SmartSnapResult {
  const marginX = Math.round(canvasW * 0.06);
  const marginY = Math.round(canvasH * 0.06);

  type TargetEntry = {
    value: number;
    kind: SnapGuideLine['kind'];
    start: number;
    end: number;
    label?: SnapGuideLine['label'];
  };

  const vTargets: TargetEntry[] = [
    { value: 0, kind: 'canvas', start: 0, end: canvasH, label: 'Edge' },
    { value: marginX, kind: 'canvas', start: 0, end: canvasH, label: 'Margin' },
    { value: canvasW / 2, kind: 'canvas', start: 0, end: canvasH, label: 'Center' },
    { value: canvasW - marginX, kind: 'canvas', start: 0, end: canvasH, label: 'Margin' },
    { value: canvasW, kind: 'canvas', start: 0, end: canvasH, label: 'Edge' },
  ];

  const hTargets: TargetEntry[] = [
    { value: 0, kind: 'canvas', start: 0, end: canvasW, label: 'Edge' },
    { value: marginY, kind: 'canvas', start: 0, end: canvasW, label: 'Margin' },
    { value: canvasH / 2, kind: 'canvas', start: 0, end: canvasW, label: 'Center' },
    { value: canvasH - marginY, kind: 'canvas', start: 0, end: canvasW, label: 'Margin' },
    { value: canvasH, kind: 'canvas', start: 0, end: canvasW, label: 'Edge' },
  ];

  if (options.showThirds) {
    vTargets.push(
      { value: Math.round(canvasW / 3), kind: 'thirds', start: 0, end: canvasH, label: 'Thirds' },
      { value: Math.round((canvasW * 2) / 3), kind: 'thirds', start: 0, end: canvasH, label: 'Thirds' }
    );
    hTargets.push(
      { value: Math.round(canvasH / 3), kind: 'thirds', start: 0, end: canvasW, label: 'Thirds' },
      { value: Math.round((canvasH * 2) / 3), kind: 'thirds', start: 0, end: canvasW, label: 'Thirds' }
    );
  }

  const otherEntries: Array<{ layer: CanvasLayer; box: RectBox }> = [];
  for (const o of others) {
    if (isSnapIgnoredLayer(o, canvasW, canvasH)) continue;
    const box = getLayerSnapBox(o);
    otherEntries.push({ layer: o, box });
    vTargets.push(
      { value: box.x, kind: 'layer', start: box.y, end: box.y + box.height, label: 'Edge' },
      { value: box.x + box.width / 2, kind: 'layer', start: box.y, end: box.y + box.height, label: 'Center' },
      { value: box.x + box.width, kind: 'layer', start: box.y, end: box.y + box.height, label: 'Edge' }
    );
    hTargets.push(
      { value: box.y, kind: 'layer', start: box.x, end: box.x + box.width, label: 'Edge' },
      { value: box.y + box.height / 2, kind: 'layer', start: box.x, end: box.x + box.width, label: 'Center' },
      { value: box.y + box.height, kind: 'layer', start: box.x, end: box.x + box.width, label: 'Edge' }
    );
  }

  let bestDx = threshold + 1;
  let snapV: SnapGuideLine | null = null;
  let snappedX = movingBox.x;

  const myXs = [
    { offset: 0, pos: movingBox.x, isCenter: false },
    { offset: movingBox.width / 2, pos: movingBox.x + movingBox.width / 2, isCenter: true },
    { offset: movingBox.width, pos: movingBox.x + movingBox.width, isCenter: false },
  ];

  for (const my of myXs) {
    for (const t of vTargets) {
      const dist = Math.abs(my.pos - t.value);
      if (dist <= threshold && dist < bestDx) {
        bestDx = dist;
        snappedX = t.value - my.offset;
        snapV = {
          orientation: 'v',
          position: t.value,
          start: t.kind === 'layer' ? Math.min(t.start, movingBox.y) : 0,
          end: t.kind === 'layer' ? Math.max(t.end, movingBox.y + movingBox.height) : canvasH,
          kind: t.kind,
          label:
            t.kind === 'canvas' || t.kind === 'thirds'
              ? t.label
              : my.isCenter || t.label === 'Center'
                ? 'Center'
                : t.label,
        };
      }
    }
  }

  let bestDy = threshold + 1;
  let snapH: SnapGuideLine | null = null;
  let snappedY = movingBox.y;

  const myYs = [
    { offset: 0, pos: movingBox.y, isCenter: false },
    { offset: movingBox.height / 2, pos: movingBox.y + movingBox.height / 2, isCenter: true },
    { offset: movingBox.height, pos: movingBox.y + movingBox.height, isCenter: false },
  ];

  for (const my of myYs) {
    for (const t of hTargets) {
      const dist = Math.abs(my.pos - t.value);
      if (dist <= threshold && dist < bestDy) {
        bestDy = dist;
        snappedY = t.value - my.offset;
        snapH = {
          orientation: 'h',
          position: t.value,
          start: t.kind === 'layer' ? Math.min(t.start, movingBox.x) : 0,
          end: t.kind === 'layer' ? Math.max(t.end, movingBox.x + movingBox.width) : canvasW,
          kind: t.kind,
          label:
            t.kind === 'canvas' || t.kind === 'thirds'
              ? t.label
              : my.isCenter || t.label === 'Center'
                ? 'Center'
                : t.label,
        };
      }
    }
  }

  // Equal-spacing snap: (1) centered between two opposing overlapping neighbors, and
  // (2) matching the existing gap between an adjacent overlapping pair (3rd-item distribution).
  const pairEqualGaps: GapIndicator[] = [];
  let eqLeft: number | null = null;
  let eqRight: number | null = null;
  let eqTop: number | null = null;
  let eqBottom: number | null = null;
  const hOverlapBoxes: RectBox[] = [];
  const vOverlapBoxes: RectBox[] = [];

  for (const { box: ob } of otherEntries) {
    if (movingBox.y < ob.y + ob.height && movingBox.y + movingBox.height > ob.y) {
      hOverlapBoxes.push(ob);
      if (ob.x + ob.width <= movingBox.x) {
        if (eqLeft === null || ob.x + ob.width > eqLeft) eqLeft = ob.x + ob.width;
      } else if (ob.x >= movingBox.x + movingBox.width) {
        if (eqRight === null || ob.x < eqRight) eqRight = ob.x;
      }
    }
    if (movingBox.x < ob.x + ob.width && movingBox.x + movingBox.width > ob.x) {
      vOverlapBoxes.push(ob);
      if (ob.y + ob.height <= movingBox.y) {
        if (eqTop === null || ob.y + ob.height > eqTop) eqTop = ob.y + ob.height;
      } else if (ob.y >= movingBox.y + movingBox.height) {
        if (eqBottom === null || ob.y < eqBottom) eqBottom = ob.y;
      }
    }
  }

  if (eqLeft !== null && eqRight !== null) {
    const midX = (eqLeft + eqRight - movingBox.width) / 2;
    const dMidX = Math.abs(movingBox.x - midX);
    if (eqRight - eqLeft > movingBox.width + 4 && dMidX <= threshold && dMidX < bestDx) {
      snappedX = Math.round(midX);
      snapV = null;
      bestDx = dMidX;
    }
  }

  // Adjacent horizontal pair spacing match (A -> B -> moving or moving -> A -> B)
  let bestPairHGaps: GapIndicator[] | null = null;
  if (hOverlapBoxes.length >= 2) {
    const sorted = [...hOverlapBoxes].sort((a, b) => a.x - b.x);
    for (let i = 0; i < sorted.length - 1; i++) {
      const a = sorted[i];
      const b = sorted[i + 1];
      const aRight = a.x + a.width;
      const gapAB = b.x - aRight;
      if (gapAB < 4) continue;
      const roundedGap = Math.round(gapAB);

      // Candidate 1: place moving box to the RIGHT of B
      const candRightX = b.x + b.width + gapAB;
      const dRight = Math.abs(movingBox.x - candRightX);
      if (dRight <= threshold && dRight < bestDx) {
        bestDx = dRight;
        snappedX = Math.round(candRightX);
        snapV = null;
        const crossAB =
          (Math.max(a.y, b.y) + Math.min(a.y + a.height, b.y + b.height)) / 2;
        const crossBM =
          (Math.max(b.y, movingBox.y) +
            Math.min(b.y + b.height, movingBox.y + movingBox.height)) /
          2;
        bestPairHGaps = [
          {
            orientation: 'h',
            from: aRight,
            to: b.x,
            cross: crossAB,
            distance: roundedGap,
            kind: 'equal',
          },
          {
            orientation: 'h',
            from: b.x + b.width,
            to: snappedX,
            cross: crossBM,
            distance: roundedGap,
            kind: 'equal',
          },
        ];
      }

      // Candidate 2: place moving box to the LEFT of A
      const candLeftX = a.x - gapAB - movingBox.width;
      const dLeft = Math.abs(movingBox.x - candLeftX);
      if (dLeft <= threshold && dLeft < bestDx) {
        bestDx = dLeft;
        snappedX = Math.round(candLeftX);
        snapV = null;
        const crossAB =
          (Math.max(a.y, b.y) + Math.min(a.y + a.height, b.y + b.height)) / 2;
        const crossMA =
          (Math.max(movingBox.y, a.y) +
            Math.min(movingBox.y + movingBox.height, a.y + a.height)) /
          2;
        bestPairHGaps = [
          {
            orientation: 'h',
            from: snappedX + movingBox.width,
            to: a.x,
            cross: crossMA,
            distance: roundedGap,
            kind: 'equal',
          },
          {
            orientation: 'h',
            from: aRight,
            to: b.x,
            cross: crossAB,
            distance: roundedGap,
            kind: 'equal',
          },
        ];
      }
    }
  }
  if (bestPairHGaps) pairEqualGaps.push(...bestPairHGaps);

  if (eqTop !== null && eqBottom !== null) {
    const midY = (eqTop + eqBottom - movingBox.height) / 2;
    const dMidY = Math.abs(movingBox.y - midY);
    if (eqBottom - eqTop > movingBox.height + 4 && dMidY <= threshold && dMidY < bestDy) {
      snappedY = Math.round(midY);
      snapH = null;
      bestDy = dMidY;
    }
  }

  // Adjacent vertical pair spacing match (A -> B -> moving or moving -> A -> B)
  let bestPairVGaps: GapIndicator[] | null = null;
  if (vOverlapBoxes.length >= 2) {
    const sorted = [...vOverlapBoxes].sort((a, b) => a.y - b.y);
    for (let i = 0; i < sorted.length - 1; i++) {
      const a = sorted[i];
      const b = sorted[i + 1];
      const aBottom = a.y + a.height;
      const gapAB = b.y - aBottom;
      if (gapAB < 4) continue;
      const roundedGap = Math.round(gapAB);

      // Candidate 1: place moving box BELOW B
      const candBottomY = b.y + b.height + gapAB;
      const dBottom = Math.abs(movingBox.y - candBottomY);
      if (dBottom <= threshold && dBottom < bestDy) {
        bestDy = dBottom;
        snappedY = Math.round(candBottomY);
        snapH = null;
        const crossAB =
          (Math.max(a.x, b.x) + Math.min(a.x + a.width, b.x + b.width)) / 2;
        const crossBM =
          (Math.max(b.x, movingBox.x) +
            Math.min(b.x + b.width, movingBox.x + movingBox.width)) /
          2;
        bestPairVGaps = [
          {
            orientation: 'v',
            from: aBottom,
            to: b.y,
            cross: crossAB,
            distance: roundedGap,
            kind: 'equal',
          },
          {
            orientation: 'v',
            from: b.y + b.height,
            to: snappedY,
            cross: crossBM,
            distance: roundedGap,
            kind: 'equal',
          },
        ];
      }

      // Candidate 2: place moving box ABOVE A
      const candTopY = a.y - gapAB - movingBox.height;
      const dTop = Math.abs(movingBox.y - candTopY);
      if (dTop <= threshold && dTop < bestDy) {
        bestDy = dTop;
        snappedY = Math.round(candTopY);
        snapH = null;
        const crossAB =
          (Math.max(a.x, b.x) + Math.min(a.x + a.width, b.x + b.width)) / 2;
        const crossMA =
          (Math.max(movingBox.x, a.x) +
            Math.min(movingBox.x + movingBox.width, a.x + a.width)) /
          2;
        bestPairVGaps = [
          {
            orientation: 'v',
            from: snappedY + movingBox.height,
            to: a.y,
            cross: crossMA,
            distance: roundedGap,
            kind: 'equal',
          },
          {
            orientation: 'v',
            from: aBottom,
            to: b.y,
            cross: crossAB,
            distance: roundedGap,
            kind: 'equal',
          },
        ];
      }
    }
  }
  if (bestPairVGaps) pairEqualGaps.push(...bestPairVGaps);

  // Grid snapping fallback when no stronger edge/layer/equal guide snapped
  const gridStep = Math.max(8, options.gridSize || 40);
  if (options.snapToGrid) {
    if (!snapV && bestDx > threshold) {
      const gX = Math.round(snappedX / gridStep) * gridStep;
      if (Math.abs(gX - snappedX) <= Math.min(threshold * 1.4, gridStep / 2)) {
        snappedX = gX;
        snapV = {
          orientation: 'v',
          position: gX,
          start: 0,
          end: canvasH,
          kind: 'grid',
          label: 'Grid',
        };
      }
    }
    if (!snapH && bestDy > threshold) {
      const gY = Math.round(snappedY / gridStep) * gridStep;
      if (Math.abs(gY - snappedY) <= Math.min(threshold * 1.4, gridStep / 2)) {
        snappedY = gY;
        snapH = {
          orientation: 'h',
          position: gY,
          start: 0,
          end: canvasW,
          kind: 'grid',
          label: 'Grid',
        };
      }
    }
  }

  const finalBox: RectBox = {
    x: snappedX,
    y: snappedY,
    width: movingBox.width,
    height: movingBox.height,
  };

  // Multi-layer guide aggregation: span the guide across EVERY sibling layer matching
  // the snapped coordinate and record anchor dots + target outlines for visual feedback.
  const alignedSet = new Set<string>();
  const alignedBoxes: RectBox[] = [];
  const registerAligned = (id: string, box: RectBox) => {
    if (alignedSet.has(id)) return;
    alignedSet.add(id);
    alignedBoxes.push(box);
  };

  if (snapV && (snapV.kind === 'layer' || snapV.kind === 'canvas')) {
    const pos = snapV.position;
    let spanStart = snapV.kind === 'layer' ? finalBox.y : 0;
    let spanEnd = snapV.kind === 'layer' ? finalBox.y + finalBox.height : canvasH;
    const anchors: number[] = [];
    if (snapV.kind === 'layer') {
      anchors.push(finalBox.y, finalBox.y + finalBox.height);
    }
    for (const { layer, box: ob } of otherEntries) {
      const matchesX =
        Math.abs(ob.x - pos) <= 0.6 ||
        Math.abs(ob.x + ob.width / 2 - pos) <= 0.6 ||
        Math.abs(ob.x + ob.width - pos) <= 0.6;
      if (matchesX) {
        if (snapV.kind === 'layer') {
          spanStart = Math.min(spanStart, ob.y);
          spanEnd = Math.max(spanEnd, ob.y + ob.height);
        }
        anchors.push(ob.y, ob.y + ob.height);
        registerAligned(layer.id, ob);
      }
    }
    snapV.start = spanStart;
    snapV.end = spanEnd;
    if (anchors.length > 0) {
      snapV.anchors = dedupeNumbers(anchors);
    }
  }

  if (snapH && (snapH.kind === 'layer' || snapH.kind === 'canvas')) {
    const pos = snapH.position;
    let spanStart = snapH.kind === 'layer' ? finalBox.x : 0;
    let spanEnd = snapH.kind === 'layer' ? finalBox.x + finalBox.width : canvasW;
    const anchors: number[] = [];
    if (snapH.kind === 'layer') {
      anchors.push(finalBox.x, finalBox.x + finalBox.width);
    }
    for (const { layer, box: ob } of otherEntries) {
      const matchesY =
        Math.abs(ob.y - pos) <= 0.6 ||
        Math.abs(ob.y + ob.height / 2 - pos) <= 0.6 ||
        Math.abs(ob.y + ob.height - pos) <= 0.6;
      if (matchesY) {
        if (snapH.kind === 'layer') {
          spanStart = Math.min(spanStart, ob.x);
          spanEnd = Math.max(spanEnd, ob.x + ob.width);
        }
        anchors.push(ob.x, ob.x + ob.width);
        registerAligned(layer.id, ob);
      }
    }
    snapH.start = spanStart;
    snapH.end = spanEnd;
    if (anchors.length > 0) {
      snapH.anchors = dedupeNumbers(anchors);
    }
  }

  const guides: SnapGuideLine[] = [];
  if (snapV) guides.push(snapV);
  if (snapH) guides.push(snapH);

  const liveGaps = computeLiveDistanceBadges(finalBox, others, canvasW, canvasH);
  const gaps: GapIndicator[] = [...liveGaps];

  // Merge adjacent pair equal-spacing badges without duplicating identical segments
  for (const pg of pairEqualGaps) {
    const dupIdx = gaps.findIndex(
      (g) =>
        g.orientation === pg.orientation &&
        Math.abs(g.from - pg.from) <= 2 &&
        Math.abs(g.to - pg.to) <= 2
    );
    if (dupIdx >= 0) {
      gaps[dupIdx] = { ...gaps[dupIdx], kind: 'equal', distance: pg.distance };
    } else {
      gaps.push(pg);
    }
  }

  return { x: snappedX, y: snappedY, guides, gaps, alignedBoxes };
}
