import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlignLeft,
  AlignCenter,
  AlignRight,
  Italic,
  Copy,
  Trash2,
  ArrowUpToLine,
  ArrowDownToLine,
  Lock,
  Unlock,
  RotateCcw,
  Maximize,
  FlipHorizontal2,
  FlipVertical2,
  AlignHorizontalJustifyStart,
  AlignHorizontalJustifyCenter,
  AlignHorizontalJustifyEnd,
  AlignVerticalJustifyStart,
  AlignVerticalJustifyCenter,
  AlignVerticalJustifyEnd,
  AlignHorizontalSpaceAround,
  AlignVerticalSpaceAround,
  X,
  Pipette,
  Plus,
  Group,
  Ungroup,
  Palette,
  Layers,
  PanelRightClose,
  Crosshair,
  ScanText,
  Sparkles,
  ChevronDown,
  Type,
  ALargeSmall,
  Spline,
  PaintBucket,
  Box,
  Droplets,
  SlidersHorizontal,
  Move,
  Square,
  Grid3X3,
  Paintbrush,
  ClipboardPaste,
  BookmarkPlus,
  Frame,
  SunMedium,
  Sparkle,
  ArrowUp,
  ArrowDown,
  Eye,
  EyeOff,
  Wallpaper,
  Link2,
  Unlink2,
  RefreshCw,
  PenTool,
  BoxSelect,
  Wand2,
  Scissors,
  Contrast,
  Image as ImageIcon,
} from 'lucide-react';
import type {
  BlendMode,
  BlurMode,
  BlurStackItem,
  BrandKit,
  CanvasConfig,
  CanvasLayer,
  GoogleFontMeta,
  GradientFill,
  GrainEffect,
  GrainTextEffect,
  ImageBlurConfig,
  ImageFrameShape,
  ImageLayer,
  LineEndpointCap,
  ResizeFrameHandleFill,
  ResizeFrameHandleShape,
  SavedTextStyle,
  ShapeLayer,
  StrokeStyle,
  TextEffect3D,
  TextLayer,
  TextWarpStyle,
} from '../types/editor';
import { GRADIENT_PRESETS, QUICK_SWATCHES, SOLID_BACKGROUNDS } from '../lib/presets';
import { GradientEditor } from './GradientEditor';
import { PathfinderControls } from './PathfinderControls';
import { cloneGradientFill, gradientToCss } from '../lib/gradientUtils';
import { isCutoutMaskActive } from '../lib/cutoutMask';
import { PHOTO_FILTER_PRESETS, type AlignAction } from '../lib/layoutUtils';
import {
  createBlurStackItem,
  createDefaultFieldPins,
  getActiveBlurStack,
  getBlurStack,
  isBlurItemActive,
  makeBlurPinId,
  normalizeBlurConfig,
  syncBlurConfigFromStack,
} from '../lib/blurEngine';
import {
  TEXT_EFFECT_PRESETS,
  buildCssTextEffectStyle,
  normalizeTextEffect3D,
} from '../lib/textEffects';
import {
  DEFAULT_GRAIN_EFFECT,
  normalizeGrainEffect,
} from '../lib/grainEffects';
import { normalizeFrostedGlass } from '../lib/frostedGlass';
import {
  getFilterGallerySummary,
} from '../lib/filterGallery';
import {
  DEFAULT_TEXT_TRANSFORM,
  isPerspectiveActive,
  isTextTransformActive,
  normalizeTextTransform,
  TEXT_WARP_PRESETS,
} from '../lib/textTransform';
import {
  canConvertShapeToPath,
  denormalizePathNodes,
  normalizeCanvasPathNodes,
  simplifyVectorPath,
  smoothVectorPath,
} from '../lib/vectorPath';
import {
  getMaxRadialCornerRadius,
  getRadialShapeSpecs,
  resolveRadialShapeConfig,
} from '../lib/radialShape';
import {
  isResizeFrameActive,
  normalizeResizeFrame,
  RESIZE_FRAME_PRESETS,
} from '../lib/resizeFrame';
import {
  findClipMaskTarget,
  isValidClipMaskTarget,
} from '../lib/clippingMask';
import {
  canRunPathfinder,
  type PathfinderOperation,
} from '../lib/pathfinder';
import { VECTOR_ICON_MAP } from '../lib/vectorIcons';
import { GoogleFontPicker } from './GoogleFontPicker';
import { GrainEffectControls } from './GrainEffectControls';
import { IconColorSlotsEditor } from './IconColorSlotsEditor';
import { PatternStyleEditor } from './PatternStyleEditor';
import { buildPatternSvgDataUrl } from '../lib/patterns';
import { LayerStackPanel } from './LayerStackPanel';
import {
  DEFAULT_GRADIENT_FILTER,
  DEFAULT_OPACITY_FADE,
  GRADIENT_FILTER_PRESETS,
  isGradientFilterActive,
  isOpacityFadeActive,
  normalizeGradientFilter,
  normalizeOpacityFade,
  OPACITY_FADE_PRESETS,
} from '../lib/photoGradients';
import {
  formatShadowSummary,
  getNormalizedShadow,
  normalizeHexColor,
  normalizeShadowAngle,
  offsetToPolar,
  polarToOffset,
} from '../lib/shadowUtils';
import { ShadowAngleDial } from './ShadowAngleDial';
import { GlobalShadowAngleControls } from './GlobalShadowAnglePicker';
import { DocumentColorsPanel } from './DocumentColorsPanel';

interface RightInspectorProps {
  canvas: CanvasConfig;
  slideCount: number;
  selectedLayers: CanvasLayer[];
  fonts: GoogleFontMeta[];
  fontsLoading: boolean;
  fontsSource: 'live' | 'fallback';
  brandKit: BrandKit;
  onUpdateCanvas: (patch: Partial<CanvasConfig>) => void;
  onApplyBackgroundToAllSlides: () => void;
  onApplyLayerToAllSlides?: (layerId: string) => void;
  onUpdateLayer: (id: string, patch: Partial<CanvasLayer>) => void;
  onUpdateLayerLive: (id: string, patch: Partial<CanvasLayer>) => void;
  onAlignSelection: (action: AlignAction) => void;
  onDuplicateSelected: () => void;
  onDeleteSelected: () => void;
  onBringToFront: (id: string) => void;
  onSendToBack: (id: string) => void;
  onFitImageToCanvas: (id: string) => void;
  onSetImageAsBackground?: (id: string) => void;
  onCreateClippingMask?: (imageId: string, maskId: string) => void;
  onReleaseClippingMask?: (imageId: string) => void;
  onFitPhotoToMask?: (imageId: string) => void;
  onReplaceImage?: (id: string) => void;
  editingPathLayerId?: string | null;
  onEditPathChange?: (layerId: string | null) => void;
  onConvertShapeToPath?: (layerId: string) => void;
  onPathfinderOp?: (op: PathfinderOperation) => void;
  editingWarpLayerId?: string | null;
  onEditWarpChange?: (layerId: string | null) => void;
  editingFadeLayerId?: string | null;
  onEditFadeChange?: (layerId: string | null) => void;
  editingGradientTarget?: string | null;
  onEditGradientChange?: (target: string | null) => void;
  onEditClipPhoto?: (imageId: string) => void;
  onOpenFilterGallery?: (layerId: string) => void;
  onOpenRemoveBg?: (layerId: string) => void;
  onBatchOpacity: (opacity: number) => void;
  onSaveCustomSwatch: (hex: string) => void;
  onGroupSelected: () => void;
  onUngroupSelected: () => void;
  onOpenBrandKit: () => void;
  blurOverlayActive?: boolean;
  activeBlurPinId?: string | null;
  activeBlurStackItemId?: string | null;
  onToggleBlurOverlay?: (layerId: string | null, stackItemId?: string | null) => void;
  onSelectBlurPin?: (pinId: string | null) => void;
  onFitTextBox?: (layerId: string) => void;
  hasCopiedStyle?: boolean;
  onCopyStyle?: () => void;
  onPasteStyle?: () => void;
  savedTextStyles?: SavedTextStyle[];
  onSaveTextStyle?: (layer: TextLayer) => void;
  onSaveAsEffect?: (layer: TextLayer) => void;
  onSaveFontPairing?: (pair: [TextLayer, TextLayer]) => void;
  onSaveGraphicPreset?: () => void;
  onApplyTextStyle?: (layerId: string, style: SavedTextStyle) => void;
  onDeleteTextStyle?: (styleId: string) => void;
  inspectorTab?: 'canvas' | 'layers';
  onInspectorTabChange?: (tab: 'canvas' | 'layers') => void;
  allLayers?: CanvasLayer[];
  selectedLayerIds?: string[];
  onSelectLayer?: (id: string, additive?: boolean) => void;
  onToggleVisibility?: (id: string) => void;
  onToggleLock?: (id: string) => void;
  onMoveLayer?: (id: string, direction: 'up' | 'down') => void;
  onReorderLayer?: (fromIndex: number, toIndex: number) => void;
  onRenameLayer?: (id: string, name: string) => void;
  onDuplicateLayerById?: (id: string) => void;
  onDeleteLayerById?: (id: string) => void;
  onApplyGlobalShadowAngle?: (angleDeg: number) => void;
  onPreviewGlobalShadowAngle?: (angleDeg: number) => void;
  onReplaceDocumentColor?: (fromHex: string, toHex: string, applyAllSlides: boolean) => void;
  onOpenLayers?: () => void;
  onHidePanel?: () => void;
  mobileMode?: boolean;
  onClose?: () => void;
}

const BLEND_MODES: Array<{ id: BlendMode; label: string }> = [
  { id: 'source-over', label: 'Normal' },
  { id: 'multiply', label: 'Multiply' },
  { id: 'screen', label: 'Screen' },
  { id: 'overlay', label: 'Overlay' },
  { id: 'darken', label: 'Darken' },
  { id: 'lighten', label: 'Lighten' },
  { id: 'soft-light', label: 'Soft Light' },
  { id: 'hard-light', label: 'Hard Light' },
  { id: 'difference', label: 'Difference' },
];

const FRAME_SHAPES: Array<{ id: ImageFrameShape; label: string }> = [
  { id: 'none', label: 'Normal' },
  { id: 'rounded', label: 'Rounded' },
  { id: 'circle', label: 'Circle' },
  { id: 'pill', label: 'Pill' },
  { id: 'arch', label: 'Arch' },
  { id: 'diamond', label: 'Diamond' },
  { id: 'hexagon', label: 'Hexagon' },
];

const DEFAULT_GRADIENT: GradientFill = {
  enabled: false,
  from: '#84CC16',
  to: '#10B981',
  angle: 135,
};

const CURVE_PRESETS: Array<{ label: string; angle: number }> = [
  { label: '-90°', angle: -90 },
  { label: '0°', angle: 0 },
  { label: '90°', angle: 90 },
  { label: '180°', angle: 180 },
  { label: '360°', angle: 360 },
];

const SectionTitle: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <h3 className="text-[11px] font-medium text-[#98A695] mb-2">{children}</h3>
);

interface InspectorAccordionProps {
  title: string;
  icon?: React.ReactNode;
  open: boolean;
  onToggle: () => void;
  active?: boolean;
  summary?: React.ReactNode;
  trailingAction?: React.ReactNode;
  children: React.ReactNode;
}

const InspectorAccordion: React.FC<InspectorAccordionProps> = ({
  title,
  icon,
  open,
  onToggle,
  active = false,
  summary,
  trailingAction,
  children,
}) => (
  <div
    className={`rounded-lg border transition-colors ${
      active
        ? open
          ? 'bg-[#111611] border-[#84CC16]/45'
          : 'bg-[#111611] border-[#84CC16]/35 hover:border-[#84CC16]/55'
        : open
          ? 'bg-[#0E120E] border-[#2C352C]'
          : 'bg-[#0C0F0C] border-[#202720] hover:border-[#2E382E]'
    }`}
  >
    <div
      role="button"
      tabIndex={0}
      onClick={onToggle}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onToggle();
        }
      }}
      className={`w-full h-9 px-2.5 flex items-center justify-between gap-2 select-none cursor-pointer ${
        open ? 'rounded-t-lg' : 'rounded-lg'
      }`}
      aria-expanded={open}
    >
      <div className="flex items-center gap-2 min-w-0">
        {icon && (
          <span
            className={`shrink-0 ${
              active ? 'text-[#A3E635]' : open ? 'text-[#CBD5C8]' : 'text-[#6E7D6C]'
            }`}
          >
            {icon}
          </span>
        )}
        <span
          className={`text-[11px] font-medium truncate ${
            active || open ? 'text-[#F3F6F1]' : 'text-[#B5C1B2]'
          }`}
        >
          {title}
        </span>
      </div>
      <div className="flex items-center gap-1.5 shrink-0">
        {summary && (
          <span className="text-[10px] font-mono tabular-nums text-[#7D8C7B] max-w-[92px] truncate flex items-center gap-1">
            {summary}
          </span>
        )}
        {trailingAction && (
          <div
            className="flex items-center"
            onClick={(e) => e.stopPropagation()}
            onKeyDown={(e) => e.stopPropagation()}
          >
            {trailingAction}
          </div>
        )}
        <ChevronDown
          className={`w-3.5 h-3.5 text-[#6E7D6C] transition-transform duration-150 ${
            open ? 'rotate-180 text-[#A3E635]' : ''
          }`}
        />
      </div>
    </div>
    {open && <div className="px-2.5 pb-2.5 pt-2 border-t border-[#242C24]/70 space-y-2.5">{children}</div>}
  </div>
);

interface OpacityFadeAccordionProps {
  layer: CanvasLayer;
  open: boolean;
  onToggle: () => void;
  onSetOpen: (open: boolean) => void;
  editingFadeLayerId?: string | null;
  onEditFadeChange?: (id: string | null) => void;
  onUpdateLayer: (id: string, patch: Partial<CanvasLayer>) => void;
  onUpdateLayerLive: (id: string, patch: Partial<CanvasLayer>) => void;
}

const OpacityFadeAccordion: React.FC<OpacityFadeAccordionProps> = ({
  layer,
  open,
  onToggle,
  onSetOpen,
  editingFadeLayerId,
  onEditFadeChange,
  onUpdateLayer,
  onUpdateLayerLive,
}) => {
  const fade = normalizeOpacityFade(layer.opacityFade);
  const fadeActive = isOpacityFadeActive(layer.opacityFade);
  const fadeSummary = fadeActive
    ? `${fade.mode === 'radial' ? 'Radial' : 'Linear'}${fade.invert ? ' · Inv' : ''}`
    : 'Off';

  return (
    <InspectorAccordion
      title="Opacity Fade"
      icon={<Contrast className="w-3.5 h-3.5" />}
      open={open}
      onToggle={onToggle}
      active={fadeActive}
      summary={fadeSummary}
      trailingAction={
        <input
          type="checkbox"
          checked={fade.enabled}
          onChange={(e) => {
            const on = e.target.checked;
            onUpdateLayer(layer.id, {
              opacityFade: { ...fade, enabled: on },
            });
            if (on) {
              onSetOpen(true);
            } else if (editingFadeLayerId === layer.id) {
              onEditFadeChange?.(null);
            }
          }}
          className="accent-[#84CC16] cursor-pointer"
          aria-label="Toggle Opacity Fade"
        />
      }
    >
      <div className="space-y-2.5">
        <div className="grid grid-cols-2 gap-1.5">
          {(['linear', 'radial'] as const).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() =>
                onUpdateLayer(layer.id, {
                  opacityFade: {
                    ...fade,
                    enabled: true,
                    mode: m,
                    ...(m === 'radial'
                      ? { startX: 0.5, startY: 0.5, endX: 0.5, endY: 0.04 }
                      : { startX: 0.5, startY: 0.35, endX: 0.5, endY: 1 }),
                  },
                })
              }
              className={`h-7 rounded-md border text-[11px] font-medium capitalize transition-colors cursor-pointer ${
                fade.mode === m
                  ? 'bg-[#84CC16]/20 border-[#84CC16] text-[#A3E635]'
                  : 'bg-[#090B09] border-[#242C24] text-[#CBD5C8] hover:border-[#313B31]'
              }`}
            >
              {m}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-5 gap-1">
          {OPACITY_FADE_PRESETS.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() =>
                onUpdateLayer(layer.id, {
                  opacityFade: { ...fade, ...p.patch, enabled: true },
                })
              }
              className="h-6 rounded bg-[#090B09] border border-[#242C24] hover:border-[#84CC16]/60 text-[9.5px] font-medium text-[#CBD5C8] hover:text-[#F3F6F1] cursor-pointer"
              title={`${p.label} fade`}
            >
              {p.label}
            </button>
          ))}
        </div>

        <div>
          <div className="flex justify-between text-[10px] text-[#637061] mb-1">
            <span>Softness</span>
            <span className="font-mono tabular-nums">{Math.round(fade.softness * 100)}%</span>
          </div>
          <input
            type="range"
            min={0.05}
            max={1}
            step={0.01}
            value={fade.softness}
            onChange={(e) =>
              onUpdateLayerLive(layer.id, {
                opacityFade: {
                  ...fade,
                  enabled: true,
                  softness: Number(e.target.value),
                },
              })
            }
            onMouseUp={() =>
              onUpdateLayer(layer.id, { opacityFade: { ...fade, enabled: true } })
            }
            className="studio-range"
          />
        </div>

        <div className="flex items-center gap-1.5">
          {onEditFadeChange && (
            <button
              type="button"
              disabled={layer.locked}
              onClick={() => {
                if (!fade.enabled) {
                  onUpdateLayer(layer.id, {
                    opacityFade: { ...DEFAULT_OPACITY_FADE, ...fade, enabled: true },
                  });
                }
                onEditFadeChange(editingFadeLayerId === layer.id ? null : layer.id);
              }}
              className={`flex-1 h-7 px-2 rounded-md border text-[10.5px] font-medium cursor-pointer disabled:opacity-40 ${
                editingFadeLayerId === layer.id
                  ? 'bg-[#84CC16] border-[#84CC16] text-[#090B09]'
                  : 'bg-[#1A1F1A] border-[#242C24] hover:border-[#84CC16]/60 text-[#F3F6F1]'
              }`}
            >
              {editingFadeLayerId === layer.id ? 'Done Handles' : 'Edit Handles'}
            </button>
          )}
          <button
            type="button"
            onClick={() =>
              onUpdateLayer(layer.id, {
                opacityFade: { ...fade, enabled: true, invert: !fade.invert },
              })
            }
            className={`h-7 px-2 rounded-md border text-[10.5px] font-medium cursor-pointer ${
              fade.invert
                ? 'bg-[#84CC16]/15 border-[#84CC16]/60 text-[#A3E635]'
                : 'bg-[#090B09] border-[#242C24] text-[#CBD5C8] hover:border-[#313B31]'
            }`}
          >
            Invert
          </button>
          <button
            type="button"
            onClick={() => {
              onUpdateLayer(layer.id, { opacityFade: { ...DEFAULT_OPACITY_FADE } });
              if (editingFadeLayerId === layer.id) onEditFadeChange?.(null);
            }}
            className="h-7 px-2 rounded-md bg-[#090B09] border border-[#242C24] hover:border-[#313B31] text-[#98A695] hover:text-[#F3F6F1] cursor-pointer"
            title="Reset opacity fade"
          >
            <RotateCcw className="w-3 h-3" />
          </button>
        </div>
      </div>
    </InspectorAccordion>
  );
};

