import polygonClipping, { type MultiPolygon, type Polygon, type Ring } from 'polygon-clipping';
import type { CanvasLayer, ShapeLayer, VectorPathNode } from '../types/editor';
import { VECTOR_ICON_MAP } from './vectorIcons';
import {
  expandPolylineToRings,
  parseSvgPathToSubPaths,
  pointsToClosedRing,
} from './svgPathParser';
import {
  canConvertShapeToPath,
  denormalizePathNodes,
  getSegmentControlPoints,
  hasHandle,
  hasNormHandle,
  sampleCubicBezier,
  shapeToVectorPath,
  simplifyVectorPath,
  type AbsPathNode,
} from './vectorPath';

export type PathfinderOperation =
  | 'unite'
  | 'subtract'
  | 'intersect'
  | 'exclude'
  | 'minus-back'
  | 'divide';

export interface PathfinderOpMeta {
  id: PathfinderOperation;
  label: string;
  shortLabel: string;
  title: string;
}

export const PATHFINDER_OPS: PathfinderOpMeta[] = [
  { id: 'unite', label: 'Unite', shortLabel: 'Unite', title: 'Merge selected shapes into one path' },
  { id: 'subtract', label: 'Subtract', shortLabel: 'Minus', title: 'Subtract front shapes from bottom shape' },
  { id: 'intersect', label: 'Intersect', shortLabel: 'Inter.', title: 'Keep only overlapping area' },
  { id: 'exclude', label: 'Exclude', shortLabel: 'Excl.', title: 'Exclude overlapping area (XOR)' },
  { id: 'minus-back', label: 'Minus Back', shortLabel: 'M.Back', title: 'Subtract back shapes from frontmost shape' },
  { id: 'divide', label: 'Divide', shortLabel: 'Divide', title: 'Split overlapping areas into separate shapes' },
];

export function isPathfinderShape(layer: CanvasLayer): layer is ShapeLayer {
  if (layer.locked) return false;
  if (layer.type === 'path' || canConvertShapeToPath(layer.type)) return true;
  if (layer.type === 'icon' && layer.iconId && Boolean(VECTOR_ICON_MAP[layer.iconId])) {
    return true;
  }
  return false;
}

export function canRunPathfinder(selectedLayers: CanvasLayer[]): boolean {
  if (selectedLayers.length < 2) return false;
  return selectedLayers.every(isPathfinderShape);
}

function rotateVec(vx: number, vy: number, cos: number, sin: number): [number, number] {
  return [vx * cos - vy * sin, vx * sin + vy * cos];
}

function sampleAbsNodesToRing(absNodes: AbsPathNode[], closed: boolean): Ring {
  const n = absNodes.length;
  if (n < 2) return [];
  const segCount = closed ? n : n - 1;
  const ring: Ring = [];
  for (let i = 0; i < segCount; i++) {
    const seg = getSegmentControlPoints(absNodes, i, closed);
    if (!seg) continue;
    const a = absNodes[i];
    const b = absNodes[closed ? (i + 1) % n : i + 1];
    const curved = hasHandle(a.outX, a.outY) || hasHandle(b.inX, b.inY);
    const steps = curved ? 18 : 1;
    for (let s = 0; s < steps; s++) {
      const pt = sampleCubicBezier(seg.p0, seg.p1, seg.p2, seg.p3, s / steps);
      ring.push([pt.x, pt.y]);
    }
  }
  if (!closed && n > 0) {
    ring.push([absNodes[n - 1].x, absNodes[n - 1].y]);
  }
  if (ring.length >= 3) {
    const first = ring[0];
    const last = ring[ring.length - 1];
    if (Math.hypot(first[0] - last[0], first[1] - last[1]) > 0.01) {
      ring.push([first[0], first[1]]);
    }
  }
  return ring;
}

function combineRingsByRule(rings: Ring[], fillRule: 'nonzero' | 'evenodd' = 'nonzero'): MultiPolygon {
  const valid = rings.filter((r) => r.length >= 4);
  if (valid.length === 0) return [];
  if (valid.length === 1) return [[valid[0]]];
  const polys: Polygon[] = valid.map((r) => [r]);
  try {
    if (fillRule === 'evenodd') {
      return polys
        .slice(1)
        .reduce<MultiPolygon>((acc, p) => polygonClipping.xor(acc, [p]), [polys[0]]);
    }
    return polygonClipping.union([polys[0]], ...polys.slice(1).map((p) => [p] as MultiPolygon));
  } catch {
    return [[valid[0]]];
  }
}

