import type {
  CanvasConfig,
  CanvasLayer,
  GradientFill,
  ImageLayer,
  ShapeLayer,
  TextLayer,
  VectorPathNode,
} from '../types/editor';
import {
  getSegmentControlPoints,
  hasHandle,
  hasNormHandle,
  sampleCubicBezier,
  shapeToVectorPath,
  type AbsPathNode,
} from './vectorPath';
import { getGradientBoxGeometry, getNormalizedStops } from './gradientUtils';
import { isOpacityFadeActive, normalizeOpacityFade } from './photoGradients';
import { buildResizeFrameSvgMarkup, isResizeFrameActive } from './resizeFrame';
import { buildSvgDropShadowFilterDef } from './shadowUtils';
import { resolveIconPathColor, VECTOR_ICON_MAP } from './vectorIcons';
import { buildPatternSvgDef } from './patterns';
import type { PhotoOpacityFadeConfig } from '../types/editor';

// ---------------------------------------------------------------------------
// Minimal 2D Affine Matrix helpers for SVG transforms
// ---------------------------------------------------------------------------

type Mat2D = [number, number, number, number, number, number]; // a, b, c, d, e, f

const IDENTITY_MAT: Mat2D = [1, 0, 0, 1, 0, 0];

function mulMat(m1: Mat2D, m2: Mat2D): Mat2D {
  return [
    m1[0] * m2[0] + m1[2] * m2[1],
    m1[1] * m2[0] + m1[3] * m2[1],
    m1[0] * m2[2] + m1[2] * m2[3],
    m1[1] * m2[2] + m1[3] * m2[3],
    m1[0] * m2[4] + m1[2] * m2[5] + m1[4],
    m1[1] * m2[4] + m1[3] * m2[5] + m1[5],
  ];
}

function applyMatPt(m: Mat2D, x: number, y: number): { x: number; y: number } {
  return { x: m[0] * x + m[2] * y + m[4], y: m[1] * x + m[3] * y + m[5] };
}

function applyMatVec(m: Mat2D, dx: number, dy: number): { x: number; y: number } {
  return { x: m[0] * dx + m[2] * dy, y: m[1] * dx + m[3] * dy };
}

function parseTransformAttr(attr: string | null): Mat2D {
  if (!attr) return IDENTITY_MAT;
  let mat: Mat2D = IDENTITY_MAT;
  const regex = /([a-zA-Z]+)\s*\(([^)]*)\)/g;
  let match: RegExpExecArray | null;
  while ((match = regex.exec(attr))) {
    const fn = match[1].toLowerCase();
    const nums = match[2]
      .trim()
      .split(/[\s,]+/)
      .filter(Boolean)
      .map(Number);
    if (fn === 'matrix' && nums.length >= 6) {
      mat = mulMat(mat, [nums[0], nums[1], nums[2], nums[3], nums[4], nums[5]]);
    } else if (fn === 'translate') {
      const tx = nums[0] || 0;
      const ty = nums[1] || 0;
      mat = mulMat(mat, [1, 0, 0, 1, tx, ty]);
    } else if (fn === 'scale') {
      const sx = nums[0] ?? 1;
      const sy = nums[1] ?? sx;
      mat = mulMat(mat, [sx, 0, 0, sy, 0, 0]);
    } else if (fn === 'rotate') {
      const angle = ((nums[0] || 0) * Math.PI) / 180;
      const cos = Math.cos(angle);
      const sin = Math.sin(angle);
      if (nums.length >= 3) {
        const cx = nums[1];
        const cy = nums[2];
        mat = mulMat(mat, [1, 0, 0, 1, cx, cy]);
        mat = mulMat(mat, [cos, sin, -sin, cos, 0, 0]);
        mat = mulMat(mat, [1, 0, 0, 1, -cx, -cy]);
      } else {
        mat = mulMat(mat, [cos, sin, -sin, cos, 0, 0]);
      }
    } else if (fn === 'skewx') {
      const t = Math.tan(((nums[0] || 0) * Math.PI) / 180);
      mat = mulMat(mat, [1, 0, t, 1, 0, 0]);
    } else if (fn === 'skewy') {
      const t = Math.tan(((nums[0] || 0) * Math.PI) / 180);
      mat = mulMat(mat, [1, t, 0, 1, 0, 0]);
    }
  }
  return mat;
}

// ---------------------------------------------------------------------------
// Complete SVG Path `d` Parser (M/L/H/V/C/S/Q/T/A/Z)
// ---------------------------------------------------------------------------

interface ParsedSubPath {
  nodes: AbsPathNode[];
  closed: boolean;
}

function tokenizePathData(d: string): string[] {
  return (
    d.match(/[a-zA-Z]|[-+]?(?:\d+\.?\d*|\.\d+)(?:[eE][-+]?\d+)?/g) ?? []
  );
}

