import { GRAPHIC_PACK_ICONS } from './graphicPacks';
import { EXPRESSIVE_PACK_ICONS } from './expressivePacks';
import { TICKET_PACK_ICONS } from './ticketPacks';
import { WIREFRAME_PACK_ICONS } from './wireframePacks';
import { SWISS_PACK_ICONS } from './swissPacks';
import { RAMADHAN_PACK_ICONS } from './ramadhanPacks';
import { FLOWER_PACK_ICONS } from './flowerPacks';
import { BANNER_PACK_ICONS } from './bannerPacks';
import { BOTANICAL_SILHOUETTE_ICONS } from './botanicalSilhouettePacks';
import { MICROGRAPHICS_PACK_ICONS } from './micrographicsPacks';

export type VectorIconCategory =
  | 'Emotion'
  | 'Action'
  | 'Social'
  | 'Decor'
  | 'Bauhaus'
  | 'Blobs'
  | 'Celestial'
  | 'Ornaments'
  | 'Y2K'
  | 'Cyber'
  | 'Quirky'
  | 'Expressive'
  | 'Organic'
  | 'Doodles'
  | 'Tickets'
  | 'Wireframe'
  | 'Swiss'
  | 'Ramadhan'
  | 'Flowers'
  | 'Banners'
  | 'Matisse'
  | 'Tropical'
  | 'Cutouts'
  | 'Mini'
  | 'Decals'
  | 'Stripes'
  | 'Metaball'
  | 'Shipping';

export interface VectorColorSlot {
  id: string;
  label: string;
  defaultColor: string;
}

export interface VectorIconPath {
  d: string;
  /** Optional override for secondary detail paths (e.g. cutout/accent stroke) */
  mode?: 'fill' | 'stroke' | 'fill-stroke';
  /** Optional customizable color slot ID for multi-color elements */
  colorSlot?: string;
  strokeOnlyWidth?: number;
  fillOpacity?: number;
  fillRule?: 'nonzero' | 'evenodd';
  strokeLinecap?: 'round' | 'butt' | 'square';
  strokeLinejoin?: 'round' | 'bevel' | 'miter';
}

export interface VectorIconDef {
  id: string;
  label: string;
  category: VectorIconCategory;
  defaultColor: string;
  /** Optional customizable color slots for multi-color elements (e.g. Flowers & Plants) */
  colorSlots?: VectorColorSlot[];
  /** ViewBox width & height (defaults to 24 x 24) */
  viewBoxW?: number;
  viewBoxH?: number;
  /** Optional spawn sizing relative to canvas min dimension (preserves tall/wide aspect ratios) */
  defaultWidthRatio?: number;
  defaultHeightRatio?: number;
  paths: VectorIconPath[];
}

export const VECTOR_ICON_CATEGORIES: ('All' | VectorIconCategory)[] = [
  'All',
  'Emotion',
  'Action',
  'Social',
  'Decor',
  'Bauhaus',
  'Blobs',
  'Celestial',
  'Ornaments',
  'Y2K',
  'Cyber',
  'Quirky',
  'Expressive',
  'Organic',
  'Doodles',
  'Tickets',
  'Wireframe',
  'Swiss',
  'Ramadhan',
  'Flowers',
  'Banners',
  'Matisse',
  'Tropical',
  'Cutouts',
  'Mini',
  'Decals',
  'Stripes',
  'Metaball',
  'Shipping',
];

