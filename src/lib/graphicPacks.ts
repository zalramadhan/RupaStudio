import type { VectorIconDef, VectorIconPath } from './vectorIcons';

const NEUTRAL = '#F3F6F1';
const f = (n: number) => Number(n.toFixed(2));

/** Builds a closed polygon SVG path from polar angles/radii around (cx, cy). */
function polarPolygon(
  cx: number,
  cy: number,
  count: number,
  radiusAt: (index: number) => number,
  startDeg = -90
): string {
  const pts: string[] = [];
  for (let i = 0; i < count; i++) {
    const a = ((startDeg + (360 * i) / count) * Math.PI) / 180;
    const r = radiusAt(i);
    pts.push(`${f(cx + Math.cos(a) * r)} ${f(cy + Math.sin(a) * r)}`);
  }
  return `M${pts.join('L')}Z`;
}

/** Builds a sharp alternating star path around (cx, cy). */
function starPath(
  cx: number,
  cy: number,
  points: number,
  outerR: number,
  innerR: number,
  startDeg = -90
): string {
  return polarPolygon(cx, cy, points * 2, (i) => (i % 2 === 0 ? outerR : innerR), startDeg);
}

/** Builds an asymmetric alternating-ray sunburst/sparkle polygon. */
function altBurstPath(
  cx: number,
  cy: number,
  rays: number,
  rLong: number,
  rShort: number,
  rInner: number,
  startDeg = -90
): string {
  return polarPolygon(
    cx,
    cy,
    rays * 2,
    (i) => (i % 2 === 1 ? rInner : (i / 2) % 2 === 0 ? rLong : rShort),
    startDeg
  );
}

/** Builds a concave 4-point sparkle diamond centered at (cx, cy). */
function sparklePath(cx: number, cy: number, rx: number, ry = rx, pinch = 0.22): string {
  const kx = rx * pinch;
  const ky = ry * pinch;
  return [
    `M${f(cx)} ${f(cy - ry)}`,
    `Q${f(cx + kx)} ${f(cy - ky)} ${f(cx + rx)} ${f(cy)}`,
    `Q${f(cx + kx)} ${f(cy + ky)} ${f(cx)} ${f(cy + ry)}`,
    `Q${f(cx - kx)} ${f(cy + ky)} ${f(cx - rx)} ${f(cy)}`,
    `Q${f(cx - kx)} ${f(cy - ky)} ${f(cx)} ${f(cy - ry)}Z`,
  ].join('');
}

/** Builds a smooth sinusoidal scalloped circle/seal path. */
function scallopPath(cx: number, cy: number, lobes: number, baseR: number, amp: number): string {
  const steps = lobes * 8;
  const pts: string[] = [];
  for (let i = 0; i < steps; i++) {
    const t = (Math.PI * 2 * i) / steps;
    const r = baseR + Math.cos(t * lobes) * amp;
    pts.push(`${f(cx + Math.cos(t) * r)} ${f(cy + Math.sin(t) * r)}`);
  }
  return `M${pts.join('L')}Z`;
}

/** Builds a smooth daisy/flower path with rounded petals. */
function flowerPath(cx: number, cy: number, petals: number, outerR: number, innerR: number): string {
  const pts: string[] = [];
  for (let i = 0; i < petals; i++) {
    const a0 = (Math.PI * 2 * i) / petals - Math.PI / 2;
    const aMid = a0 + Math.PI / petals;
    const aNext = (Math.PI * 2 * (i + 1)) / petals - Math.PI / 2;
    const p1x = cx + Math.cos(a0) * outerR;
    const p1y = cy + Math.sin(a0) * outerR;
    const vx = cx + Math.cos(aMid) * innerR;
    const vy = cy + Math.sin(aMid) * innerR;
    const c1a = a0 + Math.PI / (petals * 2.1);
    const c2a = aMid - Math.PI / (petals * 4.5);
    const c3a = aMid + Math.PI / (petals * 4.5);
    const c4a = aNext - Math.PI / (petals * 2.1);
    if (i === 0) pts.push(`M${f(p1x)} ${f(p1y)}`);
    pts.push(
      `Q${f(cx + Math.cos(c1a) * outerR * 1.08)} ${f(cy + Math.sin(c1a) * outerR * 1.08)} ${f(
        vx
      )} ${f(vy)}`
    );
    pts.push(
      `Q${f(cx + Math.cos(c3a) * outerR * 0.52)} ${f(cy + Math.sin(c3a) * outerR * 0.52)} ${f(
        cx + Math.cos(aNext) * outerR
      )} ${f(cy + Math.sin(aNext) * outerR)}`
    );
    void c2a;
    void c4a;
  }
  return `${pts.join('')}Z`;
}

/** Builds a clean circle contour path (useful for compound evenodd cutouts). */
function circlePath(cx: number, cy: number, r: number): string {
  return `M${f(cx - r)} ${f(cy)}A${f(r)} ${f(r)} 0 1 0 ${f(cx + r)} ${f(cy)}A${f(r)} ${f(
    r
  )} 0 1 0 ${f(cx - r)} ${f(cy)}Z`;
}

/** Builds an ellipse contour path. */
function ellipsePath(cx: number, cy: number, rx: number, ry: number): string {
  return `M${f(cx - rx)} ${f(cy)}A${f(rx)} ${f(ry)} 0 1 0 ${f(cx + rx)} ${f(cy)}A${f(rx)} ${f(
    ry
  )} 0 1 0 ${f(cx - rx)} ${f(cy)}Z`;
}

/** Builds a tilted ellipse contour path. */
function tiltedEllipsePath(
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  deg: number,
  steps = 44
): string {
  const rad = (deg * Math.PI) / 180;
  const cosD = Math.cos(rad);
  const sinD = Math.sin(rad);
  const pts: string[] = [];
  for (let i = 0; i < steps; i++) {
    const t = (Math.PI * 2 * i) / steps;
    const x = Math.cos(t) * rx;
    const y = Math.sin(t) * ry;
    pts.push(`${f(cx + x * cosD - y * sinD)} ${f(cy + x * sinD + y * cosD)}`);
  }
  return `M${pts.join('L')}Z`;
}