function arcToCubicSegments(
  x1: number,
  y1: number,
  rxInput: number,
  ryInput: number,
  phiDeg: number,
  largeArcFlag: number,
  sweepFlag: number,
  x2: number,
  y2: number
): Array<{ cp1x: number; cp1y: number; cp2x: number; cp2y: number; x: number; y: number }> {
  if (Math.hypot(x2 - x1, y2 - y1) < 1e-6) return [];
  let rx = Math.abs(rxInput);
  let ry = Math.abs(ryInput);
  if (rx < 1e-6 || ry < 1e-6) {
    return [{ cp1x: x1, cp1y: y1, cp2x: x2, cp2y: y2, x: x2, y: y2 }];
  }
  const phi = (phiDeg * Math.PI) / 180;
  const cosP = Math.cos(phi);
  const sinP = Math.sin(phi);
  const dx = (x1 - x2) / 2;
  const dy = (y1 - y2) / 2;
  const x1p = cosP * dx + sinP * dy;
  const y1p = -sinP * dx + cosP * dy;

  const lam = (x1p * x1p) / (rx * rx) + (y1p * y1p) / (ry * ry);
  if (lam > 1) {
    const s = Math.sqrt(lam);
    rx *= s;
    ry *= s;
  }

  const rxSq = rx * rx;
  const rySq = ry * ry;
  const x1pSq = x1p * x1p;
  const y1pSq = y1p * y1p;
  const num = Math.max(0, rxSq * rySq - rxSq * y1pSq - rySq * x1pSq);
  const den = rxSq * y1pSq + rySq * x1pSq;
  const factor = (largeArcFlag === sweepFlag ? -1 : 1) * (den > 0 ? Math.sqrt(num / den) : 0);
  const cxp = factor * ((rx * y1p) / ry);
  const cyp = factor * (-(ry * x1p) / rx);
  const cx = cosP * cxp - sinP * cyp + (x1 + x2) / 2;
  const cy = sinP * cxp + cosP * cyp + (y1 + y2) / 2;

  const vecAngle = (ux: number, uy: number, vx: number, vy: number) => {
    const dot = ux * vx + uy * vy;
    const len = Math.hypot(ux, uy) * Math.hypot(vx, vy);
    const a = Math.acos(Math.max(-1, Math.min(1, len > 0 ? dot / len : 1)));
    return ux * vy - uy * vx < 0 ? -a : a;
  };

  let theta1 = vecAngle(1, 0, (x1p - cxp) / rx, (y1p - cyp) / ry);
  let dTheta = vecAngle(
    (x1p - cxp) / rx,
    (y1p - cyp) / ry,
    (-x1p - cxp) / rx,
    (-y1p - cyp) / ry
  );
  if (!sweepFlag && dTheta > 0) dTheta -= Math.PI * 2;
  if (sweepFlag && dTheta < 0) dTheta += Math.PI * 2;

  const segs = Math.max(1, Math.ceil(Math.abs(dTheta) / (Math.PI / 2)));
  const step = dTheta / segs;
  const out: Array<{ cp1x: number; cp1y: number; cp2x: number; cp2y: number; x: number; y: number }> = [];
  for (let i = 0; i < segs; i++) {
    const a1 = theta1 + i * step;
    const a2 = a1 + step;
    const alpha = (Math.sin(step) * (Math.sqrt(4 + 3 * Math.tan(step / 2) ** 2) - 1)) / 3;
    const mapPt = (a: number) => ({
      x: cx + rx * Math.cos(a) * cosP - ry * Math.sin(a) * sinP,
      y: cy + rx * Math.cos(a) * sinP + ry * Math.sin(a) * cosP,
    });
    const mapDeriv = (a: number) => ({
      x: -rx * Math.sin(a) * cosP - ry * Math.cos(a) * sinP,
      y: -rx * Math.sin(a) * sinP + ry * Math.cos(a) * cosP,
    });
    const p1 = mapPt(a1);
    const p2 = mapPt(a2);
    const d1 = mapDeriv(a1);
    const d2 = mapDeriv(a2);
    out.push({
      cp1x: p1.x + d1.x * alpha,
      cp1y: p1.y + d1.y * alpha,
      cp2x: p2.x - d2.x * alpha,
      cp2y: p2.y - d2.y * alpha,
      x: p2.x,
      y: p2.y,
    });
  }
  return out;
}

function parseSvgPathD(d: string): ParsedSubPath[] {
  const tokens = tokenizePathData(d);
  const subPaths: ParsedSubPath[] = [];
  let curNodes: AbsPathNode[] = [];
  let i = 0;
  let cmd = '';
  let cx = 0;
  let cy = 0;
  let startX = 0;
  let startY = 0;
  let prevCtrlX = 0;
  let prevCtrlY = 0;
  let prevCmd = '';

  const isCmd = (tok: string) => /^[a-zA-Z]$/.test(tok);
  const nextNum = () => Number(tokens[i++] ?? 0);

  const flush = (closed: boolean) => {
    if (curNodes.length >= 2) {
      subPaths.push({ nodes: curNodes, closed });
    }
    curNodes = [];
  };

  while (i < tokens.length) {
    if (isCmd(tokens[i])) {
      cmd = tokens[i++];
    } else if (!cmd) {
      break;
    }

    const rel = cmd === cmd.toLowerCase();
    const upper = cmd.toUpperCase();

    if (upper === 'M') {
      flush(false);
      const nx = (rel ? cx : 0) + nextNum();
      const ny = (rel ? cy : 0) + nextNum();
      cx = nx;
      cy = ny;
      startX = nx;
      startY = ny;
      curNodes = [{ x: nx, y: ny }];
      cmd = rel ? 'l' : 'L';
      prevCmd = 'M';
    } else if (upper === 'L') {
      const nx = (rel ? cx : 0) + nextNum();
      const ny = (rel ? cy : 0) + nextNum();
      curNodes.push({ x: nx, y: ny });
      cx = nx;
      cy = ny;
      prevCmd = upper;
    } else if (upper === 'H') {
      const nx = (rel ? cx : 0) + nextNum();
      curNodes.push({ x: nx, y: cy });
      cx = nx;
      prevCmd = upper;
    } else if (upper === 'V') {
      const ny = (rel ? cy : 0) + nextNum();
      curNodes.push({ x: cx, y: ny });
      cy = ny;
      prevCmd = upper;
    } else if (upper === 'C') {
      const x1 = (rel ? cx : 0) + nextNum();
      const y1 = (rel ? cy : 0) + nextNum();
      const x2 = (rel ? cx : 0) + nextNum();
      const y2 = (rel ? cy : 0) + nextNum();
      const x = (rel ? cx : 0) + nextNum();
      const y = (rel ? cy : 0) + nextNum();
      if (curNodes.length > 0) {
        const last = curNodes[curNodes.length - 1];
        last.outX = x1 - last.x;
        last.outY = y1 - last.y;
      }
      curNodes.push({ x, y, inX: x2 - x, inY: y2 - y });
      prevCtrlX = x2;
      prevCtrlY = y2;
      cx = x;
      cy = y;
      prevCmd = upper;
    } else if (upper === 'S') {
      const x1 = prevCmd === 'C' || prevCmd === 'S' ? 2 * cx - prevCtrlX : cx;
      const y1 = prevCmd === 'C' || prevCmd === 'S' ? 2 * cy - prevCtrlY : cy;
      const x2 = (rel ? cx : 0) + nextNum();
      const y2 = (rel ? cy : 0) + nextNum();
      const x = (rel ? cx : 0) + nextNum();
      const y = (rel ? cy : 0) + nextNum();
      if (curNodes.length > 0) {
        const last = curNodes[curNodes.length - 1];
        last.outX = x1 - last.x;
        last.outY = y1 - last.y;
        last.smooth = true;
      }
      curNodes.push({ x, y, inX: x2 - x, inY: y2 - y });
      prevCtrlX = x2;
      prevCtrlY = y2;
      cx = x;
      cy = y;
      prevCmd = upper;
    } else if (upper === 'Q') {
      const qx = (rel ? cx : 0) + nextNum();
      const qy = (rel ? cy : 0) + nextNum();
      const x = (rel ? cx : 0) + nextNum();
      const y = (rel ? cy : 0) + nextNum();
      const x1 = cx + (2 / 3) * (qx - cx);
      const y1 = cy + (2 / 3) * (qy - cy);
      const x2 = x + (2 / 3) * (qx - x);
      const y2 = y + (2 / 3) * (qy - y);
      if (curNodes.length > 0) {
        const last = curNodes[curNodes.length - 1];
        last.outX = x1 - last.x;
        last.outY = y1 - last.y;
      }
      curNodes.push({ x, y, inX: x2 - x, inY: y2 - y });
      prevCtrlX = qx;
      prevCtrlY = qy;
      cx = x;
      cy = y;
      prevCmd = upper;
    } else if (upper === 'T') {
      const qx = prevCmd === 'Q' || prevCmd === 'T' ? 2 * cx - prevCtrlX : cx;
      const qy = prevCmd === 'Q' || prevCmd === 'T' ? 2 * cy - prevCtrlY : cy;
      const x = (rel ? cx : 0) + nextNum();
      const y = (rel ? cy : 0) + nextNum();
      const x1 = cx + (2 / 3) * (qx - cx);
      const y1 = cy + (2 / 3) * (qy - cy);
      const x2 = x + (2 / 3) * (qx - x);
      const y2 = y + (2 / 3) * (qy - y);
      if (curNodes.length > 0) {
        const last = curNodes[curNodes.length - 1];
        last.outX = x1 - last.x;
        last.outY = y1 - last.y;
      }
      curNodes.push({ x, y, inX: x2 - x, inY: y2 - y });
      prevCtrlX = qx;
      prevCtrlY = qy;
      cx = x;
      cy = y;
      prevCmd = upper;
    } else if (upper === 'A') {
      const rx = nextNum();
      const ry = nextNum();
      const rot = nextNum();
      const large = nextNum();
      const sweep = nextNum();
      const x = (rel ? cx : 0) + nextNum();
      const y = (rel ? cy : 0) + nextNum();
      const arcs = arcToCubicSegments(cx, cy, rx, ry, rot, large, sweep, x, y);
      for (const a of arcs) {
        if (curNodes.length > 0) {
          const last = curNodes[curNodes.length - 1];
          last.outX = a.cp1x - last.x;
          last.outY = a.cp1y - last.y;
        }
        curNodes.push({ x: a.x, y: a.y, inX: a.cp2x - a.x, inY: a.cp2y - a.y });
      }
      cx = x;
      cy = y;
      prevCmd = upper;
    } else if (upper === 'Z') {
      // Merge closing duplicate point into node[0] preserving incoming handle
      if (curNodes.length > 2) {
        const first = curNodes[0];
        const last = curNodes[curNodes.length - 1];
        if (Math.hypot(first.x - last.x, first.y - last.y) < 0.1) {
          if (hasHandle(last.inX, last.inY)) {
            first.inX = last.inX;
            first.inY = last.inY;
          }
          curNodes.pop();
        }
      }
      flush(true);
      cx = startX;
      cy = startY;
      prevCmd = upper;
    } else {
      i++;
    }
  }
  flush(false);
  return subPaths;
}

