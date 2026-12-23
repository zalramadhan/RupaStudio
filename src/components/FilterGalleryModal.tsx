import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Check, Eye, RotateCcw, SlidersHorizontal, X } from 'lucide-react';
import type {
  CanvasLayer,
  FilterGalleryCategory,
  FilterGalleryConfig,
  FilterGalleryId,
  ImageLayer,
  TextLayer,
} from '../types/editor';
import {
  applyFilterGalleryToCanvas,
  createDefaultFilterConfig,
  FILTER_GALLERY_CATEGORIES,
  FILTER_GALLERY_MAP,
  FILTER_GALLERY_PRESETS,
} from '../lib/filterGallery';
import { loadHtmlImage } from '../lib/imageUtils';
import { computeImageCropRect } from '../lib/layoutUtils';
import { buildFontCss, getTransformedText } from '../lib/textMetrics';

interface FilterGalleryModalProps {
  open: boolean;
  layer: ImageLayer | TextLayer | null;
  onApply: (layerId: string, config: FilterGalleryConfig | undefined) => void;
  onClose: () => void;
}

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
  onSelect: () => void;
}> = ({ thumbBase, filterId, active, onSelect }) => {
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
    <button
      type="button"
      onClick={onSelect}
      className={`group rounded-lg border text-left overflow-hidden transition-colors cursor-pointer ${
        active
          ? 'border-[#84CC16] bg-[#1A1F1A]'
          : 'border-[#242C24] bg-[#101310] hover:border-[#313B31]'
      }`}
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
  );
};