function iconLayerToMultiPolygon(layer: ShapeLayer): MultiPolygon {
  const def = layer.iconId ? VECTOR_ICON_MAP[layer.iconId] : undefined;
  if (!def) return [];
  const vbW = def.viewBoxW ?? 24;
  const vbH = def.viewBoxH ?? 24;
  const w = Math.max(1, layer.width);
  const h = Math.max(1, layer.height);
  const sx = w / vbW;
  const sy = h / vbH;
  const rad = ((layer.rotation || 0) * Math.PI) / 180;
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);

  const transformPt = (px: number, py: number) => {
    const [rx, ry] = rotateVec(px * sx, py * sy, cos, sin);
    return { x: layer.x + rx, y: layer.y + ry };
  };

  let combined: MultiPolygon = [];
  for (const p of def.paths) {
    const subPaths = parseSvgPathToSubPaths(p.d, 10);
    if (subPaths.length === 0) continue;

    let pathMp: MultiPolygon = [];
    if (p.mode === 'stroke') {
      const strokeW = p.strokeOnlyWidth ?? 2;
      const strokeRings: Ring[] = [];
      for (const sp of subPaths) {
        const transformed = sp.points.map((pt) => transformPt(pt.x, pt.y));
        const scaledHalfW = Math.max(0.4, (strokeW * ((sx + sy) / 2)) / 2);
        strokeRings.push(...expandPolylineToRings(transformed, sp.closed, scaledHalfW));
      }
      pathMp = combineRingsByRule(strokeRings, 'nonzero');
    } else {
      const rings: Ring[] = [];
      for (const sp of subPaths) {
        const transformed = sp.points.map((pt) => transformPt(pt.x, pt.y));
        const ring = pointsToClosedRing(transformed);
        if (ring.length >= 4) rings.push(ring);
      }
      pathMp = combineRingsByRule(rings, p.fillRule ?? 'nonzero');
    }

    if (pathMp.length === 0) continue;
    if (combined.length === 0) {
      combined = pathMp;
    } else {
      try {
        combined = polygonClipping.union(combined, pathMp);
      } catch {
        combined = [...combined, ...pathMp];
      }
    }
  }
  return combined;
}

function layerToMultiPolygon(layer: ShapeLayer): MultiPolygon {
  if (layer.type === 'icon') {
    return iconLayerToMultiPolygon(layer);
  }

  const w = Math.max(1, layer.width);
  const h = Math.max(1, layer.height);
  const rad = ((layer.rotation || 0) * Math.PI) / 180;
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);

  const denormSubPath = (nodes: VectorPathNode[]): AbsPathNode[] =>
    nodes.map((n) => {
      const [px, py] = rotateVec(n.x * w, n.y * h, cos, sin);
      const inVec = hasNormHandle(n.inX, n.inY)
        ? rotateVec((n.inX ?? 0) * w, (n.inY ?? 0) * h, cos, sin)
        : undefined;
      const outVec = hasNormHandle(n.outX, n.outY)
        ? rotateVec((n.outX ?? 0) * w, (n.outY ?? 0) * h, cos, sin)
        : undefined;
      return {
        x: layer.x + px,
        y: layer.y + py,
        ...(inVec ? { inX: inVec[0], inY: inVec[1] } : {}),
        ...(outVec ? { outX: outVec[0], outY: outVec[1] } : {}),
        ...(n.smooth ? { smooth: true } : {}),
      };
    });

  if (layer.type === 'path') {
    if (layer.pathSubPaths && layer.pathSubPaths.length > 0) {
      const rings: Ring[] = [];
      for (const sp of layer.pathSubPaths) {
        if (!sp.nodes || sp.nodes.length < 3) continue;
        const r = sampleAbsNodesToRing(denormSubPath(sp.nodes), sp.closed);
        if (r.length >= 4) rings.push(r);
      }
      return combineRingsByRule(rings, 'evenodd');
    }
    const abs = denormalizePathNodes(layer);
    const ring = sampleAbsNodesToRing(abs, Boolean(layer.pathClosed));
    return ring.length >= 4 ? [[ring]] : [];
  }

  const converted = shapeToVectorPath(layer);
  if (!converted) return [];
  const abs = denormSubPath(converted.pathNodes);
  const ring = sampleAbsNodesToRing(abs, converted.pathClosed);
  return ring.length >= 4 ? [[ring]] : [];
}

