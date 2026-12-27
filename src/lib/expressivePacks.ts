import type { VectorIconDef, VectorIconPath } from './vectorIcons';

const NEUTRAL = '#F3F6F1';
const f = (n: number) => Number(n.toFixed(2));

/** Builds a circle contour path. */
function circlePath(cx: number, cy: number, r: number): string {
  return `M${f(cx - r)} ${f(cy)}A${f(r)} ${f(r)} 0 1 0 ${f(cx + r)} ${f(cy)}A${f(r)} ${f(
    r
  )} 0 1 0 ${f(cx - r)} ${f(cy)}Z`;
}

/** Builds a rounded polygon from arbitrary vertices using quadratic corner arcs. */
function roundedPolyPath(pts: ReadonlyArray<readonly [number, number]>, radius: number): string {
  const n = pts.length;
  if (n < 3) return '';
  const segs: string[] = [];
  for (let i = 0; i < n; i++) {
    const prev = pts[(i - 1 + n) % n];
    const curr = pts[i];
    const next = pts[(i + 1) % n];
    const v1x = prev[0] - curr[0];
    const v1y = prev[1] - curr[1];
    const v2x = next[0] - curr[0];
    const v2y = next[1] - curr[1];
    const l1 = Math.hypot(v1x, v1y) || 1;
    const l2 = Math.hypot(v2x, v2y) || 1;
    const d = Math.min(radius, l1 * 0.46, l2 * 0.46);
    const p1x = curr[0] + (v1x / l1) * d;
    const p1y = curr[1] + (v1y / l1) * d;
    const p2x = curr[0] + (v2x / l2) * d;
    const p2y = curr[1] + (v2y / l2) * d;
    segs.push(i === 0 ? `M${f(p1x)} ${f(p1y)}` : `L${f(p1x)} ${f(p1y)}`);
    segs.push(`Q${f(curr[0])} ${f(curr[1])} ${f(p2x)} ${f(p2y)}`);
  }
  return `${segs.join('')}Z`;
}

/** Builds a regular n-gon with rounded corners. */
function regularRoundedPoly(
  cx: number,
  cy: number,
  sides: number,
  r: number,
  cornerR: number,
  startDeg = -90
): string {
  const pts = Array.from({ length: sides }, (_, i) => {
    const a = ((startDeg + (360 * i) / sides) * Math.PI) / 180;
    return [cx + Math.cos(a) * r, cy + Math.sin(a) * r] as const;
  });
  return roundedPolyPath(pts, cornerR);
}

/** Builds a Material-style rounded cookie / wavy polygon via sinusoidal radius modulation. */
function cookieWavePath(
  cx: number,
  cy: number,
  lobes: number,
  baseR: number,
  amp: number,
  phaseDeg = 0,
  stepsPerLobe = 10
): string {
  const total = lobes * stepsPerLobe;
  const phase = (phaseDeg * Math.PI) / 180;
  const pts: string[] = [];
  for (let i = 0; i < total; i++) {
    const t = (Math.PI * 2 * i) / total;
    const r = baseR + Math.cos(t * lobes + phase) * amp;
    pts.push(`${f(cx + Math.cos(t) * r)} ${f(cy + Math.sin(t) * r)}`);
  }
  return `M${pts.join('L')}Z`;
}

/** Builds a sharp or softened alternating star path. */
function starPath(
  cx: number,
  cy: number,
  points: number,
  outerR: number,
  innerR: number,
  cornerR = 0,
  startDeg = -90
): string {
  const pts = Array.from({ length: points * 2 }, (_, i) => {
    const a = ((startDeg + (180 * i) / points) * Math.PI) / 180;
    const r = i % 2 === 0 ? outerR : innerR;
    return [cx + Math.cos(a) * r, cy + Math.sin(a) * r] as const;
  });
  return cornerR > 0
    ? roundedPolyPath(pts, cornerR)
    : `M${pts.map(([x, y]) => `${f(x)} ${f(y)}`).join('L')}Z`;
}

/** Builds a smooth daisy/flower shape with rounded elongated petals. */
function softFlowerPath(
  cx: number,
  cy: number,
  petals: number,
  outerR: number,
  innerR: number,
  power = 2.4,
  startDeg = -90
): string {
  const total = petals * 12;
  const phase = (startDeg * Math.PI) / 180;
  const pts: string[] = [];
  for (let i = 0; i < total; i++) {
    const t = (Math.PI * 2 * i) / total;
    const w = Math.pow(Math.max(0, 0.5 + 0.5 * Math.cos((t - phase) * petals)), power);
    const r = innerR + (outerR - innerR) * w;
    pts.push(`${f(cx + Math.cos(t) * r)} ${f(cy + Math.sin(t) * r)}`);
  }
  return `M${pts.join('L')}Z`;
}