export const FilterGalleryModal: React.FC<FilterGalleryModalProps> = ({
  open,
  layer,
  onApply,
  onClose,
}) => {
  const [category, setCategory] = useState<'all' | FilterGalleryCategory>('all');
  const [draft, setDraft] = useState<FilterGalleryConfig | null>(null);
  const [compareOriginal, setCompareOriginal] = useState(false);
  const [baseCanvas, setBaseCanvas] = useState<HTMLCanvasElement | null>(null);
  const [thumbBase, setThumbBase] = useState<HTMLCanvasElement | null>(null);
  const [loading, setLoading] = useState(false);
  const previewRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (!open || !layer) return;
    setDraft(layer.filterGallery ? { ...layer.filterGallery } : createDefaultFilterConfig('oil-paint'));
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
          const crop = computeImageCropRect(layer);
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
            ctx.drawImage(img, crop.x, crop.y, crop.width, crop.height, 0, 0, cw, ch);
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

  // Render live preview canvas whenever base or draft changes
  useEffect(() => {
    const out = previewRef.current;
    if (!out || !baseCanvas) return;
    const result =
      compareOriginal || !draft || draft.intensity <= 0
        ? baseCanvas
        : applyFilterGalleryToCanvas(baseCanvas, draft);
    out.width = result.width;
    out.height = result.height;
    const ctx = out.getContext('2d');
    if (ctx) {
      ctx.clearRect(0, 0, out.width, out.height);
      ctx.drawImage(result, 0, 0);
    }
  }, [baseCanvas, draft, compareOriginal]);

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

  const activePreset = draft ? FILTER_GALLERY_MAP[draft.id] : FILTER_GALLERY_PRESETS[0];

  const handlePickPreset = (id: FilterGalleryId) => {
    setDraft(createDefaultFilterConfig(id));
    setCompareOriginal(false);
  };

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
              · {layer.name} ({layer.type === 'text' ? 'Text' : 'Photo'})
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

        {/* Body: Left Presets · Center Live Canvas · Right Sliders */}
        <div className="flex-1 min-h-0 flex flex-col lg:flex-row overflow-hidden">
          {/* Left: Categories & Thumbnail Grid */}
          <aside className="lg:w-[320px] xl:w-[356px] border-b lg:border-b-0 lg:border-r border-[#242C24] flex flex-col min-h-0 shrink-0 max-h-[34vh] lg:max-h-none bg-[#101310]">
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
            <div className="flex-1 overflow-y-auto p-3 grid grid-cols-3 sm:grid-cols-4 lg:grid-cols-2 gap-2 content-start">
              {visiblePresets.map((p) => (
                <FilterThumbnail
                  key={p.id}
                  thumbBase={thumbBase}
                  filterId={p.id}
                  active={draft?.id === p.id}
                  onSelect={() => handlePickPreset(p.id)}
                />
              ))}
            </div>
          </aside>

          {/* Center: Live Preview Canvas */}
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
                  className="max-w-full max-h-[58vh] lg:max-h-[calc(100vh-140px)] object-contain block"
                />
              </div>
            )}
          </main>

          {/* Right: Filter Parameters */}
          <aside className="lg:w-[272px] border-t lg:border-t-0 lg:border-l border-[#242C24] bg-[#131713] p-4 flex flex-col justify-between gap-4 shrink-0 overflow-y-auto">
            {draft && activePreset ? (
              <div className="space-y-4">
                <div>
                  <div className="text-xs text-[#637061] capitalize">
                    {activePreset.category}
                  </div>
                  <h3 className="text-base font-semibold text-[#F3F6F1] mt-0.5">
                    {activePreset.name}
                  </h3>
                  <p className="text-xs text-[#98A695] mt-1 leading-relaxed">
                    {activePreset.description}
                  </p>
                </div>

                <div className="border-t border-[#242C24] pt-4 space-y-3.5">
                  <label className="block space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-[#CBD5C8]">Intensity</span>
                      <span className="font-mono tabular-nums text-[#A3E635]">
                        {Math.round(draft.intensity)}%
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      value={draft.intensity}
                      onChange={(e) =>
                        setDraft((prev) =>
                          prev ? { ...prev, intensity: Number(e.target.value) } : prev
                        )
                      }
                      className="w-full accent-[#84CC16] cursor-pointer"
                    />
                  </label>

                  <label className="block space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-[#CBD5C8]">{activePreset.labelA}</span>
                      <span className="font-mono tabular-nums text-[#98A695]">
                        {Math.round(draft.paramA)}
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      value={draft.paramA}
                      onChange={(e) =>
                        setDraft((prev) =>
                          prev ? { ...prev, paramA: Number(e.target.value) } : prev
                        )
                      }
                      className="w-full accent-[#84CC16] cursor-pointer"
                    />
                  </label>

                  <label className="block space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-[#CBD5C8]">{activePreset.labelB}</span>
                      <span className="font-mono tabular-nums text-[#98A695]">
                        {Math.round(draft.paramB)}
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      value={draft.paramB}
                      onChange={(e) =>
                        setDraft((prev) =>
                          prev ? { ...prev, paramB: Number(e.target.value) } : prev
                        )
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
                          value={draft.colorA || activePreset.defaultColorA || '#131713'}
                          onChange={(e) =>
                            setDraft((prev) =>
                              prev ? { ...prev, colorA: e.target.value } : prev
                            )
                          }
                          className="w-full h-8 rounded-md bg-[#090B09] border border-[#242C24] cursor-pointer p-0.5"
                        />
                      </label>
                      <label className="space-y-1">
                        <span className="block text-[11px] text-[#98A695]">Highlight</span>
                        <input
                          type="color"
                          value={draft.colorB || activePreset.defaultColorB || '#F3F6F1'}
                          onChange={(e) =>
                            setDraft((prev) =>
                              prev ? { ...prev, colorB: e.target.value } : prev
                            )
                          }
                          className="w-full h-8 rounded-md bg-[#090B09] border border-[#242C24] cursor-pointer p-0.5"
                        />
                      </label>
                    </div>
                  )}
                </div>
              </div>
            ) : null}

            <div className="space-y-2 border-t border-[#242C24] pt-3">
              <button
                type="button"
                onClick={() => {
                  onApply(layer.id, undefined);
                  onClose();
                }}
                className="w-full h-8 rounded-lg border border-[#242C24] hover:border-[#313B31] bg-[#090B09] text-xs font-medium text-[#CBD5C8] hover:text-[#F3F6F1] inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Remove Filter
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
                    if (draft && draft.intensity > 0) onApply(layer.id, draft);
                    else onApply(layer.id, undefined);
                    onClose();
                  }}
                  className="h-9 rounded-lg bg-[#84CC16] hover:bg-[#A3E635] text-[#090B09] text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Check className="w-3.5 h-3.5" />
                  Apply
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
