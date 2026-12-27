import type { VectorIconDef } from './vectorIcons';

const NEUTRAL = '#F3F6F1';
const f = (n: number) => Number(n.toFixed(2));

/** Builds a circle contour path (used for punch-out dots in evenodd compound paths). */
function circlePath(cx: number, cy: number, r: number): string {
  return `M${f(cx - r)} ${f(cy)}A${f(r)} ${f(r)} 0 1 0 ${f(cx + r)} ${f(cy)}A${f(r)} ${f(
    r
  )} 0 1 0 ${f(cx - r)} ${f(cy)}Z`;
}

/** Builds a crisp rectangle contour path (used for dashed tear-line punch-outs). */
function rectPath(x: number, y: number, w: number, h: number): string {
  return `M${f(x)} ${f(y)}H${f(x + w)}V${f(y + h)}H${f(x)}Z`;
}

/**
 * Generates inward semicircular notches along a straight line segment from (x0,y0) to (x1,y1).
 * Assumes clockwise outer contour so sweepFlag=0 carves INWARD into the shape interior.
 */
function edgeNotches(
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  count: number,
  r: number,
  margin: number
): string {
  const dx = x1 - x0;
  const dy = y1 - y0;
  const len = Math.hypot(dx, dy);
  const ux = dx / len;
  const uy = dy / len;
  const usable = len - margin * 2;
  const step = count > 1 ? usable / (count - 1) : 0;
  let d = '';
  for (let i = 0; i < count; i++) {
    const center = margin + (count > 1 ? i * step : usable / 2);
    const sx = x0 + ux * (center - r);
    const sy = y0 + uy * (center - r);
    const ex = x0 + ux * (center + r);
    const ey = y0 + uy * (center + r);
    d += `L${f(sx)} ${f(sy)}A${f(r)} ${f(r)} 0 0 0 ${f(ex)} ${f(ey)}`;
  }
  return d + `L${f(x1)} ${f(y1)}`;
}

/** Builds a wide perforated postage stamp rectangle with uniform notches on all 4 edges. */
function wideStampPath(w: number, h: number): string {
  const r = 0.72;
  return [
    `M0 0`,
    edgeNotches(0, 0, w, 0, 16, r, 2.2),
    edgeNotches(w, 0, w, h, 4, r, 2.8),
    edgeNotches(w, h, 0, h, 16, r, 2.2),
    edgeNotches(0, h, 0, 0, 4, r, 2.8),
    'Z',
  ].join('');
}

/** Builds a tall arch postage stamp with uniform notches along dome, straight sides, and bottom. */
function archStampPath(w: number, h: number): string {
  const cx = w / 2;
  const R = w / 2;
  const cy = R; // Dome spans y: 0..R, straight sides span y: R..h
  const rNotch = 0.65;

  // Dome arc from left (angle π) clockwise to right (angle 2π / 0)
  const domeCount = 13;
  const dAngle = Math.PI / (domeCount + 1);
  const halfAng = Math.asin(Math.min(0.95, rNotch / R));

  let d = `M0 ${f(cy)}`;
  for (let i = 1; i <= domeCount; i++) {
    const a = Math.PI + i * dAngle;
    const aStart = a - halfAng;
    const aEnd = a + halfAng;
    const sx = cx + Math.cos(aStart) * R;
    const sy = cy + Math.sin(aStart) * R;
    const ex = cx + Math.cos(aEnd) * R;
    const ey = cy + Math.sin(aEnd) * R;
    // Outer dome arc (sweep=1 clockwise) to notch start, then inward semicircle (sweep=0)
    d += `A${f(R)} ${f(R)} 0 0 1 ${f(sx)} ${f(sy)}`;
    d += `A${f(rNotch)} ${f(rNotch)} 0 0 0 ${f(ex)} ${f(ey)}`;
  }
  d += `A${f(R)} ${f(R)} 0 0 1 ${f(w)} ${f(cy)}`;

  // Right straight edge down, bottom straight edge left, left straight edge up
  d += edgeNotches(w, cy, w, h, 9, rNotch, 2.2);
  d += edgeNotches(w, h, 0, h, 8, rNotch, 2.4);
  d += edgeNotches(0, h, 0, cy, 9, rNotch, 2.2);
  return `${d}Z`;
}

/** Builds a horizontal ticket with left & right perforated edges (smooth top & bottom). */
function sidePerfTicketPath(w: number, h: number, stubX?: number, notchR = 1.9): string {
  const r = 0.65;
  let d = `M0 0`;
  if (stubX != null) {
    d += `H${f(stubX - notchR)}A${f(notchR)} ${f(notchR)} 0 0 0 ${f(stubX + notchR)} 0`;
  }
  d += `H${f(w)}`;
  d += edgeNotches(w, 0, w, h, 7, r, 1.9);
  if (stubX != null) {
    d += `H${f(stubX + notchR)}A${f(notchR)} ${f(notchR)} 0 0 0 ${f(stubX - notchR)} ${f(h)}`;
  }
  d += `H0`;
  d += edgeNotches(0, h, 0, 0, 7, r, 1.9);
  return `${d}Z`;
}

