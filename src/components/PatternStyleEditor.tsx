import React, { useMemo, useState } from 'react';
import {
  Grid3X3,
  Layers,
  Link2,
  Maximize,
  RotateCcw,
  Unlink2,
  Wallpaper,
} from 'lucide-react';
import type {
  CanvasLayer,
  ImageFrameShape,
  ImageLayer,
  PatternConfig,
  PatternMotifId,
} from '../types/editor';
import {
  PATTERN_MOTIFS,
  PATTERN_MOTIF_MAP,
  PATTERN_QUICK_SWATCHES,
  buildPatternPreviewDataUrl,
  buildPatternSvgDataUrl,
  getDefaultPatternConfig,
} from '../lib/patterns';
import {
  findClipMaskTarget,
  isValidClipMaskTarget,
} from '../lib/clippingMask';

interface PatternStyleEditorProps {
  layer: ImageLayer;
  canvasWidth: number;
  canvasHeight: number;
  allLayers: CanvasLayer[];
  brandColors?: string[];
  slideCount?: number;
  onChangeLive: (patch: Partial<ImageLayer>) => void;
  onCommit: (patch: Partial<ImageLayer>) => void;
  onSetAsBackground?: () => void;
  onFillCanvas: () => void;
  onApplyToAllSlides?: () => void;
  onCreateClippingMask?: (imageId: string, maskId: string) => void;
  onReleaseClippingMask?: (imageId: string) => void;
  onFitToMask?: (imageId: string) => void;
  onSelectLayer?: (id: string) => void;
}

const FRAME_OPTIONS: { id: ImageFrameShape; label: string }[] = [
  { id: 'none', label: 'None' },
  { id: 'rounded', label: 'Round' },
  { id: 'circle', label: 'Circle' },
  { id: 'pill', label: 'Pill' },
  { id: 'arch', label: 'Arch' },
  { id: 'diamond', label: 'Diamond' },
  { id: 'hexagon', label: 'Hex' },
];