function getInlineStyleValue(el: Element, prop: string): string | null {
  const styleAttr = el.getAttribute('style');
  if (!styleAttr) return null;
  const parts = styleAttr.split(';');
  for (const part of parts) {
    const [k, v] = part.split(':');
    if (k && v && k.trim().toLowerCase() === prop.toLowerCase()) {
      return v.trim();
    }
  }
  return null;
}

interface InheritedStyle {
  fill: string;
  stroke: string;
  strokeWidth: number;
  opacity: number;
}

function resolveColor(raw: string | null | undefined, fallback: string): string {
  if (!raw) return fallback;
  const val = raw.trim();
  if (!val || val === 'none' || val === 'transparent') return 'transparent';
  if (val.startsWith('url(')) return fallback;
  return val;
}

function buildNormalizedSubPathLayer(
  subPaths: ParsedSubPath[],
  style: InheritedStyle,
  name: string,
  id: string,
  groupId?: string
): ShapeLayer | null {
  if (subPaths.length === 0) return null;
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
  for (const sp of subPaths) {
    for (const n of sp.nodes) include(n.x, n.y);
    const segCount = sp.closed ? sp.nodes.length : sp.nodes.length - 1;
    for (let i = 0; i < segCount; i++) {
      const seg = getSegmentControlPoints(sp.nodes, i, sp.closed);
      if (!seg) continue;
      for (let s = 1; s < 16; s++) {
        const pt = sampleCubicBezier(seg.p0, seg.p1, seg.p2, seg.p3, s / 16);
        include(pt.x, pt.y);
      }
    }
  }

  let boxW = maxX - minX;
  let boxH = maxY - minY;
  let bx = minX;
  let by = minY;
  if (boxW < 4) {
    bx -= (4 - boxW) / 2;
    boxW = 4;
  }
  if (boxH < 4) {
    by -= (4 - boxH) / 2;
    boxH = 4;
  }

  const r4 = (v: number) => Math.round(v * 10000) / 10000;
  const normList = subPaths.map((sp) => ({
    closed: sp.closed,
    nodes: sp.nodes.map((n) => ({
      x: r4((n.x - bx) / boxW),
      y: r4((n.y - by) / boxH),
      ...(hasHandle(n.inX, n.inY)
        ? { inX: r4((n.inX ?? 0) / boxW), inY: r4((n.inY ?? 0) / boxH) }
        : {}),
      ...(hasHandle(n.outX, n.outY)
        ? { outX: r4((n.outX ?? 0) / boxW), outY: r4((n.outY ?? 0) / boxH) }
        : {}),
      ...(n.smooth ? { smooth: true } : {}),
    })),
  }));

  const isFillTransparent = style.fill === 'transparent';
  const strokeWidth = style.stroke !== 'transparent' ? Math.max(0.5, style.strokeWidth) : 0;

  return {
    id,
    type: 'path',
    name,
    x: bx,
    y: by,
    width: boxW,
    height: boxH,
    rotation: 0,
    opacity: Math.max(0, Math.min(1, style.opacity)),
    visible: true,
    locked: false,
    fill: isFillTransparent ? 'transparent' : style.fill,
    stroke: style.stroke !== 'transparent' ? style.stroke : '#A3E635',
    strokeWidth: isFillTransparent && strokeWidth === 0 ? 2 : strokeWidth,
    cornerRadius: 0,
    pathNodes: normList[0].nodes,
    pathClosed: normList[0].closed,
    ...(normList.length > 1 ? { pathSubPaths: normList } : {}),
    ...(groupId ? { groupId } : {}),
  };
}

