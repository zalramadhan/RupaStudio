import type { VectorIconDef } from './vectorIcons';

const DEFAULT_COLOR = '#F3F6F1';

/** Build a symmetrical 8-pointed Rub el Hizb star (two overlapped rotated squares) */
function makeRubElHizb(cx: number, cy: number, r: number): string {
  const s = r * Math.SQRT1_2;
  const x0 = cx - s;
  const y0 = cy - s;
  const x1 = cx + s;
  const y1 = cy + s;
  const sq1 = `M${x0.toFixed(2)} ${y0.toFixed(2)}H${x1.toFixed(2)}V${y1.toFixed(2)}H${x0.toFixed(2)}Z`;
  const sq2 = `M${cx.toFixed(2)} ${(cy - r).toFixed(2)}L${(cx + r).toFixed(2)} ${cy.toFixed(2)}L${cx.toFixed(2)} ${(cy + r).toFixed(2)}L${(cx - r).toFixed(2)} ${cy.toFixed(2)}Z`;
  return `${sq1}${sq2}`;
}

/** Build an n-point star polygon path */
function makeStar(cx: number, cy: number, outerR: number, innerR: number, points: number, startAngle = -Math.PI / 2): string {
  const coords: string[] = [];
  for (let i = 0; i < points * 2; i++) {
    const a = startAngle + (i * Math.PI) / points;
    const rad = i % 2 === 0 ? outerR : innerR;
    coords.push(`${(cx + rad * Math.cos(a)).toFixed(2)} ${(cy + rad * Math.sin(a)).toFixed(2)}`);
  }
  return `M${coords.join('L')}Z`;
}

/** Build a scalloped Islamic medallion (lotus/rosette) with curved petals */
function makeScallopMedallion(cx: number, cy: number, rOuter: number, rInner: number, lobes: number, startAngle = -Math.PI / 2): string {
  const step = (Math.PI * 2) / lobes;
  const pts: string[] = [];
  for (let i = 0; i < lobes; i++) {
    const a0 = startAngle + i * step;
    const aMid = a0 + step / 2;
    const a1 = a0 + step;
    const x0 = cx + rInner * Math.cos(a0);
    const y0 = cy + rInner * Math.sin(a0);
    const xm = cx + rOuter * Math.cos(aMid);
    const ym = cy + rOuter * Math.sin(aMid);
    const x1 = cx + rInner * Math.cos(a1);
    const y1 = cy + rInner * Math.sin(a1);
    if (i === 0) pts.push(`M${x0.toFixed(2)} ${y0.toFixed(2)}`);
    pts.push(`Q${xm.toFixed(2)} ${ym.toFixed(2)} ${x1.toFixed(2)} ${y1.toFixed(2)}`);
  }
  return `${pts.join('')}Z`;
}

/** Build a sharp-pointed geometric star rosette ring (inner cutout via evenodd) */
function makeGeometricRosette(cx: number, cy: number, rOut: number, rMid: number, rIn: number, n: number): string {
  const outer = makeStar(cx, cy, rOut, rMid, n);
  const step = (Math.PI * 2) / n;
  const spokes: string[] = [];
  for (let i = 0; i < n; i++) {
    const a = -Math.PI / 2 + i * step;
    const x1 = cx + rIn * Math.cos(a - step * 0.22);
    const y1 = cy + rIn * Math.sin(a - step * 0.22);
    const x2 = cx + rMid * 0.92 * Math.cos(a);
    const y2 = cy + rMid * 0.92 * Math.sin(a);
    const x3 = cx + rIn * Math.cos(a + step * 0.22);
    const y3 = cy + rIn * Math.sin(a + step * 0.22);
    const x0 = cx + rIn * 0.56 * Math.cos(a);
    const y0 = cy + rIn * 0.56 * Math.sin(a);
    spokes.push(
      `M${x0.toFixed(2)} ${y0.toFixed(2)}L${x1.toFixed(2)} ${y1.toFixed(2)}L${x2.toFixed(2)} ${y2.toFixed(2)}L${x3.toFixed(2)} ${y3.toFixed(2)}Z`,
    );
  }
  const core = `M${cx} ${(cy - rIn * 0.36).toFixed(2)}A${(rIn * 0.36).toFixed(2)} ${(rIn * 0.36).toFixed(2)} 0 1 0 ${cx} ${(cy + rIn * 0.36).toFixed(2)}A${(rIn * 0.36).toFixed(2)} ${(rIn * 0.36).toFixed(2)} 0 1 0 ${cx} ${(cy - rIn * 0.36).toFixed(2)}Z`;
  return `${outer}${spokes.join('')}${core}`;
}

