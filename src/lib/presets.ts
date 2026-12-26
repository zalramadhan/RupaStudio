import type { SocialPreset } from '../types/editor';

export const SOCIAL_PRESETS: SocialPreset[] = [
  {
    id: 'ig-post',
    name: 'Instagram Post',
    platform: 'Instagram',
    width: 1080,
    height: 1080,
    ratioLabel: '1:1',
  },
  {
    id: 'ig-portrait',
    name: 'Instagram Portrait',
    platform: 'Instagram',
    width: 1080,
    height: 1350,
    ratioLabel: '4:5',
  },
  {
    id: 'ig-story',
    name: 'Story / Reels / TikTok',
    platform: 'TikTok & Reels',
    width: 1080,
    height: 1920,
    ratioLabel: '9:16',
  },
  {
    id: 'yt-thumb',
    name: 'YouTube Thumbnail',
    platform: 'YouTube',
    width: 1280,
    height: 720,
    ratioLabel: '16:9',
  },
  {
    id: 'x-post',
    name: 'X / Twitter Post',
    platform: 'X / Twitter',
    width: 1600,
    height: 900,
    ratioLabel: '16:9',
  },
  {
    id: 'li-post',
    name: 'LinkedIn Post',
    platform: 'LinkedIn',
    width: 1200,
    height: 627,
    ratioLabel: '1.91:1',
  },
  {
    id: 'fb-cover',
    name: 'Facebook Cover',
    platform: 'Facebook',
    width: 820,
    height: 312,
    ratioLabel: '2.6:1',
  },
  {
    id: 'pin-standard',
    name: 'Pinterest Pin',
    platform: 'Pinterest',
    width: 1000,
    height: 1500,
    ratioLabel: '2:3',
  },
];

export interface SamplePhoto {
  id: string;
  title: string;
  category: string;
  src: string;
  width: number;
  height: number;
}

const ASSET_BASE = import.meta.env.BASE_URL || './';

export const SAMPLE_PHOTOS: SamplePhoto[] = [
  {
    id: 'sample-coffee',
    title: 'Editorial Pour-Over Coffee',
    category: 'Food & Drink',
    src: `${ASSET_BASE}src/assets/images/sample_coffee_editorial_1797672185038.jpg`,
    width: 1200,
    height: 900,
  },
  {
    id: 'sample-fashion',
    title: 'Concrete Studio Portrait',
    category: 'Fashion',
    src: `${ASSET_BASE}src/assets/images/sample_fashion_portrait_1797672184875.jpg`,
    width: 900,
    height: 1200,
  },
  {
    id: 'sample-skincare',
    title: 'Amber Serum Bottle',
    category: 'Product',
    src: `${ASSET_BASE}src/assets/images/sample_product_skincare_1797672184427.jpg`,
    width: 1080,
    height: 1080,
  },
  {
    id: 'sample-arch',
    title: 'Blue Dusk Pavilion',
    category: 'Architecture',
    src: `${ASSET_BASE}src/assets/images/sample_architecture_night_1797672184224.jpg`,
    width: 1600,
    height: 900,
  },
];

export const SOLID_BACKGROUNDS = [
  '#F4F3EF',
  '#FFFFFF',
  '#EAE6DF',
  '#151820',
  '#0C0D10',
  '#1E293B',
  '#172554',
  '#14532D',
  '#3F1D2B',
  '#422006',
  '#27272A',
  '#D6CFC4',
];

export interface GradientPresetItem {
  name: string;
  from: string;
  to: string;
  angle: number;
  type?: 'linear' | 'radial';
  stops?: Array<{ offset: number; color: string; opacity?: number }>;
  centerX?: number;
  centerY?: number;
  radius?: number;
}

export const GRADIENT_PRESETS: GradientPresetItem[] = [
  { name: 'Midnight Slate', from: '#0F172A', to: '#1E293B', angle: 135 },
  { name: 'Deep Cobalt', from: '#0B132B', to: '#1D4ED8', angle: 135 },
  { name: 'Warm Obsidian', from: '#1A1614', to: '#3B2F2A', angle: 160 },
  { name: 'Editorial Cream', from: '#F7F5F0', to: '#E6DFD3', angle: 180 },
  {
    name: 'Aurora Lime',
    type: 'linear',
    from: '#D9F99D',
    to: '#065F46',
    angle: 135,
    stops: [
      { offset: 0, color: '#D9F99D', opacity: 1 },
      { offset: 0.45, color: '#4ADE80', opacity: 1 },
      { offset: 1, color: '#065F46', opacity: 1 },
    ],
  },
  {
    name: 'Sunset Prism',
    type: 'linear',
    from: '#FDE047',
    to: '#7C3AED',
    angle: 120,
    stops: [
      { offset: 0, color: '#FDE047', opacity: 1 },
      { offset: 0.5, color: '#F97316', opacity: 1 },
      { offset: 1, color: '#7C3AED', opacity: 1 },
    ],
  },
  {
    name: 'Lime Spotlight',
    type: 'radial',
    from: '#A3E635',
    to: '#0A0D07',
    angle: 0,
    centerX: 0.5,
    centerY: 0.35,
    radius: 0.9,
    stops: [
      { offset: 0, color: '#A3E635', opacity: 1 },
      { offset: 0.42, color: '#1E3A1E', opacity: 1 },
      { offset: 1, color: '#090B09', opacity: 1 },
    ],
  },
  {
    name: 'Amber Halo',
    type: 'radial',
    from: '#FDE68A',
    to: '#1C1917',
    angle: 0,
    centerX: 0.5,
    centerY: 0.5,
    radius: 0.85,
    stops: [
      { offset: 0, color: '#FDE68A', opacity: 1 },
      { offset: 0.45, color: '#EA580C', opacity: 1 },
      { offset: 1, color: '#1C1917', opacity: 1 },
    ],
  },
  { name: 'Forest Dusk', from: '#0F241C', to: '#1F4B3C', angle: 145 },
  { name: 'Crimson Velvet', from: '#2A0F1A', to: '#6B1D36', angle: 135 },
  { name: 'Amber Dusk', from: '#1F130B', to: '#9A4419', angle: 130 },
  { name: 'Cool Mist', from: '#E2E8F0', to: '#CBD5E1', angle: 180 },
];

export const QUICK_SWATCHES = [
  '#FFFFFF',
  '#F4F3EF',
  '#111318',
  '#1E293B',
  '#3B82F6',
  '#10B981',
  '#F59E0B',
  '#EF4444',
  '#EC4899',
  '#A855F7',
  '#EAB308',
  '#94A3B8',
];
