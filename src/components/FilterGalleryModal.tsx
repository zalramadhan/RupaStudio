import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Check,
  Copy,
  Eye,
  EyeOff,
  Layers,
  Plus,
  RotateCcw,
  SlidersHorizontal,
  Trash2,
  X,
} from 'lucide-react';
import type {
  CanvasLayer,
  FilterGalleryBlendMode,
  FilterGalleryCategory,
  FilterGalleryConfig,
  FilterGalleryId,
  FilterGalleryStackItem,
  ImageLayer,
  TextLayer,
} from '../types/editor';
import {
  applyFilterGalleryToCanvas,
  buildFilterGalleryConfigFromStack,
  createDefaultFilterConfig,
  createFilterStackItem,
  FILTER_BLEND_MODES,
  FILTER_GALLERY_CATEGORIES,
  FILTER_GALLERY_MAP,
  FILTER_GALLERY_PRESETS,
  MAX_FILTER_STACK_LAYERS,
  normalizeFilterGalleryStack,
} from '../lib/filterGallery';
import { loadHtmlImage } from '../lib/imageUtils';
import { isCutoutMaskActive, renderRefinedCutoutCanvas } from '../lib/cutoutMask';
import { computeImageCropRect } from '../lib/layoutUtils';
import { buildFontCss, getTransformedText } from '../lib/textMetrics';

interface FilterGalleryModalProps {
  open: boolean;
  layer: ImageLayer | TextLayer | null;
  onApply: (layerId: string, config: FilterGalleryConfig | undefined) => void;
  onClose: () => void;
}

const BLEND_LABEL_MAP = FILTER_BLEND_MODES.reduce(
  (acc, m) => {
    acc[m.id] = m.label;
    return acc;
  },
  {} as Record<FilterGalleryBlendMode, string>
);

function renderBaseTextCanvas(layer: TextLayer, maxSide: number): HTMLCanvasElement {
  const pad = Math.max(16, Math.round(layer.fontSize * 0.25));
  const logicalW = Math.max(40, layer.width + pad * 2);
  const logicalH = Math.max(30, layer.height + pad * 2);
  const scale = Math.min(2, maxSide / Math.max(1, logicalW, logicalH));
  const cw = Math.max(32, Math.round(logicalW * scale));
  const ch = Math.max(24, Math.round(logicalH * scale));
  const canvas = document.createElement('canvas');
  canvas.width = cw;
  canvas.height = ch;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  ctx.scale(scale, scale);
  ctx.translate(pad, pad);

  if (layer.backgroundOpacity > 0) {
    ctx.save();
    ctx.globalAlpha = layer.backgroundOpacity;
    ctx.fillStyle = layer.backgroundColor || '#000000';
    const bp = layer.backgroundPadding || 0;
    ctx.fillRect(-bp, -bp / 2, layer.width + bp * 2, layer.height + bp);
    ctx.restore();
  }

  ctx.font = buildFontCss(layer);
  ctx.textBaseline = 'top';
  ctx.lineJoin = 'round';
  const lines = getTransformedText(layer).split('\n');
  const lh = layer.fontSize * (layer.lineHeight || 1.15);

  if (layer.fillGradient?.enabled) {
    const g = ctx.createLinearGradient(0, 0, layer.width, layer.height);
    g.addColorStop(0, layer.fillGradient.from);
    g.addColorStop(1, layer.fillGradient.to);
    ctx.fillStyle = g;
  } else {
    ctx.fillStyle = layer.fill || '#F3F6F1';
  }

  if (layer.strokeWidth > 0) {
    ctx.strokeStyle = layer.stroke || '#000000';
    ctx.lineWidth = layer.strokeWidth;
  }

  lines.forEach((line, idx) => {
    const y = idx * lh;
    const measured = ctx.measureText(line).width;
    let x = 0;
    if (layer.textAlign === 'center') x = (layer.width - measured) / 2;
    else if (layer.textAlign === 'right') x = layer.width - measured;
    if (layer.strokeWidth > 0) ctx.strokeText(line, x, y);
    ctx.fillText(line, x, y);
  });

  return canvas;
}

