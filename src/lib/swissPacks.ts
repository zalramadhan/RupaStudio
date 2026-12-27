import type { VectorIconDef, VectorIconPath } from './vectorIcons';

const NEUTRAL = '#F3F6F1';
const f = (n: number) => Number(n.toFixed(2));

function circlePath(cx: number, cy: number, r: number): string {
  return `M${f(cx - r)} ${f(cy)}A${f(r)} ${f(r)} 0 1 0 ${f(cx + r)} ${f(cy)}A${f(r)} ${f(
    r
  )} 0 1 0 ${f(cx - r)} ${f(cy)}Z`;
}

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

function sparklePath(cx: number, cy: number, rx: number, ry = rx, pinch = 0.24): string {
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

function cookiePath(cx: number, cy: number, lobes: number, baseR: number, amp: number, phDeg = 0): string {
  const total = lobes * 10;
  const ph = (phDeg * Math.PI) / 180;
  const pts: string[] = [];
  for (let i = 0; i < total; i++) {
    const t = (Math.PI * 2 * i) / total;
    const r = baseR + Math.cos(t * lobes + ph) * amp;
    pts.push(`${f(cx + Math.cos(t) * r)} ${f(cy + Math.sin(t) * r)}`);
  }
  return `M${pts.join('L')}Z`;
}

function arcBand(cx: number, cy: number, rOut: number, rIn: number, a0Deg: number, a1Deg: number): string {
  const a0 = (a0Deg * Math.PI) / 180;
  const a1 = (a1Deg * Math.PI) / 180;
  const large = Math.abs(a1Deg - a0Deg) > 180 ? 1 : 0;
  return [
    `M${f(cx + Math.cos(a0) * rOut)} ${f(cy + Math.sin(a0) * rOut)}`,
    `A${f(rOut)} ${f(rOut)} 0 ${large} 1 ${f(cx + Math.cos(a1) * rOut)} ${f(
      cy + Math.sin(a1) * rOut
    )}`,
    `L${f(cx + Math.cos(a1) * rIn)} ${f(cy + Math.sin(a1) * rIn)}`,
    `A${f(rIn)} ${f(rIn)} 0 ${large} 0 ${f(cx + Math.cos(a0) * rIn)} ${f(
      cy + Math.sin(a0) * rIn
    )}Z`,
  ].join('');
}

function dotsGrid(
  cols: number,
  rows: number,
  pad: number,
  radiusAt: (c: number, r: number) => number
): string {
  const stepX = (24 - pad * 2) / Math.max(1, cols - 1);
  const stepY = (24 - pad * 2) / Math.max(1, rows - 1);
  const out: string[] = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const rad = radiusAt(c, r);
      if (rad > 0.1) out.push(circlePath(pad + c * stepX, pad + r * stepY, rad));
    }
  }
  return out.join('');
}

function ringCut(cx: number, cy: number, rOut: number, rIn: number): string {
  return `${circlePath(cx, cy, rOut)}${circlePath(cx, cy, rIn)}`;
}

const sk = (
  d: string,
  width: number,
  cap: VectorIconPath['strokeLinecap'] = 'butt'
): VectorIconPath => ({
  d,
  mode: 'stroke',
  strokeOnlyWidth: width,
  strokeLinecap: cap,
  strokeLinejoin: 'round',
});

const eo = (d: string): VectorIconPath => ({ d, fillRule: 'evenodd' });

/**
 * All 72 Swiss / Neo-Brutalist geometric brand marks (18 rows x 4 cols)
 * rendered in neutral white #F3F6F1 for crisp dark-canvas contrast.
 */
