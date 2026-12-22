import type { TextLayer } from '../types/editor';

export type FontPairingCategory =
  | 'All'
  | 'Editorial'
  | 'Modern'
  | 'Bold'
  | 'Minimal'
  | 'Playful';

export interface FontPairingItem {
  id: string;
  name: string;
  category: Exclude<FontPairingCategory, 'All'>;
  headingFont: string;
  headingWeight: number;
  headingItalic?: boolean;
  bodyFont: string;
  bodyWeight: number;
  headingSample: string;
  bodySample: string;
  description: string;
  headingLetterSpacing?: number;
  headingLineHeight?: number;
  bodyLineHeight?: number;
  headingTransform?: 'none' | 'uppercase' | 'lowercase';
  isCustom?: boolean;
  isGlobal?: boolean;
  source?: 'local' | 'global';
  createdAt?: number;
}

export const FONT_PAIRING_CATEGORIES: FontPairingCategory[] = [
  'All',
  'Editorial',
  'Modern',
  'Bold',
  'Minimal',
  'Playful',
];

export const FONT_PAIRINGS: FontPairingItem[] = [
  {
    id: 'editorial-vogue',
    name: 'Classic Editorial',
    category: 'Editorial',
    headingFont: 'Playfair Display',
    headingWeight: 700,
    bodyFont: 'DM Sans',
    bodyWeight: 400,
    headingSample: 'Timeless Craft',
    bodySample: 'Refined serif contrast paired with clean geometric readability for posters and stories.',
    description: 'High-contrast magazine serif + crisp modern sans.',
    headingLetterSpacing: -1,
    headingLineHeight: 1.08,
    bodyLineHeight: 1.5,
  },
  {
    id: 'editorial-italic-lux',
    name: 'Luxury Journal',
    category: 'Editorial',
    headingFont: 'Cormorant Garamond',
    headingWeight: 600,
    headingItalic: true,
    bodyFont: 'Plus Jakarta Sans',
    bodyWeight: 400,
    headingSample: 'Quiet Elegance',
    bodySample: 'Delicate display serifs balanced with warm humanist sans for fashion and beauty brands.',
    description: 'Italic display serif + warm humanist sans.',
    headingLetterSpacing: 0,
    headingLineHeight: 1.06,
    bodyLineHeight: 1.5,
  },
  {
    id: 'editorial-press',
    name: 'Sunday Dispatch',
    category: 'Editorial',
    headingFont: 'Fraunces',
    headingWeight: 700,
    bodyFont: 'Work Sans',
    bodyWeight: 400,
    headingSample: 'Morning Notes',
    bodySample: 'Expressive soft serif headlines matched with calm, airy editorial body typography.',
    description: 'Soft optical serif + neutral reading sans.',
    headingLetterSpacing: -0.5,
    headingLineHeight: 1.08,
    bodyLineHeight: 1.5,
  },
  {
    id: 'modern-studio',
    name: 'Design Studio',
    category: 'Modern',
    headingFont: 'Space Grotesk',
    headingWeight: 700,
    bodyFont: 'Plus Jakarta Sans',
    bodyWeight: 400,
    headingSample: 'Next Chapter',
    bodySample: 'Sharp technical headlines supported by approachable UI copy for decks and carousels.',
    description: 'Tech geometric grotesk + friendly sans.',
    headingLetterSpacing: -1.5,
    headingLineHeight: 1.08,
    bodyLineHeight: 1.48,
  },
  {
    id: 'modern-avant',
    name: 'Future Forward',
    category: 'Modern',
    headingFont: 'Syne',
    headingWeight: 800,
    bodyFont: 'Manrope',
    bodyWeight: 400,
    headingSample: 'Digital Pulse',
    bodySample: 'Wide sculptural display letters grounded by balanced modern sans paragraphs.',
    description: 'Art-direction display + balanced sans.',
    headingLetterSpacing: -1,
    headingLineHeight: 1.02,
    bodyLineHeight: 1.5,
  },
  {
    id: 'modern-clean-tech',
    name: 'Product Launch',
    category: 'Modern',
    headingFont: 'Outfit',
    headingWeight: 700,
    bodyFont: 'IBM Plex Mono',
    bodyWeight: 400,
    headingSample: 'Built to Ship',
    bodySample: 'RELEASE 2.4 · Crisp rounded display meets crisp engineering monospace metadata.',
    description: 'Contemporary sans + tabular mono accent.',
    headingLetterSpacing: -1,
    headingLineHeight: 1.08,
    bodyLineHeight: 1.5,
  },
  {
    id: 'bold-poster',
    name: 'Street Poster',
    category: 'Bold',
    headingFont: 'Anton',
    headingWeight: 400,
    bodyFont: 'DM Sans',
    bodyWeight: 500,
    headingSample: 'MAKE IT LOUD',
    bodySample: 'Heavy condensed impact headline built for announcements, promos, and event flyers.',
    description: 'Ultra-bold condensed display + clean sans.',
    headingLetterSpacing: 1,
    headingLineHeight: 1.0,
    bodyLineHeight: 1.45,
    headingTransform: 'uppercase',
  },
  {
    id: 'bold-athletic',
    name: 'Peak Energy',
    category: 'Bold',
    headingFont: 'Bebas Neue',
    headingWeight: 400,
    bodyFont: 'Montserrat',
    bodyWeight: 400,
    headingSample: 'NO LIMITS',
    bodySample: 'Tall energetic caps paired with sturdy geometric copy for sports and launch graphics.',
    description: 'Tall headline caps + structured geometric sans.',
    headingLetterSpacing: 2,
    headingLineHeight: 0.98,
    bodyLineHeight: 1.45,
    headingTransform: 'uppercase',
  },
  {
    id: 'bold-archive',
    name: 'Brutal Impact',
    category: 'Bold',
    headingFont: 'Archivo Black',
    headingWeight: 400,
    bodyFont: 'Space Mono',
    bodyWeight: 400,
    headingSample: 'RAW FORM',
    bodySample: 'EDITION 09 · Heavy block type balanced with crisp retro-tech monospace details.',
    description: 'Heavy slab-free block + retro monospace.',
    headingLetterSpacing: -1,
    headingLineHeight: 1.02,
    bodyLineHeight: 1.48,
    headingTransform: 'uppercase',
  },
  {
    id: 'bold-oswald',
    name: 'Headline News',
    category: 'Bold',
    headingFont: 'Oswald',
    headingWeight: 700,
    bodyFont: 'Source Sans 3',
    bodyWeight: 400,
    headingSample: 'FLASH UPDATE',
    bodySample: 'Tight newsroom condensed titles matched with highly legible body copy for social slides.',
    description: 'Condensed newsroom + clean humanist sans.',
    headingLetterSpacing: 0.5,
    headingLineHeight: 1.04,
    bodyLineHeight: 1.48,
    headingTransform: 'uppercase',
  },
  {
    id: 'minimal-nordic',
    name: 'Nordic Calm',
    category: 'Minimal',
    headingFont: 'Plus Jakarta Sans',
    headingWeight: 600,
    bodyFont: 'DM Sans',
    bodyWeight: 400,
    headingSample: 'Less, Better.',
    bodySample: 'Quiet confidence with clean proportions, ample breathing room, and effortless balance.',
    description: 'Clean dual-sans minimal system.',
    headingLetterSpacing: -0.8,
    headingLineHeight: 1.12,
    bodyLineHeight: 1.55,
  },
  {
    id: 'minimal-gallery',
    name: 'Gallery Space',
    category: 'Minimal',
    headingFont: 'DM Serif Display',
    headingWeight: 400,
    bodyFont: 'Plus Jakarta Sans',
    bodyWeight: 400,
    headingSample: 'Pure Form',
    bodySample: 'Sculptural display serif balanced against whisper-clean modern sans captions.',
    description: 'Museum display serif + minimalist sans.',
    headingLetterSpacing: -0.5,
    headingLineHeight: 1.08,
    bodyLineHeight: 1.52,
  },
  {
    id: 'playful-pop',
    name: 'Creative Spark',
    category: 'Playful',
    headingFont: 'Bricolage Grotesque',
    headingWeight: 800,
    bodyFont: 'DM Sans',
    bodyWeight: 400,
    headingSample: 'Good Vibes!',
    bodySample: 'Quirky rounded personality up top with breezy, super readable supporting text.',
    description: 'Expressive neo-grotesk + casual sans.',
    headingLetterSpacing: -0.8,
    headingLineHeight: 1.06,
    bodyLineHeight: 1.5,
  },
  {
    id: 'playful-script',
    name: 'Handcrafted Note',
    category: 'Playful',
    headingFont: 'Pacifico',
    headingWeight: 400,
    bodyFont: 'Plus Jakarta Sans',
    bodyWeight: 400,
    headingSample: 'Freshly Made',
    bodySample: 'Warm brush script titles grounded by tidy sans copy for cafes, gifts, and makers.',
    description: 'Friendly brush script + tidy modern sans.',
    headingLetterSpacing: 0,
    headingLineHeight: 1.18,
    bodyLineHeight: 1.5,
  },
  {
    id: 'playful-retro',
    name: 'Retro Club',
    category: 'Playful',
    headingFont: 'Righteous',
    headingWeight: 400,
    bodyFont: 'Nunito',
    bodyWeight: 500,
    headingSample: 'Neon Nights',
    bodySample: 'Rounded 70s geometric curves paired with soft, welcoming copy for music and lifestyle.',
    description: 'Rounded retro display + soft humanist sans.',
    headingLetterSpacing: 0.5,
    headingLineHeight: 1.08,
    bodyLineHeight: 1.48,
  },
  {
    id: 'editorial-serif-mono',
    name: 'Archive Index',
    category: 'Minimal',
    headingFont: 'Lora',
    headingWeight: 600,
    bodyFont: 'JetBrains Mono',
    bodyWeight: 400,
    headingSample: 'Field Journal',
    bodySample: 'NOTE 04 · Warm bookish serif paired with sharp archival monospace annotations.',
    description: 'Warm book serif + archival monospace.',
    headingLetterSpacing: -0.3,
    headingLineHeight: 1.12,
    bodyLineHeight: 1.52,
  },
];

