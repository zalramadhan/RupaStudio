import type { VectorIconDef, VectorIconPath } from './vectorIcons';

const NEUTRAL = '#F3F6F1';
const f = (n: number) => Number(n.toFixed(2));

/** Builds a circle contour path. */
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

/** Builds a rounded rectangle path. */
function rectPath(x: number, y: number, w: number, h: number, r = 0): string {
  if (r <= 0.01) return `M${f(x)} ${f(y)}H${f(x + w)}V${f(y + h)}H${f(x)}Z`;
  const cr = Math.min(r, w / 2, h / 2);
  return [
    `M${f(x + cr)} ${f(y)}`,
    `H${f(x + w - cr)}Q${f(x + w)} ${f(y)} ${f(x + w)} ${f(y + cr)}`,
    `V${f(y + h - cr)}Q${f(x + w)} ${f(y + h)} ${f(x + w - cr)} ${f(y + h)}`,
    `H${f(x + cr)}Q${f(x)} ${f(y + h)} ${f(x)} ${f(y + h - cr)}`,
    `V${f(y + cr)}Q${f(x)} ${f(y)} ${f(x + cr)} ${f(y)}Z`,
  ].join('');
}

/** Builds a wireframe globe with latitude/longitude ellipses. */
function globeLines(cx: number, cy: number, rx: number, ry: number): string {
  return [
    ellipsePath(cx, cy, rx, ry),
    ellipsePath(cx, cy, rx * 0.62, ry),
    ellipsePath(cx, cy, rx * 0.28, ry),
    `M${f(cx - rx)} ${f(cy)}H${f(cx + rx)}`,
    `M${f(cx - rx * 0.9)} ${f(cy - ry * 0.44)}Q${f(cx)} ${f(cy - ry * 0.16)} ${f(
      cx + rx * 0.9
    )} ${f(cy - ry * 0.44)}`,
    `M${f(cx - rx * 0.9)} ${f(cy + ry * 0.44)}Q${f(cx)} ${f(cy + ry * 0.16)} ${f(
      cx + rx * 0.9
    )} ${f(cy + ry * 0.44)}`,
  ].join('');
}

/** Builds a smooth oscillating sine wave path between x0..x1. */
function waveCurve(
  x0: number,
  x1: number,
  cy: number,
  amp: number,
  cycles: number,
  phase = 0,
  samples = 40
): string {
  const pts: string[] = [];
  for (let i = 0; i <= samples; i++) {
    const t = i / samples;
    const x = x0 + t * (x1 - x0);
    const y = cy - Math.sin(t * Math.PI * 2 * cycles + phase) * amp;
    pts.push(`${f(x)} ${f(y)}`);
  }
  return `M${pts.join('L')}`;
}

/** Builds variable-width vertical barcode bars. */
function barcodePath(w: number, h: number): string {
  const pattern = [
    1.1, 0.7, 0.6, 1.4, 0.5, 0.9, 1.8, 0.6, 0.5, 1.2, 0.8, 0.5, 1.6, 0.7, 1.1, 0.5, 0.6, 1.9,
    0.7, 0.5, 1.0, 1.3, 0.6, 0.8, 1.5, 0.5, 0.7, 1.2, 0.6, 1.4,
  ];
  const total = pattern.reduce((a, b) => a + b, 0);
  const scale = (w - 2) / total;
  let x = 1;
  const bars: string[] = [];
  pattern.forEach((unit, idx) => {
    const bw = unit * scale;
    if (idx % 2 === 0) {
      bars.push(rectPath(x, 1, bw, h - 2));
    }
    x += bw;
  });
  return bars.join('');
}

/** Builds an arc wedge sector for radiation trefoil cutouts. */
function wedgeSector(cx: number, cy: number, rIn: number, rOut: number, a0Deg: number, a1Deg: number): string {
  const a0 = (a0Deg * Math.PI) / 180;
  const a1 = (a1Deg * Math.PI) / 180;
  return [
    `M${f(cx + Math.cos(a0) * rOut)} ${f(cy + Math.sin(a0) * rOut)}`,
    `A${f(rOut)} ${f(rOut)} 0 0 1 ${f(cx + Math.cos(a1) * rOut)} ${f(cy + Math.sin(a1) * rOut)}`,
    `L${f(cx + Math.cos(a1) * rIn)} ${f(cy + Math.sin(a1) * rIn)}`,
    `A${f(rIn)} ${f(rIn)} 0 0 0 ${f(cx + Math.cos(a0) * rIn)} ${f(cy + Math.sin(a0) * rIn)}Z`,
  ].join('');
}