function ringToCleanAbsNodes(ring: Ring): AbsPathNode[] {
  let pts = ring.slice();
  if (pts.length >= 2) {
    const f = pts[0];
    const l = pts[pts.length - 1];
    if (Math.hypot(f[0] - l[0], f[1] - l[1]) < 0.05) {
      pts = pts.slice(0, -1);
    }
  }
  if (pts.length < 3) return [];
  const rawNodes: AbsPathNode[] = pts.map(([x, y]) => ({ x, y }));
  // Light RDP simplification preserves sharp corners cleanly and keeps curves manageable
  const simplified = simplifyVectorPath(rawNodes, true, 0.9, true);
  return simplified.length >= 3 ? simplified : rawNodes;
}

function ringArea(ring: Ring): number {
  let sum = 0;
  for (let i = 0; i < ring.length - 1; i++) {
    sum += ring[i][0] * ring[i + 1][1] - ring[i + 1][0] * ring[i][1];
  }
  return Math.abs(sum) * 0.5;
}

function multiPolygonArea(mp: MultiPolygon): number {
  let total = 0;
  for (const poly of mp) {
    if (poly.length === 0) continue;
    let a = ringArea(poly[0]);
    for (let i = 1; i < poly.length; i++) a -= ringArea(poly[i]);
    total += Math.max(0, a);
  }
  return total;
}

function buildShapeLayerFromMultiPolygon(
  mp: MultiPolygon,
  styleSource: ShapeLayer,
  name: string,
  newId: string,
): ShapeLayer | null {
  const allSubPathAbs: AbsPathNode[][] = [];
  for (const poly of mp) {
    for (const ring of poly) {
      const cleaned = ringToCleanAbsNodes(ring);
      if (cleaned.length >= 3) {
        allSubPathAbs.push(cleaned);
      }
    }
  }
  if (allSubPathAbs.length === 0) return null;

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
  for (const nodes of allSubPathAbs) {
    for (const n of nodes) include(n.x, n.y);
    for (let i = 0; i < nodes.length; i++) {
      const seg = getSegmentControlPoints(nodes, i, true);
      if (!seg) continue;
      for (let s = 1; s < 12; s++) {
        const pt = sampleCubicBezier(seg.p0, seg.p1, seg.p2, seg.p3, s / 12);
        include(pt.x, pt.y);
      }
    }
  }

  const boxW = Math.max(4, maxX - minX);
  const boxH = Math.max(4, maxY - minY);
  const round4 = (v: number) => Math.round(v * 10000) / 10000;

  const normalizedSubPaths: Array<{ nodes: VectorPathNode[]; closed: boolean }> =
    allSubPathAbs.map((nodes) => ({
      closed: true,
      nodes: nodes.map((n) => ({
        x: round4((n.x - minX) / boxW),
        y: round4((n.y - minY) / boxH),
        ...(hasHandle(n.inX, n.inY)
          ? { inX: round4((n.inX ?? 0) / boxW), inY: round4((n.inY ?? 0) / boxH) }
          : {}),
        ...(hasHandle(n.outX, n.outY)
          ? { outX: round4((n.outX ?? 0) / boxW), outY: round4((n.outY ?? 0) / boxH) }
          : {}),
        ...(n.smooth ? { smooth: true } : {}),
      })),
    }));

  return {
    id: newId,
    type: 'path',
    name,
    x: Math.round(minX * 10) / 10,
    y: Math.round(minY * 10) / 10,
    width: Math.round(boxW * 10) / 10,
    height: Math.round(boxH * 10) / 10,
    rotation: 0,
    opacity: styleSource.opacity,
    visible: true,
    locked: false,
    fill: styleSource.fill,
    fillGradient: styleSource.fillGradient,
    stroke: styleSource.stroke,
    strokeWidth: styleSource.strokeWidth,
    strokeStyle: styleSource.strokeStyle,
    blendMode: styleSource.blendMode,
    cornerRadius: 0,
    pathNodes: normalizedSubPaths[0].nodes,
    pathClosed: true,
    ...(normalizedSubPaths.length > 1 ? { pathSubPaths: normalizedSubPaths } : {}),
    groupId: styleSource.groupId,
  };
}