/**
 * Parses an SVG string into editable vector ShapeLayers scaled and centered on the canvas.
 */
export function parseSvgToLayers(
  svgText: string,
  canvasWidth: number,
  canvasHeight: number,
  makeId: () => string,
  groupId?: string
): ShapeLayer[] {
  const parser = new DOMParser();
  const doc = parser.parseFromString(svgText, 'image/svg+xml');
  const svgEl = doc.querySelector('svg');
  if (!svgEl) return [];

  const collected: Array<{ subPaths: ParsedSubPath[]; style: InheritedStyle; name: string }> = [];

  const walk = (el: Element, parentMat: Mat2D, parentStyle: InheritedStyle) => {
    const tag = el.tagName.toLowerCase();
    if (tag === 'defs' || tag === 'clippath' || tag === 'mask' || tag === 'style' || tag === 'title' || tag === 'desc') {
      return;
    }

    const mat = mulMat(parentMat, parseTransformAttr(el.getAttribute('transform')));
    const rawFill = getInlineStyleValue(el, 'fill') ?? el.getAttribute('fill');
    const rawStroke = getInlineStyleValue(el, 'stroke') ?? el.getAttribute('stroke');
    const rawSw = getInlineStyleValue(el, 'stroke-width') ?? el.getAttribute('stroke-width');
    const rawOp = getInlineStyleValue(el, 'opacity') ?? el.getAttribute('opacity');

    const style: InheritedStyle = {
      fill: rawFill !== null ? resolveColor(rawFill, parentStyle.fill) : parentStyle.fill,
      stroke: rawStroke !== null ? resolveColor(rawStroke, parentStyle.stroke) : parentStyle.stroke,
      strokeWidth: rawSw !== null ? parseFloat(rawSw) || parentStyle.strokeWidth : parentStyle.strokeWidth,
      opacity: rawOp !== null ? parentStyle.opacity * (parseFloat(rawOp) || 1) : parentStyle.opacity,
    };

    const transformSubPaths = (sps: ParsedSubPath[]): ParsedSubPath[] =>
      sps.map((sp) => ({
        closed: sp.closed,
        nodes: sp.nodes.map((n) => {
          const p = applyMatPt(mat, n.x, n.y);
          const inV = hasHandle(n.inX, n.inY) ? applyMatVec(mat, n.inX ?? 0, n.inY ?? 0) : undefined;
          const outV = hasHandle(n.outX, n.outY) ? applyMatVec(mat, n.outX ?? 0, n.outY ?? 0) : undefined;
          return {
            x: p.x,
            y: p.y,
            ...(inV ? { inX: inV.x, inY: inV.y } : {}),
            ...(outV ? { outX: outV.x, outY: outV.y } : {}),
            ...(n.smooth ? { smooth: true } : {}),
          };
        }),
      }));

    if (tag === 'g' || tag === 'svg') {
      Array.from(el.children).forEach((child) => walk(child, mat, style));
      return;
    }

    let rawSubPaths: ParsedSubPath[] = [];
    let label = 'SVG Path';

    if (tag === 'path') {
      const d = el.getAttribute('d');
      if (d) rawSubPaths = parseSvgPathD(d);
    } else if (tag === 'rect') {
      const x = parseFloat(el.getAttribute('x') || '0');
      const y = parseFloat(el.getAttribute('y') || '0');
      const w = parseFloat(el.getAttribute('width') || '0');
      const h = parseFloat(el.getAttribute('height') || '0');
      const rx = parseFloat(el.getAttribute('rx') || el.getAttribute('ry') || '0');
      if (w > 0 && h > 0) {
        const converted = shapeToVectorPath({ type: 'rect', width: w, height: h, cornerRadius: rx });
        if (converted) {
          rawSubPaths = [
            {
              closed: true,
              nodes: converted.pathNodes.map((n) => ({
                x: x + n.x * w,
                y: y + n.y * h,
                ...(hasNormHandle(n.inX, n.inY) ? { inX: (n.inX ?? 0) * w, inY: (n.inY ?? 0) * h } : {}),
                ...(hasNormHandle(n.outX, n.outY) ? { outX: (n.outX ?? 0) * w, outY: (n.outY ?? 0) * h } : {}),
                ...(n.smooth ? { smooth: true } : {}),
              })),
            },
          ];
        }
        label = 'SVG Rect';
      }
    } else if (tag === 'circle' || tag === 'ellipse') {
      const cx = parseFloat(el.getAttribute('cx') || '0');
      const cy = parseFloat(el.getAttribute('cy') || '0');
      const rx = tag === 'circle' ? parseFloat(el.getAttribute('r') || '0') : parseFloat(el.getAttribute('rx') || '0');
      const ry = tag === 'circle' ? rx : parseFloat(el.getAttribute('ry') || '0');
      if (rx > 0 && ry > 0) {
        const k = 0.5522847498;
        rawSubPaths = [
          {
            closed: true,
            nodes: [
              { x: cx, y: cy - ry, inX: -rx * k, inY: 0, outX: rx * k, outY: 0, smooth: true },
              { x: cx + rx, y: cy, inX: 0, inY: -ry * k, outX: 0, outY: ry * k, smooth: true },
              { x: cx, y: cy + ry, inX: rx * k, inY: 0, outX: -rx * k, outY: 0, smooth: true },
              { x: cx - rx, y: cy, inX: 0, inY: ry * k, outX: 0, outY: -ry * k, smooth: true },
            ],
          },
        ];
        label = tag === 'circle' ? 'SVG Circle' : 'SVG Ellipse';
      }
    } else if (tag === 'polygon' || tag === 'polyline') {
      const ptsStr = el.getAttribute('points') || '';
      const nums = ptsStr
        .trim()
        .split(/[\s,]+/)
        .filter(Boolean)
        .map(Number);
      const nodes: AbsPathNode[] = [];
      for (let k = 0; k + 1 < nums.length; k += 2) {
        nodes.push({ x: nums[k], y: nums[k + 1] });
      }
      if (nodes.length >= 2) {
        rawSubPaths = [{ nodes, closed: tag === 'polygon' }];
        label = tag === 'polygon' ? 'SVG Polygon' : 'SVG Polyline';
      }
    } else if (tag === 'line') {
      const x1 = parseFloat(el.getAttribute('x1') || '0');
      const y1 = parseFloat(el.getAttribute('y1') || '0');
      const x2 = parseFloat(el.getAttribute('x2') || '0');
      const y2 = parseFloat(el.getAttribute('y2') || '0');
      rawSubPaths = [{ nodes: [{ x: x1, y: y1 }, { x: x2, y: y2 }], closed: false }];
      label = 'SVG Line';
    }

    if (rawSubPaths.length > 0) {
      collected.push({
        subPaths: transformSubPaths(rawSubPaths),
        style: {
          ...style,
          strokeWidth: style.strokeWidth * Math.hypot(mat[0], mat[1]),
        },
        name: el.getAttribute('id') || label,
      });
    }
  };

  walk(svgEl, IDENTITY_MAT, {
    fill: '#84CC16',
    stroke: 'transparent',
    strokeWidth: 0,
    opacity: 1,
  });

  if (collected.length === 0) return [];

  // Compute combined bounding box to scale & center harmoniously inside canvas
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const item of collected) {
    for (const sp of item.subPaths) {
      for (const n of sp.nodes) {
        if (n.x < minX) minX = n.x;
        if (n.y < minY) minY = n.y;
        if (n.x > maxX) maxX = n.x;
        if (n.y > maxY) maxY = n.y;
      }
    }
  }
  const srcW = Math.max(1, maxX - minX);
  const srcH = Math.max(1, maxY - minY);
  const maxTargetW = canvasWidth * 0.56;
  const maxTargetH = canvasHeight * 0.56;
  const scale = Math.min(maxTargetW / srcW, maxTargetH / srcH);
  const offsetX = (canvasWidth - srcW * scale) / 2 - minX * scale;
  const offsetY = (canvasHeight - srcH * scale) / 2 - minY * scale;

  const sharedGroup = collected.length > 1 ? groupId : undefined;
  const layers: ShapeLayer[] = [];

  for (const item of collected) {
    const scaled: ParsedSubPath[] = item.subPaths.map((sp) => ({
      closed: sp.closed,
      nodes: sp.nodes.map((n) => ({
        x: n.x * scale + offsetX,
        y: n.y * scale + offsetY,
        ...(hasHandle(n.inX, n.inY) ? { inX: (n.inX ?? 0) * scale, inY: (n.inY ?? 0) * scale } : {}),
        ...(hasHandle(n.outX, n.outY) ? { outX: (n.outX ?? 0) * scale, outY: (n.outY ?? 0) * scale } : {}),
        ...(n.smooth ? { smooth: true } : {}),
      })),
    }));
    const layer = buildNormalizedSubPathLayer(
      scaled,
      { ...item.style, strokeWidth: item.style.strokeWidth * scale },
      item.name,
      makeId(),
      sharedGroup
    );
    if (layer) layers.push(layer);
  }

  return layers;
}

