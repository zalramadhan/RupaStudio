import type {
  BlendMode,
  CanvasLayer,
  GradientFill,
  GrainEffect,
  ImageBlurConfig,
  ImageFrameShape,
  PhotoFilterPresetId,
  PhotoOpacityFadeConfig,
  SavedTextStyle,
  TextEffect3D,
  TextLayer,
} from '../types/editor';
import { cloneGradientFill } from './gradientUtils';

export interface CopiedLayerStyle {
  sourceType: CanvasLayer['type'];
  opacity: number;
  blendMode?: BlendMode;
  shadowEnabled?: boolean;
  shadowColor?: string;
  shadowBlur?: number;
  shadowOffsetX?: number;
  shadowOffsetY?: number;
  shadowOpacity?: number;
  shadowSpread?: number;
  shadowForStroke?: boolean;
  grainEffect?: GrainEffect;
  blur?: number;
  blurConfig?: ImageBlurConfig;
  opacityFade?: PhotoOpacityFadeConfig;
  // Shared visual fill/stroke
  fill?: string;
  fillGradient?: GradientFill;
  stroke?: string;
  strokeWidth?: number;
  cornerRadius?: number;
  // Text-specific
  fontFamily?: string;
  fontSize?: number;
  fontWeight?: number;
  fontStyle?: 'normal' | 'italic';
  textAlign?: 'left' | 'center' | 'right';
  lineHeight?: number;
  letterSpacing?: number;
  textTransform?: 'none' | 'uppercase' | 'lowercase';
  backgroundColor?: string;
  backgroundOpacity?: number;
  backgroundPadding?: number;
  backgroundRadius?: number;
  effect3d?: TextEffect3D;
  // Image-specific
  frameShape?: ImageFrameShape;
  brightness?: number;
  contrast?: number;
  saturation?: number;
  grayscale?: boolean;
  hue?: number;
  filterPreset?: PhotoFilterPresetId;
}

export function extractLayerStyle(layer: CanvasLayer): CopiedLayerStyle {
  const base: CopiedLayerStyle = {
    sourceType: layer.type,
    opacity: layer.opacity,
    blendMode: layer.blendMode,
    shadowEnabled: layer.shadowEnabled,
    shadowColor: layer.shadowColor,
    shadowBlur: layer.shadowBlur,
    shadowOffsetX: layer.shadowOffsetX,
    shadowOffsetY: layer.shadowOffsetY,
    shadowOpacity: layer.shadowOpacity,
    shadowSpread: layer.shadowSpread,
    shadowForStroke: layer.shadowForStroke,
    opacityFade: layer.opacityFade ? { ...layer.opacityFade } : undefined,
  };

  if (layer.type === 'text') {
    return {
      ...base,
      fill: layer.fill,
      fillGradient: layer.fillGradient ? cloneGradientFill(layer.fillGradient) : undefined,
      stroke: layer.stroke,
      strokeWidth: layer.strokeWidth,
      fontFamily: layer.fontFamily,
      fontSize: layer.fontSize,
      fontWeight: layer.fontWeight,
      fontStyle: layer.fontStyle,
      textAlign: layer.textAlign,
      lineHeight: layer.lineHeight,
      letterSpacing: layer.letterSpacing,
      textTransform: layer.textTransform,
      backgroundColor: layer.backgroundColor,
      backgroundOpacity: layer.backgroundOpacity,
      backgroundPadding: layer.backgroundPadding,
      backgroundRadius: layer.backgroundRadius,
      effect3d: layer.effect3d ? { ...layer.effect3d } : undefined,
      grainEffect: layer.grainEffect ? { ...layer.grainEffect } : undefined,
      blur: layer.blur,
      blurConfig: layer.blurConfig ? structuredClone(layer.blurConfig) : undefined,
    };
  }

  if (layer.type === 'image') {
    return {
      ...base,
      cornerRadius: layer.cornerRadius,
      frameShape: layer.frameShape,
      brightness: layer.brightness,
      contrast: layer.contrast,
      saturation: layer.saturation,
      grayscale: layer.grayscale,
      hue: layer.hue,
      filterPreset: layer.filterPreset,
      grainEffect: layer.grainEffect ? { ...layer.grainEffect } : undefined,
      blur: layer.blur,
      blurConfig: layer.blurConfig ? structuredClone(layer.blurConfig) : undefined,
    };
  }

  return {
    ...base,
    fill: layer.fill,
    fillGradient: layer.fillGradient ? cloneGradientFill(layer.fillGradient) : undefined,
    stroke: layer.stroke,
    strokeWidth: layer.strokeWidth,
    cornerRadius: layer.cornerRadius,
    grainEffect: layer.grainEffect ? { ...layer.grainEffect } : undefined,
  };
}

