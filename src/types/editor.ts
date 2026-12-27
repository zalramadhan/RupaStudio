export type LayerType =
  | 'text'
  | 'image'
  | 'rect'
  | 'circle'
  | 'line'
  | 'arrow'
  | 'star'
  | 'badge'
  | 'icon'
  | 'path';

export type ToolMode = 'select' | 'hand' | 'text' | 'rect' | 'circle' | 'line' | 'pen' | 'eyedropper';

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

export type GradientType = 'linear' | 'radial';

export interface GradientStop {
  id: string;
  offset: number; // 0 to 1
  color: string; // hex color (#RRGGBB)
  opacity?: number; // 0 to 1 (default 1)
}

export interface GradientFill {
  enabled: boolean;
  from: string;
  to: string;
  angle: number;
  type?: GradientType;
  stops?: GradientStop[];
  /** Optional normalized linear start anchor (0..1 of target box). */
  startX?: number;
  startY?: number;
  /** Optional normalized linear end anchor (0..1 of target box). */
  endX?: number;
  endY?: number;
  /** Optional normalized radial center (0..1 of target box). */
  centerX?: number;
  centerY?: number;
  /** Optional radial radius relative to max(width, height) / 2 (default 0.72). */
  radius?: number;
}

export type ImageFrameShape =
  | 'none'
  | 'rounded'
  | 'circle'
  | 'pill'
  | 'arch'
  | 'diamond'
  | 'hexagon';

export type PatternMotifId =
  | 'grid'
  | 'checker'
  | 'diamond'
  | 'hex'
  | 'stripes'
  | 'chevron'
  | 'crosshatch'
  | 'basketweave'
  | 'dots'
  | 'stagger-dots'
  | 'plus'
  | 'confetti'
  | 'waves'
  | 'terrazzo'
  | 'stars'
  | 'arch';

export interface PatternConfig {
  motifId: PatternMotifId;
  fgColor: string;
  bgColor: string; // hex or 'transparent'
  scale: number; // 0.25 to 3
  rotation: number; // 0 to 360 degrees
  thickness: number; // 0.5 to 10
}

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
  backgroundGradient: GradientFill;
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
  shadowSpread?: number;
  shadowForStroke?: boolean;
  /** Non-destructive linear or radial opacity fade mask (gradient tool). */
  opacityFade?: PhotoOpacityFadeConfig;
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
  curveRadius?: number; // optional manual radius override in px (0/undefined = auto)
  curveOffset?: number; // -100 to 100 (% shift along the arc path)
  curveFlip?: boolean; // flip text to inner/opposite side of arc
  wordSpacing?: number; // -10 to 40 px
  textDecoration?: 'none' | 'underline' | 'line-through';
  kerning?: 'auto' | 'optical' | 'none';
  kerningPairs?: string; // e.g. "AV:-8, To:-4"
  textScaleX?: number; // 0.5 to 2.0
  textScaleY?: number; // 0.5 to 2.0
  baselineShift?: number; // -40 to 40 px
  autoFitBox?: boolean; // tight bounding box fitted to text content
  effect3d?: TextEffect3D;
  grainEffect?: GrainTextEffect;
  blur?: number; // 0 to 50 (quick gaussian sync)
  blurConfig?: ImageBlurConfig;
  transformConfig?: TextTransformConfig;
  filterGallery?: FilterGalleryConfig;
}

export type TextWarpStyle =
  | 'none'
  | 'arc'
  | 'wave'
  | 'flag'
  | 'bulge'
  | 'rise'
  | 'fisheye';

export interface TextTransformConfig {
  skewX: number; // -45 to 45 deg
  skewY: number; // -45 to 45 deg
  warpStyle: TextWarpStyle;
  warpAmount: number; // -100 to 100
  /** Normalized [dx, dy] offsets for TL, TR, BR, BL corners (fraction of box width/height) */
  perspectiveCorners?: [
    [number, number],
    [number, number],
    [number, number],
    [number, number],
  ];
}

export type FilterGalleryCategory =
  | 'artistic'
  | 'sketch'
  | 'glitch'
  | 'halftone'
  | 'blur'
  | 'tone';

export type FilterGalleryId =
  | 'oil-paint'
  | 'posterize'
  | 'watercolor'
  | 'cutout'
  | 'charcoal'
  | 'pencil-edge'
  | 'ink-stamp'
  | 'rgb-split'
  | 'vhs'
  | 'pixel-shift'
  | 'dot-screen'
  | 'newspaper'
  | 'crosshatch'
  | 'soft-glow'
  | 'zoom-blur'
  | 'tilt-focus'
  | 'film-fade'
  | 'duotone'
  | 'noir-contrast'
  | 'solarize';