export const RAMADHAN_PACK_ICONS: VectorIconDef[] = [
  // ── 1. Bulan, Bintang & Sparkle (6) ─────────────────────────────────────────
  {
    id: 'rm-crescent-star',
    label: 'Crescent Star',
    category: 'Ramadhan',
    defaultColor: DEFAULT_COLOR,
    viewBoxW: 24,
    viewBoxH: 24,
    paths: [
      {
        d: 'M14.2 3.2A9.2 9.2 0 1 0 20.6 15.6A7.4 7.4 0 1 1 14.2 3.2Z',
      },
      {
        d: 'M17.2 4.6L18.1 7.2L20.7 8.1L18.1 9L17.2 11.6L16.3 9L13.7 8.1L16.3 7.2Z',
      },
    ],
  },
  {
    id: 'rm-crescent-tilt',
    label: 'Crescent Moon',
    category: 'Ramadhan',
    defaultColor: DEFAULT_COLOR,
    viewBoxW: 24,
    viewBoxH: 24,
    paths: [
      {
        d: 'M12.6 2.6A9.6 9.6 0 1 0 21.1 16.5A7.6 7.6 0 1 1 12.6 2.6Z',
      },
    ],
  },
  {
    id: 'rm-crescent-finial',
    label: 'Crescent Finial',
    category: 'Ramadhan',
    defaultColor: DEFAULT_COLOR,
    viewBoxW: 20,
    viewBoxH: 30,
    defaultWidthRatio: 0.14,
    defaultHeightRatio: 0.21,
    paths: [
      {
        d: 'M10.8 2.2A6.2 6.2 0 1 0 16.2 10.6A4.9 4.9 0 1 1 10.8 2.2Z',
      },
      {
        d: 'M9 13.8H11V17.4C12 17.8 12.4 18.8 12 19.8C11.7 20.4 11.4 20.6 11.2 21.2C12 21.6 12.2 22.4 11.8 23.1C11.5 23.6 11.1 24 11.1 24.8L11.7 27.8H8.3L8.9 24.8C8.9 24 8.5 23.6 8.2 23.1C7.8 22.4 8 21.6 8.8 21.2C8.6 20.6 8.3 20.4 8 19.8C7.6 18.8 8 17.8 9 17.4V13.8Z',
      },
    ],
  },
  {
    id: 'rm-sparkle-trio',
    label: 'Sparkle Trio',
    category: 'Ramadhan',
    defaultColor: DEFAULT_COLOR,
    viewBoxW: 24,
    viewBoxH: 24,
    paths: [
      { d: 'M14.5 2.5C15.1 7.6 16.9 9.4 22 10C16.9 10.6 15.1 12.4 14.5 17.5C13.9 12.4 12.1 10.6 7 10C12.1 9.4 13.9 7.6 14.5 2.5Z' },
      { d: 'M5.5 4.2C5.8 6.4 6.5 7.1 8.7 7.4C6.5 7.7 5.8 8.4 5.5 10.6C5.2 8.4 4.5 7.7 2.3 7.4C4.5 7.1 5.2 6.4 5.5 4.2Z' },
      { d: 'M7.5 14.5C7.7 16.3 8.3 16.9 10.1 17.1C8.3 17.3 7.7 17.9 7.5 19.7C7.3 17.9 6.7 17.3 4.9 17.1C6.7 16.9 7.3 16.3 7.5 14.5Z' },
    ],
  },
  {
    id: 'rm-flare-four',
    label: 'Star Flare',
    category: 'Ramadhan',
    defaultColor: DEFAULT_COLOR,
    viewBoxW: 24,
    viewBoxH: 24,
    paths: [
      { d: 'M12 2.2C12.9 8.9 15.1 11.1 21.8 12C15.1 12.9 12.9 15.1 12 21.8C11.1 15.1 8.9 12.9 2.2 12C8.9 11.1 11.1 8.9 12 2.2Z' },
      { d: 'M4.5 3.8C4.7 5.1 5.1 5.5 6.4 5.7C5.1 5.9 4.7 6.3 4.5 7.6C4.3 6.3 3.9 5.9 2.6 5.7C3.9 5.5 4.3 5.1 4.5 3.8Z' },
      { d: 'M19.5 3.8C19.7 5.1 20.1 5.5 21.4 5.7C20.1 5.9 19.7 6.3 19.5 7.6C19.3 6.3 18.9 5.9 17.6 5.7C18.9 5.5 19.3 5.1 19.5 3.8Z' },
      { d: 'M4.5 16.4C4.7 17.7 5.1 18.1 6.4 18.3C5.1 18.5 4.7 18.9 4.5 20.2C4.3 18.9 3.9 18.5 2.6 18.3C3.9 18.1 4.3 17.7 4.5 16.4Z' },
      { d: 'M19.5 16.4C19.7 17.7 20.1 18.1 21.4 18.3C20.1 18.5 19.7 18.9 19.5 20.2C19.3 18.9 18.9 18.5 17.6 18.3C18.9 18.1 19.3 17.7 19.5 16.4Z' },
    ],
  },
  {
    id: 'rm-rub-el-hizb',
    label: 'Rub el Hizb',
    category: 'Ramadhan',
    defaultColor: DEFAULT_COLOR,
    viewBoxW: 24,
    viewBoxH: 24,
    paths: [
      { d: makeRubElHizb(12, 12, 10) },
    ],
  },

  // ── 2. Lentera / Fanous (4) ─────────────────────────────────────────────────
  {
    id: 'rm-hanging-fanous',
    label: 'Fanous Lantern',
    category: 'Ramadhan',
    defaultColor: DEFAULT_COLOR,
    viewBoxW: 22,
    viewBoxH: 30,
    defaultWidthRatio: 0.16,
    defaultHeightRatio: 0.22,
    paths: [
      {
        fillRule: 'evenodd',
        d: 'M11 1.6C9.9 1.6 9.1 2.4 9.1 3.4H12.9C12.9 2.4 12.1 1.6 11 1.6ZM11 3.4C9.5 4.8 7.1 6.2 6.2 8.2C4.8 11.4 3.4 13.8 3.4 16.4C3.4 19.6 6.2 22.8 11 26.8C15.8 22.8 18.6 19.6 18.6 16.4C18.6 13.8 17.2 11.4 15.8 8.2C14.9 6.2 12.5 4.8 11 3.4ZM11 26.8C10.1 27.6 9.8 28.4 11 28.8C12.2 28.4 11.9 27.6 11 26.8ZM6.2 11.6C6.8 11 7.6 10.6 8.3 10.6V20.6C6.4 19 5.2 17.4 5.2 15.8C5.2 14.1 5.6 12.8 6.2 11.6ZM9.6 10.5H12.4V20.9H9.6V10.5ZM13.7 10.6C14.4 10.6 15.2 11 15.8 11.6C16.4 12.8 16.8 14.1 16.8 15.8C16.8 17.4 15.6 19 13.7 20.6V10.6Z',
      },
    ],
  },
  {
    id: 'rm-arch-lantern',
    label: 'Arch Lantern',
    category: 'Ramadhan',
    defaultColor: DEFAULT_COLOR,
    viewBoxW: 20,
    viewBoxH: 30,
    defaultWidthRatio: 0.15,
    defaultHeightRatio: 0.22,
    paths: [
      {
        fillRule: 'evenodd',
        d: 'M10 1.4A1.6 1.6 0 1 0 10 4.6A1.6 1.6 0 1 0 10 1.4ZM10 2.2A0.8 0.8 0 1 1 10 3.8A0.8 0.8 0 1 1 10 2.2ZM5.4 8.2C6.4 5.8 8.3 4.6 10 4.2C11.7 4.6 13.6 5.8 14.6 8.2H15.8V10.2H14.8V21.2H15.8V23.2H14.2C13.6 25.2 12 26.8 10 27.8C8 26.8 6.4 25.2 5.8 23.2H4.2V21.2H5.2V10.2H4.2V8.2H5.4ZM6.6 10.6V20.8H8.6V10.6H6.6ZM9.5 10.6V20.8H10.5V10.6H9.5ZM11.4 10.6V20.8H13.4V10.6H11.4Z',
      },
    ],
  },
  {
    id: 'rm-dome-lantern',
    label: 'Dome Lantern',
    category: 'Ramadhan',
    defaultColor: DEFAULT_COLOR,
    viewBoxW: 20,
    viewBoxH: 30,
    defaultWidthRatio: 0.15,
    defaultHeightRatio: 0.22,
    paths: [
      {
        fillRule: 'evenodd',
        d: 'M10 1.2L10.8 3.2C13.4 4 15.2 6.2 15.6 8.8H16.6V10.4H15.6V22.4H16.6V24H14.4L13.4 26.8H6.6L5.6 24H3.4V22.4H4.4V10.4H3.4V8.8H4.4C4.8 6.2 6.6 4 9.2 3.2L10 1.2ZM5.9 10.8V21.8H8.2V13.8C8.2 12.2 7.2 11.2 5.9 10.8ZM9.1 11.8C9.6 11.1 10.4 11.1 10.9 11.8V21.8H9.1V11.8ZM11.8 13.8V21.8H14.1V10.8C12.8 11.2 11.8 12.2 11.8 13.8ZM6 27.6H14V28.8H6V27.6Z',
      },
    ],
  },
  {
    id: 'rm-tall-lantern',
    label: 'Moroccan Lamp',
    category: 'Ramadhan',
    defaultColor: DEFAULT_COLOR,
    viewBoxW: 20,
    viewBoxH: 32,
    defaultWidthRatio: 0.14,
    defaultHeightRatio: 0.23,
    paths: [
      {
        fillRule: 'evenodd',
        d: 'M10 1.4L11.4 3.4C14.8 5 16.4 8.2 16.4 11.8H17.2V13.6H16.4C17.2 16.2 17.2 19.6 16.2 22.8H17V24.6H14.6L11.8 28.4V30.4H8.2V28.4L5.4 24.6H3V22.8H3.8C2.8 19.6 2.8 16.2 3.6 13.6H2.8V11.8H3.6C3.6 8.2 5.2 5 8.6 3.4L10 1.4ZM5.4 14.4C4.9 16.8 5 19.4 5.7 21.8H8V14.4H5.4ZM9 14.4V21.8H11V14.4H9ZM12 14.4V21.8H14.3C15 19.4 15.1 16.8 14.6 14.4H12Z',
      },
    ],
  },

  // ── 3. Kubah, Masjid & Arsitektur (9) ───────────────────────────────────────
  {
    id: 'rm-onion-dome',
    label: 'Onion Dome',
    category: 'Ramadhan',
    defaultColor: DEFAULT_COLOR,
    viewBoxW: 28,
    viewBoxH: 22,
    defaultWidthRatio: 0.24,
    defaultHeightRatio: 0.19,
    paths: [
      {
        d: 'M14 2C12.2 6 3 9 3 15C3 17.8 4.4 19.6 6.2 20H21.8C23.6 19.6 25 17.8 25 15C25 9 15.8 6 14 2Z',
      },
    ],
  },
  {
    id: 'rm-dome-crescent',
    label: 'Dome Crescent',
    category: 'Ramadhan',
    defaultColor: DEFAULT_COLOR,
    viewBoxW: 26,
    viewBoxH: 28,
    defaultWidthRatio: 0.22,
    defaultHeightRatio: 0.24,
    paths: [
      {
        d: 'M13 8.8C11.4 12.6 3.2 15.2 3.2 20.6C3.2 23.2 4.6 25 6.4 25.6H19.6C21.4 25 22.8 23.2 22.8 20.6C22.8 15.2 14.6 12.6 13 8.8Z',
      },
      {
        d: 'M12.4 6.6H13.6V9.2H12.4V6.6Z',
      },
      {
        d: 'M13.3 1.4A3.1 3.1 0 1 0 15.8 5.8A2.5 2.5 0 1 1 13.3 1.4Z',
      },
    ],
  },
  {
    id: 'rm-mosque-pavilion',
    label: 'Mosque Pavilion',
    category: 'Ramadhan',
    defaultColor: DEFAULT_COLOR,
    viewBoxW: 26,
    viewBoxH: 24,
    defaultWidthRatio: 0.23,
    defaultHeightRatio: 0.21,
    paths: [
      {
        d: 'M13 2.2C11.6 3.6 10.2 4.6 8.2 5.8C5.4 7.6 3.8 10.2 3.8 13.4H2.6V15.4H3.8V21.8H6V17.4C6 16.2 6.8 15.4 7.8 15.4C8.8 15.4 9.6 16.2 9.6 17.4V21.8H11.4V17.4C11.4 16.2 12.1 15.4 13 15.4C13.9 15.4 14.6 16.2 14.6 17.4V21.8H16.4V17.4C16.4 16.2 17.2 15.4 18.2 15.4C19.2 15.4 20 16.2 20 17.4V21.8H22.2V15.4H23.4V13.4H22.2C22.2 10.2 20.6 7.6 17.8 5.8C15.8 4.6 14.4 3.6 13 2.2Z',
      },
    ],
  },
  {
    id: 'rm-grand-mosque',
    label: 'Grand Mosque',
    category: 'Ramadhan',
    defaultColor: DEFAULT_COLOR,
    viewBoxW: 34,
    viewBoxH: 24,
    defaultWidthRatio: 0.3,
    defaultHeightRatio: 0.21,
    paths: [
      {
        d: 'M2 21.8H32V20.2H30.4V10.4L30.8 9.2H30.1V7L29.6 4.8L29.1 7V9.2H28.4L28.8 10.4V15.8H26.8V14.2C26.8 12.8 25.4 11.8 24.4 10.8C23.4 11.8 22 12.8 22 14.2V15.8H21.2V12.8C21.2 9.8 18.2 8.2 17 5.8C15.8 8.2 12.8 9.8 12.8 12.8V15.8H12V14.2C12 12.8 10.6 11.8 9.6 10.8C8.6 11.8 7.2 12.8 7.2 14.2V15.8H5.2V10.4L5.6 9.2H4.9V7L4.4 4.8L3.9 7V9.2H3.2L3.6 10.4V20.2H2V21.8Z',
      },
    ],
  },
  {
    id: 'rm-twin-minaret',
    label: 'Twin Minarets',
    category: 'Ramadhan',
    defaultColor: DEFAULT_COLOR,
    viewBoxW: 36,
    viewBoxH: 22,
    defaultWidthRatio: 0.32,
    defaultHeightRatio: 0.19,
    paths: [
      {
        fillRule: 'evenodd',
        d: 'M2 19.6H34V18.4H31.8V6.4H32.6V5.4H31.6V3.4L31 1.6L30.4 3.4V5.4H29.4V6.4H30.2V13.8H25.2C25.2 11.2 22.8 10.2 22.2 9C21.6 10.2 19.2 11.2 19.2 13.8H18.4V12.4C18.4 9.6 15.8 8.2 15 6C14.2 8.2 11.6 9.6 11.6 12.4V13.8H10.8C10.8 11.2 8.4 10.2 7.8 9C7.2 10.2 4.8 11.2 4.8 13.8V18.4H3.8V6.4H4.6V5.4H3.6V3.4L3 1.6L2.4 3.4V5.4H1.4V6.4H2.2V18.4H2V19.6ZM16.8 14.8H19.2V18.4H16.8V14.8ZM12.8 15.6H14.8V18.4H12.8V15.6ZM21.2 15.6H23.2V18.4H21.2V15.6Z',
      },
    ],
  },
  {
    id: 'rm-side-minaret',
    label: 'Mosque Minaret',
    category: 'Ramadhan',
    defaultColor: DEFAULT_COLOR,
    viewBoxW: 26,
    viewBoxH: 26,
    defaultWidthRatio: 0.22,
    defaultHeightRatio: 0.22,
    paths: [
      {
        fillRule: 'evenodd',
        d: 'M20.6 1.6L21.2 4.4V6.6H22.2V8H21.4V21.6H23V23.4H2V21.6H3.8V15.8C3.8 12.2 7 9.6 10.4 7.6C13.8 9.6 17 12.2 17 15.8V21.6H19V8H18.2V6.6H19.2V4.4L20.6 1.6ZM8.2 16.4C8.2 14.8 9.4 13.6 10.4 12.8C11.4 13.6 12.6 14.8 12.6 16.4V21.6H8.2V16.4Z',
      },
    ],
  },
  {
    id: 'rm-nabawi-dome',
    label: 'Nabawi Dome',
    category: 'Ramadhan',
    defaultColor: DEFAULT_COLOR,
    viewBoxW: 28,
    viewBoxH: 24,
    defaultWidthRatio: 0.24,
    defaultHeightRatio: 0.2,
    paths: [
      {
        fillRule: 'evenodd',
        d: 'M14 2V5.4C10.2 6.8 5.2 10.2 5.2 15.8V18.8H2.8V21H25.2V18.8H22.8V15.8C22.8 10.2 17.8 6.8 14 5.4ZM9 17.6A1.1 1.1 0 1 0 9 19.8A1.1 1.1 0 1 0 9 17.6ZM14 17.6A1.1 1.1 0 1 0 14 19.8A1.1 1.1 0 1 0 14 17.6ZM19 17.6A1.1 1.1 0 1 0 19 19.8A1.1 1.1 0 1 0 19 17.6Z',
      },
    ],
  },
  {
    id: 'rm-kaaba',
    label: 'Kaaba',
    category: 'Ramadhan',
    defaultColor: DEFAULT_COLOR,
    viewBoxW: 26,
    viewBoxH: 26,
    defaultWidthRatio: 0.22,
    defaultHeightRatio: 0.22,
    paths: [
      {
        fillRule: 'evenodd',
        d: 'M13 3L22.5 6.4V20L13 23.4L3.5 20V6.4L13 3ZM13 4.6L5.5 7.3L13 10L20.5 7.3L13 4.6ZM5 9.2V11.2L12.2 13.8V11.8L5 9.2ZM13.8 11.8V13.8L21 11.2V9.2L13.8 11.8ZM5 12.8V19L12.2 21.6V15.4L5 12.8ZM13.8 15.4V21.6L21 19V12.8L13.8 15.4Z',
      },
    ],
  },
  {
    id: 'rm-palm-pair',
    label: 'Palm Trees',
    category: 'Ramadhan',
    defaultColor: DEFAULT_COLOR,
    viewBoxW: 28,
    viewBoxH: 26,
    defaultWidthRatio: 0.23,
    defaultHeightRatio: 0.22,
    paths: [
      {
        d: 'M10.4 9.6C8.6 7.8 5.2 7.2 2.6 8.4C4.8 8.8 6.8 9.6 8.4 10.6C5.8 10.4 3.4 11.6 2 13.6C4.4 12.8 6.8 12.2 9.2 12.4C7.8 13.8 6.8 15.8 6.6 17.8C8.2 16 9.4 14.4 10.6 12.8V23H12.4V12.6C13.6 14 14.8 15.6 15.8 17.2C15.6 15.2 14.8 13.4 13.6 12.2C15.6 12 17.6 12.4 19.4 13.2C18.2 11.4 16 10.2 13.6 10.2C15.4 9 17.4 8.4 19.4 8.6C16.8 7 13.6 7.2 11.6 9.2C11.8 6.6 10.8 4 8.8 2.4C9.8 4.4 10.4 7 10.4 9.6ZM16.8 23H26V21.6H21.2C21 19 21.4 16.6 22.2 14.6C23.6 15 24.8 15.8 25.8 16.8C25.4 15.2 24.2 14 22.6 13.6C23.8 12.8 25.2 12.4 26.6 12.6C25.2 11.4 23.2 11.2 21.6 12.2C21 10.6 19.6 9.6 17.8 9.6C19 10.6 19.8 11.6 20.2 12.8C18.8 12.4 17.2 12.6 16 13.4C17.4 13.6 18.8 14 19.8 14.8C19.2 16.8 18.8 19.2 18.8 21.6H16.8V23ZM6 23H16.8V21.6H6V23Z',
      },
    ],
  },

  // ── 4. Frame & Pintu Lengkung Islami / Mihrab (12) ──────────────────────────
  {
    id: 'rm-door-pointed',
    label: 'Pointed Arch',
    category: 'Ramadhan',
    defaultColor: DEFAULT_COLOR,
    viewBoxW: 22,
    viewBoxH: 30,
    defaultWidthRatio: 0.19,
    defaultHeightRatio: 0.26,
    paths: [
      {
        d: 'M11 2C9.2 4.6 5.4 6.2 4.6 8.8C3.2 9.4 2.4 10.8 2.4 12.4V28H19.6V12.4C19.6 10.8 18.8 9.4 17.4 8.8C16.6 6.2 12.8 4.6 11 2Z',
      },
    ],
  },
  {
    id: 'rm-door-scalloped',
    label: 'Scallop Door',
    category: 'Ramadhan',
    defaultColor: DEFAULT_COLOR,
    viewBoxW: 22,
    viewBoxH: 30,
    defaultWidthRatio: 0.19,
    defaultHeightRatio: 0.26,
    paths: [
      {
        d: 'M11 2C9.6 3.8 7.8 4.6 7.4 6.6C5.6 7.2 4.8 8.6 5 10.4C3.4 11.4 2.4 13.2 2.4 15.6V28H19.6V15.6C19.6 13.2 18.6 11.4 17 10.4C17.2 8.6 16.4 7.2 14.6 6.6C14.2 4.6 12.4 3.8 11 2Z',
      },
    ],
  },
  {
    id: 'rm-door-rounded',
    label: 'Rounded Mihrab',
    category: 'Ramadhan',
    defaultColor: DEFAULT_COLOR,
    viewBoxW: 22,
    viewBoxH: 30,
    defaultWidthRatio: 0.19,
    defaultHeightRatio: 0.26,
    paths: [
      {
        d: 'M11 2.2C6.4 2.2 3.2 6.8 2.6 11.4C2.4 12.8 2.4 14 2.4 15.4V28H19.6V15.4C19.6 14 19.6 12.8 19.4 11.4C18.8 6.8 15.6 2.2 11 2.2Z',
      },
    ],
  },
  {
    id: 'rm-door-gable',
    label: 'Gable Arch',
    category: 'Ramadhan',
    defaultColor: DEFAULT_COLOR,
    viewBoxW: 22,
    viewBoxH: 30,
    defaultWidthRatio: 0.19,
    defaultHeightRatio: 0.26,
    paths: [
      {
        d: 'M11 2L2.4 10.6V28H19.6V10.6L11 2Z',
      },
    ],
  },
  {
    id: 'rm-door-onion',
    label: 'Onion Door',
    category: 'Ramadhan',
    defaultColor: DEFAULT_COLOR,
    viewBoxW: 22,
    viewBoxH: 30,
    defaultWidthRatio: 0.19,
    defaultHeightRatio: 0.26,
    paths: [
      {
        d: 'M11 2C9.4 4.8 4 6.6 4 10.8C4 12 4.6 13.2 5.2 13.8H2.4V28H19.6V13.8H16.8C17.4 13.2 18 12 18 10.8C18 6.6 12.6 4.8 11 2Z',
      },
    ],
  },
  {
    id: 'rm-door-cloud',
    label: 'Cloud Arch',
    category: 'Ramadhan',
    defaultColor: DEFAULT_COLOR,
    viewBoxW: 22,
    viewBoxH: 30,
    defaultWidthRatio: 0.19,
    defaultHeightRatio: 0.26,
    paths: [
      {
        d: 'M11 2.2C9.5 2.2 8.4 3.1 8 4.4C6.4 4.2 5.1 5.1 4.8 6.6C3.2 7 2.4 8.6 2.4 10.4V28H19.6V10.4C19.6 8.6 18.8 7 17.2 6.6C16.9 5.1 15.6 4.2 14 4.4C13.6 3.1 12.5 2.2 11 2.2Z',
      },
    ],
  },
  {
    id: 'rm-door-lancet',
    label: 'Lancet Door',
    category: 'Ramadhan',
    defaultColor: DEFAULT_COLOR,
    viewBoxW: 22,
    viewBoxH: 30,
    defaultWidthRatio: 0.19,
    defaultHeightRatio: 0.26,
    paths: [
      {
        d: 'M11 2.4C6.8 4.8 3.2 8.6 3.2 13V28H18.8V13C18.8 8.6 15.2 4.8 11 2.4Z',
      },
    ],
  },
  {
    id: 'rm-door-notched',
    label: 'Notched Gable',
    category: 'Ramadhan',
    defaultColor: DEFAULT_COLOR,
    viewBoxW: 22,
    viewBoxH: 30,
    defaultWidthRatio: 0.19,
    defaultHeightRatio: 0.26,
    paths: [
      {
        d: 'M11 2L2.4 10.2L4.2 11.8L2.4 13.4V28H19.6V13.4L17.8 11.8L19.6 10.2L11 2Z',
      },
    ],
  },
  {
    id: 'rm-door-parabolic',
    label: 'Parabolic Arch',
    category: 'Ramadhan',
    defaultColor: DEFAULT_COLOR,
    viewBoxW: 22,
    viewBoxH: 30,
    defaultWidthRatio: 0.19,
    defaultHeightRatio: 0.26,
    paths: [
      {
        d: 'M11 2.4C5.4 2.4 2.8 14.4 2.6 28H19.4C19.2 14.4 16.6 2.4 11 2.4Z',
      },
    ],
  },
  {
    id: 'rm-door-keyhole',
    label: 'Keyhole Arch',
    category: 'Ramadhan',
    defaultColor: DEFAULT_COLOR,
    viewBoxW: 22,
    viewBoxH: 30,
    defaultWidthRatio: 0.19,
    defaultHeightRatio: 0.26,
    paths: [
      {
        d: 'M11 2C9.2 4.4 4.2 6 4.2 9.4C4.2 10.2 4.6 11 5.2 11.4C3.4 12.8 2.8 15.2 2.8 17.6C2.8 19.6 3.6 21.4 4.6 22.8V28H17.4V22.8C18.4 21.4 19.2 19.6 19.2 17.6C19.2 15.2 18.6 12.8 16.8 11.4C17.4 11 17.8 10.2 17.8 9.4C17.8 6 12.8 4.4 11 2Z',
      },
    ],
  },
  {
    id: 'rm-door-stepped',
    label: 'Stepped Arch',
    category: 'Ramadhan',
    defaultColor: DEFAULT_COLOR,
    viewBoxW: 22,
    viewBoxH: 30,
    defaultWidthRatio: 0.19,
    defaultHeightRatio: 0.26,
    paths: [
      {
        d: 'M11 2C9.8 3.6 8.2 4.4 7.4 5.8H5.4V8.2H3V24.6H5.4V27H7.4V28H14.6V27H16.6V24.6H19V8.2H16.6V5.8H14.6C13.8 4.4 12.2 3.6 11 2Z',
      },
    ],
  },
  {
    id: 'rm-arch-window',
    label: 'Arch Window',
    category: 'Ramadhan',
    defaultColor: DEFAULT_COLOR,
    viewBoxW: 22,
    viewBoxH: 30,
    defaultWidthRatio: 0.19,
    defaultHeightRatio: 0.26,
    paths: [
      {
        fillRule: 'evenodd',
        d: 'M11 2C8.4 5.2 4.4 6.6 4.4 10.8V11.8H2.2V28H19.8V11.8H17.6V10.8C17.6 6.6 13.6 5.2 11 2ZM11 4.2C12.8 6.4 15.8 7.6 15.8 10.8V13.4H18V26.2H4V13.4H6.2V10.8C6.2 7.6 9.2 6.4 11 4.2ZM11 5.6C9.6 7.4 7.4 8.4 7.4 10.8V14.6H5.4V24.8H16.6V14.6H14.6V10.8C14.6 8.4 12.4 7.4 11 5.6Z',
      },
    ],
  },

  // ── 5. Medali & Cartouche Scalloped (8) ─────────────────────────────────────
  {
    id: 'rm-med-arch-wide',
    label: 'Arch Panel',
    category: 'Ramadhan',
    defaultColor: DEFAULT_COLOR,
    viewBoxW: 26,
    viewBoxH: 24,
    defaultWidthRatio: 0.24,
    defaultHeightRatio: 0.22,
    paths: [
      {
        d: 'M13 2C11.2 4 8.8 4.4 7.6 6.2C5.4 6 4 7.2 3.2 9H2.2V20.6C2.2 21.8 3.2 22.4 4.4 22.4H21.6C22.8 22.4 23.8 21.8 23.8 20.6V9H22.8C22 7.2 20.6 6 18.4 6.2C17.2 4.4 14.8 4 13 2Z',
      },
    ],
  },
  {
    id: 'rm-med-vertical',
    label: 'Vertical Badge',
    category: 'Ramadhan',
    defaultColor: DEFAULT_COLOR,
    viewBoxW: 22,
    viewBoxH: 28,
    defaultWidthRatio: 0.19,
    defaultHeightRatio: 0.25,
    paths: [
      {
        d: 'M11 1.6C9.4 3.4 7.4 4 6.2 5.4C4.2 5.6 3.2 6.8 3.2 8.6V19.4C3.2 21.2 4.2 22.4 6.2 22.6C7.4 24 9.4 24.6 11 26.4C12.6 24.6 14.6 24 15.8 22.6C17.8 22.4 18.8 21.2 18.8 19.4V8.6C18.8 6.8 17.8 5.6 15.8 5.4C14.6 4 12.6 3.4 11 1.6Z',
      },
    ],
  },
  {
    id: 'rm-med-diamond',
    label: 'Scallop Diamond',
    category: 'Ramadhan',
    defaultColor: DEFAULT_COLOR,
    viewBoxW: 26,
    viewBoxH: 26,
    defaultWidthRatio: 0.24,
    defaultHeightRatio: 0.24,
    paths: [
      {
        d: 'M13 1.6C11.4 3.4 9.8 4 8.6 5.4C7 5.2 5.8 6.4 5.8 8C4.2 8.6 3.8 10.2 3.2 11.4C2.2 12 1.6 12.6 1.6 13C1.6 13.4 2.2 14 3.2 14.6C3.8 15.8 4.2 17.4 5.8 18C5.8 19.6 7 20.8 8.6 20.6C9.8 22 11.4 22.6 13 24.4C14.6 22.6 16.2 22 17.4 20.6C19 20.8 20.2 19.6 20.2 18C21.8 17.4 22.2 15.8 22.8 14.6C23.8 14 24.4 13.4 24.4 13C24.4 12.6 23.8 12 22.8 11.4C22.2 10.2 21.8 8.6 20.2 8C20.2 6.4 19 5.2 17.4 5.4C16.2 4 14.6 3.4 13 1.6Z',
      },
    ],
  },
  {
    id: 'rm-med-shield',
    label: 'Arch Shield',
    category: 'Ramadhan',
    defaultColor: DEFAULT_COLOR,
    viewBoxW: 22,
    viewBoxH: 28,
    defaultWidthRatio: 0.19,
    defaultHeightRatio: 0.25,
    paths: [
      {
        d: 'M11 2C9.2 4.2 6.6 5.2 4.4 6.6C3.2 7.4 2.8 8.8 2.8 10.4V17.6C2.8 22.2 6.4 26 11 26C15.6 26 19.2 22.2 19.2 17.6V10.4C19.2 8.8 18.8 7.4 17.6 6.6C15.4 5.2 12.8 4.2 11 2Z',
      },
    ],
  },
  {
    id: 'rm-med-bracket',
    label: 'Bracket Frame',
    category: 'Ramadhan',
    defaultColor: DEFAULT_COLOR,
    viewBoxW: 24,
    viewBoxH: 24,
    defaultWidthRatio: 0.22,
    defaultHeightRatio: 0.22,
    paths: [
      {
        d: 'M12 2C10.8 3.6 9.4 4.2 7.6 4.2C5.2 4.2 4.2 5.4 4.2 7.6C4.2 9.4 3.6 10.8 2 12C3.6 13.2 4.2 14.6 4.2 16.4C4.2 18.6 5.2 19.8 7.6 19.8C9.4 19.8 10.8 20.4 12 22C13.2 20.4 14.6 19.8 16.4 19.8C18.8 19.8 19.8 18.6 19.8 16.4C19.8 14.6 20.4 13.2 22 12C20.4 10.8 19.8 9.4 19.8 7.6C19.8 5.4 18.8 4.2 16.4 4.2C14.6 4.2 13.2 3.6 12 2Z',
      },
    ],
  },
  {
    id: 'rm-med-ogee',
    label: 'Ogee Drop',
    category: 'Ramadhan',
    defaultColor: DEFAULT_COLOR,
    viewBoxW: 28,
    viewBoxH: 24,
    defaultWidthRatio: 0.25,
    defaultHeightRatio: 0.21,
    paths: [
      {
        d: 'M14 2C11.8 6.4 2.4 7 2.4 12C2.4 17 11.8 17.6 14 22C16.2 17.6 25.6 17 25.6 12C25.6 7 16.2 6.4 14 2Z',
      },
    ],
  },
  {
    id: 'rm-med-cloud4',
    label: 'Quatrefoil Seal',
    category: 'Ramadhan',
    defaultColor: DEFAULT_COLOR,
    viewBoxW: 24,
    viewBoxH: 24,
    defaultWidthRatio: 0.22,
    defaultHeightRatio: 0.22,
    paths: [
      {
        d: 'M12 2.4C9.2 2.4 7 4.2 6.4 6.6C4 7.2 2.2 9.4 2.2 12C2.2 14.6 4 16.8 6.4 17.4C7 19.8 9.2 21.6 12 21.6C14.8 21.6 17 19.8 17.6 17.4C20 16.8 21.8 14.6 21.8 12C21.8 9.4 20 7.2 17.6 6.6C17 4.2 14.8 2.4 12 2.4Z',
      },
    ],
  },
  {
    id: 'rm-med-lotus8',
    label: 'Lotus Medallion',
    category: 'Ramadhan',
    defaultColor: DEFAULT_COLOR,
    viewBoxW: 26,
    viewBoxH: 26,
    defaultWidthRatio: 0.24,
    defaultHeightRatio: 0.24,
    paths: [
      {
        d: makeScallopMedallion(13, 13, 12.6, 8.6, 8),
      },
    ],
  },

  // ── 6. Simbol & Roset Geometris (6) ─────────────────────────────────────────
  {
    id: 'rm-open-quran',
    label: 'Open Quran',
    category: 'Ramadhan',
    defaultColor: DEFAULT_COLOR,
    viewBoxW: 28,
    viewBoxH: 20,
    defaultWidthRatio: 0.24,
    defaultHeightRatio: 0.18,
    paths: [
      {
        d: 'M13.3 15.8C11.2 13.8 7.2 12.8 3.2 13.2L2.2 5.4C6.4 5 10.6 6 13.3 8.2V15.8ZM14.7 15.8C16.8 13.8 20.8 12.8 24.8 13.2L25.8 5.4C21.6 5 17.4 6 14.7 8.2V15.8ZM2 15.2C6.4 14.6 10.4 15.4 13.4 17.8H14.6C17.6 15.4 21.6 14.6 26 15.2L25.6 16.8C21.6 16.4 17.8 17.2 14.8 19H13.2C10.2 17.2 6.4 16.4 2.4 16.8L2 15.2Z',
      },
    ],
  },
  {
    id: 'rm-quran-rehal',
    label: 'Quran Rehal',
    category: 'Ramadhan',
    defaultColor: DEFAULT_COLOR,
    viewBoxW: 28,
    viewBoxH: 20,
    defaultWidthRatio: 0.24,
    defaultHeightRatio: 0.18,
    paths: [
      {
        d: 'M3.2 5.6L14 11.4L24.8 5.6L26 7.4L15.6 13L23.4 17.2L22.2 18.8L14 14.4L5.8 18.8L4.6 17.2L12.4 13L2 7.4L3.2 5.6ZM13.2 9.4C10.8 7.8 7.4 6.2 4.6 5.2L5.6 3.6C8.6 4.6 11.4 6 13.2 7.6V9.4ZM14.8 9.4C17.2 7.8 20.6 6.2 23.4 5.2L22.4 3.6C19.4 4.6 16.6 6 14.8 7.6V9.4Z',
      },
    ],
  },
  {
    id: 'rm-quran-arch',
    label: 'Quran & Dome',
    category: 'Ramadhan',
    defaultColor: DEFAULT_COLOR,
    viewBoxW: 26,
    viewBoxH: 26,
    defaultWidthRatio: 0.23,
    defaultHeightRatio: 0.23,
    paths: [
      {
        d: 'M13 2.2C11.8 4.4 7.6 6.2 6.8 9.8C6.6 10.8 6.8 12 7.2 12.8H8.8C8.4 12 8.2 11 8.4 10C9 7.4 11.8 6 13 4.2C14.2 6 17 7.4 17.6 10C17.8 11 17.6 12 17.2 12.8H18.8C19.2 12 19.4 10.8 19.2 9.8C18.4 6.2 14.2 4.4 13 2.2ZM13 10.4L14 11.4L13 12.4L12 11.4L13 10.4ZM3.2 14.2C7.4 13.6 10.8 14.6 13 16.8C15.2 14.6 18.6 13.6 22.8 14.2L22.2 16.4C18.6 16 15.6 16.8 13.6 18.8H12.4C10.4 16.8 7.4 16 3.8 16.4L3.2 14.2ZM3.6 18.4C7.4 17.8 10.6 18.8 13 21C15.4 18.8 18.6 17.8 22.4 18.4L21.8 20.2C18.4 19.8 15.6 20.6 13.6 22.6H12.4C10.4 20.6 7.6 19.8 4.2 20.2L3.6 18.4Z',
      },
    ],
  },
  {
    id: 'rm-quran-sun',
    label: 'Quran Sunburst',
    category: 'Ramadhan',
    defaultColor: DEFAULT_COLOR,
    viewBoxW: 28,
    viewBoxH: 22,
    defaultWidthRatio: 0.24,
    defaultHeightRatio: 0.19,
    paths: [
      {
        d: 'M13.3 2.2H14.7V6H13.3V2.2ZM8.4 3.4L9.6 2.8L11.4 6.2L10.2 6.8L8.4 3.4ZM19.6 3.4L17.8 6.8L16.6 6.2L18.4 2.8L19.6 3.4ZM4.6 6.8L5.4 5.7L8.6 8.1L7.8 9.2L4.6 6.8ZM23.4 6.8L20.2 9.2L19.4 8.1L22.6 5.7L23.4 6.8ZM9 12.2A5 5 0 0 1 19 12.2H9ZM2.6 13.6C7 12.8 10.8 13.8 14 16.4C17.2 13.8 21 12.8 25.4 13.6L24.8 15.6C21 15 17.6 15.8 14.6 18.2H13.4C10.4 15.8 7 15 3.2 15.6L2.6 13.6ZM3 17.2C7 16.6 10.6 17.6 13.4 20H14.6C17.4 17.6 21 16.6 25 17.2L24.6 18.8C21 18.4 17.8 19.2 15 21H13C10.2 19.2 7 18.4 3.4 18.8L3 17.2Z',
      },
    ],
  },
  {
    id: 'rm-rosette-8',
    label: 'Rosette 8',
    category: 'Ramadhan',
    defaultColor: DEFAULT_COLOR,
    viewBoxW: 26,
    viewBoxH: 26,
    defaultWidthRatio: 0.23,
    defaultHeightRatio: 0.23,
    paths: [
      {
        fillRule: 'evenodd',
        d: makeGeometricRosette(13, 13, 11.8, 8.6, 4.6, 8),
      },
    ],
  },
  {
    id: 'rm-rosette-12',
    label: 'Rosette 12',
    category: 'Ramadhan',
    defaultColor: DEFAULT_COLOR,
    viewBoxW: 26,
    viewBoxH: 26,
    defaultWidthRatio: 0.23,
    defaultHeightRatio: 0.23,
    paths: [
      {
        fillRule: 'evenodd',
        d: makeGeometricRosette(13, 13, 11.8, 9.2, 5.2, 12),
      },
    ],
  },
];