export function buildStylePatchForLayer(
  target: CanvasLayer,
  style: CopiedLayerStyle
): Partial<CanvasLayer> {
  const shared: Partial<CanvasLayer> = {
    opacity: style.opacity,
    blendMode: style.blendMode,
    shadowEnabled: style.shadowEnabled,
    shadowColor: style.shadowColor,
    shadowBlur: style.shadowBlur,
    shadowOffsetX: style.shadowOffsetX,
    shadowOffsetY: style.shadowOffsetY,
    shadowOpacity: style.shadowOpacity,
    shadowSpread: style.shadowSpread,
    shadowForStroke: style.shadowForStroke,
    ...(style.opacityFade !== undefined ? { opacityFade: { ...style.opacityFade } } : {}),
  };

  if (target.type === 'text') {
    const patch: Partial<TextLayer> = {
      ...(shared as Partial<TextLayer>),
      grainEffect: style.grainEffect ? { ...style.grainEffect } : undefined,
      blur: style.blur,
      blurConfig: style.blurConfig ? structuredClone(style.blurConfig) : undefined,
    };
    if (style.fill !== undefined) patch.fill = style.fill;
    if (style.fillGradient !== undefined) patch.fillGradient = cloneGradientFill(style.fillGradient);
    if (style.stroke !== undefined) patch.stroke = style.stroke;
    if (style.strokeWidth !== undefined) patch.strokeWidth = style.strokeWidth;
    if (style.sourceType === 'text') {
      if (style.fontFamily !== undefined) patch.fontFamily = style.fontFamily;
      if (style.fontSize !== undefined) patch.fontSize = style.fontSize;
      if (style.fontWeight !== undefined) patch.fontWeight = style.fontWeight;
      if (style.fontStyle !== undefined) patch.fontStyle = style.fontStyle;
      if (style.textAlign !== undefined) patch.textAlign = style.textAlign;
      if (style.lineHeight !== undefined) patch.lineHeight = style.lineHeight;
      if (style.letterSpacing !== undefined) patch.letterSpacing = style.letterSpacing;
      if (style.textTransform !== undefined) patch.textTransform = style.textTransform;
      if (style.backgroundColor !== undefined) patch.backgroundColor = style.backgroundColor;
      if (style.backgroundOpacity !== undefined) patch.backgroundOpacity = style.backgroundOpacity;
      if (style.backgroundPadding !== undefined) patch.backgroundPadding = style.backgroundPadding;
      if (style.backgroundRadius !== undefined) patch.backgroundRadius = style.backgroundRadius;
      if (style.effect3d !== undefined) patch.effect3d = { ...style.effect3d };
    }
    return patch;
  }

  if (target.type === 'image') {
    const patch: Record<string, unknown> = {
      ...shared,
      grainEffect: style.grainEffect ? { ...style.grainEffect } : undefined,
      blur: style.blur,
      blurConfig: style.blurConfig ? structuredClone(style.blurConfig) : undefined,
    };
    if (style.sourceType === 'image') {
      if (style.cornerRadius !== undefined) patch.cornerRadius = style.cornerRadius;
      if (style.frameShape !== undefined) patch.frameShape = style.frameShape;
      if (style.brightness !== undefined) patch.brightness = style.brightness;
      if (style.contrast !== undefined) patch.contrast = style.contrast;
      if (style.saturation !== undefined) patch.saturation = style.saturation;
      if (style.grayscale !== undefined) patch.grayscale = style.grayscale;
      if (style.hue !== undefined) patch.hue = style.hue;
      if (style.filterPreset !== undefined) patch.filterPreset = style.filterPreset;
    }
    return patch as Partial<CanvasLayer>;
  }

  const patch: Record<string, unknown> = {
    ...shared,
    grainEffect: style.grainEffect ? { ...style.grainEffect } : undefined,
  };
  if (style.fill !== undefined) patch.fill = style.fill;
  if (style.fillGradient !== undefined) patch.fillGradient = cloneGradientFill(style.fillGradient);
  if (style.stroke !== undefined) patch.stroke = style.stroke;
  if (style.strokeWidth !== undefined) patch.strokeWidth = style.strokeWidth;
  if (
    style.cornerRadius !== undefined &&
    (target.type === 'rect' || target.type === 'star' || target.type === 'badge')
  ) {
    patch.cornerRadius = style.cornerRadius;
  }
  return patch as Partial<CanvasLayer>;
}