export const VECTOR_ICONS: VectorIconDef[] = [
  // Emotion
  {
    id: 'heart',
    label: 'Heart',
    category: 'Emotion',
    defaultColor: '#F43F5E',
    paths: [
      {
        d: 'M12 20.6C11.6 20.6 11.2 20.5 10.9 20.2C5.2 15.6 2 12.6 2 8.7C2 5.6 4.4 3.2 7.4 3.2C9.2 3.2 10.9 4.1 12 5.5C13.1 4.1 14.8 3.2 16.6 3.2C19.6 3.2 22 5.6 22 8.7C22 12.6 18.8 15.6 13.1 20.2C12.8 20.5 12.4 20.6 12 20.6Z',
      },
    ],
  },
  {
    id: 'flame',
    label: 'Flame',
    category: 'Emotion',
    defaultColor: '#F97316',
    paths: [
      {
        d: 'M12.7 2.2C13.4 5.1 11.9 7.3 10.8 8.6C10.5 8.9 10 8.8 9.8 8.4C9.4 7.6 9.3 6.7 9.4 5.8C6.6 7.8 4.8 10.8 4.8 14C4.8 18 8 21.3 12 21.3C16 21.3 19.2 18 19.2 14C19.2 9.4 16.8 5.2 12.7 2.2ZM12 18.8C10.2 18.8 8.8 17.4 8.8 15.5C8.8 14.2 9.5 13 10.8 12C11 13 11.6 13.6 12.3 13.9C13.5 13 14.1 11.9 14.2 10.5C14.9 11.8 15.2 13.6 15.2 15.5C15.2 17.4 13.8 18.8 12 18.8Z',
      },
    ],
  },
  {
    id: 'thumbs-up',
    label: 'Thumbs Up',
    category: 'Emotion',
    defaultColor: '#84CC16',
    paths: [
      {
        d: 'M2.5 10.2H6.2V20.5H2.5C1.9 20.5 1.5 20.1 1.5 19.5V11.2C1.5 10.6 1.9 10.2 2.5 10.2Z',
      },
      {
        d: 'M8 10.2L12.1 2.9C12.5 2.2 13.4 2 14.1 2.3C15.1 2.8 15.6 3.9 15.3 5L14.3 9H19.8C21.2 9 22.3 10.3 21.9 11.7L20.1 18.4C19.8 19.6 18.7 20.5 17.4 20.5H8V10.2Z',
      },
    ],
  },
  {
    id: 'bolt',
    label: 'Bolt',
    category: 'Emotion',
    defaultColor: '#FACC15',
    paths: [
      {
        d: 'M13.6 2L4.2 13.4H11.2L10.4 22L19.8 10.6H12.8L13.6 2Z',
      },
    ],
  },
  {
    id: 'smile',
    label: 'Smile',
    category: 'Emotion',
    defaultColor: '#FBBF24',
    paths: [
      {
        d: 'M12 2C6.5 2 2 6.5 2 12C2 17.5 6.5 22 12 22C17.5 22 22 17.5 22 12C22 6.5 17.5 2 12 2ZM8.5 8.5C9.3 8.5 10 9.2 10 10C10 10.8 9.3 11.5 8.5 11.5C7.7 11.5 7 10.8 7 10C7 9.2 7.7 8.5 8.5 8.5ZM15.5 8.5C16.3 8.5 17 9.2 17 10C17 10.8 16.3 11.5 15.5 11.5C14.7 11.5 14 10.8 14 10C14 9.2 14.7 8.5 15.5 8.5ZM12 18C9.2 18 7 16.2 6.3 13.8H17.7C17 16.2 14.8 18 12 18Z',
      },
    ],
  },
  {
    id: 'trophy',
    label: 'Trophy',
    category: 'Emotion',
    defaultColor: '#EAB308',
    paths: [
      {
        d: 'M6 3H18V4.5H20.8C21.2 4.5 21.5 4.8 21.5 5.2C21.5 8.7 19.6 11.1 17 11.6C16.3 13.6 14.8 15 13 15.4V18H16.5V20.5H7.5V18H11V15.4C9.2 15 7.7 13.6 7 11.6C4.4 11.1 2.5 8.7 2.5 5.2C2.5 4.8 2.8 4.5 3.2 4.5H6V3ZM6 6.5H4.7C4.9 8.1 5.6 9.2 6.5 9.6C6.2 8.7 6 7.6 6 6.5ZM18 6.5C18 7.6 17.8 8.7 17.5 9.6C18.4 9.2 19.1 8.1 19.3 6.5H18Z',
      },
    ],
  },

  // Action
  {
    id: 'arrow-curve-right',
    label: 'Curved Arrow',
    category: 'Action',
    defaultColor: '#84CC16',
    paths: [
      {
        d: 'M3.2 18.8C3.2 12.1 8.5 7.2 15.6 7.2H16.4V3.6L22 9.4L16.4 15.2V11.6H15.2C10.4 11.6 6.6 14.3 5.2 19.3C5 20 3.2 19.8 3.2 18.8Z',
      },
    ],
  },
  {
    id: 'arrow-curve-down',
    label: 'Down Arrow',
    category: 'Action',
    defaultColor: '#38BDF8',
    paths: [
      {
        d: 'M4.5 4.2C10.8 4.2 15.4 8.6 15.8 14.8V15.4H19.4L13.6 21L7.8 15.4H11.4V14.7C11.1 10.6 8.6 7.5 4.1 6.3C3.3 6 3.5 4.2 4.5 4.2Z',
      },
    ],
  },
  {
    id: 'check-badge',
    label: 'Verified',
    category: 'Action',
    defaultColor: '#22C55E',
    paths: [
      {
        d: 'M12 2L14.7 3.8L18 3.6L19.1 6.7L21.9 8.4L21.2 11.6L22 14.8L19.4 16.9L18.4 20L15.1 20.1L12.5 22L9.5 20.6L6.3 21.1L4.7 18.2L2 16.4L2.9 13.2L2 10L4.7 7.9L5.9 4.8L9.2 4.6L12 2ZM10.7 16.1L16.9 9.9L15.4 8.4L10.7 13.1L8.5 10.9L7 12.4L10.7 16.1Z',
      },
    ],
  },
  {
    id: 'cursor',
    label: 'Cursor',
    category: 'Action',
    defaultColor: '#FFFFFF',
    paths: [
      {
        d: 'M5 2.5L19.8 11.8L12.8 13.5L9.8 20.5L5 2.5Z',
      },
    ],
  },
  {
    id: 'play-circle',
    label: 'Play',
    category: 'Action',
    defaultColor: '#A3E635',
    paths: [
      {
        d: 'M12 2C6.5 2 2 6.5 2 12C2 17.5 6.5 22 12 22C17.5 22 22 17.5 22 12C22 6.5 17.5 2 12 2ZM9.8 16.4V7.6L16.6 12L9.8 16.4Z',
      },
    ],
  },
  {
    id: 'tag',
    label: 'Price Tag',
    category: 'Action',
    defaultColor: '#EC4899',
    paths: [
      {
        d: 'M3 4.5C3 3.7 3.7 3 4.5 3H11.2C11.6 3 12 3.2 12.3 3.4L20.6 11.7C21.2 12.3 21.2 13.2 20.6 13.8L13.8 20.6C13.2 21.2 12.3 21.2 11.7 20.6L3.4 12.3C3.2 12 3 11.6 3 11.2V4.5ZM8.2 9.2C9 9.2 9.7 8.5 9.7 7.7C9.7 6.9 9 6.2 8.2 6.2C7.4 6.2 6.7 6.9 6.7 7.7C6.7 8.5 7.4 9.2 8.2 9.2Z',
      },
    ],
  },

  // Social
  {
    id: 'chat-bubble',
    label: 'Chat Bubble',
    category: 'Social',
    defaultColor: '#FFFFFF',
    paths: [
      {
        d: 'M12 3C6.5 3 2 6.8 2 11.4C2 13.7 3.1 15.8 5 17.3L3.7 21.2L8.4 19.1C9.5 19.5 10.7 19.7 12 19.7C17.5 19.7 22 16 22 11.4C22 6.8 17.5 3 12 3Z',
      },
    ],
  },
  {
    id: 'chat-heart',
    label: 'Heart Bubble',
    category: 'Social',
    defaultColor: '#FB7185',
    paths: [
      {
        d: 'M12 3C6.5 3 2 6.8 2 11.4C2 13.7 3.1 15.8 5 17.3L3.7 21.2L8.4 19.1C9.5 19.5 10.7 19.7 12 19.7C17.5 19.7 22 16 22 11.4C22 6.8 17.5 3 12 3ZM12 15.2C11.8 15.2 11.6 15.1 11.4 15C9 13 7.7 11.7 7.7 10C7.7 8.7 8.8 7.6 10.1 7.6C10.9 7.6 11.6 8 12 8.6C12.4 8 13.1 7.6 13.9 7.6C15.2 7.6 16.3 8.7 16.3 10C16.3 11.7 15 13 12.6 15C12.4 15.1 12.2 15.2 12 15.2Z',
      },
    ],
  },
  {
    id: 'pin',
    label: 'Location Pin',
    category: 'Social',
    defaultColor: '#EF4444',
    paths: [
      {
        d: 'M12 2C7.8 2 4.5 5.3 4.5 9.5C4.5 14.9 12 22 12 22C12 22 19.5 14.9 19.5 9.5C19.5 5.3 16.2 2 12 2ZM12 12.5C10.3 12.5 9 11.2 9 9.5C9 7.8 10.3 6.5 12 6.5C13.7 6.5 15 7.8 15 9.5C15 11.2 13.7 12.5 12 12.5Z',
      },
    ],
  },
  {
    id: 'send',
    label: 'Send',
    category: 'Social',
    defaultColor: '#38BDF8',
    paths: [
      {
        d: 'M21.4 3.2C21.8 3.6 21.9 4.2 21.7 4.7L14.5 21.1C14.1 21.9 13 21.9 12.6 21.1L9.6 14.4L2.9 11.4C2.1 11 2.1 9.9 2.9 9.5L19.3 2.3C19.8 2.1 20.4 2.2 20.8 2.6L21.4 3.2ZM11.3 13.4L13.5 18.2L18.4 6.9L11.3 13.4Z',
      },
    ],
  },
  {
    id: 'bookmark',
    label: 'Bookmark',
    category: 'Social',
    defaultColor: '#F59E0B',
    paths: [
      {
        d: 'M6 2.5C5.2 2.5 4.5 3.2 4.5 4V21.5L12 17.2L19.5 21.5V4C19.5 3.2 18.8 2.5 18 2.5H6Z',
      },
    ],
  },
  {
    id: 'camera',
    label: 'Camera',
    category: 'Social',
    defaultColor: '#E5E7EB',
    paths: [
      {
        d: 'M9.2 3.5L7.6 5.5H4C2.9 5.5 2 6.4 2 7.5V18.5C2 19.6 2.9 20.5 4 20.5H20C21.1 20.5 22 19.6 22 18.5V7.5C22 6.4 21.1 5.5 20 5.5H16.4L14.8 3.5H9.2ZM12 17.5C9.2 17.5 7 15.3 7 12.5C7 9.7 9.2 7.5 12 7.5C14.8 7.5 17 9.7 17 12.5C17 15.3 14.8 17.5 12 17.5ZM12 15.3C13.5 15.3 14.8 14 14.8 12.5C14.8 11 13.5 9.7 12 9.7C10.5 9.7 9.2 11 9.2 12.5C9.2 14 10.5 15.3 12 15.3Z',
      },
    ],
  },
  {
    id: 'bell',
    label: 'Notification',
    category: 'Social',
    defaultColor: '#FACC15',
    paths: [
      {
        d: 'M12 2.2C11.2 2.2 10.5 2.9 10.5 3.7V4.3C7.4 5 5.2 7.8 5.2 11V15.5L3.2 17.5V18.8H20.8V17.5L18.8 15.5V11C18.8 7.8 16.6 5 13.5 4.3V3.7C13.5 2.9 12.8 2.2 12 2.2ZM9.8 20C10.2 21.2 11 22 12 22C13 22 13.8 21.2 14.2 20H9.8Z',
      },
    ],
  },

  // Decor
  {
    id: 'sparkle',
    label: 'Sparkle',
    category: 'Decor',
    defaultColor: '#A3E635',
    paths: [
      {
        d: 'M11.5 2C12 6.8 14.2 9 19 9.5C14.2 10 12 12.2 11.5 17C11 12.2 8.8 10 4 9.5C8.8 9 11 6.8 11.5 2Z',
      },
      {
        d: 'M18.5 13.5C18.8 16 19.8 17 22 17.3C19.8 17.6 18.8 18.6 18.5 21C18.2 18.6 17.2 17.6 15 17.3C17.2 17 18.2 16 18.5 13.5Z',
      },
    ],
  },
  {
    id: 'crown',
    label: 'Crown',
    category: 'Decor',
    defaultColor: '#FACC15',
    paths: [
      {
        d: 'M2.5 18.2L4.2 7.2L8.9 11.6L12 5.2L15.1 11.6L19.8 7.2L21.5 18.2H2.5ZM3 19.8H21V21.5H3V19.8Z',
      },
    ],
  },
  {
    id: 'sun',
    label: 'Sun',
    category: 'Decor',
    defaultColor: '#FBBF24',
    paths: [
      {
        d: 'M12 7.2C9.3 7.2 7.2 9.3 7.2 12C7.2 14.7 9.3 16.8 12 16.8C14.7 16.8 16.8 14.7 16.8 12C16.8 9.3 14.7 7.2 12 7.2Z',
      },
      {
        d: 'M12 2V4.5M12 19.5V22M4.5 12H2M22 12H19.5M6.3 6.3L4.6 4.6M19.4 19.4L17.7 17.7M17.7 6.3L19.4 4.6M4.6 19.4L6.3 17.7',
        mode: 'stroke',
        strokeOnlyWidth: 2,
        strokeLinecap: 'round',
      },
    ],
  },
  {
    id: 'moon',
    label: 'Moon',
    category: 'Decor',
    defaultColor: '#C4B5FD',
    paths: [
      {
        d: 'M19.8 14.9C18.7 15.4 17.4 15.6 16.1 15.6C11.4 15.6 7.7 11.9 7.7 7.2C7.7 5.6 8.2 4 9 2.7C5.1 3.9 2.3 7.6 2.3 12C2.3 17.3 6.6 21.7 12 21.7C15.8 21.7 19.1 19.5 20.7 16.3C21 15.6 20.5 14.6 19.8 14.9Z',
      },
    ],
  },
  {
    id: 'cloud',
    label: 'Cloud',
    category: 'Decor',
    defaultColor: '#E2E8F0',
    paths: [
      {
        d: 'M6.8 19.2H17.6C20 19.2 22 17.3 22 14.9C22 12.7 20.3 10.9 18.2 10.6C17.6 7.2 14.6 4.7 11.1 4.7C7.6 4.7 4.7 7.2 4.1 10.5C2.8 11.2 2 12.7 2 14.4C2 17 4.1 19.2 6.8 19.2Z',
      },
    ],
  },
  {
    id: 'gift',
    label: 'Gift',
    category: 'Decor',
    defaultColor: '#F472B6',
    paths: [
      {
        d: 'M3 8.5H11V11.5H3V8.5ZM13 8.5H21V11.5H13V8.5ZM4 13H11V21H5C4.4 21 4 20.6 4 20V13ZM13 13H20V20C20 20.6 19.6 21 19 21H13V13ZM12 7.5H6.5C5.1 7.5 4 6.4 4 5C4 3.6 5.1 2.5 6.5 2.5C8.5 2.5 10.8 4.4 12 7.5ZM12 7.5H17.5C18.9 7.5 20 6.4 20 5C20 3.6 18.9 2.5 17.5 2.5C15.5 2.5 13.2 4.4 12 7.5Z',
      },
    ],
  },
  {
    id: 'shield',
    label: 'Shield',
    category: 'Decor',
    defaultColor: '#14B8A6',
    paths: [
      {
        d: 'M12 2L4 5.4V11.2C4 16.5 7.4 21.1 12 22.5C16.6 21.1 20 16.5 20 11.2V5.4L12 2ZM10.8 16L7.3 12.5L8.7 11.1L10.8 13.2L15.3 8.7L16.7 10.1L10.8 16Z',
      },
    ],
  },
  {
    id: 'music',
    label: 'Music',
    category: 'Decor',
    defaultColor: '#A78BFA',
    paths: [
      {
        d: 'M9 17.6C9 19.5 7.4 21 5.5 21C3.6 21 2 19.5 2 17.6C2 15.7 3.6 14.2 5.5 14.2C6.1 14.2 6.7 14.4 7.2 14.6V5.5L20 3V15.6C20 17.5 18.4 19 16.5 19C14.6 19 13 17.5 13 15.6C13 13.7 14.6 12.2 16.5 12.2C17.1 12.2 17.7 12.4 18.2 12.6V6.8L9 8.6V17.6Z',
      },
    ],
  },
  ...GRAPHIC_PACK_ICONS,
  ...EXPRESSIVE_PACK_ICONS,
  ...TICKET_PACK_ICONS,
  ...WIREFRAME_PACK_ICONS,
  ...SWISS_PACK_ICONS,
  ...RAMADHAN_PACK_ICONS,
  ...FLOWER_PACK_ICONS,
  ...BANNER_PACK_ICONS,
  ...BOTANICAL_SILHOUETTE_ICONS,
  ...MICROGRAPHICS_PACK_ICONS,
];

