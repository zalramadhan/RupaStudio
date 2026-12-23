import type { TextTransformConfig, TextWarpStyle } from '../types/editor';

export const TEXT_WARP_PRESETS: Array<{
  id: TextWarpStyle;
  label: string;
}> = [
  { id: 'none', label: 'None' },
  { id: 'arc', label: 'Arc' },
  { id: 'wave', label: 'Wave' },
  { id: 'flag', label: 'Flag' },
  { id: 'bulge', label: 'Bulge' },
  { id: 'rise', label: 'Rise' },
  { id: 'fisheye', label: 'Fisheye' },
];

export const ZERO_PERSPECTIVE_CORNERS: [
  [number, number],
  [number, number],
  [number, number],
  [number, number],
] = [
  [0, 0],
  [0, 0],
  [0, 0],
  [0, 0],
];

export const DEFAULT_TEXT_TRANSFORM: TextTransformConfig = {
  skewX: 0,
  skewY: 0,
  warpStyle: 'none',
  warpAmount: 0,
  perspectiveCorners: [
    [0, 0],
    [0, 0],
    [0, 0],
    [0, 0],
  ],
};

export function normalizeTextTransform(
  cfg?: TextTransformConfig | null
): TextTransformConfig {
  const c = cfg?.perspectiveCorners;
  const corners: [
    [number, number],
    [number, number],
    [number, number],
    [number, number],
  ] =
    c && c.length === 4
      ? [
          [clampCorner(c[0][0]), clampCorner(c[0][1])],
          [clampCorner(c[1][0]), clampCorner(c[1][1])],
          [clampCorner(c[2][0]), clampCorner(c[2][1])],
          [clampCorner(c[3][0]), clampCorner(c[3][1])],
        ]
      : [
          [0, 0],
          [0, 0],
          [0, 0],
          [0, 0],
        ];
  return {
    skewX: Math.max(-45, Math.min(45, cfg?.skewX ?? 0)),
    skewY: Math.max(-45, Math.min(45, cfg?.skewY ?? 0)),
    warpStyle: cfg?.warpStyle ?? 'none',
    warpAmount: Math.max(-100, Math.min(100, cfg?.warpAmount ?? 0)),
    perspectiveCorners: corners,
  };
}

function clampCorner(v: number): number {
  if (!Number.isFinite(v)) return 0;
  return Math.max(-0.55, Math.min(0.55, v));
}

export function isPerspectiveActive(cfg?: TextTransformConfig | null): boolean {
  const c = cfg?.perspectiveCorners;
  if (!c || c.length !== 4) return false;
  return c.some(([dx, dy]) => Math.abs(dx) > 0.002 || Math.abs(dy) > 0.002);
}

export function isTextTransformActive(cfg?: TextTransformConfig | null): boolean {
  if (!cfg) return false;
  return (
    Math.abs(cfg.skewX || 0) > 0.25 ||
    Math.abs(cfg.skewY || 0) > 0.25 ||
    (cfg.warpStyle !== 'none' && Math.abs(cfg.warpAmount || 0) > 0.5) ||
    isPerspectiveActive(cfg)
  );
}

export interface TransformedComposite {
  canvas: HTMLCanvasElement;
  offsetX: number;
  offsetY: number;
  width: number;
  height: number;
}

/**
 * Draw a textured triangle using an affine 2D transform with slight edge expansion
 * to prevent hairline antialiasing seams between mesh quads.
 */