const wire = (
  d: string,
  width = 0.75,
  cap: VectorIconPath['strokeLinecap'] = 'round'
): VectorIconPath => ({
  d,
  mode: 'stroke',
  strokeOnlyWidth: width,
  strokeLinecap: cap,
  strokeLinejoin: 'round',
});

export const WIREFRAME_PACK_ICONS: VectorIconDef[] = [
  // 1. Wireframe Star Globes & Tunnel Meshes
  {
    id: 'wf-star-globe-wide',
    label: 'Star Globe',
    category: 'Wireframe',
    defaultColor: NEUTRAL,
    viewBoxW: 48,
    viewBoxH: 20,
    defaultWidthRatio: 0.46,
    defaultHeightRatio: 0.19,
    paths: [
      wire(globeLines(24, 10, 22, 8), 0.78),
      { d: sparklePath(24, 10, 5.2, 5.2, 0.2) },
    ],
  },
  {
    id: 'wf-star-globe-round',
    label: 'Star Orb',
    category: 'Wireframe',
    defaultColor: NEUTRAL,
    paths: [
      wire(globeLines(12, 12, 9.6, 9.6), 0.9),
      { d: sparklePath(12, 12, 4.4, 4.4, 0.22) },
    ],
  },
  {
    id: 'wf-burst-oval',
    label: 'Burst Oval',
    category: 'Wireframe',
    defaultColor: NEUTRAL,
    viewBoxW: 40,
    viewBoxH: 20,
    defaultWidthRatio: 0.38,
    defaultHeightRatio: 0.19,
    paths: [
      wire(globeLines(20, 10, 18, 8.2), 0.85),
      { d: 'M16 6.8L20 8.8L24 6.8L22 10L24 13.2L20 11.2L16 13.2L18 10Z' },
    ],
  },
  {
    id: 'wf-ellipse-stack',
    label: 'Tunnel Rings',
    category: 'Wireframe',
    defaultColor: NEUTRAL,
    viewBoxW: 34,
    viewBoxH: 22,
    defaultWidthRatio: 0.34,
    defaultHeightRatio: 0.22,
    paths: [
      wire(
        [0, 1, 2, 3, 4, 5, 6]
          .map((i) => ellipsePath(11 + i * 2, 11, 8.6, 9.2))
          .join(''),
        0.55
      ),
    ],
  },
  {
    id: 'wf-concentric-cone',
    label: 'Warp Sphere',
    category: 'Wireframe',
    defaultColor: NEUTRAL,
    paths: [
      wire(
        [
          [9.4, 12],
          [7.8, 10.6],
          [6.3, 9.2],
          [4.8, 7.9],
          [3.4, 6.6],
          [2.0, 5.4],
        ]
          .map(([r, cy]) => circlePath(12, cy, r))
          .join(''),
        0.55
      ),
    ],
  },
  {
    id: 'wf-cone-mesh',
    label: 'Horizon Cone',
    category: 'Wireframe',
    defaultColor: NEUTRAL,
    viewBoxW: 28,
    viewBoxH: 22,
    defaultWidthRatio: 0.27,
    defaultHeightRatio: 0.21,
    paths: [
      wire(
        [
          [9.2, 11.2],
          [7.6, 13.4],
          [6.1, 15.6],
          [4.7, 17.7],
          [3.3, 19.7],
          [2.0, 21.6],
        ]
          .map(([r, cx]) => circlePath(cx, 11, r))
          .join(''),
        0.55
      ),
    ],
  },

  // 2. Modular Wireframe Panels & Windows
  {
    id: 'wf-panel-split',
    label: 'Curve Panel',
    category: 'Wireframe',
    defaultColor: NEUTRAL,
    viewBoxW: 36,
    viewBoxH: 22,
    defaultWidthRatio: 0.34,
    defaultHeightRatio: 0.21,
    paths: [
      wire(
        [
          'M2 2H17Q17 8.4 10.6 8.4H2Z',
          'M34 2H19Q19 8.4 25.4 8.4H34Z',
          'M2 10.6H10.6Q17 10.6 17 17H2Z',
          'M34 10.6H25.4Q19 10.6 19 17H34Z',
          'M2 18.6H17V20.6H2ZM19 18.6H34V20.6H19Z',
        ].join(''),
        0.65,
        'square'
      ),
    ],
  },
  {
    id: 'wf-wave-window',
    label: 'Wave Window',
    category: 'Wireframe',
    defaultColor: NEUTRAL,
    viewBoxW: 44,
    viewBoxH: 24,
    defaultWidthRatio: 0.42,
    defaultHeightRatio: 0.23,
    paths: [
      wire(rectPath(1.5, 1.5, 41, 21, 0.8), 0.72, 'square'),
      wire('M1.5 5.4H42.5', 0.65, 'butt'),
      { d: `${circlePath(4.2, 3.45, 0.65)}${circlePath(6.4, 3.45, 0.65)}${circlePath(8.6, 3.45, 0.65)}` },
      wire(waveCurve(1.8, 42.2, 13.6, 5.2, 2.1, 0), 0.75),
      wire(waveCurve(1.8, 42.2, 13.6, 4.4, 1.8, 1.5), 0.55),
    ],
  },
  {
    id: 'wf-contour-box',
    label: 'Contour Box',
    category: 'Wireframe',
    defaultColor: NEUTRAL,
    viewBoxW: 26,
    viewBoxH: 22,
    defaultWidthRatio: 0.25,
    defaultHeightRatio: 0.21,
    paths: [
      wire(rectPath(1.5, 1.5, 23, 19), 0.7, 'square'),
      wire(
        [4.5, 7.6, 10.7, 13.8, 16.9, 20]
          .map((r) => `M${f(1.5 + Math.min(r, 23))} ${f(1.5)}A${f(r)} ${f(r)} 0 0 1 ${f(1.5)} ${f(1.5 + Math.min(r, 19))}`)
          .join(''),
        0.55,
        'butt'
      ),
    ],
  },

  // 3. Acid Crosses, Lens Eye & Atom Lattice
  {
    id: 'wf-flare-cross',
    label: 'Flare Cross',
    category: 'Wireframe',
    defaultColor: NEUTRAL,
    paths: [
      {
        d: 'M7.5 3.2Q12 6 16.5 3.2L15 8.5L20.8 7.5Q18 12 20.8 16.5L15 15.5L16.5 20.8Q12 18 7.5 20.8L9 15.5L3.2 16.5Q6 12 3.2 7.5L9 8.5Z',
      },
    ],
  },
  {
    id: 'wf-shuriken-cross',
    label: 'Shuriken Orb',
    category: 'Wireframe',
    defaultColor: NEUTRAL,
    paths: [
      {
        d: [
          'M7.4 3.4Q12 6.8 16.6 3.4L14.8 9.2L20.6 7.4Q17.2 12 20.6 16.6L14.8 14.8L16.6 20.6Q12 17.2 7.4 20.6L9.2 14.8L3.4 16.6Q6.8 12 3.4 7.4L9.2 9.2Z',
          circlePath(12, 12, 2.2),
        ].join(''),
        fillRule: 'evenodd',
      },
      wire(circlePath(12, 12, 8.2), 0.5),
    ],
  },
  {
    id: 'wf-lens-eye',
    label: 'Lens Eye',
    category: 'Wireframe',
    defaultColor: NEUTRAL,
    viewBoxW: 20,
    viewBoxH: 26,
    defaultWidthRatio: 0.19,
    defaultHeightRatio: 0.25,
    paths: [
      wire('M10 1.8Q18.8 13 10 24.2Q1.2 13 10 1.8Z', 0.7),
      wire('M10 2.6Q14.8 13 10 23.4Q5.2 13 10 2.6Z', 0.55),
      { d: 'M10 5.6Q12.8 13 10 20.4Q7.2 13 10 5.6Z' },
    ],
  },
  {
    id: 'wf-atom-star',
    label: 'Atom Lattice',
    category: 'Wireframe',
    defaultColor: NEUTRAL,
    paths: [
      wire(tiltedEllipse(12, 12, 10, 3.8, 0), 0.6),
      wire(tiltedEllipse(12, 12, 10, 3.8, 60), 0.6),
      wire(tiltedEllipse(12, 12, 10, 3.8, -60), 0.6),
    ],
  },

  // 4. Reticles, Metaballs, Warning Badges, Barcode & Arrow
  {
    id: 'wf-cross-box',
    label: 'Cross Box',
    category: 'Wireframe',
    defaultColor: NEUTRAL,
    paths: [
      wire(rectPath(3, 3, 18, 18), 0.85, 'square'),
      wire('M3 3L21 21M21 3L3 21', 0.75, 'butt'),
    ],
  },
  {
    id: 'wf-star-diamond',
    label: 'Diamond Node',
    category: 'Wireframe',
    defaultColor: NEUTRAL,
    paths: [
      wire('M12 2.4L21.6 12L12 21.6L2.4 12Z', 0.75, 'square'),
      wire('M12 1V23M1 12H23', 0.6, 'butt'),
      wire(sparklePath(12, 12, 6.2, 6.2, 0.24), 0.85),
    ],
  },
  {
    id: 'wf-liquid-cross',
    label: 'Meta Cross',
    category: 'Wireframe',
    defaultColor: NEUTRAL,
    paths: [
      {
        d: [
          circlePath(12, 5.2, 2.7),
          circlePath(18.8, 12, 2.7),
          circlePath(12, 18.8, 2.7),
          circlePath(5.2, 12, 2.7),
          'M10.4 7.2Q12 10.4 13.6 7.2L16.8 10.4Q13.6 12 16.8 13.6L13.6 16.8Q12 13.6 10.4 16.8L7.2 13.6Q10.4 12 7.2 10.4Z',
        ].join(''),
      },
    ],
  },
  {
    id: 'wf-liquid-tri',
    label: 'Meta Tri',
    category: 'Wireframe',
    defaultColor: NEUTRAL,
    paths: [
      {
        d: [
          circlePath(7.6, 6.2, 3.2),
          circlePath(18.6, 11.4, 2.4),
          circlePath(10.8, 18.2, 3.3),
          'M9.6 8.2L17.4 10.4L16.4 12.6L12.6 16.6L9.4 15.8L7.6 8.6Z',
        ].join(''),
      },
    ],
  },
  {
    id: 'wf-hazard-rad',
    label: 'Rad Warning',
    category: 'Wireframe',
    defaultColor: NEUTRAL,
    paths: [
      {
        d: [
          'M12 2.6Q13.2 2.6 13.9 3.9L21.5 17.8Q22.2 19.6 20.4 20H3.6Q1.8 19.6 2.5 17.8L10.1 3.9Q10.8 2.6 12 2.6Z',
          wedgeSector(12, 13.6, 1.9, 5.4, -150, -90),
          wedgeSector(12, 13.6, 1.9, 5.4, -30, 30),
          wedgeSector(12, 13.6, 1.9, 5.4, 90, 150),
          circlePath(12, 13.6, 1.1),
        ].join(''),
        fillRule: 'evenodd',
      },
    ],
  },
  {
    id: 'wf-barcode-block',
    label: 'Barcode',
    category: 'Wireframe',
    defaultColor: NEUTRAL,
    viewBoxW: 48,
    viewBoxH: 14,
    defaultWidthRatio: 0.46,
    defaultHeightRatio: 0.135,
    paths: [{ d: barcodePath(48, 14) }],
  },
  {
    id: 'wf-arrow-diag',
    label: 'Bold Arrow NE',
    category: 'Wireframe',
    defaultColor: NEUTRAL,
    paths: [
      {
        d: 'M4.5 4.2H19.8V19.5H16.2V10.4L6.2 20.4L3.6 17.8L13.6 7.8H4.5Z',
      },
    ],
  },
];
