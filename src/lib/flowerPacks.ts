import type { VectorIconDef } from './vectorIcons';

// Soft Earthy Botanical Palette
const TERRACOTTA = '#C86D51';
const BLUSH = '#D99B8C';
const MUSTARD = '#D8A84E';
const DUSTY_BLUE = '#6B8BA4';
const SOFT_BLUE = '#8AA6BC';
const SAGE = '#7C9270';
const MOSS = '#8DA174';
const OLIVE = '#5F7050';
const ESPRESSO = '#4B3D35';
const CLAY = '#B88464';
const DUSTY_LILAC = '#9E93AE';
const CREAM = '#E8DCC8';

export const EARTHY_FLOWER_SWATCHES = [
  TERRACOTTA,
  BLUSH,
  MUSTARD,
  CLAY,
  DUSTY_BLUE,
  SOFT_BLUE,
  DUSTY_LILAC,
  SAGE,
  MOSS,
  OLIVE,
  ESPRESSO,
  CREAM,
];

/** Build a smooth radial daisy / flower head path with n rounded petals */
function makeFlowerHead(
  cx: number,
  cy: number,
  rOuter: number,
  rInner: number,
  petals: number,
  startAngle = -Math.PI / 2,
): string {
  const step = (Math.PI * 2) / petals;
  const parts: string[] = [];
  for (let i = 0; i < petals; i++) {
    const a0 = startAngle + i * step;
    const a1 = a0 + step;
    const x0 = cx + rInner * Math.cos(a0);
    const y0 = cy + rInner * Math.sin(a0);
    const c1x = cx + rOuter * 1.16 * Math.cos(a0 + step * 0.22);
    const c1y = cy + rOuter * 1.16 * Math.sin(a0 + step * 0.22);
    const c2x = cx + rOuter * 1.16 * Math.cos(a1 - step * 0.22);
    const c2y = cy + rOuter * 1.16 * Math.sin(a1 - step * 0.22);
    const x1 = cx + rInner * Math.cos(a1);
    const y1 = cy + rInner * Math.sin(a1);
    if (i === 0) parts.push(`M${x0.toFixed(2)} ${y0.toFixed(2)}`);
    parts.push(`C${c1x.toFixed(2)} ${c1y.toFixed(2)} ${c2x.toFixed(2)} ${c2y.toFixed(2)} ${x1.toFixed(2)} ${y1.toFixed(2)}`);
  }
  return `${parts.join('')}Z`;
}

/** Build a circle path (used for separately colorable flower centers / berries) */
function makeCircle(cx: number, cy: number, r: number): string {
  return `M${(cx - r).toFixed(2)} ${cy.toFixed(2)}A${r.toFixed(2)} ${r.toFixed(2)} 0 1 0 ${(cx + r).toFixed(2)} ${cy.toFixed(2)}A${r.toFixed(2)} ${r.toFixed(2)} 0 1 0 ${(cx - r).toFixed(2)} ${cy.toFixed(2)}Z`;
}