export const PatternStyleEditor: React.FC<PatternStyleEditorProps> = ({
  layer,
  canvasWidth,
  canvasHeight,
  allLayers,
  brandColors = [],
  slideCount = 1,
  onChangeLive,
  onCommit,
  onSetAsBackground,
  onFillCanvas,
  onApplyToAllSlides,
  onCreateClippingMask,
  onReleaseClippingMask,
  onFitToMask,
  onSelectLayer,
}) => {
  const cfg = layer.patternConfig;
  const [activeTarget, setActiveTarget] = useState<'fg' | 'bg'>('fg');

  const previews = useMemo(
    () =>
      PATTERN_MOTIFS.map((m) => ({
        def: m,
        url: buildPatternPreviewDataUrl(m.id, '#E8EDE6', '#101310'),
      })),
    [],
  );

  if (!cfg) return null;

  const currentDef = PATTERN_MOTIF_MAP[cfg.motifId] ?? PATTERN_MOTIFS[0];
  const isBgTransparent = !cfg.bgColor || cfg.bgColor === 'transparent';

  const applyConfig = (next: PatternConfig, commit: boolean, extra: Partial<ImageLayer> = {}) => {
    const natW = Math.max(64, Math.round(layer.naturalWidth || canvasWidth));
    const natH = Math.max(64, Math.round(layer.naturalHeight || canvasHeight));
    const src = buildPatternSvgDataUrl(next, natW, natH);
    const patch: Partial<ImageLayer> = {
      ...extra,
      patternConfig: next,
      src,
      naturalWidth: natW,
      naturalHeight: natH,
    };
    if (commit) {
      onCommit(patch);
    } else {
      onChangeLive(patch);
    }
  };

  const handleSelectMotif = (motifId: PatternMotifId) => {
    const def = PATTERN_MOTIF_MAP[motifId];
    if (!def) return;
    applyConfig(
      {
        ...cfg,
        motifId,
        rotation: def.defaultRotation,
        thickness: def.defaultThickness,
      },
      true,
      { name: `Pattern · ${def.label}` },
    );
  };

  const handleReset = () => {
    const defaults = getDefaultPatternConfig(cfg.motifId);
    const natW = Math.max(64, Math.round(canvasWidth));
    const natH = Math.max(64, Math.round(canvasHeight));
    onCommit({
      patternConfig: defaults,
      src: buildPatternSvgDataUrl(defaults, natW, natH),
      naturalWidth: natW,
      naturalHeight: natH,
      opacity: 1,
    });
  };

  const isModified =
    cfg.fgColor.toUpperCase() !== currentDef.defaultFgColor.toUpperCase() ||
    (isBgTransparent ? 'transparent' : cfg.bgColor.toUpperCase()) !==
      currentDef.defaultBgColor.toUpperCase() ||
    Math.abs(cfg.scale - currentDef.defaultScale) > 0.01 ||
    Math.abs(cfg.rotation - currentDef.defaultRotation) > 0.5 ||
    Math.abs(cfg.thickness - currentDef.defaultThickness) > 0.05 ||
    Math.abs(layer.opacity - 1) > 0.01;

  const activeMask = findClipMaskTarget(allLayers, layer);
  const clipTargets = allLayers.filter(
    (l) => l.id !== layer.id && isValidClipMaskTarget(l),
  );
  const idxInStack = allLayers.findIndex((l) => l.id === layer.id);
  const directBelowMask =
    idxInStack > 0 && isValidClipMaskTarget(allLayers[idxInStack - 1])
      ? allLayers[idxInStack - 1]
      : null;

  return (
    <div className="rounded-lg bg-[#090B09] border border-[#242C24] p-2.5 space-y-3">
      {/* Header */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 text-[11px] font-medium text-[#F3F6F1]">
          <Grid3X3 className="w-3.5 h-3.5 text-[#A3E635]" />
          <span>Pattern Style</span>
        </div>
        <button
          type="button"
          onClick={handleReset}
          disabled={!isModified}
          title="Reset pattern style to defaults"
          className={`h-6 px-2 rounded-md border inline-flex items-center gap-1 text-[10px] font-medium transition-colors cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed ${
            isModified
              ? 'bg-[#131713] border-[#84CC16]/50 text-[#A3E635] hover:bg-[#84CC16]/15'
              : 'bg-[#131713] border-[#242C24] text-[#98A695]'
          }`}
        >
          <RotateCcw className="w-2.5 h-2.5" />
          Reset
        </button>
      </div>

      {/* Quick Actions: Fill Canvas, Set as Background & All Slides */}
      <div className="space-y-1.5">
        <div className="grid grid-cols-3 gap-1.5">
          <button
            type="button"
            onClick={onFillCanvas}
            className="col-span-1 h-7 rounded-md bg-[#131713] hover:bg-[#1E251E] border border-[#242C24] text-[10px] font-medium text-[#F3F6F1] inline-flex items-center justify-center gap-1 transition-colors cursor-pointer whitespace-nowrap"
            title="Fill entire canvas seamlessly"
          >
            <Maximize className="w-3 h-3" />
            Full
          </button>
          {onSetAsBackground && (
            <button
              type="button"
              onClick={onSetAsBackground}
              className="col-span-2 h-7 rounded-md bg-[#84CC16]/15 hover:bg-[#84CC16]/25 border border-[#84CC16]/45 text-[10.5px] font-medium text-[#A3E635] inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
              title="Move pattern to bottom as canvas background"
            >
              <Wallpaper className="w-3 h-3" />
              Set as Background
            </button>
          )}
        </div>
        {slideCount > 1 && onApplyToAllSlides && (
          <button
            type="button"
            onClick={onApplyToAllSlides}
            className="w-full h-7 rounded-md bg-[#131713] hover:bg-[#1E251E] border border-[#242C24] hover:border-[#84CC16]/50 text-[10.5px] font-medium text-[#CBD5C8] hover:text-[#F3F6F1] inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
            title="Copy this pattern across every slide in the carousel"
          >
            <Layers className="w-3 h-3 text-[#A3E635]" />
            Apply Pattern to All {slideCount} Slides
          </button>
        )}
      </div>

      {/* 16 Motif Switcher */}
      <div className="space-y-1.5 pt-2 border-t border-[#1D231D]">
        <div className="flex items-center justify-between text-[10px] text-[#98A695]">
          <span>Motif</span>
          <span className="text-[#CBD5C8]">{currentDef.label}</span>
        </div>
        <div className="grid grid-cols-4 gap-1">
          {previews.map(({ def, url }) => {
            const active = def.id === cfg.motifId;
            return (
              <button
                key={def.id}
                type="button"
                onClick={() => handleSelectMotif(def.id)}
                title={def.label}
                aria-label={`Switch pattern to ${def.label}`}
                className={`relative h-9 rounded overflow-hidden border transition-all cursor-pointer ${
                  active
                    ? 'border-[#A3E635] ring-1 ring-[#A3E635]/60'
                    : 'border-[#242C24] hover:border-[#637061]'
                }`}
              >
                <img
                  src={url}
                  alt={def.label}
                  className="w-full h-full object-cover"
                  draggable={false}
                />
              </button>
            );
          })}
        </div>
      </div>

      {/* Foreground & Background Colors */}
      <div className="space-y-2 pt-2 border-t border-[#1D231D]">
        <div className="grid grid-cols-2 gap-1.5">
          <button
            type="button"
            onClick={() => setActiveTarget('fg')}
            className={`flex items-center gap-2 rounded-md px-2 py-1.5 border transition-colors cursor-pointer ${
              activeTarget === 'fg'
                ? 'bg-[#131713] border-[#84CC16]/55'
                : 'bg-[#101310] border-[#1E251E] hover:border-[#2E382E]'
            }`}
          >
            <label
              className="relative h-5 w-6 rounded border border-[#2E382E] overflow-hidden cursor-pointer shrink-0"
              onClick={(e) => {
                e.stopPropagation();
                setActiveTarget('fg');
              }}
            >
              <input
                type="color"
                value={cfg.fgColor.startsWith('#') ? cfg.fgColor : '#E8EDE6'}
                onChange={(e) =>
                  applyConfig({ ...cfg, fgColor: e.target.value.toUpperCase() }, false)
                }
                className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
              />
              <span className="block w-full h-full" style={{ backgroundColor: cfg.fgColor }} />
            </label>
            <span className="text-[10.5px] font-medium text-[#CBD5C8] truncate">Motif</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTarget('bg')}
            className={`flex items-center justify-between gap-1 rounded-md px-2 py-1.5 border transition-colors cursor-pointer ${
              activeTarget === 'bg'
                ? 'bg-[#131713] border-[#84CC16]/55'
                : 'bg-[#101310] border-[#1E251E] hover:border-[#2E382E]'
            }`}
          >
            <div className="flex items-center gap-1.5 min-w-0">
              <label
                className="relative h-5 w-6 rounded border border-[#2E382E] overflow-hidden cursor-pointer shrink-0"
                style={{
                  backgroundImage: isBgTransparent
                    ? 'repeating-conic-gradient(#262D26 0% 25%, #121612 0% 50%)'
                    : undefined,
                  backgroundSize: '8px 8px',
                }}
                onClick={(e) => {
                  e.stopPropagation();
                  setActiveTarget('bg');
                }}
              >
                <input
                  type="color"
                  value={!isBgTransparent && cfg.bgColor.startsWith('#') ? cfg.bgColor : '#121612'}
                  onChange={(e) =>
                    applyConfig({ ...cfg, bgColor: e.target.value.toUpperCase() }, false)
                  }
                  className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                />
                {!isBgTransparent && (
                  <span className="block w-full h-full" style={{ backgroundColor: cfg.bgColor }} />
                )}
              </label>
              <span className="text-[10.5px] font-medium text-[#CBD5C8] truncate">Back</span>
            </div>
            {!isBgTransparent && (
              <span
                role="button"
                tabIndex={0}
                title="Clear background fill (transparent)"
                onClick={(e) => {
                  e.stopPropagation();
                  applyConfig({ ...cfg, bgColor: 'transparent' }, true);
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.stopPropagation();
                    applyConfig({ ...cfg, bgColor: 'transparent' }, true);
                  }
                }}
                className="text-[9px] text-[#98A695] hover:text-[#FCA5A5] shrink-0"
              >
                Clear
              </span>
            )}
          </button>
        </div>

        {/* Brand Kit Swatches */}
        {brandColors.length > 0 && (
          <div className="space-y-1">
            <div className="flex items-center justify-between text-[10px] text-[#98A695]">
              <span>Brand Kit</span>
              <span className="text-[#CBD5C8]">{activeTarget === 'fg' ? 'Motif' : 'Back'}</span>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {brandColors.map((swatch) => {
                const targetColor = activeTarget === 'fg' ? cfg.fgColor : cfg.bgColor;
                const selected = targetColor.toUpperCase() === swatch.toUpperCase();
                return (
                  <button
                    key={`pbk-${swatch}`}
                    type="button"
                    title={`Set ${activeTarget === 'fg' ? 'Motif' : 'Back'} to brand color ${swatch}`}
                    onClick={() =>
                      applyConfig(
                        activeTarget === 'fg'
                          ? { ...cfg, fgColor: swatch }
                          : { ...cfg, bgColor: swatch },
                        true,
                      )
                    }
                    className={`h-5 w-6 rounded border transition-transform cursor-pointer hover:scale-105 ${
                      selected
                        ? 'border-[#A3E635] ring-1 ring-[#A3E635]/60'
                        : 'border-[#2E382E] hover:border-[#637061]'
                    }`}
                    style={{ backgroundColor: swatch }}
                  />
                );
              })}
            </div>
          </div>
        )}

        {/* Quick Palette */}
        <div className="grid grid-cols-6 gap-1.5">
          {PATTERN_QUICK_SWATCHES.map((swatch) => {
            const targetColor = activeTarget === 'fg' ? cfg.fgColor : cfg.bgColor;
            const selected = targetColor.toUpperCase() === swatch.toUpperCase();
            return (
              <button
                key={swatch}
                type="button"
                title={`Set ${activeTarget === 'fg' ? 'Motif' : 'Back'} to ${swatch}`}
                onClick={() =>
                  applyConfig(
                    activeTarget === 'fg'
                      ? { ...cfg, fgColor: swatch }
                      : { ...cfg, bgColor: swatch },
                    true,
                  )
                }
                className={`h-5 w-full rounded border transition-transform cursor-pointer hover:scale-105 ${
                  selected
                    ? 'border-[#A3E635] ring-1 ring-[#A3E635]/60'
                    : 'border-[#2E382E] hover:border-[#637061]'
                }`}
                style={{ backgroundColor: swatch }}
              />
            );
          })}
        </div>
      </div>

      {/* Sliders: Scale, Rotation, Thickness, Opacity */}
      <div className="space-y-2 pt-2 border-t border-[#1D231D]">
        <div className="space-y-1">
          <div className="flex items-center justify-between text-[10px] text-[#98A695]">
            <span>Scale</span>
            <span className="font-mono tabular-nums text-[#CBD5C8]">
              {Math.round(cfg.scale * 100)}%
            </span>
          </div>
          <input
            type="range"
            min={25}
            max={300}
            step={5}
            value={Math.round(cfg.scale * 100)}
            onChange={(e) =>
              applyConfig({ ...cfg, scale: Number(e.target.value) / 100 }, false)
            }
            className="studio-range"
          />
        </div>

        <div className="space-y-1">
          <div className="flex items-center justify-between text-[10px] text-[#98A695]">
            <span>Rotation</span>
            <span className="font-mono tabular-nums text-[#CBD5C8]">
              {Math.round(cfg.rotation)}°
            </span>
          </div>
          <input
            type="range"
            min={0}
            max={360}
            step={5}
            value={Math.round(cfg.rotation)}
            onChange={(e) =>
              applyConfig({ ...cfg, rotation: Number(e.target.value) }, false)
            }
            className="studio-range"
          />
          <div className="grid grid-cols-4 gap-1 pt-0.5">
            {[0, 45, 90, 135].map((deg) => (
              <button
                key={deg}
                type="button"
                onClick={() => applyConfig({ ...cfg, rotation: deg }, true)}
                className={`h-5 rounded text-[9.5px] font-mono tabular-nums cursor-pointer transition-colors ${
                  Math.round(cfg.rotation) === deg
                    ? 'bg-[#84CC16] text-[#0A0D07] font-semibold'
                    : 'bg-[#131713] border border-[#242C24] text-[#98A695] hover:text-[#F3F6F1]'
                }`}
              >
                {deg}°
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-1">
          <div className="flex items-center justify-between text-[10px] text-[#98A695]">
            <span>Thickness</span>
            <span className="font-mono tabular-nums text-[#CBD5C8]">
              {cfg.thickness.toFixed(1)}
            </span>
          </div>
          <input
            type="range"
            min={0.5}
            max={10}
            step={0.5}
            value={cfg.thickness}
            onChange={(e) =>
              applyConfig({ ...cfg, thickness: Number(e.target.value) }, false)
            }
            className="studio-range"
          />
        </div>

        <div className="space-y-1">
          <div className="flex items-center justify-between text-[10px] text-[#98A695]">
            <span>Opacity</span>
            <span className="font-mono tabular-nums text-[#CBD5C8]">
              {Math.round(layer.opacity * 100)}%
            </span>
          </div>
          <input
            type="range"
            min={0}
            max={100}
            step={1}
            value={Math.round(layer.opacity * 100)}
            onChange={(e) => onChangeLive({ opacity: Number(e.target.value) / 100 })}
            className="studio-range"
          />
        </div>
      </div>

      {/* Quick Frame Mask */}
      <div className="space-y-1.5 pt-2 border-t border-[#1D231D]">
        <div className="flex items-center justify-between text-[10px] text-[#98A695]">
          <span>Quick Frame Mask</span>
          <span className="text-[#CBD5C8] capitalize">{layer.frameShape || 'none'}</span>
        </div>
        <div className="grid grid-cols-4 gap-1">
          {FRAME_OPTIONS.map((opt) => {
            const active = (layer.frameShape || 'none') === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() =>
                  onCommit({
                    frameShape: opt.id,
                    cornerRadius: opt.id === 'rounded' ? Math.max(24, layer.cornerRadius) : 0,
                  })
                }
                className={`h-6 px-1 rounded text-[9.5px] font-medium truncate cursor-pointer transition-colors ${
                  active
                    ? 'bg-[#84CC16] text-[#0A0D07] font-semibold'
                    : 'bg-[#131713] border border-[#242C24] text-[#CBD5C8] hover:border-[#84CC16]/50'
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Non-destructive Clipping Mask to any Shape / Text / Icon layer */}
      {(activeMask || clipTargets.length > 0) && (
        <div className="space-y-1.5 pt-2 border-t border-[#1D231D]">
          <div className="flex items-center justify-between text-[10px] text-[#98A695]">
            <span>Layer Mask</span>
            {activeMask && (
              <span className="text-[#A3E635] truncate max-w-[120px]">{activeMask.name}</span>
            )}
          </div>
          {activeMask ? (
            <div className="grid grid-cols-3 gap-1">
              {onFitToMask && (
                <button
                  type="button"
                  onClick={() => onFitToMask(layer.id)}
                  className="h-7 rounded-md bg-[#84CC16]/15 hover:bg-[#84CC16]/25 border border-[#84CC16]/40 text-[10px] font-medium text-[#A3E635] inline-flex items-center justify-center gap-1 cursor-pointer"
                >
                  <Maximize className="w-3 h-3" />
                  Fit
                </button>
              )}
              <button
                type="button"
                onClick={() => onSelectLayer?.(activeMask.id)}
                className="h-7 rounded-md bg-[#131713] hover:bg-[#1E251E] border border-[#242C24] text-[10px] font-medium text-[#CBD5C8] inline-flex items-center justify-center cursor-pointer"
              >
                Mask
              </button>
              {onReleaseClippingMask && (
                <button
                  type="button"
                  onClick={() => onReleaseClippingMask(layer.id)}
                  className="h-7 rounded-md bg-[#131713] hover:bg-[#2A1619] border border-[#242C24] text-[10px] font-medium text-[#CBD5C8] hover:text-[#FCA5A5] inline-flex items-center justify-center gap-1 cursor-pointer"
                >
                  <Unlink2 className="w-3 h-3" />
                  Unclip
                </button>
              )}
            </div>
          ) : (
            onCreateClippingMask && (
              <div className="space-y-1.5">
                {directBelowMask && (
                  <button
                    type="button"
                    onClick={() => onCreateClippingMask(layer.id, directBelowMask.id)}
                    className="w-full h-7 px-2 rounded-md bg-[#84CC16]/15 hover:bg-[#84CC16]/25 border border-[#84CC16]/45 text-[10.5px] font-medium text-[#A3E635] inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                  >
                    <Link2 className="w-3 h-3" />
                    <span className="truncate">
                      Clip to {directBelowMask.name || directBelowMask.type}
                    </span>
                  </button>
                )}
                {clipTargets.length > 0 && (
                  <select
                    defaultValue=""
                    onChange={(e) => {
                      const targetId = e.target.value;
                      if (targetId) {
                        onCreateClippingMask(layer.id, targetId);
                        e.target.value = '';
                      }
                    }}
                    aria-label="Clip pattern to any shape, icon, or text layer"
                    className="w-full h-7 px-2 rounded-md bg-[#131713] border border-[#242C24] hover:border-[#84CC16]/60 focus:border-[#84CC16] text-[10.5px] text-[#CBD5C8] outline-none cursor-pointer"
                  >
                    <option value="" className="bg-[#131713]">
                      Mask with Shape / Icon / Text...
                    </option>
                    {clipTargets.map((target) => (
                      <option key={target.id} value={target.id} className="bg-[#131713]">
                        {target.name || target.type} ({target.type})
                      </option>
                    ))}
                  </select>
                )}
              </div>
            )
          )}
        </div>
      )}
    </div>
  );
};