/** Builds a smooth irregular freeform blob path from radial harmonics. */
function organicBlobPath(
  cx: number,
  cy: number,
  baseR: number,
  harmonics: ReadonlyArray<readonly [number, number, number]>,
  sx = 1,
  sy = 1,
  samples = 72
): string {
  const pts: string[] = [];
  for (let i = 0; i < samples; i++) {
    const t = (Math.PI * 2 * i) / samples;
    let r = baseR;
    for (const [k, amp, ph] of harmonics) {
      r += Math.cos(t * k + ph) * amp;
    }
    pts.push(`${f(cx + Math.cos(t) * r * sx)} ${f(cy + Math.sin(t) * r * sy)}`);
  }
  return `M${pts.join('L')}Z`;
}

/** Builds an asymmetric comic explosion burst. */
function comicBurstPath(
  cx: number,
  cy: number,
  radii: readonly number[],
  rx = 1,
  ry = 1,
  startDeg = -90
): string {
  const pts = radii.map((r, i) => {
    const a = ((startDeg + (360 * i) / radii.length) * Math.PI) / 180;
    return `${f(cx + Math.cos(a) * r * rx)} ${f(cy + Math.sin(a) * r * ry)}`;
  });
  return `M${pts.join('L')}Z`;
}

/** Builds a rotated ellipse contour path. */
function tiltedEllipse(cx: number, cy: number, rx: number, ry: number, deg: number, steps = 40): string {
  const rad = (deg * Math.PI) / 180;
  const cd = Math.cos(rad);
  const sd = Math.sin(rad);
  const pts: string[] = [];
  for (let i = 0; i < steps; i++) {
    const t = (Math.PI * 2 * i) / steps;
    const x = Math.cos(t) * rx;
    const y = Math.sin(t) * ry;
    pts.push(`${f(cx + x * cd - y * sd)} ${f(cy + x * sd + y * cd)}`);
  }
  return `M${pts.join('L')}Z`;
}

/** Builds a pixel circle from boolean row widths (Material Pixel Circle). */
function pixelRowsPath(rows: readonly string[], ox: number, oy: number, cell: number): string {
  const out: string[] = [];
  for (let r = 0; r < rows.length; r++) {
    const row = rows[r];
    let c = 0;
    while (c < row.length) {
      if (row[c] === '#') {
        const start = c;
        while (c < row.length && row[c] === '#') c++;
        const x = ox + start * cell;
        const y = oy + r * cell;
        const w = (c - start) * cell;
        out.push(`M${f(x)} ${f(y)}H${f(x + w)}V${f(y + cell + 0.04)}H${f(x)}Z`);
      } else {
        c++;
      }
    }
  }
  return out.join('');
}

const strokeMark = (
  d: string,
  width: number,
  cap: VectorIconPath['strokeLinecap'] = 'round'
): VectorIconPath => ({
  d,
  mode: 'stroke',
  strokeOnlyWidth: width,
  strokeLinecap: cap,
  strokeLinejoin: 'round',
});

// ===========================================================================
// 1. EXPRESSIVE (All 35 Material Expressive Shapes)
// ===========================================================================