/** Iteratively partition overlapping polygons into disjoint planar pieces */
function dividePolygons(polygons: MultiPolygon[]): MultiPolygon[] {
  // Cap at 6 input shapes so combinatorial intersections never stall the UI
  const inputs = polygons.slice(0, 6);
  let regions: MultiPolygon[] = [];

  for (const incoming of inputs) {
    if (regions.length === 0) {
      regions.push(incoming);
      continue;
    }

    const nextRegions: MultiPolygon[] = [];
    let remainder: MultiPolygon = incoming;

    for (const existing of regions) {
      try {
        const inter = polygonClipping.intersection(existing, incoming);
        const diff = polygonClipping.difference(existing, incoming);
        if (multiPolygonArea(diff) > 0.5) nextRegions.push(diff);
        if (multiPolygonArea(inter) > 0.5) nextRegions.push(inter);
        if (remainder.length > 0) {
          remainder = polygonClipping.difference(remainder, existing);
        }
      } catch {
        nextRegions.push(existing);
      }
    }

    if (multiPolygonArea(remainder) > 0.5) {
      nextRegions.push(remainder);
    }
    regions = nextRegions;
  }

  // Split each disjoint region's outer polygons into separate selectable pieces
  const pieces: MultiPolygon[] = [];
  for (const mp of regions) {
    for (const poly of mp) {
      const single: MultiPolygon = [poly];
      if (multiPolygonArea(single) > 0.5) {
        pieces.push(single);
      }
    }
  }
  return pieces;
}

const OP_LABELS: Record<PathfinderOperation, string> = {
  unite: 'United Path',
  subtract: 'Subtracted Path',
  intersect: 'Intersected Path',
  exclude: 'Excluded Path',
  'minus-back': 'Minus Back Path',
  divide: 'Divided Piece',
};

/**
 * Executes a Vector Pathfinder boolean operation on 2+ selected shapes/icons ordered bottom-to-top.
 * Resulting layer(s) inherit the frontmost selected layer's visual style.
 * Returns an array of new ShapeLayers (1 for standard ops, N for divide), or [] if result is empty.
 */
export function applyPathfinderOperation(
  orderedBottomToTop: ShapeLayer[],
  op: PathfinderOperation,
  makeId: () => string,
): ShapeLayer[] {
  if (orderedBottomToTop.length < 2) return [];

  const polygons = orderedBottomToTop.map(layerToMultiPolygon).filter((mp) => mp.length > 0);
  if (polygons.length < 2) return [];

  // Always inherit style from the frontmost selected shape
  const frontmost = orderedBottomToTop[orderedBottomToTop.length - 1];

  if (op === 'divide') {
    const pieces = dividePolygons(polygons);
    const out: ShapeLayer[] = [];
    pieces.forEach((pieceMp, idx) => {
      const layer = buildShapeLayerFromMultiPolygon(
        pieceMp,
        frontmost,
        `${OP_LABELS.divide} ${idx + 1}`,
        makeId(),
      );
      if (layer) out.push(layer);
    });
    return out;
  }

  let result: MultiPolygon;
  try {
    if (op === 'unite') {
      result = polygonClipping.union(polygons[0], ...polygons.slice(1));
    } else if (op === 'subtract') {
      result = polygonClipping.difference(polygons[0], ...polygons.slice(1));
    } else if (op === 'minus-back') {
      const lastIdx = polygons.length - 1;
      result = polygonClipping.difference(polygons[lastIdx], ...polygons.slice(0, lastIdx));
    } else if (op === 'intersect') {
      result = polygonClipping.intersection(polygons[0], ...polygons.slice(1));
    } else {
      result = polygonClipping.xor(polygons[0], ...polygons.slice(1));
    }
  } catch {
    return [];
  }

  if (!result || result.length === 0 || multiPolygonArea(result) <= 0.5) return [];
  const layer = buildShapeLayerFromMultiPolygon(result, frontmost, OP_LABELS[op], makeId());
  return layer ? [layer] : [];
}
