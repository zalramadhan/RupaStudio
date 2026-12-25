import type { ShapeLayer, VectorPathNode } from '../types/editor';
import { radialShapeToVectorNodes, resolveRadialShapeConfig } from './radialShape';

export interface AbsPathNode {
  x: number;
  y: number;
  inX?: number;
  inY?: number;
  outX?: number;
  outY?: number;
  smooth?: boolean;
}

export interface NormalizedPathResult {
  x: number;
  y: number;
  width: number;
  height: number;
  rotation: number;
  pathNodes: VectorPathNode[];
  pathClosed: boolean;
}

interface Point {
  x: number;
  y: number;
}

/** True when a pixel-space Bezier handle vector has non-trivial length (> 0.5px). */
export function hasHandle(x?: number, y?: number): boolean {
  return Math.hypot(x ?? 0, y ?? 0) > 0.5;
}

/** True when a normalized [0..1] Bezier handle vector has non-trivial length (> 0.0001). */
export function hasNormHandle(x?: number, y?: number): boolean {
  return Math.hypot(x ?? 0, y ?? 0) > 1e-4;
}

export function sampleCubicBezier(
  p0: Point,
  p1: Point,
  p2: Point,
  p3: Point,
  t: number
): Point {
  const mt = 1 - t;
  const mt2 = mt * mt;
  const t2 = t * t;
  return {
    x: mt2 * mt * p0.x + 3 * mt2 * t * p1.x + 3 * mt * t2 * p2.x + t2 * t * p3.x,
    y: mt2 * mt * p0.y + 3 * mt2 * t * p1.y + 3 * mt * t2 * p2.y + t2 * t * p3.y,
  };
}

export function splitCubicBezier(
  p0: Point,
  p1: Point,
  p2: Point,
  p3: Point,
  t: number
): {
  c1: Point;
  midIn: Point;
  mid: Point;
  midOut: Point;
  c2: Point;
} {
  const lerp = (a: Point, b: Point): Point => ({
    x: a.x + (b.x - a.x) * t,
    y: a.y + (b.y - a.y) * t,
  });
  const q0 = lerp(p0, p1);
  const q1 = lerp(p1, p2);
  const q2 = lerp(p2, p3);
  const r0 = lerp(q0, q1);
  const r1 = lerp(q1, q2);
  const s = lerp(r0, r1);
  return { c1: q0, midIn: r0, mid: s, midOut: r1, c2: q2 };
}

export function getSegmentControlPoints(
  nodes: AbsPathNode[],
  segIndex: number,
  closed: boolean
): { p0: Point; p1: Point; p2: Point; p3: Point } | null {
  const n = nodes.length;
  if (n < 2) return null;
  const i0 = segIndex;
  const i1 = closed ? (segIndex + 1) % n : segIndex + 1;
  if (i0 < 0 || i0 >= n || i1 < 0 || i1 >= n) return null;
  const a = nodes[i0];
  const b = nodes[i1];
  return {
    p0: { x: a.x, y: a.y },
    p1: { x: a.x + (a.outX ?? 0), y: a.y + (a.outY ?? 0) },
    p2: { x: b.x + (b.inX ?? 0), y: b.y + (b.inY ?? 0) },
    p3: { x: b.x, y: b.y },
  };
}

/**
 * Compute tight bounding box across anchors and cubic curve extrema,
 * then normalize nodes into [0..1] relative to the bounding box.
 */
export function normalizeCanvasPathNodes(
  absNodes: AbsPathNode[],
  closed: boolean
): NormalizedPathResult {
  if (absNodes.length === 0) {
    return {
      x: 0,
      y: 0,
      width: 40,
      height: 40,
      rotation: 0,
      pathNodes: [],
      pathClosed: closed,
    };
  }

  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;

  const include = (x: number, y: number) => {
    if (x < minX) minX = x;
    if (y < minY) minY = y;
    if (x > maxX) maxX = x;
    if (y > maxY) maxY = y;
  };

  for (const n of absNodes) {
    include(n.x, n.y);
  }

  const segCount = closed ? absNodes.length : absNodes.length - 1;
  for (let i = 0; i < segCount; i++) {
    const seg = getSegmentControlPoints(absNodes, i, closed);
    if (!seg) continue;
    const isLine =
      !hasHandle(absNodes[i].outX, absNodes[i].outY) &&
      !hasHandle(
        absNodes[closed ? (i + 1) % absNodes.length : i + 1].inX,
        absNodes[closed ? (i + 1) % absNodes.length : i + 1].inY
      );
    if (isLine) continue;
    for (let s = 1; s < 24; s++) {
      const pt = sampleCubicBezier(seg.p0, seg.p1, seg.p2, seg.p3, s / 24);
      include(pt.x, pt.y);
    }
  }

  // Ensure minimum drawable dimension for straight horizontal/vertical paths
  const rawW = maxX - minX;
  const rawH = maxY - minY;
  const minSize = 12;
  let boxX = minX;
  let boxY = minY;
  let boxW = rawW;
  let boxH = rawH;

  if (boxW < minSize) {
    const pad = (minSize - boxW) / 2;
    boxX -= pad;
    boxW = minSize;
  }
  if (boxH < minSize) {
    const pad = (minSize - boxH) / 2;
    boxY -= pad;
    boxH = minSize;
  }

  const round4 = (v: number) => Math.round(v * 10000) / 10000;
  const pathNodes: VectorPathNode[] = absNodes.map((n) => ({
    x: round4((n.x - boxX) / boxW),
    y: round4((n.y - boxY) / boxH),
    ...(hasHandle(n.inX, n.inY)
      ? { inX: round4((n.inX ?? 0) / boxW), inY: round4((n.inY ?? 0) / boxH) }
      : {}),
    ...(hasHandle(n.outX, n.outY)
      ? { outX: round4((n.outX ?? 0) / boxW), outY: round4((n.outY ?? 0) / boxH) }
      : {}),
    ...(n.smooth ? { smooth: true } : {}),
  }));

  return {
    x: Math.round(boxX * 10) / 10,
    y: Math.round(boxY * 10) / 10,
    width: Math.round(boxW * 10) / 10,
    height: Math.round(boxH * 10) / 10,
    rotation: 0,
    pathNodes,
    pathClosed: closed,
  };
}