const EXPRESSIVE_PACK: VectorIconDef[] = [
  {
    id: 'mx-circle',
    label: 'Circle',
    category: 'Expressive',
    defaultColor: NEUTRAL,
    paths: [{ d: circlePath(12, 12, 9.6) }],
  },
  {
    id: 'mx-square',
    label: 'Square',
    category: 'Expressive',
    defaultColor: NEUTRAL,
    paths: [{ d: roundedPolyPath([[3, 3], [21, 3], [21, 21], [3, 21]], 4.8) }],
  },
  {
    id: 'mx-slanted',
    label: 'Slanted',
    category: 'Expressive',
    defaultColor: NEUTRAL,
    paths: [{ d: roundedPolyPath([[5.2, 3.6], [21.2, 4.6], [18.8, 20.4], [2.8, 19.4]], 3.2) }],
  },
  {
    id: 'mx-arch',
    label: 'Arch',
    category: 'Expressive',
    defaultColor: NEUTRAL,
    paths: [{ d: 'M3.5 11.4A8.5 8.5 0 0 1 20.5 11.4V18.2Q20.5 21.2 17.5 21.2H6.5Q3.5 21.2 3.5 18.2Z' }],
  },
  {
    id: 'mx-semicircle',
    label: 'Semicircle',
    category: 'Expressive',
    defaultColor: NEUTRAL,
    paths: [{ d: 'M2.4 16.4A9.6 9.6 0 0 1 21.6 16.4V17.4Q21.6 19.4 19.6 19.4H4.4Q2.4 19.4 2.4 17.4Z' }],
  },
  {
    id: 'mx-oval',
    label: 'Oval',
    category: 'Expressive',
    defaultColor: NEUTRAL,
    paths: [{ d: tiltedEllipse(12, 12, 10.2, 6.4, -36) }],
  },
  {
    id: 'mx-pill',
    label: 'Pill',
    category: 'Expressive',
    defaultColor: NEUTRAL,
    paths: [{ d: tiltedEllipse(12, 12, 9.2, 7.2, -38) }],
  },
  {
    id: 'mx-triangle',
    label: 'Triangle',
    category: 'Expressive',
    defaultColor: NEUTRAL,
    paths: [{ d: regularRoundedPoly(12, 13.6, 3, 10.2, 2.5, -90) }],
  },
  {
    id: 'mx-arrow',
    label: 'Arrow',
    category: 'Expressive',
    defaultColor: NEUTRAL,
    paths: [{ d: roundedPolyPath([[12, 3.2], [21.6, 19.6], [12, 16.4], [2.4, 19.6]], 3.2) }],
  },
  {
    id: 'mx-fan',
    label: 'Fan',
    category: 'Expressive',
    defaultColor: NEUTRAL,
    paths: [{ d: 'M4 6.6Q4 3.6 7 3.6A14.4 14.4 0 0 1 20.4 17Q20.4 20 17.4 20H7Q4 20 4 17Z' }],
  },
  {
    id: 'mx-diamond',
    label: 'Diamond',
    category: 'Expressive',
    defaultColor: NEUTRAL,
    paths: [{ d: roundedPolyPath([[12, 2.4], [20.2, 12], [12, 21.6], [3.8, 12]], 3) }],
  },
  {
    id: 'mx-clamshell',
    label: 'Clamshell',
    category: 'Expressive',
    defaultColor: NEUTRAL,
    paths: [{ d: roundedPolyPath([[7, 5.2], [17, 5.2], [21.8, 12], [17, 18.8], [7, 18.8], [2.2, 12]], 3.2) }],
  },
  {
    id: 'mx-pentagon',
    label: 'Pentagon',
    category: 'Expressive',
    defaultColor: NEUTRAL,
    paths: [{ d: regularRoundedPoly(12, 12.6, 5, 9.8, 2.8, -90) }],
  },
  {
    id: 'mx-gem',
    label: 'Gem',
    category: 'Expressive',
    defaultColor: NEUTRAL,
    paths: [{ d: roundedPolyPath([[12, 2.6], [19.4, 7.2], [19.8, 16.2], [12, 21.2], [4.2, 16.2], [4.6, 7.2]], 3.6) }],
  },
  {
    id: 'mx-very-sunny',
    label: 'Very Sunny',
    category: 'Expressive',
    defaultColor: NEUTRAL,
    paths: [{ d: starPath(12, 12, 8, 10.2, 7.2, 2.2) }],
  },
  {
    id: 'mx-sunny',
    label: 'Sunny',
    category: 'Expressive',
    defaultColor: NEUTRAL,
    paths: [{ d: starPath(12, 12, 8, 10.1, 8.1, 2.6, -67.5) }],
  },
  {
    id: 'mx-cookie-4',
    label: '4-Cookie',
    category: 'Expressive',
    defaultColor: NEUTRAL,
    paths: [{ d: cookieWavePath(12, 12, 4, 8.3, 1.45, 45) }],
  },
  {
    id: 'mx-cookie-6',
    label: '6-Cookie',
    category: 'Expressive',
    defaultColor: NEUTRAL,
    paths: [{ d: cookieWavePath(12, 12, 6, 8.85, 0.9, 30) }],
  },
  {
    id: 'mx-cookie-7',
    label: '7-Cookie',
    category: 'Expressive',
    defaultColor: NEUTRAL,
    paths: [{ d: cookieWavePath(12, 12, 7, 8.95, 0.85, -90) }],
  },
  {
    id: 'mx-cookie-9',
    label: '9-Cookie',
    category: 'Expressive',
    defaultColor: NEUTRAL,
    paths: [{ d: cookieWavePath(12, 12, 9, 9.05, 0.72, -90) }],
  },
  {
    id: 'mx-cookie-12',
    label: '12-Cookie',
    category: 'Expressive',
    defaultColor: NEUTRAL,
    paths: [{ d: cookieWavePath(12, 12, 12, 9.15, 0.65, -90, 8) }],
  },
  {
    id: 'mx-clover-4',
    label: '4-Clover',
    category: 'Expressive',
    defaultColor: NEUTRAL,
    paths: [
      {
        d: [
          circlePath(8.1, 8.1, 5.1),
          circlePath(15.9, 8.1, 5.1),
          circlePath(8.1, 15.9, 5.1),
          circlePath(15.9, 15.9, 5.1),
        ].join(''),
      },
    ],
  },
  {
    id: 'mx-clover-8',
    label: '8-Clover',
    category: 'Expressive',
    defaultColor: NEUTRAL,
    paths: [{ d: cookieWavePath(12, 12, 8, 8.85, 1.15, -90) }],
  },
  {
    id: 'mx-burst',
    label: 'Burst',
    category: 'Expressive',
    defaultColor: NEUTRAL,
    paths: [{ d: starPath(12, 12, 12, 10.4, 5.8, 0) }],
  },
  {
    id: 'mx-soft-burst',
    label: 'Soft Burst',
    category: 'Expressive',
    defaultColor: NEUTRAL,
    paths: [{ d: starPath(12, 12, 10, 10.3, 6.7, 1.4) }],
  },
  {
    id: 'mx-boom',
    label: 'Boom',
    category: 'Expressive',
    defaultColor: NEUTRAL,
    paths: [{ d: starPath(12, 12, 16, 10.6, 3.8, 0) }],
  },
  {
    id: 'mx-soft-boom',
    label: 'Soft Boom',
    category: 'Expressive',
    defaultColor: NEUTRAL,
    paths: [{ d: softFlowerPath(12, 12, 14, 10.4, 4.1, 2.8) }],
  },
  {
    id: 'mx-flower',
    label: 'Flower',
    category: 'Expressive',
    defaultColor: NEUTRAL,
    paths: [{ d: softFlowerPath(12, 12, 8, 10.1, 5.4, 1.8) }],
  },
  {
    id: 'mx-puffy',
    label: 'Puffy',
    category: 'Expressive',
    defaultColor: NEUTRAL,
    paths: [
      {
        d: [
          circlePath(7.2, 13.4, 4.2),
          circlePath(16.8, 13.4, 4.2),
          circlePath(9.6, 9.8, 4.2),
          circlePath(14.4, 9.8, 4.2),
          circlePath(12, 14.2, 4.2),
          circlePath(10.6, 11.8, 4.4),
          circlePath(13.4, 11.8, 4.4),
        ].join(''),
      },
    ],
  },
  {
    id: 'mx-puffy-diamond',
    label: 'Puffy Gem',
    category: 'Expressive',
    defaultColor: NEUTRAL,
    paths: [
      {
        d: [
          circlePath(12, 6.8, 4.3),
          circlePath(17.2, 12, 4.3),
          circlePath(12, 17.2, 4.3),
          circlePath(6.8, 12, 4.3),
          'M7 7H17V17H7Z',
        ].join(''),
      },
    ],
  },
  {
    id: 'mx-ghostish',
    label: 'Ghost-ish',
    category: 'Expressive',
    defaultColor: NEUTRAL,
    paths: [
      {
        d: 'M3.6 12A8.4 8.4 0 0 1 20.4 12V17.4Q20.4 20.8 17.2 20.8Q14.2 18.6 12 18.6Q9.8 18.6 6.8 20.8Q3.6 20.8 3.6 17.4Z',
      },
    ],
  },
  {
    id: 'mx-pixel-circle',
    label: 'Pixel Circle',
    category: 'Expressive',
    defaultColor: NEUTRAL,
    paths: [
      {
        d: pixelRowsPath(
          [
            '...#####...',
            '..#######..',
            '.#########.',
            '###########',
            '###########',
            '###########',
            '###########',
            '###########',
            '.#########.',
            '..#######..',
            '...#####...',
          ],
          2.1,
          2.1,
          1.8
        ),
      },
    ],
  },
  {
    id: 'mx-pixel-triangle',
    label: 'Pixel Arrow',
    category: 'Expressive',
    defaultColor: NEUTRAL,
    paths: [
      {
        d: pixelRowsPath(
          [
            '##......',
            '###.....',
            '####....',
            '######..',
            '########',
            '######..',
            '####....',
            '###.....',
            '##......',
          ],
          4.8,
          3.9,
          1.8
        ),
      },
    ],
  },
  {
    id: 'mx-bun',
    label: 'Bun',
    category: 'Expressive',
    defaultColor: NEUTRAL,
    paths: [
      {
        d: 'M4.2 8.2Q4.2 3.4 9 3.4H15Q19.8 3.4 19.8 8.2Q19.8 11.2 16.4 12Q19.8 12.8 19.8 15.8Q19.8 20.6 15 20.6H9Q4.2 20.6 4.2 15.8Q4.2 12.8 7.6 12Q4.2 11.2 4.2 8.2Z',
      },
    ],
  },
  {
    id: 'mx-heart',
    label: 'Heart',
    category: 'Expressive',
    defaultColor: NEUTRAL,
    paths: [
      {
        d: 'M12 20.8C11.4 20.8 10.9 20.5 10.5 20.1C5.3 15.5 2.4 12.5 2.4 8.6C2.4 5.5 4.8 3.2 7.8 3.2C9.6 3.2 11.1 4.1 12 5.4C12.9 4.1 14.4 3.2 16.2 3.2C19.2 3.2 21.6 5.5 21.6 8.6C21.6 12.5 18.7 15.5 13.5 20.1C13.1 20.5 12.6 20.8 12 20.8Z',
      },
    ],
  },
];

