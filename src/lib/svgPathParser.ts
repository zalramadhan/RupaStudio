import type { Ring } from 'polygon-clipping';

interface Pt {
  x: number;
  y: number;
}

const TOKEN_RE = /[MmLlHhVvCcSsQqTtAaZz]|[-+]?(?:\d+\.?\d*|\.\d+)(?:[eE][-+]?\d+)?/g;

function tokenizeSvgPath(d: string): string[] {
  return d.match(TOKEN_RE) ?? [];
}

function isCmd(tok: string): boolean {
  return tok.length === 1 && /[MmLlHhVvCcSsQqTtAaZz]/.test(tok);
}

function sampleCubic(p0: Pt, p1: Pt, p2: Pt, p3: Pt, steps: number): Pt[] {
  const out: Pt[] = [];
  for (let i = 1; i <= steps; i++) {
    const t = i / steps;
    const mt = 1 - t;
    out.push({
      x: mt * mt * mt * p0.x + 3 * mt * mt * t * p1.x + 3 * mt * t * t * p2.x + t * t * t * p3.x,
      y: mt * mt * mt * p0.y + 3 * mt * mt * t * p1.y + 3 * mt * t * t * p2.y + t * t * t * p3.y,
    });
  }
  return out;
}

function sampleQuad(p0: Pt, p1: Pt, p2: Pt, steps: number): Pt[] {
  const out: Pt[] = [];
  for (let i = 1; i <= steps; i++) {
    const t = i / steps;
    const mt = 1 - t;
    out.push({
      x: mt * mt * p0.x + 2 * mt * t * p1.x + t * t * p2.x,
      y: mt * mt * p0.y + 2 * mt * t * p1.y + t * t * p2.y,
    });
  }
  return out;
}

/** SVG elliptical arc (endpoint parameterization) -> sampled polyline points */
function sampleSvgArc(
  x1: number,
  y1: number,
  rxRaw: number,
  ryRaw: number,
  phiDeg: number,
  largeArcFlag: number,
  sweepFlag: number,
  x2: number,
  y2: number,
): Pt[] {
  if (Math.hypot(x2 - x1, y2 - y1) < 1e-6) return [];
  let rx = Math.abs(rxRaw);
  let ry = Math.abs(ryRaw);
  if (rx < 1e-6 || ry < 1e-6) return [{ x: x2, y: y2 }];

  const phi = (phiDeg * Math.PI) / 180;
  const cosP = Math.cos(phi);
  const sinP = Math.sin(phi);

  const dx2 = (x1 - x2) / 2;
  const dy2 = (y1 - y2) / 2;
  const x1p = cosP * dx2 + sinP * dy2;
  const y1p = -sinP * dx2 + cosP * dy2;

  // Ensure radii are large enough
  const lambda = (x1p * x1p) / (rx * rx) + (y1p * y1p) / (ry * ry);
  if (lambda > 1) {
    const sq = Math.sqrt(lambda);
    rx *= sq;
    ry *= sq;
  }

  const rx2 = rx * rx;
  const ry2 = ry * ry;
  const x1p2 = x1p * x1p;
  const y1p2 = y1p * y1p;
  const sign = largeArcFlag === sweepFlag ? -1 : 1;
  const num = Math.max(0, rx2 * ry2 - rx2 * y1p2 - ry2 * x1p2);
  const den = Math.max(1e-12, rx2 * y1p2 + ry2 * x1p2);
  const coef = sign * Math.sqrt(num / den);

  const cxp = coef * ((rx * y1p) / ry);
  const cyp = coef * (-(ry * x1p) / rx);

  const cx = cosP * cxp - sinP * cyp + (x1 + x2) / 2;
  const cy = sinP * cxp + cosP * cyp + (y1 + y2) / 2;

  const angleBetween = (ux: number, uy: number, vx: number, vy: number) => {
    const n = Math.hypot(ux, uy) * Math.hypot(vx, vy);
    if (n < 1e-12) return 0;
    const c = Math.max(-1, Math.min(1, (ux * vx + uy * vy) / n));
    const s = ux * vy - uy * vx < 0 ? -1 : 1;
    return s * Math.acos(c);
  };

  const ux = (x1p - cxp) / rx;
  const uy = (y1p - cyp) / ry;
  const vx = (-x1p - cxp) / rx;
  const vy = (-y1p - cyp) / ry;

  const theta1 = angleBetween(1, 0, ux, uy);
  let dTheta = angleBetween(ux, uy, vx, vy);
  if (sweepFlag === 0 && dTheta > 0) dTheta -= Math.PI * 2;
  else if (sweepFlag === 1 && dTheta < 0) dTheta += Math.PI * 2;

  const steps = Math.max(6, Math.min(36, Math.ceil(Math.abs(dTheta) / (Math.PI / 14))));
  const pts: Pt[] = [];
  for (let i = 1; i <= steps; i++) {
    const th = theta1 + (dTheta * i) / steps;
    const ex = rx * Math.cos(th);
    const ey = ry * Math.sin(th);
    pts.push({
      x: cosP * ex - sinP * ey + cx,
      y: sinP * ex + cosP * ey + cy,
    });
  }
  return pts;
}