/** Builds radiating line rays from (cx, cy) between r0 and r1. */
function raysPath(cx: number, cy: number, count: number, r0: number, r1: number, startDeg = -90): string {
  const segs: string[] = [];
  for (let i = 0; i < count; i++) {
    const a = ((startDeg + (360 * i) / count) * Math.PI) / 180;
    segs.push(
      `M${f(cx + Math.cos(a) * r0)} ${f(cy + Math.sin(a) * r0)}L${f(cx + Math.cos(a) * r1)} ${f(
        cy + Math.sin(a) * r1
      )}`
    );
  }
  return segs.join('');
}

/** Builds a closed rounded-rect path. */
function rectPath(x: number, y: number, w: number, h: number, r = 0): string {
  if (r <= 0.01) {
    return `M${f(x)} ${f(y)}H${f(x + w)}V${f(y + h)}H${f(x)}Z`;
  }
  const cr = Math.min(r, w / 2, h / 2);
  return [
    `M${f(x + cr)} ${f(y)}`,
    `H${f(x + w - cr)}Q${f(x + w)} ${f(y)} ${f(x + w)} ${f(y + cr)}`,
    `V${f(y + h - cr)}Q${f(x + w)} ${f(y + h)} ${f(x + w - cr)} ${f(y + h)}`,
    `H${f(x + cr)}Q${f(x)} ${f(y + h)} ${f(x)} ${f(y + h - cr)}`,
    `V${f(y + cr)}Q${f(x)} ${f(y)} ${f(x + cr)} ${f(y)}Z`,
  ].join('');
}

/** Builds a sacred geometry polygon star by connecting every `step`-th vertex. */
function starPolyChords(
  cx: number,
  cy: number,
  n: number,
  r: number,
  step: number,
  startDeg = -90
): string {
  const pts = Array.from({ length: n }, (_, i) => {
    const a = ((startDeg + (360 * i) / n) * Math.PI) / 180;
    return [cx + Math.cos(a) * r, cy + Math.sin(a) * r] as const;
  });
  const visited = new Set<string>();
  const segs: string[] = [];
  for (let i = 0; i < n; i++) {
    const j = (i + step) % n;
    const key = i < j ? `${i}-${j}` : `${j}-${i}`;
    if (visited.has(key)) continue;
    visited.add(key);
    segs.push(`M${f(pts[i][0])} ${f(pts[i][1])}L${f(pts[j][0])} ${f(pts[j][1])}`);
  }
  return segs.join('');
}

/** Builds a rotated square path. */
function rotSquarePath(cx: number, cy: number, half: number, deg: number): string {
  return polarPolygon(cx, cy, 4, () => half * Math.SQRT2, deg - 45);
}

/** Builds a thick arc segment around (cx, cy). */
function arcSegmentPath(
  cx: number,
  cy: number,
  rOuter: number,
  rInner: number,
  a0Deg: number,
  a1Deg: number
): string {
  const a0 = (a0Deg * Math.PI) / 180;
  const a1 = (a1Deg * Math.PI) / 180;
  const large = Math.abs(a1Deg - a0Deg) > 180 ? 1 : 0;
  return [
    `M${f(cx + Math.cos(a0) * rOuter)} ${f(cy + Math.sin(a0) * rOuter)}`,
    `A${f(rOuter)} ${f(rOuter)} 0 ${large} 1 ${f(cx + Math.cos(a1) * rOuter)} ${f(
      cy + Math.sin(a1) * rOuter
    )}`,
    `L${f(cx + Math.cos(a1) * rInner)} ${f(cy + Math.sin(a1) * rInner)}`,
    `A${f(rInner)} ${f(rInner)} 0 ${large} 0 ${f(cx + Math.cos(a0) * rInner)} ${f(
      cy + Math.sin(a0) * rInner
    )}Z`,
  ].join('');
}

/** Builds a wireframe globe path centered at (cx, cy). */
function wireframeGlobePaths(cx: number, cy: number, rx: number, ry: number): string {
  return [
    ellipsePath(cx, cy, rx, ry),
    ellipsePath(cx, cy, rx * 0.56, ry),
    `M${f(cx)} ${f(cy - ry)}V${f(cy + ry)}`,
    `M${f(cx - rx)} ${f(cy)}H${f(cx + rx)}`,
    `M${f(cx - rx * 0.87)} ${f(cy - ry * 0.48)}Q${f(cx)} ${f(cy - ry * 0.24)} ${f(
      cx + rx * 0.87
    )} ${f(cy - ry * 0.48)}`,
    `M${f(cx - rx * 0.87)} ${f(cy + ry * 0.48)}Q${f(cx)} ${f(cy + ry * 0.24)} ${f(
      cx + rx * 0.87
    )} ${f(cy + ry * 0.48)}`,
  ].join('');
}

/** Builds a 2-row checkerboard ribbon inside width × height. */
function checkerRibbonPath(w: number, h: number, cols: number): string {
  const cw = w / cols;
  const ch = h / 2;
  const rects: string[] = [];
  for (let row = 0; row < 2; row++) {
    for (let col = 0; col < cols; col++) {
      if ((row + col) % 2 === 0) {
        rects.push(rectPath(col * cw, row * ch, cw, ch));
      }
    }
  }
  return rects.join('');
}

/** Builds diagonal hazard stripes inside width × height. */
function hazardStripePath(w: number, h: number, count: number): string {
  const pitch = w / count;
  const bar = pitch * 0.5;
  const slant = h * 0.6;
  const segs: string[] = [];
  for (let i = 0; i < count; i++) {
    const x0 = i * pitch;
    segs.push(
      `M${f(x0 + slant * 0.5)} 0H${f(x0 + slant * 0.5 + bar)}L${f(x0 + bar)} ${f(h)}H${f(x0)}Z`
    );
  }
  return segs.join('');
}