// ===========================================================================
// 2. QUIRKY (12 playful freeform shapes from reference 1)
// ===========================================================================

const QUIRKY_PACK: VectorIconDef[] = [
  {
    id: 'qk-comic-burst',
    label: 'Comic Burst',
    category: 'Quirky',
    defaultColor: NEUTRAL,
    viewBoxW: 30,
    viewBoxH: 22,
    defaultWidthRatio: 0.28,
    defaultHeightRatio: 0.2,
    paths: [
      {
        d: comicBurstPath(
          15,
          11,
          [11.2, 6.4, 9.6, 5.8, 12.2, 6.2, 10.4, 5.6, 13.2, 6.4, 11.4, 6.0, 12.0, 5.8, 10.6, 6.2, 12.8, 6.0],
          1.12,
          0.78
        ),
      },
    ],
  },
  {
    id: 'qk-star-splatter',
    label: 'Splatter',
    category: 'Quirky',
    defaultColor: NEUTRAL,
    viewBoxW: 28,
    viewBoxH: 22,
    defaultWidthRatio: 0.26,
    defaultHeightRatio: 0.2,
    paths: [
      {
        d: comicBurstPath(14, 11, [10.4, 4.4, 8.8, 4.1, 12.6, 4.2, 9.2, 4.8, 11.8, 4.2, 9.8, 4.6, 12.0, 4.4], 1.05, 0.85, -75),
      },
    ],
  },
  {
    id: 'qk-stacked-squiggle',
    label: 'Squiggle',
    category: 'Quirky',
    defaultColor: NEUTRAL,
    paths: [strokeMark('M6.8 5.2C14.2 3.2 19.2 6.8 11.2 9.4C4.2 11.6 18.8 13.2 11.6 16.4C6.8 18.4 12.8 20.6 16.8 19.4', 4.6)],
  },
  {
    id: 'qk-wavy-cloud',
    label: 'Wavy Cloud',
    category: 'Quirky',
    defaultColor: NEUTRAL,
    viewBoxW: 30,
    viewBoxH: 22,
    defaultWidthRatio: 0.27,
    defaultHeightRatio: 0.2,
    paths: [{ d: organicBlobPath(15, 11, 7.6, [[3, 0.8, 0.2], [7, 1.35, 1.1], [11, 0.7, 2.0]], 1.48, 0.94) }],
  },
  {
    id: 'qk-s-ribbon',
    label: 'S-Ribbon',
    category: 'Quirky',
    defaultColor: NEUTRAL,
    paths: [strokeMark('M4.5 18.8C7.8 16.6 5.4 10.6 11.2 10.6C16.8 10.6 15 4.4 19.8 4.8', 3.4)],
  },
  {
    id: 'qk-funky-daisy',
    label: 'Funky Daisy',
    category: 'Quirky',
    defaultColor: NEUTRAL,
    paths: [
      {
        d: `${organicBlobPath(12, 12, 7.2, [[6, 2.35, 0.3], [3, 0.6, 1.2]])}${circlePath(12, 12, 2.3)}`,
        fillRule: 'evenodd',
      },
    ],
  },
  {
    id: 'qk-spiky-puff',
    label: 'Spiky Puff',
    category: 'Quirky',
    defaultColor: NEUTRAL,
    paths: [{ d: organicBlobPath(12, 12, 7.5, [[9, 2.1, 0.4], [5, 0.8, 1.6]], 1.12, 0.95) }],
  },
  {
    id: 'qk-chunky-x',
    label: 'Chunky X',
    category: 'Quirky',
    defaultColor: NEUTRAL,
    paths: [
      strokeMark('M5.6 5.8C8.6 9.8 14.8 14.8 18.4 18.2', 4.6),
      strokeMark('M18.4 5.6C14.8 9.2 9.2 14.8 5.6 18.4', 4.6),
    ],
  },
  {
    id: 'qk-puddle-blob',
    label: 'Puddle',
    category: 'Quirky',
    defaultColor: NEUTRAL,
    viewBoxW: 28,
    viewBoxH: 20,
    defaultWidthRatio: 0.26,
    defaultHeightRatio: 0.19,
    paths: [{ d: organicBlobPath(14, 10, 6.8, [[2, 2.6, 0.1], [3, 1.2, 1.4], [5, 0.65, 2.3]], 1.22, 0.88) }],
  },
  {
    id: 'qk-spiral-loop',
    label: 'Spiral Curl',
    category: 'Quirky',
    defaultColor: NEUTRAL,
    viewBoxW: 32,
    viewBoxH: 18,
    defaultWidthRatio: 0.3,
    defaultHeightRatio: 0.17,
    paths: [strokeMark('M3.2 10.6C7.6 5.2 19.6 5.2 19.4 11.4C19.2 15.8 12.6 15.2 13.6 10.2C14.6 5.4 24.4 5.2 28.8 11.8', 2.2)],
  },
  {
    id: 'qk-jagged-star',
    label: 'Jagged Star',
    category: 'Quirky',
    defaultColor: NEUTRAL,
    paths: [
      {
        d: comicBurstPath(12, 12, [10.4, 6.2, 9.2, 5.4, 10.2, 5.9, 8.8, 5.2, 10.6, 5.8, 9.6, 5.6, 10.4, 6.1, 8.9, 5.5], 1, 1, -82),
      },
    ],
  },
  {
    id: 'qk-scribble-cloud',
    label: 'Scribble',
    category: 'Quirky',
    defaultColor: NEUTRAL,
    viewBoxW: 30,
    viewBoxH: 22,
    defaultWidthRatio: 0.27,
    defaultHeightRatio: 0.2,
    paths: [strokeMark('M4.6 13.6L10.8 4.4L9.2 15.8L17.4 4.8L13.8 17.6L23.4 6.2L19.6 17.2L26.2 12.2', 3.4)],
  },
];