/**
 * Convert a ShapeLayer's normalized pathNodes into canvas-space coordinates,
 * honoring layer position, size, and rotation around top-left pivot (Konva default).
 */
export function denormalizePathNodes(layer: ShapeLayer): AbsPathNode[] {
  const nodes = layer.pathNodes;
  if (!nodes || nodes.length === 0) return [];
  const rad = ((layer.rotation || 0) * Math.PI) / 180;
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);
  const w = Math.max(1, layer.width);
  const h = Math.max(1, layer.height);

  const rotateVec = (vx: number, vy: number): Point => ({
    x: vx * cos - vy * sin,
    y: vx * sin + vy * cos,
  });

  return nodes.map((n) => {
    const pos = rotateVec(n.x * w, n.y * h);
    const inVec = hasNormHandle(n.inX, n.inY)
      ? rotateVec((n.inX ?? 0) * w, (n.inY ?? 0) * h)
      : undefined;
    const outVec = hasNormHandle(n.outX, n.outY)
      ? rotateVec((n.outX ?? 0) * w, (n.outY ?? 0) * h)
      : undefined;
    return {
      x: layer.x + pos.x,
      y: layer.y + pos.y,
      ...(inVec ? { inX: inVec.x, inY: inVec.y } : {}),
      ...(outVec ? { outX: outVec.x, outY: outVec.y } : {}),
      ...(n.smooth ? { smooth: true } : {}),
    };
  });
}

/**
 * Trace normalized path nodes onto any 2D Canvas or Konva context inside [0..w, 0..h].
 */
export function traceVectorPathOnContext(
  ctx: {
    beginPath: () => void;
    moveTo: (x: number, y: number) => void;
    lineTo: (x: number, y: number) => void;
    bezierCurveTo: (
      cp1x: number,
      cp1y: number,
      cp2x: number,
      cp2y: number,
      x: number,
      y: number
    ) => void;
    closePath: () => void;
  },
  nodes: VectorPathNode[] | undefined,
  w: number,
  h: number,
  closed: boolean
): void {
  if (!nodes || nodes.length === 0) return;
  ctx.beginPath();
  ctx.moveTo(nodes[0].x * w, nodes[0].y * h);
  const segCount = closed ? nodes.length : nodes.length - 1;
  for (let i = 0; i < segCount; i++) {
    const a = nodes[i];
    const b = nodes[closed ? (i + 1) % nodes.length : i + 1];
    const curved = hasNormHandle(a.outX, a.outY) || hasNormHandle(b.inX, b.inY);
    if (curved) {
      ctx.bezierCurveTo(
        (a.x + (a.outX ?? 0)) * w,
        (a.y + (a.outY ?? 0)) * h,
        (b.x + (b.inX ?? 0)) * w,
        (b.y + (b.inY ?? 0)) * h,
        b.x * w,
        b.y * h
      );
    } else {
      ctx.lineTo(b.x * w, b.y * h);
    }
  }
  if (closed && nodes.length >= 2) {
    ctx.closePath();
  }
}

/**
 * Trace either a single vector path or multiple compound sub-paths onto a single path
 * so evenodd fill rules render boolean holes and multi-contour SVG imports cleanly.
 */
export function traceSubPathsOnContext(
  ctx: {
    beginPath: () => void;
    moveTo: (x: number, y: number) => void;
    lineTo: (x: number, y: number) => void;
    bezierCurveTo: (
      cp1x: number,
      cp1y: number,
      cp2x: number,
      cp2y: number,
      x: number,
      y: number
    ) => void;
    closePath: () => void;
  },
  subPaths: Array<{ nodes: VectorPathNode[]; closed: boolean }> | undefined,
  fallbackNodes: VectorPathNode[] | undefined,
  w: number,
  h: number,
  fallbackClosed: boolean
): void {
  const list =
    subPaths && subPaths.length > 0
      ? subPaths
      : fallbackNodes && fallbackNodes.length > 0
        ? [{ nodes: fallbackNodes, closed: fallbackClosed }]
        : [];
  ctx.beginPath();
  for (const sp of list) {
    const nodes = sp.nodes;
    if (!nodes || nodes.length === 0) continue;
    ctx.moveTo(nodes[0].x * w, nodes[0].y * h);
    const segCount = sp.closed ? nodes.length : nodes.length - 1;
    for (let i = 0; i < segCount; i++) {
      const a = nodes[i];
      const b = nodes[sp.closed ? (i + 1) % nodes.length : i + 1];
      const curved = hasNormHandle(a.outX, a.outY) || hasNormHandle(b.inX, b.inY);
      if (curved) {
        ctx.bezierCurveTo(
          (a.x + (a.outX ?? 0)) * w,
          (a.y + (a.outY ?? 0)) * h,
          (b.x + (b.inX ?? 0)) * w,
          (b.y + (b.inY ?? 0)) * h,
          b.x * w,
          b.y * h
        );
      } else {
        ctx.lineTo(b.x * w, b.y * h);
      }
    }
    if (sp.closed && nodes.length >= 2) {
      ctx.closePath();
    }
  }
}