const CUSTOM_FONT_PAIRINGS_KEY = 'rupa_custom_font_pairings_v1';

export function loadCustomFontPairings(): FontPairingItem[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(CUSTOM_FONT_PAIRINGS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is FontPairingItem =>
        Boolean(item) &&
        typeof item.id === 'string' &&
        typeof item.name === 'string' &&
        typeof item.headingFont === 'string' &&
        typeof item.bodyFont === 'string'
    );
  } catch {
    return [];
  }
}

export function saveCustomFontPairings(items: FontPairingItem[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(CUSTOM_FONT_PAIRINGS_KEY, JSON.stringify(items.slice(0, 60)));
  } catch {
    // Ignore storage quota failures
  }
}

export interface FontPairingRoleSeed {
  fontFamily: string;
  fontWeight: number;
  isItalic: boolean;
  textTransform: 'none' | 'uppercase' | 'lowercase';
  letterSpacing: number;
  lineHeight: number;
  sample: string;
}

function clampNum(val: number, min: number, max: number, fallback: number): number {
  if (!Number.isFinite(val)) return fallback;
  return Math.max(min, Math.min(max, val));
}

function toRoleSeed(layer: TextLayer, maxSampleLen: number, fallbackSample: string): FontPairingRoleSeed {
  const cleanedText = (layer.text || '').replace(/\s+/g, ' ').trim();
  const transform: 'none' | 'uppercase' | 'lowercase' =
    layer.textTransform === 'uppercase' || layer.textTransform === 'lowercase'
      ? layer.textTransform
      : 'none';
  return {
    fontFamily: (layer.fontFamily || 'Plus Jakarta Sans').trim().slice(0, 80),
    fontWeight: Math.round(clampNum(Number(layer.fontWeight), 100, 900, 400) / 100) * 100,
    isItalic: layer.fontStyle === 'italic',
    textTransform: transform,
    letterSpacing: Number(clampNum(Number(layer.letterSpacing ?? 0), -20, 40, 0).toFixed(2)),
    lineHeight: Number(clampNum(Number(layer.lineHeight ?? 1.2), 0.8, 2.5, 1.2).toFixed(2)),
    sample: (cleanedText || fallbackSample).slice(0, maxSampleLen),
  };
}

/**
 * Picks Heading vs Body from exactly two selected text layers:
 * larger fontSize becomes Heading; ties break by higher vertical position (smaller y).
 */
export function extractFontPairingRoles(
  pair: [TextLayer, TextLayer]
): { heading: FontPairingRoleSeed; body: FontPairingRoleSeed } {
  const [a, b] = pair;
  const aIsHeading = a.fontSize > b.fontSize || (a.fontSize === b.fontSize && a.y <= b.y);
  const headingLayer = aIsHeading ? a : b;
  const bodyLayer = aIsHeading ? b : a;
  return {
    heading: toRoleSeed(headingLayer, 60, 'Headline Sample'),
    body: toRoleSeed(bodyLayer, 160, 'Supporting body text sample.'),
  };
}