/** Builds a symmetric audio waveform equalizer. */
function waveformPath(w: number, h: number, bars: number[]): string {
  const step = w / bars.length;
  const bw = Math.max(0.7, step * 0.48);
  const cy = h / 2;
  return bars
    .map((amp, i) => {
      const x = i * step + (step - bw) / 2;
      const bh = Math.max(1.2, amp * h);
      return `M${f(x + bw / 2)} ${f(cy - bh / 2)}V${f(cy + bh / 2)}`;
    })
    .join('');
}

/** Builds a smooth oscillating sine wave. */
function sineWavePath(w: number, h: number, cycles: number, amp: number, samples = 48): string {
  const cy = h / 2;
  const pts: string[] = [];
  for (let i = 0; i <= samples; i++) {
    const t = i / samples;
    const x = 2 + t * (w - 4);
    const y = cy - Math.sin(t * Math.PI * 2 * cycles) * amp;
    pts.push(`${f(x)} ${f(y)}`);
  }
  return `M${pts.join('L')}`;
}

/** Builds a crisp dot-matrix block. */
function dotMatrixPath(w: number, h: number, cols: number, rows: number, mask: (c: number, r: number) => boolean): string {
  const gx = w / cols;
  const gy = h / rows;
  const r = Math.min(gx, gy) * 0.34;
  const out: string[] = [];
  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < cols; col++) {
      if (mask(col, row)) {
        out.push(circlePath(col * gx + gx / 2, row * gy + gy / 2, r));
      }
    }
  }
  return out.join('');
}

/** Builds a pixel square grid block. */
function pixelGridPath(w: number, h: number, cols: number, rows: number, mask: (c: number, r: number) => boolean): string {
  const gx = w / cols;
  const gy = h / rows;
  const gap = Math.min(gx, gy) * 0.22;
  const out: string[] = [];
  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < cols; col++) {
      if (mask(col, row)) {
        out.push(rectPath(col * gx + gap / 2, row * gy + gap / 2, gx - gap, gy - gap, 0.3));
      }
    }
  }
  return out.join('');
}

const strokeOnly = (d: string, width: number, linecap: VectorIconPath['strokeLinecap'] = 'round'): VectorIconPath => ({
  d,
  mode: 'stroke',
  strokeOnlyWidth: width,
  strokeLinecap: linecap,
  strokeLinejoin: 'round',
});

// ===========================================================================
// 1. BAUHAUS (10 bold minimalist geometric elements)
// ===========================================================================

const BAUHAUS_PACK: VectorIconDef[] = [
  {
    id: 'bh-four-petal',
    label: '4-Petal Cross',
    category: 'Bauhaus',
    defaultColor: NEUTRAL,
    paths: [
      {
        d: [
          'M12 12Q6.8 11.4 3.4 3.4Q11.4 6.8 12 12Z',
          'M12 12Q12.6 6.8 20.6 3.4Q17.2 11.4 12 12Z',
          'M12 12Q17.2 12.6 20.6 20.6Q12.6 17.2 12 12Z',
          'M12 12Q11.4 17.2 3.4 20.6Q6.8 12.6 12 12Z',
        ].join(''),
      },
    ],
  },
  {
    id: 'bh-diamond-circle',
    label: 'Diamond Orb',
    category: 'Bauhaus',
    defaultColor: NEUTRAL,
    paths: [
      {
        d: `${circlePath(12, 12, 10)}${sparklePath(12, 12, 8.6, 8.6, 0.28)}`,
        fillRule: 'evenodd',
      },
    ],
  },
  {
    id: 'bh-stacked-leaves',
    label: 'Stacked Leaf',
    category: 'Bauhaus',
    defaultColor: NEUTRAL,
    paths: [
      {
        d: [
          'M12 10.6C7 10.6 4.2 7.2 3.4 2.4C8.4 2.4 11.6 5.6 12 10.6Z',
          'M12 10.6C17 10.6 19.8 7.2 20.6 2.4C15.6 2.4 12.4 5.6 12 10.6Z',
          'M12 21.4C6.4 21.4 3.6 17.6 3.4 12.6C8.8 12.6 11.6 16.2 12 21.4Z',
          'M12 21.4C17.6 21.4 20.4 17.6 20.6 12.6C15.2 12.6 12.4 16.2 12 21.4Z',
        ].join(''),
      },
    ],
  },
  {
    id: 'bh-concentric-arcs',
    label: 'Quarter Arcs',
    category: 'Bauhaus',
    defaultColor: NEUTRAL,
    paths: [
      strokeOnly(
        [4, 7.2, 10.4, 13.6, 16.8, 20]
          .map((r) => `M${f(22 - r)} 2A${f(r)} ${f(r)} 0 0 0 22 ${f(2 + r)}`)
          .join(''),
        1.5,
        'butt'
      ),
    ],
  },
  {
    id: 'bh-pinwheel',
    label: 'Pinwheel',
    category: 'Bauhaus',
    defaultColor: NEUTRAL,
    paths: [
      {
        d: [
          'M2.6 10.6A8 8 0 0 1 10.6 2.6V9.6H9.6V10.6Z',
          'M13.4 2.6A8 8 0 0 1 21.4 10.6H14.4V9.6H13.4Z',
          'M21.4 13.4A8 8 0 0 1 13.4 21.4V14.4H14.4V13.4Z',
          'M10.6 21.4A8 8 0 0 1 2.6 13.4H9.6V14.4H10.6Z',
        ].join(''),
      },
    ],
  },
  {
    id: 'bh-s-wave',
    label: 'S-Wave',
    category: 'Bauhaus',
    defaultColor: NEUTRAL,
    paths: [
      {
        d: 'M12 2.4A5.8 5.8 0 0 1 12 14A1.5 1.5 0 0 0 12 17V21.6A5.8 5.8 0 0 1 12 10A1.5 1.5 0 0 0 12 7Z',
      },
    ],
  },
  {
    id: 'bh-floral-square',
    label: 'Floral Tile',
    category: 'Bauhaus',
    defaultColor: NEUTRAL,
    paths: [
      {
        d: [
          circlePath(7.6, 7.6, 5.2),
          circlePath(16.4, 7.6, 5.2),
          circlePath(7.6, 16.4, 5.2),
          circlePath(16.4, 16.4, 5.2),
          sparklePath(12, 12, 4.2, 4.2, 0.25),
        ].join(''),
        fillRule: 'evenodd',
      },
    ],
  },
  {
    id: 'bh-dot-grid',
    label: '3×3 Circles',
    category: 'Bauhaus',
    defaultColor: NEUTRAL,
    paths: [
      {
        d: [5, 12, 19]
          .flatMap((y) => [5, 12, 19].map((x) => circlePath(x, y, 3.25)))
          .join(''),
      },
    ],
  },
  {
    id: 'bh-checker-arcs',
    label: 'Checker Arcs',
    category: 'Bauhaus',
    defaultColor: NEUTRAL,
    paths: [
      {
        d: [
          'M2.5 2.5H9V9Z',
          'M15.5 2.5A6.5 6.5 0 0 1 22 9H15.5Z',
          'M9 9A6.5 6.5 0 0 1 15.5 15.5H9Z',
          'M15.5 9H22V15.5Z',
          'M2.5 15.5A6.5 6.5 0 0 0 9 22V15.5Z',
          'M15.5 15.5H22V22A6.5 6.5 0 0 0 15.5 15.5Z',
        ].join(''),
      },
    ],
  },
  {
    id: 'bh-bowtie-split',
    label: 'Bowtie',
    category: 'Bauhaus',
    defaultColor: NEUTRAL,
    paths: [
      {
        d: 'M2.2 4.2L12 12L2.2 19.8ZM21.8 4.2L12 12L21.8 19.8Z',
      },
    ],
  },
];

