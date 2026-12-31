import type { PatternConfig, PatternMotifId } from '../types/editor';

export interface PatternMotifDef {
  id: PatternMotifId;
  label: string;
  group: 'Geometric' | 'Lines' | 'Dots' | 'Decorative';
  defaultThickness: number;
  defaultScale: number;
  defaultRotation: number;
  defaultFgColor: string;
  defaultBgColor: string;
  /** Preview tile size for crisp sidebar & picker thumbnails */
  tileW: number;
  tileH: number;
  renderTile: (fg: string, thickness: number) => string;
}

export const PATTERN_QUICK_SWATCHES = [
  '#E8EDE6', // Soft White
  '#FFFFFF', // Pure White
  '#A3E635', // Studio Lime
  '#D8A84E', // Mustard Gold
  '#C86D51', // Terracotta
  '#D99B8C', // Warm Blush
  '#7C9270', // Sage
  '#6B8BA4', // Dusty Blue
  '#2E435A', // Deep Navy
  '#8E3B46', // Burgundy
  '#6B4E6E', // Dusty Plum
  '#1F2420', // Charcoal
];

const DEFAULT_FG = '#E8EDE6';
const DEFAULT_BG = 'transparent';

export const PATTERN_MOTIFS: PatternMotifDef[] = [
  // Geometric (4)
  {
    id: 'grid',
    label: 'Grid',
    group: 'Geometric',
    defaultThickness: 2,
    defaultScale: 1,
    defaultRotation: 0,
    defaultFgColor: DEFAULT_FG,
    defaultBgColor: DEFAULT_BG,
    tileW: 48,
    tileH: 48,
    renderTile: (fg, t) => {
      const sw = Math.max(0.6, t * 0.9);
      return `<path d="M48 0 H0 V48" fill="none" stroke="${fg}" stroke-width="${sw}" />`;
    },
  },
  {
    id: 'checker',
    label: 'Checker',
    group: 'Geometric',
    defaultThickness: 5,
    defaultScale: 1,
    defaultRotation: 0,
    defaultFgColor: DEFAULT_FG,
    defaultBgColor: DEFAULT_BG,
    tileW: 48,
    tileH: 48,
    renderTile: (fg, t) => {
      const size = Math.max(10, Math.min(24, 14 + t * 1.1));
      const off = (24 - size) / 2;
      return `<rect x="${off}" y="${off}" width="${size}" height="${size}" fill="${fg}" /><rect x="${24 + off}" y="${24 + off}" width="${size}" height="${size}" fill="${fg}" />`;
    },
  },
  {
    id: 'diamond',
    label: 'Diamond',
    group: 'Geometric',
    defaultThickness: 2,
    defaultScale: 1,
    defaultRotation: 0,
    defaultFgColor: DEFAULT_FG,
    defaultBgColor: DEFAULT_BG,
    tileW: 48,
    tileH: 48,
    renderTile: (fg, t) => {
      const sw = Math.max(0.6, t * 0.85);
      return `<path d="M24 0 L48 24 L24 48 L0 24 Z" fill="none" stroke="${fg}" stroke-width="${sw}" />`;
    },
  },
  {
    id: 'hex',
    label: 'Hexagon',
    group: 'Geometric',
    defaultThickness: 2,
    defaultScale: 1,
    defaultRotation: 0,
    defaultFgColor: DEFAULT_FG,
    defaultBgColor: DEFAULT_BG,
    tileW: 56,
    tileH: 48.5,
    renderTile: (fg, t) => {
      const sw = Math.max(0.6, t * 0.85);
      return `<path d="M14 0 L42 0 L56 24.25 L42 48.5 L14 48.5 L0 24.25 Z M56 24.25 H70 M0 24.25 H-14" fill="none" stroke="${fg}" stroke-width="${sw}" stroke-linejoin="round" />`;
    },
  },

  // Lines (4)
  {
    id: 'stripes',
    label: 'Stripes',
    group: 'Lines',
    defaultThickness: 3,
    defaultScale: 1,
    defaultRotation: 45,
    defaultFgColor: DEFAULT_FG,
    defaultBgColor: DEFAULT_BG,
    tileW: 32,
    tileH: 32,
    renderTile: (fg, t) => {
      const sw = Math.max(1, Math.min(20, t * 2.1));
      return `<line x1="0" y1="16" x2="32" y2="16" stroke="${fg}" stroke-width="${sw}" />`;
    },
  },
  {
    id: 'chevron',
    label: 'Chevron',
    group: 'Lines',
    defaultThickness: 3,
    defaultScale: 1,
    defaultRotation: 0,
    defaultFgColor: DEFAULT_FG,
    defaultBgColor: DEFAULT_BG,
    tileW: 48,
    tileH: 32,
    renderTile: (fg, t) => {
      const sw = Math.max(0.8, t * 1.1);
      return `<path d="M-2 22 L24 6 L50 22 M-2 38 L24 22 L50 38 M-2 6 L24 -10 L50 6" fill="none" stroke="${fg}" stroke-width="${sw}" stroke-linecap="square" />`;
    },
  },
  {
    id: 'crosshatch',
    label: 'Crosshatch',
    group: 'Lines',
    defaultThickness: 1.5,
    defaultScale: 1,
    defaultRotation: 0,
    defaultFgColor: DEFAULT_FG,
    defaultBgColor: DEFAULT_BG,
    tileW: 36,
    tileH: 36,
    renderTile: (fg, t) => {
      const sw = Math.max(0.6, t * 0.85);
      return `<path d="M0 36 L36 0 M-18 18 L18 -18 M18 54 L54 18 M0 0 L36 36 M-18 18 L18 54 M18 -18 L54 18" fill="none" stroke="${fg}" stroke-width="${sw}" />`;
    },
  },
  {
    id: 'basketweave',
    label: 'Weave',
    group: 'Lines',
    defaultThickness: 2,
    defaultScale: 1,
    defaultRotation: 0,
    defaultFgColor: DEFAULT_FG,
    defaultBgColor: DEFAULT_BG,
    tileW: 48,
    tileH: 48,
    renderTile: (fg, t) => {
      const sw = Math.max(0.8, t * 1.0);
      return `<path d="M2 8 H22 M2 16 H22 M32 2 V22 M40 2 V22 M8 26 V46 M16 26 V46 M26 32 H46 M26 40 H46" fill="none" stroke="${fg}" stroke-width="${sw}" stroke-linecap="round" />`;
    },
  },

  // Dots (4)
  {
    id: 'dots',
    label: 'Polka Dots',
    group: 'Dots',
    defaultThickness: 3,
    defaultScale: 1,
    defaultRotation: 0,
    defaultFgColor: DEFAULT_FG,
    defaultBgColor: DEFAULT_BG,
    tileW: 36,
    tileH: 36,
    renderTile: (fg, t) => {
      const r = Math.max(1.2, Math.min(13, t * 1.35));
      return `<circle cx="18" cy="18" r="${r}" fill="${fg}" />`;
    },
  },
  {
    id: 'stagger-dots',
    label: 'Offset Dots',
    group: 'Dots',
    defaultThickness: 2.5,
    defaultScale: 1,
    defaultRotation: 0,
    defaultFgColor: DEFAULT_FG,
    defaultBgColor: DEFAULT_BG,
    tileW: 40,
    tileH: 40,
    renderTile: (fg, t) => {
      const r = Math.max(1, Math.min(11, t * 1.2));
      return `<circle cx="10" cy="10" r="${r}" fill="${fg}" /><circle cx="30" cy="30" r="${r}" fill="${fg}" />`;
    },
  },
  {
    id: 'plus',
    label: 'Swiss Plus',
    group: 'Dots',
    defaultThickness: 2,
    defaultScale: 1,
    defaultRotation: 0,
    defaultFgColor: DEFAULT_FG,
    defaultBgColor: DEFAULT_BG,
    tileW: 40,
    tileH: 40,
    renderTile: (fg, t) => {
      const sw = Math.max(0.8, t * 0.9);
      const arm = Math.min(9, 4 + t * 0.65);
      return `<path d="M${20 - arm} 20 H${20 + arm} M20 ${20 - arm} V${20 + arm}" fill="none" stroke="${fg}" stroke-width="${sw}" stroke-linecap="round" />`;
    },
  },
  {
    id: 'confetti',
    label: 'Confetti',
    group: 'Dots',
    defaultThickness: 2.5,
    defaultScale: 1,
    defaultRotation: 0,
    defaultFgColor: DEFAULT_FG,
    defaultBgColor: DEFAULT_BG,
    tileW: 64,
    tileH: 64,
    renderTile: (fg, t) => {
      const h = Math.max(1.8, Math.min(6, t * 0.95));
      const w = Math.max(5, h * 2.7);
      const rx = h / 2;
      return [
        `<rect x="6" y="10" width="${w}" height="${h}" rx="${rx}" fill="${fg}" transform="rotate(28 10 12)" />`,
        `<rect x="38" y="8" width="${w}" height="${h}" rx="${rx}" fill="${fg}" transform="rotate(-34 42 10)" />`,
        `<rect x="22" y="34" width="${w}" height="${h}" rx="${rx}" fill="${fg}" transform="rotate(-18 26 36)" />`,
        `<rect x="48" y="42" width="${w}" height="${h}" rx="${rx}" fill="${fg}" transform="rotate(42 52 44)" />`,
        `<circle cx="14" cy="52" r="${(h * 0.65).toFixed(2)}" fill="${fg}" />`,
        `<circle cx="52" cy="24" r="${(h * 0.55).toFixed(2)}" fill="${fg}" />`,
      ].join('');
    },
  },

  // Decorative (4)
  {
    id: 'waves',
    label: 'Waves',
    group: 'Decorative',
    defaultThickness: 2,
    defaultScale: 1,
    defaultRotation: 0,
    defaultFgColor: DEFAULT_FG,
    defaultBgColor: DEFAULT_BG,
    tileW: 56,
    tileH: 28,
    renderTile: (fg, t) => {
      const sw = Math.max(0.7, t * 0.8);
      return [
        `<path d="M0 28 A28 28 0 0 1 56 28" fill="none" stroke="${fg}" stroke-width="${sw}" />`,
        `<path d="M9 28 A19 19 0 0 1 47 28" fill="none" stroke="${fg}" stroke-width="${sw}" />`,
        `<path d="M18 28 A10 10 0 0 1 38 28" fill="none" stroke="${fg}" stroke-width="${sw}" />`,
        `<path d="M-28 14 A28 28 0 0 1 28 14 M28 14 A28 28 0 0 1 84 14" fill="none" stroke="${fg}" stroke-width="${sw}" />`,
      ].join('');
    },
  },
  {
    id: 'terrazzo',
    label: 'Terrazzo',
    group: 'Decorative',
    defaultThickness: 4,
    defaultScale: 1,
    defaultRotation: 0,
    defaultFgColor: DEFAULT_FG,
    defaultBgColor: DEFAULT_BG,
    tileW: 84,
    tileH: 84,
    renderTile: (fg, t) => {
      const sc = Math.max(0.65, Math.min(1.45, 0.72 + t * 0.085));
      return `<g transform="translate(42 42) scale(${sc.toFixed(2)}) translate(-42 -42)" fill="${fg}">
        <polygon points="8,10 22,6 25,17 12,21" />
        <polygon points="52,12 68,8 65,24 50,19" />
        <polygon points="28,38 42,32 46,48 31,52" />
        <polygon points="62,48 78,44 74,60 60,57" />
        <polygon points="10,60 24,54 28,70 14,74" />
        <polygon points="38,68 50,65 54,78 40,79" />
        <circle cx="74" cy="24" r="3.2" />
        <circle cx="18" cy="36" r="2.6" />
      </g>`;
    },
  },
  {
    id: 'stars',
    label: 'Sparkles',
    group: 'Decorative',
    defaultThickness: 3,
    defaultScale: 1,
    defaultRotation: 0,
    defaultFgColor: DEFAULT_FG,
    defaultBgColor: DEFAULT_BG,
    tileW: 52,
    tileH: 52,
    renderTile: (fg, t) => {
      const s = Math.max(4, Math.min(16, 4.5 + t * 1.15));
      const inner = s * 0.28;
      const star = (cx: number, cy: number, r: number, ri: number) =>
        `M${cx} ${cy - r} Q${cx + ri} ${cy - ri} ${cx + r} ${cy} Q${cx + ri} ${cy + ri} ${cx} ${cy + r} Q${cx - ri} ${cy + ri} ${cx - r} ${cy} Q${cx - ri} ${cy - ri} ${cx} ${cy - r} Z`;
      return `<path d="${star(16, 16, s, inner)} ${star(42, 40, s * 0.68, inner * 0.68)}" fill="${fg}" />`;
    },
  },
  {
    id: 'arch',
    label: 'Arch Stack',
    group: 'Decorative',
    defaultThickness: 2,
    defaultScale: 1,
    defaultRotation: 0,
    defaultFgColor: DEFAULT_FG,
    defaultBgColor: DEFAULT_BG,
    tileW: 48,
    tileH: 48,
    renderTile: (fg, t) => {
      const sw = Math.max(0.7, t * 0.9);
      return `<path d="M0 48 V24 A24 24 0 0 1 48 24 V48 M10 48 V24 A14 14 0 0 1 38 24 V48" fill="none" stroke="${fg}" stroke-width="${sw}" />`;
    },
  },
];

