import polygonClipping, { type MultiPolygon, type Polygon, type Ring } from 'polygon-clipping';
import type { CanvasLayer, ShapeLayer, VectorPathNode } from '../types/editor';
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

export type PathfinderOperation = 'unite' | 'subtract' | 'intersect' | 'exclude';

export function isPathfinderShape(layer: CanvasLayer): layer is ShapeLayer {
  return (
    !layer.locked &&
    (layer.type === 'path' || canConvertShapeToPath(layer.type))
  );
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

function layerToMultiPolygon(layer: ShapeLayer): MultiPolygon {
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
      if (rings.length === 0) return [];
      // Pass each ring as a polygon inside MultiPolygon then xor together so evenodd holes behave identically
      const polys: Polygon[] = rings.map((r) => [r]);
      if (polys.length === 1) return polys;
      try {
        return polys
          .slice(1)
          .reduce<MultiPolygon>((acc, p) => polygonClipping.xor(acc, [p]), [polys[0]]);
      } catch {
        return [rings as Polygon];
      }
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
  // Strip closing duplicate vertex if present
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
  const simplified = simplifyVectorPath(rawNodes, true, 1.15, true);
  return simplified.length >= 3 ? simplified : rawNodes;
}

const OP_LABELS: Record<PathfinderOperation, string> = {
  unite: 'United Path',
  subtract: 'Subtracted Path',
  intersect: 'Intersected Path',
  exclude: 'Excluded Path',
};

/**
 * Executes a Vector Pathfinder boolean operation on 2+ selected shape layers ordered bottom-to-top.
 * Returns a new compound ShapeLayer ready to replace the source layers, or null if result is empty.
 */
export function applyPathfinderOperation(
  orderedBottomToTop: ShapeLayer[],
  op: PathfinderOperation,
  newId: string
): ShapeLayer | null {
  if (orderedBottomToTop.length < 2) return null;

  const polygons = orderedBottomToTop.map(layerToMultiPolygon).filter((mp) => mp.length > 0);
  if (polygons.length < 2) return null;

  let result: MultiPolygon;
  try {
    if (op === 'unite') {
      result = polygonClipping.union(polygons[0], ...polygons.slice(1));
    } else if (op === 'subtract') {
      result = polygonClipping.difference(polygons[0], ...polygons.slice(1));
    } else if (op === 'intersect') {
      result = polygonClipping.intersection(polygons[0], ...polygons.slice(1));
    } else {
      result = polygonClipping.xor(polygons[0], ...polygons.slice(1));
    }
  } catch {
    return null;
  }

  if (!result || result.length === 0) return null;

  const allSubPathAbs: AbsPathNode[][] = [];
  for (const poly of result) {
    for (const ring of poly) {
      const cleaned = ringToCleanAbsNodes(ring);
      if (cleaned.length >= 3) {
        allSubPathAbs.push(cleaned);
      }
    }
  }
  if (allSubPathAbs.length === 0) return null;

  // Compute shared bounding box across all contours & curves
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

  const boxW = Math.max(8, maxX - minX);
  const boxH = Math.max(8, maxY - minY);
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

  const base = orderedBottomToTop[0];
  return {
    id: newId,
    type: 'path',
    name: OP_LABELS[op],
    x: Math.round(minX * 10) / 10,
    y: Math.round(minY * 10) / 10,
    width: Math.round(boxW * 10) / 10,
    height: Math.round(boxH * 10) / 10,
    rotation: 0,
    opacity: base.opacity,
    visible: true,
    locked: false,
    fill: base.fill,
    fillGradient: base.fillGradient,
    stroke: base.stroke,
    strokeWidth: base.strokeWidth,
    strokeStyle: base.strokeStyle,
    blendMode: base.blendMode,
    cornerRadius: 0,
    pathNodes: normalizedSubPaths[0].nodes,
    pathClosed: true,
    ...(normalizedSubPaths.length > 1 ? { pathSubPaths: normalizedSubPaths } : {}),
    groupId: base.groupId,
  };
}