// ===========================================================================
// 2. BLOBS (10 modern solid silhouettes, starbursts & organic shapes)
// ===========================================================================

const BLOBS_PACK: VectorIconDef[] = [
  {
    id: 'bl-sharp-sparkle',
    label: 'Sparkle 4',
    category: 'Blobs',
    defaultColor: NEUTRAL,
    paths: [{ d: sparklePath(12, 12, 10.2, 10.2, 0.16) }],
  },
  {
    id: 'bl-scallop-seal',
    label: 'Scallop Seal',
    category: 'Blobs',
    defaultColor: NEUTRAL,
    paths: [{ d: scallopPath(12, 12, 10, 9.2, 0.95) }],
  },
  {
    id: 'bl-daisy-eight',
    label: 'Daisy 8',
    category: 'Blobs',
    defaultColor: NEUTRAL,
    paths: [{ d: flowerPath(12, 12, 8, 10.1, 3.6) }],
  },
  {
    id: 'bl-clover-four',
    label: 'Clover 4',
    category: 'Blobs',
    defaultColor: NEUTRAL,
    paths: [
      {
        d: [
          circlePath(8.1, 8.1, 5.1),
          circlePath(15.9, 8.1, 5.1),
          circlePath(8.1, 15.9, 5.1),
          circlePath(15.9, 15.9, 5.1),
          'M12 10.2L13.8 12L12 13.8L10.2 12Z',
        ].join(''),
        fillRule: 'evenodd',
      },
    ],
  },
  {
    id: 'bl-asterisk-eight',
    label: 'Asterisk 8',
    category: 'Blobs',
    defaultColor: NEUTRAL,
    paths: [strokeOnly(raysPath(12, 12, 8, 0, 9.6), 2.2, 'butt')],
  },
  {
    id: 'bl-crescent',
    label: 'Crescent',
    category: 'Blobs',
    defaultColor: NEUTRAL,
    paths: [
      {
        d: 'M15.8 2.4A9.8 9.8 0 1 0 15.8 21.6A7.6 7.6 0 1 1 15.8 2.4Z',
      },
    ],
  },
  {
    id: 'bl-quatrefoil',
    label: 'Quatrefoil',
    category: 'Blobs',
    defaultColor: NEUTRAL,
    paths: [
      {
        d: [
          'M4 4H8.6Q12 4 12 8.2Q12 4 15.4 4H20V8.6Q20 12 15.8 12Q20 12 20 15.4V20H15.4Q12 20 12 15.8Q12 20 8.6 20H4V15.4Q4 12 8.2 12Q4 12 4 8.6Z',
        ].join(''),
      },
    ],
  },
  {
    id: 'bl-hourglass',
    label: 'Hourglass',
    category: 'Blobs',
    defaultColor: NEUTRAL,
    paths: [{ d: 'M3.2 3H20.8L12 12ZM3.2 21H20.8L12 12Z' }],
  },
  {
    id: 'bl-star-twelve',
    label: 'Star 12',
    category: 'Blobs',
    defaultColor: NEUTRAL,
    paths: [{ d: starPath(12, 12, 12, 10.2, 6.2) }],
  },
  {
    id: 'bl-sunburst-twenty',
    label: 'Sunburst 20',
    category: 'Blobs',
    defaultColor: NEUTRAL,
    paths: [{ d: starPath(12, 12, 20, 10.4, 7.2) }],
  },
];

// ===========================================================================
// 3. CELESTIAL (12 thin editorial sparkle frames, starbursts & dividers)
// ===========================================================================