export interface ParsedSvgSubPath {
  points: Pt[];
  closed: boolean;
}

/** Parse any standard SVG path `d` string into sampled polylines */
export function parseSvgPathToSubPaths(d: string, curveSteps = 10): ParsedSvgSubPath[] {
  const tokens = tokenizeSvgPath(d);
  const subPaths: ParsedSvgSubPath[] = [];
  let current: Pt[] = [];
  let cx = 0;
  let cy = 0;
  let sx = 0;
  let sy = 0;
  let lastCmd = '';
  let lastCtrl: Pt | null = null;
  let i = 0;

  const nextNum = (): number => {
    const v = parseFloat(tokens[i++]);
    return Number.isFinite(v) ? v : 0;
  };

  const hasMoreNums = (): boolean => i < tokens.length && !isCmd(tokens[i]);

  const flush = (closed: boolean) => {
    if (current.length >= 2) {
      subPaths.push({ points: current, closed });
    }
    current = [];
  };

  while (i < tokens.length) {
    let cmd = lastCmd;
    if (isCmd(tokens[i])) {
      cmd = tokens[i++];
    } else if (!cmd) {
      break;
    }

    const rel = cmd === cmd.toLowerCase();
    const upper = cmd.toUpperCase();

    if (upper === 'Z') {
      flush(true);
      cx = sx;
      cy = sy;
      lastCtrl = null;
      lastCmd = upper;
      continue;
    }

    if (upper === 'M') {
      let first = true;
      while (hasMoreNums()) {
        const x = nextNum() + (rel ? cx : 0);
        const y = nextNum() + (rel ? cy : 0);
        if (first) {
          flush(false);
          current = [{ x, y }];
          sx = x;
          sy = y;
          first = false;
        } else {
          current.push({ x, y });
        }
        cx = x;
        cy = y;
      }
      lastCtrl = null;
      lastCmd = rel ? 'l' : 'L';
      continue;
    }

    if (upper === 'L') {
      while (hasMoreNums()) {
        const x = nextNum() + (rel ? cx : 0);
        const y = nextNum() + (rel ? cy : 0);
        current.push({ x, y });
        cx = x;
        cy = y;
      }
      lastCtrl = null;
      lastCmd = cmd;
      continue;
    }

    if (upper === 'H') {
      while (hasMoreNums()) {
        const x = nextNum() + (rel ? cx : 0);
        current.push({ x, y: cy });
        cx = x;
      }
      lastCtrl = null;
      lastCmd = cmd;
      continue;
    }

    if (upper === 'V') {
      while (hasMoreNums()) {
        const y = nextNum() + (rel ? cy : 0);
        current.push({ x: cx, y });
        cy = y;
      }
      lastCtrl = null;
      lastCmd = cmd;
      continue;
    }

    if (upper === 'C') {
      while (hasMoreNums()) {
        const x1 = nextNum() + (rel ? cx : 0);
        const y1 = nextNum() + (rel ? cy : 0);
        const x2 = nextNum() + (rel ? cx : 0);
        const y2 = nextNum() + (rel ? cy : 0);
        const x = nextNum() + (rel ? cx : 0);
        const y = nextNum() + (rel ? cy : 0);
        current.push(...sampleCubic({ x: cx, y: cy }, { x: x1, y: y1 }, { x: x2, y: y2 }, { x, y }, curveSteps));
        lastCtrl = { x: x2, y: y2 };
        cx = x;
        cy = y;
      }
      lastCmd = cmd;
      continue;
    }

    if (upper === 'S') {
      while (hasMoreNums()) {
        const isSmoothPrev = lastCmd.toUpperCase() === 'C' || lastCmd.toUpperCase() === 'S';
        const x1 = isSmoothPrev && lastCtrl ? 2 * cx - lastCtrl.x : cx;
        const y1 = isSmoothPrev && lastCtrl ? 2 * cy - lastCtrl.y : cy;
        const x2 = nextNum() + (rel ? cx : 0);
        const y2 = nextNum() + (rel ? cy : 0);
        const x = nextNum() + (rel ? cx : 0);
        const y = nextNum() + (rel ? cy : 0);
        current.push(...sampleCubic({ x: cx, y: cy }, { x: x1, y: y1 }, { x: x2, y: y2 }, { x, y }, curveSteps));
        lastCtrl = { x: x2, y: y2 };
        cx = x;
        cy = y;
      }
      lastCmd = cmd;
      continue;
    }

    if (upper === 'Q') {
      while (hasMoreNums()) {
        const x1 = nextNum() + (rel ? cx : 0);
        const y1 = nextNum() + (rel ? cy : 0);
        const x = nextNum() + (rel ? cx : 0);
        const y = nextNum() + (rel ? cy : 0);
        current.push(...sampleQuad({ x: cx, y: cy }, { x: x1, y: y1 }, { x, y }, curveSteps));
        lastCtrl = { x: x1, y: y1 };
        cx = x;
        cy = y;
      }
      lastCmd = cmd;
      continue;
    }

    if (upper === 'T') {
      while (hasMoreNums()) {
        const isSmoothPrev = lastCmd.toUpperCase() === 'Q' || lastCmd.toUpperCase() === 'T';
        const x1 = isSmoothPrev && lastCtrl ? 2 * cx - lastCtrl.x : cx;
        const y1 = isSmoothPrev && lastCtrl ? 2 * cy - lastCtrl.y : cy;
        const x = nextNum() + (rel ? cx : 0);
        const y = nextNum() + (rel ? cy : 0);
        current.push(...sampleQuad({ x: cx, y: cy }, { x: x1, y: y1 }, { x, y }, curveSteps));
        lastCtrl = { x: x1, y: y1 };
        cx = x;
        cy = y;
      }
      lastCmd = cmd;
      continue;
    }

    if (upper === 'A') {
      while (hasMoreNums()) {
        const rx = nextNum();
        const ry = nextNum();
        const rot = nextNum();
        const largeArc = nextNum();
        const sweep = nextNum();
        const x = nextNum() + (rel ? cx : 0);
        const y = nextNum() + (rel ? cy : 0);
        current.push(...sampleSvgArc(cx, cy, rx, ry, rot, largeArc ? 1 : 0, sweep ? 1 : 0, x, y));
        cx = x;
        cy = y;
      }
      lastCtrl = null;
      lastCmd = cmd;
      continue;
    }

    // Unknown command safeguard
    break;
  }

  flush(false);
  return subPaths;
}