export function buildSvgPathData(
  absNodes: AbsPathNode[],
  closed: boolean,
  scale = 1
): string {
  if (absNodes.length === 0) return '';
  const f = (v: number) => (v * scale).toFixed(2);
  let d = `M ${f(absNodes[0].x)} ${f(absNodes[0].y)}`;
  const segCount = closed ? absNodes.length : absNodes.length - 1;
  for (let i = 0; i < segCount; i++) {
    const a = absNodes[i];
    const b = absNodes[closed ? (i + 1) % absNodes.length : i + 1];
    if (hasHandle(a.outX, a.outY) || hasHandle(b.inX, b.inY)) {
      d += ` C ${f(a.x + (a.outX ?? 0))} ${f(a.y + (a.outY ?? 0))}, ${f(b.x + (b.inX ?? 0))} ${f(b.y + (b.inY ?? 0))}, ${f(b.x)} ${f(b.y)}`;
    } else {
      d += ` L ${f(b.x)} ${f(b.y)}`;
    }
  }
  if (closed && absNodes.length >= 2) {
    d += ' Z';
  }
  return d;
}

export function findClosestPointOnPath(
  absNodes: AbsPathNode[],
  closed: boolean,
  px: number,
  py: number,
  maxDist: number
): { segIndex: number; t: number; point: Point } | null {
  const segCount = closed ? absNodes.length : absNodes.length - 1;
  let best: { segIndex: number; t: number; point: Point; dist: number } | null = null;
  for (let i = 0; i < segCount; i++) {
    const seg = getSegmentControlPoints(absNodes, i, closed);
    if (!seg) continue;
    const steps = 28;
    for (let s = 1; s < steps; s++) {
      const t = s / steps;
      const pt = sampleCubicBezier(seg.p0, seg.p1, seg.p2, seg.p3, t);
      const d = Math.hypot(pt.x - px, pt.y - py);
      if (d <= maxDist && (!best || d < best.dist)) {
        best = { segIndex: i, t, point: pt, dist: d };
      }
    }
  }
  return best ? { segIndex: best.segIndex, t: best.t, point: best.point } : null;
}

export function insertNodeOnPath(
  absNodes: AbsPathNode[],
  closed: boolean,
  segIndex: number,
  t: number
): { nodes: AbsPathNode[]; insertedIndex: number } {
  const seg = getSegmentControlPoints(absNodes, segIndex, closed);
  if (!seg) return { nodes: absNodes, insertedIndex: 0 };
  const nextNodes = absNodes.map((n) => ({ ...n }));
  const i0 = segIndex;
  const i1 = closed ? (segIndex + 1) % nextNodes.length : segIndex + 1;
  const a = nextNodes[i0];
  const b = nextNodes[i1];
  const curved = hasHandle(a.outX, a.outY) || hasHandle(b.inX, b.inY);

  let inserted: AbsPathNode;
  if (curved) {
    const split = splitCubicBezier(seg.p0, seg.p1, seg.p2, seg.p3, t);
    a.outX = split.c1.x - a.x;
    a.outY = split.c1.y - a.y;
    b.inX = split.c2.x - b.x;
    b.inY = split.c2.y - b.y;
    inserted = {
      x: split.mid.x,
      y: split.mid.y,
      inX: split.midIn.x - split.mid.x,
      inY: split.midIn.y - split.mid.y,
      outX: split.midOut.x - split.mid.x,
      outY: split.midOut.y - split.mid.y,
      smooth: true,
    };
  } else {
    inserted = {
      x: seg.p0.x + (seg.p3.x - seg.p0.x) * t,
      y: seg.p0.y + (seg.p3.y - seg.p0.y) * t,
    };
  }

  const insertPos = i0 + 1;
  nextNodes.splice(insertPos, 0, inserted);
  return { nodes: nextNodes, insertedIndex: insertPos };
}

const KAPPA = 0.5522847498;

export function canConvertShapeToPath(type: string): boolean {
  return type === 'rect' || type === 'circle' || type === 'star' || type === 'badge' || type === 'arrow';
}

/**
 * Converts a basic ShapeLayer (rect, circle, star, arrow) into normalized editable Bezier nodes
 * matching Konva's rendered silhouette pixel-for-pixel.
 */