const SAVED_STYLES_KEY = 'rupa_saved_text_styles_v1';

export function loadSavedTextStyles(): SavedTextStyle[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(SAVED_STYLES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as SavedTextStyle[]) : [];
  } catch {
    return [];
  }
}

export function saveSavedTextStyles(styles: SavedTextStyle[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(SAVED_STYLES_KEY, JSON.stringify(styles));
  } catch {
    // ignore storage quota errors
  }
}

export function captureTextStyle(layer: TextLayer, customName?: string): SavedTextStyle {
  const baseName = customName?.trim() || layer.fontFamily;
  return {
    id: `tstyle_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
    name: baseName.slice(0, 28),
    createdAt: Date.now(),
    fontFamily: layer.fontFamily,
    fontSize: layer.fontSize,
    fontWeight: layer.fontWeight,
    fontStyle: layer.fontStyle,
    textAlign: layer.textAlign,
    lineHeight: layer.lineHeight,
    letterSpacing: layer.letterSpacing,
    fill: layer.fill,
    fillGradient: layer.fillGradient ? cloneGradientFill(layer.fillGradient) : undefined,
    textTransform: layer.textTransform,
    stroke: layer.stroke,
    strokeWidth: layer.strokeWidth,
    backgroundColor: layer.backgroundColor,
    backgroundOpacity: layer.backgroundOpacity,
    backgroundPadding: layer.backgroundPadding,
    backgroundRadius: layer.backgroundRadius,
    shadowEnabled: layer.shadowEnabled,
    shadowColor: layer.shadowColor,
    shadowBlur: layer.shadowBlur,
    shadowOffsetX: layer.shadowOffsetX,
    shadowOffsetY: layer.shadowOffsetY,
    shadowOpacity: layer.shadowOpacity,
    blendMode: layer.blendMode,
    effect3d: layer.effect3d ? { ...layer.effect3d } : undefined,
    grainEffect: layer.grainEffect ? { ...layer.grainEffect } : undefined,
    blur: layer.blur,
    blurConfig: layer.blurConfig ? structuredClone(layer.blurConfig) : undefined,
  };
}

export function applySavedTextStyleToPatch(style: SavedTextStyle): Partial<TextLayer> {
  return {
    fontFamily: style.fontFamily,
    fontSize: style.fontSize,
    fontWeight: style.fontWeight,
    fontStyle: style.fontStyle,
    textAlign: style.textAlign,
    lineHeight: style.lineHeight,
    letterSpacing: style.letterSpacing,
    fill: style.fill,
    fillGradient: style.fillGradient ? cloneGradientFill(style.fillGradient) : undefined,
    textTransform: style.textTransform,
    stroke: style.stroke,
    strokeWidth: style.strokeWidth,
    backgroundColor: style.backgroundColor,
    backgroundOpacity: style.backgroundOpacity,
    backgroundPadding: style.backgroundPadding,
    backgroundRadius: style.backgroundRadius,
    shadowEnabled: style.shadowEnabled,
    shadowColor: style.shadowColor,
    shadowBlur: style.shadowBlur,
    shadowOffsetX: style.shadowOffsetX,
    shadowOffsetY: style.shadowOffsetY,
    shadowOpacity: style.shadowOpacity,
    blendMode: style.blendMode,
    effect3d: style.effect3d ? { ...style.effect3d } : undefined,
    grainEffect: style.grainEffect ? { ...style.grainEffect } : undefined,
    blur: style.blur,
    blurConfig: style.blurConfig ? structuredClone(style.blurConfig) : undefined,
  };
}