// ---------------------------------------------------------------------------
// Real SVG Exporter (Canvas -> clean standards-compliant SVG string)
// ---------------------------------------------------------------------------

function escapeXml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function buildSvgGradientDef(id: string, grad: GradientFill): string {
  const geom = getGradientBoxGeometry(grad, 100, 100);
  const stopsXml = getNormalizedStops(grad)
    .map((s) => {
      const op = s.opacity ?? 1;
      const opAttr = op < 0.999 ? ` stop-opacity="${op.toFixed(3)}"` : '';
      return `<stop offset="${(s.offset * 100).toFixed(1)}%" stop-color="${escapeXml(s.color)}"${opAttr} />`;
    })
    .join('');

  if (geom.type === 'radial') {
    return `<radialGradient id="${id}" cx="${geom.center.x.toFixed(1)}%" cy="${geom.center.y.toFixed(1)}%" r="${geom.radius.toFixed(1)}%">${stopsXml}</radialGradient>`;
  }

  return `<linearGradient id="${id}" x1="${geom.start.x.toFixed(1)}%" y1="${geom.start.y.toFixed(1)}%" x2="${geom.end.x.toFixed(1)}%" y2="${geom.end.y.toFixed(1)}%">${stopsXml}</linearGradient>`;
}

function buildNormalizedSubPathsD(
  subPaths: Array<{ nodes: VectorPathNode[]; closed: boolean }>,
  w: number,
  h: number
): string {
  const f = (v: number) => v.toFixed(2);
  return subPaths
    .map((sp) => {
      const nodes = sp.nodes;
      if (!nodes || nodes.length === 0) return '';
      let d = `M ${f(nodes[0].x * w)} ${f(nodes[0].y * h)}`;
      const segCount = sp.closed ? nodes.length : nodes.length - 1;
      for (let i = 0; i < segCount; i++) {
        const a = nodes[i];
        const b = nodes[sp.closed ? (i + 1) % nodes.length : i + 1];
        if (hasHandle(a.outX, a.outY) || hasHandle(b.inX, b.inY)) {
          d += ` C ${f((a.x + (a.outX ?? 0)) * w)} ${f((a.y + (a.outY ?? 0)) * h)}, ${f((b.x + (b.inX ?? 0)) * w)} ${f((b.y + (b.inY ?? 0)) * h)}, ${f(b.x * w)} ${f(b.y * h)}`;
        } else {
          d += ` L ${f(b.x * w)} ${f(b.y * h)}`;
        }
      }
      if (sp.closed && nodes.length >= 2) d += ' Z';
      return d;
    })
    .filter(Boolean)
    .join(' ');
}

function strokeDashAttr(layer: ShapeLayer): string {
  if (!layer.strokeWidth || layer.strokeWidth <= 0) return '';
  if (layer.strokeStyle === 'dashed') return ` stroke-dasharray="${layer.strokeWidth * 3} ${layer.strokeWidth * 2}"`;
  if (layer.strokeStyle === 'dotted') return ` stroke-dasharray="1 ${layer.strokeWidth * 2.2}" stroke-linecap="round"`;
  return '';
}