// ===========================================================================
// 3. ORGANIC (12 chunky rounded organic cutouts from reference 3)
// ===========================================================================

const ORGANIC_PACK: VectorIconDef[] = [
  {
    id: 'og-coral-leaf',
    label: 'Coral Leaf',
    category: 'Organic',
    defaultColor: NEUTRAL,
    paths: [
      {
        d: 'M12 20.6C6.4 20.6 2.8 16.4 3.2 12.6C3.5 9.8 6.8 10.6 8.2 12.2C6.4 8.2 8.2 4.2 10.8 4.2C12.8 4.2 13.4 7.8 13.2 10.6C15.2 7.2 19.2 6.8 20.4 9.8C21.8 13.4 18.2 20.6 12 20.6Z',
      },
    ],
  },
  {
    id: 'og-chunky-star',
    label: 'Chunky Star',
    category: 'Organic',
    defaultColor: NEUTRAL,
    paths: [{ d: starPath(12, 12, 5, 10.2, 5.2, 2.3, -78) }],
  },
  {
    id: 'og-cloud-tuft',
    label: 'Cloud Tuft',
    category: 'Organic',
    defaultColor: NEUTRAL,
    paths: [
      {
        d: [
          circlePath(6.8, 12.2, 4.4),
          circlePath(11.4, 8.6, 4.2),
          circlePath(17.2, 11.4, 4.4),
          circlePath(10.6, 15.2, 4.2),
          circlePath(15.6, 14.8, 4),
        ].join(''),
      },
    ],
  },
  {
    id: 'og-swirl-petals',
    label: 'Swirl Flower',
    category: 'Organic',
    defaultColor: NEUTRAL,
    paths: [
      strokeMark('M12 12C13.6 8.6 13.2 4.2 10.6 4.4', 3.4),
      strokeMark('M12 12C15.8 11.6 19.4 9.2 18.2 6.8', 3.4),
      strokeMark('M12 12C14.8 14.8 18.4 17.2 16.4 19.2', 3.4),
      strokeMark('M12 12C9.4 15.2 7.4 19.4 9.8 20', 3.4),
      strokeMark('M12 12C8.2 12.2 4.4 14.2 5.4 16.8', 3.4),
      strokeMark('M12 12C9 9 5.6 6.8 7.6 4.8', 3.4),
    ],
  },
  {
    id: 'og-wavy-pillar',
    label: 'Wavy Pillar',
    category: 'Organic',
    defaultColor: NEUTRAL,
    paths: [
      {
        d: 'M7 6.8Q7 3.2 11.4 3.2H14.8Q18.6 3.2 18.6 6.8Q18.6 9.4 16.2 10.2Q19.8 11.2 19.8 14Q19.8 16.6 16.8 17.4Q19 18.4 18.8 20Q18.6 21.2 15.4 21.2H8.4Q5.2 21.2 5.2 18Q5.2 15.6 7.4 14.6Q4.8 13.4 4.8 10.8Q4.8 8.4 7.4 7.6Z',
      },
    ],
  },
  {
    id: 'og-diag-scribble',
    label: 'Brush Puff',
    category: 'Organic',
    defaultColor: NEUTRAL,
    paths: [
      strokeMark('M5.4 9.4L10.8 4.4M5 15.4L15.4 4.8M6.6 19.4L19 7M12.4 19.6L19.4 12.8', 4.4),
    ],
  },
  {
    id: 'og-soft-starblob',
    label: 'Star Blob',
    category: 'Organic',
    defaultColor: NEUTRAL,
    paths: [{ d: cookieWavePath(12, 12, 5, 8.6, 1.85, -82) }],
  },
  {
    id: 'og-crown-tuft',
    label: 'Crown Tuft',
    category: 'Organic',
    defaultColor: NEUTRAL,
    paths: [
      {
        d: 'M4.2 15.8C3.2 11.8 4.8 7.6 6.8 7.8C8.4 8 9 11.2 9.4 11.2C9.8 11.2 10.4 6.2 12.2 6.2C14 6.2 14.6 11 15 11C15.4 11 16.2 7.2 17.8 7.6C19.6 8 20.6 12.4 19.6 16C18.6 19.6 15.2 20.6 12 20.6C8.8 20.6 5.2 19.8 4.2 15.8Z',
      },
    ],
  },
  {
    id: 'og-double-w',
    label: 'Wavy Arch',
    category: 'Organic',
    defaultColor: NEUTRAL,
    paths: [
      {
        d: 'M4.8 6.4C5.4 3.4 8.6 3.6 9.6 7.8C10.2 4.2 13.8 4.2 14.4 7.8C15.4 3.6 18.6 3.4 19.2 6.4L20.4 15.6C20.8 19.8 15.6 21.8 13.2 18.4C12 19.6 11.2 19.6 10.4 18.4C8.2 21.8 3.2 19.8 3.6 15.6Z',
      },
    ],
  },
  {
    id: 'og-twin-peanut',
    label: 'Peanut',
    category: 'Organic',
    defaultColor: NEUTRAL,
    paths: [
      {
        d: [circlePath(8.6, 12.4, 5.8), circlePath(15.6, 11.4, 5.4), 'M8.6 7.6H15.6V16.4H8.6Z'].join(''),
      },
    ],
  },
  {
    id: 'og-rolling-hill',
    label: 'Wave Mound',
    category: 'Organic',
    defaultColor: NEUTRAL,
    paths: [
      {
        d: 'M3.2 19.8C2.4 16.4 4.2 11.6 7.2 11.6C9.6 11.6 10.2 13.8 11.6 12.6C13.4 11 13.2 4.2 17.4 4.2C21.2 4.2 21.6 14.2 20.6 19.8Z',
      },
    ],
  },
  {
    id: 'og-notched-block',
    label: 'Soft Spool',
    category: 'Organic',
    defaultColor: NEUTRAL,
    paths: [
      {
        d: 'M4.4 5.4Q12 3.2 19.6 5.4Q20.8 10 16.8 12Q20.8 14.6 19.8 19.4Q12 21.2 4.2 19.4Q3.4 14.4 7.2 12Q3.4 10 4.4 5.4Z',
      },
    ],
  },
];