export const VECTOR_ICON_MAP: Record<string, VectorIconDef> = Object.fromEntries(
  VECTOR_ICONS.map((icon) => [icon.id, icon]),
);

/** Returns a fresh map of default slot colors for multi-color icons, or undefined for single-color icons */
export function getDefaultIconColors(def: VectorIconDef): Record<string, string> | undefined {
  if (!def.colorSlots || def.colorSlots.length === 0) return undefined;
  const map: Record<string, string> = {};
  for (const slot of def.colorSlots) {
    map[slot.id] = slot.defaultColor;
  }
  return map;
}

/** Resolves the effective fill/stroke color for a specific path inside a vector icon */
export function resolveIconPathColor(
  def: VectorIconDef,
  path: VectorIconPath,
  iconColors?: Record<string, string>,
  fallbackColor?: string,
): string {
  if (path.colorSlot && def.colorSlots && def.colorSlots.length > 0) {
    const custom = iconColors?.[path.colorSlot];
    if (custom) return custom;
    const slot = def.colorSlots.find((s) => s.id === path.colorSlot);
    if (slot) return slot.defaultColor;
  }
  return fallbackColor ?? def.defaultColor;
}

export type VectorIconThemeId =
  | 'geometric-swiss'
  | 'organic-abstract'
  | 'y2k-wireframe'
  | 'ornaments-tickets'
  | 'icons-stickers'
  | 'ramadhan'
  | 'flowers'
  | 'banners-ribbons'
  | 'botanical-silhouettes'
  | 'micrographics';