const CELESTIAL_PACK: VectorIconDef[] = [
  {
    id: 'cl-double-oval',
    label: 'Double Oval',
    category: 'Celestial',
    defaultColor: NEUTRAL,
    viewBoxW: 24,
    viewBoxH: 30,
    defaultWidthRatio: 0.2,
    defaultHeightRatio: 0.25,
    paths: [
      strokeOnly(ellipsePath(11.3, 14.5, 8.2, 12), 0.7),
      strokeOnly(ellipsePath(12.7, 15.2, 8.2, 12), 0.7),
      { d: altBurstPath(7.6, 25.4, 8, 3.3, 1.9, 0.55) },
    ],
  },
  {
    id: 'cl-planet-oval',
    label: 'Planet Oval',
    category: 'Celestial',
    defaultColor: NEUTRAL,
    viewBoxW: 30,
    viewBoxH: 30,
    defaultWidthRatio: 0.24,
    defaultHeightRatio: 0.24,
    paths: [
      strokeOnly(ellipsePath(15, 15, 8.5, 11.8), 0.75),
      strokeOnly(tiltedEllipsePath(15, 15.5, 13.4, 4.2, -24), 0.75),
      { d: sparklePath(19.5, 20, 2.8, 2.8, 0.16) },
      { d: sparklePath(23, 17.4, 1.6, 1.6, 0.16) },
    ],
  },
  {
    id: 'cl-arch-stars',
    label: 'Arch Stars',
    category: 'Celestial',
    defaultColor: NEUTRAL,
    viewBoxW: 24,
    viewBoxH: 30,
    defaultWidthRatio: 0.2,
    defaultHeightRatio: 0.25,
    paths: [
      strokeOnly('M3.2 24.4V11.2A8.8 8.8 0 0 1 20.8 11.2V24.4', 0.7),
      strokeOnly('M4.8 24.4V11.2A7.2 7.2 0 0 1 19.2 11.2V24.4', 0.7),
      { d: altBurstPath(12, 25.4, 8, 3.2, 1.7, 0.5) },
      { d: altBurstPath(5.8, 25.4, 8, 2, 1.1, 0.35) },
      { d: altBurstPath(18.2, 25.4, 8, 2, 1.1, 0.35) },
    ],
  },
  {
    id: 'cl-arch-diamonds',
    label: 'Arch Gems',
    category: 'Celestial',
    defaultColor: NEUTRAL,
    viewBoxW: 24,
    viewBoxH: 30,
    defaultWidthRatio: 0.2,
    defaultHeightRatio: 0.25,
    paths: [
      strokeOnly('M3 27V11A9 9 0 0 1 21 11V27Z', 0.7),
      strokeOnly('M3 24H21', 0.6),
      strokeOnly(
        [
          sparklePath(7.5, 24, 1.8, 1.8, 0.24),
          sparklePath(12, 24, 2.2, 2.2, 0.24),
          sparklePath(16.5, 24, 1.8, 1.8, 0.24),
        ].join(''),
        0.65
      ),
    ],
  },
  {
    id: 'cl-card-orbit',
    label: 'Orbit Card',
    category: 'Celestial',
    defaultColor: NEUTRAL,
    viewBoxW: 28,
    viewBoxH: 30,
    defaultWidthRatio: 0.22,
    defaultHeightRatio: 0.24,
    paths: [
      strokeOnly(rectPath(5.5, 3, 17, 24, 3), 0.75),
      strokeOnly(tiltedEllipsePath(14, 19.2, 12.2, 4.2, -18), 0.65),
      { d: altBurstPath(20.6, 22.8, 8, 2.6, 1.4, 0.4) },
    ],
  },
  {
    id: 'cl-burst-twelve',
    label: 'Fine Burst',
    category: 'Celestial',
    defaultColor: NEUTRAL,
    paths: [strokeOnly(raysPath(12, 12, 16, 0, 10), 0.55)],
  },
  {
    id: 'cl-diamond-pair',
    label: 'Gem Pair',
    category: 'Celestial',
    defaultColor: NEUTRAL,
    paths: [
      strokeOnly(sparklePath(10.5, 13.5, 6.8, 6.8, 0.22), 0.85),
      strokeOnly(sparklePath(16.8, 7.2, 4, 4, 0.22), 0.85),
    ],
  },
  {
    id: 'cl-sparkle-trio',
    label: 'Spark Trio',
    category: 'Celestial',
    defaultColor: NEUTRAL,
    paths: [
      { d: sparklePath(10.5, 13.5, 7.2, 7.2, 0.16) },
      { d: sparklePath(17.8, 6.8, 3.6, 3.6, 0.16) },
      { d: sparklePath(18.8, 16.5, 2.4, 2.4, 0.16) },
    ],
  },
  {
    id: 'cl-solid-starburst',
    label: 'Star Flare',
    category: 'Celestial',
    defaultColor: NEUTRAL,
    paths: [{ d: altBurstPath(12, 12, 8, 10.4, 6.2, 1.8) }],
  },
  {
    id: 'cl-divider-star',
    label: 'Star Rule',
    category: 'Celestial',
    defaultColor: NEUTRAL,
    viewBoxW: 48,
    viewBoxH: 14,
    defaultWidthRatio: 0.44,
    defaultHeightRatio: 0.13,
    paths: [
      strokeOnly('M2 7H46', 0.65),
      { d: altBurstPath(24, 7, 10, 5.2, 3.1, 0.8) },
      { d: sparklePath(10, 7, 2.6, 2.6, 0.16) },
      { d: sparklePath(38, 7, 2.6, 2.6, 0.16) },
    ],
  },
  {
    id: 'cl-divider-diamonds',
    label: 'Gem Rule',
    category: 'Celestial',
    defaultColor: NEUTRAL,
    viewBoxW: 48,
    viewBoxH: 14,
    defaultWidthRatio: 0.44,
    defaultHeightRatio: 0.13,
    paths: [
      strokeOnly('M2 7H12M36 7H46', 0.75),
      strokeOnly(sparklePath(17, 7, 3.4, 3.4, 0.24), 0.75),
      strokeOnly(sparklePath(24, 7, 4.6, 4.6, 0.24), 0.75),
      strokeOnly(sparklePath(31, 7, 3.4, 3.4, 0.24), 0.75),
    ],
  },
  {
    id: 'cl-divider-dots',
    label: 'Orbit Rule',
    category: 'Celestial',
    defaultColor: NEUTRAL,
    viewBoxW: 48,
    viewBoxH: 14,
    defaultWidthRatio: 0.44,
    defaultHeightRatio: 0.13,
    paths: [
      { d: `${circlePath(5, 7, 1.1)}${circlePath(9, 7, 1.1)}${circlePath(39, 7, 1.1)}${circlePath(43, 7, 1.1)}` },
      { d: altBurstPath(15, 7, 8, 3.6, 2, 0.55) },
      { d: altBurstPath(24, 7, 8, 5.2, 2.8, 0.8) },
      { d: altBurstPath(33, 7, 8, 3.6, 2, 0.55) },
    ],
  },
];

