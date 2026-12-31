import React, {
  forwardRef,
  useCallback,
  useEffect,
  useImperativeHandle,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  Stage,
  Layer,
  Rect,
  Circle,
  Text,
  Image as KonvaImage,
  Transformer,
  Group,
  Shape,
  Path,
} from 'react-konva';
import Konva from 'konva';
import {
  Upload,
  Type,
  LayoutTemplate,
  ZoomIn,
  ZoomOut,
  Maximize,
  Grid3X3,
  Frame,
  Check,
  Copy,
  Trash2,
  Lock,
  Unlock,
  ArrowUpToLine,
  Paintbrush,
  ClipboardPaste,
  Minus,
  Plus,
  Sparkles,
  ALargeSmall,
  Group as GroupIcon,
  MousePointer2,
  Hand,
  Square,
  Circle as CircleIcon,
  Slash,
  Pipette,
  Wallpaper,
  PenTool,
  Magnet,
  SlidersHorizontal,
  BoxSelect,
  Scissors,
  ChevronUp,
  Link2,
  Unlink2,
  Contrast,
  Download,
  Image as ImageIcon,
} from 'lucide-react';
import type {
  CanvasConfig,
  CanvasLayer,
  FieldBlurPin,
  ImageBlurConfig,
  ImageLayer,
  ShapeLayer,
  TextLayer,
  ToolMode,
} from '../types/editor';
import { loadHtmlImage } from '../lib/imageUtils';
import { isCutoutMaskActive, renderRefinedCutoutCanvas } from '../lib/cutoutMask';
import {
  computeMeasureGuides,
  computeShiftLockedDelta,
  getInvertSelectionIds,
  getLayersUnderCanvasPoint,
  getSameFillIds,
  getSameFontIds,
  getSameTypeIds,
  getSelectableLayers,
  type AutoSelectMode,
  type MeasureLine,
} from '../lib/selectTools';
import { SelectToolFlyout } from './SelectToolFlyout';
import { AltMeasureOverlay } from './AreaMaskOverlay';
import { ensureFontsLoaded } from '../lib/googleFonts';
import {
  buildFontCss,
  computeAnchoredX,
  fitTextLayerBox,
  getTransformedText,
  hasAdvancedTextStyling,
  measureStyledText,
} from '../lib/textMetrics';
import {
  getExtrudeVector,
  interpolateExtrudeColor,
  isTextEffect3DActive,
  normalizeTextEffect3D,
} from '../lib/textEffects';
import {
  applyGrainDissolveToCanvas,
  isGrainEffectActive,
  normalizeGrainEffect,
} from '../lib/grainEffects';
import {
  isFrostedGlassActive,
  renderFrostedGlassCanvas,
} from '../lib/frostedGlass';
import {
  getBlurStack,
  getMaxBlurPaddingRadius,
  isBlurConfigActive,
  makeBlurPinId,
  normalizeBlurConfig,
  renderBlurStudioCanvas,
  renderBlurStudioFromCanvas,
  syncBlurConfigFromStack,
} from '../lib/blurEngine';
import { resolveIconPathColor, VECTOR_ICON_MAP } from '../lib/vectorIcons';
import {
  buildDragDistanceTelemetry,
  buildScaledTextEffectsPatch,
  computeImageCropRect,
  computeLiveDistanceBadges,
  computeSmartSnap,
  getLayerSnapBox,
  getSnapFeedbackLabel,
  isSnapIgnoredLayer,
  type DragDistanceTelemetry,
  type GapIndicator,
  type RectBox,
  type SnapGuideLine,
} from '../lib/layoutUtils';
import {
  canConvertShapeToPath,
  traceSubPathsOnContext,
  type NormalizedPathResult,
} from '../lib/vectorPath';
import {
  LiveCornerOverlay,
  PathNodeEditOverlay,
  PenDrawOverlay,
} from './VectorOverlays';
import { TextWarpOverlay } from './TextWarpOverlay';
import { CurvedTextArcOverlay } from './CurvedTextArcOverlay';
import { StarLiveHandlesOverlay } from './StarLiveHandlesOverlay';
import { computeCurvedTextGeometry, sampleCurvedTextPoint } from '../lib/curvedText';
import { resolveRadialShapeConfig, traceRoundedRadialPolygon } from '../lib/radialShape';
import {
  findClipMaskTarget,
  getClipMaskPairFromSelection,
  renderAlphaMaskedImageCanvas,
  traceShapeMaskInStageCoords,
  usesVectorClipFunc,
  type ClipMaskTargetLayer,
} from '../lib/clippingMask';
import { ClipMaskGuideOverlay } from './ClipMaskGuideOverlay';
import { OpacityFadeOverlay } from './OpacityFadeOverlay';
import { GradientHandlesOverlay } from './GradientHandlesOverlay';
import {
  createCanvasGradient,
  getKonvaGradientProps,
} from '../lib/gradientUtils';
import {
  applyGradientFilterToCanvas,
  applyOpacityFadeToCanvas,
  DEFAULT_OPACITY_FADE,
  drawOpacityFadeMaskOnCtx,
  isGradientFilterActive,
  isOpacityFadeActive,
  normalizeGradientFilter,
  normalizeOpacityFade,
} from '../lib/photoGradients';
import {
  drawResizeFrameOnCtx,
  getResizeFramePad,
  isResizeFrameActive,
} from '../lib/resizeFrame';
import {
  buildSpreadShadowCanvas,
  clampShadowSpread,
  shadowColorWithOpacity,
} from '../lib/shadowUtils';
import {
  applyFilterGalleryToCanvas,
  isFilterGalleryActive,
} from '../lib/filterGallery';
import {
  applyTextTransformToCanvas,
  isTextTransformActive,
} from '../lib/textTransform';
import { isTextureLayer } from '../lib/texturePresets';

export interface ExportRenderOptions {
  format: 'png' | 'jpeg' | 'webp';
  quality: number;
  scale?: number;
  transparentBg?: boolean;
}