function downscaleCanvas(source: HTMLCanvasElement, maxSide: number): HTMLCanvasElement {
  const scale = Math.min(1, maxSide / Math.max(1, source.width, source.height));
  const c = document.createElement('canvas');
  c.width = Math.max(24, Math.round(source.width * scale));
  c.height = Math.max(24, Math.round(source.height * scale));
  const ctx = c.getContext('2d');
  if (ctx) {
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(source, 0, 0, c.width, c.height);
  }
  return c;
}

const FilterThumbnail: React.FC<{
  thumbBase: HTMLCanvasElement | null;
  filterId: FilterGalleryId;
  active: boolean;
  canAddMore: boolean;
  onSelect: () => void;
  onAdd: () => void;
}> = ({ thumbBase, filterId, active, canAddMore, onSelect, onAdd }) => {
  const preset = FILTER_GALLERY_MAP[filterId];
  const dataUrl = useMemo(() => {
    if (!thumbBase) return '';
    const cfg = createDefaultFilterConfig(filterId);
    const out = applyFilterGalleryToCanvas(thumbBase, cfg);
    try {
      return out.toDataURL('image/png');
    } catch {
      return '';
    }
  }, [thumbBase, filterId]);

  return (
    <div
      className={`group relative rounded-lg border overflow-hidden transition-colors ${
        active
          ? 'border-[#84CC16] bg-[#1A1F1A]'
          : 'border-[#242C24] bg-[#101310] hover:border-[#313B31]'
      }`}
    >
      <button
        type="button"
        onClick={onSelect}
        className="w-full text-left cursor-pointer block"
        title={`Replace selected effect with ${preset.name}`}
      >
        <div
          className="h-14 w-full flex items-center justify-center overflow-hidden bg-[#090B09]"
          style={{
            backgroundImage:
              'linear-gradient(45deg, #131713 25%, transparent 25%), linear-gradient(-45deg, #131713 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #131713 75%), linear-gradient(-45deg, transparent 75%, #131713 75%)',
            backgroundSize: '10px 10px',
            backgroundPosition: '0 0, 0 5px, 5px -5px, -5px 0px',
          }}
        >
          {dataUrl && (
            <img
              src={dataUrl}
              alt={preset.name}
              referrerPolicy="no-referrer"
              className="w-full h-full object-contain pointer-events-none"
            />
          )}
        </div>
        <div className="px-2 py-1.5 flex items-center justify-between gap-1">
          <span
            className={`text-[10.5px] font-medium truncate ${
              active ? 'text-[#A3E635]' : 'text-[#CBD5C8] group-hover:text-[#F3F6F1]'
            }`}
          >
            {preset.name}
          </span>
        </div>
      </button>

      {canAddMore && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onAdd();
          }}
          title={`Stack ${preset.name} on top`}
          aria-label={`Stack ${preset.name}`}
          className="absolute top-1.5 right-1.5 w-6 h-6 rounded-md bg-[#090B09]/85 hover:bg-[#84CC16] border border-[#242C24] hover:border-[#84CC16] text-[#CBD5C8] hover:text-[#090B09] flex items-center justify-center opacity-0 group-hover:opacity-100 focus:opacity-100 transition-opacity cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
        </button>
      )}
    </div>
  );
};