export const PATTERN_MOTIF_MAP: Record<PatternMotifId, PatternMotifDef> = Object.fromEntries(
  PATTERN_MOTIFS.map((m) => [m.id, m]),
) as Record<PatternMotifId, PatternMotifDef>;

export function getDefaultPatternConfig(motifId: PatternMotifId): PatternConfig {
  const def = PATTERN_MOTIF_MAP[motifId] ?? PATTERN_MOTIFS[0];
  return {
    motifId: def.id,
    fgColor: def.defaultFgColor,
    bgColor: def.defaultBgColor,
    scale: def.defaultScale,
    rotation: def.defaultRotation,
    thickness: def.defaultThickness,
  };
}

function escapeAttr(val: string): string {
  return val.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

export function buildPatternSvgDef(
  config: PatternConfig,
  patternId: string,
): { defMarkup: string; bgColor: string | null } {
  const def = PATTERN_MOTIF_MAP[config.motifId] ?? PATTERN_MOTIFS[0];
  const scale = Math.max(0.25, Math.min(3.5, config.scale || 1));
  const rotation = ((config.rotation % 360) + 360) % 360;
  const fg = escapeAttr(config.fgColor || DEFAULT_FG);
  const bg = config.bgColor && config.bgColor !== 'transparent' ? escapeAttr(config.bgColor) : null;
  const thickness = Math.max(0.5, Math.min(10, config.thickness ?? def.defaultThickness));
  const patternBody = def.renderTile(fg, thickness);
  const defMarkup = `<pattern id="${patternId}" width="${def.tileW}" height="${def.tileH}" patternUnits="userSpaceOnUse" patternTransform="rotate(${rotation}) scale(${scale.toFixed(3)})">${patternBody}</pattern>`;
  return { defMarkup, bgColor: bg };
}

/**
 * Generates a crisp, self-contained seamless SVG data URL for any canvas dimension.
 * Pattern rotation runs inside `patternTransform` so rotated motifs never expose empty corner gaps.
 */
export function buildPatternSvgDataUrl(
  config: PatternConfig,
  width: number,
  height: number,
): string {
  const w = Math.max(64, Math.round(width));
  const h = Math.max(64, Math.round(height));
  const pid = 'pat';
  const { defMarkup, bgColor } = buildPatternSvgDef(config, pid);
  const bgRect = bgColor ? `<rect width="${w}" height="${h}" fill="${bgColor}" />` : '';

  const svg = [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">`,
    `<defs>${defMarkup}</defs>`,
    bgRect,
    `<rect width="${w}" height="${h}" fill="url(#${pid})" />`,
    `</svg>`,
  ].join('');

  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

/** Generates a compact crisp thumbnail preview SVG data URL for motif cards and picker grids */
export function buildPatternPreviewDataUrl(
  motifId: PatternMotifId,
  fgColor = '#E8EDE6',
  bgColor = '#101310',
): string {
  const def = PATTERN_MOTIF_MAP[motifId] ?? PATTERN_MOTIFS[0];
  return buildPatternSvgDataUrl(
    {
      motifId: def.id,
      fgColor,
      bgColor,
      scale: 0.58,
      rotation: def.defaultRotation,
      thickness: def.defaultThickness,
    },
    112,
    84,
  );
}