export function shapeToVectorPath(layer: {
  type: string;
  width: number;
  height: number;
  cornerRadius?: number;
  cornerRadii?: [number, number, number, number];
  starPoints?: number;
  starInnerRatio?: number;
}): { pathNodes: VectorPathNode[]; pathClosed: boolean } | null {
  const w = Math.max(1, layer.width);
  const h = Math.max(1, layer.height);

  if (layer.type === 'circle') {
    const k = KAPPA * 0.5;
    return {
      pathClosed: true,
      pathNodes: [
        { x: 0.5, y: 0, inX: -k, inY: 0, outX: k, outY: 0, smooth: true },
        { x: 1, y: 0.5, inX: 0, inY: -k, outX: 0, outY: k, smooth: true },
        { x: 0.5, y: 1, inX: k, inY: 0, outX: -k, outY: 0, smooth: true },
        { x: 0, y: 0.5, inX: 0, inY: k, outX: 0, outY: -k, smooth: true },
      ],
    };
  }

  if (layer.type === 'arrow') {
    return {
      pathClosed: true,
      pathNodes: [
        { x: 0, y: 0.3 },
        { x: 0.62, y: 0.3 },
        { x: 0.62, y: 0 },
        { x: 1, y: 0.5 },
        { x: 0.62, y: 1 },
        { x: 0.62, y: 0.7 },
        { x: 0, y: 0.7 },
      ],
    };
  }

  if (layer.type === 'star' || layer.type === 'badge') {
    const cfg = resolveRadialShapeConfig(layer);
    return { pathClosed: true, pathNodes: radialShapeToVectorNodes(cfg) };
  }

  if (layer.type === 'rect') {
    const maxR = Math.min(w, h) / 2;
    const raw: [number, number, number, number] = layer.cornerRadii
      ? layer.cornerRadii
      : [
          layer.cornerRadius || 0,
          layer.cornerRadius || 0,
          layer.cornerRadius || 0,
          layer.cornerRadius || 0,
        ];
    const [rTL, rTR, rBR, rBL] = raw.map((r) => Math.max(0, Math.min(maxR, r)));
    if (rTL < 0.5 && rTR < 0.5 && rBR < 0.5 && rBL < 0.5) {
      return {
        pathClosed: true,
        pathNodes: [
          { x: 0, y: 0 },
          { x: 1, y: 0 },
          { x: 1, y: 1 },
          { x: 0, y: 1 },
        ],
      };
    }
    const nodes: VectorPathNode[] = [];
    const pushCorner = (
      x1: number,
      y1: number,
      x2: number,
      y2: number,
      outX: number,
      outY: number,
      inX: number,
      inY: number,
      r: number
    ) => {
      if (r < 0.5) {
        nodes.push({ x: x1 / w, y: y1 / h });
      } else {
        nodes.push({ x: x1 / w, y: y1 / h, outX: outX / w, outY: outY / h });
        nodes.push({ x: x2 / w, y: y2 / h, inX: inX / w, inY: inY / h });
      }
    };
    pushCorner(0, rTL, rTL, 0, 0, -rTL * KAPPA, -rTL * KAPPA, 0, rTL);
    pushCorner(w - rTR, 0, w, rTR, rTR * KAPPA, 0, 0, -rTR * KAPPA, rTR);
    pushCorner(w, h - rBR, w - rBR, h, 0, rBR * KAPPA, rBR * KAPPA, 0, rBR);
    pushCorner(rBL, h, 0, h - rBL, -rBL * KAPPA, 0, 0, rBL * KAPPA, rBL);
    // Merge coincident adjacent anchors when corner radii meet (e.g., pill or full-round square)
    const deduped: VectorPathNode[] = [];
    for (const nd of nodes) {
      const prev = deduped[deduped.length - 1];
      if (prev && Math.hypot((nd.x - prev.x) * w, (nd.y - prev.y) * h) < 0.35) {
        if (hasNormHandle(nd.outX, nd.outY)) {
          prev.outX = nd.outX;
          prev.outY = nd.outY;
        }
        if (!hasNormHandle(prev.inX, prev.inY) && hasNormHandle(nd.inX, nd.inY)) {
          prev.inX = nd.inX;
          prev.inY = nd.inY;
        }
        prev.smooth = hasNormHandle(prev.inX, prev.inY) && hasNormHandle(prev.outX, prev.outY);
      } else {
        deduped.push({ ...nd });
      }
    }
    if (deduped.length >= 2) {
      const first = deduped[0];
      const last = deduped[deduped.length - 1];
      if (Math.hypot((first.x - last.x) * w, (first.y - last.y) * h) < 0.35) {
        if (hasNormHandle(last.inX, last.inY) && !hasNormHandle(first.inX, first.inY)) {
          first.inX = last.inX;
          first.inY = last.inY;
        }
        first.smooth = hasNormHandle(first.inX, first.inY) && hasNormHandle(first.outX, first.outY);
        deduped.pop();
      }
    }
    return { pathClosed: true, pathNodes: deduped };
  }

  return null;
}

/**
 * Computes the exact top-left-pivot Transform Tool Box and tightly re-normalized Bezier nodes
 * when converting any shape (rect, circle/ellipse, star, badge, arrow) to a vector path.
 * Properly converts Circle's center-pivot rotation to Path's top-left-pivot rotation so the
 * silhouette never shifts by even 1px.
 */
