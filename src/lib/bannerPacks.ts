import type { VectorIconDef } from './vectorIcons';

// Default crisp two-tone contrast readable on dark Obsidian canvas
const FRONT = '#ECE8DE';
const FOLD = '#7E887B';

export const BANNER_RIBBON_SWATCHES = [
  '#ECE8DE', // Parchment
  '#F5F2EB', // Ivory
  '#2F3530', // Charcoal
  '#4E634D', // Forest
  '#7E887B', // Sage Stone
  '#6B8BA4', // Dusty Blue
  '#2E435A', // Navy
  '#C9A255', // Antique Gold
  '#D8A84E', // Mustard
  '#C86D51', // Terracotta
  '#8E3B46', // Burgundy
  '#6B4E6E', // Plum
];

/** Build a smooth scalloped circular seal path */
function makeScallopSeal(
  cx: number,
  cy: number,
  rOuter: number,
  rInner: number,
  lobes: number,
): string {
  const step = (Math.PI * 2) / lobes;
  const pts: string[] = [];
  for (let i = 0; i < lobes; i++) {
    const a0 = -Math.PI / 2 + i * step;
    const aMid = a0 + step / 2;
    const a1 = a0 + step;
    const x0 = (cx + Math.cos(a0) * rInner).toFixed(2);
    const y0 = (cy + Math.sin(a0) * rInner).toFixed(2);
    const cpR = rOuter * 1.07;
    const cpx = (cx + Math.cos(aMid) * cpR).toFixed(2);
    const cpy = (cy + Math.sin(aMid) * cpR).toFixed(2);
    const x1 = (cx + Math.cos(a1) * rInner).toFixed(2);
    const y1 = (cy + Math.sin(a1) * rInner).toFixed(2);
    if (i === 0) pts.push(`M${x0} ${y0}`);
    pts.push(`Q${cpx} ${cpy} ${x1} ${y1}`);
  }
  return pts.join(' ') + ' Z';
}

/** Build a crisp sharp starburst / polygon-star seal path */
function makeStarSeal(
  cx: number,
  cy: number,
  rOuter: number,
  rInner: number,
  points: number,
): string {
  const step = Math.PI / points;
  const pts: string[] = [];
  for (let i = 0; i < points * 2; i++) {
    const a = -Math.PI / 2 + i * step;
    const r = i % 2 === 0 ? rOuter : rInner;
    const x = (cx + Math.cos(a) * r).toFixed(2);
    const y = (cy + Math.sin(a) * r).toFixed(2);
    pts.push(`${i === 0 ? 'M' : 'L'}${x} ${y}`);
  }
  return pts.join(' ') + ' Z';
}

/** Build a clean regular polygon path */
function makePolygon(
  cx: number,
  cy: number,
  r: number,
  sides: number,
  offset = -Math.PI / 2,
): string {
  const step = (Math.PI * 2) / sides;
  const pts: string[] = [];
  for (let i = 0; i < sides; i++) {
    const a = offset + i * step;
    const x = (cx + Math.cos(a) * r).toFixed(2);
    const y = (cy + Math.sin(a) * r).toFixed(2);
    pts.push(`${i === 0 ? 'M' : 'L'}${x} ${y}`);
  }
  return pts.join(' ') + ' Z';
}

/** Build a circle SVG path (two arcs) */
function makeCircle(cx: number, cy: number, r: number): string {
  return `M${(cx - r).toFixed(2)} ${cy.toFixed(2)} A${r.toFixed(2)} ${r.toFixed(2)} 0 1 0 ${(cx + r).toFixed(2)} ${cy.toFixed(2)} A${r.toFixed(2)} ${r.toFixed(2)} 0 1 0 ${(cx - r).toFixed(2)} ${cy.toFixed(2)} Z`;
}

/** Helper to create a 2-slot banner/ribbon definition */
function twoTone(
  id: string,
  label: string,
  viewBoxW: number,
  viewBoxH: number,
  slotA: { id: string; label: string; defaultColor?: string },
  slotB: { id: string; label: string; defaultColor?: string },
  paths: VectorIconDef['paths'],
  ratioW: number,
  ratioH: number,
): VectorIconDef {
  return {
    id,
    label,
    category: 'Banners',
    defaultColor: slotA.defaultColor ?? FRONT,
    colorSlots: [
      { id: slotA.id, label: slotA.label, defaultColor: slotA.defaultColor ?? FRONT },
      { id: slotB.id, label: slotB.label, defaultColor: slotB.defaultColor ?? FOLD },
    ],
    viewBoxW,
    viewBoxH,
    defaultWidthRatio: ratioW,
    defaultHeightRatio: ratioH,
    paths,
  };
}

