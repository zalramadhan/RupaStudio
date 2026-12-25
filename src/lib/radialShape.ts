import type { VectorPathNode } from '../types/editor';

export type RadialShapeType = 'star' | 'badge';

export interface RadialShapeConfig {
  type: RadialShapeType;
  width: number;
  height: number;
  points: number;
  innerRatio: number;
  cornerRadius: number;
}

export interface Point2D {
  x: number;
  y: number;
}

export interface RadialShapeSpecs {
  defaultPoints: number;
  minPoints: number;
  maxPoints: number;
  defaultInnerRatio: number;
  minInnerRatio: number;
  maxInnerRatio: number;
  presets: number[];
}

export function getRadialShapeSpecs(type: RadialShapeType): RadialShapeSpecs {
  if (type === 'badge') {
    return {
      defaultPoints: 16,
      minPoints: 4,
      maxPoints: 32,
      defaultInnerRatio: 0.82,
      minInnerRatio: 0,
      maxInnerRatio: 0.95,
      presets: [8, 12, 16, 20, 24],
    };
  }
  return {
    defaultPoints: 5,
    minPoints: 3,
    maxPoints: 24,
    defaultInnerRatio: 0.44,
    minInnerRatio: 0,
    maxInnerRatio: 0.9,
    presets: [4, 5, 6, 8, 12],
  };
}

export function resolveRadialShapeConfig(layer: {
  type: string;
  width: number;
  height: number;
  starPoints?: number;
  starInnerRatio?: number;
  cornerRadius?: number;
}): RadialShapeConfig {
  const type: RadialShapeType = layer.type === 'badge' ? 'badge' : 'star';
  const specs = getRadialShapeSpecs(type);
  const w = Math.max(1, layer.width);
  const h = Math.max(1, layer.height);
  const points = Math.max(
    specs.minPoints,
    Math.min(specs.maxPoints, Math.round(layer.starPoints ?? specs.defaultPoints))
  );
  const innerRatio = Math.max(
    specs.minInnerRatio,
    Math.min(specs.maxInnerRatio, layer.starInnerRatio ?? specs.defaultInnerRatio)
  );
  const cornerRadius = Math.max(0, layer.cornerRadius ?? 0);
  return { type, width: w, height: h, points, innerRatio, cornerRadius };
}

export function buildRadialPolygonVertices(cfg: RadialShapeConfig): Point2D[] {
  const cx = cfg.width / 2;
  const cy = cfg.height / 2;
  const rxOuter = cfg.width / 2;
  const ryOuter = cfg.height / 2;
  const verts: Point2D[] = [];
  const total = cfg.points * 2;
  for (let i = 0; i < total; i++) {
    const angle = (i * Math.PI) / cfg.points - Math.PI / 2;
    const scale = i % 2 === 0 ? 1 : cfg.innerRatio;
    verts.push({
      x: cx + Math.cos(angle) * rxOuter * scale,
      y: cy + Math.sin(angle) * ryOuter * scale,
    });
  }
  return verts;
}

interface CornerGeometry {
  curr: Point2D;
  start: Point2D;
  end: Point2D;
  arcRadius: number;
  tanDist: number;
  maxRadius: number;
}

function computeCornerArcData(
  prev: Point2D,
  curr: Point2D,
  next: Point2D,
  requestedRadius: number
): CornerGeometry {
  const v1x = prev.x - curr.x;
  const v1y = prev.y - curr.y;
  const v2x = next.x - curr.x;
  const v2y = next.y - curr.y;
  const len1 = Math.hypot(v1x, v1y);
  const len2 = Math.hypot(v2x, v2y);

  if (len1 < 1e-4 || len2 < 1e-4) {
    return { curr, start: curr, end: curr, arcRadius: 0, tanDist: 0, maxRadius: 0 };
  }

  const u1x = v1x / len1;
  const u1y = v1y / len1;
  const u2x = v2x / len2;
  const u2y = v2y / len2;

  const dot = Math.max(-1, Math.min(1, u1x * u2x + u1y * u2y));
  const halfAngle = Math.acos(dot) / 2;
  const tanHalf = Math.tan(halfAngle);
  const maxTan = Math.min(len1, len2) * 0.48;
  const maxRadius = Math.max(0, tanHalf < 1e-4 ? 0 : maxTan * tanHalf);

  if (requestedRadius <= 0.01 || maxRadius <= 0.01) {
    return { curr, start: curr, end: curr, arcRadius: 0, tanDist: 0, maxRadius };
  }

  const arcRadius = Math.min(requestedRadius, maxRadius);
  const tanDist = Math.min(maxTan, arcRadius / Math.max(1e-4, tanHalf));

  return {
    curr,
    start: { x: curr.x + u1x * tanDist, y: curr.y + u1y * tanDist },
    end: { x: curr.x + u2x * tanDist, y: curr.y + u2y * tanDist },
    arcRadius,
    tanDist,
    maxRadius,
  };
}