export interface SelectionBounds {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface SelectionExportOptions extends ExportRenderOptions {
  layerIds: string[];
  padding?: number;
}

export interface CanvasStageHandle {
  exportToDataUrl: (options: ExportRenderOptions) => Promise<string>;
  exportToBlob: (options: ExportRenderOptions) => Promise<Blob>;
  getSelectionBounds: (layerIds: string[], padding?: number) => SelectionBounds | null;
  exportSelectionToDataUrl: (options: SelectionExportOptions) => Promise<string>;
  exportSelectionToBlob: (options: SelectionExportOptions) => Promise<Blob>;
}

interface CanvasStageProps {
  canvas: CanvasConfig;
  layers: CanvasLayer[];
  selectedLayerIds: string[];
  zoom: number;
  showSafeZones: boolean;
  showGrid: boolean;
  showThirds: boolean;
  snapToGrid: boolean;
  gridSize: number;
  onSelectLayers: (ids: string[]) => void;
  onToggleSelectLayer: (id: string) => void;
  onUpdateLayerLocal: (id: string, patch: Partial<CanvasLayer>) => void;
  onCommitLayerUpdate: (
    id: string,
    patch: Partial<CanvasLayer>,
    prevSnapshot?: CanvasLayer[]
  ) => void;
  onCommitBatchUpdates: (
    updates: Array<{ id: string; patch: Partial<CanvasLayer> }>,
    prevSnapshot?: CanvasLayer[]
  ) => void;
  onDropFiles: (files: FileList) => void;
  onQuickAction: (action: 'upload' | 'text' | 'template') => void;
  onZoomChange: (nextZoom: number) => void;
  onFitZoom: () => void;
  onToggleGrid: () => void;
  onToggleSafeZones: () => void;
  onContextMenu?: (pos: { x: number; y: number; targetLayerId: string | null }) => void;
  blurOverlayLayerId?: string | null;
  activeBlurPinId?: string | null;
  activeBlurStackItemId?: string | null;
  onSelectBlurPin?: (pinId: string | null) => void;
  onUpdateBlurConfig?: (layerId: string, config: ImageBlurConfig, live?: boolean) => void;
  onExitBlurOverlay?: () => void;
  editTextRequestId?: string | null;
  onClearEditTextRequest?: () => void;
  hasCopiedStyle?: boolean;
  onCopyStyle?: () => void;
  onPasteStyle?: () => void;
  onDuplicateLayer?: (id: string) => void;
  onBringToFront?: (id: string) => void;
  onDeleteLayer?: (id: string) => void;
  onToggleLockLayer?: (id: string) => void;
  onSaveAsEffect?: (layer: TextLayer) => void;
  onSaveFontPairing?: (pair: [TextLayer, TextLayer]) => void;
  onSaveGraphicPreset?: () => void;
  onGroupSelected?: () => void;
  toolMode?: ToolMode;
  spacePanning?: boolean;
  onToolModeChange?: (mode: ToolMode) => void;
  onPlaceTextAt?: (x: number, y: number) => void;
  onPlaceShapeAt?: (
    type: 'rect' | 'circle' | 'line',
    spec: { x: number; y: number; width?: number; height?: number; rotation?: number; isClick?: boolean }
  ) => void;
  onPickColor?: (hex: string) => void;
  onSetImageAsBackground?: (id: string) => void;
  onCreateClippingMask?: (imageId: string, maskId: string) => void;
  onReleaseClippingMask?: (imageId: string) => void;
  onFitPhotoToMask?: (imageId: string) => void;
  editingPathLayerId?: string | null;
  onEditPathChange?: (layerId: string | null) => void;
  onCreatePathLayer?: (result: NormalizedPathResult) => void;
  onConvertShapeToPath?: (layerId: string) => void;
  smartSnapEnabled?: boolean;
  onToggleSmartSnap?: () => void;
  onDragDistanceChange?: (info: DragDistanceTelemetry | null) => void;
  editingWarpLayerId?: string | null;
  onEditWarpChange?: (layerId: string | null) => void;
  editingFadeLayerId?: string | null;
  onEditFadeChange?: (layerId: string | null) => void;
  editingGradientTarget?: string | null;
  onEditGradientChange?: (target: string | null) => void;
  onUpdateCanvasGradient?: (next: import('../types/editor').GradientFill) => void;
  editingClipPhotoId?: string | null;
  onEditClipPhotoChange?: (layerId: string | null) => void;
  onOpenFilterGallery?: (layerId: string) => void;
  onOpenRemoveBg?: (layerId: string) => void;
  onOpenExportSelection?: () => void;
  onDuplicateAtOffset?: (
    layerIds: string[],
    dx: number,
    dy: number,
    snapshot?: CanvasLayer[]
  ) => void;
  onToast?: (message: string) => void;
}

interface ShapeDraft {
  type: 'rect' | 'circle' | 'line';
  startX: number;
  startY: number;
  curX: number;
  curY: number;
  shiftKey: boolean;
}

function resolveShapeDraftGeometry(draft: ShapeDraft): {
  x: number;
  y: number;
  width: number;
  height: number;
  rotation: number;
  endX: number;
  endY: number;
} {
  const dx = draft.curX - draft.startX;
  const dy = draft.curY - draft.startY;
  if (draft.type === 'line') {
    let angle = Math.atan2(dy, dx);
    const len = Math.sqrt(dx * dx + dy * dy);
    if (draft.shiftKey) {
      const step = Math.PI / 4;
      angle = Math.round(angle / step) * step;
    }
    const endX = draft.startX + Math.cos(angle) * len;
    const endY = draft.startY + Math.sin(angle) * len;
    return {
      x: draft.startX,
      y: draft.startY,
      width: Math.max(4, len),
      height: 4,
      rotation: (angle * 180) / Math.PI,
      endX,
      endY,
    };
  }
  let w = Math.abs(dx);
  let h = Math.abs(dy);
  if (draft.shiftKey) {
    const s = Math.max(w, h);
    w = s;
    h = s;
  }
  const x = dx >= 0 ? draft.startX : draft.startX - w;
  const y = dy >= 0 ? draft.startY : draft.startY - h;
  return { x, y, width: w, height: h, rotation: 0, endX: x + w, endY: y + h };
}

function rgbToHex(r: number, g: number, b: number): string {
  const toHex = (n: number) => Math.max(0, Math.min(255, Math.round(n))).toString(16).padStart(2, '0');
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`.toUpperCase();
}

// ---------------------------------------------------------------------------
// Image Layer with Crop/Reframe Mask, Flip H/V & Konva Color Filters
// ---------------------------------------------------------------------------

interface ImageNodeProps {
  layer: ImageLayer;
  clipMaskLayer?: ClipMaskTargetLayer | null;
  commonProps: Record<string, unknown>;
  onRegisterNode: (id: string, node: Konva.Node | null) => void;
}

// ---------------------------------------------------------------------------
// Gradient, Shadow & Frame Clip Helpers
// ---------------------------------------------------------------------------

function getBoxGradientPoints(width: number, height: number, angleDeg: number) {
  const angle = ((angleDeg || 135) * Math.PI) / 180;
  const cx = width / 2;
  const cy = height / 2;
  const len = Math.sqrt(width * width + height * height) / 2;
  return {
    start: { x: cx - Math.cos(angle) * len, y: cy - Math.sin(angle) * len },
    end: { x: cx + Math.cos(angle) * len, y: cy + Math.sin(angle) * len },
  };
}

function drawImageFramePath(
  ctx: Konva.Context,
  shape: ImageLayer['frameShape'],
  w: number,
  h: number,
  cornerRadius: number
) {
  const s = shape || 'none';
  ctx.beginPath();

  if (s === 'circle') {
    ctx.ellipse(w / 2, h / 2, w / 2, h / 2, 0, 0, Math.PI * 2);
  } else if (s === 'pill') {
    const r = Math.min(w, h) / 2;
    ctx.moveTo(r, 0);
    ctx.lineTo(w - r, 0);
    ctx.arc(w - r, r, r, -Math.PI / 2, Math.PI / 2);
    ctx.lineTo(r, h);
    ctx.arc(r, r, r, Math.PI / 2, (Math.PI * 3) / 2);
  } else if (s === 'arch') {
    const r = Math.min(w / 2, h);
    ctx.moveTo(0, h);
    ctx.lineTo(0, r);
    ctx.arc(w / 2, r, w / 2, Math.PI, 0);
    ctx.lineTo(w, h);
  } else if (s === 'diamond') {
    ctx.moveTo(w / 2, 0);
    ctx.lineTo(w, h / 2);
    ctx.lineTo(w / 2, h);
    ctx.lineTo(0, h / 2);
  } else if (s === 'hexagon') {
    ctx.moveTo(w * 0.5, 0);
    ctx.lineTo(w, h * 0.25);
    ctx.lineTo(w, h * 0.75);
    ctx.lineTo(w * 0.5, h);
    ctx.lineTo(0, h * 0.75);
    ctx.lineTo(0, h * 0.25);
  } else if (s === 'rounded' || cornerRadius > 0) {
    const r = Math.min(s === 'rounded' ? Math.max(cornerRadius, Math.min(w, h) * 0.12) : cornerRadius, w / 2, h / 2);
    ctx.moveTo(r, 0);
    ctx.lineTo(w - r, 0);
    ctx.quadraticCurveTo(w, 0, w, r);
    ctx.lineTo(w, h - r);
    ctx.quadraticCurveTo(w, h, w - r, h);
    ctx.lineTo(r, h);
    ctx.quadraticCurveTo(0, h, 0, h - r);
    ctx.lineTo(0, r);
    ctx.quadraticCurveTo(0, 0, r, 0);
  } else {
    ctx.rect(0, 0, w, h);
  }
  ctx.closePath();
}

const FilteredImageNode: React.FC<ImageNodeProps> = ({
  layer,
  clipMaskLayer = null,
  commonProps,
  onRegisterNode,
}) => {
  const [img, setImg] = useState<HTMLImageElement | null>(null);
  const [cutoutCanvas, setCutoutCanvas] = useState<HTMLCanvasElement | null>(null);
  const groupRef = useRef<Konva.Group | null>(null);
  const imageRef = useRef<Konva.Image | null>(null);

  useEffect(() => {
    let active = true;
    loadHtmlImage(layer.src)
      .then((loaded) => {
        if (active) setImg(loaded);
      })
      .catch(() => {
        if (active) setImg(null);
      });
    return () => {
      active = false;
    };
  }, [layer.src]);

  const cutoutActive = isCutoutMaskActive(layer.cutoutMask);
  useEffect(() => {
    let active = true;
    if (!cutoutActive || !layer.cutoutMask) {
      setCutoutCanvas(null);
      return;
    }
    renderRefinedCutoutCanvas(layer.src, layer.cutoutMask)
      .then((canvas) => {
        if (active) setCutoutCanvas(canvas);
      })
      .catch(() => {
        if (active) setCutoutCanvas(null);
      });
    return () => {
      active = false;
    };
  }, [cutoutActive, layer.src, layer.cutoutMask]);

  const activeSource: HTMLImageElement | HTMLCanvasElement | null = cutoutCanvas || img;

  const hue = layer.hue ?? 0;
  const blurCfg = useMemo(
    () => normalizeBlurConfig({ blur: layer.blur, blurConfig: layer.blurConfig }),
    [layer.blur, layer.blurConfig]
  );
  const useStudioBlur = isBlurConfigActive(blurCfg);

  const rawCropRect = useMemo(
    () => computeImageCropRect(layer),
    [
      layer.naturalWidth,
      layer.naturalHeight,
      layer.width,
      layer.height,
      layer.cropScale,
      layer.cropX,
      layer.cropY,
    ]
  );

  const cropRect = useMemo(() => {
    if (!cutoutCanvas || !img) return rawCropRect;
    const baseW = Math.max(1, img.naturalWidth || layer.naturalWidth);
    const baseH = Math.max(1, img.naturalHeight || layer.naturalHeight);
    const sx = cutoutCanvas.width / baseW;
    const sy = cutoutCanvas.height / baseH;
    return {
      x: rawCropRect.x * sx,
      y: rawCropRect.y * sy,
      width: rawCropRect.width * sx,
      height: rawCropRect.height * sy,
    };
  }, [cutoutCanvas, img, rawCropRect, layer.naturalWidth, layer.naturalHeight]);

  const flipX = Boolean(layer.flipX);
  const flipY = Boolean(layer.flipY);

  const studioBlurredCanvas = useMemo(() => {
    if (!activeSource || !useStudioBlur) return null;
    try {
      return renderBlurStudioCanvas(
        activeSource,
        cropRect,
        layer.width,
        layer.height,
        blurCfg,
        flipX,
        flipY,
        false
      );
    } catch {
      return null;
    }
  }, [
    activeSource,
    useStudioBlur,
    cropRect,
    layer.width,
    layer.height,
    blurCfg,
    flipX,
    flipY,
  ]);

  const hasGrain = isGrainEffectActive(layer);
  const grainFx = useMemo(
    () => (hasGrain ? normalizeGrainEffect(layer.grainEffect) : null),
    [hasGrain, layer.grainEffect]
  );

  const hasFilterGallery = isFilterGalleryActive(layer.filterGallery);
  const hasGradientFilter = isGradientFilterActive(layer.gradientFilter);
  const hasOpacityFade = isOpacityFadeActive(layer.opacityFade);
  const gradientFilterCfg = useMemo(
    () => (hasGradientFilter ? normalizeGradientFilter(layer.gradientFilter) : null),
    [hasGradientFilter, layer.gradientFilter]
  );
  const opacityFadeCfg = useMemo(
    () => (hasOpacityFade ? normalizeOpacityFade(layer.opacityFade) : null),
    [hasOpacityFade, layer.opacityFade]
  );

  const grainImageCanvas = useMemo(() => {
    if (
      !activeSource ||
      (!hasGrain && !hasFilterGallery && !hasGradientFilter && !hasOpacityFade)
    ) {
      return null;
    }
    if (typeof document === 'undefined') return null;
    try {
      const source = studioBlurredCanvas || activeSource;
      const maxSide = hasGrain ? 720 : 1280;
      const scale = Math.min(1, maxSide / Math.max(1, layer.width, layer.height));
      const cw = Math.max(16, Math.round(layer.width * scale));
      const ch = Math.max(16, Math.round(layer.height * scale));
      const off = document.createElement('canvas');
      off.width = cw;
      off.height = ch;
      const ctx = off.getContext('2d');
      if (!ctx) return null;

      const filterParts: string[] = [];
      if (layer.brightness !== 0) filterParts.push(`brightness(${Math.max(0, 1 + layer.brightness).toFixed(3)})`);
      if (layer.contrast !== 0) filterParts.push(`contrast(${Math.max(0, 1 + layer.contrast / 100).toFixed(3)})`);
      if (layer.saturation !== 0) filterParts.push(`saturate(${Math.max(0, 1 + layer.saturation).toFixed(3)})`);
      if (hue !== 0) filterParts.push(`hue-rotate(${Math.round(hue)}deg)`);
      if (layer.grayscale) filterParts.push('grayscale(1)');
      if (filterParts.length > 0 && 'filter' in ctx) {
        ctx.filter = filterParts.join(' ');
      }

      if (studioBlurredCanvas) {
        ctx.drawImage(source, 0, 0, cw, ch);
      } else {
        ctx.save();
        ctx.translate(flipX ? cw : 0, flipY ? ch : 0);
        ctx.scale(flipX ? -1 : 1, flipY ? -1 : 1);
        ctx.drawImage(
          activeSource,
          cropRect.x,
          cropRect.y,
          cropRect.width,
          cropRect.height,
          0,
          0,
          cw,
          ch
        );
        ctx.restore();
      }
      ctx.filter = 'none';
      const afterGallery =
        hasFilterGallery && layer.filterGallery
          ? applyFilterGalleryToCanvas(off, layer.filterGallery)
          : off;
      const afterGrain =
        hasGrain && grainFx
          ? applyGrainDissolveToCanvas(afterGallery, grainFx, scale)
          : afterGallery;
      const afterGradient =
        hasGradientFilter && gradientFilterCfg
          ? applyGradientFilterToCanvas(afterGrain, gradientFilterCfg)
          : afterGrain;
      return hasOpacityFade && opacityFadeCfg
        ? applyOpacityFadeToCanvas(afterGradient, opacityFadeCfg)
        : afterGradient;
    } catch {
      return null;
    }
  }, [
    activeSource,
    studioBlurredCanvas,
    hasGrain,
    grainFx,
    hasFilterGallery,
    layer.filterGallery,
    hasGradientFilter,
    gradientFilterCfg,
    hasOpacityFade,
    opacityFadeCfg,
    layer.width,
    layer.height,
    layer.brightness,
    layer.contrast,
    layer.saturation,
    hue,
    layer.grayscale,
    flipX,
    flipY,
    cropRect,
  ]);

  const useAlphaMask = Boolean(clipMaskLayer && !usesVectorClipFunc(clipMaskLayer));
  const useVectorParentClip = Boolean(clipMaskLayer && usesVectorClipFunc(clipMaskLayer));

  const alphaMaskedCanvas = useMemo(() => {
    if (!useAlphaMask || !clipMaskLayer || !activeSource) return null;
    const preBaked = grainImageCanvas || studioBlurredCanvas;
    const filterParts: string[] = [];
    if (!grainImageCanvas) {
      if (layer.brightness !== 0)
        filterParts.push(`brightness(${Math.max(0, 1 + layer.brightness).toFixed(3)})`);
      if (layer.contrast !== 0)
        filterParts.push(`contrast(${Math.max(0, 1 + layer.contrast / 100).toFixed(3)})`);
      if (layer.saturation !== 0)
        filterParts.push(`saturate(${Math.max(0, 1 + layer.saturation).toFixed(3)})`);
      if (hue !== 0) filterParts.push(`hue-rotate(${Math.round(hue)}deg)`);
      if (layer.grayscale) filterParts.push('grayscale(1)');
    }
    return renderAlphaMaskedImageCanvas(preBaked || activeSource, layer, clipMaskLayer, {
      cropRect: preBaked ? undefined : cropRect,
      flipX: preBaked ? false : flipX,
      flipY: preBaked ? false : flipY,
      filterCss: filterParts.length > 0 ? filterParts.join(' ') : undefined,
      maxSide: 1400,
    });
  }, [
    useAlphaMask,
    clipMaskLayer,
    activeSource,
    grainImageCanvas,
    studioBlurredCanvas,
    layer,
    cropRect,
    flipX,
    flipY,
    hue,
  ]);

  const filters = useMemo(() => {
    if (grainImageCanvas || alphaMaskedCanvas) return [];
    const activeFilters: Array<typeof Konva.Filters.Brighten> = [];
    if (layer.brightness !== 0) activeFilters.push(Konva.Filters.Brighten);
    if (layer.contrast !== 0) activeFilters.push(Konva.Filters.Contrast);
    if (layer.saturation !== 0 || hue !== 0) activeFilters.push(Konva.Filters.HSL);
    if (layer.grayscale) activeFilters.push(Konva.Filters.Grayscale);
    return activeFilters;
  }, [
    grainImageCanvas,
    alphaMaskedCanvas,
    layer.brightness,
    layer.contrast,
    layer.saturation,
    hue,
    layer.grayscale,
  ]);

  useEffect(() => {
    const node = imageRef.current;
    if (!node || !activeSource) return;
    if (!grainImageCanvas && !alphaMaskedCanvas && filters.length > 0) {
      node.cache({ pixelRatio: 1 });
    } else {
      node.clearCache();
    }
    node.getLayer()?.batchDraw();
  }, [
    activeSource,
    studioBlurredCanvas,
    grainImageCanvas,
    alphaMaskedCanvas,
    filters,
    layer.width,
    layer.height,
    layer.cornerRadius,
    layer.frameShape,
    layer.brightness,
    layer.contrast,
    layer.saturation,
    hue,
    layer.grayscale,
    cropRect.x,
    cropRect.y,
    cropRect.width,
    cropRect.height,
  ]);

  useEffect(() => {
    onRegisterNode(layer.id, groupRef.current);
    return () => onRegisterNode(layer.id, null);
  }, [layer.id, onRegisterNode, activeSource]);

  if (!activeSource) return null;

  const useClip = Boolean(
    !clipMaskLayer && ((layer.frameShape && layer.frameShape !== 'none') || layer.cornerRadius > 0)
  );
  const usingCanvasSource = Boolean(alphaMaskedCanvas || grainImageCanvas || studioBlurredCanvas);

  return (
    <Group
      ref={groupRef}
      {...commonProps}
      width={layer.width}
      height={layer.height}
      globalCompositeOperation={layer.blendMode || 'source-over'}
      shadowEnabled={!useVectorParentClip && Boolean(layer.shadowEnabled)}
      shadowColor={layer.shadowColor || '#000000'}
      shadowBlur={layer.shadowBlur ?? 20}
      shadowOffsetX={layer.shadowOffsetX ?? 0}
      shadowOffsetY={layer.shadowOffsetY ?? 10}
      shadowOpacity={!useVectorParentClip && layer.shadowEnabled ? (layer.shadowOpacity ?? 0.45) : 0}
      shadowForStrokeEnabled={layer.shadowForStroke ?? true}
    >
      <Group
        clipFunc={
          useClip
            ? (ctx) =>
                drawImageFramePath(
                  ctx,
                  layer.frameShape,
                  layer.width,
                  layer.height,
                  layer.cornerRadius
                )
            : undefined
        }
      >
        <KonvaImage
          ref={imageRef}
          x={!usingCanvasSource && flipX ? layer.width : 0}
          y={!usingCanvasSource && flipY ? layer.height : 0}
          scaleX={!usingCanvasSource && flipX ? -1 : 1}
          scaleY={!usingCanvasSource && flipY ? -1 : 1}
          image={alphaMaskedCanvas || grainImageCanvas || studioBlurredCanvas || activeSource}
          width={layer.width}
          height={layer.height}
          crop={usingCanvasSource ? undefined : cropRect}
          filters={filters}
          brightness={layer.brightness}
          contrast={layer.contrast}
          saturation={layer.saturation}
          hue={hue}
        />
      </Group>
    </Group>
  );
};

// ---------------------------------------------------------------------------
// Text Layer
// ---------------------------------------------------------------------------

interface TextNodeProps {
  layer: TextLayer;
  isEditing: boolean;
  commonProps: Record<string, unknown>;
  onDblClick: () => void;
  onRegisterNode: (id: string, node: Konva.Node | null) => void;
}

const StyledTextNode: React.FC<TextNodeProps> = ({
  layer,
  isEditing,
  commonProps,
  onDblClick,
  onRegisterNode,
}) => {
  const groupRef = useRef<Konva.Group | null>(null);
  const textRef = useRef<Konva.Text | null>(null);
  const [measuredHeight, setMeasuredHeight] = useState(layer.height);

  const displayedText = useMemo(() => getTransformedText(layer), [layer]);
  const konvaFontStyle = `${layer.fontStyle === 'italic' ? 'italic ' : ''}${layer.fontWeight}`;
  const curveAngle = layer.curveAngle ?? 0;
  const isCurved = Math.abs(curveAngle) >= 2;
  const useAdvanced = !isCurved && hasAdvancedTextStyling(layer);

  useEffect(() => {
    if (textRef.current) {
      const h = textRef.current.height();
      if (Number.isFinite(h) && h > 0) {
        setMeasuredHeight(h);
      }
    }
  }, [
    displayedText,
    layer.width,
    layer.fontSize,
    layer.fontFamily,
    layer.fontWeight,
    layer.fontStyle,
    layer.lineHeight,
    layer.letterSpacing,
    layer.autoFitBox,
    useAdvanced,
  ]);

  useEffect(() => {
    onRegisterNode(layer.id, groupRef.current);
    return () => onRegisterNode(layer.id, null);
  }, [layer.id, onRegisterNode]);

  const advancedLayout = useMemo(() => {
    if (!useAdvanced) return null;
    return measureStyledText(layer, {
      maxWrapWidth: layer.autoFitBox === false ? layer.width : undefined,
    });
  }, [useAdvanced, layer]);

  const hasBg = layer.backgroundOpacity > 0;
  const pad = layer.backgroundPadding || 0;
  const hasGradient = Boolean(layer.fillGradient?.enabled);
  const textH = isCurved
    ? layer.height
    : useAdvanced && advancedLayout
      ? Math.max(layer.fontSize * layer.lineHeight, advancedLayout.height)
      : Math.max(layer.fontSize * layer.lineHeight, measuredHeight);
  const gradPts = hasGradient
    ? getBoxGradientPoints(layer.width, textH, layer.fillGradient?.angle ?? 90)
    : null;

  const curvedTextGeometry = useMemo(() => {
    if (!isCurved) return null;
    return computeCurvedTextGeometry(layer, textH);
  }, [isCurved, layer, textH]);

  const hasGrain = isGrainEffectActive(layer);
  const grainFx = useMemo(
    () => (hasGrain ? normalizeGrainEffect(layer.grainEffect) : null),
    [hasGrain, layer.grainEffect]
  );
  const blurCfg = useMemo(
    () => normalizeBlurConfig({ blur: layer.blur, blurConfig: layer.blurConfig }),
    [layer.blur, layer.blurConfig]
  );
  const hasBlur = isBlurConfigActive(blurCfg);
  const hasFilterGallery = isFilterGalleryActive(layer.filterGallery);
  const hasTextTransform = isTextTransformActive(layer.transformConfig);
  const useComposite = hasBlur || hasGrain || hasFilterGallery || hasTextTransform;

  const compositeLayout = useMemo(() => {
    if (!useComposite || isCurved) return null;
    return measureStyledText(layer, {
      maxWrapWidth: layer.width + 2,
    });
  }, [useComposite, isCurved, layer]);

  const compositeResult = useMemo(() => {
    if (!useComposite) return null;
    if (typeof document === 'undefined') return null;

    const fx3dActive = isTextEffect3DActive(layer);
    const fx3d = fx3dActive ? normalizeTextEffect3D(layer.effect3d) : null;
    const extrudeVec =
      fx3d && fx3d.depth > 0 ? getExtrudeVector(fx3d.depth, fx3d.angle) : null;

    const boxMinX =
      isCurved && curvedTextGeometry
        ? Math.min(0, (layer.width - curvedTextGeometry.hitWidth) / 2)
        : 0;
    const boxMinY =
      isCurved && curvedTextGeometry
        ? Math.min(
            0,
            curvedTextGeometry.positive
              ? -layer.fontSize * 0.25
              : curvedTextGeometry.cy + curvedTextGeometry.radius - curvedTextGeometry.hitHeight
          )
        : 0;
    const boxMaxX =
      isCurved && curvedTextGeometry
        ? Math.max(layer.width, (layer.width + curvedTextGeometry.hitWidth) / 2)
        : layer.width;
    const boxMaxY =
      isCurved && curvedTextGeometry
        ? Math.max(
            textH,
            (curvedTextGeometry.positive
              ? -layer.fontSize * 0.25
              : curvedTextGeometry.cy + curvedTextGeometry.radius - curvedTextGeometry.hitHeight) +
              curvedTextGeometry.hitHeight
          )
        : textH;

    const boxW = Math.max(12, boxMaxX - boxMinX);
    const boxH = Math.max(12, boxMaxY - boxMinY);

    const extrudePad = fx3d ? fx3d.depth + fx3d.outerStrokeWidth : 0;
    const neonPad = fx3d && fx3d.neonEnabled ? fx3d.neonBlur * 1.4 : 0;
    const shadowPad = layer.shadowEnabled
      ? (layer.shadowBlur ?? 16) * 1.4 +
        Math.max(Math.abs(layer.shadowOffsetX ?? 0), Math.abs(layer.shadowOffsetY ?? 6))
      : 0;
    const blurPad = hasBlur ? getMaxBlurPaddingRadius(blurCfg) : 0;
    const strokePad = Math.ceil((layer.strokeWidth || 0) * 1.25);
    const pad = Math.min(
      260,
      Math.max(14, Math.ceil(Math.max(extrudePad + strokePad, neonPad, shadowPad) + blurPad + 12))
    );

    const logicalW = boxW + pad * 2;
    const logicalH = boxH + pad * 2;
    const maxSide = 2048;
    const scale = Math.min(1, maxSide / Math.max(1, logicalW, logicalH));
    const canvasW = Math.max(24, Math.round(logicalW * scale));
    const canvasH = Math.max(24, Math.round(logicalH * scale));
    const originX = pad - boxMinX;
    const originY = pad - boxMinY;

    const compCanvas = document.createElement('canvas');
    compCanvas.width = canvasW;
    compCanvas.height = canvasH;
    const compCtx = compCanvas.getContext('2d');
    if (!compCtx) return null;
    compCtx.imageSmoothingEnabled = true;
    compCtx.imageSmoothingQuality = 'high';

    const sx = Math.max(0.5, Math.min(2, layer.textScaleX ?? 1));
    const sy = Math.max(0.5, Math.min(2, layer.textScaleY ?? 1));
    const baselineShift = layer.baselineShift ?? 0;
    const decoration = layer.textDecoration ?? 'none';

    const drawPassOnCtx = (
      targetCtx: CanvasRenderingContext2D,
      offsetX: number,
      offsetY: number,
      opts: {
        fillColor?: string | CanvasGradient | null;
        strokeColor?: string | null;
        strokeW?: number;
        shadowColor?: string;
        shadowBlur?: number;
        shadowOffsetX?: number;
        shadowOffsetY?: number;
        drawDeco?: boolean;
      }
    ) => {
      targetCtx.save();
      targetCtx.scale(scale, scale);
      targetCtx.translate(originX + offsetX, originY + offsetY);
      targetCtx.lineJoin = 'round';
      targetCtx.miterLimit = 2;

      if (
        opts.shadowColor &&
        ((opts.shadowBlur ?? 0) > 0 ||
          (opts.shadowOffsetX ?? 0) !== 0 ||
          (opts.shadowOffsetY ?? 0) !== 0)
      ) {
        targetCtx.shadowColor = opts.shadowColor;
        targetCtx.shadowBlur = (opts.shadowBlur ?? 0) * scale;
        targetCtx.shadowOffsetX = (opts.shadowOffsetX ?? 0) * scale;
        targetCtx.shadowOffsetY = (opts.shadowOffsetY ?? 0) * scale;
      } else {
        targetCtx.shadowColor = 'transparent';
        targetCtx.shadowBlur = 0;
        targetCtx.shadowOffsetX = 0;
        targetCtx.shadowOffsetY = 0;
      }

      if (isCurved && curvedTextGeometry) {
        const { chars, glyphWidths, advances, fontStr } = curvedTextGeometry;
        targetCtx.font = fontStr;
        targetCtx.textAlign = 'center';
        targetCtx.textBaseline = 'middle';
        if ('fontKerning' in targetCtx) {
          (targetCtx as CanvasRenderingContext2D & { fontKerning: string }).fontKerning =
            layer.kerning === 'none' ? 'none' : 'normal';
        }
        if (opts.strokeColor && (opts.strokeW ?? 0) > 0) {
          targetCtx.strokeStyle = opts.strokeColor;
          targetCtx.lineWidth = opts.strokeW ?? 0;
        }
        if (opts.fillColor) {
          targetCtx.fillStyle = opts.fillColor;
        }

        let dist = 0;
        for (let i = 0; i < chars.length; i++) {
          const ch = chars[i];
          const gw = glyphWidths[i];
          const adv = advances[i];
          const charCenter = dist + gw / 2;
          const ratio =
            curvedTextGeometry.totalLen > 0 ? charCenter / curvedTextGeometry.totalLen : 0.5;
          const { x: px, y: py, rot } = sampleCurvedTextPoint(curvedTextGeometry, ratio);

          targetCtx.save();
          targetCtx.translate(px, py);
          targetCtx.rotate(rot);
          if (baselineShift) targetCtx.translate(0, -baselineShift);
          if (sx !== 1 || sy !== 1) targetCtx.scale(sx, sy);
          if (opts.strokeColor && (opts.strokeW ?? 0) > 0) {
            targetCtx.strokeText(ch, 0, 0);
          }
          if (opts.fillColor) {
            targetCtx.fillText(ch, 0, 0);
          }
          targetCtx.restore();
          dist += adv;
        }
      } else if (compositeLayout) {
        targetCtx.font = buildFontCss(layer);
        targetCtx.textAlign = 'left';
        targetCtx.textBaseline = 'top';
        if ('fontKerning' in targetCtx) {
          (targetCtx as CanvasRenderingContext2D & { fontKerning: string }).fontKerning =
            layer.kerning === 'none' ? 'none' : 'normal';
        }
        if (opts.strokeColor && (opts.strokeW ?? 0) > 0) {
          targetCtx.strokeStyle = opts.strokeColor;
          targetCtx.lineWidth = opts.strokeW ?? 0;
        }
        if (opts.fillColor) {
          targetCtx.fillStyle = opts.fillColor;
        }

        const unscaledBoxW = layer.width / sx;
        targetCtx.scale(sx, sy);

        compositeLayout.lines.forEach((line, lineIdx) => {
          const baseY = lineIdx * compositeLayout.lineHeightPx - baselineShift / sy;
          let cursorX = 0;
          if (layer.textAlign === 'center') {
            cursorX = (unscaledBoxW - line.width) / 2;
          } else if (layer.textAlign === 'right') {
            cursorX = unscaledBoxW - line.width;
          }
          const startX = cursorX;

          for (let i = 0; i < line.chars.length; i++) {
            const ch = line.chars[i];
            if (opts.strokeColor && (opts.strokeW ?? 0) > 0) {
              targetCtx.strokeText(ch, cursorX, baseY);
            }
            if (opts.fillColor) {
              targetCtx.fillText(ch, cursorX, baseY);
            }
            cursorX += line.advances[i];
          }

          if (opts.drawDeco && decoration !== 'none' && line.width > 1 && opts.fillColor) {
            targetCtx.save();
            targetCtx.strokeStyle = opts.fillColor;
            targetCtx.lineWidth = Math.max(1.5, layer.fontSize * 0.065);
            const decY =
              decoration === 'underline'
                ? baseY + layer.fontSize * 1.06
                : baseY + layer.fontSize * 0.56;
            targetCtx.beginPath();
            targetCtx.moveTo(startX, decY);
            targetCtx.lineTo(startX + line.width, decY);
            targetCtx.stroke();
            targetCtx.restore();
          }
        });
      }

      targetCtx.restore();
    };

    const makeFillStyle = (targetCtx: CanvasRenderingContext2D): string | CanvasGradient => {
      if (hasGradient && layer.fillGradient) {
        if (isCurved && curvedTextGeometry) {
          const span = curvedTextGeometry.radius + layer.fontSize;
          return createCanvasGradient(
            targetCtx,
            layer.fillGradient,
            span * 2,
            span * 2,
            { x: span - curvedTextGeometry.cx, y: span - curvedTextGeometry.cy }
          );
        }
        return createCanvasGradient(targetCtx, layer.fillGradient, layer.width, textH);
      }
      return layer.fill;
    };

    const backShadow = layer.shadowEnabled
      ? {
          shadowColor: shadowColorWithOpacity(layer.shadowColor, layer.shadowOpacity ?? 0.55),
          shadowBlur: layer.shadowBlur ?? 16,
          shadowOffsetX: layer.shadowOffsetX ?? 0,
          shadowOffsetY: layer.shadowOffsetY ?? 6,
        }
      : {};

    // Pass 1: 3D & Outline Effects (back -> front)
    if (fx3d) {
      const outerTotalW = layer.strokeWidth + fx3d.outerStrokeWidth;
      if (fx3d.outerStrokeWidth > 0) {
        const oSteps = extrudeVec ? Math.max(1, extrudeVec.steps) : 0;
        for (let s = oSteps; s >= 0; s--) {
          const frac = oSteps > 0 ? s / oSteps : 0;
          const ox = extrudeVec ? extrudeVec.totalDx * frac : 0;
          const oy = extrudeVec ? extrudeVec.totalDy * frac : 0;
          drawPassOnCtx(compCtx, ox, oy, {
            strokeColor: fx3d.outerStrokeColor,
            strokeW: outerTotalW,
            fillColor: fx3d.outerStrokeColor,
            ...(s === oSteps ? backShadow : {}),
          });
        }
      }

      if (fx3d.neonEnabled && fx3d.neonBlur > 0) {
        drawPassOnCtx(compCtx, 0, 0, {
          strokeColor: fx3d.neonColor,
          strokeW: Math.max(2, layer.strokeWidth),
          fillColor: fx3d.hollow ? null : fx3d.neonColor,
          shadowColor: fx3d.neonColor,
          shadowBlur: fx3d.neonBlur * 1.15,
        });
        drawPassOnCtx(compCtx, 0, 0, {
          strokeColor: fx3d.neonColor,
          strokeW: Math.max(1.5, layer.strokeWidth * 0.7),
          fillColor: fx3d.hollow ? null : fx3d.neonColor,
          shadowColor: fx3d.neonColor,
          shadowBlur: fx3d.neonBlur * 0.45,
        });
      }

      if (extrudeVec && extrudeVec.steps > 0) {
        for (let s = extrudeVec.steps; s >= 1; s--) {
          const frac = s / extrudeVec.steps;
          const col = interpolateExtrudeColor(
            fx3d.extrudeColor,
            fx3d.extrudeEndColor || undefined,
            frac
          );
          drawPassOnCtx(compCtx, extrudeVec.totalDx * frac, extrudeVec.totalDy * frac, {
            fillColor: col,
            strokeColor: layer.strokeWidth > 0 ? col : null,
            strokeW: layer.strokeWidth > 0 ? layer.strokeWidth : 0,
            ...(fx3d.outerStrokeWidth <= 0 && s === extrudeVec.steps ? backShadow : {}),
          });
        }
      }
    }

    // Pass 2: Front Face (solid / gradient fill + stroke)
    const isHollow = Boolean(fx3d?.hollow);
    const fillStyle = isHollow ? null : makeFillStyle(compCtx);
    drawPassOnCtx(compCtx, 0, 0, {
      strokeColor: layer.strokeWidth > 0 ? layer.stroke || '#000000' : null,
      strokeW: layer.strokeWidth > 0 ? layer.strokeWidth : 0,
      fillColor: fillStyle,
      drawDeco: !isHollow,
      ...(!fx3d ? backShadow : {}),
    });

    // Pass 3: Blur Studio (alpha-safe across entire padded composite)
    const blurredCanvas = hasBlur
      ? renderBlurStudioFromCanvas(compCanvas, blurCfg, {
          preserveAlpha: true,
          scaleRatio: scale,
          bounds: {
            x: originX * scale,
            y: originY * scale,
            width: layer.width * scale,
            height: textH * scale,
          },
        })
      : compCanvas;

    // Preserve exact flat RGB on solid-color text after blur so high-density grain never creates dark edge/shadow halos
    let cleanBlurCanvas = blurredCanvas;
    const isFlatSolidText =
      hasBlur &&
      !hasGradient &&
      !fx3d &&
      !layer.shadowEnabled &&
      !(layer.strokeWidth > 0) &&
      typeof layer.fill === 'string';
    if (isFlatSolidText) {
      const tintCanvas = document.createElement('canvas');
      tintCanvas.width = blurredCanvas.width;
      tintCanvas.height = blurredCanvas.height;
      const tCtx = tintCanvas.getContext('2d');
      if (tCtx) {
        tCtx.imageSmoothingEnabled = true;
        tCtx.imageSmoothingQuality = 'high';
        tCtx.drawImage(blurredCanvas, 0, 0);
        tCtx.globalCompositeOperation = 'source-in';
        tCtx.fillStyle = layer.fill;
        tCtx.fillRect(0, 0, tintCanvas.width, tintCanvas.height);
        cleanBlurCanvas = tintCanvas;
      }
    }

    // Pass 4: Grain / Dissolve / Halftone (passes exact solid hex to bypass 8-bit premultiplied RGB shifts at faint alpha)
    const afterGrainCanvas =
      hasGrain && grainFx
        ? applyGrainDissolveToCanvas(
            cleanBlurCanvas,
            grainFx,
            scale,
            isFlatSolidText ? layer.fill : undefined
          )
        : cleanBlurCanvas;

    // Pass 5: Non-destructive Photoshop-style Filter Gallery
    const afterGalleryCanvas =
      hasFilterGallery && layer.filterGallery
        ? applyFilterGalleryToCanvas(afterGrainCanvas, layer.filterGallery)
        : afterGrainCanvas;

    const baseComposite = {
      canvas: afterGalleryCanvas,
      offsetX: boxMinX - pad,
      offsetY: boxMinY - pad,
      width: logicalW,
      height: logicalH,
    };

    // Pass 6: Text Warp, Skew & 4-Corner Perspective distortion
    return hasTextTransform && layer.transformConfig
      ? applyTextTransformToCanvas(afterGalleryCanvas, baseComposite, layer.transformConfig)
      : baseComposite;
  }, [
    useComposite,
    layer,
    isCurved,
    curvedTextGeometry,
    compositeLayout,
    textH,
    hasGradient,
    gradPts,
    hasGrain,
    grainFx,
    hasBlur,
    blurCfg,
    hasFilterGallery,
    hasTextTransform,
  ]);

  return (
    <Group
      ref={groupRef}
      {...commonProps}
      width={layer.width}
      height={textH}
      opacity={isEditing ? 0 : layer.opacity}
      globalCompositeOperation={layer.blendMode || 'source-over'}
      onDblClick={onDblClick}
      onDblTap={onDblClick}
    >
      {hasBg && !isCurved && (
        <Rect
          x={-pad}
          y={-pad / 2}
          width={layer.width + pad * 2}
          height={textH + pad}
          fill={layer.backgroundColor}
          opacity={layer.backgroundOpacity}
          cornerRadius={layer.backgroundRadius}
          listening={true}
        />
      )}

      {useComposite && compositeResult ? (
        <>
          <Rect
            x={isCurved && curvedTextGeometry ? (layer.width - curvedTextGeometry.hitWidth) / 2 : 0}
            y={
              isCurved && curvedTextGeometry
                ? curvedTextGeometry.positive
                  ? -layer.fontSize * 0.15
                  : curvedTextGeometry.cy + curvedTextGeometry.radius - curvedTextGeometry.hitHeight
                : 0
            }
            width={isCurved && curvedTextGeometry ? curvedTextGeometry.hitWidth : layer.width}
            height={isCurved && curvedTextGeometry ? curvedTextGeometry.hitHeight : textH}
            fill="rgba(0,0,0,0.001)"
            listening={true}
          />
          <KonvaImage
            image={compositeResult.canvas}
            x={compositeResult.offsetX}
            y={compositeResult.offsetY}
            width={compositeResult.width}
            height={compositeResult.height}
            listening={false}
          />
        </>
      ) : isCurved && curvedTextGeometry ? (
        <>
          <Rect
            x={(layer.width - curvedTextGeometry.hitWidth) / 2}
            y={
              curvedTextGeometry.positive
                ? -layer.fontSize * 0.15
                : curvedTextGeometry.cy + curvedTextGeometry.radius - curvedTextGeometry.hitHeight
            }
            width={curvedTextGeometry.hitWidth}
            height={curvedTextGeometry.hitHeight}
            fill="rgba(0,0,0,0.001)"
            listening={true}
          />
          <Shape
            listening={false}
            sceneFunc={(context) => {
              const rawCtx = context._context;
              const { chars, glyphWidths, advances, fontStr, radius, cx, cy } = curvedTextGeometry;
              rawCtx.save();
              rawCtx.font = fontStr;
              rawCtx.textAlign = 'center';
              rawCtx.textBaseline = 'middle';
              rawCtx.lineJoin = 'round';
              if ('fontKerning' in rawCtx) {
                (rawCtx as CanvasRenderingContext2D & { fontKerning: string }).fontKerning =
                  layer.kerning === 'none' ? 'none' : 'normal';
              }

              if (layer.shadowEnabled) {
                rawCtx.shadowColor = shadowColorWithOpacity(
                  layer.shadowColor,
                  layer.shadowOpacity ?? 0.55
                );
                rawCtx.shadowBlur = layer.shadowBlur ?? 16;
                rawCtx.shadowOffsetX = layer.shadowOffsetX ?? 0;
                rawCtx.shadowOffsetY = layer.shadowOffsetY ?? 6;
              } else {
                rawCtx.shadowColor = 'transparent';
                rawCtx.shadowBlur = 0;
              }

              let fillStyle: string | CanvasGradient = layer.fill;
              if (hasGradient && layer.fillGradient) {
                const span = radius + layer.fontSize;
                fillStyle = createCanvasGradient(
                  rawCtx,
                  layer.fillGradient,
                  span * 2,
                  span * 2,
                  { x: span - cx, y: span - cy }
                );
              }

              rawCtx.fillStyle = fillStyle;
              if (layer.strokeWidth > 0) {
                rawCtx.strokeStyle = layer.stroke || '#000000';
                rawCtx.lineWidth = layer.strokeWidth;
              }

              const sx = layer.textScaleX ?? 1;
              const sy = layer.textScaleY ?? 1;
              const baselineShift = layer.baselineShift ?? 0;
              const has3D = isTextEffect3DActive(layer);
              const fx3d = has3D ? normalizeTextEffect3D(layer.effect3d) : null;
              const extrudeVec =
                fx3d && fx3d.depth > 0 ? getExtrudeVector(fx3d.depth, fx3d.angle) : null;

              const drawCurvedPass = (
                offsetX: number,
                offsetY: number,
                opts: {
                  fillColor?: string | CanvasGradient | null;
                  strokeColor?: string | null;
                  strokeW?: number;
                  shadowColor?: string;
                  shadowBlur?: number;
                  shadowOffsetX?: number;
                  shadowOffsetY?: number;
                }
              ) => {
                rawCtx.save();
                rawCtx.translate(offsetX, offsetY);
                if (
                  opts.shadowColor &&
                  ((opts.shadowBlur ?? 0) > 0 ||
                    (opts.shadowOffsetX ?? 0) !== 0 ||
                    (opts.shadowOffsetY ?? 0) !== 0)
                ) {
                  rawCtx.shadowColor = opts.shadowColor;
                  rawCtx.shadowBlur = opts.shadowBlur ?? 0;
                  rawCtx.shadowOffsetX = opts.shadowOffsetX ?? 0;
                  rawCtx.shadowOffsetY = opts.shadowOffsetY ?? 0;
                } else {
                  rawCtx.shadowColor = 'transparent';
                  rawCtx.shadowBlur = 0;
                  rawCtx.shadowOffsetX = 0;
                  rawCtx.shadowOffsetY = 0;
                }
                if (opts.strokeColor && (opts.strokeW ?? 0) > 0) {
                  rawCtx.strokeStyle = opts.strokeColor;
                  rawCtx.lineWidth = opts.strokeW ?? 0;
                }
                if (opts.fillColor) {
                  rawCtx.fillStyle = opts.fillColor;
                }

                let dist = 0;
                for (let i = 0; i < chars.length; i++) {
                  const ch = chars[i];
                  const gw = glyphWidths[i];
                  const adv = advances[i];
                  const charCenter = dist + gw / 2;
                  const ratio =
                    curvedTextGeometry.totalLen > 0
                      ? charCenter / curvedTextGeometry.totalLen
                      : 0.5;

                  const { x: px, y: py, rot } = sampleCurvedTextPoint(curvedTextGeometry, ratio);

                  rawCtx.save();
                  rawCtx.translate(px, py);
                  rawCtx.rotate(rot);
                  if (baselineShift) rawCtx.translate(0, -baselineShift);
                  if (sx !== 1 || sy !== 1) rawCtx.scale(sx, sy);
                  if (opts.strokeColor && (opts.strokeW ?? 0) > 0) {
                    rawCtx.strokeText(ch, 0, 0);
                  }
                  if (opts.fillColor) {
                    rawCtx.fillText(ch, 0, 0);
                  }
                  rawCtx.restore();

                  dist += adv;
                }
                rawCtx.restore();
              };

              if (has3D && fx3d) {
                rawCtx.miterLimit = 2;
                const outerTotalW = layer.strokeWidth + fx3d.outerStrokeWidth;
                const backShadow = layer.shadowEnabled
                  ? {
                      shadowColor: shadowColorWithOpacity(
                        layer.shadowColor,
                        layer.shadowOpacity ?? 0.55
                      ),
                      shadowBlur: layer.shadowBlur ?? 16,
                      shadowOffsetX: layer.shadowOffsetX ?? 0,
                      shadowOffsetY: layer.shadowOffsetY ?? 6,
                    }
                  : {};

                // 1. Outer outline pass spanning extrusion depth
                if (fx3d.outerStrokeWidth > 0) {
                  const oSteps = extrudeVec ? Math.max(1, extrudeVec.steps) : 0;
                  for (let s = oSteps; s >= 0; s--) {
                    const frac = oSteps > 0 ? s / oSteps : 0;
                    const ox = extrudeVec ? extrudeVec.totalDx * frac : 0;
                    const oy = extrudeVec ? extrudeVec.totalDy * frac : 0;
                    drawCurvedPass(ox, oy, {
                      strokeColor: fx3d.outerStrokeColor,
                      strokeW: outerTotalW,
                      fillColor: fx3d.outerStrokeColor,
                      ...(s === oSteps ? backShadow : {}),
                    });
                  }
                }

                // 2. Neon glow pass behind front face
                if (fx3d.neonEnabled && fx3d.neonBlur > 0) {
                  drawCurvedPass(0, 0, {
                    strokeColor: fx3d.neonColor,
                    strokeW: Math.max(2, layer.strokeWidth),
                    fillColor: fx3d.hollow ? null : fx3d.neonColor,
                    shadowColor: fx3d.neonColor,
                    shadowBlur: fx3d.neonBlur,
                  });
                }

                // 3. 3D Extrude steps (back to front)
                if (extrudeVec && extrudeVec.steps > 0) {
                  for (let s = extrudeVec.steps; s >= 1; s--) {
                    const frac = s / extrudeVec.steps;
                    const col = interpolateExtrudeColor(
                      fx3d.extrudeColor,
                      fx3d.extrudeEndColor || undefined,
                      frac
                    );
                    drawCurvedPass(extrudeVec.totalDx * frac, extrudeVec.totalDy * frac, {
                      fillColor: col,
                      strokeColor: layer.strokeWidth > 0 ? col : null,
                      strokeW: layer.strokeWidth > 0 ? layer.strokeWidth : 0,
                      ...(fx3d.outerStrokeWidth <= 0 && s === extrudeVec.steps ? backShadow : {}),
                    });
                  }
                }

                // 4. Front face stroke + optional solid/hollow fill
                drawCurvedPass(0, 0, {
                  strokeColor: layer.strokeWidth > 0 ? layer.stroke || '#000000' : null,
                  strokeW: layer.strokeWidth > 0 ? layer.strokeWidth : 0,
                  fillColor: fx3d.hollow ? null : fillStyle,
                });
              } else {
                drawCurvedPass(0, 0, {
                  strokeColor: layer.strokeWidth > 0 ? layer.stroke || '#000000' : null,
                  strokeW: layer.strokeWidth > 0 ? layer.strokeWidth : 0,
                  fillColor: fillStyle,
                  shadowColor: layer.shadowEnabled
                    ? shadowColorWithOpacity(layer.shadowColor, layer.shadowOpacity ?? 0.55)
                    : undefined,
                  shadowBlur: layer.shadowEnabled ? (layer.shadowBlur ?? 16) : 0,
                  shadowOffsetX: layer.shadowEnabled ? (layer.shadowOffsetX ?? 0) : 0,
                  shadowOffsetY: layer.shadowEnabled ? (layer.shadowOffsetY ?? 6) : 0,
                });
              }
              rawCtx.restore();
            }}
          />
        </>
      ) : useAdvanced && advancedLayout ? (
        <>
          <Rect
            x={0}
            y={0}
            width={layer.width}
            height={textH}
            fill="rgba(0,0,0,0.001)"
            listening={true}
          />
          <Shape
            listening={false}
            sceneFunc={(context) => {
              const rawCtx = context._context;
              const sx = Math.max(0.5, Math.min(2, layer.textScaleX ?? 1));
              const sy = Math.max(0.5, Math.min(2, layer.textScaleY ?? 1));
              const baselineShift = layer.baselineShift ?? 0;
              const decoration = layer.textDecoration ?? 'none';

              rawCtx.save();
              rawCtx.font = buildFontCss(layer);
              rawCtx.textAlign = 'left';
              rawCtx.textBaseline = 'top';
              rawCtx.lineJoin = 'round';
              if ('fontKerning' in rawCtx) {
                (rawCtx as CanvasRenderingContext2D & { fontKerning: string }).fontKerning =
                  layer.kerning === 'none' ? 'none' : 'normal';
              }

              if (layer.shadowEnabled) {
                rawCtx.shadowColor = shadowColorWithOpacity(
                  layer.shadowColor,
                  layer.shadowOpacity ?? 0.55
                );
                rawCtx.shadowBlur = layer.shadowBlur ?? 16;
                rawCtx.shadowOffsetX = layer.shadowOffsetX ?? 0;
                rawCtx.shadowOffsetY = layer.shadowOffsetY ?? 6;
              } else {
                rawCtx.shadowColor = 'transparent';
                rawCtx.shadowBlur = 0;
              }

              let fillStyle: string | CanvasGradient = layer.fill;
              if (hasGradient && layer.fillGradient) {
                fillStyle = createCanvasGradient(rawCtx, layer.fillGradient, layer.width, textH);
              }

              rawCtx.fillStyle = fillStyle;
              if (layer.strokeWidth > 0) {
                rawCtx.strokeStyle = layer.stroke || '#000000';
                rawCtx.lineWidth = layer.strokeWidth;
              }

              const unscaledBoxW = layer.width / sx;
              rawCtx.scale(sx, sy);
              rawCtx.miterLimit = 2;

              const has3D = isTextEffect3DActive(layer);
              const fx3d = has3D ? normalizeTextEffect3D(layer.effect3d) : null;
              const extrudeVec =
                fx3d && fx3d.depth > 0 ? getExtrudeVector(fx3d.depth, fx3d.angle) : null;

              const drawLinesPass = (
                offsetX: number,
                offsetY: number,
                opts: {
                  fillColor?: string | CanvasGradient | null;
                  strokeColor?: string | null;
                  strokeW?: number;
                  shadowColor?: string;
                  shadowBlur?: number;
                  shadowOffsetX?: number;
                  shadowOffsetY?: number;
                  drawDeco?: boolean;
                }
              ) => {
                rawCtx.save();
                rawCtx.translate(offsetX / sx, offsetY / sy);
                if (
                  opts.shadowColor &&
                  ((opts.shadowBlur ?? 0) > 0 ||
                    (opts.shadowOffsetX ?? 0) !== 0 ||
                    (opts.shadowOffsetY ?? 0) !== 0)
                ) {
                  rawCtx.shadowColor = opts.shadowColor;
                  rawCtx.shadowBlur = opts.shadowBlur ?? 0;
                  rawCtx.shadowOffsetX = opts.shadowOffsetX ?? 0;
                  rawCtx.shadowOffsetY = opts.shadowOffsetY ?? 0;
                } else {
                  rawCtx.shadowColor = 'transparent';
                  rawCtx.shadowBlur = 0;
                  rawCtx.shadowOffsetX = 0;
                  rawCtx.shadowOffsetY = 0;
                }
                if (opts.strokeColor && (opts.strokeW ?? 0) > 0) {
                  rawCtx.strokeStyle = opts.strokeColor;
                  rawCtx.lineWidth = opts.strokeW ?? 0;
                }
                if (opts.fillColor) {
                  rawCtx.fillStyle = opts.fillColor;
                }

                advancedLayout.lines.forEach((line, lineIdx) => {
                  const baseY = lineIdx * advancedLayout.lineHeightPx - baselineShift / sy;
                  let cursorX = 0;
                  if (layer.textAlign === 'center') {
                    cursorX = (unscaledBoxW - line.width) / 2;
                  } else if (layer.textAlign === 'right') {
                    cursorX = unscaledBoxW - line.width;
                  }
                  const startX = cursorX;

                  for (let i = 0; i < line.chars.length; i++) {
                    const ch = line.chars[i];
                    if (opts.strokeColor && (opts.strokeW ?? 0) > 0) {
                      rawCtx.strokeText(ch, cursorX, baseY);
                    }
                    if (opts.fillColor) {
                      rawCtx.fillText(ch, cursorX, baseY);
                    }
                    cursorX += line.advances[i];
                  }

                  if (opts.drawDeco && decoration !== 'none' && line.width > 1 && opts.fillColor) {
                    rawCtx.save();
                    rawCtx.strokeStyle = opts.fillColor;
                    rawCtx.lineWidth = Math.max(1.5, layer.fontSize * 0.065);
                    const decY =
                      decoration === 'underline'
                        ? baseY + layer.fontSize * 1.06
                        : baseY + layer.fontSize * 0.56;
                    rawCtx.beginPath();
                    rawCtx.moveTo(startX, decY);
                    rawCtx.lineTo(startX + line.width, decY);
                    rawCtx.stroke();
                    rawCtx.restore();
                  }
                });
                rawCtx.restore();
              };

              if (has3D && fx3d) {
                const outerTotalW = layer.strokeWidth + fx3d.outerStrokeWidth;
                const backShadow = layer.shadowEnabled
                  ? {
                      shadowColor: shadowColorWithOpacity(
                        layer.shadowColor,
                        layer.shadowOpacity ?? 0.55
                      ),
                      shadowBlur: layer.shadowBlur ?? 16,
                      shadowOffsetX: layer.shadowOffsetX ?? 0,
                      shadowOffsetY: layer.shadowOffsetY ?? 6,
                    }
                  : {};

                // 1. Seamless Outer Outline spanning full extrusion depth
                if (fx3d.outerStrokeWidth > 0) {
                  const oSteps = extrudeVec ? Math.max(1, extrudeVec.steps) : 0;
                  for (let s = oSteps; s >= 0; s--) {
                    const frac = oSteps > 0 ? s / oSteps : 0;
                    const ox = extrudeVec ? extrudeVec.totalDx * frac : 0;
                    const oy = extrudeVec ? extrudeVec.totalDy * frac : 0;
                    drawLinesPass(ox, oy, {
                      strokeColor: fx3d.outerStrokeColor,
                      strokeW: outerTotalW,
                      fillColor: fx3d.outerStrokeColor,
                      ...(s === oSteps ? backShadow : {}),
                    });
                  }
                }

                // 2. Layered Neon Glow behind front face
                if (fx3d.neonEnabled && fx3d.neonBlur > 0) {
                  drawLinesPass(0, 0, {
                    strokeColor: fx3d.neonColor,
                    strokeW: Math.max(2, layer.strokeWidth),
                    fillColor: fx3d.hollow ? null : fx3d.neonColor,
                    shadowColor: fx3d.neonColor,
                    shadowBlur: fx3d.neonBlur * 1.15,
                  });
                  drawLinesPass(0, 0, {
                    strokeColor: fx3d.neonColor,
                    strokeW: Math.max(1.5, layer.strokeWidth * 0.7),
                    fillColor: fx3d.hollow ? null : fx3d.neonColor,
                    shadowColor: fx3d.neonColor,
                    shadowBlur: fx3d.neonBlur * 0.45,
                  });
                }

                // 3. 3D Extrusion steps (back -> front with color interpolation)
                if (extrudeVec && extrudeVec.steps > 0) {
                  for (let s = extrudeVec.steps; s >= 1; s--) {
                    const frac = s / extrudeVec.steps;
                    const col = interpolateExtrudeColor(
                      fx3d.extrudeColor,
                      fx3d.extrudeEndColor || undefined,
                      frac
                    );
                    drawLinesPass(extrudeVec.totalDx * frac, extrudeVec.totalDy * frac, {
                      fillColor: col,
                      strokeColor: layer.strokeWidth > 0 ? col : null,
                      strokeW: layer.strokeWidth > 0 ? layer.strokeWidth : 0,
                      ...(fx3d.outerStrokeWidth <= 0 && s === extrudeVec.steps ? backShadow : {}),
                    });
                  }
                }

                // 4. Front Face Stroke + Solid/Hollow Fill
                drawLinesPass(0, 0, {
                  strokeColor: layer.strokeWidth > 0 ? layer.stroke || '#000000' : null,
                  strokeW: layer.strokeWidth > 0 ? layer.strokeWidth : 0,
                  fillColor: fx3d.hollow ? null : fillStyle,
                  drawDeco: !fx3d.hollow,
                });
              } else {
                drawLinesPass(0, 0, {
                  strokeColor: layer.strokeWidth > 0 ? layer.stroke || '#000000' : null,
                  strokeW: layer.strokeWidth > 0 ? layer.strokeWidth : 0,
                  fillColor: fillStyle,
                  shadowColor: layer.shadowEnabled
                    ? shadowColorWithOpacity(layer.shadowColor, layer.shadowOpacity ?? 0.55)
                    : undefined,
                  shadowBlur: layer.shadowEnabled ? (layer.shadowBlur ?? 16) : 0,
                  shadowOffsetX: layer.shadowEnabled ? (layer.shadowOffsetX ?? 0) : 0,
                  shadowOffsetY: layer.shadowEnabled ? (layer.shadowOffsetY ?? 6) : 0,
                  drawDeco: true,
                });
              }

              rawCtx.restore();
            }}
          />
        </>
      ) : (
        <Text
          ref={textRef}
          x={0}
          y={0}
          width={layer.width}
          text={displayedText}
          fontFamily={`"${layer.fontFamily}", sans-serif`}
          fontSize={layer.fontSize}
          fontStyle={konvaFontStyle}
          align={layer.textAlign}
          lineHeight={layer.lineHeight}
          letterSpacing={layer.letterSpacing}
          {...(hasGradient && layer.fillGradient
            ? getKonvaGradientProps(layer.fillGradient, layer.width, textH)
            : { fill: layer.fill })}
          stroke={layer.strokeWidth > 0 ? layer.stroke : undefined}
          strokeWidth={layer.strokeWidth > 0 ? layer.strokeWidth : 0}
          fillAfterStrokeEnabled={layer.strokeWidth > 0}
          lineJoin="round"
          shadowEnabled={layer.shadowEnabled}
          shadowColor={layer.shadowColor}
          shadowBlur={layer.shadowBlur}
          shadowOffsetX={layer.shadowOffsetX ?? 0}
          shadowOffsetY={layer.shadowOffsetY}
          shadowOpacity={layer.shadowEnabled ? (layer.shadowOpacity ?? 0.65) : 0}
          shadowForStrokeEnabled={layer.shadowForStroke ?? true}
          wrap={layer.autoFitBox === false ? 'word' : 'none'}
        />
      )}
    </Group>
  );
};

// ---------------------------------------------------------------------------
// Shape Layer
// ---------------------------------------------------------------------------

interface ShapeNodeProps {
  layer: ShapeLayer;
  commonProps: Record<string, unknown>;
  onRegisterNode: (id: string, node: Konva.Node | null) => void;
  canvasConfig?: CanvasConfig;
  lowerLayers?: CanvasLayer[];
  nodeMap?: Map<string, Konva.Node>;
  backdropTick?: number;
  onDblClick?: () => void;
}

function getStrokeDashArray(
  style: ShapeLayer['strokeStyle'],
  strokeWidth: number
): number[] {
  const w = Math.max(1, strokeWidth || 2);
  if (style === 'dashed') return [Math.max(8, w * 3), Math.max(5, w * 1.8)];
  if (style === 'dotted') return [Math.max(1, w * 0.4), Math.max(6, w * 2.2)];
  return [];
}

function drawLineEndpointCap(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  dir: -1 | 1,
  cap: ShapeLayer['lineStartCap'],
  thickness: number,
  color: string
) {
  if (!cap || cap === 'none') return;
  ctx.save();
  ctx.fillStyle = color;
  ctx.strokeStyle = color;
  ctx.setLineDash([]);
  if (cap === 'arrow') {
    const size = Math.max(8, thickness * 2.8);
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x - dir * size, y - size * 0.56);
    ctx.lineTo(x - dir * size * 0.72, y);
    ctx.lineTo(x - dir * size, y + size * 0.56);
    ctx.closePath();
    ctx.fill();
  } else if (cap === 'dot') {
    const r = Math.max(3.5, thickness * 1.15);
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  } else if (cap === 'bar') {
    const halfH = Math.max(6, thickness * 1.7);
    ctx.lineWidth = Math.max(2, thickness * 0.85);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x, y - halfH);
    ctx.lineTo(x, y + halfH);
    ctx.stroke();
  }
  ctx.restore();
}

function renderShapeGrainCanvas(layer: ShapeLayer): {
  canvas: HTMLCanvasElement;
  pad: number;
  logicalW: number;
  logicalH: number;
} | null {
  if (typeof document === 'undefined' || !isGrainEffectActive(layer)) return null;
  const grainFx = normalizeGrainEffect(layer.grainEffect);
  const w = Math.max(2, layer.width);
  const h = Math.max(2, layer.height);
  const pad = Math.ceil((layer.strokeWidth || 0) + 8);
  const logicalW = w + pad * 2;
  const logicalH = h + pad * 2;
  const maxSide = 760;
  const scale = Math.min(1, maxSide / Math.max(1, logicalW, logicalH));
  const cw = Math.max(16, Math.round(logicalW * scale));
  const ch = Math.max(16, Math.round(logicalH * scale));

  const off = document.createElement('canvas');
  off.width = cw;
  off.height = ch;
  const ctx = off.getContext('2d');
  if (!ctx) return null;

  ctx.save();
  ctx.scale(scale, scale);
  ctx.translate(pad, pad);

  const makeFill = (): string | CanvasGradient => {
    if (layer.fillGradient?.enabled) {
      return createCanvasGradient(ctx, layer.fillGradient, w, h);
    }
    return layer.fill;
  };
  const fillStyle = makeFill();
  const isNoFill = !layer.fillGradient?.enabled && (!layer.fill || layer.fill === 'transparent');
  const hasStroke = layer.strokeWidth > 0 && layer.stroke && layer.stroke !== 'transparent';
  const strokeDash = getStrokeDashArray(layer.strokeStyle, layer.strokeWidth);
  ctx.lineJoin = 'round';
  ctx.lineCap = layer.strokeStyle === 'dotted' ? 'round' : 'butt';

  const drawRoundedRect = (
    rw: number,
    rh: number,
    rr: number,
    radii?: [number, number, number, number]
  ) => {
    const maxR = Math.min(rw / 2, rh / 2);
    const tl = Math.max(0, Math.min(radii ? radii[0] : rr, maxR));
    const tr = Math.max(0, Math.min(radii ? radii[1] : rr, maxR));
    const br = Math.max(0, Math.min(radii ? radii[2] : rr, maxR));
    const bl = Math.max(0, Math.min(radii ? radii[3] : rr, maxR));
    ctx.beginPath();
    ctx.moveTo(tl, 0);
    ctx.lineTo(rw - tr, 0);
    ctx.quadraticCurveTo(rw, 0, rw, tr);
    ctx.lineTo(rw, rh - br);
    ctx.quadraticCurveTo(rw, rh, rw - br, rh);
    ctx.lineTo(bl, rh);
    ctx.quadraticCurveTo(0, rh, 0, rh - bl);
    ctx.lineTo(0, bl);
    ctx.quadraticCurveTo(0, 0, tl, 0);
    ctx.closePath();
  };

  const applyStroke = (width: number, color: string) => {
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.setLineDash(strokeDash);
    ctx.stroke();
    ctx.setLineDash([]);
  };

  if (layer.type === 'circle') {
    ctx.beginPath();
    ctx.ellipse(w / 2, h / 2, w / 2, h / 2, 0, 0, Math.PI * 2);
    if (!isNoFill) {
      ctx.fillStyle = fillStyle;
      ctx.fill();
    }
    if (hasStroke) {
      applyStroke(layer.strokeWidth, layer.stroke);
    }
  } else if (layer.type === 'arrow') {
    const shaftTop = h * 0.3;
    const shaftBottom = h * 0.7;
    const headStart = w * 0.62;
    ctx.beginPath();
    ctx.moveTo(0, shaftTop);
    ctx.lineTo(headStart, shaftTop);
    ctx.lineTo(headStart, 0);
    ctx.lineTo(w, h / 2);
    ctx.lineTo(headStart, h);
    ctx.lineTo(headStart, shaftBottom);
    ctx.lineTo(0, shaftBottom);
    ctx.closePath();
    if (!isNoFill) {
      ctx.fillStyle = fillStyle;
      ctx.fill();
    }
    if (hasStroke) {
      applyStroke(layer.strokeWidth, layer.stroke);
    }
  } else if (layer.type === 'star' || layer.type === 'badge') {
    traceRoundedRadialPolygon(ctx, resolveRadialShapeConfig(layer));
    if (!isNoFill) {
      ctx.fillStyle = fillStyle;
      ctx.fill();
    }
    if (hasStroke) {
      applyStroke(layer.strokeWidth, layer.stroke);
    }
  } else if (layer.type === 'icon') {
    const def = layer.iconId ? VECTOR_ICON_MAP[layer.iconId] : undefined;
    const vbW = def?.viewBoxW ?? 24;
    const vbH = def?.viewBoxH ?? 24;
    const sx = w / vbW;
    const sy = h / vbH;
    const avgScale = Math.max(0.01, (sx + sy) / 2);
    const isMultiColor = Boolean(def?.colorSlots && def.colorSlots.length > 0);
    ctx.scale(sx, sy);
    if (def && typeof Path2D !== 'undefined') {
      def.paths.forEach((p) => {
        const path = new Path2D(p.d);
        const slotColor =
          isMultiColor && p.colorSlot
            ? resolveIconPathColor(def, p, layer.iconColors, layer.fill)
            : null;
        if (p.mode === 'stroke') {
          ctx.strokeStyle = slotColor
            ? slotColor
            : layer.fillGradient?.enabled
              ? layer.fillGradient.from
              : isNoFill
                ? hasStroke
                  ? layer.stroke
                  : 'transparent'
                : layer.fill;
          ctx.lineWidth = p.strokeOnlyWidth ?? 2;
          ctx.lineCap = (p.strokeLinecap ?? 'round') as CanvasLineCap;
          ctx.lineJoin = (p.strokeLinejoin ?? 'round') as CanvasLineJoin;
          ctx.stroke(path);
        } else {
          ctx.save();
          ctx.globalAlpha = p.fillOpacity ?? 1;
          if (slotColor) {
            ctx.fillStyle = slotColor;
            ctx.fill(path, p.fillRule ?? 'nonzero');
          } else if (!isNoFill) {
            ctx.fillStyle = fillStyle;
            ctx.fill(path, p.fillRule ?? 'nonzero');
          }
          if (hasStroke) {
            ctx.strokeStyle = layer.stroke;
            ctx.lineWidth = layer.strokeWidth / avgScale;
            ctx.stroke(path);
          }
          ctx.restore();
        }
      });
    } else if (!isNoFill) {
      drawRoundedRect(vbW, vbH, 4);
      ctx.fillStyle = fillStyle;
      ctx.fill();
    }
  } else if (layer.type === 'line') {
    const thick = Math.max(2, h);
    const hasCustomLine =
      (layer.strokeStyle && layer.strokeStyle !== 'solid') ||
      (layer.lineStartCap && layer.lineStartCap !== 'none') ||
      (layer.lineEndCap && layer.lineEndCap !== 'none');
    if (hasCustomLine) {
      if (!isNoFill) {
        const lineDash = getStrokeDashArray(layer.strokeStyle, thick);
        const capOffset = Math.max(6, thick * 2);
        const x1 = layer.lineStartCap === 'arrow' ? Math.min(w / 2, capOffset * 0.7) : 0;
        const x2 = layer.lineEndCap === 'arrow' ? Math.max(w / 2, w - capOffset * 0.7) : w;
        ctx.strokeStyle = fillStyle;
        ctx.lineWidth = thick;
        ctx.lineCap = layer.strokeStyle === 'dotted' ? 'round' : 'butt';
        ctx.setLineDash(lineDash);
        ctx.beginPath();
        ctx.moveTo(x1, h / 2);
        ctx.lineTo(x2, h / 2);
        ctx.stroke();
        ctx.setLineDash([]);
        const capColor = layer.fillGradient?.enabled ? layer.fillGradient.from : layer.fill;
        drawLineEndpointCap(ctx, 0, h / 2, -1, layer.lineStartCap, thick, capColor);
        drawLineEndpointCap(
          ctx,
          w,
          h / 2,
          1,
          layer.lineEndCap,
          thick,
          layer.fillGradient?.enabled ? layer.fillGradient.to : layer.fill
        );
      }
    } else {
      drawRoundedRect(w, thick, layer.cornerRadius);
      if (!isNoFill) {
        ctx.fillStyle = fillStyle;
        ctx.fill();
      }
    }
  } else if (layer.type === 'path') {
    const hasMulti = Boolean(layer.pathSubPaths && layer.pathSubPaths.length > 1);
    traceSubPathsOnContext(
      ctx,
      layer.pathSubPaths,
      layer.pathNodes,
      w,
      h,
      Boolean(layer.pathClosed)
    );
    if (!isNoFill && (layer.pathClosed || hasMulti || (layer.pathNodes?.length ?? 0) >= 3)) {
      ctx.fillStyle = fillStyle;
      if (hasMulti) {
        ctx.fill('evenodd');
      } else {
        ctx.fill();
      }
    }
    if (hasStroke) {
      applyStroke(layer.strokeWidth, layer.stroke);
    }
  } else {
    drawRoundedRect(w, h, layer.cornerRadius, layer.cornerRadii);
    if (!isNoFill) {
      ctx.fillStyle = fillStyle;
      ctx.fill();
    }
    if (hasStroke) {
      applyStroke(layer.strokeWidth, layer.stroke);
    }
  }
  ctx.restore();

  return {
    canvas: applyGrainDissolveToCanvas(off, grainFx, scale),
    pad,
    logicalW,
    logicalH,
  };
}

/**
 * Wraps any TextLayer or ShapeLayer in an isolated cached Konva Group and applies
 * a trailing `destination-in` alpha fade mask so fill, stroke, shadow, 3D extrusion,
 * grain, blur, and curves ALL fade cohesively without punching holes in lower layers.
 */
const OpacityFadeMaskedGroup: React.FC<{
  layer: TextLayer | ShapeLayer;
  commonProps: Record<string, unknown>;
  onRegisterNode: (id: string, node: Konva.Node | null) => void;
  onDblClick?: () => void;
  children: React.ReactNode;
}> = ({ layer, commonProps, onRegisterNode, onDblClick, children }) => {
  const groupRef = useRef<Konva.Group | null>(null);
  const fadeCfg = useMemo(() => normalizeOpacityFade(layer.opacityFade), [layer.opacityFade]);

  const pad = useMemo(() => {
    const strokePad = (layer.strokeWidth || 0) * 2;
    const shadowPad = layer.shadowEnabled
      ? (layer.shadowBlur || 0) * 2.2 +
        Math.max(0, layer.shadowSpread || 0) * 1.5 +
        Math.max(Math.abs(layer.shadowOffsetX || 0), Math.abs(layer.shadowOffsetY || 0))
      : 0;
    const fxPad =
      layer.type === 'text' && layer.effect3d?.enabled
        ? (layer.effect3d.depth || 0) + (layer.effect3d.outerStrokeWidth || 0) * 2 + (layer.effect3d.neonBlur || 0)
        : 0;
    const blurPad =
      layer.type === 'text' ? Math.max(layer.blur || 0, layer.blurConfig?.amount || 0) * 2 : 0;
    const curvePad =
      layer.type === 'text' && Math.abs(layer.curveAngle || 0) > 0
        ? Math.max(layer.width, layer.height) * 0.4
        : 0;
    const framePad =
      layer.type === 'rect' ? getResizeFramePad(layer.strokeWidth, layer.resizeFrame) : 0;
    return Math.ceil(Math.max(48, strokePad + shadowPad + fxPad + blurPad + curvePad + framePad));
  }, [layer]);

  const w = Math.max(1, layer.width);
  const h = Math.max(1, layer.height);
  const maxDim = Math.max(w + pad * 2, h + pad * 2);
  const pixelRatio = maxDim > 2000 ? 1 : maxDim > 1200 ? 1.5 : Math.min(2, Math.max(1.5, window.devicePixelRatio || 1.5));

  // Signature to force re-cache whenever any visual attribute OR fade setting changes
  const cacheSig = useMemo(() => JSON.stringify({
    w,
    h,
    pad,
    fadeCfg,
    t: layer.type,
    fill: layer.fill,
    fg: layer.fillGradient,
    stroke: layer.stroke,
    sw: layer.strokeWidth,
    sh: [layer.shadowEnabled, layer.shadowColor, layer.shadowBlur, layer.shadowSpread, layer.shadowOffsetX, layer.shadowOffsetY, layer.shadowOpacity, layer.shadowForStroke],
    bm: layer.blendMode,
    extra:
      layer.type === 'text'
        ? [
            layer.text,
            layer.fontFamily,
            layer.fontSize,
            layer.fontWeight,
            layer.fontStyle,
            layer.textAlign,
            layer.lineHeight,
            layer.letterSpacing,
            layer.textTransform,
            layer.backgroundColor,
            layer.backgroundOpacity,
            layer.backgroundPadding,
            layer.backgroundRadius,
            layer.curveAngle,
            layer.curveRadius,
            layer.curveOffset,
            layer.curveFlip,
            layer.effect3d,
            layer.grainEffect,
            layer.blur,
            layer.blurConfig,
            layer.transformConfig,
          ]
        : [
            layer.cornerRadius,
            layer.cornerRadii,
            layer.strokeStyle,
            layer.lineStartCap,
            layer.lineEndCap,
            layer.starPoints,
            layer.starInnerRatio,
            layer.pathNodes,
            layer.pathClosed,
            layer.pathSubPaths,
            layer.iconId,
            layer.iconColors,
            layer.grainEffect,
            layer.frostedGlass,
            layer.type === 'rect' ? layer.resizeFrame : undefined,
          ],
  }), [layer, w, h, pad, fadeCfg]);

  useEffect(() => {
    onRegisterNode(layer.id, groupRef.current);
    return () => onRegisterNode(layer.id, null);
  }, [layer.id, onRegisterNode]);

  useLayoutEffect(() => {
    const g = groupRef.current;
    if (!g) return;
    try {
      g.clearCache();
      g.cache({
        x: -pad,
        y: -pad,
        width: w + pad * 2,
        height: h + pad * 2,
        pixelRatio,
      });
      g.getLayer()?.batchDraw();
    } catch {
      // Ignore transient Konva cache errors on unmounted nodes
    }
    return () => {
      try {
        g.clearCache();
      } catch {
        // ignore
      }
    };
  }, [cacheSig, pad, w, h, pixelRatio]);

  return (
    <Group
      ref={groupRef}
      {...commonProps}
      width={w}
      height={h}
      globalCompositeOperation={layer.blendMode || 'source-over'}
      onDblClick={onDblClick}
    >
      {/* Keep exact bounding hit target for selecting/dragging faded regions */}
      <Rect width={w} height={h} fill="rgba(0,0,0,0.001)" listening={true} />
      {children}
      <Shape
        x={0}
        y={0}
        width={w}
        height={h}
        listening={false}
        perfectDrawEnabled={false}
        sceneFunc={(ctx) => {
          const rawCtx = ctx._context as CanvasRenderingContext2D;
          drawOpacityFadeMaskOnCtx(rawCtx, fadeCfg, w, h, {
            x: -pad,
            y: -pad,
            w: w + pad * 2,
            h: h + pad * 2,
          });
        }}
      />
    </Group>
  );
};

/**
 * Wraps any layer (image, text, or shape) when shadowSpread !== 0 so true dilated/contracted
 * drop shadows render behind the layer without distorting Transformer bounds or double-shadowing.
 */
const SpreadShadowGroup: React.FC<{
  layer: CanvasLayer;
  commonProps: Record<string, unknown>;
  onRegisterNode: (id: string, node: Konva.Node | null) => void;
  onDblClick?: () => void;
  children: React.ReactNode;
}> = ({ layer, commonProps, onRegisterNode, onDblClick, children }) => {
  const outerRef = useRef<Konva.Group | null>(null);
  const contentRef = useRef<Konva.Group | null>(null);
  const shadowCanvasRef = useRef<HTMLCanvasElement | null>(null);

  const w = Math.max(1, layer.width);
  const h = Math.max(1, layer.height);
  const spread = clampShadowSpread(layer.shadowSpread);
  const blur = Math.max(0, layer.shadowBlur ?? 16);
  const ox = layer.shadowOffsetX ?? 0;
  const oy = layer.shadowOffsetY ?? 8;
  const color = layer.shadowColor || '#000000';
  const opacity = Math.max(0, Math.min(1, layer.shadowOpacity ?? 0.55));
  const rotDeg = layer.rotation || 0;

  const srcPad = useMemo(() => {
    const strokePad = layer.type !== 'image' ? (layer.strokeWidth || 0) * 2 : 0;
    const fxPad =
      layer.type === 'text' && layer.effect3d?.enabled
        ? (layer.effect3d.depth || 0) + (layer.effect3d.outerStrokeWidth || 0) * 2 + (layer.effect3d.neonBlur || 0)
        : 0;
    const blurPad =
      layer.type === 'text' || layer.type === 'image'
        ? Math.max(layer.blur || 0, layer.blurConfig?.amount || 0) * 2
        : 0;
    const curvePad =
      layer.type === 'text' && Math.abs(layer.curveAngle || 0) > 0
        ? Math.max(w, h) * 0.4
        : 0;
    const framePad =
      layer.type === 'rect' ? getResizeFramePad(layer.strokeWidth, layer.resizeFrame) : 0;
    return Math.ceil(Math.max(24, strokePad + fxPad + blurPad + curvePad + framePad));
  }, [layer, w, h]);

  const outPad = useMemo(() => {
    const dist = Math.hypot(ox, oy);
    return Math.ceil(srcPad + Math.max(0, spread) + blur * 2.2 + dist + 16);
  }, [srcPad, spread, blur, ox, oy]);

  const maxDim = Math.max(w + outPad * 2, h + outPad * 2);
  // Keep offscreen shadow raster lightweight for ultra-large shapes/blur halos
  const shadowScale = maxDim > 1800 ? 0.6 : maxDim > 1100 ? 0.85 : 1;

  // Signature for when the underlying silhouette OR shadow params change
  const contentSig = useMemo(
    () =>
      JSON.stringify({
        w,
        h,
        srcPad,
        outPad,
        shadowScale,
        t: layer.type,
        op: layer.opacity,
        rot: rotDeg,
        spread,
        blur,
        ox,
        oy,
        color,
        shOp: opacity,
        forStroke: layer.shadowForStroke,
        extra:
          layer.type === 'image'
            ? [
                layer.src?.slice(0, 48),
                layer.src?.length,
                layer.cornerRadius,
                layer.frameShape,
                layer.cropScale,
                layer.cropX,
                layer.cropY,
                layer.flipX,
                layer.flipY,
                layer.clipMaskId,
                layer.cutoutMask?.enabled,
              ]
            : layer.type === 'text'
              ? [
                  layer.text,
                  layer.fontFamily,
                  layer.fontSize,
                  layer.fontWeight,
                  layer.fontStyle,
                  layer.textAlign,
                  layer.lineHeight,
                  layer.letterSpacing,
                  layer.textTransform,
                  layer.fill,
                  layer.stroke,
                  layer.strokeWidth,
                  layer.backgroundColor,
                  layer.backgroundOpacity,
                  layer.backgroundPadding,
                  layer.backgroundRadius,
                  layer.curveAngle,
                  layer.curveRadius,
                  layer.curveOffset,
                  layer.curveFlip,
                  layer.effect3d,
                  layer.transformConfig,
                ]
              : [
                  layer.fill,
                  layer.stroke,
                  layer.strokeWidth,
                  layer.cornerRadius,
                  layer.cornerRadii,
                  layer.strokeStyle,
                  layer.lineStartCap,
                  layer.lineEndCap,
                  layer.starPoints,
                  layer.starInnerRatio,
                  layer.pathNodes,
                  layer.pathClosed,
                  layer.pathSubPaths,
                  layer.iconId,
                  layer.type === 'rect' ? layer.resizeFrame : undefined,
                ],
      }),
    [layer, w, h, srcPad, outPad, shadowScale, rotDeg, spread, blur, ox, oy, color, opacity]
  );

  useEffect(() => {
    onRegisterNode(layer.id, outerRef.current);
    return () => onRegisterNode(layer.id, null);
  }, [layer.id, onRegisterNode]);

  useLayoutEffect(() => {
    const cg = contentRef.current;
    if (!cg) return;
    try {
      cg.clearCache();
      cg.cache({
        x: -srcPad,
        y: -srcPad,
        width: w + srcPad * 2,
        height: h + srcPad * 2,
        pixelRatio: shadowScale,
      });
      const cached = (
        cg as unknown as { _cache?: Map<string, { scene?: { _canvas?: HTMLCanvasElement } }> }
      )._cache?.get('canvas')?.scene?._canvas;
      if (cached && cached.width > 0 && cached.height > 0) {
        const rad = (-rotDeg * Math.PI) / 180;
        const localOffsetX = ox * Math.cos(rad) - oy * Math.sin(rad);
        const localOffsetY = ox * Math.sin(rad) + oy * Math.cos(rad);
        shadowCanvasRef.current = buildSpreadShadowCanvas(cached, {
          layerWidth: w,
          layerHeight: h,
          srcPad,
          outPad,
          scale: shadowScale,
          color,
          opacity,
          blur,
          spread,
          localOffsetX,
          localOffsetY,
        });
      }
      cg.clearCache();
      outerRef.current?.getLayer()?.batchDraw();
    } catch {
      // Ignore transient Konva errors during rapid unmount/edits
    }
  }, [contentSig, srcPad, outPad, w, h, shadowScale, rotDeg, ox, oy, color, opacity, blur, spread]);

  return (
    <Group
      ref={outerRef}
      {...commonProps}
      width={w}
      height={h}
      globalCompositeOperation={layer.blendMode || 'source-over'}
      onDblClick={onDblClick}
    >
      {/* Shadow-only backdrop drawn inside layer-sized Shape so Transformer stays tightly fitted */}
      <Shape
        x={0}
        y={0}
        width={w}
        height={h}
        listening={false}
        perfectDrawEnabled={false}
        sceneFunc={(ctx) => {
          const sc = shadowCanvasRef.current;
          if (!sc) return;
          const rawCtx = ctx._context as CanvasRenderingContext2D;
          rawCtx.drawImage(sc, -outPad, -outPad, w + outPad * 2, h + outPad * 2);
        }}
      />
      <Group ref={contentRef} x={0} y={0} listening={true}>
        {children}
      </Group>
    </Group>
  );
};

const ShapeNode: React.FC<ShapeNodeProps> = ({
  layer,
  commonProps,
  onRegisterNode,
  canvasConfig,
  lowerLayers,
  nodeMap,
  backdropTick = 0,
  onDblClick,
}) => {
  const ref = useRef<Konva.Node | null>(null);

  const hasGradient = Boolean(layer.fillGradient?.enabled);
  const isNoFill = !hasGradient && (!layer.fill || layer.fill === 'transparent');
  const hollowHitStroke = isNoFill ? Math.max(14, layer.strokeWidth) : undefined;
  const strokeDash = getStrokeDashArray(layer.strokeStyle, layer.strokeWidth);
  const strokeLineCap = layer.strokeStyle === 'dotted' ? 'round' : 'butt';
  const gradPts = hasGradient
    ? getBoxGradientPoints(layer.width, layer.height, layer.fillGradient?.angle ?? 135)
    : null;

  const fillProps =
    hasGradient && layer.fillGradient
      ? getKonvaGradientProps(layer.fillGradient, layer.width, layer.height)
      : { fill: isNoFill ? undefined : layer.fill };

  const fxProps = {
    globalCompositeOperation: layer.blendMode || 'source-over',
    shadowEnabled: Boolean(layer.shadowEnabled),
    shadowColor: layer.shadowColor || '#000000',
    shadowBlur: layer.shadowBlur ?? 18,
    shadowOffsetX: layer.shadowOffsetX ?? 0,
    shadowOffsetY: layer.shadowOffsetY ?? 8,
    shadowOpacity: layer.shadowEnabled ? (layer.shadowOpacity ?? 0.45) : 0,
    shadowForStrokeEnabled: layer.shadowForStroke ?? true,
  };

  const frostedResult = useMemo(() => {
    if (!canvasConfig || !lowerLayers || !nodeMap || !isFrostedGlassActive(layer)) return null;
    // Reference backdropTick so image loads / font loads trigger fresh backdrop blur snapshots
    void backdropTick;
    return renderFrostedGlassCanvas(layer, canvasConfig, lowerLayers, nodeMap);
  }, [layer, canvasConfig, lowerLayers, nodeMap, backdropTick]);

  const grainCanvasResult = useMemo(
    () => (frostedResult ? null : renderShapeGrainCanvas(layer)),
    [layer, frostedResult]
  );

  const hasFrosted = Boolean(frostedResult);
  const hasGrain = Boolean(grainCanvasResult);
  const hasCustomLineBranch =
    layer.type === 'line' &&
    Boolean(
      (layer.strokeStyle && layer.strokeStyle !== 'solid') ||
        (layer.lineStartCap && layer.lineStartCap !== 'none') ||
        (layer.lineEndCap && layer.lineEndCap !== 'none')
    );

  const hasResizeFrame = isResizeFrameActive(layer);

  // Re-register live Konva node whenever layer type or renderer branch swaps DOM/Konva primitives
  useEffect(() => {
    onRegisterNode(layer.id, ref.current);
    return () => onRegisterNode(layer.id, null);
  }, [layer.id, layer.type, hasFrosted, hasGrain, hasCustomLineBranch, hasResizeFrame, onRegisterNode]);

  if (frostedResult) {
    return (
      <Group
        ref={(n) => {
          ref.current = n;
        }}
        {...commonProps}
        {...fxProps}
        width={layer.width}
        height={layer.height}
      >
        <Rect width={layer.width} height={layer.height} fill="rgba(0,0,0,0.001)" listening={true} />
        <KonvaImage
          image={frostedResult.canvas}
          x={-frostedResult.pad}
          y={-frostedResult.pad}
          width={frostedResult.logicalW}
          height={frostedResult.logicalH}
          listening={false}
        />
      </Group>
    );
  }

  if (grainCanvasResult) {
    return (
      <Group
        ref={(n) => {
          ref.current = n;
        }}
        {...commonProps}
        {...fxProps}
        width={layer.width}
        height={layer.height}
      >
        <Rect width={layer.width} height={layer.height} fill="rgba(0,0,0,0.001)" listening={true} />
        <KonvaImage
          image={grainCanvasResult.canvas}
          x={-grainCanvasResult.pad}
          y={-grainCanvasResult.pad}
          width={grainCanvasResult.logicalW}
          height={grainCanvasResult.logicalH}
          listening={false}
        />
      </Group>
    );
  }

  if (layer.type === 'circle') {
    const r = Math.min(layer.width, layer.height) / 2;
    const cGradPts = hasGradient
      ? getBoxGradientPoints(r * 2, r * 2, layer.fillGradient?.angle ?? 135)
      : null;
    return (
      <Circle
        ref={(n) => {
          ref.current = n;
        }}
        {...commonProps}
        {...fxProps}
        x={layer.x + layer.width / 2}
        y={layer.y + layer.height / 2}
        radius={r}
        scaleX={r > 0 ? layer.width / (r * 2) : 1}
        scaleY={r > 0 ? layer.height / (r * 2) : 1}
        {...(hasGradient && layer.fillGradient
          ? getKonvaGradientProps(layer.fillGradient, r * 2, r * 2, { x: r, y: r })
          : { fill: isNoFill ? undefined : layer.fill })}
        stroke={layer.strokeWidth > 0 ? layer.stroke : undefined}
        strokeWidth={layer.strokeWidth}
        dash={strokeDash.length ? strokeDash : undefined}
        lineCap={strokeLineCap}
        hitStrokeWidth={hollowHitStroke}
      />
    );
  }

  if (layer.type === 'line') {
    const hasCustomLine =
      (layer.strokeStyle && layer.strokeStyle !== 'solid') ||
      (layer.lineStartCap && layer.lineStartCap !== 'none') ||
      (layer.lineEndCap && layer.lineEndCap !== 'none');
    if (hasCustomLine) {
      const thick = Math.max(2, layer.height);
      const lineDash = getStrokeDashArray(layer.strokeStyle, thick);
      return (
        <Group
          ref={(n) => {
            ref.current = n;
          }}
          {...commonProps}
          {...fxProps}
          width={layer.width}
          height={Math.max(12, layer.height)}
        >
          <Shape
            width={layer.width}
            height={Math.max(12, layer.height)}
            sceneFunc={(ctx, shape) => {
              const rawCtx = ctx._context as CanvasRenderingContext2D;
              if (isNoFill) {
                rawCtx.beginPath();
                rawCtx.rect(0, 0, layer.width, Math.max(12, layer.height));
                return;
              }
              const w = layer.width;
              const cy = layer.height / 2;
              const capOffset = Math.max(6, thick * 2);
              const x1 = layer.lineStartCap === 'arrow' ? Math.min(w / 2, capOffset * 0.7) : 0;
              const x2 = layer.lineEndCap === 'arrow' ? Math.max(w / 2, w - capOffset * 0.7) : w;
              let strokeCol: string | CanvasGradient = layer.fill;
              if (hasGradient && layer.fillGradient) {
                strokeCol = createCanvasGradient(rawCtx, layer.fillGradient, w, Math.max(2, layer.height));
              }
              rawCtx.save();
              rawCtx.strokeStyle = strokeCol;
              rawCtx.lineWidth = thick;
              rawCtx.lineCap = layer.strokeStyle === 'dotted' ? 'round' : 'butt';
              rawCtx.setLineDash(lineDash);
              rawCtx.beginPath();
              rawCtx.moveTo(x1, cy);
              rawCtx.lineTo(x2, cy);
              rawCtx.stroke();
              rawCtx.setLineDash([]);
              drawLineEndpointCap(
                rawCtx,
                0,
                cy,
                -1,
                layer.lineStartCap,
                thick,
                hasGradient && layer.fillGradient ? layer.fillGradient.from : layer.fill
              );
              drawLineEndpointCap(
                rawCtx,
                w,
                cy,
                1,
                layer.lineEndCap,
                thick,
                hasGradient && layer.fillGradient ? layer.fillGradient.to : layer.fill
              );
              rawCtx.restore();
              ctx.fillStrokeShape(shape);
            }}
            hitFunc={(ctx, shape) => {
              ctx.beginPath();
              ctx.rect(0, -10, layer.width, Math.max(24, layer.height + 20));
              ctx.closePath();
              ctx.fillStrokeShape(shape);
            }}
          />
        </Group>
      );
    }
    return (
      <Rect
        ref={(n) => {
          ref.current = n;
        }}
        {...commonProps}
        {...fxProps}
        width={layer.width}
        height={Math.max(2, layer.height)}
        {...fillProps}
        cornerRadius={layer.cornerRadius}
        hitStrokeWidth={Math.max(12, layer.height)}
      />
    );
  }

  if (layer.type === 'path') {
    const isClosed = Boolean(layer.pathClosed);
    const hasNodes = (layer.pathNodes?.length ?? 0) >= 2;
    const hitStroke = isNoFill || !isClosed ? Math.max(16, layer.strokeWidth + 8) : undefined;
    return (
      <Group
        ref={(n) => {
          ref.current = n;
        }}
        {...commonProps}
        {...fxProps}
        width={layer.width}
        height={layer.height}
        scaleX={1}
        scaleY={1}
        onDblClick={(e) => {
          e.cancelBubble = true;
          onDblClick?.();
        }}
        onDblTap={(e) => {
          e.cancelBubble = true;
          onDblClick?.();
        }}
      >
        <Shape
          width={layer.width}
          height={layer.height}
          {...(isClosed ||
          (layer.pathSubPaths?.length ?? 0) > 0 ||
          (layer.pathNodes?.length ?? 0) >= 3
            ? fillProps
            : {})}
          fillRule={layer.pathSubPaths && layer.pathSubPaths.length > 1 ? 'evenodd' : 'nonzero'}
          stroke={layer.strokeWidth > 0 ? layer.stroke : undefined}
          strokeWidth={layer.strokeWidth}
          dash={strokeDash.length ? strokeDash : undefined}
          lineCap={layer.strokeStyle === 'dotted' ? 'round' : isClosed ? strokeLineCap : 'round'}
          lineJoin="round"
          hitStrokeWidth={hitStroke}
          sceneFunc={(ctx, shape) => {
            if (!hasNodes && !(layer.pathSubPaths?.length)) return;
            traceSubPathsOnContext(
              ctx,
              layer.pathSubPaths,
              layer.pathNodes,
              layer.width,
              layer.height,
              isClosed
            );
            ctx.fillStrokeShape(shape);
          }}
        />
      </Group>
    );
  }

  if (layer.type === 'arrow') {
    return (
      <Group
        ref={(n) => {
          ref.current = n;
        }}
        {...commonProps}
        {...fxProps}
        width={layer.width}
        height={layer.height}
      >
        <Shape
          width={layer.width}
          height={layer.height}
          {...fillProps}
          stroke={layer.strokeWidth > 0 ? layer.stroke : undefined}
          strokeWidth={layer.strokeWidth}
          dash={strokeDash.length ? strokeDash : undefined}
          lineCap={strokeLineCap}
          hitStrokeWidth={hollowHitStroke}
          lineJoin="round"
          sceneFunc={(ctx, shape) => {
            const w = layer.width;
            const h = layer.height;
            const shaftTop = h * 0.3;
            const shaftBottom = h * 0.7;
            const headStart = w * 0.62;
            ctx.beginPath();
            ctx.moveTo(0, shaftTop);
            ctx.lineTo(headStart, shaftTop);
            ctx.lineTo(headStart, 0);
            ctx.lineTo(w, h / 2);
            ctx.lineTo(headStart, h);
            ctx.lineTo(headStart, shaftBottom);
            ctx.lineTo(0, shaftBottom);
            ctx.closePath();
            ctx.fillStrokeShape(shape);
          }}
        />
      </Group>
    );
  }

  if (layer.type === 'star' || layer.type === 'badge') {
    const cfg = resolveRadialShapeConfig(layer);
    return (
      <Group
        ref={(n) => {
          ref.current = n;
        }}
        {...commonProps}
        {...fxProps}
        width={layer.width}
        height={layer.height}
      >
        <Shape
          width={layer.width}
          height={layer.height}
          {...fillProps}
          stroke={layer.strokeWidth > 0 ? layer.stroke : undefined}
          strokeWidth={layer.strokeWidth}
          dash={strokeDash.length ? strokeDash : undefined}
          lineCap={strokeLineCap}
          hitStrokeWidth={hollowHitStroke}
          lineJoin="round"
          sceneFunc={(ctx, shape) => {
            traceRoundedRadialPolygon(ctx, cfg);
            ctx.fillStrokeShape(shape);
          }}
        />
      </Group>
    );
  }

  if (layer.type === 'icon') {
    const def = layer.iconId ? VECTOR_ICON_MAP[layer.iconId] : undefined;
    const vbW = def?.viewBoxW ?? 24;
    const vbH = def?.viewBoxH ?? 24;
    const sx = layer.width / vbW;
    const sy = layer.height / vbH;
    const avgScale = Math.max(0.01, (sx + sy) / 2);
    const isMultiColor = Boolean(def?.colorSlots && def.colorSlots.length > 0);
    const iconFillProps =
      hasGradient && layer.fillGradient
        ? getKonvaGradientProps(layer.fillGradient, vbW, vbH)
        : { fill: isNoFill ? undefined : layer.fill };

    const strokeColor = layer.strokeWidth > 0 ? layer.stroke : undefined;
    const compensatedStroke = layer.strokeWidth > 0 ? layer.strokeWidth / avgScale : 0;

    return (
      <Group
        ref={(n) => {
          ref.current = n;
        }}
        {...commonProps}
        {...fxProps}
        width={layer.width}
        height={layer.height}
      >
        <Group scaleX={sx} scaleY={sy}>
          {def ? (
            def.paths.map((p, idx) => {
              const slotColor =
                isMultiColor && p.colorSlot
                  ? resolveIconPathColor(def, p, layer.iconColors, layer.fill)
                  : null;
              return p.mode === 'stroke' ? (
                <Path
                  key={idx}
                  data={p.d}
                  fill="transparent"
                  stroke={
                    slotColor
                      ? slotColor
                      : hasGradient && layer.fillGradient
                        ? layer.fillGradient.from
                        : isNoFill
                          ? strokeColor
                          : layer.fill
                  }
                  strokeWidth={p.strokeOnlyWidth ?? 2}
                  lineCap={p.strokeLinecap ?? 'round'}
                  lineJoin={p.strokeLinejoin ?? 'round'}
                />
              ) : (
                <Path
                  key={idx}
                  data={p.d}
                  {...(slotColor ? { fill: slotColor } : iconFillProps)}
                  fillRule={p.fillRule ?? 'nonzero'}
                  opacity={p.fillOpacity ?? 1}
                  stroke={strokeColor}
                  strokeWidth={compensatedStroke}
                  dash={
                    strokeDash.length
                      ? strokeDash.map((d) => d / avgScale)
                      : undefined
                  }
                  lineJoin="round"
                  lineCap={strokeLineCap}
                />
              );
            })
          ) : (
            <Rect width={vbW} height={vbH} cornerRadius={4} {...iconFillProps} />
          )}
        </Group>
        {/* Transparent hit-area so empty interior of stroke icons remains easily draggable */}
        <Rect width={layer.width} height={layer.height} fill="rgba(0,0,0,0)" />
      </Group>
    );
  }

  if (isResizeFrameActive(layer) && layer.resizeFrame) {
    return (
      <Group
        ref={(n) => {
          ref.current = n;
        }}
        {...commonProps}
        {...fxProps}
        width={layer.width}
        height={layer.height}
      >
        <Rect width={layer.width} height={layer.height} fill="rgba(0,0,0,0.001)" />
        <Shape
          width={layer.width}
          height={layer.height}
          listening={false}
          perfectDrawEnabled={false}
          sceneFunc={(ctx) => {
            drawResizeFrameOnCtx(
              ctx._context as CanvasRenderingContext2D,
              layer.width,
              layer.height,
              layer.stroke,
              layer.strokeWidth,
              layer.strokeStyle,
              layer.resizeFrame!,
              layer.cornerRadius
            );
          }}
        />
      </Group>
    );
  }

  return (
    <Rect
      ref={(n) => {
        ref.current = n;
      }}
      {...commonProps}
      {...fxProps}
      width={layer.width}
      height={layer.height}
      {...fillProps}
      stroke={layer.strokeWidth > 0 ? layer.stroke : undefined}
      strokeWidth={layer.strokeWidth}
      dash={strokeDash.length ? strokeDash : undefined}
      lineCap={strokeLineCap}
      hitStrokeWidth={hollowHitStroke}
      cornerRadius={layer.cornerRadii ?? layer.cornerRadius}
    />
  );
};

// ---------------------------------------------------------------------------
// Screen-Space Grid Lines & Rule-of-Thirds Overlay (non-exporting)
// ---------------------------------------------------------------------------

const GridOverlay: React.FC<{
  canvas: CanvasConfig;
  zoom: number;
  showGrid: boolean;
  showThirds: boolean;
  gridSize: number;
}> = ({ canvas, zoom, showGrid, showThirds, gridSize }) => {
  if (!showGrid && !showThirds) return null;
  const scaledStep = Math.max(8, gridSize * zoom);
  const majorStep = scaledStep * 4;

  return (
    <div className="pointer-events-none absolute inset-0 z-10 overflow-hidden">
      {showGrid && (
        <div
          className="absolute inset-0"
          style={{
            backgroundImage: `
              linear-gradient(to right, rgba(132, 204, 22, 0.25) 1px, transparent 1px),
              linear-gradient(to bottom, rgba(132, 204, 22, 0.25) 1px, transparent 1px),
              linear-gradient(to right, rgba(152, 166, 149, 0.14) 1px, transparent 1px),
              linear-gradient(to bottom, rgba(152, 166, 149, 0.14) 1px, transparent 1px)
            `,
            backgroundSize: `${majorStep}px ${majorStep}px, ${majorStep}px ${majorStep}px, ${scaledStep}px ${scaledStep}px, ${scaledStep}px ${scaledStep}px`,
          }}
        />
      )}

      {showThirds && (
        <>
          <div className="absolute inset-y-0 left-1/3 w-px bg-lime-400/55" />
          <div className="absolute inset-y-0 left-2/3 w-px bg-lime-400/55" />
          <div className="absolute inset-x-0 top-1/3 h-px bg-lime-400/55" />
          <div className="absolute inset-x-0 top-2/3 h-px bg-lime-400/55" />
        </>
      )}

      {/* Subtle Center Crosshair Marks when grid is visible */}
      {showGrid && (
        <>
          <div
            className="absolute inset-y-0 left-1/2 w-px border-l border-dashed border-[#84CC16]/50"
            aria-hidden="true"
          />
          <div
            className="absolute inset-x-0 top-1/2 h-px border-t border-dashed border-[#84CC16]/50"
            aria-hidden="true"
          />
        </>
      )}

      {showGrid && canvas.width > 0 && (
        <span className="absolute top-1.5 right-1.5 text-[9px] font-mono tabular-nums text-[#BEF264] bg-[#090B09]/80 px-1.5 py-0.5 rounded-sm">
          Grid {gridSize}px
        </span>
      )}
    </div>
  );
};

// ---------------------------------------------------------------------------
// Social Media Safe-Zone Overlay (non-exporting)
// ---------------------------------------------------------------------------

const SafeZoneOverlay: React.FC<{ canvas: CanvasConfig }> = ({ canvas }) => {
  const ratio = canvas.height / Math.max(1, canvas.width);
  const isVerticalReel = canvas.presetId === 'ig-story' || ratio >= 1.55;
  const isYoutube = canvas.presetId === 'yt-thumb';
  const isFbCover = canvas.presetId === 'fb-cover';

  if (isVerticalReel) {
    return (
      <div className="pointer-events-none absolute inset-0 z-20">
        <div
          className="absolute inset-x-0 top-0 bg-amber-400/12 border-b border-dashed border-amber-400/70 flex items-end justify-center pb-1"
          style={{ height: '14%' }}
        >
          <span className="text-[10px] font-mono text-amber-200 bg-black/55 px-1.5 py-0.5 rounded-sm">
            Header / Profile (14%)
          </span>
        </div>
        <div
          className="absolute right-0 bg-amber-400/12 border-l border-dashed border-amber-400/70 flex items-center justify-center"
          style={{ top: '42%', height: '38%', width: '15%' }}
        >
          <span className="text-[9px] font-mono text-amber-200 bg-black/55 px-1 py-0.5 rounded-sm -rotate-90 whitespace-nowrap">
            Icons
          </span>
        </div>
        <div
          className="absolute inset-x-0 bottom-0 bg-amber-400/12 border-t border-dashed border-amber-400/70 flex items-start justify-center pt-1"
          style={{ height: '20%' }}
        >
          <span className="text-[10px] font-mono text-amber-200 bg-black/55 px-1.5 py-0.5 rounded-sm">
            Caption / Audio (20%)
          </span>
        </div>
        <div
          className="absolute border border-emerald-400/40"
          style={{ top: '14%', bottom: '20%', left: '6%', right: '15%' }}
        />
      </div>
    );
  }

  if (isYoutube) {
    return (
      <div className="pointer-events-none absolute inset-0 z-20">
        <div
          className="absolute border border-dashed border-emerald-400/60"
          style={{ inset: '5%' }}
        />
        <div
          className="absolute bg-amber-400/18 border border-dashed border-amber-400/80 flex items-center justify-center"
          style={{ right: '2%', bottom: '4%', width: '16%', height: '14%' }}
        >
          <span className="text-[10px] font-mono text-amber-100 bg-black/60 px-1 py-0.5 rounded-sm">
            Duration
          </span>
        </div>
      </div>
    );
  }

  if (isFbCover) {
    return (
      <div className="pointer-events-none absolute inset-0 z-20">
        <div
          className="absolute inset-y-0 border-x border-dashed border-emerald-400/70 bg-emerald-400/5 flex items-start justify-center pt-1"
          style={{ left: '11%', right: '11%' }}
        >
          <span className="text-[10px] font-mono text-emerald-200 bg-black/55 px-1.5 py-0.5 rounded-sm">
            Mobile Safe Zone
          </span>
        </div>
      </div>
    );
  }

  return (
    <div className="pointer-events-none absolute inset-0 z-20">
      <div
        className="absolute border border-dashed border-emerald-400/55"
        style={{ inset: '6%' }}
      >
        <span className="absolute -top-4 left-0 text-[9px] font-mono text-emerald-300 bg-black/55 px-1 py-0.5 rounded-sm">
          Safe Margin 6%
        </span>
      </div>
      <div className="absolute inset-y-0 left-1/2 w-px border-l border-dashed border-white/20" />
      <div className="absolute inset-x-0 top-1/2 h-px border-t border-dashed border-white/20" />
    </div>
  );
};

// ---------------------------------------------------------------------------
// Screen-Space Smart Snapping Guides, Equal-Gap Badges & Drag Readout
// ---------------------------------------------------------------------------

const SmartGuidesOverlay: React.FC<{
  guides: SnapGuideLine[];
  gaps: GapIndicator[];
  alignedBoxes?: RectBox[];
  snapBypassed?: boolean;
  canvasW?: number;
  canvasH?: number;
  dragReadout: { x: number; y: number; boxX: number; boxY: number; boxW: number; boxH: number } | null;
  zoom: number;
}> = ({
  guides,
  gaps,
  alignedBoxes = [],
  snapBypassed = false,
  canvasW,
  canvasH,
  dragReadout,
  zoom,
}) => {
  if (
    guides.length === 0 &&
    gaps.length === 0 &&
    alignedBoxes.length === 0 &&
    !dragReadout
  ) {
    return null;
  }

  const getGuideColor = (g: SnapGuideLine) => {
    if (g.kind === 'layer') return '#A3E635';
    if (g.kind === 'thirds') return '#22C55E';
    if (g.kind === 'grid') return '#4ADE80';
    if (g.label === 'Margin') return '#22C55E';
    if (g.label === 'Center') return '#A3E635';
    return '#84CC16';
  };

  const snapSummary = dragReadout
    ? getSnapFeedbackLabel(guides, gaps, snapBypassed)
    : null;
  const hasSnapLock = guides.length > 0 || gaps.some((g) => g.kind === 'equal');

  // Keep the live coordinate + snap status pill cleanly inside the canvas bounds
  let readoutLeft = 0;
  let readoutTop = 0;
  if (dragReadout) {
    const estW = snapSummary ? 168 : 104;
    const estH = 24;
    const preferredLeft = (dragReadout.boxX + dragReadout.boxW) * zoom + 10;
    const preferredTop = (dragReadout.boxY + dragReadout.boxH) * zoom + 10;
    const maxW = canvasW ? canvasW * zoom : Infinity;
    const maxH = canvasH ? canvasH * zoom : Infinity;
    readoutLeft =
      preferredLeft + estW > maxW - 4
        ? Math.max(4, dragReadout.boxX * zoom - estW - 10)
        : Math.max(4, preferredLeft);
    readoutTop =
      preferredTop + estH > maxH - 4
        ? Math.max(4, dragReadout.boxY * zoom - estH - 10)
        : Math.max(4, preferredTop);
    if (Number.isFinite(maxW)) {
      readoutLeft = Math.min(readoutLeft, Math.max(4, maxW - estW - 4));
    }
    if (Number.isFinite(maxH)) {
      readoutTop = Math.min(readoutTop, Math.max(4, maxH - estH - 4));
    }
  }

  return (
    <div className="pointer-events-none absolute inset-0 z-30">
      {/* Subtle Target Outlines on Sibling Layers Matching the Active Snap Line */}
      {alignedBoxes.map((b, idx) => (
        <div
          key={`align-box-${idx}`}
          className="absolute rounded-[2px] border border-[#A3E635]/60 bg-[#A3E635]/[0.035] transition-opacity duration-75"
          style={{
            left: b.x * zoom,
            top: b.y * zoom,
            width: Math.max(1, b.width * zoom),
            height: Math.max(1, b.height * zoom),
            boxShadow: 'inset 0 0 0 1px rgba(163, 230, 53, 0.14)',
          }}
        />
      ))}

      {/* Guide Segments */}
      {guides.map((g, idx) => {
        const color = getGuideColor(g);
        const isSolid = g.kind === 'layer';
        const anchorPoints =
          g.anchors && g.anchors.length > 0
            ? g.anchors
            : isSolid
              ? [g.start, g.end]
              : [];

        if (g.orientation === 'v') {
          const top = g.start * zoom;
          const height = Math.max(1, (g.end - g.start) * zoom);
          const labelNearRight =
            typeof canvasW === 'number' && g.position * zoom > canvasW * zoom - 62;
          return (
            <div key={`g-v-${idx}`} className="absolute" style={{ left: g.position * zoom, top, height }}>
              <div
                className="w-px h-full"
                style={{
                  backgroundColor: isSolid ? color : undefined,
                  borderLeft: isSolid ? undefined : `1px dashed ${color}`,
                  boxShadow: isSolid
                    ? '0 0 6px rgba(163, 230, 53, 0.5)'
                    : g.label === 'Center'
                      ? '0 0 5px rgba(163, 230, 53, 0.35)'
                      : undefined,
                }}
              />
              {anchorPoints.map((ay, aIdx) => (
                <span
                  key={`a-v-${aIdx}`}
                  className="absolute -left-[3px] w-[7px] h-[7px] rounded-full ring-1 ring-[#090B09]"
                  style={{
                    top: (ay - g.start) * zoom - 3.5,
                    backgroundColor: color,
                    boxShadow: '0 0 6px rgba(163, 230, 53, 0.65)',
                  }}
                />
              ))}
              {g.label && (
                <span
                  className={`absolute top-2 px-1.5 py-0.5 rounded bg-[#090B09]/92 border text-[9px] font-semibold font-mono leading-none whitespace-nowrap shadow ${
                    labelNearRight ? 'right-1.5' : 'left-1.5'
                  }`}
                  style={{ color, borderColor: `${color}55` }}
                >
                  {g.label}
                </span>
              )}
            </div>
          );
        }

        const left = g.start * zoom;
        const width = Math.max(1, (g.end - g.start) * zoom);
        const labelNearBottom =
          typeof canvasH === 'number' && g.position * zoom > canvasH * zoom - 28;
        return (
          <div key={`g-h-${idx}`} className="absolute" style={{ top: g.position * zoom, left, width }}>
            <div
              className="h-px w-full"
              style={{
                backgroundColor: isSolid ? color : undefined,
                borderTop: isSolid ? undefined : `1px dashed ${color}`,
                boxShadow: isSolid
                  ? '0 0 6px rgba(163, 230, 53, 0.5)'
                  : g.label === 'Center'
                    ? '0 0 5px rgba(163, 230, 53, 0.35)'
                    : undefined,
              }}
            />
            {anchorPoints.map((ax, aIdx) => (
              <span
                key={`a-h-${aIdx}`}
                className="absolute -top-[3px] w-[7px] h-[7px] rounded-full ring-1 ring-[#090B09]"
                style={{
                  left: (ax - g.start) * zoom - 3.5,
                  backgroundColor: color,
                  boxShadow: '0 0 6px rgba(163, 230, 53, 0.65)',
                }}
              />
            ))}
            {g.label && (
              <span
                className={`absolute left-2 px-1.5 py-0.5 rounded bg-[#090B09]/92 border text-[9px] font-semibold font-mono leading-none whitespace-nowrap shadow ${
                  labelNearBottom ? 'bottom-1.5' : 'top-1.5'
                }`}
                style={{ color, borderColor: `${color}55` }}
              >
                {g.label}
              </span>
            )}
          </div>
        );
      })}

      {/* Live Distance Badges (Layer Gaps, Equal Spacing & Canvas Boundaries) */}
      {gaps.map((gap, idx) => {
        const isCanvas = gap.kind === 'canvas';
        const isEqual = gap.kind === 'equal';
        const lineColor = isEqual ? '#A3E635' : isCanvas ? 'rgba(132, 204, 22, 0.78)' : '#84CC16';
        const tickColor = isEqual ? '#A3E635' : '#84CC16';
        const labelText = isEqual ? `= ${gap.distance}px` : `${gap.distance}px`;

        const pillClass = isEqual
          ? 'relative px-1.5 py-[1px] bg-[#A3E635] text-[#080B06] font-bold text-[9.5px] leading-tight font-mono tabular-nums rounded-sm shadow-[0_0_10px_rgba(163,230,53,0.5)] whitespace-nowrap'
          : isCanvas
            ? 'relative px-1.5 py-[1px] bg-[#090B09]/92 border border-[#84CC16]/65 text-[#D9F99D] font-semibold text-[9px] leading-tight font-mono tabular-nums rounded-sm shadow whitespace-nowrap'
            : 'relative px-1.5 py-[1px] bg-[#84CC16] text-[#0A0D07] font-semibold text-[9px] leading-tight font-mono tabular-nums rounded-sm shadow whitespace-nowrap';

        if (gap.orientation === 'h') {
          const left = gap.from * zoom;
          const width = Math.max(1, (gap.to - gap.from) * zoom);
          const top = gap.cross * zoom;
          const tight = width < (isEqual ? 48 : 38);
          return (
            <div
              key={`gap-h-${idx}`}
              className="absolute flex items-center justify-center"
              style={{ left, top: top - 10, width, height: 20 }}
            >
              <div
                className="absolute inset-x-0 top-1/2 -translate-y-1/2"
                style={{
                  height: isEqual ? '1.5px' : '1px',
                  backgroundColor: isCanvas ? undefined : lineColor,
                  borderTop: isCanvas ? `1px dashed ${lineColor}` : undefined,
                }}
              />
              <div
                className="absolute left-0 top-1/2 -translate-y-1/2 w-px h-2.5"
                style={{ backgroundColor: tickColor }}
              />
              <div
                className="absolute right-0 top-1/2 -translate-y-1/2 w-px h-2.5"
                style={{ backgroundColor: tickColor }}
              />
              <span
                className={pillClass}
                style={tight ? { transform: 'translateY(-13px)' } : undefined}
              >
                {labelText}
              </span>
            </div>
          );
        }

        const top = gap.from * zoom;
        const height = Math.max(1, (gap.to - gap.from) * zoom);
        const left = gap.cross * zoom;
        const tight = height < 24;
        return (
          <div
            key={`gap-v-${idx}`}
            className="absolute flex items-center justify-center"
            style={{ top, left: left - 24, height, width: 48 }}
          >
            <div
              className="absolute inset-y-0 left-1/2 -translate-x-1/2"
              style={{
                width: isEqual ? '1.5px' : '1px',
                backgroundColor: isCanvas ? undefined : lineColor,
                borderLeft: isCanvas ? `1px dashed ${lineColor}` : undefined,
              }}
            />
            <div
              className="absolute top-0 left-1/2 -translate-x-1/2 h-px w-2.5"
              style={{ backgroundColor: tickColor }}
            />
            <div
              className="absolute bottom-0 left-1/2 -translate-x-1/2 h-px w-2.5"
              style={{ backgroundColor: tickColor }}
            />
            <span
              className={pillClass}
              style={tight ? { transform: 'translateX(26px)' } : undefined}
            >
              {labelText}
            </span>
          </div>
        );
      })}

      {/* Live Drag Coordinates + Alignment Snap Feedback (clamped inside canvas bounds) */}
      {dragReadout && (
        <div
          className={`absolute flex items-center gap-1.5 px-2 py-0.5 rounded bg-[#090B09]/95 border text-[10px] font-mono tabular-nums shadow-lg whitespace-nowrap transition-opacity duration-75 ${
            snapBypassed
              ? 'border-amber-400/55 text-[#F3F6F1]'
              : hasSnapLock
                ? 'border-[#A3E635]/85 text-[#F3F6F1] shadow-[0_0_12px_rgba(163,230,53,0.25)]'
                : 'border-[#84CC16]/55 text-[#F3F6F1]'
          }`}
          style={{ left: readoutLeft, top: readoutTop }}
        >
          <span>
            X {dragReadout.x} · Y {dragReadout.y}
          </span>
          {snapSummary && (
            <>
              <span className="w-px h-2.5 bg-white/15" />
              <span
                className={`inline-flex items-center gap-1 font-semibold ${
                  snapBypassed ? 'text-amber-300' : 'text-[#A3E635]'
                }`}
              >
                <span
                  className={`w-1.5 h-1.5 rounded-full ${
                    snapBypassed ? 'bg-amber-300' : 'bg-[#A3E635]'
                  }`}
                />
                {snapSummary}
              </span>
            </>
          )}
        </div>
      )}
    </div>
  );
};

// ---------------------------------------------------------------------------
// Interactive Blur Studio Overlay (Field Pins, Radial Center, Tilt-Shift Band)
// ---------------------------------------------------------------------------

interface BlurStudioOverlayProps {
  layer: ImageLayer | TextLayer;
  zoom: number;
  activePinId: string | null;
  activeStackItemId?: string | null;
  onSelectPin: (pinId: string | null) => void;
  onUpdateBlurConfig: (layerId: string, config: ImageBlurConfig, live?: boolean) => void;
  onExit: () => void;
}

const BlurStudioOverlay: React.FC<BlurStudioOverlayProps> = ({
  layer,
  zoom,
  activePinId,
  activeStackItemId = null,
  onSelectPin,
  onUpdateBlurConfig,
  onExit,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const dragStateRef = useRef<{
    kind: 'pin' | 'radial' | 'tilt';
    pinId?: string;
    moved: boolean;
  } | null>(null);

  const rawCfg = useMemo(() => normalizeBlurConfig(layer), [layer]);
  const stack = useMemo(() => getBlurStack(rawCfg), [rawCfg]);
  const targetItem = useMemo(() => {
    const isInteractive = (m: string) => m === 'field' || m === 'radial' || m === 'tilt-shift';
    if (activeStackItemId) {
      const exact = stack.find((it) => it.id === activeStackItemId && isInteractive(it.mode));
      if (exact) return exact;
    }
    return (
      stack.find((it) => it.enabled && isInteractive(it.mode)) ||
      stack.find((it) => isInteractive(it.mode)) ||
      null
    );
  }, [activeStackItemId, stack]);

  const commitTargetPatch = useCallback(
    (patch: Partial<typeof rawCfg>, live: boolean) => {
      if (!targetItem) return;
      const nextStack = stack.map((it) =>
        it.id === targetItem.id
          ? {
              ...it,
              ...(patch.pins !== undefined ? { pins: patch.pins } : {}),
              ...(patch.centerX !== undefined ? { centerX: patch.centerX } : {}),
              ...(patch.centerY !== undefined ? { centerY: patch.centerY } : {}),
              ...(patch.focusPos !== undefined ? { focusPos: patch.focusPos } : {}),
            }
          : it
      );
      onUpdateBlurConfig(layer.id, syncBlurConfigFromStack(nextStack), live);
    },
    [layer.id, onUpdateBlurConfig, stack, targetItem]
  );

  const cfg = targetItem || rawCfg;
  const dispW = layer.width * zoom;
  const dispH = layer.height * zoom;
  const minDisp = Math.min(dispW, dispH);

  const toNormalized = useCallback((clientX: number, clientY: number) => {
    const el = containerRef.current;
    if (!el) return { nx: 0.5, ny: 0.5 };
    const rect = el.getBoundingClientRect();
    // Convert screen coords into local unrotated box space around center
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const dx = clientX - cx;
    const dy = clientY - cy;
    const rad = (-(layer.rotation || 0) * Math.PI) / 180;
    const lx = dx * Math.cos(rad) - dy * Math.sin(rad);
    const ly = dx * Math.sin(rad) + dy * Math.cos(rad);
    // Allow Field Blur pins outside [0, 1] across the entire artboard margin
    const minBound = cfg.mode === 'field' ? -4 : 0;
    const maxBound = cfg.mode === 'field' ? 5 : 1;
    const nx = Math.max(minBound, Math.min(maxBound, lx / Math.max(1, dispW) + 0.5));
    const ny = Math.max(minBound, Math.min(maxBound, ly / Math.max(1, dispH) + 0.5));
    return { nx, ny };
  }, [cfg.mode, dispH, dispW, layer.rotation]);

  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      const ds = dragStateRef.current;
      if (!ds || !targetItem) return;
      ds.moved = true;
      const { nx, ny } = toNormalized(e.clientX, e.clientY);

      if (ds.kind === 'pin' && ds.pinId) {
        const nextPins = targetItem.pins.map((p) =>
          p.id === ds.pinId
            ? { ...p, nx: Math.round(nx * 1000) / 1000, ny: Math.round(ny * 1000) / 1000 }
            : p
        );
        commitTargetPatch({ pins: nextPins }, true);
      } else if (ds.kind === 'radial') {
        commitTargetPatch(
          { centerX: Math.round(nx * 1000) / 1000, centerY: Math.round(ny * 1000) / 1000 },
          true
        );
      } else if (ds.kind === 'tilt') {
        const rad = ((targetItem.angle || 0) * Math.PI) / 180;
        const dx = nx - 0.5;
        const dy = ny - 0.5;
        const proj = dx * Math.sin(rad) + dy * Math.cos(rad);
        const focusPos = Math.max(0.05, Math.min(0.95, 0.5 + proj));
        commitTargetPatch({ focusPos: Math.round(focusPos * 1000) / 1000 }, true);
      }
    };

    const onUp = () => {
      dragStateRef.current = null;
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };
  }, [commitTargetPatch, targetItem, toNormalized]);

  const handleSurfaceClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (e.target !== e.currentTarget) return;
    if (!targetItem || targetItem.mode !== 'field') return;
    const { nx, ny } = toNormalized(e.clientX, e.clientY);
    const newPin: FieldBlurPin = {
      id: makeBlurPinId(),
      nx: Math.round(nx * 1000) / 1000,
      ny: Math.round(ny * 1000) / 1000,
      blur: 14,
      falloff: 0.38,
    };
    const nextPins = [...targetItem.pins, newPin];
    commitTargetPatch({ pins: nextPins }, false);
    onSelectPin(newPin.id);
  };

  if (!targetItem || (cfg.mode !== 'field' && cfg.mode !== 'radial' && cfg.mode !== 'tilt-shift')) {
    return null;
  }

  const isFieldMode = cfg.mode === 'field';
  const layerBoxStyle: React.CSSProperties = {
    left: layer.x * zoom,
    top: layer.y * zoom,
    width: dispW,
    height: dispH,
    transform: layer.rotation ? `rotate(${layer.rotation}deg)` : undefined,
    transformOrigin: 'top left',
  };

  const controlBadge = (
    <div
      className="pointer-events-auto absolute -top-9 left-0 flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#131713]/95 border border-[#84CC16]/60 shadow-xl backdrop-blur-md whitespace-nowrap"
      onClick={(e) => e.stopPropagation()}
    >
      <span className="text-[10px] font-medium text-[#A3E635]">
        {isFieldMode
          ? 'Field Blur · Click anywhere to add a pin'
          : cfg.mode === 'radial'
            ? 'Radial Blur · Drag center point'
            : 'Tilt-Shift · Drag focus band'}
      </span>
      <button
        type="button"
        onClick={onExit}
        className="ml-1 inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#84CC16] hover:bg-[#A3E635] text-[#0A0D07] text-[10px] font-semibold cursor-pointer"
      >
        <Check className="w-2.5 h-2.5" />
        Done
      </button>
    </div>
  );

  const innerOverlayContent = (
    <>
      {controlBadge}

      {/* Field Blur Pins */}
      {cfg.mode === 'field' &&
        cfg.pins.map((pin, idx) => {
          const isSelected = pin.id === activePinId;
          const isFocus = pin.blur <= 0.5;
          const ringDiameter = Math.max(36, Math.min(minDisp * 1.4, pin.falloff * minDisp * 1.35));
          return (
            <div
              key={pin.id}
              className="absolute"
              style={{
                left: `${pin.nx * 100}%`,
                top: `${pin.ny * 100}%`,
                transform: 'translate(-50%, -50%)',
              }}
              onClick={(e) => {
                e.stopPropagation();
                onSelectPin(pin.id);
              }}
            >
              {/* Falloff Radius Ring */}
              <div
                className={`pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full border border-dashed transition-opacity ${
                  isSelected
                    ? isFocus
                      ? 'border-[#A3E635]/85 opacity-100'
                      : 'border-white/75 opacity-95'
                    : 'border-white/40 opacity-50'
                }`}
                style={{ width: ringDiameter, height: ringDiameter }}
              />
              {/* Draggable Pin Handle */}
              <button
                type="button"
                onPointerDown={(e) => {
                  e.stopPropagation();
                  (e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId);
                  onSelectPin(pin.id);
                  dragStateRef.current = { kind: 'pin', pinId: pin.id, moved: false };
                }}
                className={`relative w-7 h-7 rounded-full border-2 flex items-center justify-center shadow-lg transition-transform cursor-grab active:cursor-grabbing ${
                  isFocus
                    ? 'bg-[#0A0D07]/85 border-[#A3E635] text-[#A3E635]'
                    : 'bg-[#131713]/85 border-white/90 text-white'
                } ${isSelected ? 'scale-110 ring-2 ring-[#84CC16]/50' : ''}`}
                title={`Pin ${idx + 1}: ${isFocus ? 'Focus (0px)' : `Blur ${Math.round(pin.blur)}px`}`}
              >
                <span className="text-[9px] font-mono font-bold tabular-nums leading-none">
                  {Math.round(pin.blur)}
                </span>
              </button>
            </div>
          );
        })}

      {/* Radial Blur Center Pin */}
      {cfg.mode === 'radial' && (
        <div
          className="absolute"
          style={{
            left: `${cfg.centerX * 100}%`,
            top: `${cfg.centerY * 100}%`,
            transform: 'translate(-50%, -50%)',
          }}
        >
          <div className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-24 h-24 rounded-full border border-dashed border-[#A3E635]/60" />
          <button
            type="button"
            onPointerDown={(e) => {
              e.stopPropagation();
              dragStateRef.current = { kind: 'radial', moved: false };
            }}
            className="relative w-7 h-7 rounded-full bg-[#0A0D07]/90 border-2 border-[#A3E635] flex items-center justify-center shadow-lg cursor-grab active:cursor-grabbing"
            title="Drag radial blur center"
          >
            <span className="w-2 h-2 rounded-full bg-[#A3E635]" />
          </button>
        </div>
      )}

      {/* Tilt-Shift Focus Band */}
      {cfg.mode === 'tilt-shift' && (() => {
        const rad = ((cfg.angle || 0) * Math.PI) / 180;
        const offsetPx = (cfg.focusPos - 0.5) * Math.max(dispW, dispH) * 0.72;
        const cx = dispW / 2 + Math.sin(rad) * offsetPx;
        const cy = dispH / 2 + Math.cos(rad) * offsetPx;
        const halfBand = Math.max(10, (cfg.focusWidth * dispH) / 2);
        const halfFeather = Math.max(12, halfBand + (cfg.feather * dispH) / 2);
        const lineLen = Math.hypot(dispW, dispH) * 1.4;
        return (
          <div className="pointer-events-none absolute inset-0 overflow-hidden">
            <div
              className="absolute"
              style={{
                left: cx,
                top: cy,
                width: lineLen,
                height: 0,
                transform: `translate(-50%, -50%) rotate(${-cfg.angle}deg)`,
              }}
            >
              {/* Feather outer lines */}
              <div
                className="w-full border-t border-dashed border-white/55 absolute"
                style={{ top: -halfFeather }}
              />
              <div
                className="w-full border-t border-dashed border-white/55 absolute"
                style={{ top: halfFeather }}
              />
              {/* Sharp focus band lines */}
              <div
                className="w-full border-t-2 border-[#A3E635]/90 absolute"
                style={{ top: -halfBand }}
              />
              <div
                className="w-full border-t-2 border-[#A3E635]/90 absolute"
                style={{ top: halfBand }}
              />
              {/* Draggable Center Handle */}
              <button
                type="button"
                onPointerDown={(e) => {
                  e.stopPropagation();
                  dragStateRef.current = { kind: 'tilt', moved: false };
                }}
                className="pointer-events-auto absolute left-1/2 top-0 -translate-x-1/2 -translate-y-1/2 w-7 h-7 rounded-full bg-[#0A0D07]/90 border-2 border-[#A3E635] flex items-center justify-center shadow-lg cursor-grab active:cursor-grabbing"
                title="Drag focus band position"
              >
                <span className="w-2 h-2 rounded-full bg-[#A3E635]" />
              </button>
            </div>
          </div>
        );
      })()}
    </>
  );

  if (isFieldMode) {
    return (
      <div
        onClick={handleSurfaceClick}
        className="absolute inset-0 z-30 cursor-crosshair"
        style={{ touchAction: 'none' }}
      >
        {/* Reference frame for layer bounds; pins can live outside it */}
        <div
          ref={containerRef}
          className="pointer-events-none absolute border border-dashed border-[#A3E635]/80"
          style={layerBoxStyle}
        >
          <div className="pointer-events-none relative w-full h-full">
            {controlBadge}
            {cfg.pins.map((pin, idx) => {
              const isSelected = pin.id === activePinId;
              const isFocus = pin.blur <= 0.5;
              const ringDiameter = Math.max(36, Math.min(minDisp * 1.4, pin.falloff * minDisp * 1.35));
              return (
                <div
                  key={pin.id}
                  className="pointer-events-auto absolute"
                  style={{
                    left: `${pin.nx * 100}%`,
                    top: `${pin.ny * 100}%`,
                    transform: 'translate(-50%, -50%)',
                  }}
                  onClick={(e) => {
                    e.stopPropagation();
                    onSelectPin(pin.id);
                  }}
                >
                  <div
                    className={`pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full border border-dashed transition-opacity ${
                      isSelected
                        ? isFocus
                          ? 'border-[#A3E635]/85 opacity-100'
                          : 'border-white/75 opacity-95'
                        : 'border-white/40 opacity-50'
                    }`}
                    style={{ width: ringDiameter, height: ringDiameter }}
                  />
                  <button
                    type="button"
                    onPointerDown={(e) => {
                      e.stopPropagation();
                      (e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId);
                      onSelectPin(pin.id);
                      dragStateRef.current = { kind: 'pin', pinId: pin.id, moved: false };
                    }}
                    className={`relative w-7 h-7 rounded-full border-2 flex items-center justify-center shadow-lg transition-transform cursor-grab active:cursor-grabbing ${
                      isFocus
                        ? 'bg-[#0A0D07]/85 border-[#A3E635] text-[#A3E635]'
                        : 'bg-[#131713]/85 border-white/90 text-white'
                    } ${isSelected ? 'scale-110 ring-2 ring-[#84CC16]/50' : ''}`}
                    title={`Pin ${idx + 1}: ${isFocus ? 'Focus (0px)' : `Blur ${Math.round(pin.blur)}px`}`}
                  >
                    <span className="text-[9px] font-mono font-bold tabular-nums leading-none">
                      {Math.round(pin.blur)}
                    </span>
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      onClick={handleSurfaceClick}
      className="absolute z-30 border border-dashed border-[#A3E635]/80 cursor-default"
      style={layerBoxStyle}
    >
      {innerOverlayContent}
    </div>
  );
};

// ---------------------------------------------------------------------------
// Main CanvasStage Component
// ---------------------------------------------------------------------------

export const CanvasStage = forwardRef<CanvasStageHandle, CanvasStageProps>(
  (
    {
      canvas,
      layers,
      selectedLayerIds,
      zoom,
      showSafeZones,
      showGrid,
      showThirds,
      snapToGrid,
      gridSize,
      onSelectLayers,
      onToggleSelectLayer,
      onUpdateLayerLocal,
      onCommitLayerUpdate,
      onCommitBatchUpdates,
      onDropFiles,
      onQuickAction,
      onZoomChange,
      onFitZoom,
      onToggleGrid,
      onToggleSafeZones,
      onContextMenu,
      blurOverlayLayerId,
      activeBlurPinId,
      activeBlurStackItemId,
      onSelectBlurPin,
      onUpdateBlurConfig,
      onExitBlurOverlay,
      editTextRequestId,
      onClearEditTextRequest,
      hasCopiedStyle = false,
      onCopyStyle,
      onPasteStyle,
      onDuplicateLayer,
      onBringToFront,
      onDeleteLayer,
      onToggleLockLayer,
      onSaveAsEffect,
      onSaveFontPairing,
      onSaveGraphicPreset,
      onGroupSelected,
      toolMode = 'select',
      spacePanning = false,
      onToolModeChange,
      onPlaceTextAt,
      onPlaceShapeAt,
      onPickColor,
      onSetImageAsBackground,
      onCreateClippingMask,
      onReleaseClippingMask,
      onFitPhotoToMask,
      editingPathLayerId = null,
      onEditPathChange,
      onCreatePathLayer,
      onConvertShapeToPath,
      smartSnapEnabled = true,
      onToggleSmartSnap,
      onDragDistanceChange,
      editingWarpLayerId = null,
      onEditWarpChange,
      editingFadeLayerId = null,
      onEditFadeChange,
      editingGradientTarget = null,
      onEditGradientChange,
      onUpdateCanvasGradient,
      editingClipPhotoId = null,
      onEditClipPhotoChange,
      onOpenFilterGallery,
      onOpenRemoveBg,
      onOpenExportSelection,
      onDuplicateAtOffset,
      onToast,
    },
    ref
  ) => {
    const isPanMode = toolMode === 'hand' || spacePanning;
    const isShapeDrawMode = toolMode === 'rect' || toolMode === 'circle' || toolMode === 'line';
    const isSelectMode = toolMode === 'select' && !spacePanning;
    const [selectFlyoutOpen, setSelectFlyoutOpen] = useState(false);
    const [autoSelect, setAutoSelect] = useState(true);
    const [autoSelectMode, setAutoSelectMode] = useState<AutoSelectMode>('group');
    const [showTransformControls, setShowTransformControls] = useState(true);
    const [altMeasureLines, setAltMeasureLines] = useState<MeasureLine[]>([]);
    const altDragActiveRef = useRef(false);
    const isDraggingLayerRef = useRef(false);
    const lastCycleRef = useRef<{ x: number; y: number; index: number } | null>(null);
    const activeTransformAnchorRef = useRef<string>('');
    const textTransformOriginRef = useRef<{
      x: number;
      y: number;
      width: number;
      height: number;
      rotation: number;
    } | null>(null);
    const [backdropTick, setBackdropTick] = useState(0);
    const [nodeRegistryTick, setNodeRegistryTick] = useState(0);
    const stageRef = useRef<Konva.Stage | null>(null);
    const workspaceFrameRef = useRef<HTMLDivElement | null>(null);
    const artboardRef = useRef<HTMLDivElement | null>(null);
    const floatingBarRef = useRef<HTMLDivElement | null>(null);
    const scrollContainerRef = useRef<HTMLDivElement | null>(null);
    const [viewportMetrics, setViewportMetrics] = useState<{
      frameW: number;
      frameH: number;
      artLeft: number;
      artTop: number;
      artBottom: number;
    } | null>(null);
    const [floatingBarSize, setFloatingBarSize] = useState<{ w: number; h: number }>({
      w: 320,
      h: 32,
    });
    const transformerRef = useRef<Konva.Transformer | null>(null);
    const nodeMapRef = useRef<Map<string, Konva.Node>>(new Map());
    const dragStartSnapshotRef = useRef<CanvasLayer[] | null>(null);
    const multiDragStartPosRef = useRef<Map<string, { x: number; y: number }>>(new Map());
    const zoomRef = useRef(zoom);
    const onZoomChangeRef = useRef(onZoomChange);
    const pinchRafRef = useRef<number | null>(null);
    const pinchStateRef = useRef<{
      active: boolean;
      startDist: number;
      startZoom: number;
      startMidX: number;
      startMidY: number;
      startScrollLeft: number;
      startScrollTop: number;
      pendingZoom: number | null;
      pendingScrollLeft: number | null;
      pendingScrollTop: number | null;
    }>({
      active: false,
      startDist: 1,
      startZoom: 1,
      startMidX: 0,
      startMidY: 0,
      startScrollLeft: 0,
      startScrollTop: 0,
      pendingZoom: null,
      pendingScrollLeft: null,
      pendingScrollTop: null,
    });

    const [isTouchViewport, setIsTouchViewport] = useState(() =>
      typeof window !== 'undefined' ? window.innerWidth < 1024 : false
    );

    useEffect(() => {
      zoomRef.current = zoom;
    }, [zoom]);

    useEffect(() => {
      onZoomChangeRef.current = onZoomChange;
    }, [onZoomChange]);

    useEffect(() => {
      const handleResize = () => setIsTouchViewport(window.innerWidth < 1024);
      window.addEventListener('resize', handleResize);
      return () => window.removeEventListener('resize', handleResize);
    }, []);

    const [editingTextId, setEditingTextId] = useState<string | null>(null);
    const [editingDraft, setEditingDraft] = useState('');
    const textEditSnapshotRef = useRef<{
      layerId: string;
      text: string;
      x: number;
      width: number;
      height: number;
      layersSnapshot: CanvasLayer[];
    } | null>(null);
    const [snapGuides, setSnapGuides] = useState<SnapGuideLine[]>([]);
    const [snapGaps, setSnapGaps] = useState<GapIndicator[]>([]);
    const [snapAlignedBoxes, setSnapAlignedBoxes] = useState<RectBox[]>([]);
    const [snapBypassed, setSnapBypassed] = useState(false);
    const [dragReadout, setDragReadout] = useState<{
      x: number;
      y: number;
      boxX: number;
      boxY: number;
      boxW: number;
      boxH: number;
    } | null>(null);
    const [isFileDraggingOver, setIsFileDraggingOver] = useState(false);

    const [marquee, setMarquee] = useState<{
      active: boolean;
      startX: number;
      startY: number;
      curX: number;
      curY: number;
    } | null>(null);
    const [shapeDraft, setShapeDraft] = useState<ShapeDraft | null>(null);
    const [isPanningDrag, setIsPanningDrag] = useState(false);
    const panDragRef = useRef<{
      active: boolean;
      startClientX: number;
      startClientY: number;
      startScrollLeft: number;
      startScrollTop: number;
    } | null>(null);
    const eyeCanvasRef = useRef<HTMLCanvasElement | null>(null);
    const [eyeLoupe, setEyeLoupe] = useState<{
      clientX: number;
      clientY: number;
      hex: string;
    } | null>(null);
    const [eyeUnavailable, setEyeUnavailable] = useState(false);

    // Build clean pixel-sampling snapshot when Eyedropper mode activates
    useEffect(() => {
      if (toolMode !== 'eyedropper') {
        eyeCanvasRef.current = null;
        setEyeLoupe(null);
        setEyeUnavailable(false);
        return;
      }
      const stage = stageRef.current;
      if (!stage) return;
      const tr = transformerRef.current;
      const prevVis = tr?.visible() ?? false;
      try {
        if (tr) tr.visible(false);
        stage.batchDraw();
        const safeRatio = Math.max(0.1, 1 / Math.max(0.05, zoomRef.current));
        const off = stage.toCanvas({
          pixelRatio: safeRatio,
        });
        eyeCanvasRef.current = off;
        // Verify canvas is readable (not tainted by CORS)
        const testCtx = off.getContext('2d');
        if (testCtx) testCtx.getImageData(0, 0, 1, 1);
        setEyeUnavailable(false);
      } catch {
        eyeCanvasRef.current = null;
        setEyeUnavailable(true);
      } finally {
        if (tr) {
          tr.visible(prevVis);
          stage.batchDraw();
        }
      }
    }, [toolMode, layers, canvas]);

    // Global mouse move/up for smooth Hand / Space-drag panning
    useEffect(() => {
      if (!isPanningDrag) return;
      const onMove = (e: MouseEvent) => {
        const pan = panDragRef.current;
        const scroller = scrollContainerRef.current;
        if (!pan?.active || !scroller) return;
        scroller.scrollLeft = pan.startScrollLeft - (e.clientX - pan.startClientX);
        scroller.scrollTop = pan.startScrollTop - (e.clientY - pan.startClientY);
      };
      const onUp = () => {
        if (panDragRef.current) panDragRef.current.active = false;
        setIsPanningDrag(false);
      };
      window.addEventListener('mousemove', onMove);
      window.addEventListener('mouseup', onUp);
      return () => {
        window.removeEventListener('mousemove', onMove);
        window.removeEventListener('mouseup', onUp);
      };
    }, [isPanningDrag]);

    // Clear active shape draft if user switches tool mid-gesture
    useEffect(() => {
      if (!isShapeDrawMode) setShapeDraft(null);
    }, [isShapeDrawMode]);

    const registerNode = useCallback((id: string, node: Konva.Node | null) => {
      const prev = nodeMapRef.current.get(id);
      if (node) {
        nodeMapRef.current.set(id, node);
        if (prev !== node) {
          setNodeRegistryTick((v) => v + 1);
        }
      } else {
        nodeMapRef.current.delete(id);
      }
    }, []);

    useEffect(() => {
      const tr = transformerRef.current;
      if (!tr) return;
      if (
        !isSelectMode ||
        !showTransformControls ||
        selectedLayerIds.length === 0 ||
        (editingTextId && selectedLayerIds.includes(editingTextId)) ||
        (editingPathLayerId && selectedLayerIds.includes(editingPathLayerId)) ||
        (editingWarpLayerId && selectedLayerIds.includes(editingWarpLayerId)) ||
        (editingFadeLayerId && selectedLayerIds.includes(editingFadeLayerId)) ||
        (editingGradientTarget &&
          (editingGradientTarget === 'canvas' || selectedLayerIds.includes(editingGradientTarget)))
      ) {
        tr.nodes([]);
        tr.getLayer()?.batchDraw();
        return;
      }

      const nodes: Konva.Node[] = [];
      for (const id of selectedLayerIds) {
        const layer = layers.find((l) => l.id === id);
        if (!layer || !layer.visible || layer.locked || isTextureLayer(layer)) continue;
        const node = nodeMapRef.current.get(id);
        if (node) nodes.push(node);
      }
      tr.nodes(nodes);
      tr.getLayer()?.batchDraw();
    }, [
      selectedLayerIds,
      layers,
      editingTextId,
      editingPathLayerId,
      editingWarpLayerId,
      editingFadeLayerId,
      editingGradientTarget,
      isSelectMode,
      showTransformControls,
      nodeRegistryTick,
    ]);

    // Clear Alt distance guides on Alt keyup, and handle Esc for flyout close
    useEffect(() => {
      const onKeyUp = (e: KeyboardEvent) => {
        if (e.key === 'Alt') setAltMeasureLines([]);
      };
      const onKeyDown = (e: KeyboardEvent) => {
        const target = e.target as HTMLElement | null;
        if (
          target &&
          (target.tagName === 'INPUT' ||
            target.tagName === 'TEXTAREA' ||
            target.tagName === 'SELECT' ||
            target.isContentEditable)
        ) {
          return;
        }
        const mod = e.ctrlKey || e.metaKey;
        if (mod && e.shiftKey && e.key.toLowerCase() === 'i') {
          e.preventDefault();
          const next = getInvertSelectionIds(layers, selectedLayerIds);
          onSelectLayers(next);
          onToast?.(`Inverted selection (${next.length} layers)`);
          return;
        }
        if (e.key === 'Escape' && selectFlyoutOpen) {
          e.preventDefault();
          e.stopPropagation();
          setSelectFlyoutOpen(false);
        }
      };
      const onWindowBlur = () => setAltMeasureLines([]);
      window.addEventListener('keyup', onKeyUp);
      window.addEventListener('keydown', onKeyDown, true);
      window.addEventListener('blur', onWindowBlur);
      return () => {
        window.removeEventListener('keyup', onKeyUp);
        window.removeEventListener('keydown', onKeyDown, true);
        window.removeEventListener('blur', onWindowBlur);
      };
    }, [selectFlyoutOpen, layers, selectedLayerIds, onSelectLayers, onToast]);

    // Close select flyout and Alt measure overlay when leaving select mode
    useEffect(() => {
      if (!isSelectMode) {
        setSelectFlyoutOpen(false);
        setAltMeasureLines([]);
      }
    }, [isSelectMode]);

    const gradientPoints = useMemo(() => {
      const angle = ((canvas.backgroundGradient.angle || 135) * Math.PI) / 180;
      const cx = canvas.width / 2;
      const cy = canvas.height / 2;
      const len = Math.sqrt(canvas.width ** 2 + canvas.height ** 2) / 2;
      return {
        start: { x: cx - Math.cos(angle) * len, y: cy - Math.sin(angle) * len },
        end: { x: cx + Math.cos(angle) * len, y: cy + Math.sin(angle) * len },
      };
    }, [canvas.width, canvas.height, canvas.backgroundGradient.angle]);

    const renderStageDataUrl = useCallback(
      async ({ format, quality, scale = 1, transparentBg = false }: ExportRenderOptions) => {
        const stage = stageRef.current;
        if (!stage) throw new Error('Canvas is not ready for export.');

        const fontFamilies = layers
          .filter((l): l is TextLayer => l.type === 'text' && l.visible)
          .map((l) => l.fontFamily);
        await ensureFontsLoaded(fontFamilies);

        const tr = transformerRef.current;
        const prevTrVisible = tr ? tr.visible() : false;
        if (tr) tr.visible(false);

        const bgNode = stage.findOne('.canvas-bg');
        const hideBg = Boolean(transparentBg && format !== 'jpeg');
        const prevBgVisible = bgNode ? bgNode.visible() : true;
        if (bgNode && hideBg) bgNode.visible(false);

        setSnapGuides([]);
        setSnapGaps([]);
        setSnapAlignedBoxes([]);
        setSnapBypassed(false);
        setDragReadout(null);
        onDragDistanceChange?.(null);
        setEditingTextId(null);

        await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
        stage.batchDraw();

        const mimeType =
          format === 'jpeg'
            ? 'image/jpeg'
            : format === 'webp'
              ? 'image/webp'
              : 'image/png';

        const dataUrl = stage.toDataURL({
          x: 0,
          y: 0,
          width: canvas.width * zoom,
          height: canvas.height * zoom,
          pixelRatio: (scale || 1) / zoom,
          mimeType,
          quality: format === 'png' ? undefined : Math.max(0.1, Math.min(1, quality)),
        });

        if (bgNode && hideBg) bgNode.visible(prevBgVisible);
        if (tr) tr.visible(prevTrVisible);
        stage.batchDraw();
        return dataUrl;
      },
      [canvas.width, canvas.height, layers, zoom]
    );

    const expandSelectionWithMasks = useCallback(
      (layerIds: string[]): Set<string> => {
        const result = new Set<string>(layerIds);
        for (const id of Array.from(result)) {
          const item = layers.find((l) => l.id === id);
          if (!item) continue;
          if (item.type === 'image' && item.clipMaskId) {
            const maskTarget = findClipMaskTarget(layers, item);
            if (maskTarget) result.add(maskTarget.id);
          } else if (item.type !== 'image') {
            for (const c of layers) {
              if (c.type === 'image' && c.clipMaskId === item.id) {
                result.add(c.id);
              }
            }
          }
        }
        return result;
      },
      [layers]
    );

    const computeSelectionBounds = useCallback(
      (layerIds: string[], padding = 0): SelectionBounds | null => {
        const stage = stageRef.current;
        if (!stage || layerIds.length === 0) return null;
        const expanded = expandSelectionWithMasks(layerIds);
        const safeZoom = Math.max(0.05, zoom);
        const contentLayer = stage.getLayers()[0];
        let minX = Infinity;
        let minY = Infinity;
        let maxX = -Infinity;
        let maxY = -Infinity;

        for (const id of expanded) {
          const layer = layers.find((l) => l.id === id);
          if (!layer || !layer.visible) continue;
          const node = nodeMapRef.current.get(id);
          if (node) {
            const rect = node.getClientRect({
              skipTransform: false,
              relativeTo: contentLayer || stage,
            });
            if (rect.width > 0 && rect.height > 0) {
              if (rect.x < minX) minX = rect.x;
              if (rect.y < minY) minY = rect.y;
              if (rect.x + rect.width > maxX) maxX = rect.x + rect.width;
              if (rect.y + rect.height > maxY) maxY = rect.y + rect.height;
              continue;
            }
          }
          // Fallback if node is unmounted
          const padS = layer.type !== 'image' ? (layer as ShapeLayer | TextLayer).strokeWidth || 0 : 0;
          if (layer.x - padS < minX) minX = layer.x - padS;
          if (layer.y - padS < minY) minY = layer.y - padS;
          if (layer.x + layer.width + padS > maxX) maxX = layer.x + layer.width + padS;
          if (layer.y + layer.height + padS > maxY) maxY = layer.y + layer.height + padS;
        }

        void safeZoom;
        if (!Number.isFinite(minX) || !Number.isFinite(minY)) return null;
        const pad = Math.max(0, padding || 0);
        return {
          x: Math.floor(minX - pad),
          y: Math.floor(minY - pad),
          width: Math.max(1, Math.ceil(maxX - minX + pad * 2)),
          height: Math.max(1, Math.ceil(maxY - minY + pad * 2)),
        };
      },
      [expandSelectionWithMasks, layers, zoom]
    );

    const renderSelectionDataUrl = useCallback(
      async ({
        layerIds,
        padding = 0,
        format,
        quality,
        scale = 1,
        transparentBg = true,
      }: SelectionExportOptions) => {
        const stage = stageRef.current;
        if (!stage) throw new Error('Canvas is not ready for export.');
        const expanded = expandSelectionWithMasks(layerIds);
        if (expanded.size === 0) throw new Error('Select at least one layer to export.');

        const fontFamilies = layers
          .filter((l): l is TextLayer => l.type === 'text' && l.visible && expanded.has(l.id))
          .map((l) => l.fontFamily);
        await ensureFontsLoaded(fontFamilies);

        const tr = transformerRef.current;
        const prevTrVisible = tr ? tr.visible() : false;
        const bgNode = stage.findOne('.canvas-bg');
        const hideBg = Boolean(transparentBg && format !== 'jpeg');
        const prevBgVisible = bgNode ? bgNode.visible() : true;
        const prevVisibility = new Map<Konva.Node, boolean>();

        try {
          if (tr) tr.visible(false);
          if (bgNode && hideBg) bgNode.visible(false);

          for (const [id, node] of nodeMapRef.current.entries()) {
            if (!expanded.has(id)) {
              prevVisibility.set(node, node.visible());
              node.visible(false);
            }
          }

          setSnapGuides([]);
          setSnapGaps([]);
          setSnapAlignedBoxes([]);
          setSnapBypassed(false);
          setDragReadout(null);
          onDragDistanceChange?.(null);
          setEditingTextId(null);

          await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
          stage.batchDraw();

          const bounds = computeSelectionBounds(layerIds, padding);
          if (!bounds) throw new Error('Selected layer bounds could not be measured.');

          const mimeType =
            format === 'jpeg'
              ? 'image/jpeg'
              : format === 'webp'
                ? 'image/webp'
                : 'image/png';

          return stage.toDataURL({
            x: bounds.x * zoom,
            y: bounds.y * zoom,
            width: bounds.width * zoom,
            height: bounds.height * zoom,
            pixelRatio: (scale || 1) / zoom,
            mimeType,
            quality: format === 'png' ? undefined : Math.max(0.1, Math.min(1, quality)),
          });
        } finally {
          for (const [node, wasVisible] of prevVisibility.entries()) {
            node.visible(wasVisible);
          }
          if (bgNode && hideBg) bgNode.visible(prevBgVisible);
          if (tr) tr.visible(prevTrVisible);
          stage.batchDraw();
        }
      },
      [computeSelectionBounds, expandSelectionWithMasks, layers, zoom]
    );

    useImperativeHandle(
      ref,
      () => ({
        exportToDataUrl: renderStageDataUrl,
        exportToBlob: async (opts) => {
          const dataUrl = await renderStageDataUrl(opts);
          const res = await fetch(dataUrl);
          return await res.blob();
        },
        getSelectionBounds: computeSelectionBounds,
        exportSelectionToDataUrl: renderSelectionDataUrl,
        exportSelectionToBlob: async (opts) => {
          const dataUrl = await renderSelectionDataUrl(opts);
          const res = await fetch(dataUrl);
          return await res.blob();
        },
      }),
      [computeSelectionBounds, renderSelectionDataUrl, renderStageDataUrl]
    );

    const beginTextEdit = useCallback(
      (target: TextLayer) => {
        textEditSnapshotRef.current = {
          layerId: target.id,
          text: target.text,
          x: target.x,
          width: target.width,
          height: target.height,
          layersSnapshot: layers,
        };
        setEditingDraft(target.text);
        setEditingTextId(target.id);
      },
      [layers]
    );

    // Allow triggering inline text editing externally (e.g. Enter key)
    useEffect(() => {
      if (!editTextRequestId) return;
      const target = layers.find(
        (l): l is TextLayer => l.id === editTextRequestId && l.type === 'text' && !l.locked
      );
      if (target) {
        onSelectLayers([target.id]);
        beginTextEdit(target);
      }
      onClearEditTextRequest?.();
    }, [beginTextEdit, editTextRequestId, layers, onClearEditTextRequest, onSelectLayers]);

    const editingLayer = useMemo(
      () =>
        editingTextId
          ? (layers.find((l) => l.id === editingTextId && l.type === 'text') as
              | TextLayer
              | undefined)
          : undefined,
      [editingTextId, layers]
    );

    const blurOverlayLayer = useMemo(
      () =>
        blurOverlayLayerId
          ? (layers.find(
              (l) => l.id === blurOverlayLayerId && (l.type === 'image' || l.type === 'text')
            ) as ImageLayer | TextLayer | undefined)
          : undefined,
      [blurOverlayLayerId, layers]
    );

    const handleLiveTextChange = useCallback(
      (nextDraft: string) => {
        setEditingDraft(nextDraft);
        if (!editingLayer) return;
        const patch: Partial<TextLayer> = { text: nextDraft };
        if (editingLayer.autoFitBox !== false) {
          const fitted = fitTextLayerBox(editingLayer, {
            overrideText: nextDraft || ' ',
            preserveWrapWidth: false,
          });
          if (
            Math.abs(fitted.width - editingLayer.width) > 1 ||
            Math.abs(fitted.height - editingLayer.height) > 1
          ) {
            patch.x = computeAnchoredX(
              editingLayer.x,
              editingLayer.width,
              fitted.width,
              editingLayer.textAlign,
              editingLayer.rotation
            );
            patch.width = fitted.width;
            patch.height = fitted.height;
          }
        } else {
          const fitted = fitTextLayerBox(editingLayer, {
            overrideText: nextDraft || ' ',
            preserveWrapWidth: true,
          });
          if (Math.abs(fitted.height - editingLayer.height) > 1) {
            patch.height = fitted.height;
          }
        }
        onUpdateLayerLocal(editingLayer.id, patch);
      },
      [editingLayer, onUpdateLayerLocal]
    );

    const cancelTextEdit = useCallback(() => {
      const snap = textEditSnapshotRef.current;
      if (snap && editingLayer && snap.layerId === editingLayer.id) {
        onUpdateLayerLocal(snap.layerId, {
          text: snap.text,
          x: snap.x,
          width: snap.width,
          height: snap.height,
        });
      }
      textEditSnapshotRef.current = null;
      setEditingTextId(null);
    }, [editingLayer, onUpdateLayerLocal]);

    const commitTextEdit = useCallback(() => {
      const snap = textEditSnapshotRef.current;
      if (!editingLayer) {
        textEditSnapshotRef.current = null;
        setEditingTextId(null);
        return;
      }
      const nextText = editingDraft.length > 0 ? editingDraft : 'Text';
      const patch: Partial<TextLayer> = { text: nextText };
      if (editingLayer.autoFitBox !== false) {
        const fitted = fitTextLayerBox(editingLayer, {
          overrideText: nextText,
          preserveWrapWidth: false,
        });
        patch.x = computeAnchoredX(
          editingLayer.x,
          editingLayer.width,
          fitted.width,
          editingLayer.textAlign,
          editingLayer.rotation
        );
        patch.width = fitted.width;
        patch.height = fitted.height;
      } else {
        const fitted = fitTextLayerBox(editingLayer, {
          overrideText: nextText,
          preserveWrapWidth: true,
        });
        patch.height = fitted.height;
      }
      const changed =
        !snap ||
        snap.layerId !== editingLayer.id ||
        nextText !== snap.text ||
        Math.abs((patch.x ?? editingLayer.x) - snap.x) > 1 ||
        Math.abs((patch.width ?? editingLayer.width) - snap.width) > 1 ||
        Math.abs((patch.height ?? editingLayer.height) - snap.height) > 1;
      if (changed) {
        onCommitLayerUpdate(editingLayer.id, patch, snap?.layersSnapshot);
      } else if (nextText !== editingLayer.text) {
        onUpdateLayerLocal(editingLayer.id, patch);
      }
      textEditSnapshotRef.current = null;
      setEditingTextId(null);
    }, [editingLayer, editingDraft, onCommitLayerUpdate, onUpdateLayerLocal]);

    zoomRef.current = zoom;

    useEffect(() => {
      const el = scrollContainerRef.current;
      if (!el) return;
      const onNativeWheel = (e: WheelEvent) => {
        if (!(e.ctrlKey || e.metaKey || e.altKey)) return;
        e.preventDefault();
        e.stopPropagation();
        if (Math.abs(e.deltaY) < 0.5 && Math.abs(e.deltaX) < 0.5) return;
        const curZoom = zoomRef.current;
        const factor = e.deltaY < 0 ? 1.1 : 1 / 1.1;
        const next = Math.max(0.15, Math.min(2.5, Math.round(curZoom * factor * 100) / 100));
        if (next === curZoom) return;
        const ratio = next / Math.max(0.01, curZoom);
        const rect = el.getBoundingClientRect();
        const cursorX = e.clientX - rect.left;
        const cursorY = e.clientY - rect.top;
        const targetScrollLeft = (el.scrollLeft + cursorX) * ratio - cursorX;
        const targetScrollTop = (el.scrollTop + cursorY) * ratio - cursorY;
        onZoomChange(next);
        requestAnimationFrame(() => {
          el.scrollLeft = Math.max(0, targetScrollLeft);
          el.scrollTop = Math.max(0, targetScrollTop);
        });
      };
      el.addEventListener('wheel', onNativeWheel, { passive: false });
      return () => el.removeEventListener('wheel', onNativeWheel);
    }, [onZoomChange]);

    // Smooth two-finger pinch-to-zoom & pan for mobile/tablet touchscreens
    useEffect(() => {
      const el = scrollContainerRef.current;
      if (!el) return;

      const getTouchMetrics = (touches: TouchList) => {
        const t1 = touches[0];
        const t2 = touches[1];
        const dx = t2.clientX - t1.clientX;
        const dy = t2.clientY - t1.clientY;
        return {
          dist: Math.max(1, Math.hypot(dx, dy)),
          midX: (t1.clientX + t2.clientX) / 2,
          midY: (t1.clientY + t2.clientY) / 2,
        };
      };

      const onTouchStart = (e: TouchEvent) => {
        if (e.touches.length === 2) {
          const { dist, midX, midY } = getTouchMetrics(e.touches);
          const stage = stageRef.current;
          if (stage && stage.isDragging()) {
            stage.stopDrag();
          }
          // Cancel any active Konva shape drag when second finger lands
          nodeMapRef.current.forEach((node) => {
            if (node.isDragging()) node.stopDrag();
          });
          dragStartSnapshotRef.current = null;
          multiDragStartPosRef.current.clear();

          pinchStateRef.current = {
            active: true,
            startDist: dist,
            startZoom: zoomRef.current,
            startMidX: midX,
            startMidY: midY,
            startScrollLeft: el.scrollLeft,
            startScrollTop: el.scrollTop,
            pendingZoom: null,
            pendingScrollLeft: null,
            pendingScrollTop: null,
          };
        }
      };

      const onTouchMove = (e: TouchEvent) => {
        const state = pinchStateRef.current;
        if (!state.active || e.touches.length < 2) return;
        e.preventDefault();

        const { dist, midX, midY } = getTouchMetrics(e.touches);
        const rawZoom = state.startZoom * (dist / state.startDist);
        const clampedZoom = Math.max(0.14, Math.min(2.5, Math.round(rawZoom * 1000) / 1000));
        const panDx = state.startMidX - midX;
        const panDy = state.startMidY - midY;

        state.pendingZoom = clampedZoom;
        state.pendingScrollLeft = Math.max(0, state.startScrollLeft + panDx);
        state.pendingScrollTop = Math.max(0, state.startScrollTop + panDy);

        if (pinchRafRef.current === null) {
          pinchRafRef.current = window.requestAnimationFrame(() => {
            pinchRafRef.current = null;
            const cur = pinchStateRef.current;
            if (cur.pendingZoom !== null) {
              onZoomChangeRef.current(cur.pendingZoom);
              cur.pendingZoom = null;
            }
            if (cur.pendingScrollLeft !== null) {
              el.scrollLeft = cur.pendingScrollLeft;
              cur.pendingScrollLeft = null;
            }
            if (cur.pendingScrollTop !== null) {
              el.scrollTop = cur.pendingScrollTop;
              cur.pendingScrollTop = null;
            }
          });
        }
      };

      const onTouchEnd = (e: TouchEvent) => {
        if (e.touches.length < 2 && pinchStateRef.current.active) {
          pinchStateRef.current.active = false;
          if (pinchRafRef.current !== null) {
            window.cancelAnimationFrame(pinchRafRef.current);
            pinchRafRef.current = null;
          }
        }
      };

      el.addEventListener('touchstart', onTouchStart, { passive: true });
      el.addEventListener('touchmove', onTouchMove, { passive: false });
      el.addEventListener('touchend', onTouchEnd, { passive: true });
      el.addEventListener('touchcancel', onTouchEnd, { passive: true });
      return () => {
        el.removeEventListener('touchstart', onTouchStart);
        el.removeEventListener('touchmove', onTouchMove);
        el.removeEventListener('touchend', onTouchEnd);
        el.removeEventListener('touchcancel', onTouchEnd);
        if (pinchRafRef.current !== null) {
          window.cancelAnimationFrame(pinchRafRef.current);
          pinchRafRef.current = null;
        }
      };
    }, []);

    const hasAnyFrostedCard = useMemo(
      () => layers.some((l) => l.type !== 'text' && l.type !== 'image' && isFrostedGlassActive(l)),
      [layers]
    );

    // Refresh frosted glass snapshots after images/nodes finish mounting & decoding
    useEffect(() => {
      if (!hasAnyFrostedCard) return;
      const t1 = window.setTimeout(() => setBackdropTick((v) => v + 1), 160);
      const t2 = window.setTimeout(() => setBackdropTick((v) => v + 1), 650);
      return () => {
        window.clearTimeout(t1);
        window.clearTimeout(t2);
      };
    }, [hasAnyFrostedCard, layers, canvas]);

    const singleSelectedLayer = useMemo(() => {
      if (selectedLayerIds.length !== 1) return undefined;
      return layers.find((l) => l.id === selectedLayerIds[0]);
    }, [layers, selectedLayerIds]);

    const enabledAnchors = useMemo(() => {
      if (selectedLayerIds.length > 1) {
        return ['top-left', 'top-right', 'bottom-left', 'bottom-right'];
      }
      if (!singleSelectedLayer) return undefined;
      if (singleSelectedLayer.type === 'text') {
        const isCurved = Math.abs(singleSelectedLayer.curveAngle ?? 0) >= 2;
        if (isCurved) {
          return ['top-left', 'top-right', 'bottom-left', 'bottom-right'];
        }
        return [
          'top-left',
          'top-right',
          'bottom-left',
          'bottom-right',
          'middle-left',
          'middle-right',
        ];
      }
      if (singleSelectedLayer.type === 'line') {
        return ['middle-left', 'middle-right'];
      }
      return undefined;
    }, [selectedLayerIds.length, singleSelectedLayer]);

    const displayW = Math.round(canvas.width * zoom);
    const displayH = Math.round(canvas.height * zoom);

    const measureViewport = useCallback(() => {
      const frame = workspaceFrameRef.current;
      const art = artboardRef.current;
      if (!frame || !art) return;
      const fRect = frame.getBoundingClientRect();
      const aRect = art.getBoundingClientRect();
      const next = {
        frameW: fRect.width,
        frameH: fRect.height,
        artLeft: aRect.left - fRect.left,
        artTop: aRect.top - fRect.top,
        artBottom: aRect.bottom - fRect.top,
      };
      setViewportMetrics((prev) => {
        if (
          prev &&
          Math.abs(prev.frameW - next.frameW) < 0.5 &&
          Math.abs(prev.frameH - next.frameH) < 0.5 &&
          Math.abs(prev.artLeft - next.artLeft) < 0.5 &&
          Math.abs(prev.artTop - next.artTop) < 0.5 &&
          Math.abs(prev.artBottom - next.artBottom) < 0.5
        ) {
          return prev;
        }
        return next;
      });
    }, []);

    useLayoutEffect(() => {
      measureViewport();
      const frame = workspaceFrameRef.current;
      const art = artboardRef.current;
      if (typeof ResizeObserver === 'undefined' || !frame || !art) return;
      const ro = new ResizeObserver(() => measureViewport());
      ro.observe(frame);
      ro.observe(art);
      window.addEventListener('resize', measureViewport);
      return () => {
        ro.disconnect();
        window.removeEventListener('resize', measureViewport);
      };
    }, [measureViewport, displayW, displayH, zoom, selectedLayerIds]);

    useLayoutEffect(() => {
      const bar = floatingBarRef.current;
      if (!bar) return;
      const w = bar.offsetWidth;
      const h = bar.offsetHeight;
      if (w > 0 && h > 0) {
        setFloatingBarSize((prev) =>
          Math.abs(prev.w - w) < 1 && Math.abs(prev.h - h) < 1 ? prev : { w, h }
        );
      }
    }, [selectedLayerIds, singleSelectedLayer?.type, isTouchViewport]);

    const computeFloatingBarPos = useCallback(
      (targetLayers: CanvasLayer[]) => {
        if (!viewportMetrics || targetLayers.length === 0) return null;
        const { frameW, frameH, artLeft, artTop, artBottom } = viewportMetrics;
        let minX = Infinity;
        let minY = Infinity;
        let maxX = -Infinity;
        let maxY = -Infinity;
        for (const l of targetLayers) {
          const w = l.width;
          const h = l.height;
          const deg = l.rotation || 0;
          if (Math.abs(deg) < 0.01) {
            minX = Math.min(minX, l.x);
            minY = Math.min(minY, l.y);
            maxX = Math.max(maxX, l.x + w);
            maxY = Math.max(maxY, l.y + h);
          } else {
            const rad = (deg * Math.PI) / 180;
            const cos = Math.cos(rad);
            const sin = Math.sin(rad);
            const isCenteredCircle = l.type === 'circle' && !isFrostedGlassActive(l);
            const px = isCenteredCircle ? l.x + w / 2 : l.x;
            const py = isCenteredCircle ? l.y + h / 2 : l.y;
            const corners = isCenteredCircle
              ? [
                  [-w / 2, -h / 2],
                  [w / 2, -h / 2],
                  [w / 2, h / 2],
                  [-w / 2, h / 2],
                ]
              : [
                  [0, 0],
                  [w, 0],
                  [w, h],
                  [0, h],
                ];
            for (const [lx, ly] of corners) {
              const rx = px + lx * cos - ly * sin;
              const ry = py + lx * sin + ly * cos;
              if (rx < minX) minX = rx;
              if (ry < minY) minY = ry;
              if (rx > maxX) maxX = rx;
              if (ry > maxY) maxY = ry;
            }
          }
        }

        const sMinX = artLeft + minX * zoom;
        const sMaxX = artLeft + maxX * zoom;
        const sMinY = artTop + minY * zoom;
        const sMaxY = artTop + maxY * zoom;

        const barW = floatingBarSize.w;
        const barH = floatingBarSize.h;
        const edgePad = 8;
        const topClear = showTransformControls && isSelectMode ? (isTouchViewport ? 48 : 42) : 14;
        const bottomClear = showTransformControls && isSelectMode ? 18 : 14;
        const bottomSafe = 56;

        // Priority 1: Above rotated selection (clearing rotate handle)
        const aboveTop = sMinY - topClear - barH;
        const fitsAbove = aboveTop >= edgePad;
        // Priority 2: Below rotated selection
        const belowTop = sMaxY + bottomClear;
        const fitsBelow = belowTop + barH <= frameH - bottomSafe;
        // Priority 3: Empty viewport gutter above artboard (never covers full-bleed object at Fit zoom)
        const aboveGutterTop = Math.min(sMinY - barH - 6, artTop - barH - 6);
        const fitsAboveGutter = artTop >= barH + 6 && aboveGutterTop >= 4;
        // Priority 4: Empty viewport gutter below artboard
        const belowGutterTop = Math.max(sMaxY + 6, artBottom + 6);
        const fitsBelowGutter = belowGutterTop + barH <= frameH - bottomSafe;

        let top: number;
        if (fitsAbove) {
          top = aboveTop;
        } else if (fitsBelow) {
          top = belowTop;
        } else if (fitsAboveGutter) {
          top = aboveGutterTop;
        } else if (fitsBelowGutter) {
          top = belowGutterTop;
        } else if (artTop >= barH + 6) {
          top = Math.max(4, artTop - barH - 4);
        } else {
          top = edgePad;
        }

        top = Math.max(4, Math.min(frameH - barH - 4, top));

        const rawCenterX = (sMinX + sMaxX) / 2;
        const halfW = barW / 2;
        const minLeft = Math.min(frameW / 2, halfW + edgePad);
        const maxLeft = Math.max(frameW / 2, frameW - halfW - edgePad);
        const left = Math.max(minLeft, Math.min(maxLeft, rawCenterX));

        return { left, top };
      },
      [viewportMetrics, zoom, floatingBarSize, showTransformControls, isSelectMode, isTouchViewport]
    );

    return (
      <div
        ref={workspaceFrameRef}
        className="relative flex-1 flex flex-col min-h-0 min-w-0 overflow-hidden"
      >
        <div
          ref={scrollContainerRef}
          onScroll={measureViewport}
          onDragOver={(e) => {
            if (e.dataTransfer.types.includes('Files')) {
              e.preventDefault();
              setIsFileDraggingOver(true);
            }
          }}
          onDragLeave={() => setIsFileDraggingOver(false)}
          onDrop={(e) => {
            e.preventDefault();
            setIsFileDraggingOver(false);
            if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
              onDropFiles(e.dataTransfer.files);
            }
          }}
          className={`relative flex-1 overflow-auto stage-grid-bg studio-scroll no-scrollbar-x flex items-center justify-center p-3 pb-14 sm:p-8 sm:pb-14 lg:p-10 lg:pb-12 select-none touch-none lg:touch-manipulation ${
            isPanMode ? (isPanningDrag ? 'cursor-grabbing' : 'cursor-grab') : ''
          }`}
          onMouseDown={(e) => {
            if (isPanMode && e.button === 0) {
              const scroller = scrollContainerRef.current;
              if (!scroller) return;
              e.preventDefault();
              panDragRef.current = {
                active: true,
                startClientX: e.clientX,
                startClientY: e.clientY,
                startScrollLeft: scroller.scrollLeft,
                startScrollTop: scroller.scrollTop,
              };
              setIsPanningDrag(true);
              return;
            }
            if (e.target === e.currentTarget && isSelectMode) {
              onSelectLayers([]);
              setEditingTextId(null);
              onEditClipPhotoChange?.(null);
              onEditFadeChange?.(null);
            }
          }}
        >
        {isFileDraggingOver && (
          <div className="pointer-events-none absolute inset-4 z-40 rounded-xl border-2 border-dashed border-[#84CC16] bg-[#84CC16]/10 flex flex-col items-center justify-center gap-2 backdrop-blur-[2px]">
            <Upload className="w-8 h-8 text-[#A3E635]" />
            <p className="text-sm font-medium text-white">
              Drop photos to add them to the canvas
            </p>
          </div>
        )}

        <div
          ref={artboardRef}
          className={`relative shrink-0 shadow-[0_24px_80px_rgba(0,0,0,0.65)] ring-1 ring-white/10 transition-[box-shadow] duration-150 ${
            isPanMode
              ? isPanningDrag
                ? 'cursor-grabbing'
                : 'cursor-grab'
              : toolMode === 'text' || isShapeDrawMode || toolMode === 'eyedropper'
                ? 'cursor-crosshair'
                : ''
          }`}
          style={{ width: displayW, height: displayH }}
          onMouseLeave={() => {
            if (toolMode === 'eyedropper') setEyeLoupe(null);
            setAltMeasureLines([]);
          }}
        >
          <Stage
            ref={stageRef}
            width={displayW}
            height={displayH}
            scaleX={zoom}
            scaleY={zoom}
            onContextMenu={(e) => {
              e.evt.preventDefault();
              const clickedEmpty =
                e.target === e.target.getStage() || e.target.name() === 'canvas-bg';
              if (clickedEmpty) {
                onContextMenu?.({
                  x: e.evt.clientX,
                  y: e.evt.clientY,
                  targetLayerId: null,
                });
              }
            }}
            onMouseDown={(e) => {
              if (isPanMode) return;
              const stage = e.target.getStage();
              const pos = stage?.getPointerPosition();
              if (toolMode === 'eyedropper') {
                e.evt.preventDefault();
                e.cancelBubble = true;
                if (pos && eyeCanvasRef.current) {
                  try {
                    const ctx = eyeCanvasRef.current.getContext('2d');
                    if (ctx) {
                      const sx = Math.max(0, Math.min(eyeCanvasRef.current.width - 1, Math.round(pos.x / zoom)));
                      const sy = Math.max(0, Math.min(eyeCanvasRef.current.height - 1, Math.round(pos.y / zoom)));
                      const px = ctx.getImageData(sx, sy, 1, 1).data;
                      const hex = rgbToHex(px[0], px[1], px[2]);
                      setEyeLoupe(null);
                      onPickColor?.(hex);
                      return;
                    }
                  } catch {
                    // ignore
                  }
                }
                if (eyeLoupe?.hex) {
                  onPickColor?.(eyeLoupe.hex);
                } else {
                  onToolModeChange?.('select');
                }
                return;
              }
              if (toolMode === 'text' && onPlaceTextAt) {
                if (pos) {
                  e.evt.preventDefault();
                  e.cancelBubble = true;
                  onPlaceTextAt(pos.x / zoom, pos.y / zoom);
                }
                return;
              }
              if (isShapeDrawMode && pos) {
                e.evt.preventDefault();
                e.cancelBubble = true;
                const cx = pos.x / zoom;
                const cy = pos.y / zoom;
                setShapeDraft({
                  type: toolMode,
                  startX: cx,
                  startY: cy,
                  curX: cx,
                  curY: cy,
                  shiftKey: e.evt.shiftKey,
                });
                return;
              }
              const clickedEmpty =
                e.target === stage || e.target.name() === 'canvas-bg';
              if (clickedEmpty) {
                setEditingTextId(null);
                onEditClipPhotoChange?.(null);
                onEditFadeChange?.(null);
                if (pos && autoSelect) {
                  setMarquee({
                    active: true,
                    startX: pos.x / zoom,
                    startY: pos.y / zoom,
                    curX: pos.x / zoom,
                    curY: pos.y / zoom,
                  });
                }
                if (!e.evt.shiftKey && autoSelect) {
                  onSelectLayers([]);
                }
              }
            }}
            onTouchStart={(e) => {
              if (isPanMode) return;
              if (e.evt.touches && e.evt.touches.length >= 2) {
                return;
              }
              const pos = e.target.getStage()?.getPointerPosition();
              if (toolMode === 'text' && onPlaceTextAt) {
                if (pos) onPlaceTextAt(pos.x / zoom, pos.y / zoom);
                return;
              }
              if (isShapeDrawMode && onPlaceShapeAt && pos) {
                onPlaceShapeAt(toolMode, { x: pos.x / zoom, y: pos.y / zoom, isClick: true });
                return;
              }
              const clickedEmpty =
                e.target === e.target.getStage() || e.target.name() === 'canvas-bg';
              if (clickedEmpty) {
                setEditingTextId(null);
                onEditClipPhotoChange?.(null);
                onEditFadeChange?.(null);
                onSelectLayers([]);
              }
            }}
            onMouseMove={(e) => {
              const pos = e.target.getStage()?.getPointerPosition();
              if (!pos) return;
              if (toolMode === 'eyedropper') {
                const off = eyeCanvasRef.current;
                if (off) {
                  try {
                    const ctx = off.getContext('2d');
                    if (ctx) {
                      const sx = Math.max(0, Math.min(off.width - 1, Math.round(pos.x / zoom)));
                      const sy = Math.max(0, Math.min(off.height - 1, Math.round(pos.y / zoom)));
                      const px = ctx.getImageData(sx, sy, 1, 1).data;
                      const hex = rgbToHex(px[0], px[1], px[2]);
                      setEyeLoupe({ clientX: e.evt.clientX, clientY: e.evt.clientY, hex });
                    }
                  } catch {
                    setEyeLoupe(null);
                  }
                }
                return;
              }
              if (shapeDraft) {
                setShapeDraft((prev) =>
                  prev
                    ? {
                        ...prev,
                        curX: pos.x / zoom,
                        curY: pos.y / zoom,
                        shiftKey: e.evt.shiftKey,
                      }
                    : null
                );
                return;
              }
              // Alt-hover distance measurement guides
              if (
                isSelectMode &&
                e.evt.altKey &&
                !isDraggingLayerRef.current &&
                !marquee?.active &&
                selectedLayerIds.length > 0
              ) {
                const selLayers = layers.filter(
                  (l) => selectedLayerIds.includes(l.id) && l.visible
                );
                if (selLayers.length > 0) {
                  const sMinX = Math.min(...selLayers.map((l) => l.x));
                  const sMinY = Math.min(...selLayers.map((l) => l.y));
                  const sMaxX = Math.max(...selLayers.map((l) => l.x + l.width));
                  const sMaxY = Math.max(...selLayers.map((l) => l.y + l.height));
                  const sourceBox = {
                    x: sMinX,
                    y: sMinY,
                    width: sMaxX - sMinX,
                    height: sMaxY - sMinY,
                  };
                  const hovered = getLayersUnderCanvasPoint(
                    layers.filter((l) => !selectedLayerIds.includes(l.id)),
                    pos.x / zoom,
                    pos.y / zoom
                  )[0];
                  const targetBox = hovered
                    ? {
                        x: hovered.x,
                        y: hovered.y,
                        width: hovered.width,
                        height: hovered.height,
                      }
                    : null;
                  setAltMeasureLines(
                    computeMeasureGuides(sourceBox, targetBox, canvas.width, canvas.height)
                  );
                }
              } else if (altMeasureLines.length > 0) {
                setAltMeasureLines([]);
              }
              if (!marquee?.active) return;
              setMarquee((prev) =>
                prev ? { ...prev, curX: pos.x / zoom, curY: pos.y / zoom } : null
              );
            }}
            onMouseUp={() => {
              if (shapeDraft && onPlaceShapeAt) {
                const geom = resolveShapeDraftGeometry(shapeDraft);
                const dist = Math.hypot(
                  shapeDraft.curX - shapeDraft.startX,
                  shapeDraft.curY - shapeDraft.startY
                );
                const draftType = shapeDraft.type;
                const sx = shapeDraft.startX;
                const sy = shapeDraft.startY;
                setShapeDraft(null);
                if (dist < 8) {
                  onPlaceShapeAt(draftType, { x: sx, y: sy, isClick: true });
                } else {
                  onPlaceShapeAt(draftType, {
                    x: Math.round(geom.x),
                    y: Math.round(geom.y),
                    width: Math.max(12, Math.round(geom.width)),
                    height: draftType === 'line' ? 4 : Math.max(12, Math.round(geom.height)),
                    rotation: draftType === 'line' ? Math.round(geom.rotation * 10) / 10 : 0,
                  });
                }
                return;
              }
              if (!marquee?.active) return;
              const x1 = Math.min(marquee.startX, marquee.curX);
              const y1 = Math.min(marquee.startY, marquee.curY);
              const x2 = Math.max(marquee.startX, marquee.curX);
              const y2 = Math.max(marquee.startY, marquee.curY);
              setMarquee(null);
              if (x2 - x1 > 6 || y2 - y1 > 6) {
                const hits = layers
                  .filter((l) => {
                    if (!l.visible || l.locked || isTextureLayer(l)) return false;
                    return l.x < x2 && l.x + l.width > x1 && l.y < y2 && l.y + l.height > y1;
                  })
                  .map((l) => l.id);
                onSelectLayers(hits);
              }
            }}
          >
            <Layer>
              {canvas.backgroundGradient.enabled ? (
                <Rect
                  name="canvas-bg"
                  x={0}
                  y={0}
                  width={canvas.width}
                  height={canvas.height}
                  {...getKonvaGradientProps(canvas.backgroundGradient, canvas.width, canvas.height)}
                />
              ) : (
                <Rect
                  name="canvas-bg"
                  x={0}
                  y={0}
                  width={canvas.width}
                  height={canvas.height}
                  fill={canvas.backgroundColor}
                />
              )}

              {layers.map((layer) => {
                if (!layer.visible) return null;

                const expandGroupIds = (id: string): string[] => {
                  if (autoSelectMode === 'layer' || !layer.groupId) return [id];
                  return layers
                    .filter((l) => l.groupId === layer.groupId && l.visible)
                    .map((l) => l.id);
                };

                const isTex = isTextureLayer(layer);
                const isSelected = selectedLayerIds.includes(layer.id);
                const canInteractWithLayer =
                  isSelectMode && !isTex && (autoSelect || isSelected || selectedLayerIds.length === 0);
                const commonProps = {
                  id: layer.id,
                  x: layer.x,
                  y: layer.y,
                  rotation: layer.rotation,
                  opacity: layer.opacity,
                  listening: canInteractWithLayer,
                  draggable:
                    canInteractWithLayer &&
                    !layer.locked &&
                    editingTextId !== layer.id,
                  onClick: (e: Konva.KonvaEventObject<MouseEvent>) => {
                    if (!isSelectMode) return;
                    e.cancelBubble = true;
                    const stage = e.target.getStage();
                    const pos = stage?.getPointerPosition();

                    // Ctrl/Cmd + Click cycles through overlapping layers beneath pointer
                    if ((e.evt.ctrlKey || e.evt.metaKey) && pos) {
                      const cx = pos.x / zoom;
                      const cy = pos.y / zoom;
                      const under = getLayersUnderCanvasPoint(layers, cx, cy);
                      if (under.length > 0) {
                        const prev = lastCycleRef.current;
                        const sameSpot =
                          prev && Math.hypot(prev.x - cx, prev.y - cy) < 8 / zoom;
                        const nextIdx = sameSpot ? (prev.index + 1) % under.length : Math.min(1, under.length - 1);
                        lastCycleRef.current = { x: cx, y: cy, index: nextIdx };
                        onSelectLayers([under[nextIdx].id]);
                        return;
                      }
                    } else {
                      lastCycleRef.current = null;
                    }

                    // Single-click on a clipped photo selects its mask base unless in inner photo edit mode
                    if (
                      layer.type === 'image' &&
                      layer.clipMaskId &&
                      editingClipPhotoId !== layer.id &&
                      !e.evt.shiftKey
                    ) {
                      const maskTarget = findClipMaskTarget(layers, layer);
                      if (maskTarget) {
                        onEditFadeChange?.(null);
                        onSelectLayers([maskTarget.id]);
                        return;
                      }
                    }

                    if (editingClipPhotoId && editingClipPhotoId !== layer.id) {
                      onEditClipPhotoChange?.(null);
                    }
                    if (editingFadeLayerId && editingFadeLayerId !== layer.id) {
                      onEditFadeChange?.(null);
                    }
                    if (editingGradientTarget && editingGradientTarget !== layer.id) {
                      onEditGradientChange?.(null);
                    }
                    if (editingGradientTarget && editingGradientTarget !== layer.id) {
                      onEditGradientChange?.(null);
                    }

                    if (e.evt.shiftKey) {
                      onToggleSelectLayer(layer.id);
                    } else if (!selectedLayerIds.includes(layer.id)) {
                      onSelectLayers(expandGroupIds(layer.id));
                    }
                  },
                  onDblClick:
                    layer.type === 'image' && layer.clipMaskId
                      ? (e: Konva.KonvaEventObject<MouseEvent>) => {
                          e.cancelBubble = true;
                          if (layer.locked) return;
                          if (findClipMaskTarget(layers, layer)) {
                            onEditFadeChange?.(null);
                            onEditClipPhotoChange?.(layer.id);
                            onSelectLayers([layer.id]);
                          }
                        }
                      : undefined,
                  onDblTap:
                    layer.type === 'image' && layer.clipMaskId
                      ? (e: Konva.KonvaEventObject<Event>) => {
                          e.cancelBubble = true;
                          if (layer.locked) return;
                          if (findClipMaskTarget(layers, layer)) {
                            onEditFadeChange?.(null);
                            onEditClipPhotoChange?.(layer.id);
                            onSelectLayers([layer.id]);
                          }
                        }
                      : undefined,
                  onTap: (e: Konva.KonvaEventObject<Event>) => {
                    e.cancelBubble = true;
                    if (
                      layer.type === 'image' &&
                      layer.clipMaskId &&
                      editingClipPhotoId !== layer.id
                    ) {
                      const maskTarget = findClipMaskTarget(layers, layer);
                      if (maskTarget) {
                        onEditFadeChange?.(null);
                        onSelectLayers([maskTarget.id]);
                        return;
                      }
                    }
                    if (editingClipPhotoId && editingClipPhotoId !== layer.id) {
                      onEditClipPhotoChange?.(null);
                    }
                    onSelectLayers(expandGroupIds(layer.id));
                  },
                  onContextMenu: (e: Konva.KonvaEventObject<PointerEvent>) => {
                    e.evt.preventDefault();
                    e.cancelBubble = true;
                    if (!selectedLayerIds.includes(layer.id)) {
                      onSelectLayers(expandGroupIds(layer.id));
                    }
                    onContextMenu?.({
                      x: e.evt.clientX,
                      y: e.evt.clientY,
                      targetLayerId: layer.id,
                    });
                  },
                  onDragStart: (e: Konva.KonvaEventObject<DragEvent>) => {
                    isDraggingLayerRef.current = true;
                    setAltMeasureLines([]);
                    altDragActiveRef.current = Boolean(
                      onDuplicateAtOffset && e.evt && 'altKey' in e.evt && e.evt.altKey
                    );
                    dragStartSnapshotRef.current = layers.map((l) => ({ ...l }));
                    const startPositions = new Map<string, { x: number; y: number }>();
                    const activeSet = new Set<string>(
                      selectedLayerIds.includes(layer.id)
                        ? selectedLayerIds
                        : expandGroupIds(layer.id)
                    );
                    // Expand linked clipping mask relationships unless editing inner photo directly
                    const expandLinkedClip = (id: string) => {
                      const item = layers.find((l) => l.id === id);
                      if (!item) return;
                      if (
                        item.type === 'image' &&
                        item.clipMaskId &&
                        editingClipPhotoId !== item.id
                      ) {
                        const maskTarget = findClipMaskTarget(layers, item);
                        if (maskTarget) {
                          activeSet.add(maskTarget.id);
                          for (const c of layers) {
                            if (c.type === 'image' && c.clipMaskId === maskTarget.id) {
                              activeSet.add(c.id);
                            }
                          }
                        }
                      } else if (item.type !== 'image') {
                        for (const c of layers) {
                          if (
                            c.type === 'image' &&
                            c.clipMaskId === item.id &&
                            editingClipPhotoId !== c.id
                          ) {
                            activeSet.add(c.id);
                          }
                        }
                      }
                    };
                    for (const id of Array.from(activeSet)) expandLinkedClip(id);
                    for (const id of activeSet) {
                      const found = layers.find((l) => l.id === id);
                      if (found) startPositions.set(id, { x: found.x, y: found.y });
                    }
                    multiDragStartPosRef.current = startPositions;
                  },
                  onDragMove: (e: Konva.KonvaEventObject<DragEvent>) => {
                    const node = e.target;
                    let rawX =
                      layer.type === 'circle' ? node.x() - layer.width / 2 : node.x();
                    let rawY =
                      layer.type === 'circle' ? node.y() - layer.height / 2 : node.y();

                    const activeIds = Array.from(multiDragStartPosRef.current.keys());
                    const effectiveActiveIds =
                      activeIds.length > 0
                        ? activeIds
                        : selectedLayerIds.includes(layer.id)
                          ? selectedLayerIds
                          : expandGroupIds(layer.id);

                    const origin = multiDragStartPosRef.current.get(layer.id);
                    const shiftLock = Boolean(e.evt && 'shiftKey' in e.evt && e.evt.shiftKey);
                    if (shiftLock && origin) {
                      const locked = computeShiftLockedDelta(rawX - origin.x, rawY - origin.y);
                      rawX = origin.x + locked.dx;
                      rawY = origin.y + locked.dy;
                    }

                    const bypassSnap =
                      altDragActiveRef.current ||
                      Boolean(e.evt && 'altKey' in e.evt && e.evt.altKey);

                    // Compute combined visual AABB (respecting layer rotation) for single or multi-layer drag
                    const rawDx = origin ? rawX - origin.x : 0;
                    const rawDy = origin ? rawY - origin.y : 0;
                    let movingBox: RectBox = getLayerSnapBox(layer, rawX, rawY);
                    if (effectiveActiveIds.length > 1 && origin) {
                      let minX = Infinity;
                      let minY = Infinity;
                      let maxX = -Infinity;
                      let maxY = -Infinity;
                      for (const sid of effectiveActiveIds) {
                        const sOrigin = multiDragStartPosRef.current.get(sid);
                        const sLayer = layers.find((l) => l.id === sid);
                        if (!sOrigin || !sLayer) continue;
                        const sBox = getLayerSnapBox(
                          sLayer,
                          sOrigin.x + rawDx,
                          sOrigin.y + rawDy
                        );
                        minX = Math.min(minX, sBox.x);
                        minY = Math.min(minY, sBox.y);
                        maxX = Math.max(maxX, sBox.x + sBox.width);
                        maxY = Math.max(maxY, sBox.y + sBox.height);
                      }
                      if (Number.isFinite(minX)) {
                        movingBox = { x: minX, y: minY, width: maxX - minX, height: maxY - minY };
                      }
                    }

                    const others = layers.filter(
                      (l) =>
                        !effectiveActiveIds.includes(l.id) &&
                        !isSnapIgnoredLayer(l, canvas.width, canvas.height)
                    );

                    let finalX = rawX;
                    let finalY = rawY;
                    let finalBox = movingBox;
                    let nextGuides: SnapGuideLine[] = [];
                    let nextGaps: GapIndicator[] = [];
                    let nextAlignedBoxes: RectBox[] = [];

                    if (smartSnapEnabled && !bypassSnap) {
                      const snapped = computeSmartSnap(
                        movingBox,
                        others,
                        canvas.width,
                        canvas.height,
                        9 / zoom,
                        { snapToGrid, gridSize, showThirds }
                      );
                      const snapDx = snapped.x - movingBox.x;
                      const snapDy = snapped.y - movingBox.y;
                      finalX = rawX + snapDx;
                      finalY = rawY + snapDy;
                      finalBox = {
                        x: snapped.x,
                        y: snapped.y,
                        width: movingBox.width,
                        height: movingBox.height,
                      };
                      nextGuides = snapped.guides;
                      nextGaps = snapped.gaps;
                      nextAlignedBoxes = snapped.alignedBoxes;
                    } else if (smartSnapEnabled) {
                      // Even while holding Alt to bypass snap, keep live px distance badges visible
                      nextGaps = computeLiveDistanceBadges(
                        movingBox,
                        others,
                        canvas.width,
                        canvas.height
                      );
                    }

                    const nodeX =
                      layer.type === 'circle' ? finalX + layer.width / 2 : finalX;
                    const nodeY =
                      layer.type === 'circle' ? finalY + layer.height / 2 : finalY;
                    node.x(nodeX);
                    node.y(nodeY);

                    setSnapGuides(nextGuides);
                    setSnapGaps(nextGaps);
                    setSnapAlignedBoxes(nextAlignedBoxes);
                    setSnapBypassed(smartSnapEnabled && bypassSnap);
                    setDragReadout({
                      x: Math.round(finalBox.x),
                      y: Math.round(finalBox.y),
                      boxX: finalBox.x,
                      boxY: finalBox.y,
                      boxW: finalBox.width,
                      boxH: finalBox.height,
                    });
                    if (onDragDistanceChange) {
                      const measuredGaps = smartSnapEnabled
                        ? nextGaps
                        : computeLiveDistanceBadges(
                            finalBox,
                            others,
                            canvas.width,
                            canvas.height
                          );
                      onDragDistanceChange(
                        buildDragDistanceTelemetry(
                          finalBox,
                          measuredGaps,
                          nextGuides,
                          smartSnapEnabled && bypassSnap
                        )
                      );
                    }

                    const dx = origin ? finalX - origin.x : 0;
                    const dy = origin ? finalY - origin.y : 0;

                    // Keep clipping mask geometry & linked clipped photos synchronized live during drag
                    const isEditingThisClippedPhoto =
                      layer.type === 'image' &&
                      Boolean(layer.clipMaskId) &&
                      editingClipPhotoId === layer.id;

                    if (isEditingThisClippedPhoto) {
                      const maskTarget = findClipMaskTarget(layers, layer);
                      if (maskTarget && !usesVectorClipFunc(maskTarget)) {
                        onUpdateLayerLocal(layer.id, { x: finalX, y: finalY });
                      }
                    } else if (effectiveActiveIds.length > 1 && origin) {
                      const hasClipLink = effectiveActiveIds.some((sid) => {
                        const l = layers.find((item) => item.id === sid);
                        return Boolean(l && l.type === 'image' && l.clipMaskId);
                      });
                      if (hasClipLink) {
                        onUpdateLayerLocal(layer.id, { x: finalX, y: finalY });
                      }
                      for (const sid of effectiveActiveIds) {
                        if (sid === layer.id) continue;
                        const sOrigin = multiDragStartPosRef.current.get(sid);
                        const sLayer = layers.find((l) => l.id === sid);
                        const sNode = nodeMapRef.current.get(sid);
                        if (!sOrigin || !sLayer) continue;
                        const sx = sOrigin.x + dx;
                        const sy = sOrigin.y + dy;
                        if (sNode) {
                          sNode.x(sLayer.type === 'circle' ? sx + sLayer.width / 2 : sx);
                          sNode.y(sLayer.type === 'circle' ? sy + sLayer.height / 2 : sy);
                        }
                        if (hasClipLink) {
                          onUpdateLayerLocal(sid, { x: sx, y: sy });
                        }
                      }
                    }
                  },
                  onDragEnd: (e: Konva.KonvaEventObject<DragEvent>) => {
                    isDraggingLayerRef.current = false;
                    setSnapGuides([]);
                    setSnapGaps([]);
                    setSnapAlignedBoxes([]);
                    setSnapBypassed(false);
                    setDragReadout(null);
                    onDragDistanceChange?.(null);

                    const node = e.target;
                    const finalX =
                      layer.type === 'circle'
                        ? Math.round(node.x() - layer.width / 2)
                        : Math.round(node.x());
                    const finalY =
                      layer.type === 'circle'
                        ? Math.round(node.y() - layer.height / 2)
                        : Math.round(node.y());

                    const activeIds = Array.from(multiDragStartPosRef.current.keys());
                    const effectiveActiveIds =
                      activeIds.length > 0
                        ? activeIds
                        : selectedLayerIds.includes(layer.id)
                          ? selectedLayerIds
                          : expandGroupIds(layer.id);
                    const origin = multiDragStartPosRef.current.get(layer.id);

                    const wasAltDrag = altDragActiveRef.current;
                    altDragActiveRef.current = false;

                    if (wasAltDrag && onDuplicateAtOffset && origin) {
                      const dx = finalX - origin.x;
                      const dy = finalY - origin.y;
                      // Snap dragged Konva nodes back to original position before cloning offset copy
                      for (const sid of effectiveActiveIds) {
                        const sOrigin = multiDragStartPosRef.current.get(sid);
                        const sLayer = layers.find((l) => l.id === sid);
                        const sNode = nodeMapRef.current.get(sid);
                        if (!sOrigin || !sLayer || !sNode) continue;
                        sNode.x(sLayer.type === 'circle' ? sOrigin.x + sLayer.width / 2 : sOrigin.x);
                        sNode.y(sLayer.type === 'circle' ? sOrigin.y + sLayer.height / 2 : sOrigin.y);
                      }
                      node.getLayer()?.batchDraw();
                      if (Math.hypot(dx, dy) >= 2) {
                        onDuplicateAtOffset(
                          effectiveActiveIds,
                          dx,
                          dy,
                          dragStartSnapshotRef.current || undefined
                        );
                      }
                      dragStartSnapshotRef.current = null;
                      multiDragStartPosRef.current.clear();
                      return;
                    }

                    if (effectiveActiveIds.length > 1 && origin) {
                      const dx = finalX - origin.x;
                      const dy = finalY - origin.y;
                      const updates: Array<{ id: string; patch: Partial<CanvasLayer> }> = [];
                      for (const sid of effectiveActiveIds) {
                        const sOrigin = multiDragStartPosRef.current.get(sid);
                        if (!sOrigin) continue;
                        updates.push({
                          id: sid,
                          patch: { x: Math.round(sOrigin.x + dx), y: Math.round(sOrigin.y + dy) },
                        });
                      }
                      onCommitBatchUpdates(updates, dragStartSnapshotRef.current || undefined);
                    } else {
                      onCommitLayerUpdate(
                        layer.id,
                        { x: finalX, y: finalY },
                        dragStartSnapshotRef.current || undefined
                      );
                    }

                    dragStartSnapshotRef.current = null;
                    multiDragStartPosRef.current.clear();
                  },
                  onTransformStart: () => {
                    dragStartSnapshotRef.current = layers.map((l) => ({ ...l }));
                    activeTransformAnchorRef.current =
                      transformerRef.current?.getActiveAnchor() || '';
                    textTransformOriginRef.current =
                      layer.type === 'text'
                        ? {
                            x: layer.x,
                            y: layer.y,
                            width: layer.width,
                            height: layer.height,
                            rotation: layer.rotation || 0,
                          }
                        : null;
                  },
                  onTransform: (e: Konva.KonvaEventObject<Event>) => {
                    if (layer.type !== 'text') return;
                    const anchor =
                      activeTransformAnchorRef.current ||
                      transformerRef.current?.getActiveAnchor() ||
                      '';
                    if (anchor !== 'middle-left' && anchor !== 'middle-right') return;
                    const node = e.target;
                    const scaleX = node.scaleX();
                    if (Math.abs(scaleX - 1) < 0.002) return;
                    const origin = textTransformOriginRef.current;
                    const baseWidth = node.width() || layer.width;
                    const nextWidth = Math.max(40, Math.round(baseWidth * Math.abs(scaleX)));

                    node.scaleX(1);
                    node.scaleY(1);

                    const rotation = Math.round(node.rotation() * 10) / 10;
                    let nextX = Math.round(node.x());
                    let nextY = Math.round(node.y());
                    if (origin && anchor === 'middle-left') {
                      const rad = (origin.rotation * Math.PI) / 180;
                      const rightX = origin.x + origin.width * Math.cos(rad);
                      const rightY = origin.y + origin.width * Math.sin(rad);
                      nextX = Math.round(rightX - nextWidth * Math.cos(rad));
                      nextY = Math.round(rightY - nextWidth * Math.sin(rad));
                      node.x(nextX);
                      node.y(nextY);
                    } else if (origin && anchor === 'middle-right') {
                      nextX = Math.round(origin.x);
                      nextY = Math.round(origin.y);
                      node.x(nextX);
                      node.y(nextY);
                    }

                    const previewLayer: TextLayer = {
                      ...layer,
                      width: nextWidth,
                      autoFitBox: false,
                    };
                    const fitted = fitTextLayerBox(previewLayer, { preserveWrapWidth: true });

                    node.width(nextWidth);
                    node.height(fitted.height);
                    transformerRef.current?.forceUpdate();

                    onUpdateLayerLocal(layer.id, {
                      x: nextX,
                      y: nextY,
                      width: nextWidth,
                      height: fitted.height,
                      autoFitBox: false,
                      rotation,
                    });
                  },
                  onTransformEnd: (e: Konva.KonvaEventObject<Event>) => {
                    const node = e.target;
                    const anchor =
                      activeTransformAnchorRef.current ||
                      transformerRef.current?.getActiveAnchor() ||
                      '';
                    const origin = textTransformOriginRef.current;
                    const snapshot = dragStartSnapshotRef.current || undefined;
                    activeTransformAnchorRef.current = '';
                    textTransformOriginRef.current = null;
                    dragStartSnapshotRef.current = null;

                    const scaleX = node.scaleX();
                    const scaleY = node.scaleY();
                    const rotation = Math.round(node.rotation() * 10) / 10;

                    node.scaleX(1);
                    node.scaleY(1);

                    // Helper: proportionally scale, reposition & rotate clipped photos linked to this mask
                    const buildLinkedMaskUpdates = (
                      nextX: number,
                      nextY: number,
                      nextW: number,
                      nextH: number,
                      nextRot: number
                    ): Array<{ id: string; patch: Partial<CanvasLayer> }> => {
                      const linked = layers.filter(
                        (c): c is ImageLayer => c.type === 'image' && c.clipMaskId === layer.id
                      );
                      if (linked.length === 0) return [];
                      const prevW = Math.max(1, layer.width);
                      const prevH = Math.max(1, layer.height);
                      const sx = nextW / prevW;
                      const sy = nextH / prevH;
                      const prevRot = layer.rotation || 0;
                      const dRot = nextRot - prevRot;
                      const pRad = (-prevRot * Math.PI) / 180;
                      const nRad = (nextRot * Math.PI) / 180;
                      return linked.map((img) => {
                        const dx = img.x - layer.x;
                        const dy = img.y - layer.y;
                        const lx = dx * Math.cos(pRad) - dy * Math.sin(pRad);
                        const ly = dx * Math.sin(pRad) + dy * Math.cos(pRad);
                        const newIX = Math.round(
                          nextX + lx * sx * Math.cos(nRad) - ly * sy * Math.sin(nRad)
                        );
                        const newIY = Math.round(
                          nextY + lx * sx * Math.sin(nRad) + ly * sy * Math.cos(nRad)
                        );
                        return {
                          id: img.id,
                          patch: {
                            x: newIX,
                            y: newIY,
                            width: Math.max(12, Math.round(img.width * sx)),
                            height: Math.max(12, Math.round(img.height * sy)),
                            rotation: Math.round(((img.rotation || 0) + dRot) * 10) / 10,
                          },
                        };
                      });
                    };

                    if (layer.type === 'text') {
                      const isSideAnchor =
                        anchor === 'middle-left' || anchor === 'middle-right';
                      const verticalScaled = !isSideAnchor && Math.abs(scaleY - 1) > 0.01;
                      const horizontalOnly =
                        isSideAnchor || (!verticalScaled && Math.abs(scaleX - 1) > 0.01);
                      const nextWidth = Math.max(
                        40,
                        Math.round(layer.width * (Math.abs(scaleX) > 0.01 ? Math.abs(scaleX) : 1))
                      );
                      const nextFontSize = verticalScaled
                        ? Math.max(10, Math.round(layer.fontSize * Math.abs(scaleY)))
                        : layer.fontSize;
                      const effectScalePatch = verticalScaled
                        ? buildScaledTextEffectsPatch(layer, nextFontSize / Math.max(1, layer.fontSize))
                        : {};
                      const nextAutoFit = horizontalOnly ? false : layer.autoFitBox ?? true;
                      const previewLayer: TextLayer = {
                        ...layer,
                        ...effectScalePatch,
                        width: nextWidth,
                        fontSize: nextFontSize,
                        autoFitBox: nextAutoFit,
                      };
                      const fitted = fitTextLayerBox(previewLayer, {
                        preserveWrapWidth: horizontalOnly || nextAutoFit === false,
                      });

                      let finalX = Math.round(node.x());
                      let finalY = Math.round(node.y());
                      if (isSideAnchor && origin) {
                        if (anchor === 'middle-left') {
                          const rad = (origin.rotation * Math.PI) / 180;
                          const rightX = origin.x + origin.width * Math.cos(rad);
                          const rightY = origin.y + origin.width * Math.sin(rad);
                          finalX = Math.round(rightX - nextWidth * Math.cos(rad));
                          finalY = Math.round(rightY - nextWidth * Math.sin(rad));
                        } else {
                          finalX = Math.round(origin.x);
                          finalY = Math.round(origin.y);
                        }
                      }

                      const finalW = horizontalOnly ? nextWidth : fitted.width;
                      const maskPatch: Partial<CanvasLayer> = {
                        ...effectScalePatch,
                        x: finalX,
                        y: finalY,
                        width: finalW,
                        height: fitted.height,
                        fontSize: nextFontSize,
                        autoFitBox: nextAutoFit,
                        rotation,
                      };
                      const linkedUpdates = buildLinkedMaskUpdates(
                        finalX,
                        finalY,
                        finalW,
                        fitted.height,
                        rotation
                      );
                      if (linkedUpdates.length > 0) {
                        onCommitBatchUpdates(
                          [{ id: layer.id, patch: maskPatch }, ...linkedUpdates],
                          snapshot
                        );
                      } else {
                        onCommitLayerUpdate(layer.id, maskPatch, snapshot);
                      }
                    } else if (layer.type === 'circle' && !isFrostedGlassActive(layer)) {
                      const nextW = Math.max(12, Math.round(layer.width * scaleX));
                      const nextH = Math.max(12, Math.round(layer.height * scaleY));
                      const finalX = Math.round(node.x() - nextW / 2);
                      const finalY = Math.round(node.y() - nextH / 2);
                      const maskPatch: Partial<CanvasLayer> = {
                        x: finalX,
                        y: finalY,
                        width: nextW,
                        height: nextH,
                        rotation,
                      };
                      const linkedUpdates = buildLinkedMaskUpdates(
                        finalX,
                        finalY,
                        nextW,
                        nextH,
                        rotation
                      );
                      if (linkedUpdates.length > 0) {
                        onCommitBatchUpdates(
                          [{ id: layer.id, patch: maskPatch }, ...linkedUpdates],
                          snapshot
                        );
                      } else {
                        onCommitLayerUpdate(layer.id, maskPatch, snapshot);
                      }
                    } else if (layer.type === 'line') {
                      const nextW = Math.max(20, Math.round(layer.width * scaleX));
                      onCommitLayerUpdate(layer.id, {
                        x: Math.round(node.x()),
                        y: Math.round(node.y()),
                        width: nextW,
                        rotation,
                      });
                    } else {
                      const nextW = Math.max(16, Math.round(layer.width * scaleX));
                      const nextH = Math.max(16, Math.round(layer.height * scaleY));
                      const finalX = Math.round(node.x());
                      const finalY = Math.round(node.y());
                      const maskPatch: Partial<CanvasLayer> = {
                        x: finalX,
                        y: finalY,
                        width: nextW,
                        height: nextH,
                        rotation,
                      };
                      const linkedUpdates = buildLinkedMaskUpdates(
                        finalX,
                        finalY,
                        nextW,
                        nextH,
                        rotation
                      );
                      if (linkedUpdates.length > 0) {
                        onCommitBatchUpdates(
                          [{ id: layer.id, patch: maskPatch }, ...linkedUpdates],
                          snapshot
                        );
                      } else {
                        onCommitLayerUpdate(layer.id, maskPatch, snapshot);
                      }
                    }
                  },
                };

                const linkedPhotos =
                  layer.type !== 'image'
                    ? layers.filter(
                        (c): c is ImageLayer => c.type === 'image' && c.clipMaskId === layer.id
                      )
                    : [];

                if (layer.type === 'image') {
                  const clipMask = findClipMaskTarget(layers, layer);
                  const imgSpread = Boolean(
                    layer.shadowEnabled && clampShadowSpread(layer.shadowSpread) !== 0
                  );
                  if (clipMask && usesVectorClipFunc(clipMask)) {
                    return (
                      <Group
                        key={`clip-${layer.id}`}
                        shadowEnabled={Boolean(layer.shadowEnabled)}
                        shadowColor={layer.shadowColor || '#000000'}
                        shadowBlur={layer.shadowBlur ?? 20}
                        shadowOffsetX={layer.shadowOffsetX ?? 0}
                        shadowOffsetY={layer.shadowOffsetY ?? 10}
                        shadowOpacity={layer.shadowEnabled ? (layer.shadowOpacity ?? 0.45) : 0}
                        shadowForStrokeEnabled={layer.shadowForStroke ?? true}
                        clipFunc={(ctx) =>
                          traceShapeMaskInStageCoords(
                            ctx as unknown as CanvasRenderingContext2D,
                            clipMask
                          )
                        }
                      >
                        <FilteredImageNode
                          layer={layer}
                          clipMaskLayer={clipMask}
                          commonProps={commonProps}
                          onRegisterNode={registerNode}
                        />
                      </Group>
                    );
                  }
                  if (imgSpread) {
                    const innerProps = {
                      x: 0,
                      y: 0,
                      rotation: 0,
                      opacity: 1,
                      draggable: false,
                    };
                    return (
                      <SpreadShadowGroup
                        key={layer.id}
                        layer={layer}
                        commonProps={commonProps}
                        onRegisterNode={registerNode}
                      >
                        <FilteredImageNode
                          layer={{ ...layer, x: 0, y: 0, rotation: 0, opacity: 1, shadowEnabled: false }}
                          clipMaskLayer={clipMask}
                          commonProps={innerProps}
                          onRegisterNode={() => {}}
                        />
                      </SpreadShadowGroup>
                    );
                  }
                  return (
                    <FilteredImageNode
                      key={layer.id}
                      layer={layer}
                      clipMaskLayer={clipMask}
                      commonProps={commonProps}
                      onRegisterNode={registerNode}
                    />
                  );
                }
                const hasLayerFade = isOpacityFadeActive(layer.opacityFade);
                const hasSpreadShadow = Boolean(
                  layer.shadowEnabled && clampShadowSpread(layer.shadowSpread) !== 0
                );
                if (layer.type === 'text') {
                  const textDblClick = () => {
                    if (layer.locked) return;
                    if (linkedPhotos.length > 0) {
                      onEditFadeChange?.(null);
                      onEditClipPhotoChange?.(linkedPhotos[0].id);
                      onSelectLayers([linkedPhotos[0].id]);
                      return;
                    }
                    onSelectLayers([layer.id]);
                    beginTextEdit(layer);
                  };
                  if ((hasLayerFade || hasSpreadShadow) && editingTextId !== layer.id) {
                    const innerProps = {
                      x: 0,
                      y: 0,
                      rotation: 0,
                      opacity: 1,
                      draggable: false,
                    };
                    const textContent = (
                      <StyledTextNode
                        layer={hasSpreadShadow ? { ...layer, shadowEnabled: false } : layer}
                        isEditing={false}
                        commonProps={innerProps}
                        onRegisterNode={() => {}}
                        onDblClick={() => {}}
                      />
                    );
                    const wrappedText = hasSpreadShadow ? (
                      <SpreadShadowGroup
                        key={hasLayerFade ? `spread-${layer.id}` : layer.id}
                        layer={layer}
                        commonProps={hasLayerFade ? innerProps : commonProps}
                        onRegisterNode={hasLayerFade ? () => {} : registerNode}
                        onDblClick={hasLayerFade ? () => {} : textDblClick}
                      >
                        {textContent}
                      </SpreadShadowGroup>
                    ) : (
                      textContent
                    );
                    if (hasLayerFade) {
                      return (
                        <OpacityFadeMaskedGroup
                          key={layer.id}
                          layer={layer}
                          commonProps={commonProps}
                          onRegisterNode={registerNode}
                          onDblClick={textDblClick}
                        >
                          {wrappedText}
                        </OpacityFadeMaskedGroup>
                      );
                    }
                    return wrappedText;
                  }
                  return (
                    <StyledTextNode
                      key={layer.id}
                      layer={layer}
                      isEditing={editingTextId === layer.id}
                      commonProps={commonProps}
                      onRegisterNode={registerNode}
                      onDblClick={textDblClick}
                    />
                  );
                }
                const shapeLowerLayers = isFrostedGlassActive(layer)
                  ? layers.slice(0, layers.findIndex((item) => item.id === layer.id))
                  : undefined;
                const shapeDblClick = () => {
                  if (layer.locked) return;
                  if (linkedPhotos.length > 0) {
                    onEditFadeChange?.(null);
                    onEditClipPhotoChange?.(linkedPhotos[0].id);
                    onSelectLayers([linkedPhotos[0].id]);
                    return;
                  }
                  if (layer.type === 'path') {
                    onSelectLayers([layer.id]);
                    onEditPathChange?.(layer.id);
                  }
                };
                if (hasLayerFade || hasSpreadShadow) {
                  const innerProps = {
                    x: 0,
                    y: 0,
                    rotation: 0,
                    opacity: 1,
                    draggable: false,
                  };
                  const shapeContent = (
                    <ShapeNode
                      layer={{
                        ...layer,
                        x: 0,
                        y: 0,
                        rotation: 0,
                        opacity: 1,
                        ...(hasSpreadShadow ? { shadowEnabled: false } : {}),
                      }}
                      commonProps={innerProps}
                      onRegisterNode={() => {}}
                      canvasConfig={isFrostedGlassActive(layer) ? canvas : undefined}
                      lowerLayers={shapeLowerLayers}
                      nodeMap={isFrostedGlassActive(layer) ? nodeMapRef.current : undefined}
                      backdropTick={backdropTick}
                      onDblClick={() => {}}
                    />
                  );
                  const wrappedShape = hasSpreadShadow ? (
                    <SpreadShadowGroup
                      key={hasLayerFade ? `spread-${layer.id}` : layer.id}
                      layer={layer}
                      commonProps={hasLayerFade ? innerProps : commonProps}
                      onRegisterNode={hasLayerFade ? () => {} : registerNode}
                      onDblClick={hasLayerFade ? () => {} : shapeDblClick}
                    >
                      {shapeContent}
                    </SpreadShadowGroup>
                  ) : (
                    shapeContent
                  );
                  if (hasLayerFade) {
                    return (
                      <OpacityFadeMaskedGroup
                        key={layer.id}
                        layer={layer}
                        commonProps={commonProps}
                        onRegisterNode={registerNode}
                        onDblClick={shapeDblClick}
                      >
                        {wrappedShape}
                      </OpacityFadeMaskedGroup>
                    );
                  }
                  return wrappedShape;
                }
                return (
                  <ShapeNode
                    key={layer.id}
                    layer={layer}
                    commonProps={commonProps}
                    onRegisterNode={registerNode}
                    canvasConfig={isFrostedGlassActive(layer) ? canvas : undefined}
                    lowerLayers={shapeLowerLayers}
                    nodeMap={isFrostedGlassActive(layer) ? nodeMapRef.current : undefined}
                    backdropTick={backdropTick}
                    onDblClick={shapeDblClick}
                  />
                );
              })}

              {/* Marquee Selection Box */}
              {marquee?.active && (
                <Rect
                  x={Math.min(marquee.startX, marquee.curX)}
                  y={Math.min(marquee.startY, marquee.curY)}
                  width={Math.abs(marquee.curX - marquee.startX)}
                  height={Math.abs(marquee.curY - marquee.startY)}
                  fill="rgba(132, 204, 22, 0.14)"
                  stroke="#84CC16"
                  strokeWidth={1.2 / zoom}
                  listening={false}
                />
              )}

              {/* Live Shape Draw Preview (R / O / L) */}
              {shapeDraft && (() => {
                const g = resolveShapeDraftGeometry(shapeDraft);
                if (shapeDraft.type === 'rect') {
                  return (
                    <Rect
                      x={g.x}
                      y={g.y}
                      width={Math.max(2, g.width)}
                      height={Math.max(2, g.height)}
                      fill="rgba(132, 204, 22, 0.18)"
                      stroke="#A3E635"
                      strokeWidth={1.5 / zoom}
                      dash={[6 / zoom, 4 / zoom]}
                      listening={false}
                    />
                  );
                }
                if (shapeDraft.type === 'circle') {
                  const r = Math.max(1, g.width / 2);
                  const sy = g.width > 0 ? Math.max(0.05, g.height / g.width) : 1;
                  return (
                    <Circle
                      x={g.x + g.width / 2}
                      y={g.y + g.height / 2}
                      radius={r}
                      scaleY={sy}
                      fill="rgba(132, 204, 22, 0.18)"
                      stroke="#A3E635"
                      strokeWidth={1.5 / zoom}
                      dash={[6 / zoom, 4 / zoom]}
                      listening={false}
                    />
                  );
                }
                return (
                  <Rect
                    x={g.x}
                    y={g.y - 2 / zoom}
                    width={Math.max(4, g.width)}
                    height={4 / zoom}
                    rotation={g.rotation}
                    fill="#A3E635"
                    listening={false}
                  />
                );
              })()}

              <Transformer
                ref={transformerRef}
                enabledAnchors={enabledAnchors}
                borderStroke="#84CC16"
                borderStrokeWidth={1.5}
                anchorFill="#0A0D07"
                anchorStroke="#A3E635"
                anchorStrokeWidth={1.5}
                anchorSize={isTouchViewport ? 15 : 10}
                anchorCornerRadius={isTouchViewport ? 4 : 2}
                rotateAnchorOffset={isTouchViewport ? 30 : 24}
                boundBoxFunc={(oldBox, newBox) => {
                  const minW = singleSelectedLayer?.type === 'text' ? 40 * zoom : 12;
                  if (newBox.width < minW || newBox.height < 2) return oldBox;
                  return newBox;
                }}
              />
            </Layer>
          </Stage>

          {/* Non-Exporting Grid Lines & Thirds Overlay */}
          <GridOverlay
            canvas={canvas}
            zoom={zoom}
            showGrid={showGrid}
            showThirds={showThirds}
            gridSize={gridSize}
          />

          {/* Non-Exporting Social Media Safe-Zone Overlay */}
          {showSafeZones && <SafeZoneOverlay canvas={canvas} />}

          {/* Crisp Screen-Space Smart Guides, Spacing Badges & Live Drag Coordinates */}
          <SmartGuidesOverlay
            guides={snapGuides}
            gaps={snapGaps}
            alignedBoxes={snapAlignedBoxes}
            snapBypassed={snapBypassed}
            canvasW={canvas.width}
            canvasH={canvas.height}
            dragReadout={dragReadout}
            zoom={zoom}
          />

          {/* Alt-Hover Distance Measurement Lines */}
          <AltMeasureOverlay
            lines={altMeasureLines}
            canvasWidth={canvas.width}
            canvasHeight={canvas.height}
            zoom={zoom}
          />

          {/* Interactive Blur Studio Overlay (Field Pins, Radial Center, Tilt-Shift Band) */}
          {blurOverlayLayer && onSelectBlurPin && onUpdateBlurConfig && onExitBlurOverlay && (
            <BlurStudioOverlay
              layer={blurOverlayLayer}
              zoom={zoom}
              activePinId={activeBlurPinId || null}
              activeStackItemId={activeBlurStackItemId || null}
              onSelectPin={onSelectBlurPin}
              onUpdateBlurConfig={onUpdateBlurConfig}
              onExit={onExitBlurOverlay}
            />
          )}

          {/* Illustrator-Style Live Corner Radius Dots (single unlocked Rectangle) */}
          {isSelectMode &&
            !editingTextId &&
            !editingPathLayerId &&
            !editingWarpLayerId &&
            !blurOverlayLayer &&
            !dragReadout &&
            selectedLayerIds.length === 1 &&
            (() => {
              const sel = layers.find((l) => l.id === selectedLayerIds[0]);
              if (!sel || sel.type !== 'rect' || sel.locked) return null;
              return (
                <LiveCornerOverlay
                  layer={sel}
                  zoom={zoom}
                  onUpdateLive={(id, patch) => onUpdateLayerLocal(id, patch)}
                  onCommit={(id, patch) => onCommitLayerUpdate(id, patch)}
                />
              );
            })()}

          {/* Illustrator-Style Curved Text Arc Handles & Guide */}
          {isSelectMode &&
            !editingTextId &&
            !editingPathLayerId &&
            !editingWarpLayerId &&
            !blurOverlayLayer &&
            !dragReadout &&
            selectedLayerIds.length === 1 &&
            (() => {
              const sel = layers.find((l) => l.id === selectedLayerIds[0]);
              if (
                !sel ||
                sel.type !== 'text' ||
                sel.locked ||
                Math.abs(sel.curveAngle ?? 0) < 2
              ) {
                return null;
              }
              return (
                <CurvedTextArcOverlay
                  layer={sel}
                  zoom={zoom}
                  onUpdateLive={(id, patch) => onUpdateLayerLocal(id, patch)}
                  onCommit={(id, patch) => onCommitLayerUpdate(id, patch)}
                />
              );
            })()}

          {/* Illustrator-Style Star & Badge Live Corner, Inner Radius & Points Stepper */}
          {isSelectMode &&
            !editingTextId &&
            !editingPathLayerId &&
            !editingWarpLayerId &&
            !blurOverlayLayer &&
            !dragReadout &&
            selectedLayerIds.length === 1 &&
            (() => {
              const sel = layers.find((l) => l.id === selectedLayerIds[0]);
              if (!sel || (sel.type !== 'star' && sel.type !== 'badge') || sel.locked) return null;
              return (
                <StarLiveHandlesOverlay
                  layer={sel}
                  zoom={zoom}
                  onUpdateLive={(id, patch) => onUpdateLayerLocal(id, patch)}
                  onCommit={(id, patch) => onCommitLayerUpdate(id, patch)}
                />
              );
            })()}

          {/* Dashed Clipping Mask Frame Guide when editing a clipped photo */}
          {isSelectMode &&
            !editingTextId &&
            !editingPathLayerId &&
            !editingWarpLayerId &&
            !editingFadeLayerId &&
            !blurOverlayLayer &&
            selectedLayerIds.length === 1 &&
            (() => {
              const sel = layers.find((l) => l.id === selectedLayerIds[0]);
              if (!sel || sel.type !== 'image' || !sel.clipMaskId) return null;
              const mask = findClipMaskTarget(layers, sel);
              if (!mask) return null;
              return (
                <ClipMaskGuideOverlay
                  mask={mask}
                  zoom={zoom}
                  editingInside={editingClipPhotoId === sel.id}
                />
              );
            })()}

          {/* On-Canvas Opacity Fade Gradient Handles Overlay (Photos, Shapes, and Text) */}
          {isSelectMode &&
            !editingTextId &&
            !editingPathLayerId &&
            !editingWarpLayerId &&
            !blurOverlayLayer &&
            editingFadeLayerId &&
            (() => {
              const target = layers.find(
                (l) => l.id === editingFadeLayerId && !l.locked
              );
              if (!target) return null;
              return (
                <OpacityFadeOverlay
                  layer={target}
                  zoom={zoom}
                  onUpdateLive={(id, patch) => onUpdateLayerLocal(id, patch)}
                  onCommit={(id, patch) => onCommitLayerUpdate(id, patch)}
                  onDone={() => onEditFadeChange?.(null)}
                />
              );
            })()}

          {/* On-Canvas Interactive Gradient Handles Overlay (Canvas BG, Text, Shapes) */}
          {isSelectMode &&
            !editingTextId &&
            !editingPathLayerId &&
            !editingWarpLayerId &&
            !editingFadeLayerId &&
            !blurOverlayLayer &&
            editingGradientTarget &&
            (() => {
              if (editingGradientTarget === 'canvas') {
                if (!canvas.backgroundGradient.enabled) return null;
                return (
                  <GradientHandlesOverlay
                    box={{
                      x: 0,
                      y: 0,
                      width: canvas.width,
                      height: canvas.height,
                      rotation: 0,
                      label: 'Canvas Background',
                    }}
                    gradient={canvas.backgroundGradient}
                    zoom={zoom}
                    isCanvasBg
                    onUpdateLive={(next) => onUpdateCanvasGradient?.(next)}
                    onCommit={(next) => onUpdateCanvasGradient?.(next)}
                    onDone={() => onEditGradientChange?.(null)}
                  />
                );
              }
              const target = layers.find(
                (l): l is TextLayer | ShapeLayer =>
                  l.id === editingGradientTarget &&
                  l.type !== 'image' &&
                  !l.locked &&
                  Boolean(l.fillGradient?.enabled)
              );
              if (!target || !target.fillGradient) return null;
              return (
                <GradientHandlesOverlay
                  box={{
                    x: target.x,
                    y: target.y,
                    width: target.width,
                    height: target.height,
                    rotation: target.rotation || 0,
                    label: target.name,
                  }}
                  gradient={target.fillGradient}
                  zoom={zoom}
                  onUpdateLive={(next) => onUpdateLayerLocal(target.id, { fillGradient: next })}
                  onCommit={(next) => onCommitLayerUpdate(target.id, { fillGradient: next })}
                  onDone={() => onEditGradientChange?.(null)}
                />
              );
            })()}

          {/* Bezier Pen Tool Drawing Overlay (P) */}
          {toolMode === 'pen' && !spacePanning && onCreatePathLayer && (
            <PenDrawOverlay
              zoom={zoom}
              displayW={displayW}
              displayH={displayH}
              onFinishPath={(result) => onCreatePathLayer(result)}
              onCancel={() => onToolModeChange?.('select')}
            />
          )}

          {/* On-Canvas Path Node & Handle Editor (double-click or Edit Path) */}
          {editingPathLayerId &&
            !spacePanning &&
            (() => {
              const target = layers.find(
                (l) => l.id === editingPathLayerId && l.type === 'path' && !l.locked
              ) as ShapeLayer | undefined;
              if (!target) return null;
              return (
                <PathNodeEditOverlay
                  layer={target}
                  zoom={zoom}
                  displayW={displayW}
                  displayH={displayH}
                  canvasWidth={canvas.width}
                  canvasHeight={canvas.height}
                  onUpdateLive={(id, patch) => onUpdateLayerLocal(id, patch)}
                  onToggleClosed={(id) =>
                    onCommitLayerUpdate(id, { pathClosed: !target.pathClosed })
                  }
                  onCommitAndExit={(id, patch) => {
                    if (patch) onCommitLayerUpdate(id, patch);
                    onEditPathChange?.(null);
                  }}
                />
              );
            })()}

          {/* Live On-Canvas Text Warp, Perspective & Skew Mesh Overlay */}
          {editingWarpLayerId &&
            !spacePanning &&
            (() => {
              const target = layers.find(
                (l) => l.id === editingWarpLayerId && l.type === 'text' && !l.locked
              ) as TextLayer | undefined;
              if (!target) return null;
              return (
                <TextWarpOverlay
                  layer={target}
                  zoom={zoom}
                  displayW={displayW}
                  displayH={displayH}
                  onUpdateLive={(id, patch) => onUpdateLayerLocal(id, patch)}
                  onCommitAndExit={(id, patch) => {
                    if (patch) onCommitLayerUpdate(id, patch);
                    onEditWarpChange?.(null);
                  }}
                />
              );
            })()}

          {/* Inline Textarea Editor on Double-Click / Enter */}
          {editingLayer && (() => {
            const isCurved = Math.abs(editingLayer.curveAngle ?? 0) >= 2;
            const liveMeasured = measureStyledText(editingLayer, {
              overrideText: editingDraft || ' ',
              maxWrapWidth:
                !isCurved && editingLayer.autoFitBox === false ? editingLayer.width : undefined,
            });
            const editorW = isCurved
              ? Math.max(200, Math.min(displayW - 24, Math.max(editingLayer.width * zoom, 260)))
              : Math.max(
                  60,
                  (editingLayer.autoFitBox === false
                    ? editingLayer.width
                    : Math.max(editingLayer.width, liveMeasured.width)) * zoom + 8
                );
            const editorH = isCurved
              ? Math.max(54, editingLayer.fontSize * zoom * 2.2)
              : Math.max(editingLayer.fontSize * zoom * 1.25, liveMeasured.height * zoom + 4);
            const leftPos = isCurved
              ? Math.max(12, editingLayer.x * zoom + (editingLayer.width * zoom - editorW) / 2)
              : editingLayer.x * zoom;
            const topPos = isCurved
              ? Math.max(12, editingLayer.y * zoom + (editingLayer.height * zoom - editorH) / 2)
              : editingLayer.y * zoom;

            return (
              <div
                className="absolute z-40"
                style={{
                  left: leftPos,
                  top: topPos,
                  width: editorW,
                  transform:
                    !isCurved && editingLayer.rotation
                      ? `rotate(${editingLayer.rotation}deg)`
                      : undefined,
                  transformOrigin: 'top left',
                }}
              >
                <textarea
                  autoFocus
                  value={editingDraft}
                  onChange={(e) => handleLiveTextChange(e.target.value)}
                  onBlur={commitTextEdit}
                  onKeyDown={(e) => {
                    if (e.key === 'Escape') {
                      e.preventDefault();
                      cancelTextEdit();
                    }
                  }}
                  onFocus={(e) => {
                    const el = e.currentTarget;
                    el.setSelectionRange(el.value.length, el.value.length);
                  }}
                  className={`block w-full resize-none overflow-hidden outline-2 outline-[#84CC16] outline-dashed rounded-sm m-0 ${
                    isCurved
                      ? 'bg-[#101310]/90 px-2.5 py-2 shadow-2xl border border-[#84CC16]/50'
                      : 'bg-transparent p-0'
                  }`}
                  style={{
                    height: editorH,
                    fontFamily: `"${editingLayer.fontFamily}", sans-serif`,
                    fontSize: isCurved
                      ? Math.max(14, Math.min(28, editingLayer.fontSize * zoom))
                      : editingLayer.fontSize * zoom,
                    fontWeight: editingLayer.fontWeight,
                    fontStyle: editingLayer.fontStyle,
                    textAlign: isCurved ? 'center' : editingLayer.textAlign,
                    lineHeight: isCurved ? 1.3 : editingLayer.lineHeight,
                    letterSpacing: isCurved ? 0 : editingLayer.letterSpacing * zoom,
                    color: isCurved ? '#F3F6F1' : editingLayer.fill,
                    textTransform: editingLayer.textTransform,
                    whiteSpace:
                      !isCurved && editingLayer.autoFitBox !== false ? 'pre' : 'pre-wrap',
                  }}
                />
                <div className="mt-1.5 flex items-center justify-end gap-1.5">
                  <span className="pointer-events-none px-1.5 py-0.5 rounded bg-[#101310]/90 border border-[#242C24] text-[9px] font-mono text-[#98A695]">
                    Live sync · Esc revert
                  </span>
                  <button
                    type="button"
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={commitTextEdit}
                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#84CC16] hover:bg-[#A3E635] text-[#0A0D07] text-[9px] font-semibold cursor-pointer shadow"
                  >
                    <Check className="w-2.5 h-2.5" />
                    Done
                  </button>
                </div>
              </div>
            );
          })()}

          {/* Empty Canvas Quick Onboarding */}
          {layers.length === 0 && (
            <div className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center p-4">
              <div className="pointer-events-auto max-w-[290px] sm:max-w-sm rounded-xl bg-[#131713]/92 backdrop-blur-md border border-[#242C24] p-5 text-center shadow-2xl">
                <h2
                  className="text-sm sm:text-base font-semibold text-[#F3F6F1]"
                  style={{ fontFamily: '"Plus Jakarta Sans", sans-serif' }}
                >
                  Start a new design
                </h2>
                <p className="mt-1 text-xs text-[#98A695] leading-relaxed">
                  Upload a photo, add Google Fonts text, or pick a ready-made template.
                </p>
                <div className="mt-3.5 flex flex-wrap items-center justify-center gap-2">
                  <button
                    type="button"
                    onClick={() => onQuickAction('upload')}
                    className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-[#0A0D07] bg-[#84CC16] hover:bg-[#A3E635] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    Photo
                  </button>
                  <button
                    type="button"
                    onClick={() => onQuickAction('template')}
                    className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-[#F3F6F1] bg-[#1E251E] hover:bg-[#273027] border border-[#2A332A] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <LayoutTemplate className="w-3.5 h-3.5" />
                    Templates
                  </button>
                  <button
                    type="button"
                    onClick={() => onQuickAction('text')}
                    className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-[#F3F6F1] bg-[#1E251E] hover:bg-[#273027] border border-[#2A332A] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Type className="w-3.5 h-3.5" />
                    Text
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
        </div>

        {/* Viewport-aware Non-Overlapping Floating Selection Mini Toolbar */}
        {selectedLayerIds.length === 1 &&
          !editingTextId &&
          !editingPathLayerId &&
          !editingWarpLayerId &&
          !editingFadeLayerId &&
          !editingGradientTarget &&
          toolMode !== 'pen' &&
          !blurOverlayLayer &&
          !dragReadout &&
          (() => {
            const sel = layers.find((l) => l.id === selectedLayerIds[0]);
            if (!sel || isTextureLayer(sel)) return null;
            const pos = computeFloatingBarPos([sel]);
            if (!pos) return null;
            const linkedMaskPhotos =
              sel.type !== 'image'
                ? layers.filter(
                    (c): c is ImageLayer => c.type === 'image' && c.clipMaskId === sel.id
                  )
                : [];
            return (
              <div
                ref={floatingBarRef}
                style={{
                  left: pos.left,
                  top: pos.top,
                  transform: 'translateX(-50%)',
                }}
                onMouseDown={(e) => e.stopPropagation()}
                className="hidden sm:flex absolute z-30 h-8 px-1.5 rounded-lg bg-[#131713]/95 backdrop-blur-md border border-[#2D382B] shadow-[0_12px_32px_rgba(0,0,0,0.65)] items-center gap-0.5 text-[#CBD5C8]"
              >
                {sel.type === 'text' && (
                  <>
                    <button
                      type="button"
                      onClick={() => {
                        const nextSize = Math.max(10, Math.round(sel.fontSize - 4));
                        const ratio = nextSize / Math.max(1, sel.fontSize);
                        onCommitLayerUpdate(sel.id, {
                          ...buildScaledTextEffectsPatch(sel, ratio),
                          fontSize: nextSize,
                        });
                      }}
                      className="w-6 h-6 rounded hover:bg-[#1E251E] hover:text-[#F3F6F1] flex items-center justify-center cursor-pointer"
                      title="Decrease font size (scales effects)"
                    >
                      <Minus className="w-3 h-3" />
                    </button>
                    <span className="text-[10px] font-mono tabular-nums px-1 text-[#A3E635] select-none">
                      {Math.round(sel.fontSize)}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        const nextSize = Math.min(360, Math.round(sel.fontSize + 4));
                        const ratio = nextSize / Math.max(1, sel.fontSize);
                        onCommitLayerUpdate(sel.id, {
                          ...buildScaledTextEffectsPatch(sel, ratio),
                          fontSize: nextSize,
                        });
                      }}
                      className="w-6 h-6 rounded hover:bg-[#1E251E] hover:text-[#F3F6F1] flex items-center justify-center cursor-pointer"
                      title="Increase font size (scales effects)"
                    >
                      <Plus className="w-3 h-3" />
                    </button>
                    {onSaveAsEffect && (
                      <>
                        <div className="w-px h-4 bg-[#242C24] mx-0.5" />
                        <button
                          type="button"
                          onClick={() => onSaveAsEffect(sel)}
                          className="w-6 h-6 rounded hover:bg-[#84CC16]/15 hover:text-[#A3E635] flex items-center justify-center cursor-pointer"
                          title="Save as Text Effect preset"
                          aria-label="Save as Text Effect preset"
                        >
                          <Sparkles className="w-3 h-3" />
                        </button>
                      </>
                    )}
                    {onEditWarpChange && !sel.locked && (
                      <button
                        type="button"
                        onClick={() => onEditWarpChange(sel.id)}
                        className="h-6 px-1.5 rounded hover:bg-[#84CC16]/15 hover:text-[#A3E635] inline-flex items-center gap-1 text-[10px] font-medium cursor-pointer"
                        title="Warp, perspective & skew text on canvas"
                      >
                        <BoxSelect className="w-3 h-3" />
                        Warp
                      </button>
                    )}
                    {onOpenFilterGallery && (
                      <button
                        type="button"
                        onClick={() => onOpenFilterGallery(sel.id)}
                        className="h-6 px-1.5 rounded hover:bg-[#84CC16]/15 hover:text-[#A3E635] inline-flex items-center gap-1 text-[10px] font-medium cursor-pointer"
                        title="Open Filter Gallery"
                      >
                        <SlidersHorizontal className="w-3 h-3" />
                        Filters
                      </button>
                    )}
                    {linkedMaskPhotos.length > 0 && !sel.locked && (
                      <>
                        <button
                          type="button"
                          onClick={() => beginTextEdit(sel)}
                          className="h-6 px-1.5 rounded hover:bg-[#1E251E] hover:text-[#F3F6F1] inline-flex items-center gap-1 text-[10px] font-medium cursor-pointer"
                          title="Edit mask text"
                        >
                          <Type className="w-3 h-3" />
                          Text
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            onEditFadeChange?.(null);
                            onEditClipPhotoChange?.(linkedMaskPhotos[0].id);
                            onSelectLayers([linkedMaskPhotos[0].id]);
                          }}
                          className="h-6 px-1.5 rounded bg-[#84CC16]/15 hover:bg-[#84CC16]/25 text-[#A3E635] inline-flex items-center gap-1 text-[10px] font-medium cursor-pointer whitespace-nowrap"
                          title="Edit photo inside mask (or double-click)"
                        >
                          <ImageIcon className="w-3 h-3" />
                          Edit Photo
                        </button>
                      </>
                    )}
                    <div className="w-px h-4 bg-[#242C24] mx-0.5" />
                  </>
                )}
                {sel.type !== 'text' && sel.type !== 'image' && linkedMaskPhotos.length > 0 && !sel.locked && (
                  <>
                    <button
                      type="button"
                      onClick={() => {
                        onEditFadeChange?.(null);
                        onEditClipPhotoChange?.(linkedMaskPhotos[0].id);
                        onSelectLayers([linkedMaskPhotos[0].id]);
                      }}
                      className="h-6 px-1.5 rounded bg-[#84CC16]/15 hover:bg-[#84CC16]/25 text-[#A3E635] inline-flex items-center gap-1 text-[10px] font-medium cursor-pointer whitespace-nowrap"
                      title="Edit photo inside mask (or double-click)"
                    >
                      <ImageIcon className="w-3 h-3" />
                      Edit Photo
                    </button>
                    <div className="w-px h-4 bg-[#242C24] mx-0.5" />
                  </>
                )}
                {sel.type === 'image' && (
                  <>
                    {!sel.locked && onEditFadeChange && (
                      <button
                        type="button"
                        onClick={() => {
                          const cur = normalizeOpacityFade(sel.opacityFade);
                          if (!cur.enabled) {
                            onCommitLayerUpdate(sel.id, {
                              opacityFade: { ...DEFAULT_OPACITY_FADE, ...cur, enabled: true },
                            });
                          }
                          onEditClipPhotoChange?.(null);
                          onEditFadeChange(sel.id);
                        }}
                        className={`h-6 px-1.5 rounded inline-flex items-center gap-1 text-[10px] font-medium cursor-pointer ${
                          isOpacityFadeActive(sel.opacityFade)
                            ? 'bg-[#84CC16]/20 text-[#A3E635] hover:bg-[#84CC16]/30'
                            : 'hover:bg-[#84CC16]/15 hover:text-[#A3E635]'
                        }`}
                        title="Edit opacity fade gradient handles on canvas"
                      >
                        <Contrast className="w-3 h-3" />
                        Fade
                      </button>
                    )}
                    {onOpenRemoveBg && !sel.locked && (
                      <button
                        type="button"
                        onClick={() => onOpenRemoveBg(sel.id)}
                        className={`h-6 px-1.5 rounded inline-flex items-center gap-1 text-[10px] font-medium cursor-pointer ${
                          isCutoutMaskActive(sel.cutoutMask)
                            ? 'bg-[#84CC16]/20 text-[#A3E635] hover:bg-[#84CC16]/30'
                            : 'hover:bg-[#84CC16]/15 hover:text-[#A3E635]'
                        }`}
                        title="Remove background (non-destructive cutout studio)"
                      >
                        <Scissors className="w-3 h-3" />
                        Remove BG
                      </button>
                    )}
                    {onOpenFilterGallery && (
                      <button
                        type="button"
                        onClick={() => onOpenFilterGallery(sel.id)}
                        className="h-6 px-1.5 rounded hover:bg-[#84CC16]/15 hover:text-[#A3E635] inline-flex items-center gap-1 text-[10px] font-medium cursor-pointer"
                        title="Open Filter Gallery"
                      >
                        <SlidersHorizontal className="w-3 h-3" />
                        Filters
                      </button>
                    )}
                    {sel.clipMaskId && findClipMaskTarget(layers, sel) && (
                      <>
                        {onFitPhotoToMask && (
                          <button
                            type="button"
                            onClick={() => onFitPhotoToMask(sel.id)}
                            className="h-6 px-1.5 rounded bg-[#84CC16]/15 hover:bg-[#84CC16]/25 text-[#A3E635] inline-flex items-center gap-1 text-[10px] font-medium cursor-pointer"
                            title="Scale & center photo to cover clipping mask"
                          >
                            <Maximize className="w-3 h-3" />
                            Fit
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => {
                            onEditClipPhotoChange?.(null);
                            onSelectLayers([sel.clipMaskId!]);
                          }}
                          className="h-6 px-1.5 rounded hover:bg-[#1E251E] hover:text-[#F3F6F1] inline-flex items-center gap-1 text-[10px] font-medium cursor-pointer"
                          title="Finish editing photo & select mask"
                        >
                          <Link2 className="w-3 h-3" />
                          Done
                        </button>
                        {onReleaseClippingMask && (
                          <button
                            type="button"
                            onClick={() => {
                              onEditClipPhotoChange?.(null);
                              onReleaseClippingMask(sel.id);
                            }}
                            className="h-6 px-1.5 rounded hover:bg-[#2A1619] hover:text-[#FCA5A5] inline-flex items-center gap-1 text-[10px] font-medium cursor-pointer"
                            title="Release clipping mask"
                          >
                            <Unlink2 className="w-3 h-3" />
                            Unclip
                          </button>
                        )}
                      </>
                    )}
                    {onSetImageAsBackground && !sel.clipMaskId && (
                      <button
                        type="button"
                        onClick={() => onSetImageAsBackground(sel.id)}
                        className="h-6 px-1.5 rounded hover:bg-[#84CC16]/15 hover:text-[#A3E635] inline-flex items-center gap-1 text-[10px] font-medium cursor-pointer"
                        title="Fill canvas as repositionable background"
                      >
                        <Wallpaper className="w-3 h-3" />
                        BG
                      </button>
                    )}
                    <div className="w-px h-4 bg-[#242C24] mx-0.5" />
                  </>
                )}
                {sel.type === 'path' && !sel.locked && onEditPathChange && (
                  <>
                    <button
                      type="button"
                      onClick={() => onEditPathChange(sel.id)}
                      className="h-6 px-1.5 rounded hover:bg-[#84CC16]/15 hover:text-[#A3E635] inline-flex items-center gap-1 text-[10px] font-medium cursor-pointer"
                      title="Edit path anchor points and curves"
                    >
                      <PenTool className="w-3 h-3" />
                      Edit Path
                    </button>
                    <div className="w-px h-4 bg-[#242C24] mx-0.5" />
                  </>
                )}
                {canConvertShapeToPath(sel.type) && !sel.locked && onConvertShapeToPath && (
                  <>
                    <button
                      type="button"
                      onClick={() => onConvertShapeToPath(sel.id)}
                      className="h-6 px-1.5 rounded hover:bg-[#84CC16]/15 hover:text-[#A3E635] inline-flex items-center gap-1 text-[10px] font-medium cursor-pointer whitespace-nowrap"
                      title="Convert shape to editable Bezier vector path"
                    >
                      <PenTool className="w-3 h-3" />
                      Convert to Path
                    </button>
                    <div className="w-px h-4 bg-[#242C24] mx-0.5" />
                  </>
                )}
                {onCopyStyle && (
                  <button
                    type="button"
                    onClick={onCopyStyle}
                    className="w-6 h-6 rounded hover:bg-[#1E251E] hover:text-[#A3E635] flex items-center justify-center cursor-pointer"
                    title="Copy Style (Ctrl+Shift+C)"
                  >
                    <Paintbrush className="w-3 h-3" />
                  </button>
                )}
                {onPasteStyle && (
                  <button
                    type="button"
                    disabled={!hasCopiedStyle}
                    onClick={onPasteStyle}
                    className="w-6 h-6 rounded hover:bg-[#1E251E] hover:text-[#A3E635] disabled:opacity-30 flex items-center justify-center cursor-pointer"
                    title="Paste Style (Ctrl+Shift+V)"
                  >
                    <ClipboardPaste className="w-3 h-3" />
                  </button>
                )}
                {onBringToFront && (
                  <button
                    type="button"
                    onClick={() => onBringToFront(sel.id)}
                    className="w-6 h-6 rounded hover:bg-[#1E251E] hover:text-[#F3F6F1] flex items-center justify-center cursor-pointer"
                    title="Bring to Front"
                  >
                    <ArrowUpToLine className="w-3 h-3" />
                  </button>
                )}
                {sel.type !== 'image' && !sel.locked && onEditFadeChange && (
                  <>
                    <button
                      type="button"
                      onClick={() => {
                        const cur = normalizeOpacityFade(sel.opacityFade);
                        if (!cur.enabled) {
                          onCommitLayerUpdate(sel.id, {
                            opacityFade: { ...DEFAULT_OPACITY_FADE, ...cur, enabled: true },
                          });
                        }
                        onEditGradientChange?.(null);
                        onEditClipPhotoChange?.(null);
                        onEditFadeChange(sel.id);
                      }}
                      className={`h-6 px-1.5 rounded inline-flex items-center gap-1 text-[10px] font-medium cursor-pointer ${
                        isOpacityFadeActive(sel.opacityFade)
                          ? 'bg-[#84CC16]/20 text-[#A3E635] hover:bg-[#84CC16]/30'
                          : 'hover:bg-[#84CC16]/15 hover:text-[#A3E635]'
                      }`}
                      title="Edit opacity fade handles on canvas"
                    >
                      <Contrast className="w-3 h-3" />
                      Fade
                    </button>
                    <div className="w-px h-4 bg-[#242C24] mx-0.5" />
                  </>
                )}
                {onOpenExportSelection && (
                  <button
                    type="button"
                    onClick={onOpenExportSelection}
                    className="w-6 h-6 rounded hover:bg-[#84CC16]/15 hover:text-[#A3E635] flex items-center justify-center cursor-pointer"
                    title="Export selection"
                    aria-label="Export selection"
                  >
                    <Download className="w-3 h-3" />
                  </button>
                )}
                {onDuplicateLayer && (
                  <button
                    type="button"
                    onClick={() => onDuplicateLayer(sel.id)}
                    className="w-6 h-6 rounded hover:bg-[#1E251E] hover:text-[#F3F6F1] flex items-center justify-center cursor-pointer"
                    title="Duplicate (Ctrl+D)"
                  >
                    <Copy className="w-3 h-3" />
                  </button>
                )}
                {onToggleLockLayer && (
                  <button
                    type="button"
                    onClick={() => onToggleLockLayer(sel.id)}
                    className="w-6 h-6 rounded hover:bg-[#1E251E] hover:text-[#F3F6F1] flex items-center justify-center cursor-pointer"
                    title={sel.locked ? 'Unlock' : 'Lock layer'}
                  >
                    {sel.locked ? (
                      <Lock className="w-3 h-3 text-[#F59E0B]" />
                    ) : (
                      <Unlock className="w-3 h-3" />
                    )}
                  </button>
                )}
                {onDeleteLayer && (
                  <button
                    type="button"
                    onClick={() => onDeleteLayer(sel.id)}
                    className="w-6 h-6 rounded hover:bg-[#2A1619] hover:text-[#FCA5A5] flex items-center justify-center cursor-pointer"
                    title="Delete (Del)"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                )}
              </div>
            );
          })()}

        {/* Viewport-aware Floating Mini Toolbar when 2 layers are selected (Clip Mask or Text Pairing) */}
        {selectedLayerIds.length === 2 &&
          !editingTextId &&
          !blurOverlayLayer &&
          !dragReadout &&
          (() => {
            const pairLayers = layers.filter((l) => selectedLayerIds.includes(l.id));
            if (pairLayers.length !== 2) return null;
            const clipPair = getClipMaskPairFromSelection(pairLayers);
            const textPair = pairLayers.filter((l): l is TextLayer => l.type === 'text');
            const isTextPairing = textPair.length === 2;
            const canClip = Boolean(clipPair && onCreateClippingMask);
            if (!canClip && (!isTextPairing || (!onSaveFontPairing && !onGroupSelected))) {
              return null;
            }
            const pos = computeFloatingBarPos(pairLayers);
            if (!pos) return null;
            return (
              <div
                ref={floatingBarRef}
                style={{
                  left: pos.left,
                  top: pos.top,
                  transform: 'translateX(-50%)',
                }}
                onMouseDown={(e) => e.stopPropagation()}
                className="hidden sm:flex absolute z-30 h-8 px-1.5 rounded-lg bg-[#131713]/95 backdrop-blur-md border border-[#2D382B] shadow-[0_12px_32px_rgba(0,0,0,0.65)] items-center gap-1 text-[#CBD5C8]"
              >
                {canClip && clipPair && onCreateClippingMask && (
                  <button
                    type="button"
                    onClick={() => onCreateClippingMask(clipPair.image.id, clipPair.mask.id)}
                    className="h-6 px-2.5 rounded bg-[#84CC16] hover:bg-[#93DB26] text-[#0A0D07] inline-flex items-center gap-1.5 text-[10.5px] font-semibold cursor-pointer whitespace-nowrap transition-colors"
                    title="Clip photo inside selected shape or text (Ctrl+Alt+G)"
                  >
                    <Link2 className="w-3.5 h-3.5" />
                    Clip Mask
                  </button>
                )}
                {isTextPairing && onSaveFontPairing && (
                  <button
                    type="button"
                    onClick={() => onSaveFontPairing([textPair[0], textPair[1]])}
                    className="h-6 px-2 rounded hover:bg-[#84CC16]/15 hover:text-[#A3E635] inline-flex items-center gap-1.5 text-[10.5px] font-medium cursor-pointer whitespace-nowrap transition-colors"
                    title="Save selected 2 text layers as a Font Pairing preset"
                  >
                    <ALargeSmall className="w-3.5 h-3.5 text-[#A3E635]" />
                    Save Pairing
                  </button>
                )}
                {((canClip && (onSaveGraphicPreset || onGroupSelected)) ||
                  (isTextPairing && onSaveFontPairing && (onSaveGraphicPreset || onGroupSelected))) && (
                  <div className="w-px h-4 bg-[#242C24]" />
                )}
                {onSaveGraphicPreset && (
                  <button
                    type="button"
                    onClick={onSaveGraphicPreset}
                    className="h-6 px-2 rounded hover:bg-[#84CC16]/15 hover:text-[#A3E635] inline-flex items-center gap-1 text-[10.5px] font-medium cursor-pointer whitespace-nowrap transition-colors"
                    title="Save selected layers as a reusable Graphic Preset"
                  >
                    Save Graphic
                  </button>
                )}
                {onSaveGraphicPreset && onGroupSelected && (
                  <div className="w-px h-4 bg-[#242C24]" />
                )}
                {onGroupSelected && (
                  <button
                    type="button"
                    onClick={onGroupSelected}
                    className="h-6 px-2 rounded hover:bg-[#1E251E] hover:text-[#F3F6F1] inline-flex items-center gap-1 text-[10.5px] font-medium cursor-pointer whitespace-nowrap transition-colors"
                    title="Group selected layers (Ctrl+G)"
                  >
                    <GroupIcon className="w-3 h-3" />
                    Group
                  </button>
                )}
              </div>
            );
          })()}

        {/* Live Pixel Eyedropper Floating Loupe */}
        {toolMode === 'eyedropper' && eyeLoupe && (
          <div
            className="pointer-events-none fixed z-[140] flex items-center gap-2 px-2 py-1.5 rounded-lg bg-[#101310]/95 border border-[#84CC16]/60 shadow-[0_12px_32px_rgba(0,0,0,0.75)]"
            style={{
              left: Math.min(window.innerWidth - 132, eyeLoupe.clientX + 18),
              top: Math.max(12, eyeLoupe.clientY - 40),
            }}
          >
            <span
              className="w-5 h-5 rounded border border-white/30 shrink-0"
              style={{ backgroundColor: eyeLoupe.hex }}
            />
            <div className="leading-none">
              <div className="text-[11px] font-mono tabular-nums font-semibold text-[#F3F6F1]">
                {eyeLoupe.hex}
              </div>
              <div className="text-[9px] text-[#98A695] mt-0.5">Click to pick</div>
            </div>
          </div>
        )}

        {/* Compact Single-Bar Tool Mode Switcher */}
        {onToolModeChange && (
          <div className="hidden sm:flex absolute bottom-2.5 left-2.5 lg:bottom-4 lg:left-4 z-20 items-center gap-0.5 p-1 rounded-xl bg-[#131713]/92 backdrop-blur-md border border-[#242C24] shadow-xl">
            <div className="relative flex items-center">
              <SelectToolFlyout
                open={selectFlyoutOpen}
                onClose={() => setSelectFlyoutOpen(false)}
                autoSelect={autoSelect}
                onAutoSelectChange={setAutoSelect}
                autoSelectMode={autoSelectMode}
                onAutoSelectModeChange={setAutoSelectMode}
                showTransformControls={showTransformControls}
                onShowTransformControlsChange={setShowTransformControls}
                hasSelection={selectedLayerIds.length > 0}
                canSelectSameFill={(() => {
                  const ref = layers.find((l) => l.id === selectedLayerIds[0]);
                  return Boolean(ref && ref.type !== 'image' && ref.fill && ref.fill !== 'transparent');
                })()}
                canSelectSameFont={(() => {
                  const ref = layers.find((l) => l.id === selectedLayerIds[0]);
                  return Boolean(ref && ref.type === 'text');
                })()}
                onSelectAll={() => {
                  const ids = getSelectableLayers(layers).map((l) => l.id);
                  onSelectLayers(ids);
                  onToast?.(`Selected ${ids.length} layers`);
                }}
                onDeselect={() => onSelectLayers([])}
                onInvertSelection={() => {
                  const ids = getInvertSelectionIds(layers, selectedLayerIds);
                  onSelectLayers(ids);
                  onToast?.(`Inverted selection (${ids.length} layers)`);
                }}
                onSelectSameType={() => {
                  const ref = layers.find((l) => l.id === selectedLayerIds[0]);
                  if (!ref) return;
                  const ids = getSameTypeIds(layers, ref);
                  onSelectLayers(ids);
                  onToast?.(`Selected ${ids.length} ${ref.type} layers`);
                }}
                onSelectSameFill={() => {
                  const ref = layers.find((l) => l.id === selectedLayerIds[0]);
                  if (!ref) return;
                  const ids = getSameFillIds(layers, ref);
                  onSelectLayers(ids);
                  onToast?.(`Selected ${ids.length} matching fill`);
                }}
                onSelectSameFont={() => {
                  const ref = layers.find((l) => l.id === selectedLayerIds[0]);
                  if (!ref) return;
                  const ids = getSameFontIds(layers, ref);
                  onSelectLayers(ids);
                  onToast?.(`Selected ${ids.length} matching font`);
                }}
              />
              {(() => {
                const active = !spacePanning && toolMode === 'select';
                return (
                  <div
                    className={`h-7 rounded-lg inline-flex items-center transition-colors ${
                      active
                        ? 'bg-[#84CC16]/20 text-[#A3E635]'
                        : 'text-[#98A695] hover:text-[#F3F6F1] hover:bg-[#1E251E]'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => {
                        if (toolMode !== 'select') {
                          onToolModeChange('select');
                        } else {
                          setSelectFlyoutOpen((prev) => !prev);
                        }
                      }}
                      onContextMenu={(e) => {
                        e.preventDefault();
                        onToolModeChange('select');
                        setSelectFlyoutOpen(true);
                      }}
                      data-select-flyout-trigger="true"
                      className="h-7 pl-1.5 pr-1 inline-flex items-center gap-1 text-[11px] font-medium cursor-pointer"
                      title="Move & Select tool (V) — click again for options"
                      aria-label="Move tool (V)"
                    >
                      <MousePointer2 className="w-3.5 h-3.5" />
                      <span className="font-mono text-[9.5px] opacity-85">V</span>
                    </button>
                    <button
                      type="button"
                      data-select-flyout-trigger="true"
                      onClick={() => {
                        onToolModeChange('select');
                        setSelectFlyoutOpen((prev) => !prev);
                      }}
                      title="Open Move tool options"
                      aria-label="Open Move tool options"
                      className="h-7 pr-1 pl-0.5 inline-flex items-center opacity-75 hover:opacity-100 cursor-pointer"
                    >
                      <ChevronUp
                        className={`w-3 h-3 transition-transform ${
                          selectFlyoutOpen ? 'rotate-180' : ''
                        }`}
                      />
                    </button>
                  </div>
                );
              })()}
            </div>

            {(
              [
                { mode: 'hand', key: 'H', label: 'Hand / Pan tool (H or hold Space)', Icon: Hand },
                { mode: 'text', key: 'T', label: 'Text tool (T) — click canvas to place text', Icon: Type },
                { mode: 'rect', key: 'R', label: 'Rectangle tool (R) — click or drag (Shift for square)', Icon: Square },
                { mode: 'circle', key: 'O', label: 'Circle tool (O) — click or drag (Shift for circle)', Icon: CircleIcon },
                { mode: 'line', key: 'L', label: 'Line tool (L) — click or drag (Shift snaps 45°)', Icon: Slash },
                { mode: 'pen', key: 'P', label: 'Pen tool (P) — click points, drag to curve', Icon: PenTool },
                { mode: 'eyedropper', key: 'I', label: 'Eyedropper (I) — sample pixel color from canvas', Icon: Pipette },
              ] as const
            ).map(({ mode, key, label, Icon }) => {
              const active = mode === 'hand' ? isPanMode : !spacePanning && toolMode === mode;
              return (
                <button
                  key={mode}
                  type="button"
                  onClick={() => {
                    setSelectFlyoutOpen(false);
                    onToolModeChange(mode);
                  }}
                  className={`h-7 px-1.5 rounded-lg inline-flex items-center gap-1 text-[11px] font-medium transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#84CC16]/20 text-[#A3E635]'
                      : 'text-[#98A695] hover:text-[#F3F6F1] hover:bg-[#1E251E]'
                  }`}
                  title={label}
                  aria-label={label}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span className="font-mono text-[9.5px] opacity-85">{key}</span>
                </button>
              );
            })}
            {(toolMode !== 'select' || spacePanning || !autoSelect) && (
              <span className="pl-2 pr-1.5 text-[10px] text-[#A3E635] border-l border-[#242C24] ml-0.5 whitespace-nowrap">
                {spacePanning || toolMode === 'hand'
                  ? 'Drag to pan'
                  : toolMode === 'select' && !autoSelect
                    ? 'Auto-Select off'
                    : toolMode === 'text'
                      ? 'Click to place text'
                      : toolMode === 'pen'
                        ? 'Click points · Drag to curve'
                        : toolMode === 'eyedropper'
                          ? eyeUnavailable
                            ? 'Cross-origin image blocked'
                            : 'Sample pixel color'
                          : 'Click or drag · Shift snaps'}
              </span>
            )}
          </div>
        )}

        {/* Floating Viewport Quick Bar (anchored cleanly inside visible canvas area) */}
        <div className="absolute bottom-3 right-3 lg:bottom-4 lg:right-4 z-20 flex items-center gap-1 p-1 rounded-xl bg-[#131713]/94 backdrop-blur-md border border-[#242C24] shadow-xl">
          {onToggleSmartSnap && (
            <button
              type="button"
              onClick={onToggleSmartSnap}
              className={`hidden lg:inline-flex p-1.5 rounded-lg transition-colors cursor-pointer ${
                smartSnapEnabled
                  ? 'bg-[#84CC16]/20 text-[#A3E635]'
                  : 'text-[#98A695] hover:text-[#F3F6F1] hover:bg-[#1E251E]'
              }`}
              title={
                smartSnapEnabled
                  ? 'Smart alignment guides ON (Ctrl+; · hold Alt to bypass)'
                  : 'Smart alignment guides OFF (Ctrl+;)'
              }
              aria-label="Toggle smart alignment guides"
            >
              <Magnet className="w-3.5 h-3.5" />
            </button>
          )}
          <button
            type="button"
            onClick={onToggleGrid}
            className={`min-w-[38px] min-h-[38px] lg:min-w-0 lg:min-h-0 p-2 lg:p-1.5 inline-flex items-center justify-center rounded-lg transition-colors cursor-pointer active:scale-[0.95] touch-manipulation ${
              showGrid
                ? 'bg-[#84CC16]/20 text-[#A3E635]'
                : 'text-[#98A695] hover:text-[#F3F6F1] hover:bg-[#1E251E]'
            }`}
            title="Show grid lines"
            aria-label="Toggle grid"
          >
            <Grid3X3 className="w-4 h-4 lg:w-3.5 lg:h-3.5" />
          </button>
          <button
            type="button"
            onClick={onToggleSafeZones}
            className={`min-w-[38px] min-h-[38px] p-2 inline-flex items-center justify-center rounded-lg transition-colors cursor-pointer active:scale-[0.95] touch-manipulation lg:hidden ${
              showSafeZones
                ? 'bg-[#84CC16]/20 text-[#A3E635]'
                : 'text-[#98A695] hover:text-[#F3F6F1] hover:bg-[#1E251E]'
            }`}
            title="Social media safe zones"
            aria-label="Toggle safe zone"
          >
            <Frame className="w-4 h-4" />
          </button>
          <span className="w-px h-5 lg:h-4 bg-[#242C24] mx-0.5" aria-hidden="true" />
          <button
            type="button"
            onClick={() => onZoomChange(Math.max(0.14, Math.round((zoom - 0.1) * 100) / 100))}
            className="min-w-[38px] min-h-[38px] lg:min-w-0 lg:min-h-0 p-2 lg:p-1.5 inline-flex items-center justify-center rounded-lg text-[#98A695] hover:text-[#F3F6F1] hover:bg-[#1E251E] active:scale-[0.95] cursor-pointer touch-manipulation"
            title="Zoom out"
            aria-label="Zoom out"
          >
            <ZoomOut className="w-4 h-4 lg:w-3.5 lg:h-3.5" />
          </button>
          <button
            type="button"
            onClick={onFitZoom}
            className="min-h-[38px] lg:min-h-0 px-2 lg:px-1.5 py-1 rounded-md text-[11px] font-mono tabular-nums text-[#E4EBE1] hover:bg-[#1E251E] active:scale-[0.95] cursor-pointer touch-manipulation"
            title="Fit to screen"
          >
            {Math.round(zoom * 100)}%
          </button>
          <button
            type="button"
            onClick={() => onZoomChange(Math.min(2.5, Math.round((zoom + 0.1) * 100) / 100))}
            className="min-w-[38px] min-h-[38px] lg:min-w-0 lg:min-h-0 p-2 lg:p-1.5 inline-flex items-center justify-center rounded-lg text-[#98A695] hover:text-[#F3F6F1] hover:bg-[#1E251E] active:scale-[0.95] cursor-pointer touch-manipulation"
            title="Zoom in"
            aria-label="Zoom in"
          >
            <ZoomIn className="w-4 h-4 lg:w-3.5 lg:h-3.5" />
          </button>
          <button
            type="button"
            onClick={onFitZoom}
            className="hidden sm:inline-flex min-w-[38px] min-h-[38px] lg:min-w-0 lg:min-h-0 p-2 lg:p-1.5 items-center justify-center rounded-lg text-[#98A695] hover:text-[#F3F6F1] hover:bg-[#1E251E] cursor-pointer"
            title="Fit to screen"
            aria-label="Fit zoom"
          >
            <Maximize className="w-4 h-4 lg:w-3.5 lg:h-3.5" />
          </button>
        </div>
      </div>
    );
  }
);

CanvasStage.displayName = 'CanvasStage';