// ===========================================================================
// 4. ORNAMENTS (5 tall Islamic/Art-Deco banners + 5 sacred-geometry mandalas)
// ===========================================================================

const ORNAMENTS_PACK: VectorIconDef[] = [
  {
    id: 'or-banner-crown',
    label: 'Crown Banner',
    category: 'Ornaments',
    defaultColor: NEUTRAL,
    viewBoxW: 24,
    viewBoxH: 40,
    defaultWidthRatio: 0.19,
    defaultHeightRatio: 0.31,
    paths: [
      strokeOnly('M4 5H20V30L12 37.2L4 30Z', 0.85),
      strokeOnly('M5.5 6.4H18.5V29.3L12 35.1L5.5 29.3Z', 0.55),
      strokeOnly('M12 2.6L21.8 11.4V28.4L12 37.8L2.2 28.4V11.4Z', 0.45),
    ],
  },
  {
    id: 'or-banner-deco',
    label: 'Deco Banner',
    category: 'Ornaments',
    defaultColor: NEUTRAL,
    viewBoxW: 24,
    viewBoxH: 40,
    defaultWidthRatio: 0.19,
    defaultHeightRatio: 0.31,
    paths: [
      strokeOnly('M4 7H7.5V5.2H9.5L12 2.8L14.5 5.2H16.5V7H20V33L16 33L12 37L8 33H4Z', 0.85),
      strokeOnly('M5.5 8.5H18.5V31.4L12 34.8L5.5 31.4Z', 0.5),
      strokeOnly('M8 33L12 29.8L16 33', 0.5),
    ],
  },
  {
    id: 'or-banner-lantern',
    label: 'Lantern Arch',
    category: 'Ornaments',
    defaultColor: NEUTRAL,
    viewBoxW: 24,
    viewBoxH: 40,
    defaultWidthRatio: 0.19,
    defaultHeightRatio: 0.31,
    paths: [
      strokeOnly('M12 2.4C12 5.4 18.8 7 18.8 11.2V28.5L12 34.8L5.2 28.5V11.2C5.2 7 12 5.4 12 2.4Z', 0.85),
      strokeOnly('M12 6.8L20.8 12.2V27.6L12 37.2L3.2 27.6V12.2Z', 0.48),
      strokeOnly('M9.4 33.4L12 31.2L14.6 33.4L12 35.6Z', 0.65),
    ],
  },
  {
    id: 'or-banner-pointed',
    label: 'Pointed Frame',
    category: 'Ornaments',
    defaultColor: NEUTRAL,
    viewBoxW: 24,
    viewBoxH: 40,
    defaultWidthRatio: 0.19,
    defaultHeightRatio: 0.31,
    paths: [
      strokeOnly('M12 2.6C12 5.2 19.6 7.8 19.6 12.2V30L12 37.2L4.4 30V12.2C4.4 7.8 12 5.2 12 2.6Z', 0.8),
      strokeOnly('M12 5.4L21.2 12.6L18.4 30.8L12 35.2L5.6 30.8L2.8 12.6Z', 0.48),
      strokeOnly('M3.2 27.8L12 37.8L20.8 27.8', 0.48),
    ],
  },
  {
    id: 'or-banner-ribbon',
    label: 'Ribbon Arch',
    category: 'Ornaments',
    defaultColor: NEUTRAL,
    viewBoxW: 24,
    viewBoxH: 40,
    defaultWidthRatio: 0.19,
    defaultHeightRatio: 0.31,
    paths: [
      strokeOnly('M4.5 5.2H19.5V29C19.5 32.5 13 33.6 12 37.4C11 33.6 4.5 32.5 4.5 29Z', 0.85),
      strokeOnly('M6 6.8H18V28.4C18 31 12.8 31.8 12 34.4C11.2 31.8 6 31 6 28.4Z', 0.5),
      strokeOnly('M12 3.2L14 5.2H20.8V10L19.5 11.4M12 3.2L10 5.2H3.2V10L4.5 11.4', 0.45),
    ],
  },
  {
    id: 'or-mandala-octa',
    label: 'Octa Star',
    category: 'Ornaments',
    defaultColor: NEUTRAL,
    paths: [
      strokeOnly(rotSquarePath(12, 12, 7, 0), 0.75, 'square'),
      strokeOnly(rotSquarePath(12, 12, 7, 45), 0.75, 'square'),
      strokeOnly(rotSquarePath(12, 12, 4.9, 0), 0.45, 'square'),
      strokeOnly(rotSquarePath(12, 12, 4.9, 45), 0.45, 'square'),
    ],
  },
  {
    id: 'or-mandala-lattice',
    label: 'Lattice Star',
    category: 'Ornaments',
    defaultColor: NEUTRAL,
    paths: [
      strokeOnly(rotSquarePath(12, 12, 6.2, 0), 0.8, 'square'),
      strokeOnly(rotSquarePath(12, 12, 7.6, 45), 0.6, 'square'),
      strokeOnly(rotSquarePath(12, 12, 5.4, 45), 0.5, 'square'),
      strokeOnly(circlePath(12, 12, 3.6), 0.45),
    ],
  },
  {
    id: 'or-mandala-grid',
    label: 'Sacred Grid',
    category: 'Ornaments',
    defaultColor: NEUTRAL,
    paths: [
      strokeOnly(polarPolygon(12, 12, 8, () => 9.8, -67.5), 0.75, 'square'),
      strokeOnly(starPolyChords(12, 12, 8, 9.8, 3, -67.5), 0.65, 'square'),
      strokeOnly(rotSquarePath(12, 12, 5, 0), 0.5, 'square'),
    ],
  },
  {
    id: 'or-mandala-web',
    label: '12-Pt Web',
    category: 'Ornaments',
    defaultColor: NEUTRAL,
    paths: [
      strokeOnly(starPolyChords(12, 12, 12, 10, 5), 0.62, 'square'),
      strokeOnly(starPolyChords(12, 12, 12, 10, 4), 0.48, 'square'),
    ],
  },
  {
    id: 'or-mandala-floral',
    label: 'Floral Octa',
    category: 'Ornaments',
    defaultColor: NEUTRAL,
    paths: [
      strokeOnly(starPolyChords(12, 12, 8, 10, 2, -90), 0.72, 'square'),
      strokeOnly(starPolyChords(12, 12, 8, 10, 3, -90), 0.62, 'square'),
      strokeOnly(circlePath(12, 12, 9.8), 0.38),
    ],
  },
];

