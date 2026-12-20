import React, { useMemo } from 'react';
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
} from 'lucide-react';
import type {
  BlendMode,
  BlurMode,
  BrandKit,
  CanvasConfig,
  CanvasLayer,
  GoogleFontMeta,
  GradientFill,
  ImageBlurConfig,
  ImageFrameShape,
  ImageLayer,
  ShapeLayer,
  TextEffect3D,
  TextLayer,
} from '../types/editor';
import { GRADIENT_PRESETS, QUICK_SWATCHES, SOLID_BACKGROUNDS } from '../lib/presets';
import { PHOTO_FILTER_PRESETS, type AlignAction } from '../lib/layoutUtils';
import {
  createDefaultFieldPins,
  makeBlurPinId,
  normalizeBlurConfig,
} from '../lib/blurEngine';
import {
  TEXT_EFFECT_PRESETS,
  buildCssTextEffectStyle,
  normalizeTextEffect3D,
} from '../lib/textEffects';
import { GoogleFontPicker } from './GoogleFontPicker';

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
  onUpdateLayer: (id: string, patch: Partial<CanvasLayer>) => void;
  onUpdateLayerLive: (id: string, patch: Partial<CanvasLayer>) => void;
  onAlignSelection: (action: AlignAction) => void;
  onDuplicateSelected: () => void;
  onDeleteSelected: () => void;
  onBringToFront: (id: string) => void;
  onSendToBack: (id: string) => void;
  onFitImageToCanvas: (id: string) => void;
  onBatchOpacity: (opacity: number) => void;
  onSaveCustomSwatch: (hex: string) => void;
  onGroupSelected: () => void;
  onUngroupSelected: () => void;
  onOpenBrandKit: () => void;
  blurOverlayActive?: boolean;
  activeBlurPinId?: string | null;
  onToggleBlurOverlay?: (layerId: string | null) => void;
  onSelectBlurPin?: (pinId: string | null) => void;
  onFitTextBox?: (layerId: string) => void;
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