/** Expand a polyline stroke into closed offset ribbon polygon rings */
export function expandPolylineToRings(pts: Pt[], closed: boolean, halfWidth: number): Ring[] {
  const n = pts.length;
  if (n < 2 || halfWidth <= 0) return [];
  const hw = Math.max(0.25, halfWidth);
  const rings: Ring[] = [];

  const segCount = closed ? n : n - 1;
  for (let i = 0; i < segCount; i++) {
    const a = pts[i];
    const b = pts[(i + 1) % n];
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const len = Math.hypot(dx, dy);
    if (len < 1e-4) continue;
    const nx = (-dy / len) * hw;
    const ny = (dx / len) * hw;
    const segRing: Ring = [
      [a.x + nx, a.y + ny],
      [b.x + nx, b.y + ny],
      [b.x - nx, b.y - ny],
      [a.x - nx, a.y - ny],
      [a.x + nx, a.y + ny],
    ];
    rings.push(segRing);
  }
  return rings;
}

/** Convert sampled points to a closed polygon-clipping Ring */
export function pointsToClosedRing(pts: Pt[]): Ring {
  if (pts.length < 3) return [];
  const ring: Ring = [];
  for (let i = 0; i < pts.length; i++) {
    const p = pts[i];
    const prev = ring[ring.length - 1];
    if (!prev || Math.hypot(p.x - prev[0], p.y - prev[1]) > 0.01) {
      ring.push([p.x, p.y]);
    }
  }
  if (ring.length >= 3) {
    const first = ring[0];
    const last = ring[ring.length - 1];
    if (Math.hypot(first[0] - last[0], first[1] - last[1]) > 0.01) {
      ring.push([first[0], first[1]]);
    }
  }
  return ring.length >= 4 ? ring : [];
}