function drawTexturedTriangle(
  ctx: CanvasRenderingContext2D,
  img: HTMLCanvasElement,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  u0: number,
  v0: number,
  u1: number,
  v1: number,
  u2: number,
  v2: number
) {
  const denom = (u1 - u0) * (v2 - v0) - (u2 - u0) * (v1 - v0);
  if (Math.abs(denom) < 1e-4) return;

  // Slightly expand clip triangle away from centroid to eliminate sub-pixel seams
  const cx = (x0 + x1 + x2) / 3;
  const cy = (y0 + y1 + y2) / 3;
  const expand = (px: number, py: number) => {
    const dx = px - cx;
    const dy = py - cy;
    const len = Math.hypot(dx, dy) || 1;
    return [px + (dx / len) * 0.55, py + (dy / len) * 0.55] as const;
  };
  const [ex0, ey0] = expand(x0, y0);
  const [ex1, ey1] = expand(x1, y1);
  const [ex2, ey2] = expand(x2, y2);

  ctx.save();
  ctx.beginPath();
  ctx.moveTo(ex0, ey0);
  ctx.lineTo(ex1, ey1);
  ctx.lineTo(ex2, ey2);
  ctx.closePath();
  ctx.clip();

  const a = ((x1 - x0) * (v2 - v0) - (x2 - x0) * (v1 - v0)) / denom;
  const b = ((y1 - y0) * (v2 - v0) - (y2 - y0) * (v1 - v0)) / denom;
  const c = ((u1 - u0) * (x2 - x0) - (u2 - u0) * (x1 - x0)) / denom;
  const d = ((u1 - u0) * (y2 - y0) - (u2 - u0) * (y1 - y0)) / denom;
  const e = x0 - a * u0 - c * v0;
  const f = y0 - b * u0 - d * v0;

  ctx.transform(a, b, c, d, e, f);
  ctx.drawImage(img, 0, 0);
  ctx.restore();
}

/**
 * Evaluate warp displacement at normalized (nx, ny) inside [0..1] x [0..1].
 * Returns destination point in canvas pixel space (before final padding offset).
 */
function warpPoint(
  u: number,
  v: number,
  style: TextWarpStyle,
  amountNorm: number,
  boxW: number,
  boxH: number
): [number, number] {
  // nx in [-1..1], ny in [-1..1]
  const nx = u * 2 - 1;
  const ny = v * 2 - 1;
  let dx = 0;
  let dy = 0;

  if (style === 'arc') {
    // Classic arch bend
    dy = -amountNorm * boxH * 0.58 * (1 - nx * nx);
  } else if (style === 'wave') {
    dy = amountNorm * boxH * 0.34 * Math.sin(nx * Math.PI);
  } else if (style === 'flag') {
    dy = amountNorm * boxH * 0.36 * Math.sin((u - 0.15) * Math.PI * 1.9);
  } else if (style === 'bulge') {
    const belly = 1 - nx * nx;
    dy = amountNorm * boxH * 0.42 * ny * belly;
  } else if (style === 'rise') {
    dy = -amountNorm * boxH * 0.48 * u;
  } else if (style === 'fisheye') {
    const r2 = nx * nx + ny * ny;
    const inflate = 1 + amountNorm * 0.32 * (1 - Math.min(1.4, r2) / 1.4);
    dx = (nx * inflate - nx) * (boxW * 0.5);
    dy = (ny * inflate - ny) * (boxH * 0.5);
  }

  return [u * boxW + dx, v * boxH + dy];
}

/**
 * Apply non-destructive Warp -> Skew -> 4-Corner Perspective distortion to a rendered text canvas.
 * Preserves sharp typography and full alpha transparency for preview & export.
 */