export type FilterGalleryBlendMode =
  | 'source-over'
  | 'multiply'
  | 'screen'
  | 'overlay'
  | 'soft-light'
  | 'hard-light'
  | 'color-dodge'
  | 'color-burn'
  | 'difference'
  | 'exclusion'
  | 'hue'
  | 'saturation'
  | 'luminosity';

export interface FilterGalleryStackItem {
  uid: string;
  id: FilterGalleryId;
  enabled: boolean;
  blendMode: FilterGalleryBlendMode;
  intensity: number; // 0 to 100
  paramA: number; // 0 to 100
  paramB: number; // 0 to 100
  colorA?: string;
  colorB?: string;
}

export interface FilterGalleryConfig {
  id: FilterGalleryId;
  intensity: number; // 0 to 100
  paramA: number; // 0 to 100
  paramB: number; // 0 to 100
  colorA?: string;
  colorB?: string;
  /** Optional ordered effect stack (index 0 applied first / bottom -> last index top). */
  stack?: FilterGalleryStackItem[];
}

export type TextEffectPresetId =
  | 'none'
  | 'outline3d'
  | 'retro'
  | 'pop'
  | 'neon'
  | 'hollow'
  | 'isometric'
  | 'brutalist'
  | 'risograph'
  | 'chrome'
  | 'comic'
  | 'vapor'
  | 'stamp'
  | 'custom';

export interface TextEffect3D {
  enabled: boolean;
  presetId?: TextEffectPresetId;
  depth: number; // 0 to 60 px
  angle: number; // 0 to 360 deg
  extrudeColor: string;
  extrudeEndColor?: string;
  outerStrokeWidth: number; // 0 to 32 px
  outerStrokeColor: string;
  hollow: boolean;
  neonEnabled: boolean;
  neonColor: string;
  neonBlur: number; // 0 to 60 px
}

export type GrainMode = 'dissolve' | 'soft' | 'halftone';

export interface GrainTextEffect {
  enabled: boolean;
  mode?: GrainMode; // default 'dissolve'
  intensity: number; // 0 to 100 dissolve/soft/halftone strength
  size: number; // 0.5 to 8 px grain particle or halftone cell size
  density: number; // 0 to 100 stipple coverage / dot fill bias
  softness?: number; // 0 to 100 edge transition feathering for smoother grain
  seed: number; // deterministic random seed
  invert: boolean; // invert composited RGB channels
  duotoneEnabled?: boolean;
  shadowColor?: string;
  highlightColor?: string;
}

export type GrainEffect = GrainTextEffect;

export interface CustomTextEffectPreset {
  id: string;
  name: string;
  previewText: string;
  createdAt: number;
  fontFamily: string;
  fontWeight: number;
  fill: string;
  fillGradient?: GradientFill;
  stroke: string;
  strokeWidth: number;
  effect3d?: TextEffect3D;
  shadowEnabled?: boolean;
  shadowColor?: string;
  shadowBlur?: number;
  shadowOffsetX?: number;
  shadowOffsetY?: number;
  blurConfig?: ImageBlurConfig;
  grainEffect?: GrainEffect;
  isGlobal?: boolean;
  source?: 'cloud' | 'local' | 'global';
}

export interface SavedTextStyle {
  id: string;
  name: string;
  createdAt: number;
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
  stroke: string;
  strokeWidth: number;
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
  blendMode?: BlendMode;
  effect3d?: TextEffect3D;
  grainEffect?: GrainEffect;
  blur?: number;
  blurConfig?: ImageBlurConfig;
}

export interface SavedElement {
  id: string;
  name: string;
  src: string;
  mimeType?: 'image/png' | 'image/jpeg' | 'image/webp';
  naturalWidth: number;
  naturalHeight: number;
  createdAt: number;
  source?: 'cloud' | 'local' | 'global';
  isGlobal?: boolean;
}

export type PhotoFilterPresetId =
  | 'none'
  | 'warm'
  | 'cool'
  | 'golden'
  | 'cinema'
  | 'emerald'
  | 'sunset'
  | 'analog'
  | 'sepia'
  | 'vintage'
  | 'matte'
  | 'vivid'
  | 'fadebw'
  | 'noir';

export type BlurMode = 'none' | 'gaussian' | 'field' | 'motion' | 'radial' | 'tilt-shift';