export const BANNER_PACK_ICONS: VectorIconDef[] = [
  // =========================================================================
  // 1. 3D FOLDED RIBBONS & GEOMETRIC BANNERS (12)
  // =========================================================================
  twoTone(
    'bn-3d-scroll-wave',
    'Scroll Wave 3D',
    120,
    50,
    { id: 'front', label: 'Front' },
    { id: 'fold', label: 'Fold' },
    [
      // Back left curled tail
      { d: 'M12 10 L28 10 L24 22 L4 22 L11 16 Z', colorSlot: 'fold' },
      // Left inner fold shadow
      { d: 'M15 22 L28 22 L24 14 L15 14 Z', colorSlot: 'fold' },
      // Right tucked back tail
      { d: 'M90 30 L114 30 L106 38 L113 44 L86 44 Z', colorSlot: 'fold' },
      // Right crease triangle
      { d: 'M86 30 L98 30 L86 44 Z', colorSlot: 'fold' },
      // Main flowing front ribbon body
      {
        d: 'M15 16 C35 28 70 6 106 16 C110 20 110 30 104 34 C72 24 38 46 15 36 C11 32 11 21 15 16 Z',
        colorSlot: 'front',
      },
    ],
    0.42,
    0.175,
  ),
  twoTone(
    'bn-3d-arch-twin',
    'Arch Twin 3D',
    120,
    50,
    { id: 'front', label: 'Front' },
    { id: 'fold', label: 'Fold' },
    [
      // Left back swallowtail
      { d: 'M4 27 L29 24 L31 40 L4 44 L14 35 Z', colorSlot: 'fold' },
      // Right back swallowtail
      { d: 'M116 27 L91 24 L89 40 L116 44 L106 35 Z', colorSlot: 'fold' },
      // Left tuck shadow
      { d: 'M20 26 L34 26 L31 40 L20 35 Z', colorSlot: 'fold' },
      // Right tuck shadow
      { d: 'M100 26 L86 26 L89 40 L100 35 Z', colorSlot: 'fold' },
      // Main arched front banner
      {
        d: 'M22 14 C46 5 74 5 98 14 L94 34 C72 26 48 26 26 34 Z',
        colorSlot: 'front',
      },
    ],
    0.42,
    0.175,
  ),
  twoTone(
    'bn-3d-dip-twin',
    'Dip Twin 3D',
    120,
    50,
    { id: 'front', label: 'Front' },
    { id: 'fold', label: 'Fold' },
    [
      // Left back swallowtail
      { d: 'M4 12 L31 15 L29 31 L4 28 L13 20 Z', colorSlot: 'fold' },
      // Right back swallowtail
      { d: 'M116 12 L89 15 L91 31 L116 28 L107 20 Z', colorSlot: 'fold' },
      // Main dipped front banner
      {
        d: 'M25 14 C48 26 72 26 95 14 L99 35 C74 47 46 47 21 35 Z',
        colorSlot: 'front',
      },
      // Inner lip crease highlights
      {
        d: 'M23 29 L31 31 L27 36 Z M97 29 L89 31 L93 36 Z',
        colorSlot: 'fold',
      },
    ],
    0.42,
    0.175,
  ),
  twoTone(
    'bn-3d-sweep-up',
    'Sweep Up 3D',
    120,
    50,
    { id: 'front', label: 'Front' },
    { id: 'fold', label: 'Fold' },
    [
      // Left back tail
      { d: 'M6 16 L32 16 L30 34 L6 34 L15 25 Z', colorSlot: 'fold' },
      // Right upper tail
      { d: 'M86 14 L116 12 L106 23 L116 32 L88 32 Z', colorSlot: 'fold' },
      // Main front flowing sweep
      {
        d: 'M22 18 C46 28 68 8 98 10 L96 31 C68 30 46 48 20 39 Z',
        colorSlot: 'front',
      },
    ],
    0.42,
    0.175,
  ),
  twoTone(
    'bn-3d-sweep-big',
    'Grand Scroll 3D',
    120,
    54,
    { id: 'front', label: 'Front' },
    { id: 'fold', label: 'Fold' },
    [
      // Left back lower swallowtail
      { d: 'M4 22 L34 22 L32 42 L4 44 L14 33 Z', colorSlot: 'fold' },
      // Right lower back swallowtail
      { d: 'M86 24 L116 26 L106 36 L116 46 L84 44 Z', colorSlot: 'fold' },
      // Center raised bold arch
      {
        d: 'M20 19 C45 6 75 6 100 18 L97 41 C73 30 47 30 23 41 Z',
        colorSlot: 'front',
      },
      // Subtle fold notch markers
      {
        d: 'M23 41 L32 34 L32 42 Z M97 41 L88 34 L88 42 Z',
        colorSlot: 'fold',
      },
    ],
    0.42,
    0.19,
  ),
  twoTone(
    'bn-geo-step-right',
    'Folded Step Right',
    120,
    46,
    { id: 'front', label: 'Front' },
    { id: 'fold', label: 'Fold' },
    [
      // Left upper back tail
      { d: 'M6 7 L34 7 L34 24 L6 24 L15 15.5 Z', colorSlot: 'fold' },
      // Right lower back corner fold
      { d: 'M98 30 L108 30 L98 41 Z', colorSlot: 'fold' },
      // Main crisp rectangle plate
      { d: 'M18 14 L106 14 L106 32 L18 32 Z', colorSlot: 'front' },
      // Top-left triangle fold shadow
      { d: 'M18 14 L30 7 L30 14 Z', colorSlot: 'fold' },
    ],
    0.42,
    0.16,
  ),
  twoTone(
    'bn-geo-classic-wrap',
    'Classic Wrap',
    120,
    48,
    { id: 'front', label: 'Front' },
    { id: 'fold', label: 'Fold' },
    [
      // Left lower swallowtail
      { d: 'M6 21 L32 21 L32 40 L6 40 L16 30.5 Z', colorSlot: 'fold' },
      // Right lower swallowtail
      { d: 'M114 21 L88 21 L88 40 L114 40 L104 30.5 Z', colorSlot: 'fold' },
      // Left tuck triangle
      { d: 'M20 31 L32 31 L32 40 Z', colorSlot: 'fold' },
      // Right tuck triangle
      { d: 'M100 31 L88 31 L88 40 Z', colorSlot: 'fold' },
      // Main flat front banner
      { d: 'M18 9 L102 9 L102 31 L18 31 Z', colorSlot: 'front' },
    ],
    0.42,
    0.17,
  ),
  twoTone(
    'bn-geo-tall-plaque',
    'Tall Wrap Crest',
    120,
    54,
    { id: 'front', label: 'Front' },
    { id: 'fold', label: 'Fold' },
    [
      // Left lower wing
      { d: 'M10 24 L42 24 L42 46 L10 46 L20 35 Z', colorSlot: 'fold' },
      // Right lower wing
      { d: 'M110 24 L78 24 L78 46 L110 46 L100 35 Z', colorSlot: 'fold' },
      // Main tall center banner
      { d: 'M26 7 L94 7 L94 37 L26 37 Z', colorSlot: 'front' },
      // Tuck shadows
      { d: 'M26 37 L42 37 L42 46 Z M94 37 L78 37 L78 46 Z', colorSlot: 'fold' },
    ],
    0.4,
    0.18,
  ),
  twoTone(
    'bn-geo-offset-drop',
    'Offset Drop Banner',
    120,
    48,
    { id: 'front', label: 'Front' },
    { id: 'fold', label: 'Fold' },
    [
      // Left upper back tail
      { d: 'M6 7 L34 7 L34 26 L6 26 L16 16.5 Z', colorSlot: 'fold' },
      // Right lower back tail
      { d: 'M86 22 L114 22 L104 31.5 L114 41 L86 41 Z', colorSlot: 'fold' },
      // Main center rectangle
      { d: 'M18 14 L102 14 L102 34 L18 34 Z', colorSlot: 'front' },
      // Left/right inner triangles
      { d: 'M18 14 L34 7 L34 14 Z M102 34 L86 41 L86 34 Z', colorSlot: 'fold' },
    ],
    0.42,
    0.17,
  ),
  twoTone(
    'bn-geo-tilt-ribbon',
    'Perspective Fold',
    120,
    52,
    { id: 'front', label: 'Front' },
    { id: 'fold', label: 'Fold' },
    [
      // Left angled back wing
      { d: 'M8 10 L39 10 L46 31 L16 31 L20 20.5 Z', colorSlot: 'fold' },
      // Right angled lower wing
      { d: 'M74 29 L110 24 L101 36 L112 45 L76 46 Z', colorSlot: 'fold' },
      // Main skewed front face
      {
        d: 'M24 20 L98 12 L92 38 C70 43 48 45 30 43 Z',
        colorSlot: 'front',
      },
    ],
    0.42,
    0.18,
  ),
  twoTone(
    'bn-geo-double-crest',
    'Stepped Wing Banner',
    120,
    48,
    { id: 'front', label: 'Front' },
    { id: 'fold', label: 'Fold' },
    [
      // Top back wing band
      { d: 'M6 9 L114 9 L104 20 L114 31 L6 31 L16 20 Z', colorSlot: 'fold' },
      // Raised center crest face
      { d: 'M26 15 L94 15 L94 39 L26 39 Z', colorSlot: 'front' },
      // Lower shadow accent bar
      { d: 'M26 36 L94 36 L94 39 L26 39 Z', colorSlot: 'fold' },
    ],
    0.42,
    0.17,
  ),
  twoTone(
    'bn-geo-corner-flag',
    'Folded Corner Box',
    120,
    50,
    { id: 'front', label: 'Front' },
    { id: 'fold', label: 'Fold' },
    [
      // Lower right hanging tail tab
      { d: 'M98 34 L108 34 L98 46 Z', colorSlot: 'fold' },
      // Main slightly slanted speech banner
      { d: 'M12 10 L108 10 L108 36 L20 36 Z', colorSlot: 'front' },
      // Inner subtle top accent stripe
      { d: 'M22 15 L102 15 L102 17 L22 17 Z', colorSlot: 'fold' },
    ],
    0.4,
    0.17,
  ),

  // =========================================================================
  // 2. 2D FLAT, CURVED, WAVY & VERTICAL RIBBONS (16)
  // =========================================================================
  twoTone(
    'bn-2d-flat-notch',
    'Flat Swallowtail',
    120,
    34,
    { id: 'ribbon', label: 'Ribbon' },
    { id: 'trim', label: 'Trim' },
    [
      { d: 'M6 6 L114 6 L104 17 L114 28 L6 28 L16 17 Z', colorSlot: 'ribbon' },
      { d: 'M19 10 L101 10 L101 11.6 L19 11.6 Z M19 22.4 L101 22.4 L101 24 L19 24 Z', colorSlot: 'trim' },
    ],
    0.44,
    0.125,
  ),
  twoTone(
    'bn-2d-flat-single',
    'Single Notch Right',
    120,
    34,
    { id: 'ribbon', label: 'Ribbon' },
    { id: 'trim', label: 'Trim' },
    [
      { d: 'M8 6 L114 6 L103 17 L114 28 L8 28 Z', colorSlot: 'ribbon' },
      { d: 'M12 6 L17 6 L17 28 L12 28 Z', colorSlot: 'trim' },
    ],
    0.44,
    0.125,
  ),
  twoTone(
    'bn-2d-flat-zig',
    'Flat Serrated',
    120,
    34,
    { id: 'ribbon', label: 'Ribbon' },
    { id: 'trim', label: 'Trim' },
    [
      {
        d: 'M8 6 L112 6 L108 10.4 L112 14.8 L108 19.2 L112 23.6 L108 28 L8 28 L12 23.6 L8 19.2 L12 14.8 L8 10.4 Z',
        colorSlot: 'ribbon',
      },
      { d: 'M16 10 L104 10 L104 11.6 L16 11.6 Z M16 22.4 L104 22.4 L104 24 L16 24 Z', colorSlot: 'trim' },
    ],
    0.44,
    0.125,
  ),
  twoTone(
    'bn-2d-flat-scallop',
    'Flat Scallop End',
    120,
    34,
    { id: 'ribbon', label: 'Ribbon' },
    { id: 'trim', label: 'Trim' },
    [
      {
        d: 'M10 6 L110 6 C115 6 115 11.5 110 11.5 C115 11.5 115 17 110 17 C115 17 115 22.5 110 22.5 C115 22.5 115 28 110 28 L10 28 C5 28 5 22.5 10 22.5 C5 22.5 5 17 10 17 C5 17 5 11.5 10 11.5 C5 11.5 5 6 10 6 Z',
        colorSlot: 'ribbon',
      },
      { d: 'M16 10 L104 10 L104 11.6 L16 11.6 Z M16 22.4 L104 22.4 L104 24 L16 24 Z', colorSlot: 'trim' },
    ],
    0.44,
    0.125,
  ),
  twoTone(
    'bn-2d-flat-slant',
    'Tilted Ribbon',
    120,
    38,
    { id: 'ribbon', label: 'Ribbon' },
    { id: 'trim', label: 'Trim' },
    [
      { d: 'M6 15 L112 5 L103 16 L114 25 L8 35 L16 24 Z', colorSlot: 'ribbon' },
      { d: 'M19 17.6 L99 10 L99.4 11.6 L19.4 19.2 Z M18.6 29.8 L99.2 22.1 L99.6 23.7 L19 31.4 Z', colorSlot: 'trim' },
    ],
    0.44,
    0.14,
  ),
  twoTone(
    'bn-2d-arch-up',
    'Arch Up Ribbon',
    120,
    40,
    { id: 'ribbon', label: 'Ribbon' },
    { id: 'trim', label: 'Trim' },
    [
      {
        d: 'M4 22 C40 6 80 6 116 22 L106 27 L113 36 C80 21 40 21 7 36 L14 27 Z',
        colorSlot: 'ribbon',
      },
      {
        d: 'M16 22 C44 10.5 76 10.5 104 22',
        mode: 'stroke',
        strokeOnlyWidth: 1.8,
        colorSlot: 'trim',
      },
    ],
    0.44,
    0.145,
  ),
  twoTone(
    'bn-2d-arch-deep',
    'Deep Arch Ribbon',
    120,
    44,
    { id: 'ribbon', label: 'Ribbon' },
    { id: 'trim', label: 'Trim' },
    [
      {
        d: 'M6 27 C34 2 86 2 114 27 L105 31 L111 40 C85 18 35 18 9 40 L15 31 Z',
        colorSlot: 'ribbon',
      },
      {
        d: 'M18 26 C40 9 80 9 102 26',
        mode: 'stroke',
        strokeOnlyWidth: 1.8,
        colorSlot: 'trim',
      },
    ],
    0.44,
    0.16,
  ),
  twoTone(
    'bn-2d-arch-flatend',
    'Flat-End Arch',
    120,
    38,
    { id: 'ribbon', label: 'Ribbon' },
    { id: 'trim', label: 'Trim' },
    [
      {
        d: 'M6 19 C42 4 78 4 114 19 L110 34 C76 20 44 20 10 34 Z',
        colorSlot: 'ribbon',
      },
      {
        d: 'M12 22 C43 10 77 10 108 22 M14 28 C44 16 76 16 106 28',
        mode: 'stroke',
        strokeOnlyWidth: 1.4,
        colorSlot: 'trim',
      },
    ],
    0.44,
    0.14,
  ),
  twoTone(
    'bn-2d-dip-down',
    'Dip Down Ribbon',
    120,
    40,
    { id: 'ribbon', label: 'Ribbon' },
    { id: 'trim', label: 'Trim' },
    [
      {
        d: 'M7 4 C40 19 80 19 113 4 L106 13 L116 18 C80 34 40 34 4 18 L14 13 Z',
        colorSlot: 'ribbon',
      },
      {
        d: 'M16 18 C44 29.5 76 29.5 104 18',
        mode: 'stroke',
        strokeOnlyWidth: 1.8,
        colorSlot: 'trim',
      },
    ],
    0.44,
    0.145,
  ),
  twoTone(
    'bn-2d-dip-flare',
    'Flared Dip Ribbon',
    120,
    42,
    { id: 'ribbon', label: 'Ribbon' },
    { id: 'trim', label: 'Trim' },
    [
      {
        d: 'M6 6 C38 19 82 19 114 6 L108 16 L116 26 C82 39 38 39 4 26 L12 16 Z',
        colorSlot: 'ribbon',
      },
      {
        d: 'M16 18 C44 28 76 28 104 18',
        mode: 'stroke',
        strokeOnlyWidth: 1.8,
        colorSlot: 'trim',
      },
    ],
    0.44,
    0.155,
  ),
  twoTone(
    'bn-2d-wave-s',
    'S-Wave Ribbon',
    120,
    40,
    { id: 'ribbon', label: 'Ribbon' },
    { id: 'trim', label: 'Trim' },
    [
      {
        d: 'M6 8 C38 22 78 -4 114 12 L106 20 L114 29 C78 14 38 40 6 26 L14 17 Z',
        colorSlot: 'ribbon',
      },
      {
        d: 'M16 17 C42 29 76 6 104 20',
        mode: 'stroke',
        strokeOnlyWidth: 1.6,
        colorSlot: 'trim',
      },
    ],
    0.44,
    0.145,
  ),
  twoTone(
    'bn-2d-wave-inv',
    'Reverse Wave Ribbon',
    120,
    40,
    { id: 'ribbon', label: 'Ribbon' },
    { id: 'trim', label: 'Trim' },
    [
      {
        d: 'M6 12 C42 -4 82 22 114 8 L106 17 L114 26 C82 40 42 14 6 29 L14 20 Z',
        colorSlot: 'ribbon',
      },
      {
        d: 'M16 20 C44 6 78 29 104 17',
        mode: 'stroke',
        strokeOnlyWidth: 1.6,
        colorSlot: 'trim',
      },
    ],
    0.44,
    0.145,
  ),
  twoTone(
    'bn-2d-wave-short-l',
    'Short Wave Left',
    100,
    40,
    { id: 'ribbon', label: 'Ribbon' },
    { id: 'trim', label: 'Trim' },
    [
      {
        d: 'M8 10 C32 22 66 -2 92 14 L84 22 L92 31 C66 15 32 39 8 27 L16 18.5 Z',
        colorSlot: 'ribbon',
      },
      {
        d: 'M18 19 C38 28 62 8 82 21',
        mode: 'stroke',
        strokeOnlyWidth: 1.6,
        colorSlot: 'trim',
      },
    ],
    0.34,
    0.14,
  ),
  twoTone(
    'bn-2d-wave-short-r',
    'Short Wave Right',
    100,
    40,
    { id: 'ribbon', label: 'Ribbon' },
    { id: 'trim', label: 'Trim' },
    [
      {
        d: 'M8 14 C34 -2 68 22 92 10 L84 18.5 L92 27 C68 39 34 15 8 31 L16 22 Z',
        colorSlot: 'ribbon',
      },
      {
        d: 'M18 21 C38 8 62 28 82 19',
        mode: 'stroke',
        strokeOnlyWidth: 1.6,
        colorSlot: 'trim',
      },
    ],
    0.34,
    0.14,
  ),
  twoTone(
    'bn-2d-tilt-zig',
    'Tilted Serrated',
    120,
    38,
    { id: 'ribbon', label: 'Ribbon' },
    { id: 'trim', label: 'Trim' },
    [
      {
        d: 'M10 15 L110 5 L107 9.5 L111 13.5 L108 18 L112 22 L109 26 L9 36 L12 31.5 L8 27.5 L11 23 L7 19 Z',
        colorSlot: 'ribbon',
      },
      { d: 'M18 18 L102 10 L102.4 11.6 L18.4 19.6 Z', colorSlot: 'trim' },
    ],
    0.44,
    0.14,
  ),
  twoTone(
    'bn-2d-vertical-long',
    'Vertical Ribbon',
    36,
    104,
    { id: 'ribbon', label: 'Ribbon' },
    { id: 'trim', label: 'Trim' },
    [
      { d: 'M6 4 L18 14 L30 4 L30 100 L18 89 L6 100 Z', colorSlot: 'ribbon' },
      { d: 'M10 16 L11.8 16 L11.8 88 L10 88 Z M24.2 16 L26 16 L26 88 L24.2 88 Z', colorSlot: 'trim' },
    ],
    0.1,
    0.3,
  ),

  // =========================================================================
  // 3. VINTAGE ORNAMENTAL LABEL PLAQUES (12)
  // =========================================================================
  twoTone(
    'bn-plq-bracket-oval',
    'Bracket Oval Plaque',
    120,
    72,
    { id: 'plate', label: 'Plate' },
    { id: 'border', label: 'Border' },
    [
      {
        d: 'M14 22 C14 14 24 14 34 10 C48 4 72 4 86 10 C96 14 106 14 106 22 C116 26 116 46 106 50 C106 58 96 58 86 62 C72 68 48 68 34 62 C24 58 14 58 14 50 C4 46 4 26 14 22 Z',
        colorSlot: 'plate',
      },
      {
        d: 'M20 26 C20 20 28 20 37 16 C49 11 71 11 83 16 C92 20 100 20 100 26 C108 29 108 43 100 46 C100 52 92 52 83 56 C71 61 49 61 37 56 C28 52 20 52 20 46 C12 43 12 29 20 26 Z',
        mode: 'stroke',
        strokeOnlyWidth: 2.2,
        colorSlot: 'border',
      },
    ],
    0.34,
    0.205,
  ),
  twoTone(
    'bn-plq-diamond-arch',
    'Pointed Crest Plaque',
    120,
    72,
    { id: 'plate', label: 'Plate' },
    { id: 'border', label: 'Border' },
    [
      {
        d: 'M60 4 L76 18 L102 18 C110 18 114 26 114 36 C114 46 110 54 102 54 L76 54 L60 68 L44 54 L18 54 C10 54 6 46 6 36 C6 26 10 18 18 18 L44 18 Z',
        colorSlot: 'plate',
      },
      {
        d: 'M60 12 L73 24 L98 24 C104 24 107 29 107 36 C107 43 104 48 98 48 L73 48 L60 60 L47 48 L22 48 C16 48 13 43 13 36 C13 29 16 24 22 24 L47 24 Z',
        mode: 'stroke',
        strokeOnlyWidth: 2.2,
        colorSlot: 'border',
      },
    ],
    0.34,
    0.205,
  ),
  twoTone(
    'bn-plq-scallop-oval',
    'Scallop Oval Plaque',
    120,
    72,
    { id: 'plate', label: 'Plate' },
    { id: 'border', label: 'Border' },
    [
      {
        d: 'M60 6 C72 6 82 10 92 14 C104 18 112 26 112 36 C112 46 104 54 92 58 C82 62 72 66 60 66 C48 66 38 62 28 58 C16 54 8 46 8 36 C8 26 16 18 28 14 C38 10 48 6 60 6 Z',
        colorSlot: 'plate',
      },
      {
        d: 'M60 13 C71 13 80 16 89 20 C98 23 104 29 104 36 C104 43 98 49 89 52 C80 56 71 59 60 59 C49 59 40 56 31 52 C22 49 16 43 16 36 C16 29 22 23 31 20 C40 16 49 13 60 13 Z',
        mode: 'stroke',
        strokeOnlyWidth: 2,
        colorSlot: 'border',
      },
    ],
    0.34,
    0.205,
  ),
  twoTone(
    'bn-plq-wide-bar',
    'Center Crest Bar',
    120,
    56,
    { id: 'plate', label: 'Plate' },
    { id: 'border', label: 'Border' },
    [
      {
        d: 'M6 18 L42 18 C46 6 74 6 78 18 L114 18 L110 28 L114 38 L78 38 C74 50 46 50 42 38 L6 38 L10 28 Z',
        colorSlot: 'plate',
      },
      {
        d: 'M15 23 L46 23 C50 14 70 14 74 23 L105 23 L105 33 L74 33 C70 42 50 42 46 33 L15 33 Z',
        mode: 'stroke',
        strokeOnlyWidth: 2,
        colorSlot: 'border',
      },
    ],
    0.38,
    0.18,
  ),
  twoTone(
    'bn-plq-ticket-notch',
    'Heritage Ticket Plate',
    120,
    68,
    { id: 'plate', label: 'Plate' },
    { id: 'border', label: 'Border' },
    [
      {
        d: 'M18 8 L102 8 C102 15 107 20 114 20 L114 48 C107 48 102 53 102 60 L18 60 C18 53 13 48 6 48 L6 20 C13 20 18 15 18 8 Z',
        colorSlot: 'plate',
      },
      {
        d: 'M23 15 L97 15 C98 20 102 24 107 25 L107 43 C102 44 98 48 97 53 L23 53 C22 48 18 44 13 43 L13 25 C18 24 22 20 23 15 Z',
        mode: 'stroke',
        strokeOnlyWidth: 2,
        colorSlot: 'border',
      },
    ],
    0.34,
    0.195,
  ),
  twoTone(
    'bn-plq-concave-tag',
    'Concave Burst Plaque',
    120,
    70,
    { id: 'plate', label: 'Plate' },
    { id: 'border', label: 'Border' },
    [
      {
        d: 'M12 6 C30 16 48 12 60 6 C72 12 90 16 108 6 C104 20 108 28 116 35 C108 42 104 50 108 64 C90 54 72 58 60 64 C48 58 30 54 12 64 C16 50 12 42 4 35 C12 28 16 20 12 6 Z',
        colorSlot: 'plate',
      },
      {
        d: 'M20 15 C34 21 48 19 60 14 C72 19 86 21 100 15 C98 25 100 31 106 35 C100 39 98 45 100 55 C86 49 72 51 60 56 C48 51 34 49 20 55 C22 45 20 39 14 35 C20 31 22 25 20 15 Z',
        mode: 'stroke',
        strokeOnlyWidth: 2,
        colorSlot: 'border',
      },
    ],
    0.34,
    0.2,
  ),
  twoTone(
    'bn-plq-bowtie-sway',
    'Bow-Tie Plaque',
    120,
    64,
    { id: 'plate', label: 'Plate' },
    { id: 'border', label: 'Border' },
    [
      {
        d: 'M12 10 C32 6 46 18 60 14 C74 18 88 6 108 10 C114 20 114 44 108 54 C88 58 74 46 60 50 C46 46 32 58 12 54 C6 44 6 20 12 10 Z',
        colorSlot: 'plate',
      },
      {
        d: 'M17 17 C33 14 47 23 60 20 C73 23 87 14 103 17 C107 24 107 40 103 47 C87 50 73 41 60 44 C47 41 33 50 17 47 C13 40 13 24 17 17 Z',
        mode: 'stroke',
        strokeOnlyWidth: 2,
        colorSlot: 'border',
      },
    ],
    0.36,
    0.19,
  ),
  twoTone(
    'bn-plq-quatrefoil',
    'Quatrefoil Frame',
    120,
    72,
    { id: 'plate', label: 'Plate' },
    { id: 'border', label: 'Border' },
    [
      {
        d: 'M42 18 C46 4 74 4 78 18 C92 16 114 22 114 36 C114 50 92 56 78 54 C74 68 46 68 42 54 C28 56 6 50 6 36 C6 22 28 16 42 18 Z',
        colorSlot: 'plate',
      },
      {
        d: 'M47 22 C50 12 70 12 73 22 C86 21 106 25 106 36 C106 47 86 51 73 50 C70 60 50 60 47 50 C34 51 14 47 14 36 C14 25 34 21 47 22 Z',
        mode: 'stroke',
        strokeOnlyWidth: 2,
        colorSlot: 'border',
      },
    ],
    0.34,
    0.205,
  ),
  twoTone(
    'bn-plq-ogee-arch',
    'Ogee Arch Label',
    120,
    70,
    { id: 'plate', label: 'Plate' },
    { id: 'border', label: 'Border' },
    [
      {
        d: 'M60 4 C72 16 96 12 108 22 C116 29 116 41 108 48 C96 58 72 54 60 66 C48 54 24 58 12 48 C4 41 4 29 12 22 C24 12 48 16 60 4 Z',
        colorSlot: 'plate',
      },
      {
        d: 'M60 12 C70 22 91 19 102 27 C108 32 108 38 102 43 C91 51 70 48 60 58 C50 48 29 51 18 43 C12 38 12 32 18 27 C29 19 50 22 60 12 Z',
        mode: 'stroke',
        strokeOnlyWidth: 2,
        colorSlot: 'border',
      },
    ],
    0.34,
    0.2,
  ),
  twoTone(
    'bn-plq-cloud-pill',
    'Cloud Scallop Plate',
    120,
    68,
    { id: 'plate', label: 'Plate' },
    { id: 'border', label: 'Border' },
    [
      {
        d: 'M24 18 C32 8 44 10 50 12 C56 6 64 6 70 12 C76 10 88 8 96 18 C110 18 114 27 114 34 C114 41 110 50 96 50 C88 60 76 58 70 56 C64 62 56 62 50 56 C44 58 32 60 24 50 C10 50 6 41 6 34 C6 27 10 18 24 18 Z',
        colorSlot: 'plate',
      },
      {
        d: 'M27 24 C34 16 44 18 52 19 C57 14 63 14 68 19 C76 18 86 16 93 24 C103 24 106 30 106 34 C106 38 103 44 93 44 C86 52 76 50 68 49 C63 54 57 54 52 49 C44 50 34 52 27 44 C17 44 14 38 14 34 C14 30 17 24 27 24 Z',
        mode: 'stroke',
        strokeOnlyWidth: 2,
        colorSlot: 'border',
      },
    ],
    0.34,
    0.195,
  ),
  twoTone(
    'bn-plq-pill-bar',
    'Slim Apothecary Label',
    120,
    46,
    { id: 'plate', label: 'Plate' },
    { id: 'border', label: 'Border' },
    [
      {
        d: 'M14 8 L106 8 C110 12 114 14 114 23 C114 32 110 34 106 38 L14 38 C10 34 6 32 6 23 C6 14 10 12 14 8 Z',
        colorSlot: 'plate',
      },
      {
        d: 'M18 13 L102 13 C106 16 108 18 108 23 C108 28 106 30 102 33 L18 33 C14 30 12 28 12 23 C12 18 14 16 18 13 Z',
        mode: 'stroke',
        strokeOnlyWidth: 1.8,
        colorSlot: 'border',
      },
    ],
    0.4,
    0.155,
  ),
  twoTone(
    'bn-plq-crest-flare',
    'Baroque Crest Label',
    120,
    70,
    { id: 'plate', label: 'Plate' },
    { id: 'border', label: 'Border' },
    [
      {
        d: 'M14 14 C28 16 48 16 60 8 C72 16 92 16 106 14 C108 24 112 30 116 35 C112 40 108 46 106 56 C92 54 72 54 60 62 C48 54 28 54 14 56 C12 46 8 40 4 35 C8 30 12 24 14 14 Z',
        colorSlot: 'plate',
      },
      {
        d: 'M20 20 C34 22 48 21 60 15 C72 21 86 22 100 20 C102 27 104 32 108 35 C104 38 102 43 100 50 C86 48 72 49 60 55 C48 49 34 48 20 50 C18 43 16 38 12 35 C16 32 18 27 20 20 Z',
        mode: 'stroke',
        strokeOnlyWidth: 2,
        colorSlot: 'border',
      },
    ],
    0.34,
    0.2,
  ),

  // =========================================================================
  // 4. SEALS, ROSETTES & MEDALS (10)
  // =========================================================================
  twoTone(
    'bn-seal-star-16',
    'Sunburst Seal 16',
    80,
    80,
    { id: 'seal', label: 'Seal' },
    { id: 'tail', label: 'Ring' },
    [
      { d: makeStarSeal(40, 40, 36, 30, 16), colorSlot: 'seal' },
      { d: makeCircle(40, 40, 23), mode: 'stroke', strokeOnlyWidth: 2.2, colorSlot: 'tail' },
    ],
    0.24,
    0.24,
  ),
  twoTone(
    'bn-seal-scallop-10',
    'Scallop Seal 10',
    80,
    80,
    { id: 'seal', label: 'Seal' },
    { id: 'tail', label: 'Ring' },
    [
      { d: makeScallopSeal(40, 40, 35, 29, 10), colorSlot: 'seal' },
      { d: makeCircle(40, 40, 22), mode: 'stroke', strokeOnlyWidth: 2.2, colorSlot: 'tail' },
    ],
    0.24,
    0.24,
  ),
  twoTone(
    'bn-seal-octa-sharp',
    'Octa Star Seal',
    80,
    80,
    { id: 'seal', label: 'Seal' },
    { id: 'tail', label: 'Ring' },
    [
      { d: makeStarSeal(40, 40, 36, 28, 8), colorSlot: 'seal' },
      { d: makePolygon(40, 40, 22, 8, -Math.PI / 8), mode: 'stroke', strokeOnlyWidth: 2.2, colorSlot: 'tail' },
    ],
    0.24,
    0.24,
  ),
  twoTone(
    'bn-seal-scallop-20',
    'Stamp Seal 20',
    80,
    80,
    { id: 'seal', label: 'Seal' },
    { id: 'tail', label: 'Ring' },
    [
      { d: makeScallopSeal(40, 40, 35, 31, 20), colorSlot: 'seal' },
      { d: makeCircle(40, 40, 25), mode: 'stroke', strokeOnlyWidth: 2, colorSlot: 'tail' },
    ],
    0.24,
    0.24,
  ),
  twoTone(
    'bn-seal-octagon',
    'Octagon Badge',
    80,
    80,
    { id: 'seal', label: 'Seal' },
    { id: 'tail', label: 'Ring' },
    [
      { d: makePolygon(40, 40, 35, 8, -Math.PI / 8), colorSlot: 'seal' },
      { d: makePolygon(40, 40, 27, 8, -Math.PI / 8), mode: 'stroke', strokeOnlyWidth: 2.2, colorSlot: 'tail' },
    ],
    0.24,
    0.24,
  ),
  twoTone(
    'bn-seal-star-8-soft',
    'Star Flower Seal',
    80,
    80,
    { id: 'seal', label: 'Seal' },
    { id: 'tail', label: 'Ring' },
    [
      { d: makeScallopSeal(40, 40, 36, 23, 8), colorSlot: 'seal' },
      { d: makeCircle(40, 40, 18), mode: 'stroke', strokeOnlyWidth: 2.2, colorSlot: 'tail' },
    ],
    0.24,
    0.24,
  ),
  twoTone(
    'bn-seal-rosette-twin',
    'Award Rosette',
    80,
    98,
    { id: 'seal', label: 'Seal' },
    { id: 'tail', label: 'Tail' },
    [
      // Left hanging tail
      { d: 'M24 54 L39 58 L28 94 L21 86 L12 91 Z', colorSlot: 'tail' },
      // Right hanging tail
      { d: 'M56 54 L41 58 L52 94 L59 86 L68 91 Z', colorSlot: 'tail' },
      // Scalloped rosette top
      { d: makeScallopSeal(40, 36, 30, 25, 16), colorSlot: 'seal' },
      // Inner emblem ring
      { d: makeCircle(40, 36, 19), mode: 'stroke', strokeOnlyWidth: 2.2, colorSlot: 'tail' },
    ],
    0.23,
    0.28,
  ),
  twoTone(
    'bn-seal-rosette-classic',
    'Grand Rosette',
    80,
    98,
    { id: 'seal', label: 'Seal' },
    { id: 'tail', label: 'Tail' },
    [
      // Center wide double tails
      { d: 'M20 56 L38 56 L35 94 L26 86 L17 94 Z', colorSlot: 'tail' },
      { d: 'M60 56 L42 56 L45 94 L54 86 L63 94 Z', colorSlot: 'tail' },
      // Starburst rosette seal
      { d: makeStarSeal(40, 36, 31, 25, 20), colorSlot: 'seal' },
      // Inner ring
      { d: makeCircle(40, 36, 20), mode: 'stroke', strokeOnlyWidth: 2.2, colorSlot: 'tail' },
    ],
    0.23,
    0.28,
  ),
  twoTone(
    'bn-seal-emblem-bar',
    'Emblem Title Bar',
    92,
    80,
    { id: 'seal', label: 'Seal' },
    { id: 'tail', label: 'Bar' },
    [
      // Circle backing
      { d: makeCircle(46, 40, 31), colorSlot: 'seal' },
      // Horizontal front bar
      { d: 'M6 31 L86 31 L86 49 L6 49 Z', colorSlot: 'tail' },
      // Top & bottom subtle accent bars
      { d: 'M22 25 L70 25 L70 27 L22 27 Z M22 53 L70 53 L70 55 L22 55 Z', colorSlot: 'tail' },
    ],
    0.26,
    0.225,
  ),
  twoTone(
    'bn-seal-medal-v',
    'Ribbon Medal V',
    80,
    92,
    { id: 'seal', label: 'Medal' },
    { id: 'tail', label: 'Strap' },
    [
      // V-shaped strap
      { d: 'M16 8 L30 8 L45 48 L35 48 Z', colorSlot: 'tail' },
      { d: 'M64 8 L50 8 L35 48 L45 48 Z', colorSlot: 'tail' },
      // Round medallion
      { d: makeCircle(40, 62, 23), colorSlot: 'seal' },
      // Inner rim
      { d: makeCircle(40, 62, 16), mode: 'stroke', strokeOnlyWidth: 2, colorSlot: 'tail' },
    ],
    0.22,
    0.255,
  ),

  // =========================================================================
  // 5. VERTICAL HANGING RIBBONS, FLAGS & MINI TAGS (10)
  // =========================================================================
  twoTone(
    'bn-tag-hang-notch',
    'Hanging Notch Flag',
    56,
    88,
    { id: 'body', label: 'Body' },
    { id: 'fold', label: 'Trim' },
    [
      { d: 'M8 6 L48 6 L48 82 L28 62 L8 82 Z', colorSlot: 'body' },
      { d: 'M8 6 L48 6 L48 15 L8 15 Z', colorSlot: 'fold' },
    ],
    0.16,
    0.25,
  ),
  twoTone(
    'bn-tag-hang-point',
    'Hanging Pennant',
    56,
    88,
    { id: 'body', label: 'Body' },
    { id: 'fold', label: 'Trim' },
    [
      { d: 'M8 6 L48 6 L48 58 L28 82 L8 58 Z', colorSlot: 'body' },
      { d: 'M8 6 L48 6 L48 15 L8 15 Z', colorSlot: 'fold' },
    ],
    0.16,
    0.25,
  ),
  twoTone(
    'bn-tag-hang-zig',
    'Hanging Serrated',
    56,
    88,
    { id: 'body', label: 'Body' },
    { id: 'fold', label: 'Trim' },
    [
      {
        d: 'M8 6 L48 6 L48 76 L41 69 L35 76 L28 69 L21 76 L15 69 L8 76 Z',
        colorSlot: 'body',
      },
      { d: 'M8 6 L48 6 L48 15 L8 15 Z', colorSlot: 'fold' },
    ],
    0.16,
    0.25,
  ),
  twoTone(
    'bn-tag-hang-round',
    'Hanging Rounded',
    56,
    88,
    { id: 'body', label: 'Body' },
    { id: 'fold', label: 'Trim' },
    [
      { d: 'M8 6 L48 6 L48 58 A20 20 0 0 1 8 58 Z', colorSlot: 'body' },
      { d: 'M8 6 L48 6 L48 15 L8 15 Z', colorSlot: 'fold' },
    ],
    0.16,
    0.25,
  ),
  twoTone(
    'bn-tag-medal-pin',
    'Vertical Pendant',
    56,
    88,
    { id: 'body', label: 'Medal' },
    { id: 'fold', label: 'Strap' },
    [
      { d: 'M22 6 L34 6 L34 46 L22 46 Z', colorSlot: 'fold' },
      { d: makeCircle(28, 60, 21), colorSlot: 'body' },
      { d: makeCircle(28, 60, 14), mode: 'stroke', strokeOnlyWidth: 2, colorSlot: 'fold' },
    ],
    0.16,
    0.25,
  ),
  twoTone(
    'bn-tag-wave-flag',
    'Folded Wave Flag',
    84,
    72,
    { id: 'body', label: 'Flag' },
    { id: 'fold', label: 'Curl' },
    [
      // Top curled back roll
      { d: 'M12 14 C12 6 30 6 30 14 C30 22 12 22 12 14 Z', colorSlot: 'fold' },
      // Waving front flag body
      {
        d: 'M12 14 C28 24 52 6 72 14 C64 26 62 36 74 56 C52 46 30 66 12 58 Z',
        colorSlot: 'body',
      },
      // Inner top crease stroke
      { d: 'M16 14 L26 14', mode: 'stroke', strokeOnlyWidth: 2, colorSlot: 'fold' },
    ],
    0.24,
    0.205,
  ),
  twoTone(
    'bn-tag-mini-notch',
    'Corner Fold Notch',
    104,
    46,
    { id: 'body', label: 'Body' },
    { id: 'fold', label: 'Fold' },
    [
      // Left top triangular curl fold
      { d: 'M10 15 L18 6 L18 15 Z', colorSlot: 'fold' },
      // Main notch tag
      { d: 'M10 15 L94 15 L81 27.5 L94 40 L10 40 Z', colorSlot: 'body' },
    ],
    0.32,
    0.14,
  ),
  twoTone(
    'bn-tag-mini-round',
    'Corner Fold Pill',
    104,
    46,
    { id: 'body', label: 'Body' },
    { id: 'fold', label: 'Fold' },
    [
      { d: 'M10 15 L18 6 L18 15 Z', colorSlot: 'fold' },
      { d: 'M10 15 L82 15 A12.5 12.5 0 0 1 82 40 L10 40 Z', colorSlot: 'body' },
    ],
    0.32,
    0.14,
  ),
  twoTone(
    'bn-tag-mini-point',
    'Corner Fold Arrow',
    104,
    46,
    { id: 'body', label: 'Body' },
    { id: 'fold', label: 'Fold' },
    [
      { d: 'M10 15 L18 6 L18 15 Z', colorSlot: 'fold' },
      { d: 'M10 15 L81 15 L95 27.5 L81 40 L10 40 Z', colorSlot: 'body' },
    ],
    0.32,
    0.14,
  ),
  twoTone(
    'bn-tag-mini-zig',
    'Corner Fold Serrated',
    104,
    46,
    { id: 'body', label: 'Body' },
    { id: 'fold', label: 'Fold' },
    [
      { d: 'M10 15 L18 6 L18 15 Z', colorSlot: 'fold' },
      {
        d: 'M10 15 L93 15 L88 19 L93 23.2 L88 27.5 L93 31.8 L88 36 L93 40 L10 40 Z',
        colorSlot: 'body',
      },
    ],
    0.32,
    0.14,
  ),
];