export function computeExactConvertedPathBox(
  layer: {
    type: string;
    x: number;
    y: number;
    width: number;
    height: number;
    rotation?: number;
  },
  converted: { pathNodes: VectorPathNode[]; pathClosed: boolean }
): NormalizedPathResult {
  const w = Math.max(1, layer.width);
  const h = Math.max(1, layer.height);
  const rot = layer.rotation || 0;
  const rad = (rot * Math.PI) / 180;
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);

  // Circle uses center pivot in Konva; all other shapes and Path use top-left pivot
  let baseX = layer.x;
  let baseY = layer.y;
  if (layer.type === 'circle' && Math.abs(rot) > 0.001) {
    const cx = layer.x + w / 2;
    const cy = layer.y + h / 2;
    baseX = cx + (-w / 2) * cos - (-h / 2) * sin;
    baseY = cy + (-w / 2) * sin + (-h / 2) * cos;
  }

  const localAbs: AbsPathNode[] = converted.pathNodes.map((n) => ({
    x: n.x * w,
    y: n.y * h,
    ...(hasNormHandle(n.inX, n.inY) ? { inX: (n.inX ?? 0) * w, inY: (n.inY ?? 0) * h } : {}),
    ...(hasNormHandle(n.outX, n.outY) ? { outX: (n.outX ?? 0) * w, outY: (n.outY ?? 0) * h } : {}),
    ...(n.smooth ? { smooth: true } : {}),
  }));

  if (localAbs.length === 0) {
    return {
      x: Math.round(baseX * 10) / 10,
      y: Math.round(baseY * 10) / 10,
      width: Math.round(w * 10) / 10,
      height: Math.round(h * 10) / 10,
      rotation: rot,
      pathNodes: [],
      pathClosed: converted.pathClosed,
    };
  }

  // Tight local bounding box across anchors and cubic curve extrema
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  const include = (px: number, py: number) => {
    if (px < minX) minX = px;
    if (py < minY) minY = py;
    if (px > maxX) maxX = px;
    if (py > maxY) maxY = py;
  };
  for (const n of localAbs) include(n.x, n.y);
  const segCount = converted.pathClosed ? localAbs.length : localAbs.length - 1;
  for (let i = 0; i < segCount; i++) {
    const seg = getSegmentControlPoints(localAbs, i, converted.pathClosed);
    if (!seg) continue;
    const nextIdx = converted.pathClosed ? (i + 1) % localAbs.length : i + 1;
    const isLine =
      !hasHandle(localAbs[i].outX, localAbs[i].outY) &&
      !hasHandle(localAbs[nextIdx].inX, localAbs[nextIdx].inY);
    if (isLine) continue;
    for (let s = 1; s < 32; s++) {
      const pt = sampleCubicBezier(seg.p0, seg.p1, seg.p2, seg.p3, s / 32);
      include(pt.x, pt.y);
    }
  }

  let boxX = minX;
  let boxY = minY;
  let boxW = maxX - minX;
  let boxH = maxY - minY;
  const minSize = 12;
  if (boxW < minSize) {
    const pad = (minSize - boxW) / 2;
    boxX -= pad;
    boxW = minSize;
  }
  if (boxH < minSize) {
    const pad = (minSize - boxH) / 2;
    boxY -= pad;
    boxH = minSize;
  }

  const round4 = (v: number) => Math.round(v * 10000) / 10000;
  const pathNodes: VectorPathNode[] = localAbs.map((n) => ({
    x: round4((n.x - boxX) / boxW),
    y: round4((n.y - boxY) / boxH),
    ...(hasHandle(n.inX, n.inY)
      ? { inX: round4((n.inX ?? 0) / boxW), inY: round4((n.inY ?? 0) / boxH) }
      : {}),
    ...(hasHandle(n.outX, n.outY)
      ? { outX: round4((n.outX ?? 0) / boxW), outY: round4((n.outY ?? 0) / boxH) }
      : {}),
    ...(n.smooth ? { smooth: true } : {}),
  }));

  const finalX = baseX + boxX * cos - boxY * sin;
  const finalY = baseY + boxX * sin + boxY * cos;

  return {
    x: Math.round(finalX * 10) / 10,
    y: Math.round(finalY * 10) / 10,
    width: Math.round(boxW * 10) / 10,
    height: Math.round(boxH * 10) / 10,
    rotation: Math.round(rot * 10) / 10,
    pathNodes,
    pathClosed: converted.pathClosed,
  };
}

/**
 * Constrain a target point to the nearest 45-degree angle increment from origin (Shift modifier).
 */
export function snapAngle45(origin: Point, target: Point): Point {
  const dx = target.x - origin.x;
  const dy = target.y - origin.y;
  const dist = Math.hypot(dx, dy);
  if (dist < 0.001) return target;
  const angle = Math.atan2(dy, dx);
  const step = Math.PI / 4;
  const snapped = Math.round(angle / step) * step;
  return {
    x: origin.x + Math.cos(snapped) * dist,
    y: origin.y + Math.sin(snapped) * dist,
  };
}

/**
 * Directly bends a path segment at parameter t by delta (dx, dy), updating adjacent Bezier handles
 * smoothly using Bernstein basis weights (like Adobe Illustrator segment reshaping).
 */