export type RadialBlurStyle = 'zoom' | 'spin';

export interface FieldBlurPin {
  id: string;
  nx: number; // 0 to 1 relative to image width
  ny: number; // 0 to 1 relative to image height
  blur: number; // 0 to 50 px
  falloff: number; // 0.08 to 0.85 relative to min dimension
}

export interface BlurStackItem {
  id: string;
  enabled: boolean;
  mode: Exclude<BlurMode, 'none'>;
  amount: number; // 0 to 50 (gaussian/motion/radial/tilt-shift)
  angle: number; // 0 to 360 degrees (motion/tilt-shift)
  centerX: number; // 0 to 1 (radial)
  centerY: number; // 0 to 1 (radial)
  radialStyle: RadialBlurStyle;
  focusPos: number; // 0 to 1 (tilt-shift center)
  focusWidth: number; // 0.05 to 0.75 (tilt-shift sharp band)
  feather: number; // 0.05 to 0.65 (tilt-shift transition)
  pins: FieldBlurPin[];
}

export interface ImageBlurConfig {
  mode: BlurMode;
  amount: number; // 0 to 50 (gaussian/motion/radial/tilt-shift)
  angle: number; // 0 to 360 degrees (motion/tilt-shift)
  centerX: number; // 0 to 1 (radial)
  centerY: number; // 0 to 1 (radial)
  radialStyle: RadialBlurStyle;
  focusPos: number; // 0 to 1 (tilt-shift center)
  focusWidth: number; // 0.05 to 0.75 (tilt-shift sharp band)
  feather: number; // 0.05 to 0.65 (tilt-shift transition)
  pins: FieldBlurPin[];
  /** Optional multi-pass blur stack applied sequentially in array order. */
  stack?: BlurStackItem[];
}

export interface CutoutMaskConfig {
  enabled: boolean;
  /** Grayscale/alpha PNG data URL where white (255) = keep, black (0) = removed */
  maskDataUrl: string;
  /** Soft edge feather blur radius in px (0–24) */
  feather: number;
  /** Edge shrink (-10) to expand (+10) matte shift in px */
  edgeShift: number;
  /** Invert the mask (swap subject and background) */
  invert: boolean;
}

export interface PhotoOpacityFadeConfig {
  enabled: boolean;
  mode: 'linear' | 'radial';
  /** Normalized layer coords (0..1) for solid (100% opaque) anchor */
  startX: number;
  startY: number;
  /** Normalized layer coords (0..1) for faded (0% transparent) anchor */
  endX: number;
  endY: number;
  /** Fade transition softness / feather (0..1) */
  softness: number;
  /** Invert opaque/transparent sides */
  invert?: boolean;
}

export interface PhotoGradientFilterConfig {
  enabled: boolean;
  presetId?: string;
  mode: 'linear' | 'radial';
  from: string;
  to: string;
  angle: number; // 0..360 deg (linear mode)
  opacity: number; // 0..1 overlay intensity
  blendMode: BlendMode;
}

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
  blur: number; // 0 to 50 (legacy / quick gaussian sync)
  blurConfig?: ImageBlurConfig;
  grainEffect?: GrainEffect;
  grayscale: boolean;
  hue?: number; // -180 to 180
  flipX?: boolean;
  flipY?: boolean;
  cropScale?: number; // 1 to 3
  cropX?: number; // -0.5 to 0.5 (horizontal pan inside mask)
  cropY?: number; // -0.5 to 0.5 (vertical pan inside mask)
  filterPreset?: PhotoFilterPresetId;
  filterGallery?: FilterGalleryConfig;
  cutoutMask?: CutoutMaskConfig;
  /** Non-destructive linear or radial color gradient overlay filter. */
  gradientFilter?: PhotoGradientFilterConfig;
  /** Optional ID of a shape or text layer used as a non-destructive clipping mask. */
  clipMaskId?: string;
  isTexture?: boolean;
  /** Optional seamless procedural pattern configuration driving `src`. */
  patternConfig?: PatternConfig;
}

export interface FrostedGlassConfig {
  enabled: boolean;
  /** Backdrop blur radius in px (0–40) */
  blur: number;
  /** Translucent tint fill opacity percentage (0–100) */
  tintOpacity: number;
  /** Luminous specular edge border & sheen intensity (0–100) */
  borderGlow: number;
}

export type StrokeStyle = 'solid' | 'dashed' | 'dotted';
export type LineEndpointCap = 'none' | 'arrow' | 'dot' | 'bar';