export const FLOWER_PACK_ICONS: VectorIconDef[] = [
  // ── 1. Wildflower Stems (8) ─────────────────────────────────────────────────
  {
    id: 'fl-tulip-trio',
    label: 'Tulip Trio',
    category: 'Flowers',
    defaultColor: SOFT_BLUE,
    colorSlots: [
      { id: 'petal', label: 'Petals', defaultColor: SOFT_BLUE },
      { id: 'stem', label: 'Stems', defaultColor: SAGE },
    ],
    viewBoxW: 28,
    viewBoxH: 26,
    defaultWidthRatio: 0.24,
    defaultHeightRatio: 0.22,
    paths: [
      {
        colorSlot: 'stem',
        mode: 'stroke',
        strokeOnlyWidth: 1.5,
        strokeLinecap: 'round',
        d: 'M8 10.6L9.4 23M15.4 8.2L15 23M22 12.8L20 23M8.6 16.8C6 15.8 4.4 14.4 3.4 12.6M15.1 14.8C13 13.6 11.8 12.2 11 10.8M20.8 17.6C23 16.6 24.6 15.2 25.6 13.6',
      },
      {
        colorSlot: 'petal',
        d: 'M7 10.6C5 10.2 4.2 8.2 4.8 6.4L7 7.6L8 5.6L9.2 7.6L11 6.4C11.4 8.2 10.4 10.2 8.6 10.6H7ZM14.6 8.2C12.4 7.6 11.4 5.2 12.2 3L14.4 4.4L15.6 2.2L16.8 4.4L19 3C19.6 5.2 18.6 7.6 16.4 8.2H14.6ZM21.2 12.8C19.2 12.4 18.4 10.6 19 8.8L21 9.8L22 8.2L23 9.8L25 8.8C25.4 10.6 24.4 12.4 22.6 12.8H21.2Z',
      },
    ],
  },
  {
    id: 'fl-lavender-sprigs',
    label: 'Lavender Trio',
    category: 'Flowers',
    defaultColor: DUSTY_BLUE,
    colorSlots: [
      { id: 'petal', label: 'Blossoms', defaultColor: DUSTY_BLUE },
      { id: 'stem', label: 'Stems', defaultColor: SAGE },
    ],
    viewBoxW: 26,
    viewBoxH: 30,
    defaultWidthRatio: 0.2,
    defaultHeightRatio: 0.24,
    paths: [
      {
        colorSlot: 'stem',
        mode: 'stroke',
        strokeOnlyWidth: 1.25,
        strokeLinecap: 'round',
        d: 'M13.2 27.6C13.6 20 13.8 13.8 14.4 4M11.6 27.6C9.6 20 8.2 14.2 6.8 6.8M14.2 27.6C17.2 21 19.6 16.4 21.8 10.6M10.4 18.6C7.8 17.2 6.2 15.6 4.8 13.8M15.4 20C18.2 18.6 20 17 21.6 15.2',
      },
      {
        colorSlot: 'petal',
        d: `${makeCircle(14.4, 3.8, 1.35)}${makeCircle(13.1, 6.2, 1.3)}${makeCircle(15.6, 6.4, 1.25)}${makeCircle(13.2, 9, 1.35)}${makeCircle(15.5, 9.2, 1.3)}${makeCircle(14.1, 11.6, 1.3)}${makeCircle(6.7, 6.6, 1.2)}${makeCircle(5.9, 9.1, 1.2)}${makeCircle(8, 9.2, 1.15)}${makeCircle(6.8, 11.6, 1.2)}${makeCircle(8.4, 12.2, 1.1)}${makeCircle(21.7, 10.6, 1.2)}${makeCircle(20.2, 12.6, 1.15)}${makeCircle(22.2, 13.2, 1.1)}${makeCircle(19.6, 15, 1.15)}`,
      },
    ],
  },
  {
    id: 'fl-coral-spikes',
    label: 'Salvia Pair',
    category: 'Flowers',
    defaultColor: TERRACOTTA,
    colorSlots: [
      { id: 'petal', label: 'Petals', defaultColor: TERRACOTTA },
      { id: 'stem', label: 'Stems', defaultColor: OLIVE },
    ],
    viewBoxW: 22,
    viewBoxH: 30,
    defaultWidthRatio: 0.17,
    defaultHeightRatio: 0.24,
    paths: [
      {
        colorSlot: 'stem',
        mode: 'stroke',
        strokeOnlyWidth: 1.4,
        strokeLinecap: 'round',
        d: 'M11.6 27.6C11.4 22.8 11.6 18.8 12.2 14.8M11.6 24.4C9.2 21.8 7.6 19.8 6.2 18M11.8 22.2C14.8 20.6 16.8 18.4 18.6 15.4',
      },
      {
        colorSlot: 'petal',
        d: 'M12.8 2.2C14.2 3.2 14.4 5.2 13.6 6.8C14.6 7.8 14.8 9.8 13.8 11.2C14.4 12.6 14 14.6 12.6 15.6C11.2 14.8 10.4 13 10.8 11.2C9.8 9.8 10 7.8 11 6.4C10.8 4.6 11.4 3 12.8 2.2ZM5.8 7.6C7 8.4 7.4 10 6.8 11.4C7.8 12.4 8 14 7.4 15.4C8 16.6 7.6 18 6.4 19C5 18.2 4.4 16.6 4.8 15C3.8 13.8 4 12 4.8 10.8C4.4 9.6 4.8 8.2 5.8 7.6Z',
      },
    ],
  },
  {
    id: 'fl-daisy-trio',
    label: 'Daisy Trio',
    category: 'Flowers',
    defaultColor: MUSTARD,
    colorSlots: [
      { id: 'petal', label: 'Petals', defaultColor: MUSTARD },
      { id: 'center', label: 'Centers', defaultColor: TERRACOTTA },
    ],
    viewBoxW: 26,
    viewBoxH: 24,
    defaultWidthRatio: 0.23,
    defaultHeightRatio: 0.21,
    paths: [
      {
        colorSlot: 'petal',
        d: `${makeFlowerHead(7.2, 8.2, 5.2, 1.8, 6)}${makeFlowerHead(19.2, 10, 4.4, 1.5, 6)}${makeFlowerHead(13.2, 17.8, 4.2, 1.4, 6)}`,
      },
      {
        colorSlot: 'center',
        d: `${makeCircle(7.2, 8.2, 1.4)}${makeCircle(19.2, 10, 1.2)}${makeCircle(13.2, 17.8, 1.1)}`,
      },
    ],
  },
  {
    id: 'fl-meadow-cluster',
    label: 'Meadow Patch',
    category: 'Flowers',
    defaultColor: BLUSH,
    colorSlots: [
      { id: 'petal', label: 'Petals', defaultColor: TERRACOTTA },
      { id: 'stem', label: 'Stems', defaultColor: SAGE },
      { id: 'center', label: 'Centers', defaultColor: CREAM },
    ],
    viewBoxW: 32,
    viewBoxH: 24,
    defaultWidthRatio: 0.28,
    defaultHeightRatio: 0.21,
    paths: [
      {
        colorSlot: 'stem',
        mode: 'stroke',
        strokeOnlyWidth: 1.05,
        strokeLinecap: 'round',
        d: 'M6 22.2L6.4 11M10.4 22.2L10.8 15M14.8 22.2L15.4 7.6M19.8 22.2L19 13.4M24.6 22.2L25.2 9.6M28.4 22.2L27.8 15.6',
      },
      {
        colorSlot: 'petal',
        d: `${makeFlowerHead(6.4, 9.6, 3.2, 1.1, 6)}${makeFlowerHead(10.8, 14.4, 2.8, 1, 5)}${makeFlowerHead(15.4, 6.2, 3.4, 1.1, 6)}${makeFlowerHead(19, 12.6, 3, 1.05, 6)}${makeFlowerHead(25.2, 8.6, 3.2, 1.1, 5)}${makeFlowerHead(27.8, 14.6, 2.6, 0.9, 5)}`,
      },
      {
        colorSlot: 'center',
        d: `${makeCircle(6.4, 9.6, 0.85)}${makeCircle(10.8, 14.4, 0.75)}${makeCircle(15.4, 6.2, 0.9)}${makeCircle(19, 12.6, 0.8)}${makeCircle(25.2, 8.6, 0.85)}${makeCircle(27.8, 14.6, 0.7)}`,
      },
    ],
  },
  {
    id: 'fl-buttercup-branch',
    label: 'Buttercup Stem',
    category: 'Flowers',
    defaultColor: MUSTARD,
    colorSlots: [
      { id: 'petal', label: 'Petals', defaultColor: MUSTARD },
      { id: 'stem', label: 'Stems', defaultColor: OLIVE },
    ],
    viewBoxW: 24,
    viewBoxH: 30,
    defaultWidthRatio: 0.19,
    defaultHeightRatio: 0.24,
    paths: [
      {
        colorSlot: 'stem',
        mode: 'stroke',
        strokeOnlyWidth: 1.35,
        strokeLinecap: 'round',
        d: 'M11.6 27.6C12.2 21 13.2 14.2 14.4 7.6M12.6 18.6C9.6 16.4 7.6 14.8 6 12.6M13.6 15.6C16.2 14.4 17.8 13.2 19.2 11.4M12.1 22.8C14.8 21.8 16.6 20.6 17.8 18.8',
      },
      {
        colorSlot: 'petal',
        d: `${makeFlowerHead(14.6, 6.2, 3.6, 1.5, 5)}${makeFlowerHead(5.6, 11.6, 3.4, 1.4, 5)}${makeFlowerHead(19.6, 10.6, 2.8, 1.2, 5)}${makeFlowerHead(18, 18.2, 2.6, 1.1, 4)}`,
      },
    ],
  },
  {
    id: 'fl-delphinium',
    label: 'Delphinium',
    category: 'Flowers',
    defaultColor: SOFT_BLUE,
    colorSlots: [
      { id: 'petal', label: 'Blossoms', defaultColor: SOFT_BLUE },
      { id: 'stem', label: 'Stems', defaultColor: SAGE },
    ],
    viewBoxW: 18,
    viewBoxH: 30,
    defaultWidthRatio: 0.14,
    defaultHeightRatio: 0.24,
    paths: [
      {
        colorSlot: 'stem',
        mode: 'stroke',
        strokeOnlyWidth: 1.35,
        strokeLinecap: 'round',
        d: 'M9 27.8V5.2M9 22.4C6.2 21 4.6 19.4 3.4 17.4M9 20.2C11.8 19 13.4 17.4 14.6 15.4',
      },
      {
        colorSlot: 'petal',
        d: `${makeCircle(9, 4.2, 1.8)}${makeCircle(6.8, 7.2, 1.7)}${makeCircle(11.2, 7.2, 1.7)}${makeCircle(6.2, 10.6, 1.85)}${makeCircle(11.8, 10.6, 1.85)}${makeCircle(9, 9.6, 1.5)}${makeCircle(6.4, 14.2, 1.8)}${makeCircle(11.6, 14.2, 1.8)}${makeCircle(9, 13.6, 1.4)}`,
      },
    ],
  },
  {
    id: 'fl-berry-spray',
    label: 'Berry Spray',
    category: 'Flowers',
    defaultColor: CLAY,
    colorSlots: [
      { id: 'petal', label: 'Berries', defaultColor: CLAY },
      { id: 'stem', label: 'Stems', defaultColor: OLIVE },
    ],
    viewBoxW: 22,
    viewBoxH: 30,
    defaultWidthRatio: 0.17,
    defaultHeightRatio: 0.24,
    paths: [
      {
        colorSlot: 'stem',
        mode: 'stroke',
        strokeOnlyWidth: 1.25,
        strokeLinecap: 'round',
        d: 'M10.4 27.6C10.8 20.2 11.4 12.8 12.4 5.4M11.6 12L6.8 9M11.8 10L16.4 7.6M11 17.4L5.8 14.8M11.2 16L17 13.6M10.6 22.2L6.4 19.8',
      },
      {
        colorSlot: 'petal',
        d: `${makeCircle(12.6, 4.4, 2)}${makeCircle(5.8, 8.4, 1.8)}${makeCircle(17.4, 7.2, 1.85)}${makeCircle(4.8, 14.4, 1.9)}${makeCircle(18, 13.2, 1.75)}${makeCircle(5.4, 19.4, 1.65)}`,
      },
    ],
  },

  // ── 2. Simple Bushes & Leaves (9) ───────────────────────────────────────────
  {
    id: 'fl-bush-triple',
    label: 'Leaf Bush 1',
    category: 'Flowers',
    defaultColor: SAGE,
    colorSlots: [
      { id: 'leaf', label: 'Leaves', defaultColor: SAGE },
      { id: 'veins', label: 'Veins', defaultColor: ESPRESSO },
    ],
    viewBoxW: 24,
    viewBoxH: 24,
    paths: [
      {
        colorSlot: 'leaf',
        d: 'M12 2.4C9.2 2.4 7.6 6.2 7.8 10.6C5.4 9.6 3.2 11.4 3.2 14.6C3.2 18.8 6.8 21.8 12 21.8C17.2 21.8 20.8 18.8 20.8 14.6C20.8 11.4 18.6 9.6 16.2 10.6C16.4 6.2 14.8 2.4 12 2.4Z',
      },
      {
        colorSlot: 'veins',
        mode: 'stroke',
        strokeOnlyWidth: 0.9,
        strokeLinecap: 'round',
        d: 'M12 9.6V21.2M7.7 13.3L11.2 19.6M16.3 13.3L12.8 19.6',
      },
    ],
  },
  {
    id: 'fl-bush-cloud',
    label: 'Leaf Bush 2',
    category: 'Flowers',
    defaultColor: MOSS,
    colorSlots: [
      { id: 'leaf', label: 'Leaves', defaultColor: MOSS },
      { id: 'veins', label: 'Veins', defaultColor: ESPRESSO },
    ],
    viewBoxW: 26,
    viewBoxH: 22,
    defaultWidthRatio: 0.23,
    defaultHeightRatio: 0.2,
    paths: [
      {
        colorSlot: 'leaf',
        d: 'M13 2.8C10.8 2.8 9.2 4 8.6 5.8C6 5.2 3.2 6.8 3.2 9.4C3.2 10.4 3.6 11.2 4.2 11.8C2.6 12.8 2.2 15.2 3.6 17C5 18.8 7.8 20.2 11 19.8C12 20.4 14 20.4 15 19.8C18.2 20.2 21 18.8 22.4 17C23.8 15.2 23.4 12.8 21.8 11.8C22.4 11.2 22.8 10.4 22.8 9.4C22.8 6.8 20 5.2 17.4 5.8C16.8 4 15.2 2.8 13 2.8Z',
      },
      {
        colorSlot: 'veins',
        mode: 'stroke',
        strokeOnlyWidth: 0.9,
        strokeLinecap: 'round',
        d: 'M13 8.4V19.2M9 10.8L12.6 14.2M17 10.8L13.4 14.2M8.1 14.7L12.4 17M17.9 14.7L13.6 17',
      },
    ],
  },
  {
    id: 'fl-bush-fan',
    label: 'Leaf Bush 3',
    category: 'Flowers',
    defaultColor: OLIVE,
    colorSlots: [
      { id: 'leaf', label: 'Leaves', defaultColor: OLIVE },
      { id: 'veins', label: 'Veins', defaultColor: CREAM },
    ],
    viewBoxW: 24,
    viewBoxH: 26,
    defaultWidthRatio: 0.2,
    defaultHeightRatio: 0.22,
    paths: [
      {
        colorSlot: 'leaf',
        d: 'M12 2.2C9.6 2.2 8.2 4.8 7.8 7.4C5.4 7.2 3.2 9.4 3.4 12.6C3.6 14.4 4.4 15.6 5 16.6C4.8 20.6 7.8 23.8 12 23.8C16.2 23.8 19.2 20.6 19 16.6C19.6 15.6 20.4 14.4 20.6 12.6C20.8 9.4 18.6 7.2 16.2 7.4C15.8 4.8 14.4 2.2 12 2.2Z',
      },
      {
        colorSlot: 'veins',
        mode: 'stroke',
        strokeOnlyWidth: 0.9,
        strokeLinecap: 'round',
        d: 'M12 8.6V22.8M7.4 12.6L11.2 21.4M16.6 12.6L12.8 21.4',
      },
    ],
  },
  {
    id: 'fl-bush-pine',
    label: 'Leaf Bush 4',
    category: 'Flowers',
    defaultColor: SAGE,
    colorSlots: [
      { id: 'leaf', label: 'Leaves', defaultColor: SAGE },
      { id: 'veins', label: 'Veins', defaultColor: ESPRESSO },
    ],
    viewBoxW: 22,
    viewBoxH: 28,
    defaultWidthRatio: 0.19,
    defaultHeightRatio: 0.24,
    paths: [
      {
        colorSlot: 'leaf',
        d: 'M11 2C9.2 2 8.2 3.6 8.2 5.4C6.4 5.8 5.6 7.4 6.2 9.2C4.4 9.8 4 11.8 4.8 13.4C3.2 14.2 3 16.2 4 17.8C2.8 19 3.2 21.4 4.8 22.8C6.4 24.2 8.8 25.4 11 25.4C13.2 25.4 15.6 24.2 17.2 22.8C18.8 21.4 19.2 19 18 17.8C19 16.2 18.8 14.2 17.2 13.4C18 11.8 17.6 9.8 15.8 9.2C16.4 7.4 15.6 5.8 13.8 5.4C13.8 3.6 12.8 2 11 2Z',
      },
      {
        colorSlot: 'veins',
        mode: 'stroke',
        strokeOnlyWidth: 0.85,
        strokeLinecap: 'round',
        d: 'M11 7.4V24.6M8.2 11.4L10.8 14M13.8 15L11.2 17.8M7.8 19L10.8 21.8',
      },
    ],
  },
  {
    id: 'fl-bush-oak',
    label: 'Leaf Bush 5',
    category: 'Flowers',
    defaultColor: MOSS,
    colorSlots: [
      { id: 'leaf', label: 'Leaves', defaultColor: MOSS },
      { id: 'veins', label: 'Veins', defaultColor: ESPRESSO },
    ],
    viewBoxW: 24,
    viewBoxH: 26,
    defaultWidthRatio: 0.2,
    defaultHeightRatio: 0.22,
    paths: [
      {
        colorSlot: 'leaf',
        d: 'M12 2.4C9.4 2.4 7.8 4.8 7.6 7.4C5.2 7.8 4 10 4.6 12.2C2.6 13.2 2.2 15.8 3.4 17.8C4.6 19.8 7.4 22.6 12 22.6C16.6 22.6 19.4 19.8 20.6 17.8C21.8 15.8 21.4 13.2 19.4 12.2C20 10 18.8 7.8 16.4 7.4C16.2 4.8 14.6 2.4 12 2.4Z',
      },
      {
        colorSlot: 'veins',
        mode: 'stroke',
        strokeOnlyWidth: 0.9,
        strokeLinecap: 'round',
        d: 'M12 8.6V22M16 11.6L12.2 15.4M7.8 14.4L11.4 18',
      },
    ],
  },
  {
    id: 'fl-bush-tall',
    label: 'Leaf Bush 6',
    category: 'Flowers',
    defaultColor: SAGE,
    colorSlots: [
      { id: 'leaf', label: 'Leaves', defaultColor: SAGE },
      { id: 'veins', label: 'Veins', defaultColor: ESPRESSO },
    ],
    viewBoxW: 22,
    viewBoxH: 28,
    defaultWidthRatio: 0.19,
    defaultHeightRatio: 0.24,
    paths: [
      {
        colorSlot: 'leaf',
        d: 'M11 2C8.4 2 6.8 6.8 6.4 10.6C4 10.8 2.8 13.4 3.2 16.4C3.6 21 6.8 25.4 11 25.4C15.2 25.4 18.4 21 18.8 16.4C19.2 13.4 18 10.8 15.6 10.6C15.2 6.8 13.6 2 11 2Z',
      },
      {
        colorSlot: 'veins',
        mode: 'stroke',
        strokeOnlyWidth: 0.9,
        strokeLinecap: 'round',
        d: 'M11 8.6V24.6M7.1 14.1L10.6 20M14.9 12.9L11.4 18.6',
      },
    ],
  },
  {
    id: 'fl-bush-tuft',
    label: 'Leaf Bush 7',
    category: 'Flowers',
    defaultColor: MUSTARD,
    colorSlots: [
      { id: 'leaf', label: 'Leaves', defaultColor: '#B5A862' },
      { id: 'veins', label: 'Veins', defaultColor: ESPRESSO },
    ],
    viewBoxW: 26,
    viewBoxH: 24,
    defaultWidthRatio: 0.23,
    defaultHeightRatio: 0.21,
    paths: [
      {
        colorSlot: 'leaf',
        d: 'M13 3C10.8 3 9.4 4.2 8.4 5.8C5.8 5.4 3.6 7.4 3.8 10.2C2 12.4 2.4 15.8 4.4 18.2C6.4 20.6 9.4 21.8 13 21.8C16.6 21.8 19.6 20.6 21.6 18.2C23.6 15.8 24 12.4 22.2 10.2C22.4 7.4 20.2 5.4 17.6 5.8C16.6 4.2 15.2 3 13 3Z',
      },
      {
        colorSlot: 'veins',
        mode: 'stroke',
        strokeOnlyWidth: 0.85,
        strokeLinecap: 'round',
        d: 'M13 9.2V21M9 11.2L12.1 20M17 11.2L13.9 20M6.3 14.5L10.8 20.4M19.7 14.5L15.2 20.4',
      },
    ],
  },
  {
    id: 'fl-bush-sprout',
    label: 'Leaf Bush 8',
    category: 'Flowers',
    defaultColor: MOSS,
    colorSlots: [
      { id: 'leaf', label: 'Leaves', defaultColor: MOSS },
      { id: 'veins', label: 'Veins', defaultColor: ESPRESSO },
    ],
    viewBoxW: 24,
    viewBoxH: 24,
    paths: [
      {
        colorSlot: 'leaf',
        d: 'M12.2 2.4C9.8 2.4 8.2 5.8 8 9.2C5.2 8.2 3.2 10.6 3.6 14C3 17.8 6.4 21.4 12 21.4C17.6 21.4 21 17.8 20.4 14C20.8 10.6 18.8 8.2 16 9.2C15.8 5.8 14.6 2.4 12.2 2.4Z',
      },
      {
        colorSlot: 'veins',
        mode: 'stroke',
        strokeOnlyWidth: 0.9,
        strokeLinecap: 'round',
        d: 'M12.2 9.6V20.8M7.7 13.4L11.2 18.2M16.5 13.4L13 18.2',
      },
    ],
  },
  {
    id: 'fl-bush-round',
    label: 'Leaf Bush 9',
    category: 'Flowers',
    defaultColor: OLIVE,
    colorSlots: [
      { id: 'leaf', label: 'Leaves', defaultColor: SAGE },
      { id: 'veins', label: 'Veins', defaultColor: ESPRESSO },
    ],
    viewBoxW: 26,
    viewBoxH: 24,
    defaultWidthRatio: 0.23,
    defaultHeightRatio: 0.21,
    paths: [
      {
        colorSlot: 'leaf',
        d: 'M14 2.8C9.8 2.8 7 6.8 6.8 11.4C4.2 11.4 2.2 13.6 2.2 16.4C2.2 19.8 6.2 21.6 13 21.6C19.8 21.6 23.8 19.4 23.8 15.8C23.8 13.2 22 11.4 19.8 11.2C20 6.6 17.6 2.8 14 2.8Z',
      },
      {
        colorSlot: 'veins',
        mode: 'stroke',
        strokeOnlyWidth: 0.9,
        strokeLinecap: 'round',
        d: 'M14 9V20.8M10 13L13.2 16.2M18 13.8L14.2 17.6',
      },
    ],
  },

  // ── 3. Playful Flat Flowers (12) ────────────────────────────────────────────
  {
    id: 'fl-flat-tulip',
    label: 'Flat Tulip',
    category: 'Flowers',
    defaultColor: BLUSH,
    colorSlots: [
      { id: 'petal', label: 'Petals', defaultColor: BLUSH },
      { id: 'stem', label: 'Stem', defaultColor: SAGE },
    ],
    viewBoxW: 22,
    viewBoxH: 28,
    defaultWidthRatio: 0.18,
    defaultHeightRatio: 0.23,
    paths: [
      {
        colorSlot: 'stem',
        d: 'M9.8 12.2H12.2V18.8C13.8 16.4 16.4 15.4 19.4 16C18 19 15.4 20.6 12.2 20.8V26H9.8V12.2Z',
      },
      {
        colorSlot: 'petal',
        d: 'M6 4.2L8.4 5.4L11 3.6L13.6 5.4L16 4.2C17.2 7.2 16.2 12.6 11 12.6C5.8 12.6 4.8 7.2 6 4.2Z',
      },
    ],
  },
  {
    id: 'fl-flat-daisy',
    label: 'Sym Daisy',
    category: 'Flowers',
    defaultColor: DUSTY_BLUE,
    colorSlots: [
      { id: 'petal', label: 'Petals', defaultColor: DUSTY_BLUE },
      { id: 'stem', label: 'Stem', defaultColor: OLIVE },
      { id: 'center', label: 'Center', defaultColor: MUSTARD },
    ],
    viewBoxW: 22,
    viewBoxH: 28,
    defaultWidthRatio: 0.18,
    defaultHeightRatio: 0.23,
    paths: [
      {
        colorSlot: 'stem',
        d: 'M10 13.6H12V19.6C13.8 17.6 16.4 16.8 19 17.2C18.2 20.6 15.4 22 12 21.8V26H10V21.8C6.6 22 3.8 20.6 3 17.2C5.6 16.8 8.2 17.6 10 19.6V13.6Z',
      },
      {
        colorSlot: 'petal',
        d: makeFlowerHead(11, 8.2, 6, 2.8, 6),
      },
      {
        colorSlot: 'center',
        d: makeCircle(11, 8.2, 1.7),
      },
    ],
  },
  {
    id: 'fl-twin-daisies',
    label: 'Twin Daisies',
    category: 'Flowers',
    defaultColor: SOFT_BLUE,
    colorSlots: [
      { id: 'petal', label: 'Petals', defaultColor: SOFT_BLUE },
      { id: 'stem', label: 'Stems', defaultColor: SAGE },
      { id: 'center', label: 'Centers', defaultColor: MUSTARD },
    ],
    viewBoxW: 26,
    viewBoxH: 26,
    defaultWidthRatio: 0.22,
    defaultHeightRatio: 0.22,
    paths: [
      {
        colorSlot: 'stem',
        mode: 'stroke',
        strokeOnlyWidth: 1.9,
        strokeLinecap: 'round',
        d: 'M12.6 24C12.2 19.6 10.6 15.8 8.4 12.2M13.2 24C14 19.8 15.8 16.4 17.8 13',
      },
      {
        colorSlot: 'stem',
        d: 'M12 19.4C8.8 18.6 6.2 16.8 5 14.4C7.8 14.2 10.6 15.6 12.2 18.4ZM13.6 19.6C16.8 18.8 19.2 17 20.4 14.6C17.6 14.4 15 15.8 13.4 18.6Z',
      },
      {
        colorSlot: 'petal',
        d: `${makeFlowerHead(7.4, 8, 5.2, 1.9, 6)}${makeFlowerHead(18.6, 9, 5, 1.8, 6)}`,
      },
      {
        colorSlot: 'center',
        d: `${makeCircle(7.4, 8, 1.4)}${makeCircle(18.6, 9, 1.35)}`,
      },
    ],
  },
  {
    id: 'fl-blue-asterisk',
    label: 'Aster Bloom',
    category: 'Flowers',
    defaultColor: DUSTY_BLUE,
    colorSlots: [
      { id: 'petal', label: 'Petals', defaultColor: DUSTY_BLUE },
      { id: 'center', label: 'Center', defaultColor: ESPRESSO },
    ],
    viewBoxW: 24,
    viewBoxH: 24,
    paths: [
      {
        colorSlot: 'petal',
        d: makeFlowerHead(12, 12, 10.2, 3.6, 8),
      },
      {
        colorSlot: 'center',
        d: makeCircle(12, 12, 2.2),
      },
    ],
  },
  {
    id: 'fl-bluebell-droop',
    label: 'Droop Bell',
    category: 'Flowers',
    defaultColor: SOFT_BLUE,
    colorSlots: [
      { id: 'petal', label: 'Bell', defaultColor: SOFT_BLUE },
      { id: 'stem', label: 'Stem', defaultColor: SAGE },
    ],
    viewBoxW: 26,
    viewBoxH: 24,
    defaultWidthRatio: 0.23,
    defaultHeightRatio: 0.21,
    paths: [
      {
        colorSlot: 'stem',
        mode: 'stroke',
        strokeOnlyWidth: 2.1,
        strokeLinecap: 'round',
        d: 'M7 21C5.4 14.2 7.6 7.8 12.8 6.4C16.8 5.4 19.6 7.6 20 11.4',
      },
      {
        colorSlot: 'stem',
        d: 'M6.6 12.8C4 12.8 2 14.6 1.6 17.4C4.2 17.2 6.4 15.8 7.2 13.6ZM7.4 14.8C9.8 14.2 12 15.4 12.8 17.8C10.2 18.2 8 17.2 7 15.4Z',
      },
      {
        colorSlot: 'petal',
        d: 'M16.2 11.6C17.8 10.2 21.8 10.2 22.8 12.4L23.6 18.6L21.4 17.4L19.6 19L17.8 17.4L15.6 18.4L16.2 11.6Z',
      },
    ],
  },
  {
    id: 'fl-twin-puffy',
    label: 'Twin Blossoms',
    category: 'Flowers',
    defaultColor: DUSTY_BLUE,
    colorSlots: [
      { id: 'petal', label: 'Petals', defaultColor: DUSTY_BLUE },
      { id: 'stem', label: 'Stems', defaultColor: OLIVE },
      { id: 'center', label: 'Centers', defaultColor: CREAM },
    ],
    viewBoxW: 26,
    viewBoxH: 26,
    defaultWidthRatio: 0.22,
    defaultHeightRatio: 0.22,
    paths: [
      {
        colorSlot: 'stem',
        mode: 'stroke',
        strokeOnlyWidth: 2,
        strokeLinecap: 'round',
        d: 'M9.6 24C11.4 20.6 13.8 16.8 16.4 12.8M11 21L9 16.2',
      },
      {
        colorSlot: 'stem',
        d: 'M13 19.6C16.2 19.4 19 17.8 21 15C17.8 15 15 16.4 13 19.6Z',
      },
      {
        colorSlot: 'petal',
        d: `${makeFlowerHead(8.4, 11.4, 5.4, 3.2, 6)}${makeFlowerHead(18, 7.6, 5.6, 3.3, 6)}`,
      },
      {
        colorSlot: 'center',
        d: `${makeCircle(8.4, 11.4, 1.9)}${makeCircle(18, 7.6, 2)}`,
      },
    ],
  },
  {
    id: 'fl-twin-coral',
    label: 'Twin Cosmos',
    category: 'Flowers',
    defaultColor: TERRACOTTA,
    colorSlots: [
      { id: 'petal', label: 'Petals', defaultColor: TERRACOTTA },
      { id: 'stem', label: 'Stems', defaultColor: OLIVE },
      { id: 'center', label: 'Centers', defaultColor: MUSTARD },
    ],
    viewBoxW: 26,
    viewBoxH: 26,
    defaultWidthRatio: 0.22,
    defaultHeightRatio: 0.22,
    paths: [
      {
        colorSlot: 'stem',
        mode: 'stroke',
        strokeOnlyWidth: 1.9,
        strokeLinecap: 'round',
        d: 'M11.6 24C13.6 19.8 15.8 16 17.8 12.4M12.4 21.8L8.4 15.2',
      },
      {
        colorSlot: 'stem',
        d: 'M12.6 20.6C15.8 20.2 18.4 18.4 20.2 15.8C17 15.8 14.4 17.4 12.6 20.6Z',
      },
      {
        colorSlot: 'petal',
        d: `${makeFlowerHead(7.4, 10.6, 5, 1.6, 7)}${makeFlowerHead(19.2, 7.2, 5.4, 1.8, 7)}`,
      },
      {
        colorSlot: 'center',
        d: `${makeCircle(7.4, 10.6, 1.45)}${makeCircle(19.2, 7.2, 1.55)}`,
      },
    ],
  },
  {
    id: 'fl-twin-bells',
    label: 'Twin Bells',
    category: 'Flowers',
    defaultColor: SOFT_BLUE,
    colorSlots: [
      { id: 'petal', label: 'Bells', defaultColor: SOFT_BLUE },
      { id: 'stem', label: 'Stems', defaultColor: SAGE },
    ],
    viewBoxW: 26,
    viewBoxH: 26,
    defaultWidthRatio: 0.22,
    defaultHeightRatio: 0.22,
    paths: [
      {
        colorSlot: 'stem',
        mode: 'stroke',
        strokeOnlyWidth: 1.9,
        strokeLinecap: 'round',
        d: 'M12.8 24.2C12.2 19.2 10 14.8 7.6 11M13 24.2C14.2 19.6 16.4 15.4 18.8 11.8',
      },
      {
        colorSlot: 'stem',
        d: 'M11.6 19.4C8.4 19 6 17.2 4.6 14.8C7.6 14.6 10.4 16 11.8 18.6ZM14 19.6C17.2 19 19.8 17.2 21.4 14.8C18.4 14.6 15.6 16 14 18.6Z',
      },
      {
        colorSlot: 'petal',
        d: 'M4.4 6.6L6.6 5.6L9.4 7.6L8 10.8L5.4 12L3 9.2L4.4 6.6ZM18.4 7.2L21.2 6.8L22.6 9.8L20.4 12.6L17.4 11.4L16.4 8.8L18.4 7.2Z',
      },
    ],
  },
  {
    id: 'fl-orange-cosmos',
    label: 'Tall Cosmos',
    category: 'Flowers',
    defaultColor: TERRACOTTA,
    colorSlots: [
      { id: 'petal', label: 'Petals', defaultColor: TERRACOTTA },
      { id: 'stem', label: 'Stem', defaultColor: OLIVE },
      { id: 'center', label: 'Center', defaultColor: MUSTARD },
    ],
    viewBoxW: 22,
    viewBoxH: 28,
    defaultWidthRatio: 0.18,
    defaultHeightRatio: 0.23,
    paths: [
      {
        colorSlot: 'stem',
        d: 'M10.1 13.6H11.9V21.8C13.6 19.4 16 16.8 18.4 14.8C17.8 19 15.2 23.2 11 26.2C6.8 23.2 4.2 19 3.6 14.8C6 16.8 8.4 19.4 10.1 21.8V13.6Z',
      },
      {
        colorSlot: 'petal',
        d: makeFlowerHead(11, 8, 5.8, 3.6, 8),
      },
      {
        colorSlot: 'center',
        d: makeCircle(11, 8, 1.9),
      },
    ],
  },
  {
    id: 'fl-fan-tulip',
    label: 'Fan Tulip',
    category: 'Flowers',
    defaultColor: MUSTARD,
    colorSlots: [
      { id: 'petal', label: 'Petals', defaultColor: MUSTARD },
      { id: 'stem', label: 'Stem', defaultColor: OLIVE },
    ],
    viewBoxW: 24,
    viewBoxH: 28,
    defaultWidthRatio: 0.2,
    defaultHeightRatio: 0.23,
    paths: [
      {
        colorSlot: 'stem',
        d: 'M11 13.4H13C14.4 18 16 22 17.8 25.8L15.4 26L12 18.8L8.6 26L6.2 25.8C8 22 9.6 18 11 13.4Z',
      },
      {
        colorSlot: 'petal',
        d: 'M9 12.2L4.2 7.2C5.2 5.4 6.8 5.2 8 6.8L7.6 3.6C9 2.4 10.8 2.8 11.4 4.8L12.6 2.8C14.2 2.6 15.6 3.8 15 6L17.4 4.6C18.8 5.2 19 6.8 17.6 8.4L14.2 12.6C12.2 13.2 10.4 13 9 12.2Z',
      },
    ],
  },
  {
    id: 'fl-bent-four',
    label: 'Bent Blossom',
    category: 'Flowers',
    defaultColor: BLUSH,
    colorSlots: [
      { id: 'petal', label: 'Petals', defaultColor: BLUSH },
      { id: 'stem', label: 'Stem', defaultColor: SAGE },
      { id: 'center', label: 'Center', defaultColor: TERRACOTTA },
    ],
    viewBoxW: 22,
    viewBoxH: 26,
    defaultWidthRatio: 0.19,
    defaultHeightRatio: 0.22,
    paths: [
      {
        colorSlot: 'stem',
        mode: 'stroke',
        strokeOnlyWidth: 2.3,
        strokeLinecap: 'round',
        d: 'M13.6 24V11.6C13.6 9.8 12.4 9 11.2 9.4',
      },
      {
        colorSlot: 'stem',
        d: 'M14.2 18.8C17.2 17.4 19 15 19.6 12C16.8 13.2 14.8 15.4 14 18.2Z',
      },
      {
        colorSlot: 'petal',
        d: makeFlowerHead(7.8, 9.6, 5.2, 2.5, 4, Math.PI / 4),
      },
      {
        colorSlot: 'center',
        d: makeCircle(7.8, 9.6, 1.5),
      },
    ],
  },
  {
    id: 'fl-twin-tulips',
    label: 'Twin Tulips',
    category: 'Flowers',
    defaultColor: TERRACOTTA,
    colorSlots: [
      { id: 'petal', label: 'Petals', defaultColor: TERRACOTTA },
      { id: 'stem', label: 'Stems', defaultColor: SAGE },
    ],
    viewBoxW: 26,
    viewBoxH: 26,
    defaultWidthRatio: 0.22,
    defaultHeightRatio: 0.22,
    paths: [
      {
        colorSlot: 'stem',
        d: 'M11.6 24L8.4 11.6H10.6L13 20.6L15.4 11.6H17.6L14.4 24H11.6ZM10.4 22.8C6.8 20.8 4.6 18 3.6 14.4C6.6 15.6 9 17.8 10.6 21ZM15.6 22.8C19.2 20.8 21.4 18 22.4 14.4C19.4 15.6 17 17.8 15.4 21Z',
      },
      {
        colorSlot: 'petal',
        d: 'M5.2 4.6L7.6 6L9.4 4L11.2 6L12.6 4.6C13.2 8.2 11.8 11.6 9.2 11.6C6.4 11.6 4.6 8.2 5.2 4.6ZM13.4 4.6L15.8 6L17.6 4L19.4 6L20.8 4.6C21.4 8.2 20 11.6 17.4 11.6C14.6 11.6 12.8 8.2 13.4 4.6Z',
      },
    ],
  },

  // ── 4. Earthy Botanical Stems (11) ──────────────────────────────────────────
  {
    id: 'fl-bot-daisy',
    label: 'Botanic Daisy',
    category: 'Flowers',
    defaultColor: CLAY,
    colorSlots: [
      { id: 'petal', label: 'Petals', defaultColor: CLAY },
      { id: 'stem', label: 'Leaves', defaultColor: SAGE },
      { id: 'center', label: 'Center', defaultColor: ESPRESSO },
    ],
    viewBoxW: 22,
    viewBoxH: 30,
    defaultWidthRatio: 0.18,
    defaultHeightRatio: 0.24,
    paths: [
      {
        colorSlot: 'stem',
        mode: 'stroke',
        strokeOnlyWidth: 1.25,
        strokeLinecap: 'round',
        d: 'M11 13.4V28',
      },
      {
        colorSlot: 'stem',
        d: 'M10.4 24.4C6.6 22.6 4.2 19.6 3.6 15.6C7 16.4 9.6 19.4 10.6 23.4ZM11.6 24.4C15.4 22.6 17.8 19.6 18.4 15.6C15 16.4 12.4 19.4 11.4 23.4Z',
      },
      {
        colorSlot: 'petal',
        d: makeFlowerHead(11, 7.6, 5.8, 3.2, 6),
      },
      {
        colorSlot: 'center',
        d: makeCircle(11, 7.6, 2),
      },
    ],
  },
  {
    id: 'fl-bot-olive',
    label: 'Olive Frond',
    category: 'Flowers',
    defaultColor: SAGE,
    colorSlots: [
      { id: 'leaf', label: 'Leaves', defaultColor: SAGE },
      { id: 'stem', label: 'Stem', defaultColor: ESPRESSO },
    ],
    viewBoxW: 20,
    viewBoxH: 30,
    defaultWidthRatio: 0.16,
    defaultHeightRatio: 0.24,
    paths: [
      {
        colorSlot: 'stem',
        mode: 'stroke',
        strokeOnlyWidth: 1.2,
        strokeLinecap: 'round',
        d: 'M10 28V3.6',
      },
      {
        colorSlot: 'leaf',
        d: 'M10 2.6C8.6 4 8.6 6.8 10 8.2C11.4 6.8 11.4 4 10 2.6ZM9.2 11.2C6.4 9.6 4.4 9 3 9.8C4 11.8 6.4 13.2 9.2 12.8ZM10.8 11.2C13.6 9.6 15.6 9 17 9.8C16 11.8 13.6 13.2 10.8 12.8ZM9.2 17C6 15.4 3.8 14.8 2.4 15.8C3.6 18 6.2 19.2 9.2 18.6ZM10.8 17C14 15.4 16.2 14.8 17.6 15.8C16.4 18 13.8 19.2 10.8 18.6ZM9.2 22.6C6.4 21.2 4.6 20.6 3.2 21.4C4.2 23.4 6.4 24.6 9.2 24.2ZM10.8 22.6C13.6 21.2 15.4 20.6 16.8 21.4C15.8 23.4 13.6 24.6 10.8 24.2Z',
      },
    ],
  },
  {
    id: 'fl-bot-tulip-leaf',
    label: 'Tulip Sprig',
    category: 'Flowers',
    defaultColor: TERRACOTTA,
    colorSlots: [
      { id: 'petal', label: 'Flower', defaultColor: TERRACOTTA },
      { id: 'stem', label: 'Leaves', defaultColor: CLAY },
    ],
    viewBoxW: 20,
    viewBoxH: 30,
    defaultWidthRatio: 0.16,
    defaultHeightRatio: 0.24,
    paths: [
      {
        colorSlot: 'stem',
        mode: 'stroke',
        strokeOnlyWidth: 1.2,
        strokeLinecap: 'round',
        d: 'M10 10V28',
      },
      {
        colorSlot: 'stem',
        d: 'M9.4 16.2C6.4 14.6 4.4 14.4 3.4 15.8C4.4 17.6 6.8 18.4 9.4 17.6ZM10.6 16.2C13.6 14.6 15.6 14.4 16.6 15.8C15.6 17.6 13.2 18.4 10.6 17.6ZM9.4 22.2C6.4 20.6 4.4 20.4 3.4 21.8C4.4 23.6 6.8 24.4 9.4 23.6ZM10.6 22.2C13.6 20.6 15.6 20.4 16.6 21.8C15.6 23.6 13.2 24.4 10.6 23.6Z',
      },
      {
        colorSlot: 'petal',
        d: 'M6.8 4.4L8.6 5.4L10 3.4L11.4 5.4L13.2 4.4C13.8 7 12.8 10 10 10C7.2 10 6.2 7 6.8 4.4Z',
      },
    ],
  },
  {
    id: 'fl-bot-three-tulip',
    label: 'Triple Tulip',
    category: 'Flowers',
    defaultColor: TERRACOTTA,
    colorSlots: [
      { id: 'petal', label: 'Petals', defaultColor: TERRACOTTA },
      { id: 'stem', label: 'Stems', defaultColor: SAGE },
    ],
    viewBoxW: 24,
    viewBoxH: 30,
    defaultWidthRatio: 0.19,
    defaultHeightRatio: 0.24,
    paths: [
      {
        colorSlot: 'stem',
        mode: 'stroke',
        strokeOnlyWidth: 1.2,
        strokeLinecap: 'round',
        d: 'M12 8.8V28M12 20L6 12.2M12 20L18 12.2',
      },
      {
        colorSlot: 'stem',
        d: 'M11.4 24.4C7.8 22.8 5.2 20 4 16.4C7.4 17.6 10 20.2 11.4 23.8ZM12.6 24.4C16.2 22.8 18.8 20 20 16.4C16.6 17.6 14 20.2 12.6 23.8Z',
      },
      {
        colorSlot: 'petal',
        d: 'M9.2 3.8L10.8 4.8L12 3L13.2 4.8L14.8 3.8C15.4 6.2 14.4 8.8 12 8.8C9.6 8.8 8.6 6.2 9.2 3.8ZM3.4 7.8L4.8 8.6L6 7L7.2 8.6L8.6 7.8C9 10 8.2 12.2 6 12.2C3.8 12.2 3 10 3.4 7.8ZM15.4 7.8L16.8 8.6L18 7L19.2 8.6L20.6 7.8C21 10 20.2 12.2 18 12.2C15.8 12.2 15 10 15.4 7.8Z',
      },
    ],
  },
  {
    id: 'fl-bot-wide-daisy',
    label: 'Meadow Daisy',
    category: 'Flowers',
    defaultColor: MUSTARD,
    colorSlots: [
      { id: 'petal', label: 'Petals', defaultColor: MUSTARD },
      { id: 'stem', label: 'Leaves', defaultColor: SAGE },
      { id: 'center', label: 'Center', defaultColor: ESPRESSO },
    ],
    viewBoxW: 22,
    viewBoxH: 30,
    defaultWidthRatio: 0.18,
    defaultHeightRatio: 0.24,
    paths: [
      {
        colorSlot: 'stem',
        mode: 'stroke',
        strokeOnlyWidth: 1.25,
        strokeLinecap: 'round',
        d: 'M11 13.8V28',
      },
      {
        colorSlot: 'stem',
        d: 'M10.4 24.8C6.6 23 4.2 19.8 3.6 15.6C7 16.4 9.6 19.6 10.6 23.6ZM11.6 24.8C15.4 23 17.8 19.8 18.4 15.6C15 16.4 12.4 19.6 11.4 23.6Z',
      },
      {
        colorSlot: 'petal',
        d: makeFlowerHead(11, 7.8, 6.2, 3.6, 10),
      },
      {
        colorSlot: 'center',
        d: makeCircle(11, 7.8, 2.2),
      },
    ],
  },
  {
    id: 'fl-bot-berries',
    label: 'Polka Berries',
    category: 'Flowers',
    defaultColor: TERRACOTTA,
    colorSlots: [
      { id: 'petal', label: 'Berries', defaultColor: TERRACOTTA },
      { id: 'stem', label: 'Stem', defaultColor: CLAY },
    ],
    viewBoxW: 20,
    viewBoxH: 30,
    defaultWidthRatio: 0.16,
    defaultHeightRatio: 0.24,
    paths: [
      {
        colorSlot: 'stem',
        mode: 'stroke',
        strokeOnlyWidth: 1.15,
        strokeLinecap: 'round',
        d: 'M10 28V6M10 12.4L5.6 9.8M10 13.6L14.4 11M10 18.6L5.2 16M10 19.6L14.8 17.2',
      },
      {
        colorSlot: 'petal',
        d: `${makeCircle(10, 4.8, 2.3)}${makeCircle(4.8, 9.2, 1.8)}${makeCircle(15.2, 10.4, 1.85)}${makeCircle(4.4, 15.6, 1.8)}${makeCircle(15.6, 16.8, 1.75)}${makeCircle(7, 21.8, 1.4)}${makeCircle(13, 21.8, 1.4)}`,
      },
    ],
  },
  {
    id: 'fl-bot-blue-buds',
    label: 'Blue Bud Stem',
    category: 'Flowers',
    defaultColor: DUSTY_BLUE,
    colorSlots: [
      { id: 'petal', label: 'Buds', defaultColor: DUSTY_BLUE },
      { id: 'stem', label: 'Stem', defaultColor: ESPRESSO },
    ],
    viewBoxW: 22,
    viewBoxH: 30,
    defaultWidthRatio: 0.17,
    defaultHeightRatio: 0.24,
    paths: [
      {
        colorSlot: 'stem',
        mode: 'stroke',
        strokeOnlyWidth: 1.15,
        strokeLinecap: 'round',
        d: 'M11 28V6.4M11 12.2L6.6 9.8M11 12.2L15.4 9.8M11 18L6 15.6M11 18L16 15.6M11 23L6.6 20.6M11 23L15.4 20.6',
      },
      {
        colorSlot: 'petal',
        d: 'M11 2.2C9.2 3.2 8.8 5.8 11 7C13.2 5.8 12.8 3.2 11 2.2ZM5 7.4C3.6 8.6 4.2 10.8 6.4 10.8C7.6 9.2 6.8 7.6 5 7.4ZM17 7.4C15.2 7.6 14.4 9.2 15.6 10.8C17.8 10.8 18.4 8.6 17 7.4ZM4.4 13.4C3 14.6 3.6 16.8 5.8 16.8C7 15.2 6.2 13.6 4.4 13.4ZM17.6 13.4C15.8 13.6 15 15.2 16.2 16.8C18.4 16.8 19 14.6 17.6 13.4ZM5 18.6C3.6 19.8 4.2 21.8 6.2 21.8C7.4 20.2 6.6 18.8 5 18.6ZM17 18.6C15.4 18.8 14.6 20.2 15.8 21.8C17.8 21.8 18.4 19.8 17 18.6Z',
      },
    ],
  },
  {
    id: 'fl-bot-marigold',
    label: 'Marigold Pom',
    category: 'Flowers',
    defaultColor: TERRACOTTA,
    colorSlots: [
      { id: 'petal', label: 'Petals', defaultColor: TERRACOTTA },
      { id: 'stem', label: 'Leaves', defaultColor: CLAY },
      { id: 'center', label: 'Seeds', defaultColor: ESPRESSO },
    ],
    viewBoxW: 22,
    viewBoxH: 30,
    defaultWidthRatio: 0.18,
    defaultHeightRatio: 0.24,
    paths: [
      {
        colorSlot: 'stem',
        mode: 'stroke',
        strokeOnlyWidth: 1.35,
        strokeLinecap: 'round',
        d: 'M11 13.6V28',
      },
      {
        colorSlot: 'stem',
        d: 'M10.4 23.6C6.4 21.8 4 19.2 3.4 15.8C6.8 16.4 9.4 18.8 10.6 22.6ZM11.6 23.6C15.6 21.8 18 19.2 18.6 15.8C15.2 16.4 12.6 18.8 11.4 22.6Z',
      },
      {
        colorSlot: 'petal',
        d: makeFlowerHead(11, 8, 5.8, 4.4, 14),
      },
      {
        colorSlot: 'center',
        d: `${makeCircle(8.8, 7, 0.55)}${makeCircle(13.2, 6.8, 0.55)}${makeCircle(11, 9.2, 0.55)}${makeCircle(9.6, 10.6, 0.5)}${makeCircle(12.6, 9.8, 0.5)}`,
      },
    ],
  },
  {
    id: 'fl-bot-heart-buds',
    label: 'Heart Buds',
    category: 'Flowers',
    defaultColor: DUSTY_BLUE,
    colorSlots: [
      { id: 'petal', label: 'Buds', defaultColor: DUSTY_BLUE },
      { id: 'stem', label: 'Leaves', defaultColor: SAGE },
    ],
    viewBoxW: 24,
    viewBoxH: 30,
    defaultWidthRatio: 0.19,
    defaultHeightRatio: 0.24,
    paths: [
      {
        colorSlot: 'stem',
        mode: 'stroke',
        strokeOnlyWidth: 1.2,
        strokeLinecap: 'round',
        d: 'M12 10.4V28M12 20.4L6.8 14M12 20.4L17.2 14',
      },
      {
        colorSlot: 'stem',
        d: 'M11.4 24.4C7.8 23.2 5.4 21 4.2 18C7.6 18.6 10 20.8 11.4 23.8ZM12.6 24.4C16.2 23.2 18.6 21 19.8 18C16.4 18.6 14 20.8 12.6 23.8Z',
      },
      {
        colorSlot: 'petal',
        d: 'M12 10.6C9.6 8.6 9.4 5.2 11 4.4C11.6 4.1 12 4.8 12 5.2C12 4.8 12.4 4.1 13 4.4C14.6 5.2 14.4 8.6 12 10.6ZM6.6 14.2C4 12.6 3 9.4 4.4 8.2C5.2 7.6 5.8 8.2 6.2 8.8C6.6 8.2 7.4 7.8 8 8.4C9.2 9.8 8.4 12.8 6.6 14.2ZM17.4 14.2C15.6 12.8 14.8 9.8 16 8.4C16.6 7.8 17.4 8.2 17.8 8.8C18.2 8.2 18.8 7.6 19.6 8.2C21 9.4 20 12.6 17.4 14.2Z',
      },
    ],
  },
  {
    id: 'fl-bot-sunflower-buds',
    label: 'Sun & Buds',
    category: 'Flowers',
    defaultColor: MUSTARD,
    colorSlots: [
      { id: 'petal', label: 'Petals', defaultColor: MUSTARD },
      { id: 'stem', label: 'Leaves', defaultColor: OLIVE },
      { id: 'center', label: 'Buds & Center', defaultColor: TERRACOTTA },
    ],
    viewBoxW: 24,
    viewBoxH: 30,
    defaultWidthRatio: 0.19,
    defaultHeightRatio: 0.24,
    paths: [
      {
        colorSlot: 'stem',
        mode: 'stroke',
        strokeOnlyWidth: 1.2,
        strokeLinecap: 'round',
        d: 'M12 12.8V28M12 18.6L6.6 14.2M12 18.6L17.4 14.2',
      },
      {
        colorSlot: 'stem',
        d: 'M11.4 24.4C7.8 23 5.4 20.6 4.4 17.6C7.6 18.2 10 20.6 11.4 23.8ZM12.6 24.4C16.2 23 18.6 20.6 19.6 17.6C16.4 18.2 14 20.6 12.6 23.8Z',
      },
      {
        colorSlot: 'petal',
        d: makeFlowerHead(12, 7.6, 5.4, 2.4, 9),
      },
      {
        colorSlot: 'center',
        d: `${makeCircle(12, 7.6, 1.85)}${makeCircle(5.6, 13.4, 2.2)}${makeCircle(18.4, 13.4, 2.2)}`,
      },
    ],
  },
  {
    id: 'fl-bot-branch',
    label: 'Botanic Twig',
    category: 'Flowers',
    defaultColor: BLUSH,
    colorSlots: [
      { id: 'petal', label: 'Buds', defaultColor: CLAY },
      { id: 'stem', label: 'Twig', defaultColor: ESPRESSO },
    ],
    viewBoxW: 22,
    viewBoxH: 30,
    defaultWidthRatio: 0.17,
    defaultHeightRatio: 0.24,
    paths: [
      {
        colorSlot: 'stem',
        mode: 'stroke',
        strokeOnlyWidth: 1.2,
        strokeLinecap: 'round',
        d: 'M11 28V4.6M11 10.6L6.6 7.8M11 15L15.8 12.2M11 19.6L6.2 16.8M11 23L15.6 20.2',
      },
      {
        colorSlot: 'petal',
        d: `${makeCircle(11, 3.6, 1.9)}${makeCircle(5.6, 7.2, 1.6)}${makeCircle(16.8, 11.6, 1.7)}${makeCircle(5.2, 16.2, 1.7)}${makeCircle(16.6, 19.6, 1.6)}`,
      },
    ],
  },

  // ── 5. Bold Abstract Groovy Florals (10) ────────────────────────────────────
  {
    id: 'fl-abs-curve',
    label: 'Groovy Daisy',
    category: 'Flowers',
    defaultColor: TERRACOTTA,
    colorSlots: [
      { id: 'petal', label: 'Petals', defaultColor: TERRACOTTA },
      { id: 'stem', label: 'Stem', defaultColor: SAGE },
      { id: 'center', label: 'Center', defaultColor: MUSTARD },
    ],
    viewBoxW: 24,
    viewBoxH: 28,
    defaultWidthRatio: 0.2,
    defaultHeightRatio: 0.23,
    paths: [
      {
        colorSlot: 'stem',
        mode: 'stroke',
        strokeOnlyWidth: 2.2,
        strokeLinecap: 'round',
        d: 'M10 14C10 18.6 10.8 22.6 12.6 25.8',
      },
      {
        colorSlot: 'stem',
        d: 'M10.8 19.6C12.8 16.2 16.8 14.8 19.8 16C18.6 19.6 14.6 21.2 10.8 19.6Z',
      },
      {
        colorSlot: 'petal',
        d: makeFlowerHead(9.4, 8.2, 6, 3.4, 8),
      },
      {
        colorSlot: 'center',
        d: makeCircle(9.4, 8.2, 1.9),
      },
    ],
  },
  {
    id: 'fl-abs-tulip',
    label: 'Chunky Tulip',
    category: 'Flowers',
    defaultColor: DUSTY_LILAC,
    colorSlots: [
      { id: 'petal', label: 'Petals', defaultColor: DUSTY_LILAC },
      { id: 'stem', label: 'Stem', defaultColor: DUSTY_BLUE },
    ],
    viewBoxW: 24,
    viewBoxH: 28,
    defaultWidthRatio: 0.2,
    defaultHeightRatio: 0.23,
    paths: [
      {
        colorSlot: 'stem',
        mode: 'stroke',
        strokeOnlyWidth: 2.3,
        strokeLinecap: 'round',
        d: 'M12 14C10.8 18.8 10.4 22.4 10.8 25.6M10.8 23.6L5.6 18.2M10.8 23.6L18.4 19.6',
      },
      {
        colorSlot: 'petal',
        d: 'M6 4.2C7.4 3.4 9 4.2 10 5.6C11 3.6 13 3.6 14 5.6C15 4.2 16.6 3.4 18 4.2C19.6 8.2 18 14.2 12 14.2C6 14.2 4.4 8.2 6 4.2Z',
      },
    ],
  },
  {
    id: 'fl-abs-curl',
    label: 'Curly Stem',
    category: 'Flowers',
    defaultColor: BLUSH,
    colorSlots: [
      { id: 'petal', label: 'Petals', defaultColor: BLUSH },
      { id: 'stem', label: 'Stem', defaultColor: SAGE },
      { id: 'center', label: 'Center', defaultColor: TERRACOTTA },
    ],
    viewBoxW: 24,
    viewBoxH: 28,
    defaultWidthRatio: 0.2,
    defaultHeightRatio: 0.23,
    paths: [
      {
        colorSlot: 'stem',
        mode: 'stroke',
        strokeOnlyWidth: 2.2,
        strokeLinecap: 'round',
        d: 'M11.6 14.4C7.2 16.4 5.4 20.6 7.4 23.4C9.4 26.2 14.6 26.2 17.8 23.4',
      },
      {
        colorSlot: 'petal',
        d: makeFlowerHead(13.6, 8.6, 6.8, 3.8, 5),
      },
      {
        colorSlot: 'center',
        d: makeCircle(13.6, 8.6, 2.3),
      },
    ],
  },
  {
    id: 'fl-abs-cloudleaf',
    label: 'Cloud Leaf',
    category: 'Flowers',
    defaultColor: TERRACOTTA,
    colorSlots: [
      { id: 'petal', label: 'Petals', defaultColor: TERRACOTTA },
      { id: 'stem', label: 'Stem', defaultColor: SAGE },
      { id: 'center', label: 'Center', defaultColor: CREAM },
    ],
    viewBoxW: 24,
    viewBoxH: 28,
    defaultWidthRatio: 0.2,
    defaultHeightRatio: 0.23,
    paths: [
      {
        colorSlot: 'stem',
        d: 'M10.8 14.6H13.2V26H10.8V14.6ZM6.6 18.8C4.4 18.8 3.6 20.6 4.6 22C6 23.6 8.8 23.4 10.8 22.4V19.6C9.4 18.8 8 18.8 6.6 18.8ZM17.4 18.8C16 18.8 14.6 18.8 13.2 19.6V22.4C15.2 23.4 18 23.6 19.4 22C20.4 20.6 19.6 18.8 17.4 18.8Z',
      },
      {
        colorSlot: 'petal',
        d: makeFlowerHead(12, 8.4, 6.4, 3.6, 6),
      },
      {
        colorSlot: 'center',
        d: makeCircle(12, 8.4, 2),
      },
    ],
  },
  {
    id: 'fl-abs-vleaf',
    label: 'V-Leaf Bloom',
    category: 'Flowers',
    defaultColor: DUSTY_LILAC,
    colorSlots: [
      { id: 'petal', label: 'Petals', defaultColor: DUSTY_LILAC },
      { id: 'stem', label: 'Stem', defaultColor: OLIVE },
      { id: 'center', label: 'Center', defaultColor: TERRACOTTA },
    ],
    viewBoxW: 24,
    viewBoxH: 28,
    defaultWidthRatio: 0.2,
    defaultHeightRatio: 0.23,
    paths: [
      {
        colorSlot: 'stem',
        d: 'M10.8 14.6H13.2V20.6C15.2 19.2 17.6 18.4 20.2 18.6C19.2 22.4 15.8 24.4 12 24.6C8.2 24.4 4.8 22.4 3.8 18.6C6.4 18.4 8.8 19.2 10.8 20.6V14.6ZM10.8 22H13.2V26H10.8V22Z',
      },
      {
        colorSlot: 'petal',
        d: makeFlowerHead(12, 8.6, 6.2, 3.4, 6),
      },
      {
        colorSlot: 'center',
        d: makeCircle(12, 8.6, 2),
      },
    ],
  },
  {
    id: 'fl-abs-triple',
    label: 'Triple Pop',
    category: 'Flowers',
    defaultColor: BLUSH,
    colorSlots: [
      { id: 'petal', label: 'Blossoms', defaultColor: DUSTY_LILAC },
      { id: 'stem', label: 'Stems', defaultColor: TERRACOTTA },
      { id: 'center', label: 'Centers', defaultColor: CREAM },
    ],
    viewBoxW: 24,
    viewBoxH: 28,
    defaultWidthRatio: 0.2,
    defaultHeightRatio: 0.23,
    paths: [
      {
        colorSlot: 'stem',
        mode: 'stroke',
        strokeOnlyWidth: 2,
        strokeLinecap: 'round',
        d: 'M12.2 25.8C12 20 12 15.2 12 9.8M12 19.2C9.2 17.4 7.4 15.8 6 13.6M12.2 21C14.8 19.8 16.4 18.6 17.4 16.8',
      },
      {
        colorSlot: 'petal',
        d: `${makeCircle(12, 6.4, 3.4)}${makeCircle(5.4, 10.6, 3.2)}${makeCircle(18.4, 13.6, 3.4)}`,
      },
      {
        colorSlot: 'center',
        d: `${makeCircle(12, 6.4, 1.1)}${makeCircle(5.4, 10.6, 1.1)}${makeCircle(18.4, 13.6, 1.1)}`,
      },
    ],
  },
  {
    id: 'fl-abs-swirl',
    label: 'Swirl Bloom',
    category: 'Flowers',
    defaultColor: DUSTY_BLUE,
    colorSlots: [
      { id: 'petal', label: 'Petals', defaultColor: DUSTY_BLUE },
      { id: 'stem', label: 'Stem', defaultColor: SOFT_BLUE },
      { id: 'center', label: 'Center', defaultColor: MUSTARD },
    ],
    viewBoxW: 24,
    viewBoxH: 28,
    defaultWidthRatio: 0.2,
    defaultHeightRatio: 0.23,
    paths: [
      {
        colorSlot: 'stem',
        mode: 'stroke',
        strokeOnlyWidth: 2,
        strokeLinecap: 'round',
        d: 'M11.6 12.6C13.6 16.2 12.2 20 8.8 19.8C6 19.6 5.2 22.8 7.8 24.4C11.4 26.6 17.2 22 18.8 14.6',
      },
      {
        colorSlot: 'petal',
        d: makeFlowerHead(10, 7.6, 5.4, 2.8, 6),
      },
      {
        colorSlot: 'center',
        d: makeCircle(10, 7.6, 1.5),
      },
    ],
  },
  {
    id: 'fl-abs-wavy',
    label: 'Wavy Stem',
    category: 'Flowers',
    defaultColor: DUSTY_LILAC,
    colorSlots: [
      { id: 'petal', label: 'Petals', defaultColor: DUSTY_LILAC },
      { id: 'stem', label: 'Stem', defaultColor: SAGE },
      { id: 'center', label: 'Center', defaultColor: DUSTY_BLUE },
    ],
    viewBoxW: 22,
    viewBoxH: 28,
    defaultWidthRatio: 0.18,
    defaultHeightRatio: 0.23,
    paths: [
      {
        colorSlot: 'stem',
        mode: 'stroke',
        strokeOnlyWidth: 2.2,
        strokeLinecap: 'round',
        d: 'M11 14C14.4 16.8 8 20 11.4 23C12.8 24.2 12.4 25.4 11.4 26.2',
      },
      {
        colorSlot: 'petal',
        d: makeFlowerHead(11, 8.2, 6, 3.2, 9),
      },
      {
        colorSlot: 'center',
        d: makeCircle(11, 8.2, 2.1),
      },
    ],
  },
  {
    id: 'fl-abs-loop',
    label: 'Loop Droop',
    category: 'Flowers',
    defaultColor: BLUSH,
    colorSlots: [
      { id: 'petal', label: 'Petals', defaultColor: BLUSH },
      { id: 'stem', label: 'Stem', defaultColor: SAGE },
      { id: 'center', label: 'Center', defaultColor: DUSTY_BLUE },
    ],
    viewBoxW: 24,
    viewBoxH: 28,
    defaultWidthRatio: 0.2,
    defaultHeightRatio: 0.23,
    paths: [
      {
        colorSlot: 'stem',
        mode: 'stroke',
        strokeOnlyWidth: 2.1,
        strokeLinecap: 'round',
        d: 'M8.4 26V8.6C8.4 3.4 15.8 3.4 16.8 8.8M8.4 18.6H3.8M8.4 18.6C10.8 16.2 12 15.4 13.8 15',
      },
      {
        colorSlot: 'petal',
        d: makeFlowerHead(16.8, 12.6, 5.2, 2.8, 7),
      },
      {
        colorSlot: 'center',
        d: makeCircle(16.8, 12.6, 1.6),
      },
    ],
  },
  {
    id: 'fl-abs-cup',
    label: 'Cup Flower',
    category: 'Flowers',
    defaultColor: BLUSH,
    colorSlots: [
      { id: 'petal', label: 'Petals', defaultColor: BLUSH },
      { id: 'center', label: 'Cup', defaultColor: DUSTY_BLUE },
      { id: 'stem', label: 'Stem', defaultColor: TERRACOTTA },
    ],
    viewBoxW: 24,
    viewBoxH: 28,
    defaultWidthRatio: 0.2,
    defaultHeightRatio: 0.23,
    paths: [
      {
        colorSlot: 'stem',
        mode: 'stroke',
        strokeOnlyWidth: 2.2,
        strokeLinecap: 'round',
        d: 'M12 13.2V21.2C12 24.4 9.2 25.8 6.2 25M12 18.2H7.6M12 18.2H16.4',
      },
      {
        colorSlot: 'center',
        d: 'M8 10.8C9.2 13.6 14.8 13.6 16 10.8H8Z',
      },
      {
        colorSlot: 'petal',
        d: 'M6 4.8C7.6 3.2 10 3 12 4.2C14 3 16.4 3.2 18 4.8C19.8 6.8 18.8 10.6 12 11.4C5.2 10.6 4.2 6.8 6 4.8Z',
      },
    ],
  },
];