const GradientFillEditor: React.FC<{
  solidLabel: string;
  solidValue: string;
  gradient?: GradientFill;
  brandColors?: string[];
  onSaveSwatch?: (hex: string) => void;
  onSolidChange: (hex: string) => void;
  onGradientChange: (next: GradientFill) => void;
}> = ({
  solidLabel,
  solidValue,
  gradient,
  brandColors,
  onSaveSwatch,
  onSolidChange,
  onGradientChange,
}) => {
  const g = gradient || DEFAULT_GRADIENT;
  return (
    <div className="space-y-2.5">
      <div className="flex items-center justify-between">
        <span className="text-[11px] font-medium text-[#98A695]">{solidLabel}</span>
        <div className="flex items-center gap-0.5 p-0.5 rounded-md bg-[#090B09] border border-[#242C24]">
          <button
            type="button"
            onClick={() => onGradientChange({ ...g, enabled: false })}
            className={`px-2 py-0.5 text-[10px] rounded transition-colors cursor-pointer ${
              !g.enabled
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

      {!g.enabled ? (
        <ColorField
          label="Color"
          value={solidValue}
          onChange={onSolidChange}
          brandColors={brandColors}
          onSaveSwatch={onSaveSwatch}
        />
      ) : (
        <div className="space-y-2.5">
          <div className="grid grid-cols-2 gap-2">
            <label className="flex items-center justify-between h-8 px-2 rounded-md bg-[#090B09] border border-[#242C24] cursor-pointer">
              <span className="text-[10px] text-[#637061]">From</span>
              <input
                type="color"
                value={g.from}
                onChange={(e) => onGradientChange({ ...g, from: e.target.value })}
                className="w-4 h-4 bg-transparent border-0 p-0 cursor-pointer"
              />
            </label>
            <label className="flex items-center justify-between h-8 px-2 rounded-md bg-[#090B09] border border-[#242C24] cursor-pointer">
              <span className="text-[10px] text-[#637061]">To</span>
              <input
                type="color"
                value={g.to}
                onChange={(e) => onGradientChange({ ...g, to: e.target.value })}
                className="w-4 h-4 bg-transparent border-0 p-0 cursor-pointer"
              />
            </label>
          </div>
          <div>
            <div className="flex justify-between text-[10px] text-[#637061] mb-1">
              <span>Gradient Angle</span>
              <span className="font-mono tabular-nums">{g.angle}°</span>
            </div>
            <input
              type="range"
              min={0}
              max={360}
              value={g.angle}
              onChange={(e) => onGradientChange({ ...g, angle: Number(e.target.value) })}
              className="studio-range"
            />
          </div>
          <div className="grid grid-cols-4 gap-1.5">
            {GRADIENT_PRESETS.slice(0, 4).map((preset) => (
              <button
                key={preset.name}
                type="button"
                onClick={() =>
                  onGradientChange({
                    enabled: true,
                    from: preset.from,
                    to: preset.to,
                    angle: preset.angle,
                  })
                }
                className="h-6 rounded border border-white/15 hover:border-[#84CC16] transition-colors cursor-pointer"
                style={{
                  background: `linear-gradient(${preset.angle}deg, ${preset.from}, ${preset.to})`,
                }}
                title={preset.name}
              />
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

const DropShadowEditor: React.FC<{
  layer: CanvasLayer;
  onUpdate: (patch: Partial<CanvasLayer>) => void;
  onUpdateLive: (patch: Partial<CanvasLayer>) => void;
}> = ({ layer, onUpdate, onUpdateLive }) => {
  const enabled = Boolean(layer.shadowEnabled);
  const color =
    layer.shadowColor && layer.shadowColor.startsWith('#') ? layer.shadowColor : '#000000';
  const blur = layer.shadowBlur ?? 16;
  const offsetX = layer.shadowOffsetX ?? 0;
  const offsetY = layer.shadowOffsetY ?? 8;
  const opacity = layer.shadowOpacity ?? 0.55;

  return (
    <div className="space-y-2.5">
      <div className="flex items-center justify-between">
        <span className="text-[11px] font-medium text-[#98A695]">Drop Shadow</span>
        <input
          type="checkbox"
          checked={enabled}
          onChange={(e) =>
            onUpdate({
              shadowEnabled: e.target.checked,
              shadowColor: color,
              shadowBlur: blur,
              shadowOffsetX: offsetX,
              shadowOffsetY: offsetY,
              shadowOpacity: opacity,
            })
          }
          className="accent-[#84CC16] cursor-pointer"
        />
      </div>

      {enabled && (
        <div className="space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] text-[#98A695]">Color</span>
            <label className="flex items-center gap-2 h-7 px-2 rounded-md bg-[#090B09] border border-[#242C24] cursor-pointer">
              <input
                type="color"
                value={color}
                onChange={(e) => onUpdateLive({ shadowColor: e.target.value })}
                className="w-4 h-4 rounded-sm border-0 bg-transparent cursor-pointer p-0"
              />
              <span className="text-[11px] font-mono text-[#E3E9E0] uppercase">{color}</span>
            </label>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <div className="flex justify-between text-[10px] text-[#637061] mb-1">
                <span>Blur</span>
                <span className="font-mono tabular-nums">{blur}px</span>
              </div>
              <input
                type="range"
                min={0}
                max={60}
                value={blur}
                onChange={(e) => onUpdateLive({ shadowBlur: Number(e.target.value) })}
                className="studio-range"
              />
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
                step={0.05}
                value={opacity}
                onChange={(e) => onUpdateLive({ shadowOpacity: Number(e.target.value) })}
                className="studio-range"
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <div className="flex justify-between text-[10px] text-[#637061] mb-1">
                <span>Offset X</span>
                <span className="font-mono tabular-nums">{offsetX}px</span>
              </div>
              <input
                type="range"
                min={-50}
                max={50}
                value={offsetX}
                onChange={(e) => onUpdateLive({ shadowOffsetX: Number(e.target.value) })}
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
                min={-50}
                max={50}
                value={offsetY}
                onChange={(e) => onUpdateLive({ shadowOffsetY: Number(e.target.value) })}
                className="studio-range"
              />
            </div>
          </div>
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
              {value.slice(0, 7)}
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
  onUpdateLayer,
  onUpdateLayerLive,
  onAlignSelection,
  onDuplicateSelected,
  onDeleteSelected,
  onBringToFront,
  onSendToBack,
  onFitImageToCanvas,
  onBatchOpacity,
  onSaveCustomSwatch,
  onGroupSelected,
  onUngroupSelected,
  onOpenBrandKit,
  blurOverlayActive = false,
  activeBlurPinId = null,
  onToggleBlurOverlay,
  onSelectBlurPin,
  onFitTextBox,
  onHidePanel,
  mobileMode = false,
  onClose,
}) => {
  const selectedLayer = selectedLayers.length === 1 ? selectedLayers[0] : null;
  const isMulti = selectedLayers.length > 1;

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
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-2">
              <label className="flex items-center justify-between h-8 px-2 rounded-md bg-[#090B09] border border-[#242C24] cursor-pointer">
                <span className="text-[10px] text-[#637061]">From</span>
                <input
                  type="color"
                  value={canvas.backgroundGradient.from}
                  onChange={(e) =>
                    onUpdateCanvas({
                      backgroundGradient: {
                        ...canvas.backgroundGradient,
                        from: e.target.value,
                      },
                    })
                  }
                  className="w-4 h-4 bg-transparent border-0 p-0 cursor-pointer"
                />
              </label>
              <label className="flex items-center justify-between h-8 px-2 rounded-md bg-[#090B09] border border-[#242C24] cursor-pointer">
                <span className="text-[10px] text-[#637061]">To</span>
                <input
                  type="color"
                  value={canvas.backgroundGradient.to}
                  onChange={(e) =>
                    onUpdateCanvas({
                      backgroundGradient: {
                        ...canvas.backgroundGradient,
                        to: e.target.value,
                      },
                    })
                  }
                  className="w-4 h-4 bg-transparent border-0 p-0 cursor-pointer"
                />
              </label>
            </div>
            <div>
              <div className="flex items-center justify-between text-[11px] text-[#98A695] mb-1">
                <span>Angle</span>
                <span className="font-mono tabular-nums">{canvas.backgroundGradient.angle}°</span>
              </div>
              <input
                type="range"
                min={0}
                max={360}
                value={canvas.backgroundGradient.angle}
                onChange={(e) =>
                  onUpdateCanvas({
                    backgroundGradient: {
                      ...canvas.backgroundGradient,
                      angle: Number(e.target.value),
                    },
                  })
                }
                className="studio-range"
              />
            </div>
            <div className="grid grid-cols-4 gap-1.5">
              {GRADIENT_PRESETS.map((preset) => (
                <button
                  key={preset.name}
                  type="button"
                  onClick={() =>
                    onUpdateCanvas({
                      backgroundGradient: {
                        enabled: true,
                        from: preset.from,
                        to: preset.to,
                        angle: preset.angle,
                      },
                    })
                  }
                  className="h-8 rounded-md border border-white/15 hover:border-[#84CC16] transition-colors cursor-pointer"
                  style={{
                    background: `linear-gradient(${preset.angle}deg, ${preset.from}, ${preset.to})`,
                  }}
                  title={preset.name}
                />
              ))}
            </div>
          </div>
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

    return (
      <div className="space-y-4">
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <SectionTitle>Text Content</SectionTitle>
            <span className="text-[10px] text-[#637061] mb-2">Double-click / Enter</span>
          </div>
          <textarea
            rows={3}
            value={layer.text}
            onChange={(e) => onUpdateLayerLive(layer.id, { text: e.target.value })}
            className="w-full rounded-lg bg-[#090B09] border border-[#242C24] focus:border-[#84CC16] outline-none p-2.5 text-xs text-[#F3F6F1] leading-relaxed resize-y"
          />

          {/* Auto-Fit Bounding Box */}
          <div className="flex items-center justify-between gap-2 pt-0.5">
            <label className="inline-flex items-center gap-1.5 text-[11px] text-[#CBD5C8] cursor-pointer">
              <input
                type="checkbox"
                checked={autoFit}
                onChange={(e) => {
                  const checked = e.target.checked;
                  onUpdateLayer(layer.id, { autoFitBox: checked });
                  if (checked) onFitTextBox?.(layer.id);
                }}
                className="accent-[#84CC16] cursor-pointer"
              />
              Auto-Fit Box
            </label>
            <button
              type="button"
              onClick={() => onFitTextBox?.(layer.id)}
              className="h-7 px-2.5 rounded-md bg-[#1A1F1A] hover:bg-[#222922] border border-[#242C24] hover:border-[#84CC16]/50 text-[10px] font-medium text-[#A3E635] inline-flex items-center gap-1 transition-colors cursor-pointer"
              title="Resize text box tightly around the text"
            >
              <ScanText className="w-3 h-3" />
              Fit Text
            </button>
          </div>
        </div>

        <div className="pt-3 border-t border-[#242C24] space-y-2.5">
          <div className="flex items-center justify-between pl-0.5">
            <SectionTitle>Google Fonts</SectionTitle>
            <button
              type="button"
              onClick={onOpenBrandKit}
              className="inline-flex items-center gap-1 text-[10px] text-[#A3E635] hover:underline mb-2 cursor-pointer"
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
        </div>

        {/* Curved / Circular Text Effect */}
        <div className="pt-3 border-t border-[#242C24] space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-medium text-[#98A695]">
              Curved Text
            </span>
            <span className="text-[11px] font-mono tabular-nums text-[#A3E635]">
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
          <p className="text-[10px] text-[#637061] leading-snug">
            Positive curves up, negative curves down, <span className="font-mono text-[#CBD5C8]">±360°</span> forms a full circle.
          </p>
        </div>

        <div className="pt-3 border-t border-[#242C24]">
          <GradientFillEditor
            solidLabel="Text Color"
            solidValue={layer.fill}
            gradient={layer.fillGradient}
            brandColors={brandKit.colors}
            onSaveSwatch={onSaveCustomSwatch}
            onSolidChange={(fill) => onUpdateLayer(layer.id, { fill })}
            onGradientChange={(fillGradient) => onUpdateLayerLive(layer.id, { fillGradient })}
          />
        </div>

        {/* Text Outline / Stroke */}
        <div className="pt-3 border-t border-[#242C24] space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-medium text-[#98A695]">Text Outline</span>
            <input
              type="checkbox"
              checked={layer.strokeWidth > 0}
              onChange={(e) =>
                onUpdateLayer(layer.id, {
                  strokeWidth: e.target.checked ? 4 : 0,
                  stroke: layer.stroke || '#000000',
                })
              }
              className="accent-[#84CC16] cursor-pointer"
            />
          </div>
          {layer.strokeWidth > 0 && (
            <div className="space-y-2">
              <label className="flex items-center justify-between h-8 px-2.5 rounded-md bg-[#090B09] border border-[#242C24] cursor-pointer">
                <span className="text-[11px] text-[#98A695]">Outline Color</span>
                <input
                  type="color"
                  value={layer.stroke.startsWith('#') ? layer.stroke : '#000000'}
                  onChange={(e) => onUpdateLayerLive(layer.id, { stroke: e.target.value })}
                  className="w-4 h-4 bg-transparent border-0 p-0 cursor-pointer"
                />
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

        {/* 3D Outline & Layered Text Effects */}
        {(() => {
          const fx = normalizeTextEffect3D(layer.effect3d);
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

          const angleShortcuts = [
            { label: '→', angle: 0 },
            { label: '↘', angle: 45 },
            { label: '↓', angle: 90 },
            { label: '↙', angle: 135 },
          ];

          return (
            <div className="pt-3 border-t border-[#242C24] space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-medium text-[#98A695] inline-flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-[#A3E635]" />
                  3D & Outline Effects
                </span>
                <div className="flex items-center gap-2">
                  {fx.enabled && (
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateLayer(layer.id, {
                          effect3d: { ...fx, enabled: false, presetId: 'none' },
                        })
                      }
                      className="text-[10px] text-[#7D8C7B] hover:text-[#FCA5A5] cursor-pointer"
                      title="Disable 3D effect"
                    >
                      Reset
                    </button>
                  )}
                  <input
                    type="checkbox"
                    checked={fx.enabled}
                    onChange={(e) => {
                      if (e.target.checked && fx.presetId === 'none') {
                        const def = TEXT_EFFECT_PRESETS[0];
                        onUpdateLayer(layer.id, {
                          fill: def.fill,
                          stroke: def.stroke,
                          strokeWidth: Math.max(layer.strokeWidth, def.strokeWidth),
                          effect3d: { ...def.effect3d },
                        });
                      } else {
                        updateFx({ enabled: e.target.checked }, true);
                      }
                    }}
                    className="accent-[#84CC16] cursor-pointer"
                  />
                </div>
              </div>

              {/* 1-Click Preset Grid */}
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
                          stroke: preset.stroke,
                          strokeWidth: preset.strokeWidth,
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
                <div className="space-y-3 pt-1">
                  {/* Direct Text Outline Toggle (so users can easily keep 3D text with no outline) */}
                  <div className="flex items-center justify-between gap-2 px-2.5 py-2 rounded-md bg-[#090B09] border border-[#242C24]">
                    <div>
                      <div className="text-[11px] font-medium text-[#CBD5C8]">Text Outline</div>
                      <div className="text-[9px] text-[#637061]">
                        {layer.strokeWidth > 0 ? `${layer.strokeWidth}px stroke` : 'No outline on text'}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateLayer(layer.id, {
                          strokeWidth: layer.strokeWidth > 0 ? 0 : 4,
                          stroke: layer.stroke || '#000000',
                        })
                      }
                      className={`h-6 px-2 rounded text-[10px] font-medium border transition-colors cursor-pointer ${
                        layer.strokeWidth > 0
                          ? 'bg-[#84CC16]/15 border-[#84CC16] text-[#A3E635]'
                          : 'bg-[#131713] border-[#313B31] text-[#98A695] hover:text-[#F3F6F1]'
                      }`}
                    >
                      {layer.strokeWidth > 0 ? 'On' : 'No Outline'}
                    </button>
                  </div>

                  {/* Depth */}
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

                  {/* Angle + Quick Direction Buttons */}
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
                            className={`h-6 rounded text-[11px] font-mono border transition-colors cursor-pointer ${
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

                  {/* Extrude Colors (Solid / Gradient) */}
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

                  {/* Outer / Second Outline */}
                  <div className="pt-2 border-t border-[#242C24]/70 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-medium text-[#CBD5C8]">
                        Outer Outline
                      </span>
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
                            <span className="font-mono tabular-nums">
                              {fx.outerStrokeWidth}px
                            </span>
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

                  {/* Hollow & Neon Toggles */}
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
            </div>
          );
        })()}

        <div className="pt-3 border-t border-[#242C24] space-y-2.5">
          <div className="flex items-center justify-between">
            <SectionTitle>Text Box Background</SectionTitle>
            <input
              type="checkbox"
              checked={layer.backgroundOpacity > 0}
              onChange={(e) =>
                onUpdateLayer(layer.id, {
                  backgroundOpacity: e.target.checked ? 0.75 : 0,
                })
              }
              className="accent-[#84CC16] cursor-pointer"
            />
          </div>
          {layer.backgroundOpacity > 0 && (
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
          )}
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

    return (
      <div className="space-y-4">
        <div className="grid grid-cols-3 gap-1.5">
          <button
            type="button"
            onClick={() => onFitImageToCanvas(layer.id)}
            className="col-span-3 h-8 rounded-lg bg-[#1A1F1A] hover:bg-[#222922] border border-[#242C24] text-xs font-medium text-[#F3F6F1] flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
          >
            <Maximize className="w-3.5 h-3.5" />
            Fit to Canvas
          </button>
          <button
            type="button"
            onClick={() => onUpdateLayer(layer.id, { flipX: !layer.flipX })}
            className={`h-8 rounded-md border text-[11px] flex items-center justify-center gap-1 transition-colors cursor-pointer ${
              layer.flipX
                ? 'bg-[#84CC16]/20 border-[#84CC16] text-[#A3E635]'
                : 'bg-[#1A1F1A] border-[#242C24] text-[#CBD5C8] hover:text-[#F3F6F1]'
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
                : 'bg-[#1A1F1A] border-[#242C24] text-[#CBD5C8] hover:text-[#F3F6F1]'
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
            className="h-8 rounded-md bg-[#1A1F1A] border border-[#242C24] text-[11px] text-[#CBD5C8] hover:text-[#F3F6F1] flex items-center justify-center gap-1 cursor-pointer"
            title="Reset Crop"
          >
            <RotateCcw className="w-3 h-3" />
            Crop
          </button>
        </div>

        {/* Photo Frame Mask Shape */}
        <div className="pt-3 border-t border-[#242C24]">
          <SectionTitle>Photo Frame (Mask Shape)</SectionTitle>
          <div className="grid grid-cols-4 gap-1.5">
            {FRAME_SHAPES.map((fs) => {
              const active = (layer.frameShape || 'none') === fs.id;
              return (
                <button
                  key={fs.id}
                  type="button"
                  onClick={() => onUpdateLayer(layer.id, { frameShape: fs.id })}
                  className={`h-8 px-1 rounded-md border text-[10px] font-medium truncate transition-colors cursor-pointer ${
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

        {/* Filter Presets */}
        <div className="pt-3 border-t border-[#242C24]">
          <SectionTitle>Photo Tone Presets</SectionTitle>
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
        </div>

        {/* Crop & Reframe Controls */}
        <div className="pt-3 border-t border-[#242C24] space-y-2.5">
          <SectionTitle>Crop & Reframe Inside Frame</SectionTitle>
          <div>
            <div className="flex justify-between text-[11px] text-[#98A695] mb-1">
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

        {/* Fine Adjustments */}
        <div className="pt-3 border-t border-[#242C24] space-y-2.5">
          <div className="flex items-center justify-between">
            <SectionTitle>Color Adjustments</SectionTitle>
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
              className="inline-flex items-center gap-1 text-[11px] text-[#A3E635] hover:underline cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" />
              Reset
            </button>
          </div>

          <div>
            <div className="flex justify-between text-[11px] text-[#98A695] mb-1">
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
            <div className="flex justify-between text-[11px] text-[#98A695] mb-1">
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
            <div className="flex justify-between text-[11px] text-[#98A695] mb-1">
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
            <div className="flex justify-between text-[11px] text-[#98A695] mb-1">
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

          {/* Blur Studio (Photoshop-style) */}
          {(() => {
            const blurCfg = normalizeBlurConfig(layer);
            const updateBlur = (next: ImageBlurConfig, live = true) => {
              const patch: Partial<ImageLayer> = {
                blurConfig: next,
                blur: next.mode === 'gaussian' ? next.amount : 0,
              };
              if (live) onUpdateLayerLive(layer.id, patch);
              else onUpdateLayer(layer.id, patch);
            };
            const setMode = (mode: BlurMode) => {
              let next: ImageBlurConfig = { ...blurCfg, mode };
              if (mode === 'none') {
                next = { ...next, amount: 0 };
                onToggleBlurOverlay?.(null);
              } else if (mode === 'gaussian') {
                next = { ...next, amount: blurCfg.amount > 0 ? blurCfg.amount : 10 };
                onToggleBlurOverlay?.(null);
              } else if (mode === 'field') {
                const pins =
                  blurCfg.pins.length > 0 ? blurCfg.pins : createDefaultFieldPins();
                next = { ...next, pins };
                onSelectBlurPin?.(pins[0].id);
                onToggleBlurOverlay?.(layer.id);
              } else if (mode === 'motion') {
                next = { ...next, amount: blurCfg.amount > 0 ? blurCfg.amount : 14 };
                onToggleBlurOverlay?.(null);
              } else if (mode === 'radial') {
                next = { ...next, amount: blurCfg.amount > 0 ? blurCfg.amount : 14 };
                onToggleBlurOverlay?.(layer.id);
              } else if (mode === 'tilt-shift') {
                next = { ...next, amount: blurCfg.amount > 0 ? blurCfg.amount : 14 };
                onToggleBlurOverlay?.(layer.id);
              }
              updateBlur(next, false);
            };

            const activePin =
              blurCfg.pins.find((p) => p.id === activeBlurPinId) || blurCfg.pins[0] || null;

            return (
              <div className="pt-2.5 mt-1 border-t border-[#242C24] space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[#CBD5C8]">
                    <Sparkles className="w-3.5 h-3.5 text-[#A3E635]" />
                    Blur Studio
                  </span>
                  {blurCfg.mode !== 'none' && (
                    <button
                      type="button"
                      onClick={() => setMode('none')}
                      className="text-[10px] text-[#98A695] hover:text-[#FCA5A5] cursor-pointer"
                    >
                      Off
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-3 gap-1">
                  {(
                    [
                      ['none', 'Off'],
                      ['gaussian', 'Gaussian'],
                      ['field', 'Field'],
                      ['motion', 'Motion'],
                      ['radial', 'Radial'],
                      ['tilt-shift', 'Tilt-Shift'],
                    ] as const
                  ).map(([m, label]) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setMode(m)}
                      className={`h-7 rounded-md border text-[10px] font-medium transition-colors cursor-pointer ${
                        blurCfg.mode === m
                          ? 'bg-[#84CC16] border-[#84CC16] text-[#0A0D07] font-semibold'
                          : 'bg-[#090B09] border-[#242C24] text-[#CBD5C8] hover:border-[#313B31]'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>

                {blurCfg.mode === 'gaussian' && (
                  <div>
                    <div className="flex justify-between text-[11px] text-[#98A695] mb-1">
                      <span>Gaussian Radius</span>
                      <span className="font-mono tabular-nums">{Math.round(blurCfg.amount)}px</span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={50}
                      step={1}
                      value={blurCfg.amount}
                      onChange={(e) => updateBlur({ ...blurCfg, amount: Number(e.target.value) })}
                      className="studio-range"
                    />
                  </div>
                )}

                {blurCfg.mode === 'field' && (
                  <div className="space-y-2.5">
                    <div className="grid grid-cols-2 gap-1.5">
                      <button
                        type="button"
                        onClick={() =>
                          onToggleBlurOverlay?.(blurOverlayActive ? null : layer.id)
                        }
                        className={`h-7 px-2 rounded-md border text-[10px] font-medium inline-flex items-center justify-center gap-1 transition-colors cursor-pointer ${
                          blurOverlayActive
                            ? 'bg-[#84CC16]/20 border-[#84CC16] text-[#A3E635]'
                            : 'bg-[#1A1F1A] border-[#242C24] text-[#CBD5C8] hover:text-[#F3F6F1]'
                        }`}
                      >
                        <Crosshair className="w-3 h-3" />
                        {blurOverlayActive ? 'Hide Pins' : 'Edit Pins'}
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
                          updateBlur({ ...blurCfg, pins: [...blurCfg.pins, newPin] }, false);
                          onSelectBlurPin?.(newPin.id);
                          onToggleBlurOverlay?.(layer.id);
                        }}
                        className="h-7 px-2 rounded-md bg-[#1A1F1A] hover:bg-[#222922] border border-[#242C24] text-[10px] font-medium text-[#CBD5C8] inline-flex items-center justify-center gap-1 cursor-pointer"
                      >
                        <Plus className="w-3 h-3" />
                        Add Pin
                      </button>
                    </div>

                    <div className="space-y-1 max-h-32 overflow-y-auto studio-scroll pr-0.5">
                      {blurCfg.pins.map((pin, idx) => {
                        const isSel = activePin?.id === pin.id;
                        return (
                          <div
                            key={pin.id}
                            onClick={() => onSelectBlurPin?.(pin.id)}
                            className={`flex items-center justify-between px-2 py-1.5 rounded-md border text-[10px] cursor-pointer transition-colors ${
                              isSel
                                ? 'bg-[#84CC16]/12 border-[#84CC16]/60 text-[#F3F6F1]'
                                : 'bg-[#090B09] border-[#242C24] text-[#98A695] hover:border-[#313B31]'
                            }`}
                          >
                            <span className="inline-flex items-center gap-1.5">
                              <span
                                className={`w-2 h-2 rounded-full ${
                                  pin.blur <= 0.5 ? 'bg-[#A3E635]' : 'bg-white/75'
                                }`}
                              />
                              Pin {idx + 1}{' '}
                              <span className="font-mono text-[#637061]">
                                ({Math.round(pin.nx * 100)}%, {Math.round(pin.ny * 100)}%)
                              </span>
                            </span>
                            <div className="flex items-center gap-1.5">
                              <span className="font-mono tabular-nums text-[#A3E635]">
                                {pin.blur <= 0.5 ? 'Focus' : `${Math.round(pin.blur)}px`}
                              </span>
                              {blurCfg.pins.length > 1 && (
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    const nextPins = blurCfg.pins.filter((p) => p.id !== pin.id);
                                    updateBlur({ ...blurCfg, pins: nextPins }, false);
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
                      <div className="space-y-2 rounded-md bg-[#090B09] border border-[#242C24] p-2.5">
                        <div>
                          <div className="flex justify-between text-[10px] text-[#98A695] mb-1">
                            <span>Selected Pin Blur</span>
                            <span className="font-mono tabular-nums">
                              {activePin.blur <= 0.5 ? 'Focus (0px)' : `${Math.round(activePin.blur)}px`}
                            </span>
                          </div>
                          <input
                            type="range"
                            min={0}
                            max={50}
                            step={1}
                            value={activePin.blur}
                            onChange={(e) => {
                              const nextPins = blurCfg.pins.map((p) =>
                                p.id === activePin.id ? { ...p, blur: Number(e.target.value) } : p
                              );
                              updateBlur({ ...blurCfg, pins: nextPins });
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
                              const nextPins = blurCfg.pins.map((p) =>
                                p.id === activePin.id ? { ...p, falloff: Number(e.target.value) } : p
                              );
                              updateBlur({ ...blurCfg, pins: nextPins });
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
                        updateBlur({ ...blurCfg, pins: preset }, false);
                        onSelectBlurPin?.(preset[0].id);
                      }}
                      className="w-full h-7 rounded-md bg-[#090B09] hover:bg-[#1A1F1A] border border-[#242C24] text-[10px] text-[#98A695] hover:text-[#F3F6F1] cursor-pointer"
                    >
                      Center Focus Preset
                    </button>
                  </div>
                )}

                {blurCfg.mode === 'motion' && (
                  <div className="space-y-2">
                    <div>
                      <div className="flex justify-between text-[10px] text-[#98A695] mb-1">
                        <span>Motion Distance</span>
                        <span className="font-mono tabular-nums">{Math.round(blurCfg.amount)}px</span>
                      </div>
                      <input
                        type="range"
                        min={0}
                        max={50}
                        step={1}
                        value={blurCfg.amount}
                        onChange={(e) => updateBlur({ ...blurCfg, amount: Number(e.target.value) })}
                        className="studio-range"
                      />
                    </div>
                    <div>
                      <div className="flex justify-between text-[10px] text-[#98A695] mb-1">
                        <span>Motion Angle</span>
                        <span className="font-mono tabular-nums">{Math.round(blurCfg.angle)}°</span>
                      </div>
                      <input
                        type="range"
                        min={0}
                        max={360}
                        step={1}
                        value={blurCfg.angle}
                        onChange={(e) => updateBlur({ ...blurCfg, angle: Number(e.target.value) })}
                        className="studio-range"
                      />
                    </div>
                  </div>
                )}

                {blurCfg.mode === 'radial' && (
                  <div className="space-y-2.5">
                    <div className="grid grid-cols-2 gap-1 p-0.5 rounded-md bg-[#090B09] border border-[#242C24]">
                      {(['zoom', 'spin'] as const).map((st) => (
                        <button
                          key={st}
                          type="button"
                          onClick={() => updateBlur({ ...blurCfg, radialStyle: st }, false)}
                          className={`h-6 rounded text-[10px] capitalize cursor-pointer ${
                            blurCfg.radialStyle === st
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
                        <span className="font-mono tabular-nums">{Math.round(blurCfg.amount)}</span>
                      </div>
                      <input
                        type="range"
                        min={0}
                        max={40}
                        step={1}
                        value={blurCfg.amount}
                        onChange={(e) => updateBlur({ ...blurCfg, amount: Number(e.target.value) })}
                        className="studio-range"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        onToggleBlurOverlay?.(blurOverlayActive ? null : layer.id)
                      }
                      className={`w-full h-7 rounded-md border text-[10px] font-medium inline-flex items-center justify-center gap-1 cursor-pointer ${
                        blurOverlayActive
                          ? 'bg-[#84CC16]/20 border-[#84CC16] text-[#A3E635]'
                          : 'bg-[#1A1F1A] border-[#242C24] text-[#CBD5C8]'
                      }`}
                    >
                      <Crosshair className="w-3 h-3" />
                      {blurOverlayActive ? 'Hide Center Point' : 'Move Center Point'}
                    </button>
                  </div>
                )}

                {blurCfg.mode === 'tilt-shift' && (
                  <div className="space-y-2">
                    <div>
                      <div className="flex justify-between text-[10px] text-[#98A695] mb-1">
                        <span>Outer Area Blur</span>
                        <span className="font-mono tabular-nums">{Math.round(blurCfg.amount)}px</span>
                      </div>
                      <input
                        type="range"
                        min={0}
                        max={50}
                        step={1}
                        value={blurCfg.amount}
                        onChange={(e) => updateBlur({ ...blurCfg, amount: Number(e.target.value) })}
                        className="studio-range"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <div className="flex justify-between text-[10px] text-[#637061] mb-1">
                          <span>Focus Pos</span>
                          <span className="font-mono tabular-nums">{Math.round(blurCfg.focusPos * 100)}%</span>
                        </div>
                        <input
                          type="range"
                          min={0.05}
                          max={0.95}
                          step={0.01}
                          value={blurCfg.focusPos}
                          onChange={(e) => updateBlur({ ...blurCfg, focusPos: Number(e.target.value) })}
                          className="studio-range"
                        />
                      </div>
                      <div>
                        <div className="flex justify-between text-[10px] text-[#637061] mb-1">
                          <span>Sharp Width</span>
                          <span className="font-mono tabular-nums">{Math.round(blurCfg.focusWidth * 100)}%</span>
                        </div>
                        <input
                          type="range"
                          min={0.05}
                          max={0.75}
                          step={0.01}
                          value={blurCfg.focusWidth}
                          onChange={(e) => updateBlur({ ...blurCfg, focusWidth: Number(e.target.value) })}
                          className="studio-range"
                        />
                      </div>
                      <div>
                        <div className="flex justify-between text-[10px] text-[#637061] mb-1">
                          <span>Feather</span>
                          <span className="font-mono tabular-nums">{Math.round(blurCfg.feather * 100)}%</span>
                        </div>
                        <input
                          type="range"
                          min={0.05}
                          max={0.65}
                          step={0.01}
                          value={blurCfg.feather}
                          onChange={(e) => updateBlur({ ...blurCfg, feather: Number(e.target.value) })}
                          className="studio-range"
                        />
                      </div>
                      <div>
                        <div className="flex justify-between text-[10px] text-[#637061] mb-1">
                          <span>Angle</span>
                          <span className="font-mono tabular-nums">{Math.round(blurCfg.angle)}°</span>
                        </div>
                        <input
                          type="range"
                          min={-90}
                          max={90}
                          step={1}
                          value={blurCfg.angle}
                          onChange={(e) => updateBlur({ ...blurCfg, angle: Number(e.target.value) })}
                          className="studio-range"
                        />
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        onToggleBlurOverlay?.(blurOverlayActive ? null : layer.id)
                      }
                      className={`w-full h-7 rounded-md border text-[10px] font-medium inline-flex items-center justify-center gap-1 cursor-pointer ${
                        blurOverlayActive
                          ? 'bg-[#84CC16]/20 border-[#84CC16] text-[#A3E635]'
                          : 'bg-[#1A1F1A] border-[#242C24] text-[#CBD5C8]'
                      }`}
                    >
                      <Crosshair className="w-3 h-3" />
                      {blurOverlayActive ? 'Hide Band Guide' : 'Show Band Guide'}
                    </button>
                  </div>
                )}
              </div>
            );
          })()}

          <div>
            <div className="flex justify-between text-[11px] text-[#98A695] mb-1">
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

          <label className="flex items-center justify-between text-xs text-[#CBD5C8] pt-1 cursor-pointer">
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
        </div>
      </div>
    );
  };

  const renderShapeSettings = (layer: ShapeLayer) => (
    <div className="space-y-4">
      <GradientFillEditor
        solidLabel="Shape Fill"
        solidValue={layer.fill}
        gradient={layer.fillGradient}
        brandColors={brandKit.colors}
        onSaveSwatch={onSaveCustomSwatch}
        onSolidChange={(fill) => onUpdateLayer(layer.id, { fill })}
        onGradientChange={(fillGradient) => onUpdateLayerLive(layer.id, { fillGradient })}
      />
      {layer.type !== 'line' && (
        <div className="pt-3 border-t border-[#242C24] space-y-2.5">
          <SectionTitle>Border & Corners</SectionTitle>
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
              <NumberField
                label="Radius"
                value={layer.cornerRadius}
                min={0}
                max={200}
                onChange={(v) => onUpdateLayer(layer.id, { cornerRadius: Math.max(0, v) })}
              />
            )}
          </div>
          {layer.strokeWidth > 0 && (
            <label className="flex items-center justify-between h-8 px-2.5 rounded-md bg-[#090B09] border border-[#242C24] cursor-pointer">
              <span className="text-[11px] text-[#98A695]">Border Color</span>
              <input
                type="color"
                value={layer.stroke === 'transparent' ? '#FFFFFF' : layer.stroke}
                onChange={(e) => onUpdateLayer(layer.id, { stroke: e.target.value })}
                className="w-4 h-4 bg-transparent border-0 p-0 cursor-pointer"
              />
            </label>
          )}
        </div>
      )}
    </div>
  );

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
                    : 'Shape Properties'
              : 'Canvas Settings'}
        </h2>
        <div className="flex items-center gap-1">
          {selectedLayer && (
            <>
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

      <div className="flex-1 overflow-y-auto studio-scroll no-scrollbar-x px-4 py-4 space-y-5">
        {isMulti ? (
          renderMultiSettings()
        ) : !selectedLayer ? (
          renderCanvasSettings()
        ) : (
          <>
            <AlignToolbar count={1} onAlign={onAlignSelection} />

            <div className="pt-3 border-t border-[#242C24]">
              {selectedLayer.type === 'text' && renderTextSettings(selectedLayer)}
              {selectedLayer.type === 'image' && renderImageSettings(selectedLayer)}
              {(selectedLayer.type === 'rect' ||
                selectedLayer.type === 'circle' ||
                selectedLayer.type === 'line' ||
                selectedLayer.type === 'arrow' ||
                selectedLayer.type === 'star' ||
                selectedLayer.type === 'badge' ||
                selectedLayer.type === 'icon') &&
                renderShapeSettings(selectedLayer)}
            </div>

            {/* Unified Effects: Blend Mode & Drop Shadow */}
            <div className="pt-4 border-t border-[#242C24] space-y-3.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-medium text-[#98A695]">Blend Mode</span>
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
              <DropShadowEditor
                layer={selectedLayer}
                onUpdate={(patch) => onUpdateLayer(selectedLayer.id, patch)}
                onUpdateLive={(patch) => onUpdateLayerLive(selectedLayer.id, patch)}
              />
            </div>

            {/* Common Transform & Layer Order */}
            <div className="pt-4 border-t border-[#242C24] space-y-3">
              <SectionTitle>Position & Size</SectionTitle>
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
            </div>
          </>
        )}
      </div>
    </aside>
  );
};