export const SWISS_PACK_ICONS: VectorIconDef[] = [
  // Row 1
  {
    id: 'sw-01-split-bloom',
    label: 'Split Bloom',
    category: 'Swiss',
    defaultColor: NEUTRAL,
    paths: [{ d: 'M3.5 3.5H10A8 8 0 0 1 12 8.2A8 8 0 0 1 14 3.5H20.5V10A8 8 0 0 1 15.8 12A8 8 0 0 1 20.5 14V20.5H14A8 8 0 0 1 12 15.8A8 8 0 0 1 10 20.5H3.5V14A8 8 0 0 1 8.2 12A8 8 0 0 1 3.5 10Z' }],
  },
  {
    id: 'sw-02-s-swirl',
    label: 'S-Swirl',
    category: 'Swiss',
    defaultColor: NEUTRAL,
    paths: [
      {
        d: [
          arcBand(9.5, 9.5, 7, 3.8, -90, 90),
          arcBand(14.5, 14.5, 7, 3.8, 90, 270),
          'M11 3.5L15.6 8.1L13.2 10.5L8.6 5.9ZM10.8 13.5L15.4 18.1L13 20.5L8.4 15.9Z',
        ].join(''),
      },
    ],
  },
  {
    id: 'sw-03-oppose-arcs',
    label: 'Oppose Arcs',
    category: 'Swiss',
    defaultColor: NEUTRAL,
    paths: [
      {
        d: `${arcBand(12, 3.6, 8.6, 5.2, 22, 158)}${arcBand(12, 20.4, 8.6, 5.2, 202, 338)}`,
      },
    ],
  },
  {
    id: 'sw-04-diamond-frame',
    label: 'Spark Tile',
    category: 'Swiss',
    defaultColor: NEUTRAL,
    paths: [
      eo(
        `${circlePath(12, 12, 9.6)}${sparklePath(12, 12, 6.2, 6.2, 0.25)}${rectPath(2.4, 2.4, 3.6, 3.6)}${rectPath(18, 2.4, 3.6, 3.6)}${rectPath(2.4, 18, 3.6, 3.6)}${rectPath(18, 18, 3.6, 3.6)}`
      ),
    ],
  },

  // Row 2
  {
    id: 'sw-05-diag-waves',
    label: 'Diag Waves',
    category: 'Swiss',
    defaultColor: NEUTRAL,
    paths: [
      sk('M3.8 10.2C7.8 10.2 10.2 7.8 10.2 3.8M3.8 16.2C10.8 16.2 16.2 10.8 16.2 3.8M7.8 20.2C13.8 20.2 20.2 13.8 20.2 7.8', 3.2),
    ],
  },
  {
    id: 'sw-06-notch-hex',
    label: 'Notch Arrow',
    category: 'Swiss',
    defaultColor: NEUTRAL,
    paths: [
      {
        d: 'M12 3.4L20.6 12L17.4 15.2L12 9.8L6.6 15.2L3.4 12ZM12 12.6L20.6 20.6H15.2L12 17.4L8.8 20.6H3.4Z',
      },
    ],
  },
  {
    id: 'sw-07-expand-x',
    label: 'Expand X',
    category: 'Swiss',
    defaultColor: NEUTRAL,
    paths: [
      sk('M4 4H9.6M4 4V9.6M4 4L9.8 9.8M20 4H14.4M20 4V9.6M20 4L14.2 9.8M20 20H14.4M20 20V14.4M20 20L14.2 14.2M4 20H9.6M4 20V14.4M4 20L9.8 14.2', 2.4, 'square'),
    ],
  },
  {
    id: 'sw-08-step-glyph',
    label: 'Step Mark',
    category: 'Swiss',
    defaultColor: NEUTRAL,
    paths: [
      {
        d: 'M3.5 9.6A6 6 0 0 1 9.5 3.6H14.5V8.6H20.5V14.6A6 6 0 0 1 14.5 20.6H9.5V15.6H3.5Z',
      },
    ],
  },

  // Row 3
  {
    id: 'sw-09-anchor-t',
    label: 'Cross Base',
    category: 'Swiss',
    defaultColor: NEUTRAL,
    paths: [
      {
        d: 'M9 3.6H15V9.2H20.4V13.8H16.2A4.2 4.2 0 0 0 20.4 18V20.4H13.6V14.4H10.4V20.4H3.6V18A4.2 4.2 0 0 0 7.8 13.8H3.6V9.2H9Z',
      },
    ],
  },
  {
    id: 'sw-10-pinwheel-sq',
    label: 'Pinwheel Sq',
    category: 'Swiss',
    defaultColor: NEUTRAL,
    paths: [
      {
        d: [
          'M3.5 3.5H11V10H7.5V7.5H3.5Z',
          'M13 3.5H20.5V11H14V7.5H16.5V3.5Z',
          'M20.5 13V20.5H13V14H16.5V16.5H20.5Z',
          'M11 20.5H3.5V13H10V16.5H7.5V20.5Z',
        ].join(''),
      },
    ],
  },
  {
    id: 'sw-11-double-slash',
    label: 'Twin Slash',
    category: 'Swiss',
    defaultColor: NEUTRAL,
    paths: [
      {
        d: 'M3.5 3.5H9.2L15.4 9.7H9.7ZM11.6 3.5H17.3L20.5 6.7V12.4ZM3.5 11.6L6.7 11.6L12.9 17.8V20.5H7.2ZM11.6 14.3H17.3L20.5 17.5V20.5H14.8Z',
      },
    ],
  },
  {
    id: 'sw-12-double-chev',
    label: 'Fast Forward',
    category: 'Swiss',
    defaultColor: NEUTRAL,
    paths: [{ d: 'M3.2 4.4H8.6L14.2 12L8.6 19.6H3.2L8.8 12ZM10.4 4.4H15.8L21.4 12L15.8 19.6H10.4L16 12Z' }],
  },

  // Row 4
  {
    id: 'sw-13-corner-orb',
    label: 'Corner Orb',
    category: 'Swiss',
    defaultColor: NEUTRAL,
    paths: [
      { d: 'M3.6 3.6H20.4V20.4H15.4V8.6H3.6Z' },
      { d: circlePath(8.6, 15.4, 5) },
    ],
  },
  {
    id: 'sw-14-arrow-ne-cut',
    label: 'Corner NE',
    category: 'Swiss',
    defaultColor: NEUTRAL,
    paths: [{ d: 'M4.2 4.2H19.8V19.8H15.6V10.8L6.6 19.8L3.6 16.8L12.6 7.8H4.2Z' }],
  },
  {
    id: 'sw-15-slash-k',
    label: 'Slash Block',
    category: 'Swiss',
    defaultColor: NEUTRAL,
    paths: [{ d: 'M3.6 3.6H10.8V10.4L17.4 3.6H20.4V10.4L15 15.2H20.4V20.4H13.4L11 16.2L7.4 20.4H3.6V14.8L8.4 9.6H3.6Z' }],
  },
  {
    id: 'sw-16-chev-pair',
    label: 'Twin Peak',
    category: 'Swiss',
    defaultColor: NEUTRAL,
    paths: [{ d: 'M2.8 4.6L11.4 12L2.8 19.4V14.6L6.4 12L2.8 9.4ZM11.8 4.6L21.2 12L11.8 19.4V14.6L15.4 12L11.8 9.4Z' }],
  },

  // Row 5
  {
    id: 'sw-17-bolt-bars',
    label: 'Offset Bars',
    category: 'Swiss',
    defaultColor: NEUTRAL,
    paths: [{ d: 'M3 4.2H14.6L19.4 11.2H7.8ZM5.2 12.8H16.8L21.2 19.8H9.6Z' }],
  },
  {
    id: 'sw-18-petal-matrix',
    label: 'Petal Quad',
    category: 'Swiss',
    defaultColor: NEUTRAL,
    paths: [
      {
        d: [
          'M12 10.6C8 10.6 5.4 7.8 4.6 3.6C8.8 3.6 11.4 6.2 12 10.6Z',
          'M12 10.6C16 10.6 18.6 7.8 19.4 3.6C15.2 3.6 12.6 6.2 12 10.6Z',
          'M12 13.4C8 13.4 5.4 16.2 4.6 20.4C8.8 20.4 11.4 17.8 12 13.4Z',
          'M12 13.4C16 13.4 18.6 16.2 19.4 20.4C15.2 20.4 12.6 17.8 12 13.4Z',
          circlePath(12, 12, 1.8),
        ].join(''),
      },
    ],
  },
  {
    id: 'sw-19-heart-quad',
    label: 'Lobe Block',
    category: 'Swiss',
    defaultColor: NEUTRAL,
    paths: [{ d: `${circlePath(9, 8.2, 4.8)}${circlePath(9, 15.8, 4.8)}${circlePath(15, 12, 5.4)}` }],
  },
  {
    id: 'sw-20-slice-quad',
    label: 'Slice Grid',
    category: 'Swiss',
    defaultColor: NEUTRAL,
    paths: [{ d: 'M3.6 3.6H10.8V10.8H3.6ZM12.8 3.6A7.2 7.2 0 0 1 20 10.8H12.8ZM3.6 12.8H10.8V20H3.6ZM12.8 12.8H20A7.2 7.2 0 0 1 12.8 20Z' }],
  },

  // Row 6
  {
    id: 'sw-21-bowtie-x',
    label: 'Blunt Cross',
    category: 'Swiss',
    defaultColor: NEUTRAL,
    paths: [{ d: 'M3.8 3.8H10.4L12 8.2L13.6 3.8H20.2V10.4L15.8 12L20.2 13.6V20.2H13.6L12 15.8L10.4 20.2H3.8V13.6L8.2 12L3.8 10.4Z' }],
  },
  {
    id: 'sw-22-ring-bold',
    label: 'Thick Ring',
    category: 'Swiss',
    defaultColor: NEUTRAL,
    paths: [eo(ringCut(12, 12, 9.6, 5.2))],
  },
  {
    id: 'sw-23-target-dot',
    label: 'Target Dot',
    category: 'Swiss',
    defaultColor: NEUTRAL,
    paths: [eo(`${ringCut(12, 12, 9.6, 6.8)}${circlePath(12, 12, 2.2)}`)],
  },
  {
    id: 'sw-24-bullseye',
    label: 'Bullseye',
    category: 'Swiss',
    defaultColor: NEUTRAL,
    paths: [eo(`${ringCut(12, 12, 9.8, 7.6)}${ringCut(12, 12, 5.5, 3.3)}${circlePath(12, 12, 1.4)}`)],
  },

  // Row 7
  {
    id: 'sw-25-cup-arc',
    label: 'Bowl Arc',
    category: 'Swiss',
    defaultColor: NEUTRAL,
    paths: [
      { d: 'M3.6 4.2H20.4A8.4 8.4 0 0 1 3.6 4.2Z' },
      { d: arcBand(12, 21, 8.4, 5.2, 196, 344) },
    ],
  },
  {
    id: 'sw-26-spark-sq',
    label: 'Cutout Tile',
    category: 'Swiss',
    defaultColor: NEUTRAL,
    paths: [eo(`${rectPath(3.2, 3.2, 17.6, 17.6, 3.2)}${sparklePath(12, 12, 6, 6, 0.24)}`)],
  },
  {
    id: 'sw-27-leaf-tile',
    label: 'Eye Tile',
    category: 'Swiss',
    defaultColor: NEUTRAL,
    paths: [eo(`${rectPath(3.2, 3.2, 17.6, 17.6, 3.2)}M6 6Q17 7 18 18Q7 17 6 6Z`)],
  },
  {
    id: 'sw-28-crescent-orb',
    label: 'Eclipse Orb',
    category: 'Swiss',
    defaultColor: NEUTRAL,
    paths: [eo(`${circlePath(12, 12, 9.6)}${circlePath(12, 7.8, 4.4)}`)],
  },

  // Row 8
  {
    id: 'sw-29-echo-arcs',
    label: 'Echo Arc',
    category: 'Swiss',
    defaultColor: NEUTRAL,
    paths: [
      {
        d: `${arcBand(12, 12, 9.6, 7.4, 120, 340)}${arcBand(12, 12, 6.2, 4.1, 120, 340)}`,
      },
    ],
  },
  {
    id: 'sw-30-bracket-h',
    label: 'H-Brackets',
    category: 'Swiss',
    defaultColor: NEUTRAL,
    paths: [sk('M4 6H8A4 4 0 0 1 8 18H4M20 6H16A4 4 0 0 0 16 18H20M9.5 12H14.5', 2.8, 'butt')],
  },
  {
    id: 'sw-31-checker-wave',
    label: 'Wave Check',
    category: 'Swiss',
    defaultColor: NEUTRAL,
    paths: [{ d: 'M3.6 3.6H10.4V10.4H3.6ZM13.6 3.6H20.4V10.4A6.8 6.8 0 0 1 13.6 3.6ZM3.6 13.6A6.8 6.8 0 0 1 10.4 20.4H3.6ZM13.6 13.6H20.4V20.4H13.6Z' }],
  },
  {
    id: 'sw-32-nested-l',
    label: 'Nested L',
    category: 'Swiss',
    defaultColor: NEUTRAL,
    paths: [sk('M4 20V4H20M9.2 20V9.2H20M14.4 20V14.4H20', 2.8, 'square')],
  },

  // Row 9
  {
    id: 'sw-33-diag-quad',
    label: 'Quad Cut',
    category: 'Swiss',
    defaultColor: NEUTRAL,
    paths: [{ d: 'M3.4 3.4H11.2V11.2H3.4ZM12.8 3.4H20.6V11.2H12.8ZM3.4 12.8H11.2V20.6H3.4ZM12.8 12.8H20.6V20.6H12.8ZM12 8.2L15.8 12L12 15.8L8.2 12Z' }],
  },
  {
    id: 'sw-34-lantern-sq',
    label: 'Spool Cap',
    category: 'Swiss',
    defaultColor: NEUTRAL,
    paths: [{ d: 'M6 4H18V7.2L20.4 12L18 16.8V20H6V16.8L3.6 12L6 7.2Z' }],
  },
  {
    id: 'sw-35-four-dots',
    label: 'Quad Dots',
    category: 'Swiss',
    defaultColor: NEUTRAL,
    paths: [{ d: `${circlePath(7.6, 7.6, 4)}${circlePath(16.4, 7.6, 4)}${circlePath(7.6, 16.4, 4)}${circlePath(16.4, 16.4, 4)}` }],
  },
  {
    id: 'sw-36-clover-solid',
    label: 'Clover Mark',
    category: 'Swiss',
    defaultColor: NEUTRAL,
    paths: [{ d: `${circlePath(8.4, 8.4, 4.9)}${circlePath(15.6, 8.4, 4.9)}${circlePath(8.4, 15.6, 4.9)}${circlePath(15.6, 15.6, 4.9)}` }],
  },

  // Row 10
  {
    id: 'sw-37-hollow-cross',
    label: 'Loop Cross',
    category: 'Swiss',
    defaultColor: NEUTRAL,
    paths: [sk('M8.5 8.5A3.6 3.6 0 1 1 12 4.9A3.6 3.6 0 1 1 15.5 8.5A3.6 3.6 0 1 1 19.1 12A3.6 3.6 0 1 1 15.5 15.5A3.6 3.6 0 1 1 12 19.1A3.6 3.6 0 1 1 8.5 15.5A3.6 3.6 0 1 1 4.9 12A3.6 3.6 0 1 1 8.5 8.5Z', 2.2)],
  },
  {
    id: 'sw-38-spark-pill',
    label: 'Spark Pill',
    category: 'Swiss',
    defaultColor: NEUTRAL,
    paths: [eo(`${rectPath(3, 3, 18, 18, 6.2)}${sparklePath(12, 12, 5.2, 5.2, 0.22)}`)],
  },
  {
    id: 'sw-39-oppose-cres',
    label: 'Twin Crest',
    category: 'Swiss',
    defaultColor: NEUTRAL,
    paths: [{ d: 'M3.6 4.2H18.4A9 9 0 0 1 3.6 11.4ZM5.6 19.8H20.4V12.6A9 9 0 0 1 5.6 19.8Z' }],
  },
  {
    id: 'sw-40-crown-notch',
    label: 'Notch Box',
    category: 'Swiss',
    defaultColor: NEUTRAL,
    paths: [{ d: 'M3.6 4.2L12 12L20.4 4.2V20.2H3.6ZM9.2 13.8H14.8L12 16.6Z' }],
  },

  // Row 11
  {
    id: 'sw-41-flower-ring',
    label: 'Flower Ring',
    category: 'Swiss',
    defaultColor: NEUTRAL,
    paths: [eo(`${cookiePath(12, 12, 8, 8.6, 1.35)}${circlePath(12, 12, 3.6)}`)],
  },
  {
    id: 'sw-42-dot-frame',
    label: 'Dot Lattice',
    category: 'Swiss',
    defaultColor: NEUTRAL,
    paths: [{ d: dotsGrid(5, 5, 3.4, (c, r) => (c === 2 && r === 2 ? 0 : c === 0 || c === 4 || r === 0 || r === 4 ? 1.55 : 1.15)) }],
  },
  {
    id: 'sw-43-tulip-cup',
    label: 'Tulip Cup',
    category: 'Swiss',
    defaultColor: NEUTRAL,
    paths: [{ d: 'M4.2 5.4L9.2 9.4L12 4.6L14.8 9.4L19.8 5.4V13.4A7.8 7.8 0 0 1 4.2 13.4Z' }],
  },
  {
    id: 'sw-44-dot-sq',
    label: 'Orb Square',
    category: 'Swiss',
    defaultColor: NEUTRAL,
    paths: [eo(`${rectPath(3, 3, 18, 18)}${circlePath(12, 12, 7.8)}${circlePath(12, 12, 2)}`)],
  },

  // Row 12
  {
    id: 'sw-45-checker-x',
    label: 'Checker X',
    category: 'Swiss',
    defaultColor: NEUTRAL,
    paths: [
      {
        d: [0, 1, 2, 3, 4]
          .flatMap((r) =>
            [0, 1, 2, 3, 4]
              .filter((c) => (r + c) % 2 === 0)
              .map((c) => rectPath(3 + c * 3.6, 3 + r * 3.6, 3.6, 3.6))
          )
          .join(''),
      },
    ],
  },
  {
    id: 'sw-46-ring-clover',
    label: 'Ring Quad',
    category: 'Swiss',
    defaultColor: NEUTRAL,
    paths: [eo(`${ringCut(8, 8, 4.4, 2)}${ringCut(16, 8, 4.4, 2)}${ringCut(8, 16, 4.4, 2)}${ringCut(16, 16, 4.4, 2)}`)],
  },
  {
    id: 'sw-47-cookie-8',
    label: 'Soft Seal',
    category: 'Swiss',
    defaultColor: NEUTRAL,
    paths: [{ d: cookiePath(12, 12, 8, 8.9, 1.15) }],
  },
  {
    id: 'sw-48-spark-cloud',
    label: 'Spark Seal',
    category: 'Swiss',
    defaultColor: NEUTRAL,
    paths: [eo(`${cookiePath(12, 12, 4, 8.8, 1.8, 45)}${sparklePath(12, 12, 5.2, 5.2, 0.2)}`)],
  },

  // Row 13
  {
    id: 'sw-49-split-bow',
    label: 'Twin Bow',
    category: 'Swiss',
    defaultColor: NEUTRAL,
    paths: [{ d: 'M3.2 4.6A7.4 7.4 0 0 1 10.6 12A7.4 7.4 0 0 1 3.2 19.4ZM20.8 4.6A7.4 7.4 0 0 0 13.4 12A7.4 7.4 0 0 0 20.8 19.4Z' }],
  },
  {
    id: 'sw-50-reticle-ring',
    label: 'Cross Ring',
    category: 'Swiss',
    defaultColor: NEUTRAL,
    paths: [
      {
        d: `${arcBand(12, 12, 9.6, 5.8, 12, 78)}${arcBand(12, 12, 9.6, 5.8, 102, 168)}${arcBand(12, 12, 9.6, 5.8, 192, 258)}${arcBand(12, 12, 9.6, 5.8, 282, 348)}`,
      },
    ],
  },
  {
    id: 'sw-51-four-orbs',
    label: 'Four Orbs',
    category: 'Swiss',
    defaultColor: NEUTRAL,
    paths: [{ d: `${circlePath(7.8, 7.8, 4.4)}${circlePath(16.2, 7.8, 4.4)}${circlePath(7.8, 16.2, 4.4)}${circlePath(16.2, 16.2, 4.4)}` }],
  },
  {
    id: 'sw-52-asterisk-bar',
    label: 'Asterisk Bar',
    category: 'Swiss',
    defaultColor: NEUTRAL,
    paths: [sk('M12 2.4V21.6M2.4 12H21.6M5.2 5.2L18.8 18.8M18.8 5.2L5.2 18.8', 3.1, 'butt')],
  },

  // Row 14
  {
    id: 'sw-53-petal-x',
    label: 'Petal X',
    category: 'Swiss',
    defaultColor: NEUTRAL,
    paths: [{ d: 'M12 12Q6.8 11.4 3.4 3.4Q11.4 6.8 12 12Q12.6 6.8 20.6 3.4Q17.2 11.4 12 12Q17.2 12.6 20.6 20.6Q12.6 17.2 12 12Q11.4 17.2 3.4 20.6Q6.8 12.6 12 12Z' }],
  },
  {
    id: 'sw-54-chunky-x',
    label: 'Bold X',
    category: 'Swiss',
    defaultColor: NEUTRAL,
    paths: [sk('M4.6 4.6L19.4 19.4M19.4 4.6L4.6 19.4', 5.4, 'butt')],
  },
  {
    id: 'sw-55-zig-grid',
    label: 'Zig Block',
    category: 'Swiss',
    defaultColor: NEUTRAL,
    paths: [{ d: 'M3.2 3.2H11V9.2L7.8 9.2L12.6 14.2H11V20.8H3.2V14.8H6.4L3.2 11.2ZM13 3.2H20.8V9.2L17.6 9.2L20.8 12.8V20.8H13V14.8H16.2L13 11.2Z' }],
  },
  {
    id: 'sw-56-orb-bars',
    label: 'Orb Slice',
    category: 'Swiss',
    defaultColor: NEUTRAL,
    paths: [
      { d: circlePath(8.6, 8.6, 5.2) },
      { d: 'M15.4 3.4H20.6V14.6A5.2 5.2 0 0 1 15.4 9.4ZM3.4 15.4H13.4V20.6H3.4Z' },
    ],
  },

  // Row 15
  {
    id: 'sw-57-u-loop',
    label: 'Ribbon U',
    category: 'Swiss',
    defaultColor: NEUTRAL,
    paths: [sk('M5.2 4.6V14.8A4.2 4.2 0 0 0 13.6 14.8V9.2A4.2 4.2 0 0 1 20 9.2V19.4', 2.8, 'round')],
  },
  {
    id: 'sw-58-eye-orb',
    label: 'Orb Band',
    category: 'Swiss',
    defaultColor: NEUTRAL,
    paths: [eo(`${rectPath(3, 3, 18, 18)}${circlePath(12, 12, 7.6)}${rectPath(3, 10.6, 18, 2.8)}`)],
  },
  {
    id: 'sw-59-clover-dot',
    label: 'Clover Pin',
    category: 'Swiss',
    defaultColor: NEUTRAL,
    paths: [eo(`${circlePath(8.6, 8.6, 5)}${circlePath(15.4, 8.6, 5)}${circlePath(8.6, 15.4, 5)}${circlePath(15.4, 15.4, 5)}${circlePath(12, 12, 1.5)}`)],
  },
  {
    id: 'sw-60-tri-check',
    label: 'Tri Check',
    category: 'Swiss',
    defaultColor: NEUTRAL,
    paths: [{ d: 'M3.2 3.2H11.4L3.2 11.4ZM12.6 3.2H20.8L12.6 11.4ZM3.2 12.6H11.4L3.2 20.8ZM12.6 12.6H20.8L12.6 20.8Z' }],
  },

  // Row 16
  {
    id: 'sw-61-x-cross-gap',
    label: 'Split X',
    category: 'Swiss',
    defaultColor: NEUTRAL,
    paths: [
      sk('M4 4L9.2 9.2M20 4L14.8 9.2M4 20L9.2 14.8M20 20L14.8 14.8', 3.4, 'square'),
      { d: circlePath(12, 12, 2.2) },
    ],
  },
  {
    id: 'sw-62-burst-tile',
    label: 'Window Star',
    category: 'Swiss',
    defaultColor: NEUTRAL,
    paths: [
      sk('M3.5 3.5H20.5V20.5H3.5ZM3.5 3.5L20.5 20.5M20.5 3.5L3.5 20.5M12 3.5V20.5M3.5 12H20.5', 1.7, 'butt'),
    ],
  },
  {
    id: 'sw-63-sq-spark-cut',
    label: 'Spark Box',
    category: 'Swiss',
    defaultColor: NEUTRAL,
    paths: [eo(`${rectPath(3, 3, 18, 18)}${sparklePath(12, 12, 8.2, 8.2, 0.24)}`)],
  },
  {
    id: 'sw-64-ring-plus',
    label: 'Plus Orb',
    category: 'Swiss',
    defaultColor: NEUTRAL,
    paths: [
      eo(`${rectPath(3, 3, 18, 18)}${circlePath(12, 12, 7.8)}`),
      sk('M12 8.2V15.8M8.2 12H15.8', 1.8, 'butt'),
    ],
  },

  // Row 17
  {
    id: 'sw-65-bolt-sq',
    label: 'Bolt Tile',
    category: 'Swiss',
    defaultColor: NEUTRAL,
    paths: [eo(`${rectPath(3, 3, 18, 18, 2)}M13.2 5.4L8.2 12.6H12L10.8 18.6L15.8 11.4H12Z`)],
  },
  {
    id: 'sw-66-halftone-5',
    label: 'Halftone 5',
    category: 'Swiss',
    defaultColor: NEUTRAL,
    paths: [{ d: dotsGrid(5, 5, 3.6, (c, r) => (r === 2 || c === 2 ? 1.7 : 1.15)) }],
  },
  {
    id: 'sw-67-grid-cross',
    label: 'Cross Frame',
    category: 'Swiss',
    defaultColor: NEUTRAL,
    paths: [
      { d: `${rectPath(3, 8.2, 5.2, 7.6)}${rectPath(15.8, 8.2, 5.2, 7.6)}${rectPath(8.2, 3, 7.6, 5.2)}${rectPath(8.2, 15.8, 7.6, 5.2)}${circlePath(12, 12, 2)}` },
    ],
  },
  {
    id: 'sw-68-rounded-orb',
    label: 'Orb Cutout',
    category: 'Swiss',
    defaultColor: NEUTRAL,
    paths: [eo(`${rectPath(3, 3, 18, 18, 6.2)}${circlePath(12, 12, 6.8)}`)],
  },

  // Row 18
  {
    id: 'sw-69-quad-orb',
    label: 'Grid Orb',
    category: 'Swiss',
    defaultColor: NEUTRAL,
    paths: [eo(`${circlePath(12, 12, 9.4)}${rectPath(10.8, 2, 2.4, 20)}${rectPath(2, 10.8, 20, 2.4)}`)],
  },
  {
    id: 'sw-70-corner-badge',
    label: 'Badge Dot',
    category: 'Swiss',
    defaultColor: NEUTRAL,
    paths: [eo(`${rectPath(3, 3, 18, 18, 4.2)}${rectPath(12.2, 3, 8.8, 8.8)}${circlePath(8.8, 15.2, 2.2)}`)],
  },
  {
    id: 'sw-71-s-cut-tile',
    label: 'Diagonal Cut',
    category: 'Swiss',
    defaultColor: NEUTRAL,
    paths: [eo(`${rectPath(3, 3, 18, 18, 4.2)}M3 14.4L14.4 3H18.6L3 18.6ZM11.6 15.6A2.2 2.2 0 1 0 16 15.6A2.2 2.2 0 1 0 11.6 15.6Z`)],
  },
  {
    id: 'sw-72-l-dot-badge',
    label: 'L-Corner Dot',
    category: 'Swiss',
    defaultColor: NEUTRAL,
    paths: [
      { d: 'M3.2 3.2H7.6V16.4H20.8V20.8H3.2ZM9.4 3.2H20.8V14.6H9.4Z' },
      { d: circlePath(15.1, 8.9, 2.6) },
    ],
  },
];