// ===========================================================================
// 5. Y2K (10 brutalist technical, streetwear & utility decals)
// ===========================================================================

const Y2K_PACK: VectorIconDef[] = [
  {
    id: 'y2-target-reticle',
    label: 'Reticle Box',
    category: 'Y2K',
    defaultColor: NEUTRAL,
    paths: [
      strokeOnly('M3 8V3H8M16 3H21V8M21 16V21H16M8 21H3V16', 1.2, 'square'),
      strokeOnly('M12 2.5V6.5M12 17.5V21.5M2.5 12H6.5M17.5 12H21.5', 0.9, 'butt'),
      strokeOnly(rectPath(9.2, 9.2, 5.6, 5.6), 1.1, 'square'),
      { d: circlePath(12, 12, 1.1) },
    ],
  },
  {
    id: 'y2-radar-cross',
    label: 'Radar Mark',
    category: 'Y2K',
    defaultColor: NEUTRAL,
    paths: [
      strokeOnly(circlePath(12, 12, 7.6), 1.1),
      strokeOnly('M12 1.8V22.2M1.8 12H22.2', 0.95, 'butt'),
      {
        d: `${arcSegmentPath(12, 12, 7.6, 0.1, -90, 0)}${arcSegmentPath(12, 12, 7.6, 0.1, 90, 180)}`,
      },
    ],
  },
  {
    id: 'y2-expand-arrows',
    label: 'Quad Arrows',
    category: 'Y2K',
    defaultColor: NEUTRAL,
    paths: [
      {
        d: [
          'M2.6 2.6H9.2L7.2 4.6L10.4 7.8L7.8 10.4L4.6 7.2L2.6 9.2Z',
          'M21.4 2.6V9.2L19.4 7.2L16.2 10.4L13.6 7.8L16.8 4.6L14.8 2.6Z',
          'M21.4 21.4H14.8L16.8 19.4L13.6 16.2L16.2 13.6L19.4 16.8L21.4 14.8Z',
          'M2.6 21.4V14.8L4.6 16.8L7.8 13.6L10.4 16.2L7.2 19.4L9.2 21.4Z',
        ].join(''),
      },
    ],
  },
  {
    id: 'y2-atomic-orbit',
    label: 'Atomic Orbit',
    category: 'Y2K',
    defaultColor: NEUTRAL,
    paths: [
      strokeOnly(tiltedEllipsePath(12, 12, 9.8, 3.8, 0), 0.95),
      strokeOnly(tiltedEllipsePath(12, 12, 9.8, 3.8, 60), 0.95),
      strokeOnly(tiltedEllipsePath(12, 12, 9.8, 3.8, -60), 0.95),
      { d: circlePath(12, 12, 1.8) },
    ],
  },
  {
    id: 'y2-wire-globe',
    label: 'Wire Globe',
    category: 'Y2K',
    defaultColor: NEUTRAL,
    paths: [strokeOnly(wireframeGlobePaths(12, 12, 9.4, 9.4), 0.95)],
  },
  {
    id: 'y2-recycle-tri',
    label: 'Cycle Tri',
    category: 'Y2K',
    defaultColor: NEUTRAL,
    paths: [
      strokeOnly(
        [
          'M8.5 7.5L12 2.4L15.8 8.2M13.2 7.6L15.8 8.2L16.5 5.6',
          'M17.2 12.2L20.8 18.2H13.4M15.1 16.3L13.4 18.2L15.1 20.1',
          'M10.4 18.2H3.2L6.8 12.2M4.8 12.8L6.8 12.2L7.7 14.5',
        ].join(''),
        1.5,
        'round'
      ),
    ],
  },
  {
    id: 'y2-checker-ribbon',
    label: 'Checker Bar',
    category: 'Y2K',
    defaultColor: NEUTRAL,
    viewBoxW: 48,
    viewBoxH: 10,
    defaultWidthRatio: 0.44,
    defaultHeightRatio: 0.09,
    paths: [{ d: checkerRibbonPath(48, 10, 12) }],
  },
  {
    id: 'y2-hazard-stripe',
    label: 'Hazard Bar',
    category: 'Y2K',
    defaultColor: NEUTRAL,
    viewBoxW: 48,
    viewBoxH: 10,
    defaultWidthRatio: 0.44,
    defaultHeightRatio: 0.09,
    paths: [{ d: hazardStripePath(48, 10, 10) }],
  },
  {
    id: 'y2-warning-tri',
    label: 'Warning',
    category: 'Y2K',
    defaultColor: NEUTRAL,
    paths: [
      {
        d: [
          'M12 2.4L22.2 20.2H1.8Z',
          'M11 8.8H13V14.4H11Z',
          circlePath(12, 17, 1.15),
        ].join(''),
        fillRule: 'evenodd',
      },
    ],
  },
  {
    id: 'y2-burst-tech',
    label: 'Tech Burst',
    category: 'Y2K',
    defaultColor: NEUTRAL,
    paths: [
      {
        d: `${starPath(12, 12, 16, 10.6, 3.6)}${circlePath(12, 12, 1.5)}`,
        fillRule: 'evenodd',
      },
    ],
  },
];

// ===========================================================================
// 6. CYBER (10 HUD waveforms, matrices, orbital eyes & futuristic charts)
// ===========================================================================