export const FilterGalleryModal: React.FC<FilterGalleryModalProps> = ({
  open,
  layer,
  onApply,
  onClose,
}) => {
  const [category, setCategory] = useState<'all' | FilterGalleryCategory>('all');
  const [stack, setStack] = useState<FilterGalleryStackItem[]>([]);
  const [selectedUid, setSelectedUid] = useState<string | null>(null);
  const [compareOriginal, setCompareOriginal] = useState(false);
  const [baseCanvas, setBaseCanvas] = useState<HTMLCanvasElement | null>(null);
  const [thumbBase, setThumbBase] = useState<HTMLCanvasElement | null>(null);
  const [loading, setLoading] = useState(false);
  const previewRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (!open || !layer) return;
    const existing = normalizeFilterGalleryStack(layer.filterGallery);
    const initialStack = existing.length > 0 ? existing : [createFilterStackItem('oil-paint')];
    setStack(initialStack);
    setSelectedUid(initialStack[initialStack.length - 1]?.uid ?? null);
    setCompareOriginal(false);
    setCategory('all');
    setLoading(true);

    let cancelled = false;
    const build = async () => {
      try {
        let src: HTMLCanvasElement;
        if (layer.type === 'text') {
          src = renderBaseTextCanvas(layer, 680);
        } else {
          const img = await loadHtmlImage(layer.src);
          const cutout = isCutoutMaskActive(layer.cutoutMask) && layer.cutoutMask
            ? await renderRefinedCutoutCanvas(layer.src, layer.cutoutMask).catch(() => null)
            : null;
          const drawable: HTMLImageElement | HTMLCanvasElement = cutout || img;
          const rawCrop = computeImageCropRect(layer);
          const sx = cutout
            ? cutout.width / Math.max(1, img.naturalWidth || layer.naturalWidth)
            : 1;
          const sy = cutout
            ? cutout.height / Math.max(1, img.naturalHeight || layer.naturalHeight)
            : 1;
          const crop = {
            x: rawCrop.x * sx,
            y: rawCrop.y * sy,
            width: rawCrop.width * sx,
            height: rawCrop.height * sy,
          };

          const maxSide = 680;
          const scale = Math.min(1, maxSide / Math.max(1, layer.width, layer.height));
          const cw = Math.max(32, Math.round(layer.width * scale));
          const ch = Math.max(32, Math.round(layer.height * scale));
          const c = document.createElement('canvas');
          c.width = cw;
          c.height = ch;
          const ctx = c.getContext('2d');
          if (ctx) {
            const parts: string[] = [];
            if (layer.brightness !== 0) parts.push(`brightness(${Math.max(0, 1 + layer.brightness).toFixed(2)})`);
            if (layer.contrast !== 0) parts.push(`contrast(${Math.max(0, 1 + layer.contrast / 100).toFixed(2)})`);
            if (layer.saturation !== 0) parts.push(`saturate(${Math.max(0, 1 + layer.saturation).toFixed(2)})`);
            if (layer.hue) parts.push(`hue-rotate(${Math.round(layer.hue)}deg)`);
            if (layer.grayscale) parts.push('grayscale(1)');
            if (parts.length && 'filter' in ctx) ctx.filter = parts.join(' ');
            ctx.drawImage(drawable, crop.x, crop.y, crop.width, crop.height, 0, 0, cw, ch);
            ctx.filter = 'none';
          }
          src = c;
        }
        if (cancelled) return;
        setBaseCanvas(src);
        setThumbBase(downscaleCanvas(src, 136));
      } catch {
        if (!cancelled) {
          setBaseCanvas(null);
          setThumbBase(null);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    void build();
    return () => {
      cancelled = true;
    };
  }, [open, layer]);

  // Render live composite stack preview whenever base or stack changes
  useEffect(() => {
    const out = previewRef.current;
    if (!out || !baseCanvas) return;
    const cfg = buildFilterGalleryConfigFromStack(stack);
    const result =
      compareOriginal || !cfg
        ? baseCanvas
        : applyFilterGalleryToCanvas(baseCanvas, cfg);
    out.width = result.width;
    out.height = result.height;
    const ctx = out.getContext('2d');
    if (ctx) {
      ctx.clearRect(0, 0, out.width, out.height);
      ctx.drawImage(result, 0, 0);
    }
  }, [baseCanvas, stack, compareOriginal]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open || !layer) return null;

  const visiblePresets =
    category === 'all'
      ? FILTER_GALLERY_PRESETS
      : FILTER_GALLERY_PRESETS.filter((p) => p.category === category);

  const activeItem =
    stack.find((it) => it.uid === selectedUid) || stack[stack.length - 1] || null;
  const activePreset = activeItem ? FILTER_GALLERY_MAP[activeItem.id] : null;
  const activeCount = stack.filter((it) => it.enabled && it.intensity > 0).length;
  const canAddMore = stack.length < MAX_FILTER_STACK_LAYERS;

  const updateActiveItem = (patch: Partial<FilterGalleryStackItem>) => {
    if (!activeItem) return;
    setStack((prev) =>
      prev.map((it) => (it.uid === activeItem.uid ? { ...it, ...patch } : it))
    );
  };

  const handleReplaceWithPreset = (id: FilterGalleryId) => {
    setCompareOriginal(false);
    if (!activeItem) {
      const next = createFilterStackItem(id);
      setStack([next]);
      setSelectedUid(next.uid);
      return;
    }
    const p = FILTER_GALLERY_MAP[id];
    setStack((prev) =>
      prev.map((it) =>
        it.uid === activeItem.uid
          ? {
              ...it,
              id,
              enabled: true,
              intensity: p.defaultIntensity,
              paramA: p.defaultParamA,
              paramB: p.defaultParamB,
              colorA: p.defaultColorA,
              colorB: p.defaultColorB,
            }
          : it
      )
    );
  };

  const handleAddPresetLayer = (id: FilterGalleryId) => {
    if (stack.length >= MAX_FILTER_STACK_LAYERS) return;
    setCompareOriginal(false);
    const next = createFilterStackItem(id);
    setStack((prev) => [...prev, next]);
    setSelectedUid(next.uid);
  };

  const handleToggleItem = (uid: string) => {
    setStack((prev) =>
      prev.map((it) => (it.uid === uid ? { ...it, enabled: !it.enabled } : it))
    );
  };

  // Stack display is top-to-bottom (last array index shown first as top pass)
  const handleMoveItem = (uid: string, direction: 'up' | 'down') => {
    setStack((prev) => {
      const idx = prev.findIndex((it) => it.uid === uid);
      if (idx === -1) return prev;
      // Moving "up" in the visual stack moves toward the end of the execution array (applied later/on top)
      const swapWith = direction === 'up' ? idx + 1 : idx - 1;
      if (swapWith < 0 || swapWith >= prev.length) return prev;
      const copy = [...prev];
      const temp = copy[idx];
      copy[idx] = copy[swapWith];
      copy[swapWith] = temp;
      return copy;
    });
  };

  const handleDuplicateItem = (uid: string) => {
    if (stack.length >= MAX_FILTER_STACK_LAYERS) return;
    const idx = stack.findIndex((it) => it.uid === uid);
    if (idx === -1) return;
    const src = stack[idx];
    const clone = createFilterStackItem(src.id, {
      enabled: src.enabled,
      blendMode: src.blendMode,
      intensity: src.intensity,
      paramA: src.paramA,
      paramB: src.paramB,
      colorA: src.colorA,
      colorB: src.colorB,
    });
    const next = [...stack];
    next.splice(idx + 1, 0, clone);
    setStack(next);
    setSelectedUid(clone.uid);
  };

  const handleDeleteItem = (uid: string) => {
    setStack((prev) => {
      const idx = prev.findIndex((it) => it.uid === uid);
      if (idx === -1) return prev;
      const next = prev.filter((it) => it.uid !== uid);
      if (selectedUid === uid) {
        const neighbor = next[Math.min(idx, next.length - 1)] || null;
        setSelectedUid(neighbor ? neighbor.uid : null);
      }
      return next;
    });
  };

  const displayStack = [...stack].reverse();

  return (
    <div
      className="fixed inset-0 z-[100] bg-[#090B09]/92 backdrop-blur-sm flex items-center justify-center p-2 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Filter Gallery"
    >
      <div className="w-full h-full max-w-[1440px] max-h-[920px] rounded-xl bg-[#131713] border border-[#242C24] shadow-2xl flex flex-col overflow-hidden">
        {/* Top Bar */}
        <header className="h-12 px-4 border-b border-[#242C24] flex items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <SlidersHorizontal className="w-4 h-4 text-[#A3E635] shrink-0" />
            <h2 className="text-sm font-semibold text-[#F3F6F1] whitespace-nowrap">
              Filter Gallery
            </h2>
            <span className="text-xs text-[#637061] truncate">
              · {layer.name} · {layer.type === 'text' ? 'Text' : 'Photo'}
            </span>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onMouseDown={() => setCompareOriginal(true)}
              onMouseUp={() => setCompareOriginal(false)}
              onMouseLeave={() => setCompareOriginal(false)}
              onTouchStart={() => setCompareOriginal(true)}
              onTouchEnd={() => setCompareOriginal(false)}
              onClick={() => setCompareOriginal((prev) => !prev)}
              className={`h-8 px-3 rounded-lg border text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
                compareOriginal
                  ? 'border-[#84CC16] bg-[#84CC16]/15 text-[#A3E635]'
                  : 'border-[#242C24] bg-[#090B09] text-[#CBD5C8] hover:border-[#313B31]'
              }`}
              title="Toggle or hold to compare original"
            >
              <Eye className="w-3.5 h-3.5" />
              {compareOriginal ? 'Showing Original' : 'Compare Original'}
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close Filter Gallery"
              className="w-8 h-8 rounded-lg border border-[#242C24] hover:border-[#313B31] bg-[#090B09] text-[#98A695] hover:text-[#F3F6F1] flex items-center justify-center cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </header>

        {/* Body: Left Presets · Center Live Canvas · Right Effect Stack + Controls */}
        <div className="flex-1 min-h-0 flex flex-col lg:flex-row overflow-hidden">
          {/* Left: Categories & Thumbnail Grid */}
          <aside className="lg:w-[310px] xl:w-[344px] border-b lg:border-b-0 lg:border-r border-[#242C24] flex flex-col min-h-0 shrink-0 max-h-[30vh] lg:max-h-none bg-[#101310]">
            <div className="p-2.5 border-b border-[#242C24] flex items-center gap-1 overflow-x-auto no-scrollbar">
              {FILTER_GALLERY_CATEGORIES.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setCategory(cat.id)}
                  className={`h-7 px-2.5 rounded-md text-[11px] font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    category === cat.id
                      ? 'bg-[#84CC16] text-[#090B09]'
                      : 'text-[#98A695] hover:text-[#F3F6F1] hover:bg-[#1A1F1A]'
                  }`}
                >
                  {cat.label}
                </button>
              ))}
            </div>
            <div className="px-3 pt-2.5 pb-1 flex items-center justify-between text-[11px] text-[#637061]">
              <span>Click to replace · + to stack</span>
              <span className="font-mono tabular-nums">{visiblePresets.length}</span>
            </div>
            <div className="flex-1 overflow-y-auto px-3 pb-3 pt-1 grid grid-cols-3 sm:grid-cols-4 lg:grid-cols-2 gap-2 content-start">
              {visiblePresets.map((p) => (
                <FilterThumbnail
                  key={p.id}
                  thumbBase={thumbBase}
                  filterId={p.id}
                  active={activeItem?.id === p.id}
                  canAddMore={canAddMore}
                  onSelect={() => handleReplaceWithPreset(p.id)}
                  onAdd={() => handleAddPresetLayer(p.id)}
                />
              ))}
            </div>
          </aside>

          {/* Center: Live Composite Preview Canvas */}
          <main className="flex-1 min-w-0 min-h-0 bg-[#090B09] flex items-center justify-center p-4 sm:p-6 overflow-hidden relative">
            {loading ? (
              <p className="text-xs text-[#98A695]">Preparing live preview...</p>
            ) : !baseCanvas ? (
              <p className="text-xs text-[#98A695]">
                Could not load layer preview for filtering.
              </p>
            ) : (
              <div
                className="max-w-full max-h-full rounded-lg border border-[#242C24] overflow-hidden flex items-center justify-center shadow-2xl"
                style={{
                  backgroundImage:
                    'linear-gradient(45deg, #131713 25%, transparent 25%), linear-gradient(-45deg, #131713 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #131713 75%), linear-gradient(-45deg, transparent 75%, #131713 75%)',
                  backgroundSize: '16px 16px',
                  backgroundPosition: '0 0, 0 8px, 8px -8px, -8px 0px',
                }}
              >
                <canvas
                  ref={previewRef}
                  className="max-w-full max-h-[46vh] lg:max-h-[calc(100vh-140px)] object-contain block"
                />
              </div>
            )}
          </main>

          {/* Right: Effect Stack + Active Layer Parameters */}
          <aside className="lg:w-[312px] border-t lg:border-t-0 lg:border-l border-[#242C24] bg-[#131713] flex flex-col min-h-0 shrink-0">
            {/* Scrollable Stack + Controls */}
            <div className="flex-1 min-h-0 overflow-y-auto p-4 space-y-4">
              {/* Effect Stack List */}
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-[#F3F6F1]">
                    <Layers className="w-3.5 h-3.5 text-[#A3E635]" />
                    <span>Effect Stack</span>
                    <span className="font-mono tabular-nums text-[11px] font-normal text-[#637061]">
                      · {stack.length}/{MAX_FILTER_STACK_LAYERS}
                    </span>
                  </div>
                  <button
                    type="button"
                    disabled={!canAddMore}
                    onClick={() => handleAddPresetLayer(activeItem?.id || 'duotone')}
                    className={`h-6 px-2 rounded-md border text-[11px] font-medium inline-flex items-center gap-1 transition-colors whitespace-nowrap ${
                      canAddMore
                        ? 'border-[#242C24] hover:border-[#84CC16]/60 bg-[#090B09] text-[#A3E635] cursor-pointer'
                        : 'border-[#1E241E] bg-[#0F120F] text-[#4F5A4D] cursor-not-allowed'
                    }`}
                    title={canAddMore ? 'Add another effect layer on top' : 'Maximum 8 effect layers reached'}
                  >
                    <Plus className="w-3 h-3" />
                    Add
                  </button>
                </div>

                {displayStack.length === 0 ? (
                  <div className="rounded-lg border border-dashed border-[#242C24] bg-[#090B09] px-3 py-4 text-center space-y-2">
                    <p className="text-[11px] text-[#98A695]">
                      No effects in stack. Add a filter to begin.
                    </p>
                    <button
                      type="button"
                      onClick={() => handleAddPresetLayer('oil-paint')}
                      className="h-7 px-3 rounded-md bg-[#84CC16] hover:bg-[#A3E635] text-[#090B09] text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Plus className="w-3 h-3" />
                      Add First Effect
                    </button>
                  </div>
                ) : (
                  <div className="space-y-1">
                    {displayStack.map((item, visualIdx) => {
                      const arrayIdx = stack.length - 1 - visualIdx;
                      const preset = FILTER_GALLERY_MAP[item.id];
                      const isSelected = activeItem?.uid === item.uid;
                      const canMoveUp = arrayIdx < stack.length - 1;
                      const canMoveDown = arrayIdx > 0;
                      const blendLabel = BLEND_LABEL_MAP[item.blendMode] || 'Normal';
                      return (
                        <div
                          key={item.uid}
                          role="button"
                          tabIndex={0}
                          onClick={() => setSelectedUid(item.uid)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' || e.key === ' ') {
                              e.preventDefault();
                              setSelectedUid(item.uid);
                            }
                          }}
                          className={`rounded-lg border px-2 py-1.5 flex items-center gap-1.5 transition-colors cursor-pointer ${
                            isSelected
                              ? 'border-[#84CC16] bg-[#1A1F1A]'
                              : 'border-[#242C24] bg-[#090B09] hover:border-[#313B31]'
                          } ${!item.enabled ? 'opacity-60' : ''}`}
                        >
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleToggleItem(item.uid);
                            }}
                            title={item.enabled ? 'Hide effect' : 'Show effect'}
                            aria-label={item.enabled ? `Hide ${preset.name}` : `Show ${preset.name}`}
                            className={`w-6 h-6 rounded flex items-center justify-center shrink-0 cursor-pointer transition-colors ${
                              item.enabled
                                ? 'text-[#A3E635] hover:bg-[#242C24]'
                                : 'text-[#637061] hover:text-[#CBD5C8] hover:bg-[#242C24]'
                            }`}
                          >
                            {item.enabled ? (
                              <Eye className="w-3.5 h-3.5" />
                            ) : (
                              <EyeOff className="w-3.5 h-3.5" />
                            )}
                          </button>

                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-1.5">
                              <span className="font-mono tabular-nums text-[10px] text-[#637061] shrink-0">
                                {arrayIdx + 1}
                              </span>
                              <span
                                className={`text-[11.5px] font-medium truncate ${
                                  isSelected ? 'text-[#F3F6F1]' : 'text-[#CBD5C8]'
                                }`}
                              >
                                {preset.name}
                              </span>
                            </div>
                            <div className="text-[10px] text-[#637061] font-mono tabular-nums truncate">
                              {blendLabel} · {Math.round(item.intensity)}%
                            </div>
                          </div>

                          <div className="flex items-center gap-0.5 shrink-0">
                            <button
                              type="button"
                              disabled={!canMoveUp}
                              onClick={(e) => {
                                e.stopPropagation();
                                handleMoveItem(item.uid, 'up');
                              }}
                              title="Move effect up (apply later)"
                              aria-label="Move effect up"
                              className="w-5 h-5 rounded flex items-center justify-center text-[#98A695] hover:text-[#F3F6F1] hover:bg-[#242C24] disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer"
                            >
                              <ArrowUp className="w-3 h-3" />
                            </button>
                            <button
                              type="button"
                              disabled={!canMoveDown}
                              onClick={(e) => {
                                e.stopPropagation();
                                handleMoveItem(item.uid, 'down');
                              }}
                              title="Move effect down (apply earlier)"
                              aria-label="Move effect down"
                              className="w-5 h-5 rounded flex items-center justify-center text-[#98A695] hover:text-[#F3F6F1] hover:bg-[#242C24] disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer"
                            >
                              <ArrowDown className="w-3 h-3" />
                            </button>
                            <button
                              type="button"
                              disabled={!canAddMore}
                              onClick={(e) => {
                                e.stopPropagation();
                                handleDuplicateItem(item.uid);
                              }}
                              title="Duplicate effect"
                              aria-label="Duplicate effect"
                              className="w-5 h-5 rounded flex items-center justify-center text-[#98A695] hover:text-[#F3F6F1] hover:bg-[#242C24] disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer"
                            >
                              <Copy className="w-3 h-3" />
                            </button>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleDeleteItem(item.uid);
                              }}
                              title="Remove effect"
                              aria-label="Remove effect"
                              className="w-5 h-5 rounded flex items-center justify-center text-[#98A695] hover:text-[#FCA5A5] hover:bg-[#2A1619] cursor-pointer"
                            >
                              <Trash2 className="w-3 h-3" />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                    <p className="text-[10px] text-[#637061] pt-0.5">
                      Bottom layer runs first; top layer blends last.
                    </p>
                  </div>
                )}
              </div>

              {/* Active Effect Controls */}
              {activeItem && activePreset && (
                <div className="border-t border-[#242C24] pt-4 space-y-3.5">
                  <div>
                    <div className="text-[11px] text-[#637061] capitalize">
                      {activePreset.category} · Selected Effect
                    </div>
                    <h3 className="text-sm font-semibold text-[#F3F6F1] mt-0.5">
                      {activePreset.name}
                    </h3>
                    <p className="text-[11px] text-[#98A695] mt-0.5 leading-relaxed">
                      {activePreset.description}
                    </p>
                  </div>

                  {/* Blend Mode */}
                  <label className="block space-y-1.5">
                    <span className="block text-xs text-[#CBD5C8]">Blend Mode</span>
                    <select
                      value={activeItem.blendMode}
                      onChange={(e) =>
                        updateActiveItem({
                          blendMode: e.target.value as FilterGalleryBlendMode,
                        })
                      }
                      aria-label="Effect blend mode"
                      className="w-full h-8 px-2.5 rounded-lg bg-[#090B09] border border-[#242C24] hover:border-[#313B31] focus:border-[#84CC16] text-xs text-[#F3F6F1] outline-none cursor-pointer"
                    >
                      {FILTER_BLEND_MODES.map((m) => (
                        <option key={m.id} value={m.id} className="bg-[#131713]">
                          {m.label}
                        </option>
                      ))}
                    </select>
                  </label>

                  {/* Intensity */}
                  <label className="block space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-[#CBD5C8]">Strength</span>
                      <span className="font-mono tabular-nums text-[#A3E635]">
                        {Math.round(activeItem.intensity)}%
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      value={activeItem.intensity}
                      onChange={(e) =>
                        updateActiveItem({ intensity: Number(e.target.value) })
                      }
                      className="w-full accent-[#84CC16] cursor-pointer"
                    />
                  </label>

                  {/* Param A */}
                  <label className="block space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-[#CBD5C8]">{activePreset.labelA}</span>
                      <span className="font-mono tabular-nums text-[#98A695]">
                        {Math.round(activeItem.paramA)}
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      value={activeItem.paramA}
                      onChange={(e) =>
                        updateActiveItem({ paramA: Number(e.target.value) })
                      }
                      className="w-full accent-[#84CC16] cursor-pointer"
                    />
                  </label>

                  {/* Param B */}
                  <label className="block space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-[#CBD5C8]">{activePreset.labelB}</span>
                      <span className="font-mono tabular-nums text-[#98A695]">
                        {Math.round(activeItem.paramB)}
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      value={activeItem.paramB}
                      onChange={(e) =>
                        updateActiveItem({ paramB: Number(e.target.value) })
                      }
                      className="w-full accent-[#84CC16] cursor-pointer"
                    />
                  </label>

                  {activePreset.supportsColors && (
                    <div className="pt-2 border-t border-[#242C24] grid grid-cols-2 gap-2.5">
                      <label className="space-y-1">
                        <span className="block text-[11px] text-[#98A695]">Ink / Shadow</span>
                        <input
                          type="color"
                          value={activeItem.colorA || activePreset.defaultColorA || '#131713'}
                          onChange={(e) => updateActiveItem({ colorA: e.target.value })}
                          className="w-full h-8 rounded-md bg-[#090B09] border border-[#242C24] cursor-pointer p-0.5"
                        />
                      </label>
                      <label className="space-y-1">
                        <span className="block text-[11px] text-[#98A695]">Highlight</span>
                        <input
                          type="color"
                          value={activeItem.colorB || activePreset.defaultColorB || '#F3F6F1'}
                          onChange={(e) => updateActiveItem({ colorB: e.target.value })}
                          className="w-full h-8 rounded-md bg-[#090B09] border border-[#242C24] cursor-pointer p-0.5"
                        />
                      </label>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Footer Actions */}
            <div className="p-4 pt-3 space-y-2 border-t border-[#242C24] shrink-0">
              <button
                type="button"
                onClick={() => {
                  onApply(layer.id, undefined);
                  onClose();
                }}
                className="w-full h-8 rounded-lg border border-[#242C24] hover:border-[#313B31] bg-[#090B09] text-xs font-medium text-[#CBD5C8] hover:text-[#F3F6F1] inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Remove All Effects
              </button>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="h-9 rounded-lg border border-[#242C24] hover:border-[#313B31] text-xs font-medium text-[#CBD5C8] hover:text-[#F3F6F1] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const cfg = buildFilterGalleryConfigFromStack(stack);
                    onApply(layer.id, cfg);
                    onClose();
                  }}
                  className="h-9 rounded-lg bg-[#84CC16] hover:bg-[#A3E635] text-[#090B09] text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
                >
                  <Check className="w-3.5 h-3.5" />
                  {activeCount > 1 ? `Apply (${activeCount})` : 'Apply'}
                </button>
              </div>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
};

export function isFilterGallerySupportedLayer(
  layer: CanvasLayer | null | undefined
): layer is ImageLayer | TextLayer {
  return Boolean(layer && (layer.type === 'image' || layer.type === 'text'));
}