function buildSvgOpacityFadeMaskDef(
  maskId: string,
  gradId: string,
  cfg: PhotoOpacityFadeConfig,
  w: number,
  h: number
): string {
  const safeW = Math.max(1, w);
  const safeH = Math.max(1, h);
  const pad = Math.max(40, Math.max(safeW, safeH) * 0.5);
  const sx = cfg.startX * safeW;
  const sy = cfg.startY * safeH;
  const ex = cfg.endX * safeW;
  const ey = cfg.endY * safeH;
  const aStart = cfg.invert ? 0 : 1;
  const aEnd = cfg.invert ? 1 : 0;
  const soft = Math.max(0.02, Math.min(1, cfg.softness));
  const holdStop = Math.max(0, Math.min(0.92, (1 - soft) * 0.48));
  const endStop = Math.min(1, Math.max(holdStop + 0.04, 1 - (1 - soft) * 0.48));
  const midStop = (holdStop + endStop) * 0.5;
  const aMid = (aStart + aEnd) * 0.5;
  const stops = [
    `<stop offset="0%" stop-color="#FFFFFF" stop-opacity="${aStart.toFixed(3)}" />`,
    holdStop > 0.01 ? `<stop offset="${(holdStop * 100).toFixed(1)}%" stop-color="#FFFFFF" stop-opacity="${aStart.toFixed(3)}" />` : '',
    `<stop offset="${(midStop * 100).toFixed(1)}%" stop-color="#FFFFFF" stop-opacity="${aMid.toFixed(3)}" />`,
    endStop < 0.99 ? `<stop offset="${(endStop * 100).toFixed(1)}%" stop-color="#FFFFFF" stop-opacity="${aEnd.toFixed(3)}" />` : '',
    `<stop offset="100%" stop-color="#FFFFFF" stop-opacity="${aEnd.toFixed(3)}" />`,
  ].join('');
  const gradDef =
    cfg.mode === 'radial'
      ? `<radialGradient id="${gradId}" gradientUnits="userSpaceOnUse" cx="${sx.toFixed(2)}" cy="${sy.toFixed(2)}" r="${Math.max(4, Math.hypot(ex - sx, ey - sy)).toFixed(2)}">${stops}</radialGradient>`
      : `<linearGradient id="${gradId}" gradientUnits="userSpaceOnUse" x1="${sx.toFixed(2)}" y1="${sy.toFixed(2)}" x2="${ex.toFixed(2)}" y2="${ey.toFixed(2)}">${stops}</linearGradient>`;
  const maskDef = `<mask id="${maskId}" maskUnits="userSpaceOnUse" x="${(-pad).toFixed(1)}" y="${(-pad).toFixed(1)}" width="${(safeW + pad * 2).toFixed(1)}" height="${(safeH + pad * 2).toFixed(1)}"><rect x="${(-pad).toFixed(1)}" y="${(-pad).toFixed(1)}" width="${(safeW + pad * 2).toFixed(1)}" height="${(safeH + pad * 2).toFixed(1)}" fill="url(#${gradId})" /></mask>`;
  return `${gradDef}${maskDef}`;
}

function computeLayerWorldBounds(layer: CanvasLayer): { minX: number; minY: number; maxX: number; maxY: number } {
  const strokePad =
    layer.type !== 'image' ? Math.max(0, ((layer as ShapeLayer | TextLayer).strokeWidth || 0) / 2) : 0;
  const shadowPad = layer.shadowEnabled
    ? Math.max(
        0,
        (layer.shadowBlur || 0) * 0.75 +
          Math.max(0, layer.shadowSpread || 0) +
          Math.max(Math.abs(layer.shadowOffsetX || 0), Math.abs(layer.shadowOffsetY || 0))
      )
    : 0;
  const pad = strokePad + shadowPad;
  const rad = ((layer.rotation || 0) * Math.PI) / 180;
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);
  const corners = [
    [0, 0],
    [layer.width, 0],
    [layer.width, layer.height],
    [0, layer.height],
  ].map(([lx, ly]) => ({
    x: layer.x + lx * cos - ly * sin,
    y: layer.y + lx * sin + ly * cos,
  }));
  return {
    minX: Math.min(...corners.map((c) => c.x)) - pad,
    minY: Math.min(...corners.map((c) => c.y)) - pad,
    maxX: Math.max(...corners.map((c) => c.x)) + pad,
    maxY: Math.max(...corners.map((c) => c.y)) + pad,
  };
}

