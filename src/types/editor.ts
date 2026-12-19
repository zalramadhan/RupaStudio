export type LayerType = 'text' | 'image' | 'rect' | 'circle' | 'line' | 'arrow' | 'star' | 'badge';

export type BlendMode =
  | 'source-over'
  | 'multiply'
  | 'screen'
  | 'overlay'
  | 'darken'
  | 'lighten'
  | 'soft-light'
  | 'hard-light'
  | 'difference';

export interface GradientFill {
  enabled: boolean;
  from: string;
  to: string;
  angle: number;
}

export type ImageFrameShape =
  | 'none'
  | 'rounded'
  | 'circle'
  | 'pill'
  | 'arch'
  | 'diamond'
  | 'hexagon';

export type FontCategory =
  | 'Sans Serif'
  | 'Serif'
  | 'Display'
  | 'Handwriting'
  | 'Monospace';

export interface GoogleFontMeta {
  family: string;
  category: FontCategory;
  weights: number[];
  popularity: number;
  hasItalic?: boolean;
}

export interface CanvasConfig {
  width: number;
  height: number;
  presetId: string;
  backgroundColor: string;
  backgroundGradient: {
    enabled: boolean;
    from: string;
    to: string;
    angle: number;
  };
}

export interface Slide {
  id: string;
  name: string;
  canvas: CanvasConfig;
  layers: CanvasLayer[];
}

export interface BaseLayer {
  id: string;
  type: LayerType;
  name: string;
  x: number;
  y: number;
  width: number;
  height: number;
  rotation: number;
  opacity: number;
  visible: boolean;
  locked: boolean;
  groupId?: string;
  blendMode?: BlendMode;
  shadowEnabled?: boolean;
  shadowColor?: string;
  shadowBlur?: number;
  shadowOffsetX?: number;
  shadowOffsetY?: number;
  shadowOpacity?: number;
}

export interface TextLayer extends BaseLayer {
  type: 'text';
  text: string;
  fontFamily: string;
  fontSize: number;
  fontWeight: number;
  fontStyle: 'normal' | 'italic';
  textAlign: 'left' | 'center' | 'right';
  lineHeight: number;
  letterSpacing: number;
  fill: string;
  fillGradient?: GradientFill;
  textTransform: 'none' | 'uppercase' | 'lowercase';
  backgroundColor: string;
  backgroundOpacity: number;
  backgroundPadding: number;
  backgroundRadius: number;
  shadowEnabled: boolean;
  shadowColor: string;
  shadowBlur: number;
  shadowOffsetX?: number;
  shadowOffsetY: number;
  shadowOpacity?: number;
  stroke: string;
  strokeWidth: number;
  curveAngle?: number; // -360 to 360 degrees
}

export interface SavedElement {
  id: string;
  name: string;
  src: string;
  mimeType?: 'image/png' | 'image/jpeg' | 'image/webp';
  naturalWidth: number;
  naturalHeight: number;
  createdAt: number;
  source?: 'cloud' | 'local';
}

export type PhotoFilterPresetId =
  | 'none'
  | 'warm'
  | 'cool'
  | 'vintage'
  | 'noir'
  | 'vivid'
  | 'matte';

export interface ImageLayer extends BaseLayer {
  type: 'image';
  assetId?: string;
  src: string;
  naturalWidth: number;
  naturalHeight: number;
  cornerRadius: number;
  frameShape?: ImageFrameShape;
  brightness: number; // -1 to 1
  contrast: number; // -100 to 100
  saturation: number; // -2 to 2
  blur: number; // 0 to 40
  grayscale: boolean;
  hue?: number; // -180 to 180
  flipX?: boolean;
  flipY?: boolean;
  cropScale?: number; // 1 to 3
  cropX?: number; // -0.5 to 0.5 (horizontal pan inside mask)
  cropY?: number; // -0.5 to 0.5 (vertical pan inside mask)
  filterPreset?: PhotoFilterPresetId;
}

export interface ShapeLayer extends BaseLayer {
  type: 'rect' | 'circle' | 'line' | 'arrow' | 'star' | 'badge';
  fill: string;
  fillGradient?: GradientFill;
  stroke: string;
  strokeWidth: number;
  cornerRadius: number;
}

export type CanvasLayer = TextLayer | ImageLayer | ShapeLayer;

export type SocialPlatform =
  | 'Instagram'
  | 'TikTok & Reels'
  | 'YouTube'
  | 'X / Twitter'
  | 'LinkedIn'
  | 'Facebook'
  | 'Pinterest';

export interface SocialPreset {
  id: string;
  name: string;
  platform: SocialPlatform | 'Kustom';
  width: number;
  height: number;
  ratioLabel: string;
}

export type TemplateCategory =
  | 'Semua'
  | 'Template Saya'
  | 'Editorial & Poster'
  | 'Promosi Bisnis & Katalog'
  | 'Quote & Storytelling'
  | 'Edukasi & Carousel'
  | 'Event & Pengumuman';

export type BuiltinTemplateCategory = Exclude<TemplateCategory, 'Semua' | 'Template Saya'>;

export interface TextTemplateLayerSpec {
  type: 'text' | 'rect' | 'circle' | 'line' | 'arrow' | 'star' | 'badge';
  name: string;
  // Normalized coordinates (0..1 relative to canvas width/height)
  nx: number;
  ny: number;
  nw: number;
  nh: number;
  rotation?: number;
  opacity?: number;
  blendMode?: BlendMode;
  // Text props
  text?: string;
  fontFamily?: string;
  /** Size scaled relative to min(canvasW, canvasH) / 1080 */
  baseFontSize?: number;
  fontWeight?: number;
  fontStyle?: 'normal' | 'italic';
  textAlign?: 'left' | 'center' | 'right';
  lineHeight?: number;
  letterSpacing?: number;
  fill?: string;
  fillGradient?: GradientFill;
  textTransform?: 'none' | 'uppercase' | 'lowercase';
  backgroundColor?: string;
  backgroundOpacity?: number;
  backgroundPadding?: number;
  backgroundRadius?: number;
  shadowEnabled?: boolean;
  shadowColor?: string;
  shadowBlur?: number;
  shadowOffsetX?: number;
  shadowOffsetY?: number;
  shadowOpacity?: number;
  stroke?: string;
  strokeWidth?: number;
  cornerRadius?: number;
  curveAngle?: number;
}

export interface TextTemplate {
  id: string;
  name: string;
  category: BuiltinTemplateCategory;
  description: string;
  previewBg: string;
  previewAccent: string;
  suggestedCanvasBg?: string;
  suggestedGradient?: {
    enabled: boolean;
    from: string;
    to: string;
    angle: number;
  };
  fonts: string[];
  layers: TextTemplateLayerSpec[];
  isCustom?: boolean;
  source?: 'cloud' | 'local';
  createdAt?: number;
}

export interface SavedProjectMeta {
  id: string;
  title: string;
  slideCount: number;
  width: number;
  height: number;
  thumbnailDataUrl: string;
  activeSlideId: string;
  createdAt: number;
  updatedAt: number;
  source?: 'cloud' | 'local';
}

export interface SavedProject extends SavedProjectMeta {
  slides: Slide[];
}

export interface BrandKit {
  brandName: string;
  colors: string[];
  primaryFont: string;
  secondaryFont: string;
  logoSrc?: string;
  logoWidth?: number;
  logoHeight?: number;
  updatedAt: number;
  source?: 'cloud' | 'local';
}