/** Builds a rounded-corner horizontal ticket with top & bottom semicircular stub notches. */
function roundedStubTicketPath(w: number, h: number, cr: number, stubX: number, notchR: number): string {
  return [
    `M${f(cr)} 0`,
    `H${f(stubX - notchR)}A${f(notchR)} ${f(notchR)} 0 0 0 ${f(stubX + notchR)} 0`,
    `H${f(w - cr)}A${f(cr)} ${f(cr)} 0 0 1 ${f(w)} ${f(cr)}`,
    `V${f(h - cr)}A${f(cr)} ${f(cr)} 0 0 1 ${f(w - cr)} ${f(h)}`,
    `H${f(stubX + notchR)}A${f(notchR)} ${f(notchR)} 0 0 0 ${f(stubX - notchR)} ${f(h)}`,
    `H${f(cr)}A${f(cr)} ${f(cr)} 0 0 1 0 ${f(h - cr)}`,
    `V${f(cr)}A${f(cr)} ${f(cr)} 0 0 1 ${f(cr)} 0Z`,
  ].join('');
}

/** Builds true transparent dashed vertical tear-line punch-outs. */
function dashedTearLine(x: number, y0: number, y1: number, count: number, dashW = 0.34): string {
  const usable = y1 - y0;
  const step = usable / count;
  const dh = step * 0.54;
  let d = '';
  for (let i = 0; i < count; i++) {
    const y = y0 + i * step + (step - dh) / 2;
    d += rectPath(x - dashW / 2, y, dashW, dh);
  }
  return d;
}

/** Builds true transparent dotted vertical tear-line punch-outs. */
function dottedTearLine(x: number, y0: number, y1: number, count: number, r = 0.32): string {
  const step = count > 1 ? (y1 - y0) / (count - 1) : 0;
  let d = '';
  for (let i = 0; i < count; i++) {
    d += circlePath(x, y0 + i * step, r);
  }
  return d;
}

/** Builds a tall portrait perforated postage stamp with uniform notches on all 4 edges. */
function portraitStampPath(w: number, h: number): string {
  const r = 0.68;
  return [
    `M0 0`,
    edgeNotches(0, 0, w, 0, 8, r, 2.3),
    edgeNotches(w, 0, w, h, 12, r, 2.2),
    edgeNotches(w, h, 0, h, 8, r, 2.3),
    edgeNotches(0, h, 0, 0, 12, r, 2.2),
    'Z',
  ].join('');
}

export const TICKET_PACK_ICONS: VectorIconDef[] = [
  {
    id: 'tk-wide-stamp',
    label: 'Stamp Banner',
    category: 'Tickets',
    defaultColor: NEUTRAL,
    viewBoxW: 48,
    viewBoxH: 16,
    defaultWidthRatio: 0.48,
    defaultHeightRatio: 0.16,
    paths: [{ d: wideStampPath(48, 16) }],
  },
  {
    id: 'tk-portrait-stamp',
    label: 'Portrait Stamp',
    category: 'Tickets',
    defaultColor: NEUTRAL,
    viewBoxW: 28,
    viewBoxH: 38,
    defaultWidthRatio: 0.28,
    defaultHeightRatio: 0.38,
    paths: [{ d: portraitStampPath(28, 38) }],
  },
  {
    id: 'tk-arch-stamp',
    label: 'Arch Stamp',
    category: 'Tickets',
    defaultColor: NEUTRAL,
    viewBoxW: 26,
    viewBoxH: 38,
    defaultWidthRatio: 0.25,
    defaultHeightRatio: 0.365,
    paths: [{ d: archStampPath(26, 38) }],
  },
  {
    id: 'tk-notch-right',
    label: 'Notch Ticket',
    category: 'Tickets',
    defaultColor: NEUTRAL,
    viewBoxW: 48,
    viewBoxH: 16,
    defaultWidthRatio: 0.48,
    defaultHeightRatio: 0.16,
    paths: [
      {
        d: `M0 0H48V5.7A2.3 2.3 0 0 0 48 10.3V16H0Z`,
      },
    ],
  },
  {
    id: 'tk-stub-dashed',
    label: 'Dashed Stub',
    category: 'Tickets',
    defaultColor: NEUTRAL,
    viewBoxW: 48,
    viewBoxH: 16,
    defaultWidthRatio: 0.48,
    defaultHeightRatio: 0.16,
    paths: [
      {
        d: `${roundedStubTicketPath(48, 16, 2.8, 38.4, 1.8)}${dashedTearLine(38.4, 2.2, 13.8, 10, 0.36)}`,
        fillRule: 'evenodd',
      },
    ],
  },
  {
    id: 'tk-perf-sides',
    label: 'Perf Ticket',
    category: 'Tickets',
    defaultColor: NEUTRAL,
    viewBoxW: 48,
    viewBoxH: 16,
    defaultWidthRatio: 0.48,
    defaultHeightRatio: 0.16,
    paths: [{ d: sidePerfTicketPath(48, 16) }],
  },
  {
    id: 'tk-stub-dotted',
    label: 'Dotted Stub',
    category: 'Tickets',
    defaultColor: NEUTRAL,
    viewBoxW: 48,
    viewBoxH: 16,
    defaultWidthRatio: 0.48,
    defaultHeightRatio: 0.16,
    paths: [
      {
        d: `${sidePerfTicketPath(48, 16, 37.6, 1.85)}${dottedTearLine(37.6, 2.6, 13.4, 9, 0.34)}`,
        fillRule: 'evenodd',
      },
    ],
  },
];