/**
 * Computes the maximum uniform corner radius (in layer px) before adjacent arcs meet.
 */
export function getMaxRadialCornerRadius(cfg: RadialShapeConfig): number {
  const verts = buildRadialPolygonVertices(cfg);
  if (verts.length < 3) return 0;
  let minMax = Infinity;
  for (let i = 0; i < verts.length; i++) {
    const prev = verts[(i - 1 + verts.length) % verts.length];
    const curr = verts[i];
    const next = verts[(i + 1) % verts.length];
    const info = computeCornerArcData(prev, curr, next, 1);
    if (info.maxRadius < minMax) minMax = info.maxRadius;
  }
  if (!Number.isFinite(minMax) || minMax < 0) return 0;
  return Math.max(0, Math.round(minMax * 10) / 10);
}

/**
 * Traces a uniform rounded star or badge onto any Canvas 2D / Konva context
 * using exact tangent circular arcs clamped to prevent self-intersection.
 */
export function traceRoundedRadialPolygon(
  ctx: {
    beginPath: () => void;
    moveTo: (x: number, y: number) => void;
    lineTo: (x: number, y: number) => void;
    arcTo: (x1: number, y1: number, x2: number, y2: number, r: number) => void;
    closePath: () => void;
  },
  cfg: RadialShapeConfig
): void {
  const verts = buildRadialPolygonVertices(cfg);
  const n = verts.length;
  if (n < 3) return;

  ctx.beginPath();
  if (cfg.cornerRadius <= 0.1) {
    ctx.moveTo(verts[0].x, verts[0].y);
    for (let i = 1; i < n; i++) {
      ctx.lineTo(verts[i].x, verts[i].y);
    }
    ctx.closePath();
    return;
  }

  const corners: CornerGeometry[] = [];
  for (let i = 0; i < n; i++) {
    const prev = verts[(i - 1 + n) % n];
    const curr = verts[i];
    const next = verts[(i + 1) % n];
    corners.push(computeCornerArcData(prev, curr, next, cfg.cornerRadius));
  }

  ctx.moveTo(corners[0].start.x, corners[0].start.y);
  for (let i = 0; i < n; i++) {
    const c = corners[i];
    if (c.arcRadius > 0.05) {
      ctx.arcTo(c.curr.x, c.curr.y, c.end.x, c.end.y, c.arcRadius);
    } else {
      ctx.lineTo(c.curr.x, c.curr.y);
    }
    const next = corners[(i + 1) % n];
    ctx.lineTo(next.start.x, next.start.y);
  }
  ctx.closePath();
}

/**
 * Generates an SVG path `d` string in local shape pixel coordinates (0..width, 0..height).
 */