const CYBER_PACK: VectorIconDef[] = [
  {
    id: 'cy-waveform',
    label: 'Audio Wave',
    category: 'Cyber',
    defaultColor: NEUTRAL,
    viewBoxW: 48,
    viewBoxH: 16,
    defaultWidthRatio: 0.44,
    defaultHeightRatio: 0.14,
    paths: [
      strokeOnly(
        waveformPath(48, 16, [
          0.18, 0.35, 0.25, 0.62, 0.9, 0.48, 0.32, 0.78, 0.96, 0.55, 0.28, 0.68, 0.42, 0.85,
          0.52, 0.3, 0.72, 0.92, 0.44, 0.24, 0.56, 0.34, 0.18,
        ]),
        0.95,
        'round'
      ),
    ],
  },
  {
    id: 'cy-skewed-grid',
    label: 'Skewed Bars',
    category: 'Cyber',
    defaultColor: NEUTRAL,
    viewBoxW: 40,
    viewBoxH: 16,
    defaultWidthRatio: 0.36,
    defaultHeightRatio: 0.14,
    paths: [
      {
        d: [0, 1]
          .flatMap((row) =>
            [0, 1, 2, 3, 4, 5, 6].map((col) => {
              const x = 1.6 + col * 5.2 + (row === 0 ? 1.8 : 0);
              const y = row === 0 ? 2 : 9;
              return `M${f(x + 1.8)} ${f(y)}H${f(x + 4.4)}L${f(x + 2.6)} ${f(y + 5)}H${f(x)}Z`;
            })
          )
          .join(''),
      },
    ],
  },
  {
    id: 'cy-dot-matrix',
    label: 'Dot Matrix',
    category: 'Cyber',
    defaultColor: NEUTRAL,
    viewBoxW: 36,
    viewBoxH: 18,
    defaultWidthRatio: 0.32,
    defaultHeightRatio: 0.16,
    paths: [
      {
        d: dotMatrixPath(36, 18, 9, 4, (c, r) => !((c === 2 && r === 1) || (c === 6 && r === 2) || (c === 4 && r === 0))),
      },
    ],
  },
  {
    id: 'cy-pixel-grid',
    label: 'Pixel Grid',
    category: 'Cyber',
    defaultColor: NEUTRAL,
    viewBoxW: 36,
    viewBoxH: 18,
    defaultWidthRatio: 0.32,
    defaultHeightRatio: 0.16,
    paths: [
      {
        d: pixelGridPath(36, 18, 8, 4, (c, r) => (c + r * 3) % 5 !== 0),
      },
    ],
  },
  {
    id: 'cy-orbital-eye',
    label: 'Orbital Eye',
    category: 'Cyber',
    defaultColor: NEUTRAL,
    viewBoxW: 36,
    viewBoxH: 20,
    defaultWidthRatio: 0.32,
    defaultHeightRatio: 0.18,
    paths: [
      strokeOnly('M2 10Q18 -2.5 34 10Q18 22.5 2 10Z', 1.15),
      strokeOnly(ellipsePath(18, 10, 8.2, 5.2), 0.9),
      strokeOnly('M11 18L25 2', 1.25, 'round'),
      { d: circlePath(18, 10, 2.2) },
    ],
  },
  {
    id: 'cy-dual-globes',
    label: 'Dual Globes',
    category: 'Cyber',
    defaultColor: NEUTRAL,
    viewBoxW: 40,
    viewBoxH: 20,
    defaultWidthRatio: 0.36,
    defaultHeightRatio: 0.18,
    paths: [
      strokeOnly(wireframeGlobePaths(14, 10, 11, 7.6), 0.85),
      strokeOnly(wireframeGlobePaths(26, 10, 11, 7.6), 0.85),
    ],
  },
  {
    id: 'cy-sine-chart',
    label: 'Sine Chart',
    category: 'Cyber',
    defaultColor: NEUTRAL,
    viewBoxW: 40,
    viewBoxH: 20,
    defaultWidthRatio: 0.36,
    defaultHeightRatio: 0.18,
    paths: [
      strokeOnly('M2 10H38M20 2V18', 0.6, 'butt'),
      strokeOnly(sineWavePath(40, 20, 3, 7.2), 1.15),
    ],
  },
  {
    id: 'cy-segmented-ring',
    label: 'Gauge Ring',
    category: 'Cyber',
    defaultColor: NEUTRAL,
    paths: [
      {
        d: [0, 60, 120, 180, 240, 300]
          .map((deg) => arcSegmentPath(12, 12, 10, 5.8, deg + 5, deg + 52))
          .join(''),
      },
    ],
  },
  {
    id: 'cy-cross-cluster',
    label: 'Cross Knot',
    category: 'Cyber',
    defaultColor: NEUTRAL,
    paths: [
      {
        d: [
          circlePath(12, 6.2, 3.6),
          circlePath(17.8, 12, 3.6),
          circlePath(12, 17.8, 3.6),
          circlePath(6.2, 12, 3.6),
          rectPath(9.6, 9.6, 4.8, 4.8, 1),
        ].join(''),
      },
    ],
  },
  {
    id: 'cy-bracket-hud',
    label: 'HUD Frame',
    category: 'Cyber',
    defaultColor: NEUTRAL,
    paths: [
      strokeOnly('M2.5 8V2.5H8M16 2.5H21.5V8M21.5 16V21.5H16M8 21.5H2.5V16', 1.4, 'square'),
      strokeOnly('M12 6.5V8.5M12 15.5V17.5M6.5 12H8.5M15.5 12H17.5', 1.2, 'butt'),
      { d: circlePath(12, 12, 2.2) },
    ],
  },
];

export const GRAPHIC_PACK_ICONS: VectorIconDef[] = [
  ...BAUHAUS_PACK,
  ...BLOBS_PACK,
  ...CELESTIAL_PACK,
  ...ORNAMENTS_PACK,
  ...Y2K_PACK,
  ...CYBER_PACK,
];