export interface VectorIconThemeDef {
  id: VectorIconThemeId;
  label: string;
  subtitle: string;
  categories: VectorIconCategory[];
  previewIds: [string, string, string, string];
}

export const VECTOR_ICON_THEMES: VectorIconThemeDef[] = [
  {
    id: 'geometric-swiss',
    label: 'Geometric & Swiss',
    subtitle: 'Swiss · Bauhaus',
    categories: ['Swiss', 'Bauhaus'],
    previewIds: [
      'sw-01-split-bloom',
      'sw-07-expand-x',
      'bh-concentric-arcs',
      'sw-42-dot-frame',
    ],
  },
  {
    id: 'organic-abstract',
    label: 'Organic & Abstract',
    subtitle: 'Expressive · Organic · Blobs · Quirky',
    categories: ['Expressive', 'Organic', 'Blobs', 'Quirky'],
    previewIds: [
      'mx-cookie-9',
      'mx-very-sunny',
      'bl-daisy-eight',
      'og-coral-leaf',
    ],
  },
  {
    id: 'y2k-wireframe',
    label: 'Y2K & Wireframe',
    subtitle: 'Wireframe · Y2K · Cyber',
    categories: ['Wireframe', 'Y2K', 'Cyber'],
    previewIds: [
      'wf-star-globe-round',
      'y2-atomic-orbit',
      'wf-shuriken-cross',
      'cy-orbital-eye',
    ],
  },
  {
    id: 'ornaments-tickets',
    label: 'Ornaments & Tickets',
    subtitle: 'Ornaments · Celestial · Doodles · Tickets',
    categories: ['Ornaments', 'Celestial', 'Doodles', 'Tickets'],
    previewIds: [
      'or-mandala-octa',
      'tk-stub-dashed',
      'cl-burst-twelve',
      'dd-bouncy-wave',
    ],
  },
  {
    id: 'icons-stickers',
    label: 'Icons & Stickers',
    subtitle: 'Emotion · Action · Social · Decor',
    categories: ['Emotion', 'Action', 'Social', 'Decor'],
    previewIds: ['heart', 'bolt', 'sparkle', 'crown'],
  },
  {
    id: 'ramadhan',
    label: 'Ramadhan',
    subtitle: 'Lantern · Mosque · Arch · Quran',
    categories: ['Ramadhan'],
    previewIds: [
      'rm-crescent-star',
      'rm-hanging-fanous',
      'rm-grand-mosque',
      'rm-rub-el-hizb',
    ],
  },
  {
    id: 'flowers',
    label: 'Flowers & Plants',
    subtitle: 'Bloom · Stem · Bush · Botanical',
    categories: ['Flowers'],
    previewIds: [
      'fl-tulip-trio',
      'fl-bush-cloud',
      'fl-flat-daisy',
      'fl-bot-olive',
    ],
  },
  {
    id: 'banners-ribbons',
    label: 'Banners & Ribbons',
    subtitle: '3D Fold · Plaque · Seal · Tag',
    categories: ['Banners'],
    previewIds: [
      'bn-3d-arch-twin',
      'bn-geo-classic-wrap',
      'bn-plq-bracket-oval',
      'bn-seal-rosette-twin',
    ],
  },
  {
    id: 'botanical-silhouettes',
    label: 'Botanical Silhouettes',
    subtitle: 'Matisse · Tropical · Cutouts · Mini',
    categories: ['Matisse', 'Tropical', 'Cutouts', 'Mini'],
    previewIds: [
      'bt-mt-leafy-branch',
      'bt-tr-monstera-leaf',
      'bt-ct-ginkgo-leaf',
      'bt-mn-crescent-moon',
    ],
  },
  {
    id: 'micrographics',
    label: 'Micrographics',
    subtitle: 'Decals · Stripes · Metaball · Shipping',
    categories: ['Decals', 'Stripes', 'Metaball', 'Shipping'],
    previewIds: [
      'mc-sw-globe-wire',
      'mc-st-chevron-left',
      'mc-mb-cross',
      'mc-sh-01',
    ],
  },
];