export interface VectorPathNode {
  x: number;
  y: number;
  inX?: number;
  inY?: number;
  outX?: number;
  outY?: number;
  smooth?: boolean;
}

export type ResizeFramePresetId =
  | 'hollow-square'
  | 'hollow-wide'
  | 'corner-nodes'
  | 'dashed-box'
  | 'pill-circle'
  | 'text-highlight';

export type ResizeFrameHandleShape = 'square' | 'circle' | 'pill-circle' | 'selection-bar';
export type ResizeFrameHandleFill = 'solid' | 'hollow';

export interface ResizeFrameConfig {
  enabled: boolean;
  presetId?: ResizeFramePresetId;
  handleShape: ResizeFrameHandleShape;
  handleFill: ResizeFrameHandleFill;
  /** Number of box handles: 4 (corners only) or 8 (corners + edge midpoints). */
  handleCount: 4 | 8;
  /** Handle diameter / side size in px (6 to 28). */
  handleSize: number;
  /** Fill color of solid/hollow handles. */
  handleColor: string;
  /** Optional inner highlight fill color (used by Text Highlight or tinted frames). */
  fillColor?: string;
  /** Inner highlight fill opacity (0 to 1). */
  fillOpacity?: number;
}

export interface ShapeLayer extends BaseLayer {
  type: 'rect' | 'circle' | 'line' | 'arrow' | 'star' | 'badge' | 'icon' | 'path';
  iconId?: string;
  /** Optional per-slot custom colors for multi-color vector icons (e.g. { petal, stem, center }) */
  iconColors?: Record<string, string>;
  fill: string;
  fillGradient?: GradientFill;
  stroke: string;
  strokeWidth: number;
  strokeStyle?: StrokeStyle;
  cornerRadius: number;
  cornerRadii?: [number, number, number, number];
  lineStartCap?: LineEndpointCap;
  lineEndCap?: LineEndpointCap;
  pathNodes?: VectorPathNode[];
  pathClosed?: boolean;
  pathSubPaths?: Array<{ nodes: VectorPathNode[]; closed: boolean }>;
  starPoints?: number; // 3 to 24 points (default 5)
  starInnerRatio?: number; // 0 to 0.95 (default 0.44 for star, 0.82 for badge)
  grainEffect?: GrainEffect;
  frostedGlass?: FrostedGlassConfig;
  resizeFrame?: ResizeFrameConfig;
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
  | 'Event & Pengumuman'
  | 'Social & Thumbnails';

export type BuiltinTemplateCategory = Exclude<TemplateCategory, 'Semua' | 'Template Saya'>;

export interface TextTemplateLayerSpec {
  type: 'text' | 'rect' | 'circle' | 'line' | 'arrow' | 'star' | 'badge' | 'icon';
  iconId?: string;
  iconColors?: Record<string, string>;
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
  shadowSpread?: number;
  shadowForStroke?: boolean;
  opacityFade?: PhotoOpacityFadeConfig;
  stroke?: string;
  strokeWidth?: number;
  cornerRadius?: number;
  curveAngle?: number;
  filterGallery?: FilterGalleryConfig;
}

export interface TemplateBackgroundImage {
  src: string;
  name?: string;
  naturalWidth: number;
  naturalHeight: number;
  /** Normalized vertical pan inside cover crop (-0.5 to 0.5). */
  cropY?: number;
  /** Optional CSS object-position for thumbnail previews (e.g. '50% 62%'). */
  previewPosition?: string;
}

export interface TextTemplate {
  id: string;
  name: string;
  category: BuiltinTemplateCategory;
  description: string;
  previewBg: string;
  previewAccent: string;
  suggestedCanvasBg?: string;
  suggestedGradient?: GradientFill;
  backgroundImage?: TemplateBackgroundImage;
  fonts: string[];
  layers: TextTemplateLayerSpec[];
  isCustom?: boolean;
  isGlobal?: boolean;
  source?: 'cloud' | 'local' | 'global';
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

export type GraphicPresetCategory =
  | 'Badges'
  | 'Cards'
  | 'Labels'
  | 'Stickers'
  | 'Headers'
  | 'Custom';

export interface GraphicPreset {
  id: string;
  ownerId?: string;
  name: string;
  category: GraphicPresetCategory;
  layersJson: string;
  layerCount: number;
  fonts: string[];
  width: number;
  height: number;
  previewBg: string;
  previewText?: string;
  previewAccent?: string;
  createdAt: number;
  updatedAt?: number;
  source?: 'local' | 'cloud';
}