export function radialShapeToSvgPathD(cfg: RadialShapeConfig): string {
  const verts = buildRadialPolygonVertices(cfg);
  const n = verts.length;
  if (n < 3) return '';

  if (cfg.cornerRadius <= 0.1) {
    return (
      verts
        .map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${p.x.toFixed(2)} ${p.y.toFixed(2)}`)
        .join(' ') + ' Z'
    );
  }

  const corners: CornerGeometry[] = [];
  for (let i = 0; i < n; i++) {
    const prev = verts[(i - 1 + n) % n];
    const curr = verts[i];
    const next = verts[(i + 1) % n];
    corners.push(computeCornerArcData(prev, curr, next, cfg.cornerRadius));
  }

  // Determine arc sweep flag from signed vertex orientation in screen Y-down coords
  const parts: string[] = [`M ${corners[0].start.x.toFixed(2)} ${corners[0].start.y.toFixed(2)}`];
  for (let i = 0; i < n; i++) {
    const c = corners[i];
    if (c.arcRadius > 0.05) {
      const e1x = c.curr.x - c.start.x;
      const e1y = c.curr.y - c.start.y;
      const e2x = c.end.x - c.curr.x;
      const e2y = c.end.y - c.curr.y;
      const cross = e1x * e2y - e1y * e2x;
      const sweep = cross >= 0 ? 1 : 0;
      parts.push(
        `A ${c.arcRadius.toFixed(2)} ${c.arcRadius.toFixed(2)} 0 0 ${sweep} ${c.end.x.toFixed(2)} ${c.end.y.toFixed(2)}`
      );
    } else {
      parts.push(`L ${c.curr.x.toFixed(2)} ${c.curr.y.toFixed(2)}`);
    }
    const next = corners[(i + 1) % n];
    parts.push(`L ${next.start.x.toFixed(2)} ${next.start.y.toFixed(2)}`);
  }
  parts.push('Z');
  return parts.join(' ');
}

/**
 * Converts a sharp or rounded Star/Badge shape into normalized editable Bezier VectorPathNode[]
 * matching the exact rendered silhouette when using Convert to Path.
 */
export function radialShapeToVectorNodes(cfg: RadialShapeConfig): VectorPathNode[] {
  const verts = buildRadialPolygonVertices(cfg);
  const n = verts.length;
  const w = Math.max(1, cfg.width);
  const h = Math.max(1, cfg.height);

  if (cfg.cornerRadius <= 0.1) {
    return verts.map((p) => ({
      x: p.x / w,
      y: p.y / h,
    }));
  }

  // Approximate each circular tangent arc accurately using cubic Bezier handle fraction (kappa-like)
  const nodes: VectorPathNode[] = [];
  for (let i = 0; i < n; i++) {
    const prev = verts[(i - 1 + n) % n];
    const curr = verts[i];
    const next = verts[(i + 1) % n];
    const c = computeCornerArcData(prev, curr, next, cfg.cornerRadius);
    if (c.arcRadius <= 0.05) {
      nodes.push({ x: curr.x / w, y: curr.y / h });
      continue;
    }

    const len1 = Math.hypot(c.curr.x - c.start.x, c.curr.y - c.start.y);
    const len2 = Math.hypot(c.end.x - c.curr.x, c.end.y - c.curr.y);
    // Compute exact arc sweep angle theta for cubic Bezier handle length (4/3 * tan(theta/4))
    const dot = Math.max(
      -1,
      Math.min(
        1,
        ((prev.x - curr.x) * (next.x - curr.x) + (prev.y - curr.y) * (next.y - curr.y)) /
          Math.max(1e-6, Math.hypot(prev.x - curr.x, prev.y - curr.y) * Math.hypot(next.x - curr.x, next.y - curr.y))
      )
    );
    const cornerInterior = Math.acos(dot);
    const turnAngle = Math.max(0.01, Math.PI - cornerInterior);

    // Exact circle arc center & start/end angles so arcs > 95° split cleanly into 2 exact cubics
    const t1x = len1 > 1e-4 ? (c.curr.x - c.start.x) / len1 : 0;
    const t1y = len1 > 1e-4 ? (c.curr.y - c.start.y) / len1 : 0;
    const t2x = len2 > 1e-4 ? (c.end.x - c.curr.x) / len2 : 0;
    const t2y = len2 > 1e-4 ? (c.end.y - c.curr.y) / len2 : 0;
    const cross = t1x * t2y - t1y * t2x;
    const sgn = cross >= 0 ? 1 : -1;

    if (turnAngle > (95 * Math.PI) / 180 && len1 > 1e-4 && len2 > 1e-4) {
      // Arc center is at start + normal * arcRadius
      const n1x = -sgn * t1y;
      const n1y = sgn * t1x;
      const cx = c.start.x + n1x * c.arcRadius;
      const cy = c.start.y + n1y * c.arcRadius;
      const a0 = Math.atan2(c.start.y - cy, c.start.x - cx);
      const aMid = a0 + sgn * (turnAngle / 2);
      const mx = cx + Math.cos(aMid) * c.arcRadius;
      const my = cy + Math.sin(aMid) * c.arcRadius;
      const tmX = -sgn * Math.sin(aMid);
      const tmY = sgn * Math.cos(aMid);
      const subHandle = (4 / 3) * Math.tan(turnAngle / 8) * c.arcRadius;

      nodes.push({
        x: c.start.x / w,
        y: c.start.y / h,
        outX: (t1x * subHandle) / w,
        outY: (t1y * subHandle) / h,
      });
      nodes.push({
        x: mx / w,
        y: my / h,
        inX: (-tmX * subHandle) / w,
        inY: (-tmY * subHandle) / h,
        outX: (tmX * subHandle) / w,
        outY: (tmY * subHandle) / h,
        smooth: true,
      });
      nodes.push({
        x: c.end.x / w,
        y: c.end.y / h,
        inX: (-t2x * subHandle) / w,
        inY: (-t2y * subHandle) / h,
      });
    } else {
      const handleDist = (4 / 3) * Math.tan(turnAngle / 4) * c.arcRadius;
      const outDx = t1x * handleDist;
      const outDy = t1y * handleDist;
      const inDx = -t2x * handleDist;
      const inDy = -t2y * handleDist;
      nodes.push({
        x: c.start.x / w,
        y: c.start.y / h,
        outX: outDx / w,
        outY: outDy / h,
      });
      nodes.push({
        x: c.end.x / w,
        y: c.end.y / h,
        inX: inDx / w,
        inY: inDy / h,
      });
    }
  }
  return nodes;
}