export function applyTextTransformToCanvas(
  source: HTMLCanvasElement,
  input: TransformedComposite,
  rawConfig: TextTransformConfig
): TransformedComposite {
  if (!isTextTransformActive(rawConfig)) {
    return {
      canvas: source,
      offsetX: input.offsetX,
      offsetY: input.offsetY,
      width: input.width,
      height: input.height,
    };
  }

  const cfg = normalizeTextTransform(rawConfig);
  const srcW = source.width;
  const srcH = source.height;
  if (srcW < 4 || srcH < 4) {
    return {
      canvas: source,
      offsetX: input.offsetX,
      offsetY: input.offsetY,
      width: input.width,
      height: input.height,
    };
  }

  // Build destination grid mapping normalized [0..1] source coords to transformed local coords
  const COLS = cfg.warpStyle !== 'none' || isPerspectiveActive(cfg) ? 14 : 2;
  const ROWS = cfg.warpStyle !== 'none' || isPerspectiveActive(cfg) ? 10 : 2;

  const amountNorm = cfg.warpAmount / 100;
  const tanX = Math.tan((cfg.skewX * Math.PI) / 180);
  const tanY = Math.tan((cfg.skewY * Math.PI) / 180);
  const corners = cfg.perspectiveCorners || ZERO_PERSPECTIVE_CORNERS;

  const cx = srcW / 2;
  const cy = srcH / 2;

  // Map a source pixel (u, v) in [0..1] -> transformed pixel coords relative to source origin
  const mapPoint = (u: number, v: number): [number, number] => {
    // 1. Warp curve
    let [px, py] =
      cfg.warpStyle !== 'none' && Math.abs(amountNorm) > 0.005
        ? warpPoint(u, v, cfg.warpStyle, amountNorm, srcW, srcH)
        : [u * srcW, v * srcH];

    // 2. Skew around center
    const lx = px - cx;
    const ly = py - cy;
    px = cx + lx + ly * tanX;
    py = cy + ly + lx * tanY;

    // 3. Bilinear 4-corner perspective quad offsets
    const [tlx, tly] = corners[0];
    const [trx, try_] = corners[1];
    const [brx, bry] = corners[2];
    const [blx, bly] = corners[3];
    const w00 = (1 - u) * (1 - v);
    const w10 = u * (1 - v);
    const w11 = u * v;
    const w01 = (1 - u) * v;
    px += (tlx * w00 + trx * w10 + brx * w11 + blx * w01) * srcW;
    py += (tly * w00 + try_ * w10 + bry * w11 + bly * w01) * srcH;

    return [px, py];
  };

  // Precompute grid vertices & bounding box
  const pts: Array<Array<[number, number]>> = [];
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;

  for (let r = 0; r <= ROWS; r++) {
    const v = r / ROWS;
    const row: Array<[number, number]> = [];
    for (let c = 0; c <= COLS; c++) {
      const u = c / COLS;
      const pt = mapPoint(u, v);
      row.push(pt);
      if (pt[0] < minX) minX = pt[0];
      if (pt[1] < minY) minY = pt[1];
      if (pt[0] > maxX) maxX = pt[0];
      if (pt[1] > maxY) maxY = pt[1];
    }
    pts.push(row);
  }

  const safetyPad = 6;
  const outW = Math.max(16, Math.min(1800, Math.ceil(maxX - minX + safetyPad * 2)));
  const outH = Math.max(16, Math.min(1800, Math.ceil(maxY - minY + safetyPad * 2)));
  const shiftX = -minX + safetyPad;
  const shiftY = -minY + safetyPad;

  const outCanvas = document.createElement('canvas');
  outCanvas.width = outW;
  outCanvas.height = outH;
  const outCtx = outCanvas.getContext('2d');
  if (!outCtx) {
    return {
      canvas: source,
      offsetX: input.offsetX,
      offsetY: input.offsetY,
      width: input.width,
      height: input.height,
    };
  }

  outCtx.imageSmoothingEnabled = true;
  outCtx.imageSmoothingQuality = 'high';

  for (let r = 0; r < ROWS; r++) {
    const v0 = (r / ROWS) * srcH;
    const v1 = ((r + 1) / ROWS) * srcH;
    for (let c = 0; c < COLS; c++) {
      const u0 = (c / COLS) * srcW;
      const u1 = ((c + 1) / COLS) * srcW;
      const p00 = pts[r][c];
      const p10 = pts[r][c + 1];
      const p11 = pts[r + 1][c + 1];
      const p01 = pts[r + 1][c];

      drawTexturedTriangle(
        outCtx,
        source,
        p00[0] + shiftX,
        p00[1] + shiftY,
        p10[0] + shiftX,
        p10[1] + shiftY,
        p11[0] + shiftX,
        p11[1] + shiftY,
        u0,
        v0,
        u1,
        v0,
        u1,
        v1
      );
      drawTexturedTriangle(
        outCtx,
        source,
        p00[0] + shiftX,
        p00[1] + shiftY,
        p11[0] + shiftX,
        p11[1] + shiftY,
        p01[0] + shiftX,
        p01[1] + shiftY,
        u0,
        v0,
        u1,
        v1,
        u0,
        v1
      );
    }
  }

  const pxToLogicalX = input.width / srcW;
  const pxToLogicalY = input.height / srcH;

  return {
    canvas: outCanvas,
    offsetX: input.offsetX + (minX - safetyPad) * pxToLogicalX,
    offsetY: input.offsetY + (minY - safetyPad) * pxToLogicalY,
    width: outW * pxToLogicalX,
    height: outH * pxToLogicalY,
  };
}