export function bendSegmentAt(
  baseNodes: AbsPathNode[],
  closed: boolean,
  segIndex: number,
  t: number,
  dx: number,
  dy: number
): AbsPathNode[] {
  const n = baseNodes.length;
  const i0 = segIndex;
  const i1 = closed ? (segIndex + 1) % n : segIndex + 1;
  if (!baseNodes[i0] || !baseNodes[i1]) return baseNodes;
  const next = baseNodes.map((node) => ({ ...node }));
  const a = next[i0];
  const b = next[i1];

  const ct = Math.max(0.12, Math.min(0.88, t));
  const u = 1 - ct;
  const b1 = 3 * u * u * ct;
  const b2 = 3 * u * ct * ct;
  const denom = b1 * b1 + b2 * b2;
  const w1 = denom > 1e-4 ? b1 / denom : 0.5;
  const w2 = denom > 1e-4 ? b2 / denom : 0.5;

  a.outX = (a.outX ?? 0) + dx * w1;
  a.outY = (a.outY ?? 0) + dy * w1;
  b.inX = (b.inX ?? 0) + dx * w2;
  b.inY = (b.inY ?? 0) + dy * w2;

  return next;
}

export interface CornerHandleInfo {
  index: number;
  bisectorX: number;
  bisectorY: number;
  maxRadius: number;
  prevUnitX: number;
  prevUnitY: number;
  nextUnitX: number;
  nextUnitY: number;
}

/**
 * Determines whether an anchor is a sharp corner eligible for an Illustrator Live Corner dot.
 */
export function computeCornerInfo(
  absNodes: AbsPathNode[],
  closed: boolean,
  index: number
): CornerHandleInfo | null {
  const n = absNodes.length;
  if (n < 3) return null;
  if (!closed && (index === 0 || index === n - 1)) return null;
  const curr = absNodes[index];
  if (!curr || curr.smooth) return null;
  if (hasHandle(curr.inX, curr.inY) || hasHandle(curr.outX, curr.outY)) return null;

  const prev = absNodes[(index - 1 + n) % n];
  const next = absNodes[(index + 1) % n];
  const vx1 = prev.x - curr.x;
  const vy1 = prev.y - curr.y;
  const vx2 = next.x - curr.x;
  const vy2 = next.y - curr.y;
  const len1 = Math.hypot(vx1, vy1);
  const len2 = Math.hypot(vx2, vy2);
  if (len1 < 14 || len2 < 14) return null;

  const ux1 = vx1 / len1;
  const uy1 = vy1 / len1;
  const ux2 = vx2 / len2;
  const uy2 = vy2 / len2;
  const dot = Math.max(-1, Math.min(1, ux1 * ux2 + uy1 * uy2));
  // Ignore nearly collinear points (> 165 deg)
  if (dot < -0.965) return null;

  const bx = ux1 + ux2;
  const by = uy1 + uy2;
  const blen = Math.hypot(bx, by);
  if (blen < 0.05) return null;

  return {
    index,
    bisectorX: bx / blen,
    bisectorY: by / blen,
    maxRadius: Math.min(len1, len2) * 0.48,
    prevUnitX: ux1,
    prevUnitY: uy1,
    nextUnitX: ux2,
    nextUnitY: uy2,
  };
}

/**
 * Replaces a sharp corner anchor with two smooth tangent-handled nodes forming a rounded arc.
 */
export function roundSharpPathCorner(
  absNodes: AbsPathNode[],
  closed: boolean,
  index: number,
  radiusPx: number
): AbsPathNode[] {
  const info = computeCornerInfo(absNodes, closed, index);
  if (!info || radiusPx < 1) return absNodes;
  const dot = Math.max(
    -1,
    Math.min(1, info.prevUnitX * info.nextUnitX + info.prevUnitY * info.nextUnitY)
  );
  const cornerInterior = Math.acos(dot);
  const halfAngle = cornerInterior / 2;
  const tanHalf = Math.tan(halfAngle);
  const turnAngle = Math.max(0.01, Math.PI - cornerInterior);

  const tanDist = Math.min(info.maxRadius, Math.max(1, radiusPx));
  const arcRadius = Math.max(0.5, tanDist * tanHalf);
  const handleDist = Math.min(tanDist, (4 / 3) * Math.tan(turnAngle / 4) * arcRadius);
  const curr = absNodes[index];

  const pStart: Point = {
    x: curr.x + info.prevUnitX * tanDist,
    y: curr.y + info.prevUnitY * tanDist,
  };
  const pEnd: Point = {
    x: curr.x + info.nextUnitX * tanDist,
    y: curr.y + info.nextUnitY * tanDist,
  };

  const n1: AbsPathNode = {
    x: pStart.x,
    y: pStart.y,
    outX: -info.prevUnitX * handleDist,
    outY: -info.prevUnitY * handleDist,
    smooth: false,
  };
  const n2: AbsPathNode = {
    x: pEnd.x,
    y: pEnd.y,
    inX: -info.nextUnitX * handleDist,
    inY: -info.nextUnitY * handleDist,
    smooth: false,
  };

  const next = absNodes.map((nd) => ({ ...nd }));
  next.splice(index, 1, n1, n2);
  return next;
}

// ---------------------------------------------------------------------------
// Path Simplification (RDP) & Automatic Bézier Smoothing
// ---------------------------------------------------------------------------