// ===========================================================================
// 4. DOODLES (12 playful bold hand-drawn line marks from reference 4)
// ===========================================================================

const DOODLES_PACK: VectorIconDef[] = [
  {
    id: 'dd-double-loop',
    label: 'Double Loop',
    category: 'Doodles',
    defaultColor: NEUTRAL,
    viewBoxW: 40,
    viewBoxH: 22,
    defaultWidthRatio: 0.36,
    defaultHeightRatio: 0.2,
    paths: [
      strokeMark(
        'M3 16.2C9.6 17.8 18.6 14.4 18.4 7.8C18.2 2.4 11.6 2.8 11.6 8.4C11.6 15.6 20.8 17.2 26.8 13.8C31.4 11.2 31.4 3.2 26.6 3.2C22 3.2 21.8 11.8 27.6 15.2C31.4 17.4 35 16.4 37 15.4',
        2.3
      ),
    ],
  },
  {
    id: 'dd-single-curl',
    label: 'Single Curl',
    category: 'Doodles',
    defaultColor: NEUTRAL,
    viewBoxW: 32,
    viewBoxH: 22,
    defaultWidthRatio: 0.28,
    defaultHeightRatio: 0.2,
    paths: [
      strokeMark('M4 13.2C4.2 19.2 19.2 18.6 19.8 9.2C20.2 3.2 13.2 3.2 12.8 9.2C12.4 17.4 24 19.2 28 11.8', 2.4),
    ],
  },
  {
    id: 'dd-quote-dashes',
    label: 'Quote Marks',
    category: 'Doodles',
    defaultColor: NEUTRAL,
    paths: [
      strokeMark('M5.4 8.2L9.2 16.4', 2.8, 'butt'),
      strokeMark('M14.2 6.8L18.4 15.2', 2.8, 'butt'),
    ],
  },
  {
    id: 'dd-bouncy-wave',
    label: 'Bouncy Wave',
    category: 'Doodles',
    defaultColor: NEUTRAL,
    viewBoxW: 38,
    viewBoxH: 18,
    defaultWidthRatio: 0.34,
    defaultHeightRatio: 0.16,
    paths: [
      strokeMark('M3.5 14C3.5 5 10.5 3.6 12.5 12.6C14.5 3.6 22 3.6 23.6 12.6C25.6 3.6 32.8 4.4 34.4 13.6', 2.6),
    ],
  },
  {
    id: 'dd-triple-arch',
    label: 'Triple Arch',
    category: 'Doodles',
    defaultColor: NEUTRAL,
    viewBoxW: 38,
    viewBoxH: 18,
    defaultWidthRatio: 0.34,
    defaultHeightRatio: 0.16,
    paths: [
      strokeMark('M3.5 14.5V8.6A5 5 0 0 1 13.5 8.6V13.8V8.6A5 5 0 0 1 23.5 8.6V13.8V8.6A5 5 0 0 1 33.5 8.6V14.5', 2.5),
    ],
  },
  {
    id: 'dd-zig-squiggle',
    label: 'Zig Wave',
    category: 'Doodles',
    defaultColor: NEUTRAL,
    viewBoxW: 38,
    viewBoxH: 18,
    defaultWidthRatio: 0.34,
    defaultHeightRatio: 0.16,
    paths: [
      strokeMark('M3 10.4Q7.8 3.2 11.4 9.6T19.6 8.4T28 9.2T35 12.6', 2.4),
    ],
  },
  {
    id: 'dd-bold-asterisk',
    label: 'Doodle Star',
    category: 'Doodles',
    defaultColor: NEUTRAL,
    paths: [
      strokeMark('M12 2.8V21.2M2.8 12H21.2M5.5 5.5L18.5 18.5M18.5 5.5L5.5 18.5', 2.4, 'butt'),
    ],
  },
  {
    id: 'dd-cross-mark',
    label: 'Cross Mark',
    category: 'Doodles',
    defaultColor: NEUTRAL,
    paths: [strokeMark('M5.4 5.4L18.6 18.6M18.6 5.4L5.4 18.6', 3.4, 'butt')],
  },
  {
    id: 'dd-burst-ticks',
    label: 'Burst Ticks',
    category: 'Doodles',
    defaultColor: NEUTRAL,
    paths: [
      strokeMark('M12 4.2V10.4M4.8 7.2L8.8 11.6M19.2 7.2L15.2 11.6M3.8 16.2L8.2 14.8M20.2 16.2L15.8 14.8', 2.2, 'butt'),
    ],
  },
  {
    id: 'dd-open-triangle',
    label: 'Tri Frame',
    category: 'Doodles',
    defaultColor: NEUTRAL,
    paths: [strokeMark('M12 4.2L20.4 19.2H3.6Z', 2.4, 'square')],
  },
  {
    id: 'dd-snake-curve',
    label: 'Snake Line',
    category: 'Doodles',
    defaultColor: NEUTRAL,
    viewBoxW: 36,
    viewBoxH: 20,
    defaultWidthRatio: 0.32,
    defaultHeightRatio: 0.18,
    paths: [
      strokeMark('M3.8 16.8C5.2 10.6 11.2 14.4 13.8 10.2C16.4 6 22 10.6 25.4 6.2C27.4 3.6 31.2 4.4 32.4 7.8', 2.4),
    ],
  },
  {
    id: 'dd-loop-ribbon',
    label: 'Loop Ribbon',
    category: 'Doodles',
    defaultColor: NEUTRAL,
    viewBoxW: 36,
    viewBoxH: 20,
    defaultWidthRatio: 0.32,
    defaultHeightRatio: 0.18,
    paths: [
      strokeMark('M3.6 15.8C10.8 17 24.4 14.6 26.2 8.2C27.6 3.4 20.6 2.8 19.2 8.2C17.8 13.8 25.4 17.6 32.6 13.6', 2.4),
    ],
  },
];

export const EXPRESSIVE_PACK_ICONS: VectorIconDef[] = [
  ...EXPRESSIVE_PACK,
  ...QUIRKY_PACK,
  ...ORGANIC_PACK,
  ...DOODLES_PACK,
];