export function exportCanvasToSvg(
  canvas: CanvasConfig,
  layers: CanvasLayer[],
  options: {
    transparentBg?: boolean;
    layerIds?: string[];
    cropToBounds?: boolean;
    padding?: number;
  } = {}
): string {
  const defs: string[] = [];
  const body: string[] = [];
  let gradIdx = 0;
  let maskIdx = 0;
  let filterIdx = 0;

  const filterSet = options.layerIds && options.layerIds.length > 0 ? new Set(options.layerIds) : null;
  const exportLayers = layers.filter((l) => l.visible && (!filterSet || filterSet.has(l.id)));

  let viewX = 0;
  let viewY = 0;
  let viewW = canvas.width;
  let viewH = canvas.height;

  if (options.cropToBounds && exportLayers.length > 0) {
    const pad = Math.max(0, options.padding ?? 0);
    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;
    for (const l of exportLayers) {
      const b = computeLayerWorldBounds(l);
      if (b.minX < minX) minX = b.minX;
      if (b.minY < minY) minY = b.minY;
      if (b.maxX > maxX) maxX = b.maxX;
      if (b.maxY > maxY) maxY = b.maxY;
    }
    if (Number.isFinite(minX) && Number.isFinite(minY)) {
      viewX = minX - pad;
      viewY = minY - pad;
      viewW = Math.max(1, maxX - minX + pad * 2);
      viewH = Math.max(1, maxY - minY + pad * 2);
    }
  }

  if (!options.transparentBg) {
    if (canvas.backgroundGradient && canvas.backgroundGradient.enabled) {
      const gid = `bg-grad-${gradIdx++}`;
      defs.push(buildSvgGradientDef(gid, canvas.backgroundGradient));
      body.push(`<rect x="0" y="0" width="${canvas.width}" height="${canvas.height}" fill="url(#${gid})" />`);
    } else {
      body.push(
        `<rect x="0" y="0" width="${canvas.width}" height="${canvas.height}" fill="${escapeXml(canvas.backgroundColor || '#090B09')}" />`
      );
    }
  }

  for (const layer of exportLayers) {
    const tx = layer.x;
    const ty = layer.y;
    const rot = layer.rotation || 0;
    const transform =
      rot !== 0
        ? `transform="translate(${tx.toFixed(2)} ${ty.toFixed(2)}) rotate(${rot.toFixed(2)})"`
        : `transform="translate(${tx.toFixed(2)} ${ty.toFixed(2)})"`;
    const opAttr = layer.opacity < 0.999 ? ` opacity="${layer.opacity.toFixed(3)}"` : '';
    let maskAttr = '';
    if (isOpacityFadeActive(layer.opacityFade)) {
      const mid = `fade-mask-${maskIdx++}`;
      const mgid = `fade-grad-${gradIdx++}`;
      defs.push(buildSvgOpacityFadeMaskDef(mid, mgid, normalizeOpacityFade(layer.opacityFade), layer.width, layer.height));
      maskAttr = ` mask="url(#${mid})"`;
    }
    let filterAttr = '';
    if (layer.shadowEnabled) {
      const fid = `drop-shadow-${filterIdx++}`;
      defs.push(buildSvgDropShadowFilterDef(fid, layer));
      filterAttr = ` filter="url(#${fid})"`;
    }

    if (layer.type === 'image') {
      const img = layer as ImageLayer;
      if (img.patternConfig) {
        const pid = `pat-${maskIdx++}`;
        const { defMarkup, bgColor } = buildPatternSvgDef(img.patternConfig, pid);
        defs.push(defMarkup);
        const w = img.width;
        const h = img.height;
        let frameClipAttr = '';
        if (img.frameShape && img.frameShape !== 'none') {
          const cid = `pat-clip-${maskIdx++}`;
          let shapeEl = '';
          if (img.frameShape === 'circle') {
            shapeEl = `<ellipse cx="${(w / 2).toFixed(2)}" cy="${(h / 2).toFixed(2)}" rx="${(w / 2).toFixed(2)}" ry="${(h / 2).toFixed(2)}" />`;
          } else if (img.frameShape === 'pill') {
            const r = Math.min(w, h) / 2;
            shapeEl = `<rect width="${w.toFixed(2)}" height="${h.toFixed(2)}" rx="${r.toFixed(2)}" ry="${r.toFixed(2)}" />`;
          } else if (img.frameShape === 'rounded') {
            const r = Math.min(w / 2, h / 2, Math.max(0, img.cornerRadius || 24));
            shapeEl = `<rect width="${w.toFixed(2)}" height="${h.toFixed(2)}" rx="${r.toFixed(2)}" ry="${r.toFixed(2)}" />`;
          } else if (img.frameShape === 'diamond') {
            shapeEl = `<polygon points="${(w / 2).toFixed(2)},0 ${w.toFixed(2)},${(h / 2).toFixed(2)} ${(w / 2).toFixed(2)},${h.toFixed(2)} 0,${(h / 2).toFixed(2)}" />`;
          } else if (img.frameShape === 'hexagon') {
            shapeEl = `<polygon points="${(w * 0.25).toFixed(2)},0 ${(w * 0.75).toFixed(2)},0 ${w.toFixed(2)},${(h / 2).toFixed(2)} ${(w * 0.75).toFixed(2)},${h.toFixed(2)} ${(w * 0.25).toFixed(2)},${h.toFixed(2)} 0,${(h / 2).toFixed(2)}" />`;
          } else if (img.frameShape === 'arch') {
            const r = Math.min(w / 2, h);
            shapeEl = `<path d="M0 ${h.toFixed(2)} V${r.toFixed(2)} A${r.toFixed(2)} ${r.toFixed(2)} 0 0 1 ${w.toFixed(2)} ${r.toFixed(2)} V${h.toFixed(2)} Z" />`;
          }
          if (shapeEl) {
            defs.push(`<clipPath id="${cid}">${shapeEl}</clipPath>`);
            frameClipAttr = ` clip-path="url(#${cid})"`;
          }
        }
        const bgRect = bgColor
          ? `<rect width="${w.toFixed(2)}" height="${h.toFixed(2)}" fill="${bgColor}" />`
          : '';
        body.push(
          `<g ${transform}${opAttr}${maskAttr}${filterAttr}${frameClipAttr}>${bgRect}<rect width="${w.toFixed(2)}" height="${h.toFixed(2)}" fill="url(#${pid})" /></g>`
        );
        continue;
      }
      if (img.src) {
        body.push(
          `<image ${transform}${opAttr}${maskAttr}${filterAttr} width="${img.width.toFixed(2)}" height="${img.height.toFixed(2)}" href="${escapeXml(img.src)}" preserveAspectRatio="xMidYMid slice" />`
        );
      }
      continue;
    }

    if (layer.type === 'text') {
      const t = layer as TextLayer;
      const lines = (t.text || '').split('\n');
      const alignAnchor =
        t.textAlign === 'center' ? 'middle' : t.textAlign === 'right' ? 'end' : 'start';
      const anchorX =
        t.textAlign === 'center' ? t.width / 2 : t.textAlign === 'right' ? t.width : 0;
      const lh = (t.lineHeight || 1.2) * t.fontSize;
      const fontStyle = t.fontStyle === 'italic' ? ' font-style="italic"' : '';
      const letterSpacing = t.letterSpacing ? ` letter-spacing="${t.letterSpacing}"` : '';
      let fillAttr = escapeXml(t.fill);
      if (t.fillGradient && t.fillGradient.enabled) {
        const gid = `txt-grad-${gradIdx++}`;
        defs.push(buildSvgGradientDef(gid, t.fillGradient));
        fillAttr = `url(#${gid})`;
      }
      const strokeAttr =
        t.strokeWidth > 0
          ? ` stroke="${escapeXml(t.stroke)}" stroke-width="${t.strokeWidth}" paint-order="stroke"`
          : '';
      const tspans = lines
        .map(
          (line, idx) =>
            `<tspan x="${anchorX.toFixed(2)}" dy="${idx === 0 ? (t.fontSize * 0.85).toFixed(2) : lh.toFixed(2)}">${escapeXml(line || ' ')}</tspan>`
        )
        .join('');
      body.push(
        `<text ${transform}${opAttr}${maskAttr}${filterAttr} font-family="${escapeXml(t.fontFamily)}, sans-serif" font-size="${t.fontSize}" font-weight="${t.fontWeight}"${fontStyle}${letterSpacing} text-anchor="${alignAnchor}" fill="${fillAttr}"${strokeAttr}>${tspans}</text>`
      );
      continue;
    }

    // ShapeLayer
    const sh = layer as ShapeLayer;
    let fillAttr = sh.fill && sh.fill !== 'transparent' ? escapeXml(sh.fill) : 'none';
    if (sh.fillGradient && sh.fillGradient.enabled) {
      const gid = `sh-grad-${gradIdx++}`;
      defs.push(buildSvgGradientDef(gid, sh.fillGradient));
      fillAttr = `url(#${gid})`;
    }
    const strokeAttr =
      sh.strokeWidth > 0 && sh.stroke !== 'transparent'
        ? ` stroke="${escapeXml(sh.stroke)}" stroke-width="${sh.strokeWidth}" stroke-linejoin="round"${strokeDashAttr(sh)}`
        : '';

    if (isResizeFrameActive(sh) && sh.resizeFrame) {
      body.push(
        buildResizeFrameSvgMarkup(
          sh.width,
          sh.height,
          sh.stroke,
          sh.strokeWidth,
          sh.strokeStyle,
          sh.resizeFrame,
          sh.cornerRadius || 0,
          `${transform}${opAttr}${maskAttr}${filterAttr}`
        )
      );
      continue;
    }

    if (sh.type === 'icon' && sh.iconId) {
      const def = VECTOR_ICON_MAP[sh.iconId];
      if (def) {
        const vbW = def.viewBoxW ?? 24;
        const vbH = def.viewBoxH ?? 24;
        const sx = sh.width / vbW;
        const sy = sh.height / vbH;
        const avgScale = Math.max(0.01, (sx + sy) / 2);
        const iconStrokeColor =
          sh.strokeWidth > 0 && sh.stroke !== 'transparent' ? escapeXml(sh.stroke) : null;
        const strokeOnlyColor =
          sh.fillGradient && sh.fillGradient.enabled
            ? escapeXml(sh.fillGradient.from)
            : sh.fill && sh.fill !== 'transparent'
              ? escapeXml(sh.fill)
              : iconStrokeColor || 'none';
        const isMultiColor = Boolean(def.colorSlots && def.colorSlots.length > 0);
        const pathsMarkup = def.paths
          .map((p) => {
            const slotColor =
              isMultiColor && p.colorSlot
                ? escapeXml(resolveIconPathColor(def, p, sh.iconColors, sh.fill))
                : null;
            if (p.mode === 'stroke') {
              const sw = p.strokeOnlyWidth ?? 2;
              const cap = p.strokeLinecap ?? 'round';
              const join = p.strokeLinejoin ?? 'round';
              return `<path d="${p.d}" fill="none" stroke="${slotColor ?? strokeOnlyColor}" stroke-width="${sw}" stroke-linecap="${cap}" stroke-linejoin="${join}" />`;
            }
            const op = p.fillOpacity != null && p.fillOpacity < 1 ? ` fill-opacity="${p.fillOpacity}"` : '';
            const fr = p.fillRule === 'evenodd' ? ' fill-rule="evenodd"' : '';
            const st = iconStrokeColor
              ? ` stroke="${iconStrokeColor}" stroke-width="${(sh.strokeWidth / avgScale).toFixed(2)}" stroke-linejoin="round"`
              : '';
            return `<path d="${p.d}" fill="${slotColor ?? fillAttr}"${fr}${op}${st} />`;
          })
          .join('');
        body.push(
          `<g ${transform}${opAttr}${maskAttr}${filterAttr}><g transform="scale(${sx.toFixed(4)} ${sy.toFixed(4)})">${pathsMarkup}</g></g>`
        );
        continue;
      }
    }

    if (sh.type === 'path') {
      const subPaths =
        sh.pathSubPaths && sh.pathSubPaths.length > 0
          ? sh.pathSubPaths
          : sh.pathNodes && sh.pathNodes.length >= 2
            ? [{ nodes: sh.pathNodes, closed: Boolean(sh.pathClosed) }]
            : [];
      const d = buildNormalizedSubPathsD(subPaths, sh.width, sh.height);
      const fillRule = subPaths.length > 1 ? ' fill-rule="evenodd"' : '';
      body.push(
        `<path ${transform}${opAttr}${maskAttr}${filterAttr} d="${d}" fill="${fillAttr}"${fillRule}${strokeAttr} />`
      );
    } else if (sh.type === 'line') {
      const yMid = sh.height / 2;
      const lineColor = sh.stroke && sh.stroke !== 'transparent' ? sh.stroke : sh.fill;
      body.push(
        `<line ${transform}${opAttr}${maskAttr}${filterAttr} x1="0" y1="${yMid.toFixed(2)}" x2="${sh.width.toFixed(2)}" y2="${yMid.toFixed(2)}" stroke="${escapeXml(lineColor)}" stroke-width="${Math.max(1, sh.strokeWidth || sh.height)}" stroke-linecap="round"${strokeDashAttr(sh)} />`
      );
    } else {
      const conv = shapeToVectorPath(sh);
      if (conv) {
        const d = buildNormalizedSubPathsD(
          [{ nodes: conv.pathNodes, closed: conv.pathClosed }],
          sh.width,
          sh.height
        );
        body.push(`<path ${transform}${opAttr}${maskAttr}${filterAttr} d="${d}" fill="${fillAttr}"${strokeAttr} />`);
      } else {
        body.push(
          `<rect ${transform}${opAttr}${maskAttr}${filterAttr} width="${sh.width.toFixed(2)}" height="${sh.height.toFixed(2)}" rx="${sh.cornerRadius || 0}" fill="${fillAttr}"${strokeAttr} />`
        );
      }
    }
  }

  const defsBlock = defs.length > 0 ? `<defs>${defs.join('')}</defs>` : '';
  return `<?xml version="1.0" encoding="UTF-8"?>\n<svg xmlns="http://www.w3.org/2000/svg" width="${Math.round(viewW)}" height="${Math.round(viewH)}" viewBox="${viewX.toFixed(2)} ${viewY.toFixed(2)} ${viewW.toFixed(2)} ${viewH.toFixed(2)}">${defsBlock}${body.join('')}</svg>`;
}