function perpendicularDistance(pt: Point, a: Point, b: Point): number {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const lenSq = dx * dx + dy * dy;
  if (lenSq < 1e-6) return Math.hypot(pt.x - a.x, pt.y - a.y);
  const t = Math.max(0, Math.min(1, ((pt.x - a.x) * dx + (pt.y - a.y) * dy) / lenSq));
  return Math.hypot(pt.x - (a.x + t * dx), pt.y - (a.y + t * dy));
}

function rdpOpen(points: Point[], epsilon: number): Point[] {
  if (points.length <= 2) return points;
  let maxDist = -1;
  let index = 0;
  const start = points[0];
  const end = points[points.length - 1];
  for (let i = 1; i < points.length - 1; i++) {
    const d = perpendicularDistance(points[i], start, end);
    if (d > maxDist) {
      maxDist = d;
      index = i;
    }
  }
  if (maxDist > epsilon) {
    const left = rdpOpen(points.slice(0, index + 1), epsilon);
    const right = rdpOpen(points.slice(index), epsilon);
    return [...left.slice(0, -1), ...right];
  }
  return [start, end];
}

function samplePathPoints(absNodes: AbsPathNode[], closed: boolean): Point[] {
  const n = absNodes.length;
  if (n < 2) return absNodes.map((nd) => ({ x: nd.x, y: nd.y }));
  const segCount = closed ? n : n - 1;
  const pts: Point[] = [];
  for (let i = 0; i < segCount; i++) {
    const seg = getSegmentControlPoints(absNodes, i, closed);
    if (!seg) continue;
    const a = absNodes[i];
    const b = absNodes[closed ? (i + 1) % n : i + 1];
    const curved = hasHandle(a.outX, a.outY) || hasHandle(b.inX, b.inY);
    const steps = curved ? 16 : 2;
    for (let s = 0; s < steps; s++) {
      const t = s / steps;
      pts.push(sampleCubicBezier(seg.p0, seg.p1, seg.p2, seg.p3, t));
    }
  }
  if (!closed) {
    pts.push({ x: absNodes[n - 1].x, y: absNodes[n - 1].y });
  }
  return pts;
}

function isSharpVertex(
  pts: Point[],
  closed: boolean,
  idx: number,
  angleThresholdDeg = 58
): boolean {
  const n = pts.length;
  if (!closed && (idx === 0 || idx === n - 1)) return true;
  if (n < 3) return false;
  const prev = pts[(idx - 1 + n) % n];
  const curr = pts[idx];
  const next = pts[(idx + 1) % n];
  const v1x = curr.x - prev.x;
  const v1y = curr.y - prev.y;
  const v2x = next.x - curr.x;
  const v2y = next.y - curr.y;
  const l1 = Math.hypot(v1x, v1y);
  const l2 = Math.hypot(v2x, v2y);
  if (l1 < 1e-3 || l2 < 1e-3) return false;
  const dot = Math.max(-1, Math.min(1, (v1x * v2x + v1y * v2y) / (l1 * l2)));
  const turnDeg = (Math.acos(dot) * 180) / Math.PI;
  return turnDeg >= angleThresholdDeg;
}

function buildSmoothHandlesForPoints(
  pts: Point[],
  closed: boolean,
  tension: number,
  sharpFlags: boolean[]
): AbsPathNode[] {
  const n = pts.length;
  return pts.map((curr, i) => {
    const isSharp = sharpFlags[i];
    if (isSharp || n < 3) {
      return { x: curr.x, y: curr.y, smooth: false };
    }
    const prev = pts[(i - 1 + n) % n];
    const next = pts[(i + 1) % n];
    const tx = next.x - prev.x;
    const ty = next.y - prev.y;
    const tLen = Math.hypot(tx, ty);
    if (tLen < 1e-3) {
      return { x: curr.x, y: curr.y, smooth: false };
    }
    const ux = tx / tLen;
    const uy = ty / tLen;
    const dPrev = Math.hypot(curr.x - prev.x, curr.y - prev.y);
    const dNext = Math.hypot(next.x - curr.x, next.y - curr.y);
    const inLen = dPrev * tension;
    const outLen = dNext * tension;
    return {
      x: curr.x,
      y: curr.y,
      inX: -ux * inLen,
      inY: -uy * inLen,
      outX: ux * outLen,
      outY: uy * outLen,
      smooth: true,
    };
  });
}

/**
 * Simplifies a vector path using Ramer-Douglas-Peucker while fitting smooth
 * Catmull-Rom Bezier handles onto curved vertices.
 */