const GradientFillEditor: React.FC<{
  solidLabel: string;
  solidValue: string;
  gradient?: GradientFill;
  brandColors?: string[];
  allowNone?: boolean;
  handlesActive?: boolean;
  onToggleHandles?: () => void;
  onSaveSwatch?: (hex: string) => void;
  onSolidChange: (hex: string) => void;
  onGradientChange: (next: GradientFill) => void;
  onNoneChange?: () => void;
  onRestoreSolid?: (hex: string) => void;
}> = ({
  solidLabel,
  solidValue,
  gradient,
  brandColors,
  allowNone = false,
  handlesActive = false,
  onToggleHandles,
  onSaveSwatch,
  onSolidChange,
  onGradientChange,
  onNoneChange,
  onRestoreSolid,
}) => {
  const g = gradient || DEFAULT_GRADIENT;
  const isNone = Boolean(allowNone && !g.enabled && solidValue === 'transparent');
  const lastSolidRef = React.useRef<string>(
    solidValue && solidValue !== 'transparent' ? solidValue : '#F3F6F1'
  );
  React.useEffect(() => {
    if (solidValue && solidValue !== 'transparent' && solidValue.startsWith('#')) {
      lastSolidRef.current = solidValue;
    }
  }, [solidValue]);

  const handleSelectSolid = () => {
    if (isNone && onRestoreSolid) {
      onRestoreSolid(lastSolidRef.current || '#F3F6F1');
    } else if (isNone) {
      onGradientChange({ ...g, enabled: false });
      onSolidChange(lastSolidRef.current || '#F3F6F1');
    } else {
      onGradientChange({ ...g, enabled: false });
    }
  };

  return (
    <div className="space-y-2.5">
      <div className="flex items-center justify-between gap-2">
        <span className="text-[11px] font-medium text-[#98A695] truncate">{solidLabel}</span>
        <div className="flex items-center gap-0.5 p-0.5 rounded-md bg-[#090B09] border border-[#242C24] shrink-0">
          {allowNone && (
            <button
              type="button"
              onClick={() => {
                if (onNoneChange) {
                  onNoneChange();
                } else {
                  onGradientChange({ ...g, enabled: false });
                  onSolidChange('transparent');
                }
              }}
              className={`px-2 py-0.5 text-[10px] rounded transition-colors cursor-pointer ${
                isNone
                  ? 'bg-[#84CC16] text-[#0A0D07] font-semibold'
                  : 'text-[#637061] hover:text-[#CBD5C8]'
              }`}
            >
              None
            </button>
          )}
          <button
            type="button"
            onClick={handleSelectSolid}
            className={`px-2 py-0.5 text-[10px] rounded transition-colors cursor-pointer ${
              !g.enabled && !isNone
                ? 'bg-[#84CC16] text-[#0A0D07] font-semibold'
                : 'text-[#637061] hover:text-[#CBD5C8]'
            }`}
          >
            Solid
          </button>
          <button
            type="button"
            onClick={() => onGradientChange({ ...g, enabled: true })}
            className={`px-2 py-0.5 text-[10px] rounded transition-colors cursor-pointer ${
              g.enabled
                ? 'bg-[#84CC16] text-[#0A0D07] font-semibold'
                : 'text-[#637061] hover:text-[#CBD5C8]'
            }`}
          >
            Gradient
          </button>
        </div>
      </div>

      {isNone ? (
        <div className="rounded-md bg-[#090B09] border border-[#242C24] px-2.5 py-2 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <span className="w-5 h-5 rounded border border-[#313B31] checkerboard-bg shrink-0" />
            <div className="min-w-0">
              <div className="text-[11px] font-medium text-[#E3E9E0]">No Fill</div>
              <div className="text-[9.5px] text-[#637061] truncate">Transparent interior</div>
            </div>
          </div>
          <button
            type="button"
            onClick={handleSelectSolid}
            className="h-6 px-2 rounded bg-[#1A1F1A] hover:bg-[#222922] border border-[#242C24] text-[10px] font-medium text-[#A3E635] shrink-0 cursor-pointer"
          >
            Restore
          </button>
        </div>
      ) : !g.enabled ? (
        <ColorField
          label="Color"
          value={solidValue}
          onChange={onSolidChange}
          brandColors={brandColors}
          onSaveSwatch={onSaveSwatch}
        />
      ) : (
        <GradientEditor
          gradient={g}
          brandColors={brandColors}
          handlesActive={handlesActive}
          onToggleHandles={onToggleHandles}
          onChange={onGradientChange}
          maxPresets={8}
        />
      )}
    </div>
  );
};

const SHADOW_QUICK_ANGLES = [0, 45, 90, 135, 180, 225, 270, 315];

const DropShadowEditor: React.FC<{
  layer: CanvasLayer;
  shadowedLayerCount?: number;
  onApplyGlobalLight?: (angleDeg: number) => void;
  onUpdate: (patch: Partial<CanvasLayer>) => void;
  onUpdateLive: (patch: Partial<CanvasLayer>) => void;
}> = ({ layer, shadowedLayerCount = 0, onApplyGlobalLight, onUpdate, onUpdateLive }) => {
  const cfg = getNormalizedShadow(layer);
  const { enabled, color, blur, spread, offsetX, offsetY, opacity, angle, distance, forStroke } = cfg;
  const [hexDraft, setHexDraft] = useState(color.toUpperCase());
  const lastAngleRef = useRef<number>(angle);

  // Keep local angle sticky when distance drops to 0 so dragging distance back up remembers direction
  if (distance > 0) {
    lastAngleRef.current = angle;
  }
  const activeAngle = distance > 0 ? angle : lastAngleRef.current;

  useEffect(() => {
    setHexDraft(color.toUpperCase());
  }, [color]);

  const accentGlow =
    layer.type !== 'image' &&
    layer.fill &&
    layer.fill !== 'transparent' &&
    layer.fill.startsWith('#') &&
    layer.fill.toLowerCase() !== '#000000' &&
    layer.fill.toLowerCase() !== '#090b09'
      ? layer.fill.toUpperCase()
      : '#84CC16';

  const quickSwatches = Array.from(
    new Set(['#000000', '#0F172A', '#FFFFFF', '#84CC16', accentGlow])
  );

  const hasStroke = layer.type !== 'image' && (layer.strokeWidth ?? 0) > 0;

  const shadowPresets: Array<{
    id: string;
    label: string;
    patch: Partial<CanvasLayer>;
  }> = [
    { id: 'off', label: 'Off', patch: { shadowEnabled: false } },
    {
      id: 'soft',
      label: 'Soft',
      patch: {
        shadowEnabled: true,
        shadowColor: '#000000',
        shadowBlur: 22,
        shadowOffsetX: 0,
        shadowOffsetY: 10,
        shadowOpacity: 0.45,
      },
    },
    {
      id: 'lift',
      label: 'Lift',
      patch: {
        shadowEnabled: true,
        shadowColor: '#000000',
        shadowBlur: 40,
        shadowOffsetX: 0,
        shadowOffsetY: 22,
        shadowOpacity: 0.58,
      },
    },
    {
      id: 'float',
      label: 'Float',
      patch: {
        shadowEnabled: true,
        shadowColor: '#000000',
        shadowBlur: 54,
        shadowOffsetX: 0,
        shadowOffsetY: 32,
        shadowOpacity: 0.36,
      },
    },
    {
      id: 'hard',
      label: 'Hard',
      patch: {
        shadowEnabled: true,
        shadowColor: '#000000',
        shadowBlur: 0,
        shadowOffsetX: 6,
        shadowOffsetY: 6,
        shadowOpacity: 0.95,
      },
    },
    {
      id: 'long',
      label: 'Long',
      patch: {
        shadowEnabled: true,
        shadowColor: '#000000',
        shadowBlur: 6,
        shadowOffsetX: 16,
        shadowOffsetY: 16,
        shadowOpacity: 0.48,
      },
    },
    {
      id: 'glow',
      label: 'Glow',
      patch: {
        shadowEnabled: true,
        shadowColor: accentGlow,
        shadowBlur: 24,
        shadowOffsetX: 0,
        shadowOffsetY: 0,
        shadowOpacity: 0.85,
      },
    },
    {
      id: 'neon',
      label: 'Neon',
      patch: {
        shadowEnabled: true,
        shadowColor: accentGlow,
        shadowBlur: 44,
        shadowOffsetX: 0,
        shadowOffsetY: 0,
        shadowOpacity: 1,
      },
    },
  ];

  const applyPolar = (nextAngle: number, nextDist: number, commit: boolean) => {
    const a = normalizeShadowAngle(nextAngle);
    const d = Math.max(0, Math.min(120, Math.round(nextDist)));
    lastAngleRef.current = a;
    const { shadowOffsetX, shadowOffsetY } = polarToOffset(a, d);
    const patch: Partial<CanvasLayer> = {
      shadowEnabled: true,
      shadowOffsetX,
      shadowOffsetY,
    };
    if (commit) onUpdate(patch);
    else onUpdateLive(patch);
  };

  const commitOffset = () => {
    onUpdate({
      shadowEnabled: true,
      shadowColor: color,
      shadowBlur: blur,
      shadowSpread: spread,
      shadowOffsetX: offsetX,
      shadowOffsetY: offsetY,
      shadowOpacity: opacity,
      shadowForStroke: forStroke,
    });
  };

  const handleHexCommit = () => {
    const normalized = normalizeHexColor(hexDraft, color.toUpperCase());
    setHexDraft(normalized);
    if (normalized !== color.toUpperCase()) {
      onUpdate({ shadowColor: normalized });
    }
  };

  return (
    <div className="space-y-3">
      {/* Presets Grid (4x2) */}
      <div className="grid grid-cols-4 gap-1">
        {shadowPresets.map((p) => {
          const isActive =
            p.id === 'off'
              ? !enabled
              : enabled &&
                p.patch.shadowBlur === blur &&
                p.patch.shadowOffsetX === offsetX &&
                p.patch.shadowOffsetY === offsetY;
          return (
            <button
              key={p.id}
              type="button"
              onClick={() => onUpdate(p.patch)}
              className={`h-6 rounded border text-[10px] font-medium transition-colors cursor-pointer ${
                isActive
                  ? 'bg-[#84CC16]/20 border-[#84CC16] text-[#A3E635]'
                  : 'bg-[#090B09] border-[#242C24] text-[#98A695] hover:text-[#F3F6F1] hover:border-[#313B31]'
              }`}
              title={`Apply ${p.label} shadow preset`}
            >
              {p.label}
            </button>
          );
        })}
      </div>

      {enabled && (
        <div className="space-y-3">
          {/* Interactive Angle Dial + Polar Angle/Distance */}
          <div className="rounded-lg bg-[#0B0E0B] border border-[#222A22] p-2.5 space-y-2.5">
            <div className="flex items-center gap-3">
              <ShadowAngleDial
                angle={activeAngle}
                distance={distance}
                maxDistance={80}
                color={color}
                size={76}
                onChangeLive={(deg) => applyPolar(deg, distance > 0 ? distance : 12, false)}
                onCommit={(deg) => applyPolar(deg, distance > 0 ? distance : 12, true)}
              />

              <div className="flex-1 min-w-0 space-y-2">
                <div>
                  <div className="flex items-center justify-between text-[10px] text-[#7D8C7B] mb-1">
                    <span>Angle</span>
                    <div className="flex items-center gap-0.5 bg-[#090B09] border border-[#242C24] rounded px-1.5 h-5 focus-within:border-[#84CC16]">
                      <input
                        type="number"
                        min={0}
                        max={359}
                        value={activeAngle}
                        onChange={(e) => {
                          const val = Number(e.target.value);
                          if (Number.isFinite(val)) {
                            applyPolar(val, distance > 0 ? distance : 12, true);
                          }
                        }}
                        className="w-8 bg-transparent text-[10px] font-mono tabular-nums text-[#F3F6F1] outline-none text-right [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                      />
                      <span className="text-[9.5px] font-mono text-[#637061]">°</span>
                    </div>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={359}
                    value={activeAngle}
                    onChange={(e) =>
                      applyPolar(Number(e.target.value), distance > 0 ? distance : 12, false)
                    }
                    onMouseUp={() =>
                      applyPolar(activeAngle, distance > 0 ? distance : 12, true)
                    }
                    onTouchEnd={() =>
                      applyPolar(activeAngle, distance > 0 ? distance : 12, true)
                    }
                    className="studio-range"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between text-[10px] text-[#7D8C7B] mb-1">
                    <span>Distance</span>
                    <div className="flex items-center gap-0.5 bg-[#090B09] border border-[#242C24] rounded px-1.5 h-5 focus-within:border-[#84CC16]">
                      <input
                        type="number"
                        min={0}
                        max={120}
                        value={distance}
                        onChange={(e) => {
                          const val = Number(e.target.value);
                          if (Number.isFinite(val)) {
                            applyPolar(activeAngle, val, true);
                          }
                        }}
                        className="w-8 bg-transparent text-[10px] font-mono tabular-nums text-[#F3F6F1] outline-none text-right [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                      />
                      <span className="text-[9.5px] font-mono text-[#637061]">px</span>
                    </div>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={120}
                    value={Math.min(120, distance)}
                    onChange={(e) => applyPolar(activeAngle, Number(e.target.value), false)}
                    onMouseUp={() => applyPolar(activeAngle, distance, true)}
                    onTouchEnd={() => applyPolar(activeAngle, distance, true)}
                    className="studio-range"
                  />
                </div>
              </div>
            </div>

            {/* Quick 8-way compass angles */}
            <div className="grid grid-cols-8 gap-0.5">
              {SHADOW_QUICK_ANGLES.map((a) => {
                const selected = distance > 0 && Math.abs(activeAngle - a) <= 2;
                return (
                  <button
                    key={a}
                    type="button"
                    onClick={() => applyPolar(a, distance > 0 ? distance : 12, true)}
                    className={`h-5 rounded border text-[8.5px] font-mono tabular-nums transition-colors cursor-pointer ${
                      selected
                        ? 'bg-[#84CC16]/20 border-[#84CC16] text-[#A3E635]'
                        : 'bg-[#090B09] border-[#202720] text-[#6E7D6C] hover:text-[#F3F6F1] hover:border-[#313B31]'
                    }`}
                    title={`Set angle to ${a}°`}
                  >
                    {a}°
                  </button>
                );
              })}
            </div>

            {/* Global Light sync action */}
            {onApplyGlobalLight && distance > 0 && shadowedLayerCount > 1 && (
              <button
                type="button"
                onClick={() => onApplyGlobalLight(activeAngle)}
                className="w-full h-6 rounded-md bg-[#161B16] hover:bg-[#1E261E] border border-[#242C24] hover:border-[#84CC16]/50 text-[10px] font-medium text-[#CBD5C8] hover:text-[#A3E635] inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                title="Match the shadow cast angle across all shadowed layers on this slide"
              >
                <SunMedium className="w-3 h-3" />
                Sync {activeAngle}° angle to all ({shadowedLayerCount})
              </button>
            )}
          </div>

          {/* Color picker + editable hex + quick swatches */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] text-[#98A695]">Color</span>
              <div className="flex items-center gap-1.5">
                <div className="flex items-center gap-1.5 h-7 px-2 rounded-md bg-[#090B09] border border-[#242C24] focus-within:border-[#84CC16]">
                  <input
                    type="color"
                    value={color}
                    onChange={(e) => onUpdateLive({ shadowColor: e.target.value })}
                    onBlur={() => onUpdate({ shadowColor: color })}
                    className="w-4 h-4 rounded-sm border-0 bg-transparent cursor-pointer p-0"
                  />
                  <input
                    type="text"
                    value={hexDraft}
                    maxLength={7}
                    onChange={(e) => {
                      const v = e.target.value.toUpperCase();
                      setHexDraft(v);
                      if (/^#[0-9A-F]{6}$/.test(v)) {
                        onUpdateLive({ shadowColor: v });
                      }
                    }}
                    onBlur={handleHexCommit}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') handleHexCommit();
                    }}
                    className="w-16 bg-transparent text-[11px] font-mono text-[#E3E9E0] outline-none uppercase"
                    aria-label="Shadow color hex"
                  />
                </div>
              </div>
            </div>
            <div className="flex items-center gap-1.5">
              {quickSwatches.map((hex) => (
                <button
                  key={hex}
                  type="button"
                  onClick={() => onUpdate({ shadowColor: hex })}
                  style={{ backgroundColor: hex }}
                  title={`Use ${hex}`}
                  className={`w-5 h-5 rounded-md border transition-transform cursor-pointer hover:scale-105 ${
                    color.toUpperCase() === hex
                      ? 'border-[#84CC16] ring-1 ring-[#84CC16]/60'
                      : 'border-white/20'
                  }`}
                />
              ))}
            </div>
          </div>

          {/* Blur, Spread & Opacity */}
          <div className="space-y-2.5">
            <div className="grid grid-cols-2 gap-2">
              <div>
                <div className="flex justify-between text-[10px] text-[#637061] mb-1">
                  <span>Blur</span>
                  <span className="font-mono tabular-nums">{blur}px</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={120}
                  value={Math.min(120, blur)}
                  onChange={(e) => onUpdateLive({ shadowBlur: Number(e.target.value) })}
                  onMouseUp={commitOffset}
                  onTouchEnd={commitOffset}
                  className="studio-range"
                />
              </div>
              <div>
                <div className="flex items-center justify-between text-[10px] text-[#637061] mb-1">
                  <span className="inline-flex items-center gap-1">
                    Spread
                    {spread !== 0 && (
                      <button
                        type="button"
                        onClick={() => onUpdate({ shadowSpread: 0 })}
                        className="text-[#6E7D6C] hover:text-[#A3E635] cursor-pointer"
                        title="Reset spread to 0px"
                      >
                        <RotateCcw className="w-2.5 h-2.5" />
                      </button>
                    )}
                  </span>
                  <div className="flex items-center gap-0.5 bg-[#090B09] border border-[#242C24] rounded px-1 h-4 focus-within:border-[#84CC16]">
                    <input
                      type="number"
                      min={-20}
                      max={40}
                      value={spread}
                      onChange={(e) => {
                        const val = Number(e.target.value);
                        if (Number.isFinite(val)) {
                          const clamped = Math.max(-20, Math.min(40, Math.round(val)));
                          onUpdate({ shadowSpread: clamped });
                        }
                      }}
                      className="w-7 bg-transparent text-[9.5px] font-mono tabular-nums text-[#F3F6F1] outline-none text-right [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                      aria-label="Shadow spread radius"
                    />
                    <span className="text-[9px] font-mono text-[#637061]">px</span>
                  </div>
                </div>
                <input
                  type="range"
                  min={-20}
                  max={40}
                  step={1}
                  value={spread}
                  onChange={(e) => onUpdateLive({ shadowSpread: Number(e.target.value) })}
                  onMouseUp={commitOffset}
                  onTouchEnd={commitOffset}
                  className="studio-range"
                  aria-label="Shadow spread slider"
                />
              </div>
            </div>
            <div>
              <div className="flex justify-between text-[10px] text-[#637061] mb-1">
                <span>Opacity</span>
                <span className="font-mono tabular-nums">{Math.round(opacity * 100)}%</span>
              </div>
              <input
                type="range"
                min={0.05}
                max={1}
                step={0.01}
                value={opacity}
                onChange={(e) => onUpdateLive({ shadowOpacity: Number(e.target.value) })}
                onMouseUp={commitOffset}
                onTouchEnd={commitOffset}
                className="studio-range"
              />
            </div>
          </div>

          {/* Fine Offset X / Y (bidirectionally synced with Angle & Distance) */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-medium text-[#7D8C7B]">Fine Offset</span>
              {(offsetX !== 0 || offsetY !== 0) && (
                <button
                  type="button"
                  onClick={() => onUpdate({ shadowOffsetX: 0, shadowOffsetY: 0 })}
                  className="text-[9.5px] text-[#6E7D6C] hover:text-[#A3E635] inline-flex items-center gap-1 cursor-pointer"
                  title="Center shadow (0, 0)"
                >
                  <RotateCcw className="w-2.5 h-2.5" />
                  Center
                </button>
              )}
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <div className="flex justify-between text-[10px] text-[#637061] mb-1">
                  <span>Offset X</span>
                  <span className="font-mono tabular-nums">{offsetX}px</span>
                </div>
                <input
                  type="range"
                  min={-100}
                  max={100}
                  value={Math.max(-100, Math.min(100, offsetX))}
                  onChange={(e) => {
                    const nextX = Number(e.target.value);
                    const p = offsetToPolar(nextX, offsetY);
                    if (p.distance > 0) lastAngleRef.current = p.angle;
                    onUpdateLive({ shadowOffsetX: nextX });
                  }}
                  onMouseUp={commitOffset}
                  onTouchEnd={commitOffset}
                  className="studio-range"
                />
              </div>
              <div>
                <div className="flex justify-between text-[10px] text-[#637061] mb-1">
                  <span>Offset Y</span>
                  <span className="font-mono tabular-nums">{offsetY}px</span>
                </div>
                <input
                  type="range"
                  min={-100}
                  max={100}
                  value={Math.max(-100, Math.min(100, offsetY))}
                  onChange={(e) => {
                    const nextY = Number(e.target.value);
                    const p = offsetToPolar(offsetX, nextY);
                    if (p.distance > 0) lastAngleRef.current = p.angle;
                    onUpdateLive({ shadowOffsetY: nextY });
                  }}
                  onMouseUp={commitOffset}
                  onTouchEnd={commitOffset}
                  className="studio-range"
                />
              </div>
            </div>
          </div>

          {/* Stroke shadow toggle when layer has border/outline */}
          {hasStroke && (
            <label className="flex items-center justify-between gap-2 rounded-md bg-[#090B09] border border-[#242C24] px-2.5 py-1.5 text-[10.5px] text-[#CBD5C8] cursor-pointer">
              <span>Cast shadow from stroke/outline</span>
              <input
                type="checkbox"
                checked={forStroke}
                onChange={(e) => onUpdate({ shadowForStroke: e.target.checked })}
                className="accent-[#84CC16] cursor-pointer"
              />
            </label>
          )}
        </div>
      )}
    </div>
  );
};

interface BlurStudioSectionProps {
  layer: ImageLayer | TextLayer;
  blurOverlayActive?: boolean;
  activeBlurPinId?: string | null;
  activeBlurStackItemId?: string | null;
  onToggleBlurOverlay?: (layerId: string | null, stackItemId?: string | null) => void;
  onSelectBlurPin?: (pinId: string | null) => void;
  onUpdateLayer: (id: string, patch: Partial<CanvasLayer>) => void;
  onUpdateLayerLive: (id: string, patch: Partial<CanvasLayer>) => void;
  compactTopDivider?: boolean;
  hideHeader?: boolean;
}

const BLUR_MODE_OPTIONS: Array<{ mode: Exclude<BlurMode, 'none'>; label: string }> = [
  { mode: 'gaussian', label: 'Gaussian' },
  { mode: 'field', label: 'Field' },
  { mode: 'motion', label: 'Motion' },
  { mode: 'radial', label: 'Radial' },
  { mode: 'tilt-shift', label: 'Tilt-Shift' },
];

const BLUR_MODE_LABEL: Record<Exclude<BlurMode, 'none'>, string> = {
  gaussian: 'Gaussian',
  field: 'Field',
  motion: 'Motion',
  radial: 'Radial',
  'tilt-shift': 'Tilt-Shift',
};

const formatBlurItemReadout = (item: BlurStackItem): string => {
  if (!item.enabled) return 'Off';
  if (item.mode === 'field') return `${item.pins.length} pins`;
  if (item.mode === 'radial') return `${Math.round(item.amount)}`;
  return `${Math.round(item.amount)}px`;
};

const BlurStudioSection: React.FC<BlurStudioSectionProps> = ({
  layer,
  blurOverlayActive,
  activeBlurPinId,
  activeBlurStackItemId,
  onToggleBlurOverlay,
  onSelectBlurPin,
  onUpdateLayer,
  onUpdateLayerLive,
  compactTopDivider = true,
  hideHeader = false,
}) => {
  const blurCfg = normalizeBlurConfig({ blur: layer.blur, blurConfig: layer.blurConfig });
  const stack = getBlurStack(blurCfg);
  const [expandedId, setExpandedId] = useState<string | null>(
    activeBlurStackItemId || stack[0]?.id || null
  );

  const commitStack = (nextStack: BlurStackItem[], live = false) => {
    const synced = syncBlurConfigFromStack(nextStack);
    const activeGaussian = nextStack.find((it) => it.enabled && it.mode === 'gaussian');
    const patch: Partial<ImageLayer | TextLayer> = {
      blurConfig: synced,
      blur: activeGaussian ? activeGaussian.amount : 0,
    };
    if (live) onUpdateLayerLive(layer.id, patch);
    else onUpdateLayer(layer.id, patch);
  };

  const handleAddPass = (mode: Exclude<BlurMode, 'none'>) => {
    const newItem = createBlurStackItem(mode);
    const nextStack = [...stack, newItem];
    commitStack(nextStack, false);
    setExpandedId(newItem.id);
    if (mode === 'field') {
      onSelectBlurPin?.(newItem.pins[0]?.id || null);
      onToggleBlurOverlay?.(layer.id, newItem.id);
    } else if (mode === 'radial' || mode === 'tilt-shift') {
      onToggleBlurOverlay?.(layer.id, newItem.id);
    }
  };

  const updateItem = (
    itemId: string,
    updater: (item: BlurStackItem) => BlurStackItem,
    live = true
  ) => {
    const nextStack = stack.map((it) => (it.id === itemId ? updater(it) : it));
    commitStack(nextStack, live);
  };

  const handleMoveItem = (index: number, delta: -1 | 1) => {
    const target = index + delta;
    if (target < 0 || target >= stack.length) return;
    const nextStack = [...stack];
    const [moved] = nextStack.splice(index, 1);
    nextStack.splice(target, 0, moved);
    commitStack(nextStack, false);
  };

  const handleRemoveItem = (itemId: string) => {
    const nextStack = stack.filter((it) => it.id !== itemId);
    commitStack(nextStack, false);
    if (expandedId === itemId) setExpandedId(nextStack[0]?.id || null);
    if (activeBlurStackItemId === itemId) {
      onToggleBlurOverlay?.(null, null);
    }
  };

  const effectiveExpandedId =
    expandedId && stack.some((it) => it.id === expandedId)
      ? expandedId
      : activeBlurStackItemId && stack.some((it) => it.id === activeBlurStackItemId)
        ? activeBlurStackItemId
        : stack[0]?.id || null;

  return (
    <div
      className={
        hideHeader
          ? 'space-y-2.5'
          : `${compactTopDivider ? 'pt-2.5 mt-1' : 'pt-3'} border-t border-[#242C24] space-y-2.5`
      }
    >
      {!hideHeader && (
        <div className="flex items-center justify-between">
          <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[#CBD5C8]">
            <Sparkles className="w-3.5 h-3.5 text-[#A3E635]" />
            Blur Stack
          </span>
          {stack.length > 0 && (
            <button
              type="button"
              onClick={() => {
                commitStack([], false);
                onToggleBlurOverlay?.(null, null);
              }}
              className="text-[10px] text-[#98A695] hover:text-[#FCA5A5] cursor-pointer"
            >
              Clear All
            </button>
          )}
        </div>
      )}

      {/* + Add Blur picker */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between text-[10px] text-[#98A695]">
          <span className="inline-flex items-center gap-1 font-medium text-[#CBD5C8]">
            <Plus className="w-3 h-3 text-[#A3E635]" />
            Add Blur
          </span>
          {stack.length > 0 && (
            <span className="font-mono tabular-nums text-[#637061]">
              {stack.filter((it) => isBlurItemActive(it)).length}/{stack.length} active
            </span>
          )}
        </div>
        <div className="grid grid-cols-3 gap-1">
          {BLUR_MODE_OPTIONS.map(({ mode, label }) => (
            <button
              key={mode}
              type="button"
              onClick={() => handleAddPass(mode)}
              className="h-7 px-1.5 rounded-md border bg-[#090B09] border-[#242C24] hover:border-[#84CC16]/70 hover:bg-[#1A1F1A] text-[10px] font-medium text-[#CBD5C8] hover:text-[#A3E635] transition-colors inline-flex items-center justify-center gap-1 cursor-pointer"
            >
              <Plus className="w-2.5 h-2.5 shrink-0 opacity-70" />
              <span className="truncate">{label}</span>
            </button>
          ))}
          {stack.length > 0 && (
            <button
              type="button"
              onClick={() => {
                commitStack([], false);
                onToggleBlurOverlay?.(null, null);
              }}
              className="h-7 px-1.5 rounded-md border bg-[#090B09] border-[#242C24] hover:border-[#EF4444]/60 hover:bg-[#2A1619]/60 text-[10px] font-medium text-[#98A695] hover:text-[#FCA5A5] transition-colors cursor-pointer"
              title="Remove all blur passes"
            >
              Clear All
            </button>
          )}
        </div>
      </div>

      {/* Stacked Blur Passes */}
      {stack.length === 0 ? (
        <div className="rounded-md border border-dashed border-[#242C24] bg-[#090B09]/70 px-3 py-2.5 text-center text-[10px] text-[#637061]">
          No blur passes yet. Click a mode above to add one or stack multiple blurs together.
        </div>
      ) : (
        <div className="space-y-1.5">
          {stack.map((item, idx) => {
            const isExpanded = effectiveExpandedId === item.id;
            const isTargetedOverlay = Boolean(blurOverlayActive && activeBlurStackItemId === item.id);
            const activePin =
              item.pins.find((p) => p.id === activeBlurPinId) || item.pins[0] || null;
            return (
              <div
                key={item.id}
                className={`rounded-md border overflow-hidden transition-colors ${
                  item.enabled
                    ? isTargetedOverlay
                      ? 'bg-[#0C100C] border-[#84CC16]/70'
                      : 'bg-[#090B09] border-[#242C24]'
                    : 'bg-[#090B09]/60 border-[#1E241E] opacity-75'
                }`}
              >
                <div className="flex items-center gap-1 px-2 py-1.5">
                  <button
                    type="button"
                    onClick={() => setExpandedId(isExpanded ? null : item.id)}
                    className="flex-1 min-w-0 flex items-center gap-1.5 text-left cursor-pointer"
                  >
                    <ChevronDown
                      className={`w-3 h-3 shrink-0 text-[#637061] transition-transform ${
                        isExpanded ? 'rotate-0' : '-rotate-90'
                      }`}
                    />
                    <span className="text-[11px] font-medium text-[#F3F6F1] truncate">
                      {BLUR_MODE_LABEL[item.mode]}
                    </span>
                    <span
                      className={`ml-auto text-[10px] font-mono tabular-nums shrink-0 ${
                        item.enabled ? 'text-[#A3E635]' : 'text-[#637061]'
                      }`}
                    >
                      {formatBlurItemReadout(item)}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      updateItem(item.id, (it) => ({ ...it, enabled: !it.enabled }), false)
                    }
                    className="p-1 rounded text-[#98A695] hover:text-[#F3F6F1] hover:bg-[#1A1F1A] cursor-pointer"
                    title={item.enabled ? 'Disable blur pass' : 'Enable blur pass'}
                  >
                    {item.enabled ? <Eye className="w-3 h-3" /> : <EyeOff className="w-3 h-3" />}
                  </button>
                  <button
                    type="button"
                    disabled={idx === 0}
                    onClick={() => handleMoveItem(idx, -1)}
                    className="p-1 rounded text-[#98A695] hover:text-[#F3F6F1] hover:bg-[#1A1F1A] disabled:opacity-25 cursor-pointer"
                    title="Move pass up"
                  >
                    <ArrowUp className="w-3 h-3" />
                  </button>
                  <button
                    type="button"
                    disabled={idx === stack.length - 1}
                    onClick={() => handleMoveItem(idx, 1)}
                    className="p-1 rounded text-[#98A695] hover:text-[#F3F6F1] hover:bg-[#1A1F1A] disabled:opacity-25 cursor-pointer"
                    title="Move pass down"
                  >
                    <ArrowDown className="w-3 h-3" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleRemoveItem(item.id)}
                    className="p-1 rounded text-[#637061] hover:text-[#FCA5A5] hover:bg-[#2A1619]/60 cursor-pointer"
                    title="Delete blur pass"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                </div>

                {isExpanded && (
                  <div className="px-2.5 pb-2.5 pt-2 border-t border-[#1D241D] space-y-2.5">
                    {item.mode === 'gaussian' && (
                      <div>
                        <div className="flex justify-between text-[10px] text-[#98A695] mb-1">
                          <span>Gaussian Radius</span>
                          <span className="font-mono tabular-nums">{Math.round(item.amount)}px</span>
                        </div>
                        <input
                          type="range"
                          min={0}
                          max={50}
                          step={1}
                          value={item.amount}
                          onChange={(e) =>
                            updateItem(item.id, (it) => ({ ...it, amount: Number(e.target.value) }))
                          }
                          className="studio-range"
                        />
                      </div>
                    )}

                    {item.mode === 'field' && (
                      <div className="space-y-2">
                        <div className="grid grid-cols-2 gap-1.5">
                          <button
                            type="button"
                            onClick={() =>
                              onToggleBlurOverlay?.(
                                isTargetedOverlay ? null : layer.id,
                                isTargetedOverlay ? null : item.id
                              )
                            }
                            className={`h-7 px-2 rounded-md border text-[10px] font-medium inline-flex items-center justify-center gap-1 transition-colors cursor-pointer ${
                              isTargetedOverlay
                                ? 'bg-[#84CC16]/20 border-[#84CC16] text-[#A3E635]'
                                : 'bg-[#1A1F1A] border-[#242C24] text-[#CBD5C8] hover:text-[#F3F6F1]'
                            }`}
                          >
                            <Crosshair className="w-3 h-3" />
                            {isTargetedOverlay ? 'Hide Pins' : 'Edit Pins'}
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              const newPin = {
                                id: makeBlurPinId(),
                                nx: 0.5,
                                ny: 0.5,
                                blur: 16,
                                falloff: 0.4,
                              };
                              updateItem(
                                item.id,
                                (it) => ({ ...it, pins: [...it.pins, newPin] }),
                                false
                              );
                              onSelectBlurPin?.(newPin.id);
                              onToggleBlurOverlay?.(layer.id, item.id);
                            }}
                            className="h-7 px-2 rounded-md bg-[#1A1F1A] hover:bg-[#222922] border border-[#242C24] text-[10px] font-medium text-[#CBD5C8] inline-flex items-center justify-center gap-1 cursor-pointer"
                          >
                            <Plus className="w-3 h-3" />
                            Add Pin
                          </button>
                        </div>

                        <div className="space-y-1 max-h-28 overflow-y-auto studio-scroll pr-0.5">
                          {item.pins.map((pin, pIdx) => {
                            const isSel = activePin?.id === pin.id;
                            return (
                              <div
                                key={pin.id}
                                onClick={() => {
                                  onSelectBlurPin?.(pin.id);
                                  onToggleBlurOverlay?.(layer.id, item.id);
                                }}
                                className={`flex items-center justify-between px-2 py-1 rounded-md border text-[10px] cursor-pointer transition-colors ${
                                  isSel
                                    ? 'bg-[#84CC16]/12 border-[#84CC16]/60 text-[#F3F6F1]'
                                    : 'bg-[#101310] border-[#242C24] text-[#98A695] hover:border-[#313B31]'
                                }`}
                              >
                                <span className="inline-flex items-center gap-1.5">
                                  <span
                                    className={`w-2 h-2 rounded-full ${
                                      pin.blur <= 0.5 ? 'bg-[#A3E635]' : 'bg-white/75'
                                    }`}
                                  />
                                  Pin {pIdx + 1}{' '}
                                  <span className="font-mono text-[#637061]">
                                    ({Math.round(pin.nx * 100)}%, {Math.round(pin.ny * 100)}%)
                                  </span>
                                </span>
                                <div className="flex items-center gap-1.5">
                                  <span className="font-mono tabular-nums text-[#A3E635]">
                                    {pin.blur <= 0.5 ? 'Focus' : `${Math.round(pin.blur)}px`}
                                  </span>
                                  {item.pins.length > 1 && (
                                    <button
                                      type="button"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        const nextPins = item.pins.filter((p) => p.id !== pin.id);
                                        updateItem(item.id, (it) => ({ ...it, pins: nextPins }), false);
                                        if (activePin?.id === pin.id) {
                                          onSelectBlurPin?.(nextPins[0]?.id || null);
                                        }
                                      }}
                                      className="text-[#637061] hover:text-[#FCA5A5] cursor-pointer"
                                      title="Delete pin"
                                    >
                                      <X className="w-3 h-3" />
                                    </button>
                                  )}
                                </div>
                              </div>
                            );
                          })}
                        </div>

                        {activePin && (
                          <div className="space-y-2 rounded-md bg-[#101310] border border-[#242C24] p-2">
                            <div>
                              <div className="flex justify-between text-[10px] text-[#98A695] mb-1">
                                <span>Selected Pin Blur</span>
                                <span className="font-mono tabular-nums">
                                  {activePin.blur <= 0.5
                                    ? 'Focus (0px)'
                                    : `${Math.round(activePin.blur)}px`}
                                </span>
                              </div>
                              <input
                                type="range"
                                min={0}
                                max={50}
                                step={1}
                                value={activePin.blur}
                                onChange={(e) => {
                                  const nextPins = item.pins.map((p) =>
                                    p.id === activePin.id
                                      ? { ...p, blur: Number(e.target.value) }
                                      : p
                                  );
                                  updateItem(item.id, (it) => ({ ...it, pins: nextPins }));
                                }}
                                className="studio-range"
                              />
                            </div>
                            <div>
                              <div className="flex justify-between text-[10px] text-[#98A695] mb-1">
                                <span>Area Radius</span>
                                <span className="font-mono tabular-nums">
                                  {Math.round(activePin.falloff * 100)}%
                                </span>
                              </div>
                              <input
                                type="range"
                                min={0.1}
                                max={0.85}
                                step={0.02}
                                value={activePin.falloff}
                                onChange={(e) => {
                                  const nextPins = item.pins.map((p) =>
                                    p.id === activePin.id
                                      ? { ...p, falloff: Number(e.target.value) }
                                      : p
                                  );
                                  updateItem(item.id, (it) => ({ ...it, pins: nextPins }));
                                }}
                                className="studio-range"
                              />
                            </div>
                          </div>
                        )}

                        <button
                          type="button"
                          onClick={() => {
                            const preset = createDefaultFieldPins();
                            updateItem(item.id, (it) => ({ ...it, pins: preset }), false);
                            onSelectBlurPin?.(preset[0].id);
                          }}
                          className="w-full h-7 rounded-md bg-[#101310] hover:bg-[#1A1F1A] border border-[#242C24] text-[10px] text-[#98A695] hover:text-[#F3F6F1] cursor-pointer"
                        >
                          Center Focus Preset
                        </button>
                      </div>
                    )}

                    {item.mode === 'motion' && (
                      <div className="space-y-2">
                        <div>
                          <div className="flex justify-between text-[10px] text-[#98A695] mb-1">
                            <span>Motion Distance</span>
                            <span className="font-mono tabular-nums">{Math.round(item.amount)}px</span>
                          </div>
                          <input
                            type="range"
                            min={0}
                            max={50}
                            step={1}
                            value={item.amount}
                            onChange={(e) =>
                              updateItem(item.id, (it) => ({ ...it, amount: Number(e.target.value) }))
                            }
                            className="studio-range"
                          />
                        </div>
                        <div>
                          <div className="flex justify-between text-[10px] text-[#98A695] mb-1">
                            <span>Motion Angle</span>
                            <span className="font-mono tabular-nums">{Math.round(item.angle)}°</span>
                          </div>
                          <input
                            type="range"
                            min={0}
                            max={360}
                            step={1}
                            value={item.angle}
                            onChange={(e) =>
                              updateItem(item.id, (it) => ({ ...it, angle: Number(e.target.value) }))
                            }
                            className="studio-range"
                          />
                        </div>
                      </div>
                    )}

                    {item.mode === 'radial' && (
                      <div className="space-y-2">
                        <div className="grid grid-cols-2 gap-1 p-0.5 rounded-md bg-[#101310] border border-[#242C24]">
                          {(['zoom', 'spin'] as const).map((st) => (
                            <button
                              key={st}
                              type="button"
                              onClick={() =>
                                updateItem(item.id, (it) => ({ ...it, radialStyle: st }), false)
                              }
                              className={`h-6 rounded text-[10px] capitalize cursor-pointer ${
                                item.radialStyle === st
                                  ? 'bg-[#84CC16] text-[#0A0D07] font-semibold'
                                  : 'text-[#98A695] hover:text-[#F3F6F1]'
                              }`}
                            >
                              {st}
                            </button>
                          ))}
                        </div>
                        <div>
                          <div className="flex justify-between text-[10px] text-[#98A695] mb-1">
                            <span>Radial Strength</span>
                            <span className="font-mono tabular-nums">{Math.round(item.amount)}</span>
                          </div>
                          <input
                            type="range"
                            min={0}
                            max={40}
                            step={1}
                            value={item.amount}
                            onChange={(e) =>
                              updateItem(item.id, (it) => ({ ...it, amount: Number(e.target.value) }))
                            }
                            className="studio-range"
                          />
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            onToggleBlurOverlay?.(
                              isTargetedOverlay ? null : layer.id,
                              isTargetedOverlay ? null : item.id
                            )
                          }
                          className={`w-full h-7 rounded-md border text-[10px] font-medium inline-flex items-center justify-center gap-1 cursor-pointer ${
                            isTargetedOverlay
                              ? 'bg-[#84CC16]/20 border-[#84CC16] text-[#A3E635]'
                              : 'bg-[#1A1F1A] border-[#242C24] text-[#CBD5C8]'
                          }`}
                        >
                          <Crosshair className="w-3 h-3" />
                          {isTargetedOverlay ? 'Hide Center Point' : 'Move Center Point'}
                        </button>
                      </div>
                    )}

                    {item.mode === 'tilt-shift' && (
                      <div className="space-y-2">
                        <div>
                          <div className="flex justify-between text-[10px] text-[#98A695] mb-1">
                            <span>Outer Area Blur</span>
                            <span className="font-mono tabular-nums">{Math.round(item.amount)}px</span>
                          </div>
                          <input
                            type="range"
                            min={0}
                            max={50}
                            step={1}
                            value={item.amount}
                            onChange={(e) =>
                              updateItem(item.id, (it) => ({ ...it, amount: Number(e.target.value) }))
                            }
                            className="studio-range"
                          />
                        </div>
                        <div className="grid grid-cols-2 gap-2">
                          <div>
                            <div className="flex justify-between text-[10px] text-[#637061] mb-1">
                              <span>Focus Pos</span>
                              <span className="font-mono tabular-nums">
                                {Math.round(item.focusPos * 100)}%
                              </span>
                            </div>
                            <input
                              type="range"
                              min={0.05}
                              max={0.95}
                              step={0.01}
                              value={item.focusPos}
                              onChange={(e) =>
                                updateItem(item.id, (it) => ({
                                  ...it,
                                  focusPos: Number(e.target.value),
                                }))
                              }
                              className="studio-range"
                            />
                          </div>
                          <div>
                            <div className="flex justify-between text-[10px] text-[#637061] mb-1">
                              <span>Sharp Width</span>
                              <span className="font-mono tabular-nums">
                                {Math.round(item.focusWidth * 100)}%
                              </span>
                            </div>
                            <input
                              type="range"
                              min={0.05}
                              max={0.75}
                              step={0.01}
                              value={item.focusWidth}
                              onChange={(e) =>
                                updateItem(item.id, (it) => ({
                                  ...it,
                                  focusWidth: Number(e.target.value),
                                }))
                              }
                              className="studio-range"
                            />
                          </div>
                          <div>
                            <div className="flex justify-between text-[10px] text-[#637061] mb-1">
                              <span>Feather</span>
                              <span className="font-mono tabular-nums">
                                {Math.round(item.feather * 100)}%
                              </span>
                            </div>
                            <input
                              type="range"
                              min={0.05}
                              max={0.65}
                              step={0.01}
                              value={item.feather}
                              onChange={(e) =>
                                updateItem(item.id, (it) => ({
                                  ...it,
                                  feather: Number(e.target.value),
                                }))
                              }
                              className="studio-range"
                            />
                          </div>
                          <div>
                            <div className="flex justify-between text-[10px] text-[#637061] mb-1">
                              <span>Angle</span>
                              <span className="font-mono tabular-nums">
                                {Math.round(item.angle)}°
                              </span>
                            </div>
                            <input
                              type="range"
                              min={-90}
                              max={90}
                              step={1}
                              value={item.angle}
                              onChange={(e) =>
                                updateItem(item.id, (it) => ({
                                  ...it,
                                  angle: Number(e.target.value),
                                }))
                              }
                              className="studio-range"
                            />
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            onToggleBlurOverlay?.(
                              isTargetedOverlay ? null : layer.id,
                              isTargetedOverlay ? null : item.id
                            )
                          }
                          className={`w-full h-7 rounded-md border text-[10px] font-medium inline-flex items-center justify-center gap-1 cursor-pointer ${
                            isTargetedOverlay
                              ? 'bg-[#84CC16]/20 border-[#84CC16] text-[#A3E635]'
                              : 'bg-[#1A1F1A] border-[#242C24] text-[#CBD5C8]'
                          }`}
                        >
                          <Crosshair className="w-3 h-3" />
                          {isTargetedOverlay ? 'Hide Band Guide' : 'Show Band Guide'}
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

const NumberField: React.FC<{
  label: string;
  value: number;
  min?: number;
  max?: number;
  step?: number;
  onChange: (val: number) => void;
}> = ({ label, value, min, max, step = 1, onChange }) => (
  <label className="flex items-center justify-between gap-1.5 h-8 px-2.5 rounded-md bg-[#090B09] border border-[#242C24] focus-within:border-[#84CC16]">
    <span className="text-[10px] text-[#637061] shrink-0">{label}</span>
    <input
      type="number"
      min={min}
      max={max}
      step={step}
      value={Number.isFinite(value) ? value : 0}
      onChange={(e) => {
        const parsed = parseFloat(e.target.value);
        if (!Number.isNaN(parsed)) onChange(parsed);
      }}
      className="w-full bg-transparent text-right text-xs font-mono tabular-nums text-[#F3F6F1] outline-none"
    />
  </label>
);

const pickWithEyeDropper = async (onPick: (hex: string) => void) => {
  const EyeDropperCtor = (
    window as unknown as {
      EyeDropper?: new () => { open: () => Promise<{ sRGBHex: string }> };
    }
  ).EyeDropper;
  if (!EyeDropperCtor) return;
  try {
    const eye = new EyeDropperCtor();
    const res = await eye.open();
    if (res?.sRGBHex) onPick(res.sRGBHex);
  } catch {
    // user cancelled
  }
};

const supportsEyeDropper =
  typeof window !== 'undefined' &&
  'EyeDropper' in (window as unknown as Record<string, unknown>);

const ColorField: React.FC<{
  label: string;
  value: string;
  brandColors?: string[];
  onSaveSwatch?: (hex: string) => void;
  onChange: (color: string) => void;
}> = ({ label, value, brandColors, onSaveSwatch, onChange }) => {
  const normalizedHex =
    value.startsWith('#') && (value.length === 7 || value.length === 4)
      ? value.toUpperCase()
      : '#FFFFFF';

  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between gap-2">
        <span className="text-[11px] text-[#98A695]">{label}</span>
        <div className="flex items-center gap-1">
          {supportsEyeDropper && (
            <button
              type="button"
              onClick={() => void pickWithEyeDropper(onChange)}
              className="h-7 w-7 rounded-md bg-[#090B09] border border-[#242C24] hover:border-[#84CC16] flex items-center justify-center text-[#98A695] hover:text-[#A3E635] transition-colors cursor-pointer"
              title="Pick color from screen (Eyedropper)"
              aria-label="Eyedropper"
            >
              <Pipette className="w-3.5 h-3.5" />
            </button>
          )}
          {onSaveSwatch && (
            <button
              type="button"
              onClick={() => onSaveSwatch(normalizedHex)}
              className="h-7 w-7 rounded-md bg-[#090B09] border border-[#242C24] hover:border-[#84CC16] flex items-center justify-center text-[#98A695] hover:text-[#A3E635] transition-colors cursor-pointer"
              title="Save color to Brand Kit"
              aria-label="Save color swatch"
            >
              <Plus className="w-3.5 h-3.5" />
            </button>
          )}
          <label className="flex items-center gap-2 h-7 px-2 rounded-md bg-[#090B09] border border-[#242C24] cursor-pointer">
            <input
              type="color"
              value={value.startsWith('#') && value.length === 7 ? value : '#ffffff'}
              onChange={(e) => onChange(e.target.value)}
              className="w-4 h-4 rounded-sm border-0 bg-transparent cursor-pointer p-0"
            />
            <span className="text-[11px] font-mono text-[#E3E9E0] uppercase">
              {value === 'transparent' ? 'NONE' : value.slice(0, 7)}
            </span>
          </label>
        </div>
      </div>

      {brandColors && brandColors.length > 0 && (
        <div className="space-y-1">
          <span className="text-[10px] text-[#637061]">Brand Kit</span>
          <div className="flex flex-wrap gap-1.5">
            {brandColors.map((swatch) => (
              <button
                key={swatch}
                type="button"
                onClick={() => onChange(swatch)}
                className={`w-5 h-5 rounded border transition-transform hover:scale-105 cursor-pointer ${
                  value.toLowerCase() === swatch.toLowerCase()
                    ? 'border-[#84CC16] ring-1 ring-[#84CC16]'
                    : 'border-white/20'
                }`}
                style={{ backgroundColor: swatch }}
                title={swatch}
              />
            ))}
          </div>
        </div>
      )}

      <div className="grid grid-cols-6 gap-1.5">
        {QUICK_SWATCHES.map((swatch) => (
          <button
            key={swatch}
            type="button"
            onClick={() => onChange(swatch)}
            className={`h-5 rounded border transition-transform hover:scale-105 cursor-pointer ${
              value.toLowerCase() === swatch.toLowerCase()
                ? 'border-[#84CC16] ring-1 ring-[#84CC16]'
                : 'border-white/15'
            }`}
            style={{ backgroundColor: swatch }}
            title={swatch}
          />
        ))}
      </div>
    </div>
  );
};

const AlignToolbar: React.FC<{
  count: number;
  onAlign: (action: AlignAction) => void;
}> = ({ count, onAlign }) => (
  <div className="space-y-1.5">
    <SectionTitle>{count > 1 ? 'Align Selection' : 'Align to Canvas'}</SectionTitle>
    <div className="grid grid-cols-6 gap-1 p-1 rounded-lg bg-[#090B09] border border-[#242C24]">
      {(
        [
          ['left', AlignHorizontalJustifyStart, 'Align Left'],
          ['center-h', AlignHorizontalJustifyCenter, 'Align Center Horizontally'],
          ['right', AlignHorizontalJustifyEnd, 'Align Right'],
          ['top', AlignVerticalJustifyStart, 'Align Top'],
          ['center-v', AlignVerticalJustifyCenter, 'Align Middle Vertically'],
          ['bottom', AlignVerticalJustifyEnd, 'Align Bottom'],
        ] as const
      ).map(([act, Icon, label]) => (
        <button
          key={act}
          type="button"
          onClick={() => onAlign(act)}
          className="h-7 rounded flex items-center justify-center text-[#98A695] hover:text-[#A3E635] hover:bg-[#1A1F1A] transition-colors cursor-pointer"
          title={label}
        >
          <Icon className="w-3.5 h-3.5" />
        </button>
      ))}
    </div>
    {count >= 3 && (
      <div className="grid grid-cols-2 gap-1.5">
        <button
          type="button"
          onClick={() => onAlign('dist-h')}
          className="h-7 rounded-md bg-[#090B09] hover:bg-[#1A1F1A] border border-[#242C24] text-[10px] text-[#CBD5C8] flex items-center justify-center gap-1 cursor-pointer"
        >
          <AlignHorizontalSpaceAround className="w-3.5 h-3.5" />
          Distribute H
        </button>
        <button
          type="button"
          onClick={() => onAlign('dist-v')}
          className="h-7 rounded-md bg-[#090B09] hover:bg-[#1A1F1A] border border-[#242C24] text-[10px] text-[#CBD5C8] flex items-center justify-center gap-1 cursor-pointer"
        >
          <AlignVerticalSpaceAround className="w-3.5 h-3.5" />
          Distribute V
        </button>
      </div>
    )}
  </div>
);

export const RightInspector: React.FC<RightInspectorProps> = ({
  canvas,
  slideCount,
  selectedLayers,
  fonts,
  fontsLoading,
  fontsSource,
  brandKit,
  onUpdateCanvas,
  onApplyBackgroundToAllSlides,
  onApplyLayerToAllSlides,
  onUpdateLayer,
  onUpdateLayerLive,
  onAlignSelection,
  onDuplicateSelected,
  onDeleteSelected,
  onBringToFront,
  onSendToBack,
  onFitImageToCanvas,
  onSetImageAsBackground,
  onCreateClippingMask,
  onReleaseClippingMask,
  onFitPhotoToMask,
  onReplaceImage,
  editingPathLayerId = null,
  onEditPathChange,
  onConvertShapeToPath,
  onPathfinderOp,
  editingWarpLayerId = null,
  onEditWarpChange,
  editingFadeLayerId = null,
  onEditFadeChange,
  editingGradientTarget = null,
  onEditGradientChange,
  onEditClipPhoto,
  onOpenFilterGallery,
  onOpenRemoveBg,
  onBatchOpacity,
  onSaveCustomSwatch,
  onGroupSelected,
  onUngroupSelected,
  onOpenBrandKit,
  blurOverlayActive = false,
  activeBlurPinId = null,
  activeBlurStackItemId = null,
  onToggleBlurOverlay,
  onSelectBlurPin,
  onFitTextBox,
  hasCopiedStyle = false,
  onCopyStyle,
  onPasteStyle,
  savedTextStyles = [],
  onSaveTextStyle,
  onSaveAsEffect,
  onSaveFontPairing,
  onSaveGraphicPreset,
  onApplyTextStyle,
  onDeleteTextStyle,
  inspectorTab = 'canvas',
  onInspectorTabChange,
  allLayers = [],
  selectedLayerIds = [],
  onSelectLayer,
  onToggleVisibility,
  onToggleLock,
  onMoveLayer,
  onReorderLayer,
  onRenameLayer,
  onDuplicateLayerById,
  onDeleteLayerById,
  onApplyGlobalShadowAngle,
  onPreviewGlobalShadowAngle,
  onReplaceDocumentColor,
  onOpenLayers,
  onHidePanel,
  mobileMode = false,
  onClose,
}) => {
  const selectedLayer = selectedLayers.length === 1 ? selectedLayers[0] : null;
  const isMulti = selectedLayers.length > 1;

  // Compact dropdown/accordion state so the right inspector stays scannable with minimal scrolling
  const [openSections, setOpenSections] = useState<Record<string, boolean>>({
    typography: true,
    effect3d: false,
    grain: false,
    blur: false,
    curve: false,
    bgbox: false,
    txtOpacityFade: false,
    imgFrame: true,
    imgTone: false,
    imgAdjust: false,
    imgOpacityFade: false,
    imgGradFilter: false,
    imgGrain: false,
    imgBlur: false,
    shapeFill: true,
    shapeBorder: false,
    shapeGlass: false,
    shapeGrain: false,
    shapeOpacityFade: false,
    shadow: false,
    blendMode: false,
    transform: false,
  });
  const toggleSection = (key: string) =>
    setOpenSections((prev) => ({ ...prev, [key]: !prev[key] }));
  const setSectionOpen = (key: string, open: boolean) =>
    setOpenSections((prev) => ({ ...prev, [key]: open }));

  const activeFontMeta = useMemo(() => {
    if (!selectedLayer || selectedLayer.type !== 'text') return undefined;
    return fonts.find((f) => f.family === selectedLayer.fontFamily);
  }, [fonts, selectedLayer]);

  const availableWeights = useMemo(() => {
    const base = activeFontMeta?.weights;
    if (base && base.length > 0) return base;
    return [300, 400, 500, 600, 700, 800];
  }, [activeFontMeta]);

  const renderCanvasSettings = () => (
    <div className="space-y-5">
      <div>
        <SectionTitle>Canvas Dimensions</SectionTitle>
        <div className="rounded-lg bg-[#1A1F1A] border border-[#242C24] p-3 flex items-center justify-between text-xs">
          <span className="text-[#98A695]">Export Resolution</span>
          <span className="font-mono tabular-nums text-[#F3F6F1]">
            {canvas.width} × {canvas.height} px
          </span>
        </div>
      </div>

      <div className="pt-4 border-t border-[#242C24] space-y-3">
        <div className="flex items-center justify-between">
          <SectionTitle>Background</SectionTitle>
          <div className="flex items-center gap-0.5 p-0.5 rounded-md bg-[#090B09] border border-[#242C24]">
            <button
              type="button"
              onClick={() =>
                onUpdateCanvas({
                  backgroundGradient: { ...canvas.backgroundGradient, enabled: false },
                })
              }
              className={`px-2 py-1 text-[10px] rounded transition-colors cursor-pointer ${
                !canvas.backgroundGradient.enabled
                  ? 'bg-[#84CC16] text-[#0A0D07] font-semibold'
                  : 'text-[#637061] hover:text-[#CBD5C8]'
              }`}
            >
              Solid
            </button>
            <button
              type="button"
              onClick={() =>
                onUpdateCanvas({
                  backgroundGradient: { ...canvas.backgroundGradient, enabled: true },
                })
              }
              className={`px-2 py-1 text-[10px] rounded transition-colors cursor-pointer ${
                canvas.backgroundGradient.enabled
                  ? 'bg-[#84CC16] text-[#0A0D07] font-semibold'
                  : 'text-[#637061] hover:text-[#CBD5C8]'
              }`}
            >
              Gradient
            </button>
          </div>
        </div>

        {!canvas.backgroundGradient.enabled ? (
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2 h-8 px-2.5 rounded-md bg-[#090B09] border border-[#242C24]">
              <span className="text-xs text-[#98A695]">Base Color</span>
              <div className="flex items-center gap-1.5">
                {supportsEyeDropper && (
                  <button
                    type="button"
                    onClick={() =>
                      void pickWithEyeDropper((hex) => onUpdateCanvas({ backgroundColor: hex }))
                    }
                    className="p-1 rounded text-[#98A695] hover:text-[#A3E635] cursor-pointer"
                    title="Eyedropper"
                    aria-label="Canvas background eyedropper"
                  >
                    <Pipette className="w-3.5 h-3.5" />
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => onSaveCustomSwatch(canvas.backgroundColor)}
                  className="p-1 rounded text-[#98A695] hover:text-[#A3E635] cursor-pointer"
                  title="Save color to Brand Kit"
                  aria-label="Save background color"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
                <label className="flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="color"
                    value={canvas.backgroundColor}
                    onChange={(e) => onUpdateCanvas({ backgroundColor: e.target.value })}
                    className="w-4 h-4 bg-transparent border-0 cursor-pointer p-0"
                  />
                  <span className="text-[11px] font-mono text-[#F3F6F1] uppercase">
                    {canvas.backgroundColor}
                  </span>
                </label>
              </div>
            </div>
            {brandKit.colors.length > 0 && (
              <div className="space-y-1">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] text-[#637061]">Brand Kit Colors</span>
                  <button
                    type="button"
                    onClick={onOpenBrandKit}
                    className="text-[10px] text-[#A3E635] hover:underline cursor-pointer"
                  >
                    Manage
                  </button>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {brandKit.colors.map((hex) => (
                    <button
                      key={hex}
                      type="button"
                      onClick={() => onUpdateCanvas({ backgroundColor: hex })}
                      className={`w-6 h-6 rounded border transition-transform hover:scale-105 cursor-pointer ${
                        canvas.backgroundColor.toLowerCase() === hex.toLowerCase()
                          ? 'border-[#84CC16] ring-1 ring-[#84CC16]'
                          : 'border-white/20'
                      }`}
                      style={{ backgroundColor: hex }}
                      title={hex}
                    />
                  ))}
                </div>
              </div>
            )}
            <div className="grid grid-cols-6 gap-1.5">
              {SOLID_BACKGROUNDS.map((hex) => (
                <button
                  key={hex}
                  type="button"
                  onClick={() => onUpdateCanvas({ backgroundColor: hex })}
                  className={`h-7 rounded border transition-transform hover:scale-105 cursor-pointer ${
                    canvas.backgroundColor.toLowerCase() === hex.toLowerCase()
                      ? 'border-[#84CC16] ring-1 ring-[#84CC16]'
                      : 'border-white/15'
                  }`}
                  style={{ backgroundColor: hex }}
                  title={hex}
                />
              ))}
            </div>
          </div>
        ) : (
          <GradientEditor
            gradient={canvas.backgroundGradient}
            brandColors={brandKit.colors}
            handlesActive={editingGradientTarget === 'canvas'}
            onToggleHandles={
              onEditGradientChange
                ? () =>
                    onEditGradientChange(
                      editingGradientTarget === 'canvas' ? null : 'canvas'
                    )
                : undefined
            }
            onChange={(next) => onUpdateCanvas({ backgroundGradient: next })}
            maxPresets={12}
          />
        )}

        {slideCount > 1 && (
          <button
            type="button"
            onClick={onApplyBackgroundToAllSlides}
            className="w-full h-8 rounded-lg bg-[#1A1F1A] hover:bg-[#222922] border border-[#242C24] hover:border-[#84CC16]/50 text-[11px] font-medium text-[#A3E635] flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
          >
            <Layers className="w-3.5 h-3.5" />
            Apply background to all slides ({slideCount})
          </button>
        )}
      </div>

      {onReplaceDocumentColor && (
        <DocumentColorsPanel
          canvas={canvas}
          layers={allLayers}
          brandColors={brandKit.colors}
          slideCount={slideCount}
          onReplaceColor={onReplaceDocumentColor}
        />
      )}

      {onApplyGlobalShadowAngle && (
        <div className="pt-4 border-t border-[#242C24]">
          <GlobalShadowAngleControls
            layers={allLayers}
            onPreviewAngle={onPreviewGlobalShadowAngle ?? onApplyGlobalShadowAngle}
            onCommitAngle={onApplyGlobalShadowAngle}
            compact
          />
        </div>
      )}

      <div className="pt-4 border-t border-[#242C24] text-[11px] text-[#637061] leading-relaxed">
        Hold <span className="text-[#CBD5C8] font-mono">Shift</span> or drag over empty canvas space to select multiple layers.
      </div>
    </div>
  );

  const renderMultiSettings = () => {
    const avgOpacity =
      selectedLayers.reduce((sum, l) => sum + l.opacity, 0) / Math.max(1, selectedLayers.length);

    const anyGrouped = selectedLayers.some((l) => Boolean(l.groupId));

    return (
      <div className="space-y-4">
        <div className="rounded-lg bg-[#1A1F1A] border border-[#242C24] p-3">
          <div className="text-xs font-medium text-[#F3F6F1]">
            {selectedLayers.length} layers selected
          </div>
          <p className="text-[11px] text-[#98A695] mt-0.5">
            Move together on the canvas, group them, or align their positions below.
          </p>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={onGroupSelected}
            className="h-8 rounded-md bg-[#1A1F1A] hover:bg-[#222922] border border-[#242C24] hover:border-[#84CC16]/50 text-[11px] font-medium text-[#A3E635] flex items-center justify-center gap-1.5 cursor-pointer"
            title="Group Layers (Ctrl+G)"
          >
            <Group className="w-3.5 h-3.5" />
            Group
          </button>
          <button
            type="button"
            onClick={onUngroupSelected}
            disabled={!anyGrouped}
            className="h-8 rounded-md bg-[#1A1F1A] hover:bg-[#222922] border border-[#242C24] disabled:opacity-40 text-[11px] font-medium text-[#CBD5C8] flex items-center justify-center gap-1.5 cursor-pointer"
            title="Ungroup (Ctrl+Shift+G)"
          >
            <Ungroup className="w-3.5 h-3.5" />
            Ungroup
          </button>
        </div>

        {canRunPathfinder(selectedLayers) && onPathfinderOp && (
          <PathfinderControls
            selectedCount={selectedLayers.length}
            variant="grid"
            onOp={onPathfinderOp}
          />
        )}

        {onSaveFontPairing &&
          selectedLayers.length === 2 &&
          selectedLayers[0].type === 'text' &&
          selectedLayers[1].type === 'text' && (
            <button
              type="button"
              onClick={() => onSaveFontPairing([selectedLayers[0] as TextLayer, selectedLayers[1] as TextLayer])}
              className="w-full h-8 rounded-md bg-[#84CC16]/15 hover:bg-[#84CC16]/25 border border-[#84CC16]/50 text-[11px] font-semibold text-[#A3E635] flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
              title="Save these 2 text layers as a reusable Font Pairing preset"
            >
              <ALargeSmall className="w-3.5 h-3.5" />
              Save as Font Pairing
            </button>
          )}

        {onSaveGraphicPreset && (
          <button
            type="button"
            onClick={onSaveGraphicPreset}
            className="w-full h-8 rounded-md bg-[#1A1F1A] hover:bg-[#222922] border border-[#84CC16]/45 text-[11px] font-semibold text-[#A3E635] flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
            title="Save selected elements and text as a reusable Graphic Preset"
          >
            <BookmarkPlus className="w-3.5 h-3.5" />
            Save as Graphic Preset
          </button>
        )}

        <AlignToolbar count={selectedLayers.length} onAlign={onAlignSelection} />

        <div className="pt-3 border-t border-[#242C24]">
          <div className="flex justify-between text-[11px] text-[#98A695] mb-1">
            <span>Shared Opacity</span>
            <span className="font-mono tabular-nums">{Math.round(avgOpacity * 100)}%</span>
          </div>
          <input
            type="range"
            min={0.05}
            max={1}
            step={0.01}
            value={avgOpacity}
            onChange={(e) => onBatchOpacity(Number(e.target.value))}
            className="studio-range"
          />
        </div>

        <div className="grid grid-cols-2 gap-2 pt-2 border-t border-[#242C24]">
          <button
            type="button"
            onClick={onDuplicateSelected}
            className="h-8 rounded-md bg-[#1A1F1A] hover:bg-[#222922] border border-[#242C24] text-xs font-medium text-[#F3F6F1] flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Copy className="w-3.5 h-3.5" />
            Duplicate
          </button>
          <button
            type="button"
            onClick={onDeleteSelected}
            className="h-8 rounded-md bg-[#2A1619] hover:bg-[#3B1D22] border border-[#7F1D1D]/60 text-xs font-medium text-[#FCA5A5] flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" />
            Delete All
          </button>
        </div>
      </div>
    );
  };

  const renderTextSettings = (layer: TextLayer) => {
    const curveAngle = layer.curveAngle ?? 0;
    const autoFit = layer.autoFitBox !== false;
    const fx = normalizeTextEffect3D(layer.effect3d);
    const grain = normalizeGrainEffect(layer.grainEffect);
    const blurCfg = normalizeBlurConfig({ blur: layer.blur, blurConfig: layer.blurConfig });

    const updateFx = (patch: Partial<TextEffect3D>, commit = false) => {
      const next: TextEffect3D = {
        ...fx,
        ...patch,
        presetId: patch.presetId ?? 'custom',
      };
      if (commit) {
        onUpdateLayer(layer.id, { effect3d: next });
      } else {
        onUpdateLayerLive(layer.id, { effect3d: next });
      }
    };

    const updateGrain = (patch: Partial<GrainTextEffect>, commit = false) => {
      const next: GrainTextEffect = {
        ...grain,
        ...patch,
      };
      if (commit) onUpdateLayer(layer.id, { grainEffect: next });
      else onUpdateLayerLive(layer.id, { grainEffect: next });
    };

    const angleShortcuts = [
      { label: '→', angle: 0 },
      { label: '↘', angle: 45 },
      { label: '↓', angle: 90 },
      { label: '↙', angle: 135 },
    ];

    const fx3dSummary = fx.enabled
      ? fx.presetId && fx.presetId !== 'custom' && fx.presetId !== 'none'
        ? (TEXT_EFFECT_PRESETS.find((p) => p.id === fx.presetId)?.name ?? '3D')
            .replace(' Block', '')
            .replace(' Sticker', '')
            .replace(' Glow', '')
        : `${fx.depth}px`
      : 'Off';

    const grainSummary = grain.enabled
      ? `${grain.mode === 'halftone' ? 'Half' : grain.mode === 'soft' ? 'Soft' : 'Grain'} ${Math.round(grain.intensity)}%${grain.duotoneEnabled ? ' · Duo' : ''}${grain.invert ? ' · Inv' : ''}`
      : 'Off';

    const textBlurStack = getBlurStack(blurCfg);
    const activeTextBlurs = getActiveBlurStack(blurCfg);
    const blurSummary =
      activeTextBlurs.length === 0
        ? textBlurStack.length > 0
          ? `${textBlurStack.length} off`
          : 'Off'
        : activeTextBlurs.length > 1
          ? `${activeTextBlurs.length} blurs`
          : activeTextBlurs[0].mode === 'field'
            ? `Field · ${activeTextBlurs[0].pins.length}`
            : `${activeTextBlurs[0].mode === 'tilt-shift' ? 'Tilt' : activeTextBlurs[0].mode[0].toUpperCase() + activeTextBlurs[0].mode.slice(1)} ${Math.round(activeTextBlurs[0].amount)}px`;

    const linkedMaskPhotos = allLayers.filter(
      (l): l is ImageLayer => l.type === 'image' && l.clipMaskId === layer.id
    );

    return (
      <div className="space-y-2.5">
        {linkedMaskPhotos.length > 0 && (
          <div className="rounded-lg bg-[#84CC16]/10 border border-[#84CC16]/35 p-2 space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[#A3E635]">
                <Link2 className="w-3.5 h-3.5" />
                Mask Base
              </span>
              <span className="text-[10px] font-mono tabular-nums text-[#CBD5C8]">
                {linkedMaskPhotos.length} photo{linkedMaskPhotos.length > 1 ? 's' : ''}
              </span>
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              {onEditClipPhoto && (
                <button
                  type="button"
                  onClick={() => onEditClipPhoto(linkedMaskPhotos[0].id)}
                  className="h-7 px-2 rounded-md bg-[#84CC16] hover:bg-[#95DD22] text-[#090B09] inline-flex items-center justify-center gap-1 text-[10.5px] font-semibold cursor-pointer"
                >
                  <ImageIcon className="w-3 h-3" />
                  Edit Photo
                </button>
              )}
              {onReleaseClippingMask && (
                <button
                  type="button"
                  onClick={() => onReleaseClippingMask(linkedMaskPhotos[0].id)}
                  className="h-7 px-2 rounded-md bg-[#131713] border border-[#242C24] hover:border-[#FCA5A5]/50 hover:text-[#FCA5A5] text-[#CBD5C8] inline-flex items-center justify-center gap-1 text-[10.5px] font-medium cursor-pointer"
                >
                  <Unlink2 className="w-3 h-3" />
                  Unclip
                </button>
              )}
            </div>
          </div>
        )}
        {onOpenFilterGallery && (
          <button
            type="button"
            onClick={() => onOpenFilterGallery(layer.id)}
            className="w-full h-8 px-2.5 rounded-lg bg-[#090B09] border border-[#242C24] hover:border-[#84CC16]/60 flex items-center justify-between gap-2 text-[11px] transition-colors cursor-pointer"
          >
            <span className="inline-flex items-center gap-1.5 font-medium text-[#CBD5C8]">
              <SlidersHorizontal className="w-3.5 h-3.5 text-[#A3E635]" />
              Filter Gallery
            </span>
            <span className="text-[10px] font-mono tabular-nums text-[#98A695] truncate">
              {getFilterGallerySummary(layer.filterGallery)}
            </span>
          </button>
        )}
        {/* Compact Text Content Box */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-medium text-[#98A695]">Text Content</span>
            <div className="flex items-center gap-1.5">
              <div className="inline-flex rounded bg-[#090B09] border border-[#242C24] p-0.5">
                <button
                  type="button"
                  onClick={() => {
                    if (!autoFit) onFitTextBox?.(layer.id);
                    else onUpdateLayer(layer.id, { autoFitBox: true });
                  }}
                  className={`px-1.5 py-0.5 rounded text-[9px] font-medium transition-colors cursor-pointer ${
                    autoFit
                      ? 'bg-[#84CC16] text-[#0A0D07]'
                      : 'text-[#637061] hover:text-[#F3F6F1]'
                  }`}
                  title="Auto Width: box grows horizontally with text"
                >
                  Auto
                </button>
                <button
                  type="button"
                  onClick={() => onUpdateLayer(layer.id, { autoFitBox: false })}
                  className={`px-1.5 py-0.5 rounded text-[9px] font-medium transition-colors cursor-pointer ${
                    !autoFit
                      ? 'bg-[#84CC16] text-[#0A0D07]'
                      : 'text-[#637061] hover:text-[#F3F6F1]'
                  }`}
                  title="Fixed Width: text wraps at box width"
                >
                  Fixed
                </button>
              </div>
              <button
                type="button"
                onClick={() => onFitTextBox?.(layer.id)}
                className="h-6 px-2 rounded bg-[#1A1F1A] hover:bg-[#222922] border border-[#242C24] hover:border-[#84CC16]/50 text-[10px] font-medium text-[#A3E635] inline-flex items-center gap-1 transition-colors cursor-pointer"
                title="Resize text box tightly around the text"
              >
                <ScanText className="w-3 h-3" />
                Fit
              </button>
            </div>
          </div>
          <textarea
            rows={2}
            value={layer.text}
            onChange={(e) => onUpdateLayerLive(layer.id, { text: e.target.value })}
            className="w-full rounded-lg bg-[#090B09] border border-[#242C24] focus:border-[#84CC16] outline-none px-2.5 py-2 text-xs text-[#F3F6F1] leading-snug resize-y"
          />
          <div className="flex items-center justify-between gap-2 pt-0.5">
            <span className="text-[10px] text-[#637061]">
              {autoFit ? 'Auto width (Enter for new line)' : 'Fixed width (wraps text)'}
            </span>
            <label className="inline-flex items-center gap-1.5 text-[10px] text-[#637061]">
              <span>W</span>
              <input
                type="number"
                min={40}
                max={4000}
                value={Math.round(layer.width)}
                onChange={(e) => {
                  const val = Number(e.target.value);
                  if (!Number.isFinite(val)) return;
                  const nextW = Math.max(40, Math.min(4000, Math.round(val)));
                  onUpdateLayerLive(layer.id, { autoFitBox: false, width: nextW });
                }}
                onBlur={(e) => {
                  const val = Number(e.target.value);
                  if (!Number.isFinite(val)) return;
                  const nextW = Math.max(40, Math.min(4000, Math.round(val)));
                  if (nextW !== Math.round(layer.width)) {
                    onUpdateLayer(layer.id, { autoFitBox: false, width: nextW });
                  }
                }}
                className="w-16 h-6 px-1.5 rounded bg-[#090B09] border border-[#242C24] focus:border-[#84CC16] outline-none text-[10px] font-mono tabular-nums text-[#F3F6F1] text-right"
              />
            </label>
          </div>
        </div>

        {/* Saved Custom Text Styles */}
        {(onSaveTextStyle || onSaveAsEffect || savedTextStyles.length > 0) && (
          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[10px] font-medium text-[#7D8C7B]">Saved Styles</span>
              <div className="flex items-center gap-1">
                {onSaveAsEffect && (
                  <button
                    type="button"
                    onClick={() => onSaveAsEffect(layer)}
                    className="h-5 px-1.5 rounded bg-[#84CC16]/15 hover:bg-[#84CC16]/25 border border-[#84CC16]/45 text-[10px] font-medium text-[#A3E635] inline-flex items-center gap-1 cursor-pointer transition-colors"
                    title="Save current text effects (blur, grain, outline, 3D, shadow) as a reusable Effect preset"
                  >
                    <Sparkles className="w-2.5 h-2.5" />
                    Save as Effect
                  </button>
                )}
                {onSaveTextStyle && (
                  <button
                    type="button"
                    onClick={() => onSaveTextStyle(layer)}
                    className="h-5 px-1.5 rounded bg-[#1A1F1A] hover:bg-[#222922] border border-[#242C24] hover:border-[#84CC16]/50 text-[10px] font-medium text-[#A3E635] inline-flex items-center gap-1 cursor-pointer transition-colors"
                    title="Bookmark current text style"
                  >
                    <BookmarkPlus className="w-2.5 h-2.5" />
                    Save
                  </button>
                )}
              </div>
            </div>
            {savedTextStyles.length > 0 && (
              <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 no-scrollbar-x">
                {savedTextStyles.map((st) => (
                  <div
                    key={st.id}
                    className="group shrink-0 inline-flex items-center rounded-md bg-[#0C0F0C] border border-[#242C24] hover:border-[#84CC16]/60 overflow-hidden"
                  >
                    <button
                      type="button"
                      onClick={() => onApplyTextStyle?.(layer.id, st)}
                      className="h-6 px-2 text-[10px] text-[#E3E9E0] hover:text-[#A3E635] inline-flex items-center gap-1.5 cursor-pointer"
                      title={`Apply ${st.name} (${st.fontFamily})`}
                    >
                      <span
                        className="w-2.5 h-2.5 rounded-sm border border-white/20 shrink-0"
                        style={{
                          background: st.fillGradient?.enabled
                            ? gradientToCss(st.fillGradient)
                            : st.fill,
                        }}
                      />
                      <span className="max-w-[78px] truncate" style={{ fontFamily: `"${st.fontFamily}", sans-serif` }}>
                        {st.name}
                      </span>
                    </button>
                    {onDeleteTextStyle && (
                      <button
                        type="button"
                        onClick={() => onDeleteTextStyle(st.id)}
                        className="h-6 px-1 text-[#637061] hover:text-[#FCA5A5] hover:bg-[#2A1619] cursor-pointer"
                        title="Remove saved style"
                        aria-label={`Remove ${st.name}`}
                      >
                        <X className="w-2.5 h-2.5" />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Collapsible Section Stack */}
        <div className="space-y-1.5">
          {/* Typography Dropdown */}
          <InspectorAccordion
            title="Typography"
            icon={<Type className="w-3.5 h-3.5" />}
            open={Boolean(openSections.typography)}
            onToggle={() => toggleSection('typography')}
            summary={
              <>
                <span
                  className="w-2.5 h-2.5 rounded-sm border border-white/25 inline-block shrink-0"
                  style={{
                    background: layer.fillGradient?.enabled
                      ? gradientToCss(layer.fillGradient)
                      : layer.fill,
                  }}
                />
                {Math.round(layer.fontSize)}px{layer.strokeWidth > 0 ? ` · ${layer.strokeWidth}px` : ''}
              </>
            }
          >
            <div className="flex items-center justify-between">
              <span className="text-[10px] text-[#637061]">Google Fonts</span>
              <button
                type="button"
                onClick={onOpenBrandKit}
                className="inline-flex items-center gap-1 text-[10px] text-[#A3E635] hover:underline cursor-pointer"
              >
                <Palette className="w-3 h-3" />
                Brand Kit
              </button>
            </div>
            {(brandKit.primaryFont || brandKit.secondaryFont) && (
              <div className="grid grid-cols-2 gap-1.5">
                {brandKit.primaryFont && (
                  <button
                    type="button"
                    onClick={() => onUpdateLayer(layer.id, { fontFamily: brandKit.primaryFont })}
                    className={`h-7 px-2 rounded-md border text-[10px] truncate transition-colors cursor-pointer ${
                      layer.fontFamily === brandKit.primaryFont
                        ? 'bg-[#84CC16]/20 border-[#84CC16] text-[#A3E635]'
                        : 'bg-[#090B09] border-[#242C24] text-[#CBD5C8] hover:border-[#313B31]'
                    }`}
                    title={`Primary Font: ${brandKit.primaryFont}`}
                  >
                    {brandKit.primaryFont}
                  </button>
                )}
                {brandKit.secondaryFont && (
                  <button
                    type="button"
                    onClick={() => onUpdateLayer(layer.id, { fontFamily: brandKit.secondaryFont })}
                    className={`h-7 px-2 rounded-md border text-[10px] truncate transition-colors cursor-pointer ${
                      layer.fontFamily === brandKit.secondaryFont
                        ? 'bg-[#84CC16]/20 border-[#84CC16] text-[#A3E635]'
                        : 'bg-[#090B09] border-[#242C24] text-[#CBD5C8] hover:border-[#313B31]'
                    }`}
                    title={`Secondary Font: ${brandKit.secondaryFont}`}
                  >
                    {brandKit.secondaryFont}
                  </button>
                )}
              </div>
            )}
            <GoogleFontPicker
              fonts={fonts}
              loading={fontsLoading}
              source={fontsSource}
              value={layer.fontFamily}
              onChange={(family, meta) => {
                const patch: Partial<TextLayer> = { fontFamily: family };
                if (meta && meta.weights.length > 0 && !meta.weights.includes(layer.fontWeight)) {
                  const nearest = meta.weights.reduce((prev, curr) =>
                    Math.abs(curr - layer.fontWeight) < Math.abs(prev - layer.fontWeight) ? curr : prev
                  );
                  patch.fontWeight = nearest;
                }
                onUpdateLayer(layer.id, patch);
              }}
            />

            <div className="grid grid-cols-2 gap-2">
              <select
                value={layer.fontWeight}
                onChange={(e) => onUpdateLayer(layer.id, { fontWeight: Number(e.target.value) })}
                className="h-8 px-2.5 rounded-md bg-[#090B09] border border-[#242C24] text-xs text-[#F3F6F1] outline-none focus:border-[#84CC16]"
              >
                {availableWeights.map((w) => (
                  <option key={w} value={w} className="bg-[#131713]">
                    {w === 300
                      ? '300 Light'
                      : w === 400
                        ? '400 Regular'
                        : w === 500
                          ? '500 Medium'
                          : w === 600
                            ? '600 SemiBold'
                            : w === 700
                              ? '700 Bold'
                              : w === 800
                                ? '800 ExtraBold'
                                : w === 900
                                  ? '900 Black'
                                  : `${w}`}
                  </option>
                ))}
              </select>
              <NumberField
                label="px"
                value={layer.fontSize}
                min={8}
                max={400}
                onChange={(val) => onUpdateLayer(layer.id, { fontSize: Math.max(8, val) })}
              />
            </div>

            <div className="flex items-center justify-between gap-1">
              <div className="flex items-center gap-0.5 p-0.5 rounded-md bg-[#090B09] border border-[#242C24]">
                {(
                  [
                    ['left', AlignLeft],
                    ['center', AlignCenter],
                    ['right', AlignRight],
                  ] as const
                ).map(([align, Icon]) => (
                  <button
                    key={align}
                    type="button"
                    onClick={() => onUpdateLayer(layer.id, { textAlign: align })}
                    className={`p-1.5 rounded transition-colors cursor-pointer ${
                      layer.textAlign === align
                        ? 'bg-[#84CC16] text-[#0A0D07]'
                        : 'text-[#98A695] hover:text-[#F3F6F1]'
                    }`}
                    title={`Align ${align}`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={() =>
                  onUpdateLayer(layer.id, {
                    fontStyle: layer.fontStyle === 'italic' ? 'normal' : 'italic',
                  })
                }
                className={`h-8 px-2.5 rounded-md border flex items-center justify-center transition-colors cursor-pointer ${
                  layer.fontStyle === 'italic'
                    ? 'bg-[#84CC16]/20 border-[#84CC16] text-[#A3E635]'
                    : 'bg-[#090B09] border-[#242C24] text-[#98A695] hover:text-[#F3F6F1]'
                }`}
                title="Italic"
              >
                <Italic className="w-3.5 h-3.5" />
              </button>

              <div className="flex items-center gap-0.5 p-0.5 rounded-md bg-[#090B09] border border-[#242C24]">
                {(['none', 'uppercase', 'lowercase'] as const).map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => onUpdateLayer(layer.id, { textTransform: t })}
                    className={`px-1.5 py-1 text-[10px] rounded font-mono transition-colors cursor-pointer ${
                      layer.textTransform === t
                        ? 'bg-[#84CC16] text-[#0A0D07] font-semibold'
                        : 'text-[#98A695] hover:text-[#F3F6F1]'
                    }`}
                    title={t}
                  >
                    {t === 'none' ? 'Aa' : t === 'uppercase' ? 'AA' : 'aa'}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <div className="flex justify-between text-[10px] text-[#637061] mb-1">
                  <span>Line Height</span>
                  <span className="font-mono tabular-nums">{layer.lineHeight.toFixed(2)}</span>
                </div>
                <input
                  type="range"
                  min={0.7}
                  max={2.4}
                  step={0.05}
                  value={layer.lineHeight}
                  onChange={(e) => onUpdateLayerLive(layer.id, { lineHeight: Number(e.target.value) })}
                  className="studio-range"
                />
              </div>
              <div>
                <div className="flex justify-between text-[10px] text-[#637061] mb-1">
                  <span>Letter Spacing</span>
                  <span className="font-mono tabular-nums">{layer.letterSpacing}</span>
                </div>
                <input
                  type="range"
                  min={-10}
                  max={40}
                  step={0.5}
                  value={layer.letterSpacing}
                  onChange={(e) =>
                    onUpdateLayerLive(layer.id, { letterSpacing: Number(e.target.value) })
                  }
                  className="studio-range"
                />
              </div>
            </div>

            {/* Color & Gradient (merged into Typography) */}
            <div className="pt-2.5 mt-2 border-t border-[#1E251E] space-y-2">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 text-[10.5px] font-medium text-[#CBD5C8]">
                  <PaintBucket className="w-3 h-3 text-[#A3E635]" />
                  Color &amp; Gradient
                </span>
                <span className="text-[10px] font-mono tabular-nums text-[#7D8C7B]">
                  {layer.fillGradient?.enabled ? 'Grad' : layer.fill.slice(0, 7).toUpperCase()}
                </span>
              </div>
              <GradientFillEditor
                solidLabel="Text Color"
                solidValue={layer.fill}
                gradient={layer.fillGradient}
                brandColors={brandKit.colors}
                handlesActive={editingGradientTarget === layer.id}
                onToggleHandles={
                  onEditGradientChange
                    ? () =>
                        onEditGradientChange(
                          editingGradientTarget === layer.id ? null : layer.id
                        )
                    : undefined
                }
                onSaveSwatch={onSaveCustomSwatch}
                onSolidChange={(fill) => {
                  if (editingGradientTarget === layer.id) onEditGradientChange?.(null);
                  onUpdateLayer(layer.id, { fill });
                }}
                onGradientChange={(fillGradient) => {
                  if (!fillGradient.enabled && editingGradientTarget === layer.id) {
                    onEditGradientChange?.(null);
                  }
                  onUpdateLayerLive(layer.id, { fillGradient });
                }}
              />
            </div>

            {/* Text Outline (merged into Typography) */}
            <div className="pt-2.5 mt-2 border-t border-[#1E251E] space-y-2">
              <label className="flex items-center justify-between cursor-pointer">
                <span className="inline-flex items-center gap-1.5 text-[10.5px] font-medium text-[#CBD5C8]">
                  <Square className="w-3 h-3 text-[#A3E635]" />
                  Text Outline
                </span>
                <div className="flex items-center gap-2">
                  <span className="text-[10px] font-mono tabular-nums text-[#7D8C7B]">
                    {layer.strokeWidth > 0 ? `${layer.strokeWidth}px` : 'Off'}
                  </span>
                  <input
                    type="checkbox"
                    checked={layer.strokeWidth > 0}
                    onChange={(e) => {
                      const on = e.target.checked;
                      onUpdateLayer(layer.id, {
                        strokeWidth: on ? 4 : 0,
                        stroke: layer.stroke || '#000000',
                      });
                    }}
                    className="accent-[#84CC16] cursor-pointer"
                    aria-label="Toggle text outline"
                  />
                </div>
              </label>
              {layer.strokeWidth > 0 && (
                <div className="space-y-2">
                  <label className="flex items-center justify-between h-8 px-2.5 rounded-md bg-[#090B09] border border-[#242C24] cursor-pointer">
                    <span className="text-[11px] text-[#98A695]">Outline Color</span>
                    <div className="flex items-center gap-1.5">
                      <span className="text-[10px] font-mono text-[#7D8C7B] uppercase">
                        {layer.stroke.slice(0, 7)}
                      </span>
                      <input
                        type="color"
                        value={layer.stroke.startsWith('#') ? layer.stroke : '#000000'}
                        onChange={(e) => onUpdateLayerLive(layer.id, { stroke: e.target.value })}
                        className="w-4 h-4 bg-transparent border-0 p-0 cursor-pointer"
                      />
                    </div>
                  </label>
                  <div>
                    <div className="flex justify-between text-[10px] text-[#637061] mb-1">
                      <span>Outline Thickness</span>
                      <span className="font-mono tabular-nums">{layer.strokeWidth}px</span>
                    </div>
                    <input
                      type="range"
                      min={1}
                      max={24}
                      step={0.5}
                      value={layer.strokeWidth}
                      onChange={(e) =>
                        onUpdateLayerLive(layer.id, { strokeWidth: Number(e.target.value) })
                      }
                      className="studio-range"
                    />
                  </div>
                </div>
              )}
            </div>
          </InspectorAccordion>

          {/* 3D & Outline Effects Dropdown */}
          <InspectorAccordion
            title="3D & Outline Effects"
            icon={<Box className="w-3.5 h-3.5" />}
            open={Boolean(openSections.effect3d)}
            onToggle={() => toggleSection('effect3d')}
            active={fx.enabled}
            summary={fx3dSummary}
            trailingAction={
              <input
                type="checkbox"
                checked={fx.enabled}
                onChange={(e) => {
                  const on = e.target.checked;
                  if (on && fx.presetId === 'none') {
                    const def = TEXT_EFFECT_PRESETS[0];
                    onUpdateLayer(layer.id, {
                      fill: def.fill,
                      stroke: def.stroke,
                      strokeWidth: Math.max(layer.strokeWidth, def.strokeWidth),
                      effect3d: { ...def.effect3d },
                    });
                  } else {
                    updateFx({ enabled: on }, true);
                  }
                  if (on) setSectionOpen('effect3d', true);
                }}
                className="accent-[#84CC16] cursor-pointer"
                aria-label="Toggle 3D text effect"
              />
            }
          >
            <div className="grid grid-cols-3 gap-1.5">
              {TEXT_EFFECT_PRESETS.map((preset) => {
                const isActive = fx.enabled && fx.presetId === preset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() =>
                      onUpdateLayer(layer.id, {
                        fill: preset.fill,
                        fillGradient: preset.fillGradient
                          ? cloneGradientFill(preset.fillGradient)
                          : { enabled: false, from: preset.fill, to: preset.fill, angle: 90 },
                        stroke: preset.stroke,
                        strokeWidth: preset.strokeWidth,
                        ...(preset.letterSpacing !== undefined
                          ? { letterSpacing: preset.letterSpacing }
                          : {}),
                        ...(preset.curveAngle !== undefined
                          ? { curveAngle: preset.curveAngle }
                          : {}),
                        ...(preset.grainEffect
                          ? { grainEffect: { ...preset.grainEffect } }
                          : {}),
                        ...(preset.shadow
                          ? {
                              shadowEnabled: preset.shadow.enabled,
                              shadowColor: preset.shadow.color,
                              shadowBlur: preset.shadow.blur,
                              shadowOffsetX: preset.shadow.offsetX,
                              shadowOffsetY: preset.shadow.offsetY,
                              shadowOpacity: preset.shadow.opacity,
                            }
                          : {}),
                        effect3d: { ...preset.effect3d },
                      })
                    }
                    className={`p-1.5 rounded-lg border flex flex-col items-center gap-1 transition-colors cursor-pointer overflow-hidden ${
                      isActive
                        ? 'bg-[#84CC16]/15 border-[#84CC16]'
                        : 'bg-[#090B09] border-[#242C24] hover:border-[#313B31]'
                    }`}
                    title={preset.description}
                  >
                    <span
                      className="text-[11px] font-extrabold leading-tight select-none"
                      style={buildCssTextEffectStyle(
                        preset.fill,
                        preset.stroke,
                        preset.strokeWidth,
                        preset.effect3d,
                        0.22
                      )}
                    >
                      Aa
                    </span>
                    <span className="text-[9px] text-[#CBD5C8] truncate w-full text-center leading-none">
                      {preset.name.replace(' Block', '').replace(' Sticker', '').replace(' Glow', '')}
                    </span>
                  </button>
                );
              })}
            </div>

            {fx.enabled && (
              <div className="space-y-2.5 pt-1">
                <div className="flex items-center justify-between gap-2 px-2 py-1.5 rounded-md bg-[#090B09] border border-[#242C24]">
                  <span className="text-[10px] font-medium text-[#CBD5C8]">
                    Text Outline ({layer.strokeWidth > 0 ? `${layer.strokeWidth}px` : 'None'})
                  </span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateLayer(layer.id, {
                          strokeWidth: layer.strokeWidth > 0 ? 0 : 4,
                          stroke: layer.stroke || '#000000',
                        })
                      }
                      className={`h-5 px-2 rounded text-[9px] font-medium border transition-colors cursor-pointer ${
                        layer.strokeWidth > 0
                          ? 'bg-[#84CC16]/15 border-[#84CC16] text-[#A3E635]'
                          : 'bg-[#131713] border-[#313B31] text-[#98A695] hover:text-[#F3F6F1]'
                      }`}
                    >
                      {layer.strokeWidth > 0 ? 'On' : 'No Outline'}
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateLayer(layer.id, {
                          effect3d: { ...fx, enabled: false, presetId: 'none' },
                        })
                      }
                      className="text-[9px] text-[#7D8C7B] hover:text-[#FCA5A5] cursor-pointer"
                    >
                      Reset
                    </button>
                  </div>
                </div>

                <div>
                  <div className="flex justify-between text-[10px] text-[#637061] mb-1">
                    <span>3D Depth</span>
                    <span className="font-mono tabular-nums text-[#A3E635]">{fx.depth}px</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={60}
                    step={1}
                    value={fx.depth}
                    onChange={(e) => updateFx({ depth: Number(e.target.value) })}
                    onMouseUp={() => onUpdateLayer(layer.id, { effect3d: fx })}
                    onTouchEnd={() => onUpdateLayer(layer.id, { effect3d: fx })}
                    className="studio-range"
                  />
                </div>

                <div className="space-y-1.5">
                  <div className="flex justify-between text-[10px] text-[#637061]">
                    <span>Extrude Angle</span>
                    <span className="font-mono tabular-nums text-[#A3E635]">
                      {Math.round(fx.angle)}°
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={360}
                    step={5}
                    value={Math.round(fx.angle)}
                    onChange={(e) => updateFx({ angle: Number(e.target.value) })}
                    className="studio-range"
                  />
                  <div className="grid grid-cols-4 gap-1">
                    {angleShortcuts.map((s) => {
                      const active = Math.abs(Math.round(fx.angle) - s.angle) < 4;
                      return (
                        <button
                          key={s.angle}
                          type="button"
                          onClick={() => updateFx({ angle: s.angle }, true)}
                          className={`h-6 rounded text-[10px] font-mono border transition-colors cursor-pointer ${
                            active
                              ? 'bg-[#84CC16] border-[#84CC16] text-[#0A0D07] font-bold'
                              : 'bg-[#090B09] border-[#242C24] text-[#98A695] hover:text-[#F3F6F1]'
                          }`}
                        >
                          {s.label} {s.angle}°
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="flex items-center justify-between h-8 px-2.5 rounded-md bg-[#090B09] border border-[#242C24] cursor-pointer">
                    <span className="text-[11px] text-[#98A695]">3D Side Color</span>
                    <input
                      type="color"
                      value={fx.extrudeColor.startsWith('#') ? fx.extrudeColor : '#84CC16'}
                      onChange={(e) => updateFx({ extrudeColor: e.target.value })}
                      className="w-4 h-4 bg-transparent border-0 p-0 cursor-pointer"
                    />
                  </label>
                  <div className="flex items-center justify-between gap-2">
                    <label className="inline-flex items-center gap-1.5 text-[10px] text-[#98A695] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={Boolean(fx.extrudeEndColor)}
                        onChange={(e) =>
                          updateFx(
                            { extrudeEndColor: e.target.checked ? '#111827' : '' },
                            true
                          )
                        }
                        className="accent-[#84CC16] cursor-pointer"
                      />
                      3D end gradient
                    </label>
                    {fx.extrudeEndColor && (
                      <input
                        type="color"
                        value={fx.extrudeEndColor.startsWith('#') ? fx.extrudeEndColor : '#111827'}
                        onChange={(e) => updateFx({ extrudeEndColor: e.target.value })}
                        className="w-5 h-5 bg-transparent border-0 p-0 cursor-pointer"
                      />
                    )}
                  </div>
                </div>

                <div className="pt-2 border-t border-[#242C24]/70 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-medium text-[#CBD5C8]">Outer Outline</span>
                    <input
                      type="checkbox"
                      checked={fx.outerStrokeWidth > 0}
                      onChange={(e) =>
                        updateFx({ outerStrokeWidth: e.target.checked ? 8 : 0 }, true)
                      }
                      className="accent-[#84CC16] cursor-pointer"
                    />
                  </div>
                  {fx.outerStrokeWidth > 0 && (
                    <div className="space-y-2">
                      <label className="flex items-center justify-between h-8 px-2.5 rounded-md bg-[#090B09] border border-[#242C24] cursor-pointer">
                        <span className="text-[11px] text-[#98A695]">Outer Color</span>
                        <input
                          type="color"
                          value={
                            fx.outerStrokeColor.startsWith('#')
                              ? fx.outerStrokeColor
                              : '#000000'
                          }
                          onChange={(e) => updateFx({ outerStrokeColor: e.target.value })}
                          className="w-4 h-4 bg-transparent border-0 p-0 cursor-pointer"
                        />
                      </label>
                      <div>
                        <div className="flex justify-between text-[10px] text-[#637061] mb-1">
                          <span>Outer Thickness</span>
                          <span className="font-mono tabular-nums">{fx.outerStrokeWidth}px</span>
                        </div>
                        <input
                          type="range"
                          min={1}
                          max={32}
                          step={1}
                          value={fx.outerStrokeWidth}
                          onChange={(e) =>
                            updateFx({ outerStrokeWidth: Number(e.target.value) })
                          }
                          className="studio-range"
                        />
                      </div>
                    </div>
                  )}
                </div>

                <div className="pt-2 border-t border-[#242C24]/70 space-y-2">
                  <label className="flex items-center justify-between text-[11px] text-[#CBD5C8] cursor-pointer">
                    <span>Hollow Text</span>
                    <input
                      type="checkbox"
                      checked={fx.hollow}
                      onChange={(e) => updateFx({ hollow: e.target.checked }, true)}
                      className="accent-[#84CC16] cursor-pointer"
                    />
                  </label>
                  {fx.hollow && layer.strokeWidth <= 0 && fx.outerStrokeWidth <= 0 && (
                    <p className="text-[10px] text-amber-300/90 leading-snug">
                      Enable Text Outline or Outer Outline so hollow lettering stays visible.
                    </p>
                  )}
                  <label className="flex items-center justify-between text-[11px] text-[#CBD5C8] cursor-pointer">
                    <span>Neon Glow</span>
                    <input
                      type="checkbox"
                      checked={fx.neonEnabled}
                      onChange={(e) => updateFx({ neonEnabled: e.target.checked }, true)}
                      className="accent-[#84CC16] cursor-pointer"
                    />
                  </label>
                  {fx.neonEnabled && (
                    <div className="space-y-2">
                      <label className="flex items-center justify-between h-8 px-2.5 rounded-md bg-[#090B09] border border-[#242C24] cursor-pointer">
                        <span className="text-[11px] text-[#98A695]">Neon Color</span>
                        <input
                          type="color"
                          value={fx.neonColor.startsWith('#') ? fx.neonColor : '#22D3EE'}
                          onChange={(e) => updateFx({ neonColor: e.target.value })}
                          className="w-4 h-4 bg-transparent border-0 p-0 cursor-pointer"
                        />
                      </label>
                      <div>
                        <div className="flex justify-between text-[10px] text-[#637061] mb-1">
                          <span>Glow Radius</span>
                          <span className="font-mono tabular-nums">{fx.neonBlur}px</span>
                        </div>
                        <input
                          type="range"
                          min={4}
                          max={60}
                          step={2}
                          value={fx.neonBlur}
                          onChange={(e) => updateFx({ neonBlur: Number(e.target.value) })}
                          className="studio-range"
                        />
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}
          </InspectorAccordion>

          {/* Grain / Halftone / Duotone Effect Dropdown */}
          <InspectorAccordion
            title="Grain & Halftone"
            icon={<Grid3X3 className="w-3.5 h-3.5" />}
            open={Boolean(openSections.grain)}
            onToggle={() => toggleSection('grain')}
            active={grain.enabled}
            summary={grainSummary}
            trailingAction={
              <input
                type="checkbox"
                checked={grain.enabled}
                onChange={(e) => {
                  const on = e.target.checked;
                  updateGrain({ enabled: on }, true);
                  if (on) setSectionOpen('grain', true);
                }}
                className="accent-[#84CC16] cursor-pointer"
                aria-label="Toggle Grain & Halftone effect"
              />
            }
          >
            <GrainEffectControls
              value={grain}
              onChange={(next, commit) => {
                if (commit) onUpdateLayer(layer.id, { grainEffect: next });
                else onUpdateLayerLive(layer.id, { grainEffect: next });
              }}
              showFieldBlurButton
              isFieldBlurActive={textBlurStack.some((it) => it.enabled && it.mode === 'field')}
              onOpenFieldBlur={() => {
                const existing = textBlurStack.find((it) => it.mode === 'field');
                if (existing) {
                  const nextStack = existing.enabled
                    ? textBlurStack
                    : textBlurStack.map((it) =>
                        it.id === existing.id ? { ...it, enabled: true } : it
                      );
                  if (!existing.enabled) {
                    onUpdateLayer(layer.id, {
                      blurConfig: syncBlurConfigFromStack(nextStack),
                    });
                  }
                  onSelectBlurPin?.(existing.pins[0]?.id || null);
                  onToggleBlurOverlay?.(layer.id, existing.id);
                } else {
                  const created = createBlurStackItem('field');
                  onUpdateLayer(layer.id, {
                    blurConfig: syncBlurConfigFromStack([...textBlurStack, created]),
                  });
                  onSelectBlurPin?.(created.pins[0]?.id || null);
                  onToggleBlurOverlay?.(layer.id, created.id);
                }
                setSectionOpen('blur', true);
              }}
            />
          </InspectorAccordion>

          {/* Blur Studio Dropdown */}
          <InspectorAccordion
            title="Blur Studio"
            icon={<Droplets className="w-3.5 h-3.5" />}
            open={Boolean(openSections.blur)}
            onToggle={() => toggleSection('blur')}
            active={activeTextBlurs.length > 0}
            summary={blurSummary}
          >
            <BlurStudioSection
              layer={layer}
              blurOverlayActive={blurOverlayActive}
              activeBlurPinId={activeBlurPinId}
              activeBlurStackItemId={activeBlurStackItemId}
              onToggleBlurOverlay={onToggleBlurOverlay}
              onSelectBlurPin={onSelectBlurPin}
              onUpdateLayer={onUpdateLayer}
              onUpdateLayerLive={onUpdateLayerLive}
              hideHeader
            />
          </InspectorAccordion>

          <OpacityFadeAccordion
            layer={layer}
            open={Boolean(openSections.txtOpacityFade)}
            onToggle={() => toggleSection('txtOpacityFade')}
            onSetOpen={(o) => setSectionOpen('txtOpacityFade', o)}
            editingFadeLayerId={editingFadeLayerId}
            onEditFadeChange={onEditFadeChange}
            onUpdateLayer={onUpdateLayer}
            onUpdateLayerLive={onUpdateLayerLive}
          />

          {/* Curved Text Dropdown */}
          <InspectorAccordion
            title="Curved Text"
            icon={<Spline className="w-3.5 h-3.5" />}
            open={Boolean(openSections.curve)}
            onToggle={() => toggleSection('curve')}
            active={Math.abs(curveAngle) >= 2}
            summary={curveAngle > 0 ? `+${curveAngle}°` : `${curveAngle}°`}
          >
            <div className="space-y-1">
              <div className="flex items-center justify-between text-[10px] text-[#98A695]">
                <span>Bend Angle</span>
                <span className="font-mono tabular-nums text-[#CBD5C8]">
                  {curveAngle > 0 ? `+${curveAngle}°` : `${curveAngle}°`}
                </span>
              </div>
              <input
                type="range"
                min={-360}
                max={360}
                step={5}
                value={curveAngle}
                onChange={(e) => onUpdateLayerLive(layer.id, { curveAngle: Number(e.target.value) })}
                className="studio-range"
              />
            </div>
            <div className="grid grid-cols-5 gap-1">
              {CURVE_PRESETS.map((preset) => {
                const isActive = Math.abs(curveAngle - preset.angle) < 3;
                return (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() => onUpdateLayer(layer.id, { curveAngle: preset.angle })}
                    className={`h-7 rounded text-[10px] font-mono tabular-nums transition-colors cursor-pointer ${
                      isActive
                        ? 'bg-[#84CC16] text-[#0A0D07] font-semibold'
                        : 'bg-[#090B09] border border-[#242C24] text-[#98A695] hover:text-[#F3F6F1]'
                    }`}
                  >
                    {preset.label}
                  </button>
                );
              })}
            </div>
            {Math.abs(curveAngle) >= 2 && (
              <div className="space-y-2.5 pt-2 border-t border-[#242C24]">
                <div className="space-y-1">
                  <div className="flex items-center justify-between text-[10px] text-[#98A695]">
                    <span>Arc Radius</span>
                    <div className="inline-flex items-center gap-1.5">
                      <span className="font-mono tabular-nums text-[#CBD5C8]">
                        {layer.curveRadius && layer.curveRadius > 10
                          ? `${Math.round(layer.curveRadius)}px`
                          : 'Auto'}
                      </span>
                      {layer.curveRadius && layer.curveRadius > 10 && (
                        <button
                          type="button"
                          onClick={() => onUpdateLayer(layer.id, { curveRadius: undefined })}
                          className="text-[9.5px] text-[#A3E635] hover:underline cursor-pointer"
                        >
                          Auto
                        </button>
                      )}
                    </div>
                  </div>
                  <input
                    type="range"
                    min={Math.max(24, Math.round(layer.fontSize * 0.9))}
                    max={900}
                    step={2}
                    value={
                      layer.curveRadius && layer.curveRadius > 10
                        ? Math.round(layer.curveRadius)
                        : Math.max(40, Math.round(layer.width / 2))
                    }
                    onChange={(e) =>
                      onUpdateLayerLive(layer.id, { curveRadius: Number(e.target.value) })
                    }
                    className="studio-range"
                  />
                </div>
                <div className="space-y-1">
                  <div className="flex items-center justify-between text-[10px] text-[#98A695]">
                    <span>Arc Offset</span>
                    <span className="font-mono tabular-nums text-[#CBD5C8]">
                      {(layer.curveOffset ?? 0) > 0
                        ? `+${layer.curveOffset ?? 0}%`
                        : `${layer.curveOffset ?? 0}%`}
                    </span>
                  </div>
                  <input
                    type="range"
                    min={-100}
                    max={100}
                    step={1}
                    value={layer.curveOffset ?? 0}
                    onChange={(e) =>
                      onUpdateLayerLive(layer.id, { curveOffset: Number(e.target.value) })
                    }
                    className="studio-range"
                  />
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={() => onUpdateLayer(layer.id, { curveFlip: !layer.curveFlip })}
                    className={`h-7 rounded-md border text-[10.5px] font-medium transition-colors cursor-pointer ${
                      layer.curveFlip
                        ? 'border-[#84CC16] bg-[#84CC16]/15 text-[#A3E635]'
                        : 'border-[#242C24] bg-[#090B09] text-[#CBD5C8] hover:text-[#F3F6F1]'
                    }`}
                  >
                    {layer.curveFlip ? 'Side: Inner' : 'Side: Outer'}
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateLayer(layer.id, {
                        curveAngle: 0,
                        curveRadius: undefined,
                        curveOffset: 0,
                        curveFlip: false,
                      })
                    }
                    className="h-7 rounded-md border border-[#242C24] bg-[#090B09] text-[#98A695] hover:text-[#F3F6F1] text-[10.5px] font-medium transition-colors cursor-pointer"
                  >
                    Reset Curve
                  </button>
                </div>
              </div>
            )}
            <p className="text-[10px] text-[#637061] leading-snug">
              Drag the arc handles on canvas to adjust radius, offset, and flip side.
            </p>
          </InspectorAccordion>

          {/* Text Transform: Warp, Perspective & Skew */}
          {(() => {
            const tx = normalizeTextTransform(layer.transformConfig);
            const active = isTextTransformActive(layer.transformConfig);
            const hasPersp = isPerspectiveActive(layer.transformConfig);
            const summary = !active
              ? 'Off'
              : tx.warpStyle !== 'none' && Math.abs(tx.warpAmount) > 0
                ? `${tx.warpStyle[0].toUpperCase()}${tx.warpStyle.slice(1)} ${tx.warpAmount}%`
                : hasPersp
                  ? 'Perspective'
                  : `Skew ${tx.skewX}°/${tx.skewY}°`;
            return (
              <InspectorAccordion
                title="Transform & Warp"
                icon={<BoxSelect className="w-3.5 h-3.5" />}
                open={Boolean(openSections.textWarp)}
                onToggle={() => toggleSection('textWarp')}
                active={active}
                summary={summary}
              >
                <div className="space-y-2.5">
                  {onEditWarpChange && !layer.locked && (
                    <div className="grid grid-cols-2 gap-1.5">
                      <button
                        type="button"
                        onClick={() =>
                          onEditWarpChange(editingWarpLayerId === layer.id ? null : layer.id)
                        }
                        className={`h-7 px-2 rounded-md border text-[11px] font-medium transition-colors cursor-pointer ${
                          editingWarpLayerId === layer.id
                            ? 'bg-[#84CC16] border-[#84CC16] text-[#090B09]'
                            : 'bg-[#090B09] border-[#242C24] text-[#F3F6F1] hover:border-[#84CC16]/60'
                        }`}
                      >
                        {editingWarpLayerId === layer.id ? 'Done Editing' : 'Edit on Canvas'}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          onUpdateLayer(layer.id, {
                            transformConfig: {
                              ...DEFAULT_TEXT_TRANSFORM,
                              perspectiveCorners: [
                                [0, 0],
                                [0, 0],
                                [0, 0],
                                [0, 0],
                              ],
                            },
                          });
                        }}
                        className="h-7 px-2 rounded-md border border-[#242C24] bg-[#090B09] hover:border-[#313B31] text-[11px] font-medium text-[#CBD5C8] hover:text-[#F3F6F1] inline-flex items-center justify-center gap-1 cursor-pointer"
                      >
                        <RotateCcw className="w-3 h-3" />
                        Reset
                      </button>
                    </div>
                  )}

                  <div>
                    <div className="text-[10px] text-[#98A695] mb-1">Warp Style</div>
                    <div className="grid grid-cols-4 gap-1">
                      {TEXT_WARP_PRESETS.map((p) => {
                        const selected = tx.warpStyle === p.id;
                        return (
                          <button
                            key={p.id}
                            type="button"
                            onClick={() =>
                              onUpdateLayer(layer.id, {
                                transformConfig: {
                                  ...tx,
                                  warpStyle: p.id as TextWarpStyle,
                                  warpAmount:
                                    p.id === 'none'
                                      ? 0
                                      : Math.abs(tx.warpAmount) < 5
                                        ? 40
                                        : tx.warpAmount,
                                },
                              })
                            }
                            className={`h-6 px-1 rounded text-[10px] font-medium transition-colors cursor-pointer ${
                              selected
                                ? 'bg-[#84CC16] text-[#090B09]'
                                : 'bg-[#090B09] border border-[#242C24] text-[#98A695] hover:text-[#F3F6F1]'
                            }`}
                          >
                            {p.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {tx.warpStyle !== 'none' && (
                    <label className="block space-y-1">
                      <div className="flex items-center justify-between text-[10px]">
                        <span className="text-[#98A695]">Warp Bend</span>
                        <span className="font-mono tabular-nums text-[#A3E635]">
                          {Math.round(tx.warpAmount)}%
                        </span>
                      </div>
                      <input
                        type="range"
                        min={-100}
                        max={100}
                        value={tx.warpAmount}
                        onChange={(e) =>
                          onUpdateLayerLive(layer.id, {
                            transformConfig: { ...tx, warpAmount: Number(e.target.value) },
                          })
                        }
                        className="w-full accent-[#84CC16] cursor-pointer"
                      />
                    </label>
                  )}

                  <label className="block space-y-1">
                    <div className="flex items-center justify-between text-[10px]">
                      <span className="text-[#98A695]">Skew X</span>
                      <span className="font-mono tabular-nums text-[#CBD5C8]">
                        {Math.round(tx.skewX)}°
                      </span>
                    </div>
                    <input
                      type="range"
                      min={-45}
                      max={45}
                      value={tx.skewX}
                      onChange={(e) =>
                        onUpdateLayerLive(layer.id, {
                          transformConfig: { ...tx, skewX: Number(e.target.value) },
                        })
                      }
                      className="w-full accent-[#84CC16] cursor-pointer"
                    />
                  </label>
                  <label className="block space-y-1">
                    <div className="flex items-center justify-between text-[10px]">
                      <span className="text-[#98A695]">Skew Y</span>
                      <span className="font-mono tabular-nums text-[#CBD5C8]">
                        {Math.round(tx.skewY)}°
                      </span>
                    </div>
                    <input
                      type="range"
                      min={-45}
                      max={45}
                      value={tx.skewY}
                      onChange={(e) =>
                        onUpdateLayerLive(layer.id, {
                          transformConfig: { ...tx, skewY: Number(e.target.value) },
                        })
                      }
                      className="w-full accent-[#84CC16] cursor-pointer"
                    />
                  </label>
                  <p className="text-[10px] text-[#637061] leading-snug">
                    Drag corners in Edit on Canvas mode for custom 4-point perspective.
                  </p>
                </div>
              </InspectorAccordion>
            );
          })()}

          {/* Text Box Background Dropdown */}
          <InspectorAccordion
            title="Text Box Background"
            icon={<Layers className="w-3.5 h-3.5" />}
            open={Boolean(openSections.bgbox)}
            onToggle={() => toggleSection('bgbox')}
            active={layer.backgroundOpacity > 0}
            summary={
              layer.backgroundOpacity > 0
                ? `${Math.round(layer.backgroundOpacity * 100)}%`
                : 'Off'
            }
            trailingAction={
              <input
                type="checkbox"
                checked={layer.backgroundOpacity > 0}
                onChange={(e) => {
                  const on = e.target.checked;
                  onUpdateLayer(layer.id, {
                    backgroundOpacity: on ? 0.75 : 0,
                  });
                  if (on) setSectionOpen('bgbox', true);
                }}
                className="accent-[#84CC16] cursor-pointer"
                aria-label="Toggle text box background"
              />
            }
          >
            {layer.backgroundOpacity > 0 ? (
              <div className="space-y-2">
                <label className="flex items-center justify-between h-8 px-2.5 rounded-md bg-[#090B09] border border-[#242C24] cursor-pointer">
                  <span className="text-[11px] text-[#98A695]">Background Color</span>
                  <input
                    type="color"
                    value={layer.backgroundColor}
                    onChange={(e) => onUpdateLayerLive(layer.id, { backgroundColor: e.target.value })}
                    className="w-4 h-4 bg-transparent border-0 p-0 cursor-pointer"
                  />
                </label>
                <div>
                  <div className="flex justify-between text-[10px] text-[#637061] mb-1">
                    <span>Background Opacity</span>
                    <span className="font-mono tabular-nums">
                      {Math.round(layer.backgroundOpacity * 100)}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0.05}
                    max={1}
                    step={0.05}
                    value={layer.backgroundOpacity}
                    onChange={(e) =>
                      onUpdateLayerLive(layer.id, { backgroundOpacity: Number(e.target.value) })
                    }
                    className="studio-range"
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <NumberField
                    label="Pad"
                    value={layer.backgroundPadding}
                    min={0}
                    max={80}
                    onChange={(v) => onUpdateLayer(layer.id, { backgroundPadding: v })}
                  />
                  <NumberField
                    label="Rad"
                    value={layer.backgroundRadius}
                    min={0}
                    max={60}
                    onChange={(v) => onUpdateLayer(layer.id, { backgroundRadius: v })}
                  />
                </div>
              </div>
            ) : (
              <p className="text-[10px] text-[#637061]">
                Toggle the checkbox above to add a padded highlight box behind this text.
              </p>
            )}
          </InspectorAccordion>
        </div>
      </div>
    );
  };

  const renderImageSettings = (layer: ImageLayer) => {
    const cropScale = layer.cropScale ?? 1;
    const cropX = layer.cropX ?? 0;
    const cropY = layer.cropY ?? 0;
    const hue = layer.hue ?? 0;
    const activePreset = layer.filterPreset ?? 'none';
    const imgGrain = normalizeGrainEffect(layer.grainEffect);
    const imgBlur = normalizeBlurConfig({ blur: layer.blur, blurConfig: layer.blurConfig });
    const imgGradFilter = normalizeGradientFilter(layer.gradientFilter);
    const imgGradFilterActive = isGradientFilterActive(layer.gradientFilter);
    const imgGradFilterSummary = imgGradFilterActive
      ? `${Math.round(imgGradFilter.opacity * 100)}% · ${BLEND_MODES.find((m) => m.id === imgGradFilter.blendMode)?.label || 'Overlay'}`
      : 'Off';
    const imgGrainSummary = imgGrain.enabled
      ? `${imgGrain.mode === 'halftone' ? 'Half' : imgGrain.mode === 'soft' ? 'Soft' : 'Grain'} ${Math.round(imgGrain.intensity)}%${imgGrain.duotoneEnabled ? ' · Duo' : ''}`
      : 'Off';
    const imgBlurStack = getBlurStack(imgBlur);
    const activeImgBlurs = getActiveBlurStack(imgBlur);
    const imgBlurSummary =
      activeImgBlurs.length === 0
        ? imgBlurStack.length > 0
          ? `${imgBlurStack.length} off`
          : 'Off'
        : activeImgBlurs.length > 1
          ? `${activeImgBlurs.length} blurs`
          : activeImgBlurs[0].mode === 'field'
            ? `Field · ${activeImgBlurs[0].pins.length}`
            : `${activeImgBlurs[0].mode === 'tilt-shift' ? 'Tilt' : activeImgBlurs[0].mode[0].toUpperCase() + activeImgBlurs[0].mode.slice(1)} ${Math.round(activeImgBlurs[0].amount)}px`;
    const hasAdjust =
      layer.brightness !== 0 ||
      layer.contrast !== 0 ||
      layer.saturation !== 0 ||
      hue !== 0 ||
      layer.grayscale ||
      layer.cornerRadius > 0;

    return (
      <div className="space-y-1.5">
        {layer.patternConfig && (
          <PatternStyleEditor
            layer={layer}
            canvasWidth={canvas.width}
            canvasHeight={canvas.height}
            allLayers={allLayers}
            brandColors={brandKit.colors}
            slideCount={slideCount}
            onChangeLive={(patch) => onUpdateLayerLive(layer.id, patch)}
            onCommit={(patch) => onUpdateLayer(layer.id, patch)}
            onSetAsBackground={
              onSetImageAsBackground ? () => onSetImageAsBackground(layer.id) : undefined
            }
            onApplyToAllSlides={
              onApplyLayerToAllSlides ? () => onApplyLayerToAllSlides(layer.id) : undefined
            }
            onFillCanvas={() => {
              const w = Math.max(64, Math.round(canvas.width));
              const h = Math.max(64, Math.round(canvas.height));
              onUpdateLayer(layer.id, {
                x: 0,
                y: 0,
                width: w,
                height: h,
                rotation: 0,
                naturalWidth: w,
                naturalHeight: h,
                src: buildPatternSvgDataUrl(layer.patternConfig!, w, h),
                cropScale: 1,
                cropX: 0,
                cropY: 0,
              });
            }}
            onCreateClippingMask={onCreateClippingMask}
            onReleaseClippingMask={onReleaseClippingMask}
            onFitToMask={onFitPhotoToMask}
            onSelectLayer={onSelectLayer}
          />
        )}
        <div className="rounded-lg bg-[#090B09] border border-[#242C24] px-2.5 py-2 flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 min-w-0">
            <span
              className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                layer.blendMode && layer.blendMode !== 'source-over'
                  ? 'bg-[#84CC16]'
                  : 'bg-[#313B31]'
              }`}
            />
            <span className="text-[11px] font-medium text-[#CBD5C8] truncate">Blend Mode</span>
          </div>
          <select
            value={layer.blendMode || 'source-over'}
            onChange={(e) => onUpdateLayer(layer.id, { blendMode: e.target.value as BlendMode })}
            aria-label="Image blend mode"
            className="h-7 px-2 rounded-md bg-[#131713] border border-[#242C24] hover:border-[#313B31] focus:border-[#84CC16] text-[11px] text-[#F3F6F1] outline-none cursor-pointer"
          >
            {BLEND_MODES.map((m) => (
              <option key={m.id} value={m.id} className="bg-[#131713]">
                {m.label}
              </option>
            ))}
          </select>
        </div>

        {onOpenFilterGallery && (
          <button
            type="button"
            onClick={() => onOpenFilterGallery(layer.id)}
            className="w-full h-8 px-2.5 rounded-lg bg-[#090B09] border border-[#242C24] hover:border-[#84CC16]/60 flex items-center justify-between gap-2 text-[11px] transition-colors cursor-pointer"
          >
            <span className="inline-flex items-center gap-1.5 font-medium text-[#CBD5C8]">
              <SlidersHorizontal className="w-3.5 h-3.5 text-[#A3E635]" />
              Filter Gallery
            </span>
            <span className="text-[10px] font-mono tabular-nums text-[#98A695] truncate">
              {getFilterGallerySummary(layer.filterGallery)}
            </span>
          </button>
        )}

        {onOpenRemoveBg && (
          <div className="rounded-lg bg-[#090B09] border border-[#242C24] p-2 space-y-1.5">
            <div className="flex items-center justify-between gap-1.5">
              <button
                type="button"
                onClick={() => onOpenRemoveBg(layer.id)}
                className="flex-1 h-7 px-2 rounded-md bg-[#1A1F1A] hover:bg-[#222922] border border-[#242C24] hover:border-[#84CC16]/60 flex items-center justify-between gap-1.5 text-[11px] font-medium text-[#F3F6F1] transition-colors cursor-pointer"
              >
                <span className="inline-flex items-center gap-1.5 truncate">
                  <Scissors className="w-3.5 h-3.5 text-[#A3E635] shrink-0" />
                  {layer.cutoutMask ? 'Edit Cutout' : 'Remove Background'}
                </span>
                <span className="text-[10px] font-mono text-[#98A695] shrink-0">
                  {isCutoutMaskActive(layer.cutoutMask)
                    ? 'On'
                    : layer.cutoutMask
                      ? 'Off'
                      : 'Open'}
                </span>
              </button>
            </div>
            {layer.cutoutMask && (
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={() =>
                    onUpdateLayer(layer.id, {
                      cutoutMask: {
                        ...layer.cutoutMask!,
                        enabled: !layer.cutoutMask!.enabled,
                      },
                    })
                  }
                  className={`h-6 px-2 rounded-md border text-[10px] font-medium inline-flex items-center justify-center gap-1 transition-colors cursor-pointer ${
                    layer.cutoutMask.enabled
                      ? 'bg-[#84CC16]/15 border-[#84CC16]/40 text-[#A3E635]'
                      : 'bg-[#131713] border-[#242C24] text-[#98A695] hover:text-[#F3F6F1]'
                  }`}
                >
                  {layer.cutoutMask.enabled ? (
                    <>
                      <Eye className="w-3 h-3" />
                      Cutout On
                    </>
                  ) : (
                    <>
                      <EyeOff className="w-3 h-3" />
                      Cutout Off
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => onUpdateLayer(layer.id, { cutoutMask: undefined })}
                  className="h-6 px-2 rounded-md bg-[#131713] hover:bg-[#1A1F1A] border border-[#242C24] text-[10px] font-medium text-[#CBD5C8] inline-flex items-center justify-center gap-1 transition-colors cursor-pointer"
                  title="Remove cutout mask and restore original photo"
                >
                  <RotateCcw className="w-3 h-3" />
                  Restore
                </button>
              </div>
            )}
          </div>
        )}

        {/* Clipping Mask Panel (Photoshop / Illustrator style) */}
        {(() => {
          const activeMask = findClipMaskTarget(allLayers, layer);
          const myIdx = allLayers.findIndex((l) => l.id === layer.id);
          const maskBelow =
            !activeMask && myIdx > 0
              ? [...allLayers.slice(0, myIdx)].reverse().find((l) => isValidClipMaskTarget(l)) || null
              : null;
          if (!activeMask && !maskBelow) return null;
          return (
            <div className="rounded-lg bg-[#090B09] border border-[#242C24] p-2.5 space-y-2">
              <div className="flex items-center justify-between text-[11px] font-medium text-[#F3F6F1]">
                <span className="inline-flex items-center gap-1.5">
                  <Link2 className="w-3.5 h-3.5 text-[#A3E635]" />
                  Clipping Mask
                </span>
                <span className="text-[10px] text-[#98A695] truncate max-w-[115px]">
                  {activeMask ? activeMask.name || activeMask.type : 'None'}
                </span>
              </div>
              {activeMask ? (
                <div className="grid grid-cols-3 gap-1">
                  {onFitPhotoToMask && (
                    <button
                      type="button"
                      onClick={() => onFitPhotoToMask(layer.id)}
                      className="h-7 rounded-md bg-[#84CC16]/15 hover:bg-[#84CC16]/25 border border-[#84CC16]/40 text-[10px] font-medium text-[#A3E635] inline-flex items-center justify-center gap-1 cursor-pointer"
                      title="Scale and center photo to cover mask"
                    >
                      <Maximize className="w-3 h-3" />
                      Fit
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => onSelectLayer?.(activeMask.id)}
                    className="h-7 rounded-md bg-[#131713] hover:bg-[#1E251E] border border-[#242C24] text-[10px] font-medium text-[#CBD5C8] inline-flex items-center justify-center gap-1 cursor-pointer"
                    title="Select mask shape or text to edit"
                  >
                    Mask
                  </button>
                  {onReleaseClippingMask && (
                    <button
                      type="button"
                      onClick={() => onReleaseClippingMask(layer.id)}
                      className="h-7 rounded-md bg-[#131713] hover:bg-[#2A1619] border border-[#242C24] text-[10px] font-medium text-[#CBD5C8] hover:text-[#FCA5A5] inline-flex items-center justify-center gap-1 cursor-pointer"
                      title="Release clipping mask (Ctrl+Alt+G)"
                    >
                      <Unlink2 className="w-3 h-3" />
                      Unclip
                    </button>
                  )}
                </div>
              ) : (
                maskBelow &&
                onCreateClippingMask && (
                  <button
                    type="button"
                    onClick={() => onCreateClippingMask(layer.id, maskBelow.id)}
                    className="w-full h-7 px-2 rounded-md bg-[#84CC16]/15 hover:bg-[#84CC16]/25 border border-[#84CC16]/45 text-[10.5px] font-medium text-[#A3E635] inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                    title="Clip this photo inside the shape or text layer directly below (Ctrl+Alt+G)"
                  >
                    <Link2 className="w-3 h-3" />
                    <span className="truncate">Clip to {maskBelow.name || maskBelow.type}</span>
                  </button>
                )
              )}
            </div>
          );
        })()}

        <InspectorAccordion
          title="Frame & Crop"
          icon={<Frame className="w-3.5 h-3.5" />}
          open={Boolean(openSections.imgFrame)}
          onToggle={() => toggleSection('imgFrame')}
          summary={`${cropScale.toFixed(1)}×`}
        >
          <div className="grid grid-cols-3 gap-1.5">
            <button
              type="button"
              onClick={() => onFitImageToCanvas(layer.id)}
              className={`${onSetImageAsBackground ? 'col-span-1' : 'col-span-3'} h-8 rounded-lg bg-[#1A1F1A] hover:bg-[#222922] border border-[#242C24] text-[11px] font-medium text-[#F3F6F1] flex items-center justify-center gap-1 transition-colors cursor-pointer`}
              title="Stretch/cover photo across the canvas"
            >
              <Maximize className="w-3.5 h-3.5" />
              Fit
            </button>
            {onSetImageAsBackground && (
              <button
                type="button"
                onClick={() => onSetImageAsBackground(layer.id)}
                className="col-span-2 h-8 rounded-lg bg-[#84CC16]/15 hover:bg-[#84CC16]/25 border border-[#84CC16]/40 text-[11px] font-medium text-[#A3E635] flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                title="Move to bottom as canvas background (stays unlocked so you can reposition and resize)"
              >
                <Wallpaper className="w-3.5 h-3.5" />
                Set as Background
              </button>
            )}
            {onReplaceImage && (
              <button
                type="button"
                onClick={() => onReplaceImage(layer.id)}
                className="col-span-3 h-8 rounded-lg bg-[#1A1F1A] hover:bg-[#222922] border border-[#242C24] hover:border-[#84CC16]/50 text-[11px] font-medium text-[#E3E9E0] flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                title="Swap image file while keeping all filters, mask shape, crop, blend mode, and position"
              >
                <RefreshCw className="w-3.5 h-3.5 text-[#A3E635]" />
                Replace Photo (keep edits)
              </button>
            )}
            <button
              type="button"
              onClick={() => onUpdateLayer(layer.id, { flipX: !layer.flipX })}
              className={`h-8 rounded-md border text-[11px] flex items-center justify-center gap-1 transition-colors cursor-pointer ${
                layer.flipX
                  ? 'bg-[#84CC16]/20 border-[#84CC16] text-[#A3E635]'
                  : 'bg-[#090B09] border-[#242C24] text-[#CBD5C8] hover:text-[#F3F6F1]'
              }`}
              title="Flip Horizontal"
            >
              <FlipHorizontal2 className="w-3.5 h-3.5" />
              Flip H
            </button>
            <button
              type="button"
              onClick={() => onUpdateLayer(layer.id, { flipY: !layer.flipY })}
              className={`h-8 rounded-md border text-[11px] flex items-center justify-center gap-1 transition-colors cursor-pointer ${
                layer.flipY
                  ? 'bg-[#84CC16]/20 border-[#84CC16] text-[#A3E635]'
                  : 'bg-[#090B09] border-[#242C24] text-[#CBD5C8] hover:text-[#F3F6F1]'
              }`}
              title="Flip Vertical"
            >
              <FlipVertical2 className="w-3.5 h-3.5" />
              Flip V
            </button>
            <button
              type="button"
              onClick={() =>
                onUpdateLayer(layer.id, {
                  cropScale: 1,
                  cropX: 0,
                  cropY: 0,
                })
              }
              className="h-8 rounded-md bg-[#090B09] border border-[#242C24] text-[11px] text-[#CBD5C8] hover:text-[#F3F6F1] flex items-center justify-center gap-1 cursor-pointer"
              title="Reset Crop"
            >
              <RotateCcw className="w-3 h-3" />
              Crop
            </button>
          </div>

          <div className="pt-1 space-y-1.5">
            <span className="text-[10px] text-[#637061]">Mask Shape</span>
            <div className="grid grid-cols-4 gap-1.5">
              {FRAME_SHAPES.map((fs) => {
                const active = (layer.frameShape || 'none') === fs.id;
                return (
                  <button
                    key={fs.id}
                    type="button"
                    onClick={() => onUpdateLayer(layer.id, { frameShape: fs.id })}
                    className={`h-7 px-1 rounded-md border text-[10px] font-medium truncate transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#84CC16]/20 border-[#84CC16] text-[#A3E635]'
                        : 'bg-[#090B09] border-[#242C24] text-[#CBD5C8] hover:border-[#313B31]'
                    }`}
                    title={fs.label}
                  >
                    {fs.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-2 pt-1">
            <div>
              <div className="flex justify-between text-[10px] text-[#637061] mb-1">
                <span>Photo Zoom</span>
                <span className="font-mono tabular-nums">{cropScale.toFixed(2)}×</span>
              </div>
              <input
                type="range"
                min={1}
                max={3}
                step={0.05}
                value={cropScale}
                onChange={(e) => onUpdateLayerLive(layer.id, { cropScale: Number(e.target.value) })}
                className="studio-range"
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <div className="flex justify-between text-[10px] text-[#637061] mb-1">
                  <span>Pan X</span>
                  <span className="font-mono tabular-nums">{Math.round(cropX * 100)}%</span>
                </div>
                <input
                  type="range"
                  min={-0.5}
                  max={0.5}
                  step={0.02}
                  value={cropX}
                  onChange={(e) => onUpdateLayerLive(layer.id, { cropX: Number(e.target.value) })}
                  className="studio-range"
                />
              </div>
              <div>
                <div className="flex justify-between text-[10px] text-[#637061] mb-1">
                  <span>Pan Y</span>
                  <span className="font-mono tabular-nums">{Math.round(cropY * 100)}%</span>
                </div>
                <input
                  type="range"
                  min={-0.5}
                  max={0.5}
                  step={0.02}
                  value={cropY}
                  onChange={(e) => onUpdateLayerLive(layer.id, { cropY: Number(e.target.value) })}
                  className="studio-range"
                />
              </div>
            </div>
          </div>
        </InspectorAccordion>

        <InspectorAccordion
          title="Tone Presets"
          icon={<Sparkle className="w-3.5 h-3.5" />}
          open={Boolean(openSections.imgTone)}
          onToggle={() => toggleSection('imgTone')}
          active={activePreset !== 'none'}
          summary={
            PHOTO_FILTER_PRESETS.find((p) => p.id === activePreset)?.label || 'None'
          }
        >
          <div className="grid grid-cols-4 gap-1.5">
            {PHOTO_FILTER_PRESETS.map((preset) => (
              <button
                key={preset.id}
                type="button"
                onClick={() =>
                  onUpdateLayer(layer.id, {
                    filterPreset: preset.id,
                    brightness: preset.brightness,
                    contrast: preset.contrast,
                    saturation: preset.saturation,
                    hue: preset.hue,
                    blur: preset.blur,
                    grayscale: preset.grayscale,
                  })
                }
                className={`rounded-md p-1 border text-center transition-colors cursor-pointer ${
                  activePreset === preset.id
                    ? 'border-[#84CC16] bg-[#84CC16]/15'
                    : 'border-[#242C24] bg-[#090B09] hover:border-[#313B31]'
                }`}
              >
                <div className="h-6 rounded-sm mb-1" style={{ background: preset.swatch }} />
                <span className="text-[10px] text-[#CBD5C8] block truncate">{preset.label}</span>
              </button>
            ))}
          </div>
        </InspectorAccordion>

        <InspectorAccordion
          title="Color Adjustments"
          icon={<SunMedium className="w-3.5 h-3.5" />}
          open={Boolean(openSections.imgAdjust)}
          onToggle={() => toggleSection('imgAdjust')}
          active={hasAdjust}
          summary={layer.grayscale ? 'B&W' : hasAdjust ? 'Edited' : 'Default'}
        >
          <div className="flex justify-end">
            <button
              type="button"
              onClick={() =>
                onUpdateLayer(layer.id, {
                  filterPreset: 'none',
                  brightness: 0,
                  contrast: 0,
                  saturation: 0,
                  hue: 0,
                  blur: 0,
                  grayscale: false,
                  cornerRadius: 0,
                })
              }
              className="inline-flex items-center gap-1 text-[10px] text-[#A3E635] hover:underline cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" />
              Reset
            </button>
          </div>
          <div>
            <div className="flex justify-between text-[10px] text-[#637061] mb-1">
              <span>Temperature / Hue</span>
              <span className="font-mono tabular-nums">{Math.round(hue)}°</span>
            </div>
            <input
              type="range"
              min={-60}
              max={60}
              step={1}
              value={hue}
              onChange={(e) =>
                onUpdateLayerLive(layer.id, { hue: Number(e.target.value), filterPreset: 'none' })
              }
              className="studio-range"
            />
          </div>
          <div>
            <div className="flex justify-between text-[10px] text-[#637061] mb-1">
              <span>Brightness</span>
              <span className="font-mono tabular-nums">{Math.round(layer.brightness * 100)}</span>
            </div>
            <input
              type="range"
              min={-0.6}
              max={0.6}
              step={0.02}
              value={layer.brightness}
              onChange={(e) =>
                onUpdateLayerLive(layer.id, {
                  brightness: Number(e.target.value),
                  filterPreset: 'none',
                })
              }
              className="studio-range"
            />
          </div>
          <div>
            <div className="flex justify-between text-[10px] text-[#637061] mb-1">
              <span>Contrast</span>
              <span className="font-mono tabular-nums">{Math.round(layer.contrast)}</span>
            </div>
            <input
              type="range"
              min={-60}
              max={60}
              step={1}
              value={layer.contrast}
              onChange={(e) =>
                onUpdateLayerLive(layer.id, {
                  contrast: Number(e.target.value),
                  filterPreset: 'none',
                })
              }
              className="studio-range"
            />
          </div>
          <div>
            <div className="flex justify-between text-[10px] text-[#637061] mb-1">
              <span>Saturation</span>
              <span className="font-mono tabular-nums">{Math.round(layer.saturation * 50)}</span>
            </div>
            <input
              type="range"
              min={-2}
              max={2}
              step={0.05}
              value={layer.saturation}
              onChange={(e) =>
                onUpdateLayerLive(layer.id, {
                  saturation: Number(e.target.value),
                  filterPreset: 'none',
                })
              }
              className="studio-range"
            />
          </div>
          <div>
            <div className="flex justify-between text-[10px] text-[#637061] mb-1">
              <span>Corner Radius</span>
              <span className="font-mono tabular-nums">{Math.round(layer.cornerRadius)}px</span>
            </div>
            <input
              type="range"
              min={0}
              max={160}
              step={2}
              value={layer.cornerRadius}
              onChange={(e) =>
                onUpdateLayerLive(layer.id, { cornerRadius: Number(e.target.value) })
              }
              className="studio-range"
            />
          </div>
          <label className="flex items-center justify-between text-[11px] text-[#CBD5C8] pt-1 cursor-pointer">
            <span>Black & White (Grayscale)</span>
            <input
              type="checkbox"
              checked={layer.grayscale}
              onChange={(e) =>
                onUpdateLayer(layer.id, {
                  grayscale: e.target.checked,
                  filterPreset: e.target.checked ? 'noir' : 'none',
                })
              }
              className="accent-[#84CC16] cursor-pointer"
            />
          </label>
        </InspectorAccordion>

        <OpacityFadeAccordion
          layer={layer}
          open={Boolean(openSections.imgOpacityFade)}
          onToggle={() => toggleSection('imgOpacityFade')}
          onSetOpen={(o) => setSectionOpen('imgOpacityFade', o)}
          editingFadeLayerId={editingFadeLayerId}
          onEditFadeChange={onEditFadeChange}
          onUpdateLayer={onUpdateLayer}
          onUpdateLayerLive={onUpdateLayerLive}
        />

        <InspectorAccordion
          title="Gradient Filter"
          icon={<Sparkles className="w-3.5 h-3.5" />}
          open={Boolean(openSections.imgGradFilter)}
          onToggle={() => toggleSection('imgGradFilter')}
          active={imgGradFilterActive}
          summary={imgGradFilterSummary}
          trailingAction={
            <input
              type="checkbox"
              checked={imgGradFilter.enabled}
              onChange={(e) => {
                const on = e.target.checked;
                onUpdateLayer(layer.id, {
                  gradientFilter: { ...imgGradFilter, enabled: on },
                });
                if (on) setSectionOpen('imgGradFilter', true);
              }}
              className="accent-[#84CC16] cursor-pointer"
              aria-label="Toggle photo Gradient Filter"
            />
          }
        >
          <div className="space-y-2.5">
            <div className="grid grid-cols-3 gap-1.5">
              {GRADIENT_FILTER_PRESETS.map((preset) => {
                const isSelected = imgGradFilter.enabled && imgGradFilter.presetId === preset.id;
                const bgCss =
                  preset.mode === 'radial'
                    ? `radial-gradient(circle, ${preset.from}, ${preset.to})`
                    : `linear-gradient(${preset.angle}deg, ${preset.from}, ${preset.to})`;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() =>
                      onUpdateLayer(layer.id, {
                        gradientFilter: {
                          enabled: true,
                          presetId: preset.id,
                          mode: preset.mode,
                          from: preset.from,
                          to: preset.to,
                          angle: preset.angle,
                          opacity: preset.opacity,
                          blendMode: preset.blendMode,
                        },
                      })
                    }
                    className={`rounded-md p-1 border transition-colors cursor-pointer text-left ${
                      isSelected
                        ? 'border-[#84CC16] bg-[#84CC16]/10'
                        : 'border-[#242C24] bg-[#090B09] hover:border-[#313B31]'
                    }`}
                  >
                    <div
                      className="h-5 w-full rounded-[4px] mb-1 border border-white/10"
                      style={{ background: bgCss }}
                    />
                    <div className="text-[9.5px] font-medium text-[#CBD5C8] truncate">
                      {preset.label}
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="grid grid-cols-2 gap-1.5">
              {(['linear', 'radial'] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() =>
                    onUpdateLayer(layer.id, {
                      gradientFilter: { ...imgGradFilter, enabled: true, presetId: undefined, mode: m },
                    })
                  }
                  className={`h-6.5 rounded-md border text-[10.5px] font-medium capitalize cursor-pointer ${
                    imgGradFilter.mode === m
                      ? 'bg-[#84CC16]/20 border-[#84CC16] text-[#A3E635]'
                      : 'bg-[#090B09] border-[#242C24] text-[#CBD5C8] hover:border-[#313B31]'
                  }`}
                >
                  {m}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-2 gap-2">
              <label className="flex items-center justify-between gap-1.5 px-2 h-7 rounded-md bg-[#090B09] border border-[#242C24] text-[10px] text-[#98A695]">
                <span>Color A</span>
                <input
                  type="color"
                  value={/^#[0-9a-fA-F]{6}$/.test(imgGradFilter.from) ? imgGradFilter.from : '#000000'}
                  onChange={(e) =>
                    onUpdateLayer(layer.id, {
                      gradientFilter: {
                        ...imgGradFilter,
                        enabled: true,
                        presetId: undefined,
                        from: e.target.value,
                      },
                    })
                  }
                  className="w-4 h-4 rounded cursor-pointer border-0 bg-transparent p-0"
                />
              </label>
              <label className="flex items-center justify-between gap-1.5 px-2 h-7 rounded-md bg-[#090B09] border border-[#242C24] text-[10px] text-[#98A695]">
                <span>Color B</span>
                <input
                  type="color"
                  value={/^#[0-9a-fA-F]{6}$/.test(imgGradFilter.to) ? imgGradFilter.to : '#090B09'}
                  onChange={(e) =>
                    onUpdateLayer(layer.id, {
                      gradientFilter: {
                        ...imgGradFilter,
                        enabled: true,
                        presetId: undefined,
                        to: e.target.value,
                      },
                    })
                  }
                  className="w-4 h-4 rounded cursor-pointer border-0 bg-transparent p-0"
                />
              </label>
            </div>

            <div className="flex items-center justify-between gap-2">
              <span className="text-[10px] text-[#637061]">Blend Mode</span>
              <select
                value={imgGradFilter.blendMode}
                onChange={(e) =>
                  onUpdateLayer(layer.id, {
                    gradientFilter: {
                      ...imgGradFilter,
                      enabled: true,
                      blendMode: e.target.value as BlendMode,
                    },
                  })
                }
                aria-label="Gradient filter blend mode"
                className="h-6.5 px-2 rounded-md bg-[#090B09] border border-[#242C24] focus:border-[#84CC16] text-[10.5px] text-[#F3F6F1] outline-none cursor-pointer"
              >
                {BLEND_MODES.map((m) => (
                  <option key={m.id} value={m.id} className="bg-[#131713]">
                    {m.label}
                  </option>
                ))}
              </select>
            </div>

            {imgGradFilter.mode === 'linear' && (
              <div>
                <div className="flex justify-between text-[10px] text-[#637061] mb-1">
                  <span>Angle</span>
                  <span className="font-mono tabular-nums">{Math.round(imgGradFilter.angle)}°</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={360}
                  step={1}
                  value={imgGradFilter.angle}
                  onChange={(e) =>
                    onUpdateLayerLive(layer.id, {
                      gradientFilter: {
                        ...imgGradFilter,
                        enabled: true,
                        angle: Number(e.target.value),
                      },
                    })
                  }
                  onMouseUp={() =>
                    onUpdateLayer(layer.id, { gradientFilter: { ...imgGradFilter, enabled: true } })
                  }
                  className="studio-range"
                />
              </div>
            )}

            <div className="flex items-end gap-2">
              <div className="flex-1">
                <div className="flex justify-between text-[10px] text-[#637061] mb-1">
                  <span>Intensity</span>
                  <span className="font-mono tabular-nums">{Math.round(imgGradFilter.opacity * 100)}%</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.01}
                  value={imgGradFilter.opacity}
                  onChange={(e) =>
                    onUpdateLayerLive(layer.id, {
                      gradientFilter: {
                        ...imgGradFilter,
                        enabled: true,
                        opacity: Number(e.target.value),
                      },
                    })
                  }
                  onMouseUp={() =>
                    onUpdateLayer(layer.id, { gradientFilter: { ...imgGradFilter, enabled: true } })
                  }
                  className="studio-range"
                />
              </div>
              <button
                type="button"
                onClick={() =>
                  onUpdateLayer(layer.id, { gradientFilter: { ...DEFAULT_GRADIENT_FILTER } })
                }
                className="h-7 px-2 rounded-md bg-[#090B09] border border-[#242C24] hover:border-[#313B31] text-[#98A695] hover:text-[#F3F6F1] cursor-pointer"
                title="Reset gradient filter"
              >
                <RotateCcw className="w-3 h-3" />
              </button>
            </div>
          </div>
        </InspectorAccordion>

        <InspectorAccordion
          title="Grain & Halftone"
          icon={<Grid3X3 className="w-3.5 h-3.5" />}
          open={Boolean(openSections.imgGrain)}
          onToggle={() => toggleSection('imgGrain')}
          active={imgGrain.enabled}
          summary={imgGrainSummary}
          trailingAction={
            <input
              type="checkbox"
              checked={imgGrain.enabled}
              onChange={(e) => {
                const on = e.target.checked;
                onUpdateLayer(layer.id, { grainEffect: { ...imgGrain, enabled: on } });
                if (on) setSectionOpen('imgGrain', true);
              }}
              className="accent-[#84CC16] cursor-pointer"
              aria-label="Toggle photo Grain & Halftone"
            />
          }
        >
          <GrainEffectControls
            value={imgGrain}
            onChange={(next, commit) => {
              if (commit) onUpdateLayer(layer.id, { grainEffect: next });
              else onUpdateLayerLive(layer.id, { grainEffect: next });
            }}
            showFieldBlurButton
            isFieldBlurActive={imgBlurStack.some((it) => it.enabled && it.mode === 'field')}
            onOpenFieldBlur={() => {
              const existing = imgBlurStack.find((it) => it.mode === 'field');
              if (existing) {
                const nextStack = existing.enabled
                  ? imgBlurStack
                  : imgBlurStack.map((it) =>
                      it.id === existing.id ? { ...it, enabled: true } : it
                    );
                if (!existing.enabled) {
                  onUpdateLayer(layer.id, {
                    blurConfig: syncBlurConfigFromStack(nextStack),
                  });
                }
                onSelectBlurPin?.(existing.pins[0]?.id || null);
                onToggleBlurOverlay?.(layer.id, existing.id);
              } else {
                const created = createBlurStackItem('field');
                onUpdateLayer(layer.id, {
                  blurConfig: syncBlurConfigFromStack([...imgBlurStack, created]),
                });
                onSelectBlurPin?.(created.pins[0]?.id || null);
                onToggleBlurOverlay?.(layer.id, created.id);
              }
              setSectionOpen('imgBlur', true);
            }}
          />
        </InspectorAccordion>

        <InspectorAccordion
          title="Blur Studio"
          icon={<Droplets className="w-3.5 h-3.5" />}
          open={Boolean(openSections.imgBlur)}
          onToggle={() => toggleSection('imgBlur')}
          active={activeImgBlurs.length > 0}
          summary={imgBlurSummary}
        >
          <BlurStudioSection
            layer={layer}
            blurOverlayActive={blurOverlayActive}
            activeBlurPinId={activeBlurPinId}
            activeBlurStackItemId={activeBlurStackItemId}
            onToggleBlurOverlay={onToggleBlurOverlay}
            onSelectBlurPin={onSelectBlurPin}
            onUpdateLayer={onUpdateLayer}
            onUpdateLayerLive={onUpdateLayerLive}
            hideHeader
          />
        </InspectorAccordion>
      </div>
    );
  };

  const renderShapeSettings = (layer: ShapeLayer) => {
    const shGrain = normalizeGrainEffect(layer.grainEffect);
    const shGrainSummary = shGrain.enabled
      ? `${shGrain.mode === 'halftone' ? 'Half' : shGrain.mode === 'soft' ? 'Soft' : 'Grain'} ${Math.round(shGrain.intensity)}%${shGrain.duotoneEnabled ? ' · Duo' : ''}`
      : 'Off';
    const linkedMaskPhotos = allLayers.filter(
      (l): l is ImageLayer => l.type === 'image' && l.clipMaskId === layer.id
    );
    const iconDef =
      layer.type === 'icon' && layer.iconId ? VECTOR_ICON_MAP[layer.iconId] : undefined;
    const isMultiColorIcon = Boolean(iconDef?.colorSlots && iconDef.colorSlots.length > 0);

    return (
      <div className="space-y-1.5">
        {linkedMaskPhotos.length > 0 && (
          <div className="rounded-lg bg-[#84CC16]/10 border border-[#84CC16]/35 p-2 space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[#A3E635]">
                <Link2 className="w-3.5 h-3.5" />
                Mask Base
              </span>
              <span className="text-[10px] font-mono tabular-nums text-[#CBD5C8]">
                {linkedMaskPhotos.length} photo{linkedMaskPhotos.length > 1 ? 's' : ''}
              </span>
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              {onEditClipPhoto && (
                <button
                  type="button"
                  onClick={() => onEditClipPhoto(linkedMaskPhotos[0].id)}
                  className="h-7 px-2 rounded-md bg-[#84CC16] hover:bg-[#95DD22] text-[#090B09] inline-flex items-center justify-center gap-1 text-[10.5px] font-semibold cursor-pointer"
                >
                  <ImageIcon className="w-3 h-3" />
                  Edit Photo
                </button>
              )}
              {onReleaseClippingMask && (
                <button
                  type="button"
                  onClick={() => onReleaseClippingMask(linkedMaskPhotos[0].id)}
                  className="h-7 px-2 rounded-md bg-[#131713] border border-[#242C24] hover:border-[#FCA5A5]/50 hover:text-[#FCA5A5] text-[#CBD5C8] inline-flex items-center justify-center gap-1 text-[10.5px] font-medium cursor-pointer"
                >
                  <Unlink2 className="w-3 h-3" />
                  Unclip
                </button>
              )}
            </div>
          </div>
        )}
        {layer.type === 'path' && (
          <div className="rounded-lg bg-[#090B09] border border-[#242C24] p-2 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 text-[11px] font-medium text-[#CBD5C8]">
                <PenTool className="w-3.5 h-3.5 text-[#A3E635]" />
                <span>Vector Path</span>
              </div>
              <span className="text-[10px] font-mono tabular-nums text-[#637061]">
                {layer.pathNodes?.length ?? 0} pts · {layer.pathClosed ? 'Closed' : 'Open'}
              </span>
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                onClick={() =>
                  onEditPathChange?.(editingPathLayerId === layer.id ? null : layer.id)
                }
                className={`h-7 px-2 rounded-md border text-[11px] font-medium transition-colors cursor-pointer ${
                  editingPathLayerId === layer.id
                    ? 'bg-[#84CC16] border-[#84CC16] text-[#090B09]'
                    : 'bg-[#131713] border-[#242C24] text-[#F3F6F1] hover:border-[#84CC16]/60'
                }`}
              >
                {editingPathLayerId === layer.id ? 'Done Editing' : 'Edit Path'}
              </button>
              <button
                type="button"
                onClick={() => {
                  const nextClosed = !layer.pathClosed;
                  onUpdateLayer(layer.id, {
                    pathClosed: nextClosed,
                  });
                }}
                className="h-7 px-2 rounded-md border border-[#242C24] bg-[#131713] hover:border-[#313B31] text-[11px] font-medium text-[#CBD5C8] hover:text-[#F3F6F1] transition-colors cursor-pointer"
              >
                {layer.pathClosed ? 'Open Path' : 'Close Path'}
              </button>
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                disabled={layer.locked || (layer.pathNodes?.length ?? 0) < 3}
                onClick={() => {
                  const abs = denormalizePathNodes(layer);
                  const smoothed = smoothVectorPath(abs, Boolean(layer.pathClosed), 0.55, true);
                  const norm = normalizeCanvasPathNodes(smoothed, Boolean(layer.pathClosed));
                  onUpdateLayer(layer.id, norm);
                }}
                title="Automatically smooth Bezier curves while preserving sharp corners"
                className="h-7 px-2 rounded-md border border-[#242C24] bg-[#131713] hover:border-[#84CC16]/60 hover:text-[#A3E635] disabled:opacity-40 text-[10.5px] font-medium text-[#CBD5C8] inline-flex items-center justify-center gap-1 transition-colors cursor-pointer"
              >
                <Wand2 className="w-3 h-3" />
                Smooth Path
              </button>
              <button
                type="button"
                disabled={layer.locked || (layer.pathNodes?.length ?? 0) < 3}
                onClick={() => {
                  const abs = denormalizePathNodes(layer);
                  const simplified = simplifyVectorPath(abs, Boolean(layer.pathClosed), 5, true);
                  const norm = normalizeCanvasPathNodes(simplified, Boolean(layer.pathClosed));
                  onUpdateLayer(layer.id, norm);
                }}
                title="Reduce redundant anchor points while preserving curve silhouette"
                className="h-7 px-2 rounded-md border border-[#242C24] bg-[#131713] hover:border-[#84CC16]/60 hover:text-[#A3E635] disabled:opacity-40 text-[10.5px] font-medium text-[#CBD5C8] inline-flex items-center justify-center gap-1 transition-colors cursor-pointer"
              >
                <Spline className="w-3 h-3" />
                Simplify Path
              </button>
            </div>
          </div>
        )}
        {layer.type === 'rect' && isResizeFrameActive(layer) && (() => {
          const cfg = normalizeResizeFrame(layer.resizeFrame, layer.stroke);
          const updateFrame = (
            patch: Partial<typeof cfg>,
            live = false,
            layerPatch: Partial<ShapeLayer> = {}
          ) => {
            const next = { ...cfg, ...patch, enabled: true };
            if (live) {
              onUpdateLayerLive(layer.id, { ...layerPatch, resizeFrame: next });
            } else {
              onUpdateLayer(layer.id, { ...layerPatch, resizeFrame: next });
            }
          };
          const strokeCol = layer.stroke && layer.stroke !== 'transparent' ? layer.stroke : '#27272A';
          const handleCol = cfg.handleColor && cfg.handleColor !== 'transparent' ? cfg.handleColor : strokeCol;
          const fillCol = cfg.fillColor && cfg.fillColor !== 'transparent' ? cfg.fillColor : '#7CC4F2';
          const showNodeCount = cfg.handleShape !== 'pill-circle' && cfg.handleShape !== 'selection-bar';
          return (
            <div className="rounded-lg bg-[#090B09] border border-[#242C24] p-2.5 space-y-3">
              <div className="flex items-center justify-between text-[11px] font-medium text-[#F3F6F1]">
                <span>Resize Frame</span>
                <span className="font-mono tabular-nums text-[10px] text-[#A3E635]">
                  {cfg.handleShape === 'selection-bar'
                    ? 'Highlight'
                    : cfg.handleShape === 'pill-circle'
                      ? 'Pill+Circle'
                      : `${cfg.handleCount} nodes`}
                </span>
              </div>

              {/* Quick Preset Switcher */}
              <div className="space-y-1">
                <span className="text-[10px] text-[#98A695]">Style Preset</span>
                <div className="grid grid-cols-3 gap-1">
                  {RESIZE_FRAME_PRESETS.map((preset) => {
                    const active = cfg.presetId === preset.id;
                    return (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() =>
                          onUpdateLayer(layer.id, {
                            stroke: preset.stroke,
                            strokeWidth: preset.strokeWidth,
                            strokeStyle: preset.strokeStyle,
                            cornerRadius: preset.cornerRadius,
                            resizeFrame: { ...preset.config },
                          })
                        }
                        className={`h-7 px-1.5 rounded text-[10px] truncate cursor-pointer transition-colors ${
                          active
                            ? 'bg-[#84CC16] text-[#0A0D07] font-semibold'
                            : 'bg-[#131713] border border-[#242C24] text-[#CBD5C8] hover:border-[#84CC16]/50'
                        }`}
                      >
                        {preset.label.split(' ')[0]}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Stroke Color, Width & Style */}
              <div className="space-y-2 pt-2 border-t border-[#1D231D]">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[10px] text-[#98A695]">Frame Stroke</span>
                  <div className="flex items-center gap-1.5">
                    <label className="relative h-6 w-8 rounded border border-[#2E382E] overflow-hidden cursor-pointer shrink-0">
                      <input
                        type="color"
                        value={strokeCol.startsWith('#') ? strokeCol : '#27272A'}
                        onChange={(e) => onUpdateLayerLive(layer.id, { stroke: e.target.value })}
                        className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                      />
                      <span
                        className="block w-full h-full"
                        style={{ backgroundColor: strokeCol }}
                      />
                    </label>
                    <span className="text-[10px] font-mono tabular-nums text-[#CBD5C8] uppercase">
                      {strokeCol}
                    </span>
                  </div>
                </div>
                <div className="space-y-1">
                  <div className="flex items-center justify-between text-[10px] text-[#98A695]">
                    <span>Thickness</span>
                    <span className="font-mono tabular-nums text-[#CBD5C8]">
                      {Number(layer.strokeWidth || 2).toFixed(1)}px
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0.5}
                    max={12}
                    step={0.5}
                    value={Math.max(0.5, Math.min(12, layer.strokeWidth || 2))}
                    onChange={(e) =>
                      onUpdateLayerLive(layer.id, { strokeWidth: Number(e.target.value) })
                    }
                    className="studio-range"
                  />
                </div>
                <div className="grid grid-cols-3 gap-1">
                  {(['solid', 'dashed', 'dotted'] as StrokeStyle[]).map((st) => {
                    const active = (layer.strokeStyle || 'solid') === st;
                    return (
                      <button
                        key={st}
                        type="button"
                        onClick={() => onUpdateLayer(layer.id, { strokeStyle: st })}
                        className={`h-6 rounded text-[10px] capitalize cursor-pointer transition-colors ${
                          active
                            ? 'bg-[#84CC16] text-[#0A0D07] font-semibold'
                            : 'bg-[#131713] border border-[#242C24] text-[#98A695] hover:text-[#F3F6F1]'
                        }`}
                      >
                        {st}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Handle Controls */}
              <div className="space-y-2 pt-2 border-t border-[#1D231D]">
                <div className="space-y-1">
                  <span className="text-[10px] text-[#98A695]">Handle Shape</span>
                  <div className="grid grid-cols-4 gap-1">
                    {(
                      [
                        ['square', 'Square'],
                        ['circle', 'Circle'],
                        ['pill-circle', 'Pill'],
                        ['selection-bar', 'Bar'],
                      ] as Array<[ResizeFrameHandleShape, string]>
                    ).map(([shape, label]) => {
                      const active = cfg.handleShape === shape;
                      return (
                        <button
                          key={shape}
                          type="button"
                          onClick={() =>
                            updateFrame({
                              handleShape: shape,
                              presetId: undefined,
                              ...(shape === 'selection-bar' && (cfg.fillOpacity ?? 0) === 0
                                ? { fillColor: '#7CC4F2', fillOpacity: 0.68 }
                                : {}),
                            })
                          }
                          className={`h-6 rounded text-[10px] cursor-pointer transition-colors ${
                            active
                              ? 'bg-[#84CC16] text-[#0A0D07] font-semibold'
                              : 'bg-[#131713] border border-[#242C24] text-[#98A695] hover:text-[#F3F6F1]'
                          }`}
                        >
                          {label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2">
                  <div className="grid grid-cols-2 gap-1 flex-1">
                    {(['hollow', 'solid'] as ResizeFrameHandleFill[]).map((mode) => {
                      const active = cfg.handleFill === mode;
                      return (
                        <button
                          key={mode}
                          type="button"
                          onClick={() =>
                            updateFrame({
                              handleFill: mode,
                              presetId: undefined,
                              handleColor: mode === 'hollow' ? '#FFFFFF' : strokeCol,
                            })
                          }
                          className={`h-6 rounded text-[10px] capitalize cursor-pointer transition-colors ${
                            active
                              ? 'bg-[#84CC16] text-[#0A0D07] font-semibold'
                              : 'bg-[#131713] border border-[#242C24] text-[#98A695] hover:text-[#F3F6F1]'
                          }`}
                        >
                          {mode}
                        </button>
                      );
                    })}
                  </div>
                  <label className="relative h-6 w-8 rounded border border-[#2E382E] overflow-hidden cursor-pointer shrink-0" title="Handle Fill Color">
                    <input
                      type="color"
                      value={handleCol.startsWith('#') ? handleCol : '#FFFFFF'}
                      onChange={(e) => updateFrame({ handleColor: e.target.value }, true)}
                      className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                    />
                    <span
                      className="block w-full h-full"
                      style={{ backgroundColor: handleCol }}
                    />
                  </label>
                </div>

                {showNodeCount && (
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10px] text-[#98A695]">Node Count</span>
                    <div className="grid grid-cols-2 gap-1 w-28">
                      {([4, 8] as const).map((cnt) => {
                        const active = cfg.handleCount === cnt;
                        return (
                          <button
                            key={cnt}
                            type="button"
                            onClick={() => updateFrame({ handleCount: cnt, presetId: undefined })}
                            className={`h-6 rounded text-[10px] font-mono tabular-nums cursor-pointer transition-colors ${
                              active
                                ? 'bg-[#84CC16] text-[#0A0D07] font-semibold'
                                : 'bg-[#131713] border border-[#242C24] text-[#98A695] hover:text-[#F3F6F1]'
                            }`}
                          >
                            {cnt}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                <div className="space-y-1">
                  <div className="flex items-center justify-between text-[10px] text-[#98A695]">
                    <span>Handle Size</span>
                    <span className="font-mono tabular-nums text-[#CBD5C8]">{cfg.handleSize}px</span>
                  </div>
                  <input
                    type="range"
                    min={6}
                    max={32}
                    step={1}
                    value={cfg.handleSize}
                    onChange={(e) => updateFrame({ handleSize: Number(e.target.value) }, true)}
                    className="studio-range"
                  />
                </div>
              </div>

              {/* Inner Highlight Tint Fill */}
              <div className="space-y-1.5 pt-2 border-t border-[#1D231D]">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[10px] text-[#98A695]">Inner Highlight</span>
                  <div className="flex items-center gap-1.5">
                    <label className="relative h-6 w-8 rounded border border-[#2E382E] overflow-hidden cursor-pointer shrink-0">
                      <input
                        type="color"
                        value={fillCol.startsWith('#') ? fillCol : '#7CC4F2'}
                        onChange={(e) =>
                          updateFrame(
                            {
                              fillColor: e.target.value,
                              fillOpacity: (cfg.fillOpacity ?? 0) > 0.01 ? cfg.fillOpacity : 0.45,
                            },
                            true
                          )
                        }
                        className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                      />
                      <span
                        className="block w-full h-full"
                        style={{ backgroundColor: fillCol }}
                      />
                    </label>
                    <span className="text-[10px] font-mono tabular-nums text-[#CBD5C8] w-8 text-right">
                      {Math.round((cfg.fillOpacity ?? 0) * 100)}%
                    </span>
                  </div>
                </div>
                <input
                  type="range"
                  min={0}
                  max={100}
                  step={1}
                  value={Math.round((cfg.fillOpacity ?? 0) * 100)}
                  onChange={(e) =>
                    updateFrame(
                      {
                        fillColor:
                          Number(e.target.value) > 0 &&
                          (!cfg.fillColor || cfg.fillColor === 'transparent')
                            ? '#7CC4F2'
                            : cfg.fillColor,
                        fillOpacity: Number(e.target.value) / 100,
                      },
                      true
                    )
                  }
                  className="studio-range"
                />
              </div>
            </div>
          );
        })()}
        {(layer.type === 'star' || layer.type === 'badge') && (() => {
          const shapeType = layer.type === 'badge' ? 'badge' : 'star';
          const specs = getRadialShapeSpecs(shapeType);
          const cfg = resolveRadialShapeConfig(layer);
          const maxCornerR = getMaxRadialCornerRadius(cfg);
          const shownCornerR = Math.min(cfg.cornerRadius, maxCornerR);
          const step = maxCornerR >= 10 ? 1 : 0.1;
          const displayCornerR =
            maxCornerR >= 10 ? Math.round(shownCornerR) : Number(shownCornerR.toFixed(1));
          return (
            <div className="rounded-lg bg-[#090B09] border border-[#242C24] p-2.5 space-y-2.5">
              <div className="flex items-center justify-between text-[11px] font-medium text-[#F3F6F1]">
                <span>{shapeType === 'badge' ? 'Badge Shape' : 'Star Shape'}</span>
                <span className="font-mono tabular-nums text-[10px] text-[#A3E635]">
                  {cfg.points} pts · {Math.round(cfg.innerRatio * 100)}%
                  {displayCornerR > 0 ? ` · R ${displayCornerR}px` : ''}
                </span>
              </div>
              <div className="space-y-1">
                <div className="flex items-center justify-between text-[10px] text-[#98A695]">
                  <span>Points</span>
                  <span className="font-mono tabular-nums text-[#CBD5C8]">{cfg.points}</span>
                </div>
                <input
                  type="range"
                  min={specs.minPoints}
                  max={specs.maxPoints}
                  step={1}
                  value={cfg.points}
                  onChange={(e) => onUpdateLayerLive(layer.id, { starPoints: Number(e.target.value) })}
                  className="studio-range"
                />
                <div className="grid grid-cols-5 gap-1 pt-0.5">
                  {specs.presets.map((pts) => {
                    const active = cfg.points === pts;
                    return (
                      <button
                        key={pts}
                        type="button"
                        onClick={() => onUpdateLayer(layer.id, { starPoints: pts })}
                        className={`h-6 rounded text-[10px] font-mono tabular-nums cursor-pointer transition-colors ${
                          active
                            ? 'bg-[#84CC16] text-[#0A0D07] font-semibold'
                            : 'bg-[#131713] border border-[#242C24] text-[#98A695] hover:text-[#F3F6F1]'
                        }`}
                      >
                        {pts}
                      </button>
                    );
                  })}
                </div>
              </div>
              <div className="space-y-1">
                <div className="flex items-center justify-between text-[10px] text-[#98A695]">
                  <span>Inner Radius</span>
                  <span className="font-mono tabular-nums text-[#CBD5C8]">
                    {Math.round(cfg.innerRatio * 100)}%
                  </span>
                </div>
                <input
                  type="range"
                  min={Math.round(specs.minInnerRatio * 100)}
                  max={Math.round(specs.maxInnerRatio * 100)}
                  step={1}
                  value={Math.round(cfg.innerRatio * 100)}
                  onChange={(e) =>
                    onUpdateLayerLive(layer.id, { starInnerRatio: Number(e.target.value) / 100 })
                  }
                  className="studio-range"
                />
              </div>
              <div className="space-y-1">
                <div className="flex items-center justify-between text-[10px] text-[#98A695]">
                  <span>Corner Radius</span>
                  <div className="flex items-center gap-1.5">
                    {cfg.cornerRadius > 0 && (
                      <button
                        type="button"
                        onClick={() => onUpdateLayer(layer.id, { cornerRadius: 0 })}
                        title="Reset corner radius to sharp"
                        className="text-[10px] text-[#A3E635] hover:underline cursor-pointer"
                      >
                        Reset
                      </button>
                    )}
                    <span className="font-mono tabular-nums text-[#CBD5C8]">
                      {displayCornerR}px
                    </span>
                  </div>
                </div>
                <input
                  type="range"
                  min={0}
                  max={Math.max(step, maxCornerR)}
                  step={step}
                  value={shownCornerR}
                  disabled={maxCornerR < 0.2}
                  onChange={(e) =>
                    onUpdateLayerLive(layer.id, { cornerRadius: Number(e.target.value) })
                  }
                  className="studio-range disabled:opacity-40"
                />
              </div>
            </div>
          );
        })()}
        {canConvertShapeToPath(layer.type) && !layer.locked && onConvertShapeToPath && (
          <div className="rounded-lg bg-[#090B09] border border-[#242C24] px-2.5 py-2 flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 text-[11px] font-medium text-[#CBD5C8]">
              <PenTool className="w-3.5 h-3.5 text-[#A3E635]" />
              <span>Vector Editing</span>
            </div>
            <button
              type="button"
              onClick={() => onConvertShapeToPath(layer.id)}
              className="h-6 px-2 rounded-md border border-[#242C24] bg-[#131713] hover:border-[#84CC16]/60 hover:text-[#A3E635] text-[10.5px] font-medium text-[#F3F6F1] transition-colors cursor-pointer whitespace-nowrap"
            >
              Convert to Path
            </button>
          </div>
        )}
        {isMultiColorIcon && iconDef && (
          <IconColorSlotsEditor
            def={iconDef}
            iconColors={layer.iconColors}
            brandColors={brandKit.colors}
            onChangeLive={(iconColors) => onUpdateLayerLive(layer.id, { iconColors })}
            onCommit={(iconColors) => onUpdateLayer(layer.id, { iconColors })}
          />
        )}
        <div className="rounded-lg bg-[#090B09] border border-[#242C24] px-2.5 py-2 flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 min-w-0">
            <span
              className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                layer.blendMode && layer.blendMode !== 'source-over'
                  ? 'bg-[#84CC16]'
                  : 'bg-[#313B31]'
              }`}
            />
            <span className="text-[11px] font-medium text-[#CBD5C8] truncate">Blend Mode</span>
          </div>
          <select
            value={layer.blendMode || 'source-over'}
            onChange={(e) => onUpdateLayer(layer.id, { blendMode: e.target.value as BlendMode })}
            aria-label="Shape blend mode"
            className="h-7 px-2 rounded-md bg-[#131713] border border-[#242C24] hover:border-[#313B31] focus:border-[#84CC16] text-[11px] text-[#F3F6F1] outline-none cursor-pointer"
          >
            {BLEND_MODES.map((m) => (
              <option key={m.id} value={m.id} className="bg-[#131713]">
                {m.label}
              </option>
            ))}
          </select>
        </div>

        {!isMultiColorIcon && (
        <InspectorAccordion
          title="Fill & Color"
          icon={<PaintBucket className="w-3.5 h-3.5" />}
          open={Boolean(openSections.shapeFill)}
          onToggle={() => toggleSection('shapeFill')}
          summary={
            layer.fillGradient?.enabled
              ? 'Grad'
              : layer.fill === 'transparent'
                ? 'None'
                : layer.fill.toUpperCase()
          }
        >
          <GradientFillEditor
            solidLabel="Shape Fill"
            solidValue={layer.fill}
            gradient={layer.fillGradient}
            brandColors={brandKit.colors}
            allowNone
            handlesActive={editingGradientTarget === layer.id}
            onToggleHandles={
              onEditGradientChange
                ? () =>
                    onEditGradientChange(
                      editingGradientTarget === layer.id ? null : layer.id
                    )
                : undefined
            }
            onSaveSwatch={onSaveCustomSwatch}
            onSolidChange={(fill) => {
              if (editingGradientTarget === layer.id) onEditGradientChange?.(null);
              onUpdateLayer(layer.id, { fill });
            }}
            onGradientChange={(fillGradient) => {
              if (!fillGradient.enabled && editingGradientTarget === layer.id) {
                onEditGradientChange?.(null);
              }
              onUpdateLayerLive(layer.id, { fillGradient });
            }}
            onNoneChange={() => {
              const disabledGrad: GradientFill = {
                ...(layer.fillGradient || DEFAULT_GRADIENT),
                enabled: false,
              };
              const needsAutoOutline = layer.type !== 'line' && layer.strokeWidth <= 0;
              const fallbackOutline =
                layer.stroke && layer.stroke !== 'transparent'
                  ? layer.stroke
                  : layer.fill && layer.fill !== 'transparent'
                    ? layer.fill
                    : '#F3F6F1';
              onUpdateLayer(layer.id, {
                fill: 'transparent',
                fillGradient: disabledGrad,
                ...(needsAutoOutline
                  ? { strokeWidth: 2, stroke: fallbackOutline }
                  : {}),
              });
            }}
            onRestoreSolid={(hex) =>
              onUpdateLayer(layer.id, {
                fill: hex,
                fillGradient: {
                  ...(layer.fillGradient || DEFAULT_GRADIENT),
                  enabled: false,
                },
              })
            }
          />
          {layer.fill === 'transparent' && !layer.fillGradient?.enabled && layer.type !== 'line' && (
            <p className="text-[10px] text-[#637061] leading-snug pt-0.5">
              {layer.strokeWidth > 0
                ? 'Outline active so this shape stays visible on canvas.'
                : 'Add a border width below to outline this hollow shape.'}
            </p>
          )}
        </InspectorAccordion>
        )}

        {layer.type === 'line' ? (
          <InspectorAccordion
            title="Line Style & Arrows"
            icon={<Move className="w-3.5 h-3.5" />}
            open={Boolean(openSections.shapeBorder)}
            onToggle={() => toggleSection('shapeBorder')}
            active={
              (layer.strokeStyle && layer.strokeStyle !== 'solid') ||
              (layer.lineStartCap && layer.lineStartCap !== 'none') ||
              (layer.lineEndCap && layer.lineEndCap !== 'none')
            }
            summary={
              layer.strokeStyle && layer.strokeStyle !== 'solid'
                ? layer.strokeStyle[0].toUpperCase() + layer.strokeStyle.slice(1)
                : layer.lineEndCap && layer.lineEndCap !== 'none'
                  ? layer.lineEndCap[0].toUpperCase() + layer.lineEndCap.slice(1)
                  : 'Solid'
            }
          >
            <div className="space-y-2.5">
              <div className="space-y-1">
                <span className="text-[10px] text-[#637061]">Stroke Pattern</span>
                <div className="grid grid-cols-3 gap-1 p-0.5 rounded-md bg-[#090B09] border border-[#242C24]">
                  {(['solid', 'dashed', 'dotted'] as StrokeStyle[]).map((st) => {
                    const active = (layer.strokeStyle || 'solid') === st;
                    return (
                      <button
                        key={st}
                        type="button"
                        onClick={() => onUpdateLayer(layer.id, { strokeStyle: st })}
                        className={`h-6 rounded text-[10px] font-medium capitalize transition-colors cursor-pointer ${
                          active
                            ? 'bg-[#84CC16] text-[#0A0D07] font-semibold'
                            : 'text-[#98A695] hover:text-[#F3F6F1]'
                        }`}
                      >
                        {st}
                      </button>
                    );
                  })}
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <label className="space-y-1">
                  <span className="text-[10px] text-[#637061] block">Start Cap</span>
                  <select
                    value={layer.lineStartCap || 'none'}
                    onChange={(e) =>
                      onUpdateLayer(layer.id, { lineStartCap: e.target.value as LineEndpointCap })
                    }
                    className="w-full h-7 px-2 rounded-md bg-[#090B09] border border-[#242C24] text-[11px] text-[#F3F6F1] outline-none focus:border-[#84CC16] cursor-pointer"
                  >
                    <option value="none" className="bg-[#131713]">None</option>
                    <option value="arrow" className="bg-[#131713]">Arrow</option>
                    <option value="dot" className="bg-[#131713]">Dot</option>
                    <option value="bar" className="bg-[#131713]">Bar</option>
                  </select>
                </label>
                <label className="space-y-1">
                  <span className="text-[10px] text-[#637061] block">End Cap</span>
                  <select
                    value={layer.lineEndCap || 'none'}
                    onChange={(e) =>
                      onUpdateLayer(layer.id, { lineEndCap: e.target.value as LineEndpointCap })
                    }
                    className="w-full h-7 px-2 rounded-md bg-[#090B09] border border-[#242C24] text-[11px] text-[#F3F6F1] outline-none focus:border-[#84CC16] cursor-pointer"
                  >
                    <option value="none" className="bg-[#131713]">None</option>
                    <option value="arrow" className="bg-[#131713]">Arrow</option>
                    <option value="dot" className="bg-[#131713]">Dot</option>
                    <option value="bar" className="bg-[#131713]">Bar</option>
                  </select>
                </label>
              </div>
              <NumberField
                label="Thickness"
                value={Math.max(2, Math.round(layer.height))}
                min={2}
                max={48}
                onChange={(v) => onUpdateLayer(layer.id, { height: Math.max(2, Math.min(48, v)) })}
              />
            </div>
          </InspectorAccordion>
        ) : (
          <InspectorAccordion
            title="Border & Corners"
            icon={<Square className="w-3.5 h-3.5" />}
            open={Boolean(openSections.shapeBorder)}
            onToggle={() => toggleSection('shapeBorder')}
            active={
              layer.strokeWidth > 0 ||
              (layer.type === 'rect' &&
                (layer.cornerRadius > 0 || Boolean(layer.cornerRadii?.some((r) => r > 0))))
            }
            summary={
              layer.strokeWidth > 0
                ? `${Math.round(layer.strokeWidth)}px${layer.strokeStyle && layer.strokeStyle !== 'solid' ? ` · ${layer.strokeStyle}` : ''}`
                : layer.cornerRadii
                  ? 'Custom'
                  : `${Math.round(layer.cornerRadius)}r`
            }
          >
            <div className="grid grid-cols-2 gap-2">
              <NumberField
                label="Width"
                value={layer.strokeWidth}
                min={0}
                max={40}
                onChange={(v) =>
                  onUpdateLayer(layer.id, {
                    strokeWidth: Math.max(0, v),
                    stroke: layer.stroke === 'transparent' ? '#FFFFFF' : layer.stroke,
                  })
                }
              />
              {layer.type === 'rect' && (
                <div className="flex items-end gap-1">
                  <div className="flex-1 min-w-0">
                    <NumberField
                      label="Radius"
                      value={layer.cornerRadii ? layer.cornerRadii[0] : layer.cornerRadius}
                      min={0}
                      max={200}
                      onChange={(v) => {
                        const r = Math.max(0, v);
                        onUpdateLayer(layer.id, { cornerRadius: r, cornerRadii: undefined });
                      }}
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      if (layer.cornerRadii) {
                        onUpdateLayer(layer.id, {
                          cornerRadius: layer.cornerRadii[0],
                          cornerRadii: undefined,
                        });
                      } else {
                        const r = Math.max(0, Math.round(layer.cornerRadius));
                        onUpdateLayer(layer.id, { cornerRadii: [r, r, r, r] });
                      }
                    }}
                    className={`h-8 w-8 shrink-0 rounded-md border flex items-center justify-center transition-colors cursor-pointer ${
                      layer.cornerRadii
                        ? 'bg-[#84CC16]/20 border-[#84CC16] text-[#A3E635]'
                        : 'bg-[#090B09] border-[#242C24] text-[#98A695] hover:text-[#F3F6F1]'
                    }`}
                    title={layer.cornerRadii ? 'Link all corners' : 'Customize each corner radius'}
                    aria-label={layer.cornerRadii ? 'Link corners' : 'Unlink corners'}
                  >
                    {layer.cornerRadii ? (
                      <Unlink2 className="w-3.5 h-3.5" />
                    ) : (
                      <Link2 className="w-3.5 h-3.5" />
                    )}
                  </button>
                </div>
              )}
            </div>
            {layer.type === 'rect' && layer.cornerRadii && (
              <div className="grid grid-cols-2 gap-1.5 pt-0.5">
                {(
                  [
                    ['TL', 0],
                    ['TR', 1],
                    ['BL', 3],
                    ['BR', 2],
                  ] as const
                ).map(([lbl, idx]) => (
                  <NumberField
                    key={lbl}
                    label={lbl}
                    value={layer.cornerRadii![idx]}
                    min={0}
                    max={200}
                    onChange={(v) => {
                      const next: [number, number, number, number] = [...layer.cornerRadii!];
                      next[idx] = Math.max(0, v);
                      onUpdateLayer(layer.id, { cornerRadii: next });
                    }}
                  />
                ))}
              </div>
            )}
            {layer.strokeWidth > 0 && (
              <div className="space-y-2 pt-0.5">
                <div className="grid grid-cols-3 gap-1 p-0.5 rounded-md bg-[#090B09] border border-[#242C24]">
                  {(['solid', 'dashed', 'dotted'] as StrokeStyle[]).map((st) => {
                    const active = (layer.strokeStyle || 'solid') === st;
                    return (
                      <button
                        key={st}
                        type="button"
                        onClick={() => onUpdateLayer(layer.id, { strokeStyle: st })}
                        className={`h-6 rounded text-[10px] font-medium capitalize transition-colors cursor-pointer ${
                          active
                            ? 'bg-[#84CC16] text-[#0A0D07] font-semibold'
                            : 'text-[#98A695] hover:text-[#F3F6F1]'
                        }`}
                      >
                        {st}
                      </button>
                    );
                  })}
                </div>
                <label className="flex items-center justify-between h-8 px-2.5 rounded-md bg-[#090B09] border border-[#242C24] cursor-pointer">
                  <span className="text-[11px] text-[#98A695]">Border Color</span>
                  <input
                    type="color"
                    value={layer.stroke === 'transparent' ? '#FFFFFF' : layer.stroke}
                    onChange={(e) => onUpdateLayer(layer.id, { stroke: e.target.value })}
                    className="w-4 h-4 bg-transparent border-0 p-0 cursor-pointer"
                  />
                </label>
              </div>
            )}
          </InspectorAccordion>
        )}

        <InspectorAccordion
          title="Grain & Halftone"
          icon={<Grid3X3 className="w-3.5 h-3.5" />}
          open={Boolean(openSections.shapeGrain)}
          onToggle={() => toggleSection('shapeGrain')}
          active={shGrain.enabled}
          summary={shGrainSummary}
          trailingAction={
            <input
              type="checkbox"
              checked={shGrain.enabled}
              onChange={(e) => {
                const on = e.target.checked;
                onUpdateLayer(layer.id, { grainEffect: { ...shGrain, enabled: on } });
                if (on) setSectionOpen('shapeGrain', true);
              }}
              className="accent-[#84CC16] cursor-pointer"
              aria-label="Toggle shape Grain & Halftone"
            />
          }
        >
          <GrainEffectControls
            value={shGrain}
            onChange={(next, commit) => {
              if (commit) onUpdateLayer(layer.id, { grainEffect: next });
              else onUpdateLayerLive(layer.id, { grainEffect: next });
            }}
            hintText="Applies seeded dissolve grain, angled halftone dots, duotone tint, or color invert directly to this shape."
          />
        </InspectorAccordion>

        <OpacityFadeAccordion
          layer={layer}
          open={Boolean(openSections.shapeOpacityFade)}
          onToggle={() => toggleSection('shapeOpacityFade')}
          onSetOpen={(o) => setSectionOpen('shapeOpacityFade', o)}
          editingFadeLayerId={editingFadeLayerId}
          onEditFadeChange={onEditFadeChange}
          onUpdateLayer={onUpdateLayer}
          onUpdateLayerLive={onUpdateLayerLive}
        />

        {(layer.type === 'rect' || layer.type === 'circle') && (() => {
          const glass = normalizeFrostedGlass(layer.frostedGlass);
          return (
            <InspectorAccordion
              title="Frosted Glass"
              icon={<Droplets className="w-3.5 h-3.5" />}
              open={Boolean(openSections.shapeGlass)}
              onToggle={() => toggleSection('shapeGlass')}
              active={glass.enabled}
              summary={glass.enabled ? `${Math.round(glass.blur)}px` : 'Off'}
              trailingAction={
                <input
                  type="checkbox"
                  checked={glass.enabled}
                  onChange={(e) => {
                    const on = e.target.checked;
                    onUpdateLayer(layer.id, { frostedGlass: { ...glass, enabled: on } });
                    if (on) setSectionOpen('shapeGlass', true);
                  }}
                  className="accent-[#84CC16] cursor-pointer"
                  aria-label="Toggle Frosted Glass backdrop blur"
                />
              }
            >
              <div className="space-y-2.5">
                <div>
                  <div className="flex items-center justify-between text-[11px] text-[#98A695] mb-1">
                    <span>Blur</span>
                    <span className="font-mono tabular-nums text-[#E3E9E0]">
                      {Math.round(glass.blur)}px
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={40}
                    step={1}
                    value={glass.blur}
                    onChange={(e) =>
                      onUpdateLayerLive(layer.id, {
                        frostedGlass: { ...glass, enabled: true, blur: Number(e.target.value) },
                      })
                    }
                    onPointerUp={(e) =>
                      onUpdateLayer(layer.id, {
                        frostedGlass: {
                          ...glass,
                          enabled: true,
                          blur: Number((e.target as HTMLInputElement).value),
                        },
                      })
                    }
                    className="studio-range"
                  />
                </div>
                <div>
                  <div className="flex items-center justify-between text-[11px] text-[#98A695] mb-1">
                    <span>Tint Opacity</span>
                    <span className="font-mono tabular-nums text-[#E3E9E0]">
                      {Math.round(glass.tintOpacity)}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    step={1}
                    value={glass.tintOpacity}
                    onChange={(e) =>
                      onUpdateLayerLive(layer.id, {
                        frostedGlass: {
                          ...glass,
                          enabled: true,
                          tintOpacity: Number(e.target.value),
                        },
                      })
                    }
                    onPointerUp={(e) =>
                      onUpdateLayer(layer.id, {
                        frostedGlass: {
                          ...glass,
                          enabled: true,
                          tintOpacity: Number((e.target as HTMLInputElement).value),
                        },
                      })
                    }
                    className="studio-range"
                  />
                </div>
                <div>
                  <div className="flex items-center justify-between text-[11px] text-[#98A695] mb-1">
                    <span>Border Glow</span>
                    <span className="font-mono tabular-nums text-[#E3E9E0]">
                      {Math.round(glass.borderGlow)}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    step={1}
                    value={glass.borderGlow}
                    onChange={(e) =>
                      onUpdateLayerLive(layer.id, {
                        frostedGlass: {
                          ...glass,
                          enabled: true,
                          borderGlow: Number(e.target.value),
                        },
                      })
                    }
                    onPointerUp={(e) =>
                      onUpdateLayer(layer.id, {
                        frostedGlass: {
                          ...glass,
                          enabled: true,
                          borderGlow: Number((e.target as HTMLInputElement).value),
                        },
                      })
                    }
                    className="studio-range"
                  />
                </div>
                <p className="text-[10px] text-[#637061] leading-snug">
                  Blurs photos and layers behind this card using its fill color as tint, and exports cleanly to PNG/JPG.
                </p>
              </div>
            </InspectorAccordion>
          );
        })()}
      </div>
    );
  };

  return (
    <aside
      className={
        mobileMode
          ? 'w-full h-full bg-[#131713] flex flex-col overflow-hidden'
          : 'hidden lg:flex w-[286px] shrink-0 h-full border-l border-[#242C24] bg-[#131713] flex-col overflow-hidden'
      }
    >
      <div className="h-11 px-4 border-b border-[#242C24] flex items-center justify-between shrink-0">
        <h2
          className="text-xs font-semibold tracking-wide text-[#F3F6F1]"
          style={{ fontFamily: '"Plus Jakarta Sans", sans-serif' }}
        >
          {isMulti
            ? `${selectedLayers.length} Layers Selected`
            : selectedLayer
              ? selectedLayer.type === 'text'
                ? 'Text Properties'
                : selectedLayer.type === 'image'
                  ? 'Photo Properties'
                  : selectedLayer.type === 'icon'
                    ? 'Icon Properties'
                    : selectedLayer.type === 'path'
                      ? 'Vector Path Properties'
                      : 'Shape Properties'
              : 'Layers & Canvas'}
        </h2>
        <div className="flex items-center gap-1">
          {(isMulti || selectedLayer) && onOpenLayers && (
            <button
              type="button"
              onClick={onOpenLayers}
              className="p-1.5 rounded-md text-[#98A695] hover:text-[#A3E635] hover:bg-[#1A1F1A] cursor-pointer"
              title="Back to Layers"
              aria-label="Back to Layers"
            >
              <Layers className="w-3.5 h-3.5" />
            </button>
          )}
          {selectedLayer && (
            <>
              {onCopyStyle && (
                <button
                  type="button"
                  onClick={onCopyStyle}
                  className="p-1.5 rounded-md text-[#98A695] hover:text-[#A3E635] hover:bg-[#1A1F1A] cursor-pointer"
                  title="Copy Style (Ctrl+Shift+C)"
                >
                  <Paintbrush className="w-3.5 h-3.5" />
                </button>
              )}
              {onPasteStyle && (
                <button
                  type="button"
                  disabled={!hasCopiedStyle}
                  onClick={onPasteStyle}
                  className="p-1.5 rounded-md text-[#98A695] hover:text-[#A3E635] hover:bg-[#1A1F1A] disabled:opacity-30 cursor-pointer"
                  title="Paste Style (Ctrl+Shift+V)"
                >
                  <ClipboardPaste className="w-3.5 h-3.5" />
                </button>
              )}
              {selectedLayer.groupId && (
                <button
                  type="button"
                  onClick={onUngroupSelected}
                  className="p-1.5 rounded-md text-[#A3E635] hover:bg-[#1A1F1A] cursor-pointer"
                  title="Ungroup (Ctrl+Shift+G)"
                >
                  <Ungroup className="w-3.5 h-3.5" />
                </button>
              )}
              <button
                type="button"
                onClick={() => onUpdateLayer(selectedLayer.id, { locked: !selectedLayer.locked })}
                className="p-1.5 rounded-md text-[#98A695] hover:text-[#F3F6F1] hover:bg-[#1A1F1A] cursor-pointer"
                title={selectedLayer.locked ? 'Unlock' : 'Lock layer'}
              >
                {selectedLayer.locked ? (
                  <Lock className="w-3.5 h-3.5 text-[#F59E0B]" />
                ) : (
                  <Unlock className="w-3.5 h-3.5" />
                )}
              </button>
              {slideCount > 1 && onApplyLayerToAllSlides && (
                <button
                  type="button"
                  onClick={() => onApplyLayerToAllSlides(selectedLayer.id)}
                  className="p-1.5 rounded-md text-[#98A695] hover:text-[#A3E635] hover:bg-[#1A1F1A] cursor-pointer"
                  title="Copy layer to all slides"
                >
                  <Layers className="w-3.5 h-3.5" />
                </button>
              )}
              <button
                type="button"
                onClick={onDuplicateSelected}
                className="p-1.5 rounded-md text-[#98A695] hover:text-[#F3F6F1] hover:bg-[#1A1F1A] cursor-pointer"
                title="Duplicate layer"
              >
                <Copy className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={onDeleteSelected}
                className="p-1.5 rounded-md text-[#98A695] hover:text-[#EF4444] hover:bg-[#2A1619] cursor-pointer"
                title="Delete layer"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </>
          )}
          {!mobileMode && onHidePanel && (
            <button
              type="button"
              onClick={onHidePanel}
              className="p-1.5 -mr-1 rounded-md text-[#98A695] hover:text-[#F3F6F1] hover:bg-[#1A1F1A] cursor-pointer"
              title="Hide right panel (Ctrl+Shift+\)"
              aria-label="Hide right panel"
            >
              <PanelRightClose className="w-3.5 h-3.5" />
            </button>
          )}
          {mobileMode && onClose && (
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 -mr-1 rounded-md text-[#98A695] hover:text-[#F3F6F1] hover:bg-[#1A1F1A] cursor-pointer"
              aria-label="Close properties"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      <div className="flex-1 overflow-y-auto studio-scroll no-scrollbar-x px-3.5 py-3 space-y-3">
        {isMulti ? (
          renderMultiSettings()
        ) : !selectedLayer ? (
          <div className="space-y-4">
            {onSelectLayer &&
              onToggleVisibility &&
              onToggleLock &&
              onMoveLayer &&
              onReorderLayer &&
              onRenameLayer &&
              onDuplicateLayerById &&
              onDeleteLayerById && (
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.06em] text-[#CBD5C8]">
                      <Layers className="w-3.5 h-3.5 text-[#A3E635]" />
                      Layers
                    </span>
                    <span className="font-mono tabular-nums text-[10px] px-1.5 py-0.5 rounded bg-[#1A1F1A] border border-[#242C24] text-[#98A695]">
                      {allLayers.length}
                    </span>
                  </div>
                  <div className="max-h-[42vh] overflow-y-auto studio-scroll pr-1">
                    <LayerStackPanel
                      layers={allLayers}
                      selectedLayerIds={selectedLayerIds}
                      compact={mobileMode}
                      onSelectLayer={onSelectLayer}
                      onToggleVisibility={onToggleVisibility}
                      onToggleLock={onToggleLock}
                      onMoveLayer={onMoveLayer}
                      onReorderLayer={onReorderLayer}
                      onRenameLayer={onRenameLayer}
                      onDuplicateLayer={onDuplicateLayerById}
                      onDeleteLayer={onDeleteLayerById}
                      onGroupSelected={onGroupSelected}
                      onUngroupSelected={onUngroupSelected}
                      onReleaseClippingMask={onReleaseClippingMask}
                    />
                  </div>
                </div>
              )}

            <div className="pt-3.5 border-t border-[#242C24] space-y-3">
              <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.06em] text-[#CBD5C8]">
                <Palette className="w-3.5 h-3.5 text-[#A3E635]" />
                Canvas
              </div>
              {renderCanvasSettings()}
            </div>
          </div>
        ) : (
          <>
            <AlignToolbar count={1} onAlign={onAlignSelection} />

            <div className="pt-2.5 border-t border-[#242C24]">
              {selectedLayer.type === 'text' && renderTextSettings(selectedLayer)}
              {selectedLayer.type === 'image' && renderImageSettings(selectedLayer)}
              {(selectedLayer.type === 'rect' ||
                selectedLayer.type === 'circle' ||
                selectedLayer.type === 'line' ||
                selectedLayer.type === 'arrow' ||
                selectedLayer.type === 'star' ||
                selectedLayer.type === 'badge' ||
                selectedLayer.type === 'icon' ||
                selectedLayer.type === 'path') &&
                renderShapeSettings(selectedLayer)}
            </div>

            {/* Unified Collapsible Effects & Transform */}
            <div className="space-y-1.5">
              <InspectorAccordion
                title="Drop Shadow & Angle"
                icon={<SunMedium className="w-3.5 h-3.5" />}
                open={Boolean(openSections.shadow)}
                onToggle={() => toggleSection('shadow')}
                active={Boolean(selectedLayer.shadowEnabled)}
                summary={formatShadowSummary(selectedLayer)}
                trailingAction={
                  <input
                    type="checkbox"
                    checked={Boolean(selectedLayer.shadowEnabled)}
                    onChange={(e) => {
                      const on = e.target.checked;
                      const cfg = getNormalizedShadow(selectedLayer);
                      onUpdateLayer(selectedLayer.id, {
                        shadowEnabled: on,
                        shadowColor: cfg.color,
                        shadowBlur: cfg.blur,
                        shadowSpread: cfg.spread,
                        shadowOffsetX: cfg.offsetX,
                        shadowOffsetY: cfg.offsetY,
                        shadowOpacity: cfg.opacity,
                        shadowForStroke: cfg.forStroke,
                      });
                      if (on) setSectionOpen('shadow', true);
                    }}
                    className="accent-[#84CC16] cursor-pointer"
                    aria-label="Toggle Drop Shadow"
                  />
                }
              >
                <DropShadowEditor
                  layer={selectedLayer}
                  shadowedLayerCount={allLayers.filter((l) => l.shadowEnabled && !l.locked).length}
                  onApplyGlobalLight={onApplyGlobalShadowAngle}
                  onUpdate={(patch) => onUpdateLayer(selectedLayer.id, patch)}
                  onUpdateLive={(patch) => onUpdateLayerLive(selectedLayer.id, patch)}
                />
              </InspectorAccordion>

              <InspectorAccordion
                title="Blend Mode"
                icon={<SlidersHorizontal className="w-3.5 h-3.5" />}
                open={Boolean(openSections.blendMode)}
                onToggle={() => toggleSection('blendMode')}
                active={Boolean(selectedLayer.blendMode && selectedLayer.blendMode !== 'source-over')}
                summary={
                  selectedLayer.blendMode && selectedLayer.blendMode !== 'source-over'
                    ? BLEND_MODES.find((m) => m.id === selectedLayer.blendMode)?.label || 'Blend'
                    : 'Normal'
                }
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] text-[#98A695]">Composite Mode</span>
                  <select
                    value={selectedLayer.blendMode || 'source-over'}
                    onChange={(e) =>
                      onUpdateLayer(selectedLayer.id, { blendMode: e.target.value as BlendMode })
                    }
                    className="h-8 px-2 rounded-md bg-[#090B09] border border-[#242C24] text-xs text-[#F3F6F1] outline-none focus:border-[#84CC16]"
                  >
                    {BLEND_MODES.map((m) => (
                      <option key={m.id} value={m.id} className="bg-[#131713]">
                        {m.label}
                      </option>
                    ))}
                  </select>
                </div>
              </InspectorAccordion>

              <InspectorAccordion
                title="Position & Size"
                icon={<Move className="w-3.5 h-3.5" />}
                open={Boolean(openSections.transform)}
                onToggle={() => toggleSection('transform')}
                summary={`${Math.round(selectedLayer.width)}×${Math.round(selectedLayer.height)}`}
              >
                <div className="grid grid-cols-2 gap-2">
                  <NumberField
                    label="X"
                    value={Math.round(selectedLayer.x)}
                    onChange={(v) => onUpdateLayer(selectedLayer.id, { x: v })}
                  />
                  <NumberField
                    label="Y"
                    value={Math.round(selectedLayer.y)}
                    onChange={(v) => onUpdateLayer(selectedLayer.id, { y: v })}
                  />
                  <NumberField
                    label="W"
                    value={Math.round(selectedLayer.width)}
                    min={12}
                    onChange={(v) => onUpdateLayer(selectedLayer.id, { width: Math.max(12, v) })}
                  />
                  <NumberField
                    label="H"
                    value={Math.round(selectedLayer.height)}
                    min={2}
                    onChange={(v) => onUpdateLayer(selectedLayer.id, { height: Math.max(2, v) })}
                  />
                  <NumberField
                    label="°"
                    value={Math.round(selectedLayer.rotation)}
                    min={-360}
                    max={360}
                    onChange={(v) => onUpdateLayer(selectedLayer.id, { rotation: v })}
                  />
                  <div className="flex items-center justify-between gap-1.5 h-8 px-2.5 rounded-md bg-[#090B09] border border-[#242C24]">
                    <span className="text-[10px] text-[#637061]">α</span>
                    <span className="text-xs font-mono tabular-nums text-[#F3F6F1]">
                      {Math.round(selectedLayer.opacity * 100)}%
                    </span>
                  </div>
                </div>
                <div>
                  <div className="flex justify-between text-[11px] text-[#98A695] mb-1">
                    <span>Layer Opacity</span>
                    <span className="font-mono tabular-nums">
                      {Math.round(selectedLayer.opacity * 100)}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0.05}
                    max={1}
                    step={0.01}
                    value={selectedLayer.opacity}
                    onChange={(e) =>
                      onUpdateLayerLive(selectedLayer.id, { opacity: Number(e.target.value) })
                    }
                    className="studio-range"
                  />
                </div>
                <div className="grid grid-cols-2 gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => onBringToFront(selectedLayer.id)}
                    className="h-8 rounded-md bg-[#1A1F1A] hover:bg-[#222922] border border-[#242C24] text-[11px] text-[#CBD5C8] flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <ArrowUpToLine className="w-3.5 h-3.5" />
                    Bring Front
                  </button>
                  <button
                    type="button"
                    onClick={() => onSendToBack(selectedLayer.id)}
                    className="h-8 rounded-md bg-[#1A1F1A] hover:bg-[#222922] border border-[#242C24] text-[11px] text-[#CBD5C8] flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <ArrowDownToLine className="w-3.5 h-3.5" />
                    Send Back
                  </button>
                </div>
              </InspectorAccordion>
            </div>
          </>
        )}
      </div>
    </aside>
  );
};