export function simplifyVectorPath(
  absNodes: AbsPathNode[],
  closed: boolean,
  tolerancePx: number,
  preserveCorners = true
): AbsPathNode[] {
  if (absNodes.length <= 2 || tolerancePx <= 0.1) {
    return absNodes.map((n) => ({ ...n }));
  }

  const sampled = samplePathPoints(absNodes, closed);
  if (sampled.length <= 2) return absNodes.map((n) => ({ ...n }));

  let simplified: Point[];
  if (closed) {
    // Split closed loop at the vertex farthest from index 0 so RDP preserves extreme extent
    let farIdx = 1;
    let farDist = -1;
    const origin = sampled[0];
    for (let i = 1; i < sampled.length; i++) {
      const d = Math.hypot(sampled[i].x - origin.x, sampled[i].y - origin.y);
      if (d > farDist) {
        farDist = d;
        farIdx = i;
      }
    }
    const part1 = rdpOpen(sampled.slice(0, farIdx + 1), tolerancePx);
    const part2 = rdpOpen([...sampled.slice(farIdx), origin], tolerancePx);
    simplified = [...part1.slice(0, -1), ...part2.slice(0, -1)];
    if (simplified.length < 3) {
      // Fall back to keeping at least 3 evenly distributed points for closed shapes
      const step = Math.max(1, Math.floor(sampled.length / 3));
      simplified = [
        sampled[0],
        sampled[Math.min(sampled.length - 1, step)],
        sampled[Math.min(sampled.length - 1, step * 2)],
      ];
    }
  } else {
    simplified = rdpOpen(sampled, tolerancePx);
    if (simplified.length < 2) {
      simplified = [sampled[0], sampled[sampled.length - 1]];
    }
  }

  const sharpFlags = simplified.map((_, i) =>
    preserveCorners ? isSharpVertex(simplified, closed, i, 56) : !closed && (i === 0 || i === simplified.length - 1)
  );
  return buildSmoothHandlesForPoints(simplified, closed, 0.28, sharpFlags);
}

/**
 * Smooths anchor positions (Laplacian relaxation) and fits collinear Bezier tangent handles
 * while optionally preserving sharp corners.
 */
export function smoothVectorPath(
  absNodes: AbsPathNode[],
  closed: boolean,
  strength: number,
  preserveCorners = true
): AbsPathNode[] {
  const n = absNodes.length;
  if (n < 2 || strength <= 0.01) {
    return absNodes.map((nd) => ({ ...nd }));
  }

  const s = Math.max(0, Math.min(1, strength));
  let pts: Point[] = absNodes.map((nd) => ({ x: nd.x, y: nd.y }));
  const origSharp = absNodes.map((nd, i) => {
    if (!preserveCorners) return !closed && (i === 0 || i === n - 1);
    if (!closed && (i === 0 || i === n - 1)) return true;
    const isLineCorner = !nd.smooth && !hasHandle(nd.inX, nd.inY) && !hasHandle(nd.outX, nd.outY);
    return isLineCorner && isSharpVertex(pts, closed, i, 62);
  });

  // 1-2 gentle Laplacian relaxation passes scaled by strength
  const passes = s > 0.55 ? 2 : 1;
  const alpha = s * (passes === 2 ? 0.34 : 0.42);
  for (let p = 0; p < passes; p++) {
    pts = pts.map((curr, i) => {
      if (origSharp[i]) return curr;
      if (!closed && (i === 0 || i === n - 1)) return curr;
      const prev = pts[(i - 1 + n) % n];
      const next = pts[(i + 1) % n];
      const avgX = (prev.x + next.x) * 0.5;
      const avgY = (prev.y + next.y) * 0.5;
      return {
        x: curr.x + (avgX - curr.x) * alpha,
        y: curr.y + (avgY - curr.y) * alpha,
      };
    });
  }

  // Fit smooth tangent handles proportional to smoothing strength (blending from existing handles)
  const targetTension = 0.18 + s * 0.2; // 0.18 .. 0.38
  const fitted = buildSmoothHandlesForPoints(pts, closed, targetTension, origSharp);

  return fitted.map((f, i) => {
    if (origSharp[i]) return f;
    const orig = absNodes[i];
    if (!hasHandle(orig.inX, orig.inY) && !hasHandle(orig.outX, orig.outY)) {
      return f;
    }
    const blend = Math.min(1, s * 1.15);
    return {
      x: f.x,
      y: f.y,
      inX: (orig.inX ?? 0) + ((f.inX ?? 0) - (orig.inX ?? 0)) * blend,
      inY: (orig.inY ?? 0) + ((f.inY ?? 0) - (orig.inY ?? 0)) * blend,
      outX: (orig.outX ?? 0) + ((f.outX ?? 0) - (orig.outX ?? 0)) * blend,
      outY: (orig.outY ?? 0) + ((f.outY ?? 0) - (orig.outY ?? 0)) * blend,
      smooth: true,
    };
  });
}

export interface AutoSmoothOptions {
  simplifyTolerance: number;
  smoothStrength: number;
  preserveCorners: boolean;
}

/**
 * Combined non-destructive simplify + smooth pipeline from an original node snapshot.
 */
export function autoSmoothAndSimplifyPath(
  baseNodes: AbsPathNode[],
  closed: boolean,
  options: AutoSmoothOptions
): { nodes: AbsPathNode[]; beforeCount: number; afterCount: number } {
  const beforeCount = baseNodes.length;
  let result = baseNodes.map((n) => ({ ...n }));
  if (options.simplifyTolerance > 0.1) {
    result = simplifyVectorPath(result, closed, options.simplifyTolerance, options.preserveCorners);
  }
  if (options.smoothStrength > 0.01) {
    result = smoothVectorPath(result, closed, options.smoothStrength, options.preserveCorners);
  }
  return {
    nodes: result,
    beforeCount,
    afterCount: result.length,
  };
}


