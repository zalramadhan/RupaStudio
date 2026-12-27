import React, { useEffect } from 'react';
import {
  X,
  Plus,
  Copy,
  Trash2,
  ChevronLeft,
  ChevronRight,
  LayoutGrid,
} from 'lucide-react';
import type { CanvasLayer, GradientFill, Slide } from '../types/editor';
import { resolveIconPathColor, VECTOR_ICON_MAP } from '../lib/vectorIcons';
import { buildCssTextEffectStyle } from '../lib/textEffects';
import { radialShapeToSvgPathD, resolveRadialShapeConfig } from '../lib/radialShape';
import { gradientToCss } from '../lib/gradientUtils';

interface CarouselGridModalProps {
  open: boolean;
  slides: Slide[];
  activeSlideId: string;
  onClose: () => void;
  onSelectSlide: (id: string) => void;
  onAddSlide: () => void;
  onDuplicateSlide: (id: string) => void;
  onDeleteSlide: (id: string) => void;
  onReorderSlides: (fromIndex: number, toIndex: number) => void;
}

const getLayerFillStyle = (fill: string, grad?: GradientFill) => {
  if (grad?.enabled) {
    return gradientToCss(grad);
  }
  return fill;
};

const MiniLayerPreview: React.FC<{ layer: CanvasLayer; canvasW: number; canvasH: number }> = ({
  layer,
  canvasW,
  canvasH,
}) => {
  if (!layer.visible) return null;

  const leftPct = (layer.x / canvasW) * 100;
  const topPct = (layer.y / canvasH) * 100;
  const widthPct = (layer.width / canvasW) * 100;
  const heightPct = (layer.height / canvasH) * 100;

  const baseStyle: React.CSSProperties = {
    position: 'absolute',
    left: `${leftPct}%`,
    top: `${topPct}%`,
    width: `${widthPct}%`,
    height: `${heightPct}%`,
    opacity: layer.opacity,
    transform: layer.rotation ? `rotate(${layer.rotation}deg)` : undefined,
    transformOrigin: 'top left',
    pointerEvents: 'none',
  };

  if (layer.type === 'image') {
    const isCircle = layer.frameShape === 'circle';
    const isRounded = layer.frameShape === 'rounded' || layer.frameShape === 'pill';
    return (
      <div
        style={{
          ...baseStyle,
          overflow: 'hidden',
          borderRadius: isCircle ? '9999px' : isRounded ? '8%' : undefined,
        }}
      >
        <img
          src={layer.src}
          alt=""
          draggable={false}
          className="w-full h-full object-cover"
          style={{
            transform: [
              layer.flipX ? 'scaleX(-1)' : '',
              layer.flipY ? 'scaleY(-1)' : '',
              layer.cropScale && layer.cropScale > 1 ? `scale(${layer.cropScale})` : '',
            ]
              .filter(Boolean)
              .join(' ') || undefined,
            filter: layer.grayscale ? 'grayscale(1)' : undefined,
          }}
        />
      </div>
    );
  }

  if (layer.type === 'text') {
    // Scale font proportionally relative to card width using cqi (container query inline size)
    const fontCqi = (layer.fontSize / canvasW) * 100;
    const textContent =
      layer.textTransform === 'uppercase'
        ? layer.text.toUpperCase()
        : layer.textTransform === 'lowercase'
          ? layer.text.toLowerCase()
          : layer.text;

    return (
      <div
        style={{
          ...baseStyle,
          fontFamily: `"${layer.fontFamily}", sans-serif`,
          fontSize: `${fontCqi}cqi`,
          fontWeight: layer.fontWeight,
          fontStyle: layer.fontStyle,
          lineHeight: layer.lineHeight,
          letterSpacing: `${(layer.letterSpacing / canvasW) * 100}cqi`,
          textAlign: layer.textAlign,
          color: layer.fillGradient?.enabled ? layer.fillGradient.from : layer.fill,
          whiteSpace: 'pre-wrap',
          overflow: 'hidden',
          wordBreak: 'break-word',
          display: 'flex',
          alignItems: 'flex-start',
          justifyContent:
            layer.textAlign === 'center'
              ? 'center'
              : layer.textAlign === 'right'
                ? 'flex-end'
                : 'flex-start',
          backgroundColor:
            layer.backgroundColor && (layer.backgroundOpacity ?? 0) > 0
              ? layer.backgroundColor
              : undefined,
          borderRadius: layer.backgroundRadius ? `${(layer.backgroundRadius / canvasW) * 100}cqi` : undefined,
        }}
      >
        <span
          style={{
            width: '100%',
            ...(layer.effect3d?.enabled
              ? buildCssTextEffectStyle(
                  layer.fill,
                  layer.stroke,
                  layer.strokeWidth,
                  layer.effect3d,
                  0.2
                )
              : {}),
            ...((layer.blurConfig?.mode && layer.blurConfig.mode !== 'none' && layer.blurConfig.amount > 0) ||
            (layer.blur ?? 0) > 0 ||
            (layer.grainEffect?.enabled && layer.grainEffect.invert)
              ? {
                  filter: [
                    layer.grainEffect?.enabled && layer.grainEffect.invert ? 'invert(1)' : '',
                    (layer.blurConfig?.mode && layer.blurConfig.mode !== 'none' && layer.blurConfig.amount > 0) ||
                    (layer.blur ?? 0) > 0
                      ? `blur(${Math.min(
                          6,
                          Math.max(0.5, (layer.blurConfig?.amount ?? layer.blur ?? 0) / 10)
                        ).toFixed(1)}px)`
                      : '',
                  ]
                    .filter(Boolean)
                    .join(' '),
                }
              : {}),
          }}
        >
          {textContent}
        </span>
      </div>
    );
  }

  if (layer.type === 'circle') {
    return (
      <div
        style={{
          ...baseStyle,
          background: getLayerFillStyle(layer.fill, layer.fillGradient),
          borderRadius: '9999px',
          border:
            layer.strokeWidth > 0 && layer.stroke !== 'transparent'
              ? `1px solid ${layer.stroke}`
              : undefined,
        }}
      />
    );
  }

  if (layer.type === 'line') {
    return (
      <div
        style={{
          ...baseStyle,
          height: `${Math.max(0.4, (Math.max(2, layer.height) / canvasH) * 100)}%`,
          background: getLayerFillStyle(layer.fill, layer.fillGradient),
          borderRadius: '9999px',
        }}
      />
    );
  }

  if (layer.type === 'arrow') {
    const color = layer.fillGradient?.enabled ? layer.fillGradient.from : layer.fill;
    return (
      <div style={baseStyle}>
        <svg viewBox="0 0 100 48" preserveAspectRatio="none" className="w-full h-full">
          <path d="M0 16 H68 V0 L100 24 L68 48 V32 H0 Z" fill={color} />
        </svg>
      </div>
    );
  }

  if (layer.type === 'star' || layer.type === 'badge') {
    const color = layer.fillGradient?.enabled ? layer.fillGradient.from : layer.fill;
    const cfg = resolveRadialShapeConfig(layer);
    const d = radialShapeToSvgPathD(cfg);
    return (
      <div style={baseStyle}>
        <svg
          viewBox={`0 0 ${Math.max(1, cfg.width)} ${Math.max(1, cfg.height)}`}
          preserveAspectRatio="none"
          className="w-full h-full"
        >
          <path d={d} fill={color} />
        </svg>
      </div>
    );
  }

  if (layer.type === 'icon') {
    const def = layer.iconId ? VECTOR_ICON_MAP[layer.iconId] : undefined;
    if (!def) return null;
    const vbW = def.viewBoxW ?? 24;
    const vbH = def.viewBoxH ?? 24;
    const isMultiColor = Boolean(def.colorSlots && def.colorSlots.length > 0);
    const color = layer.fillGradient?.enabled ? layer.fillGradient.from : layer.fill;
    return (
      <div style={baseStyle}>
        <svg viewBox={`0 0 ${vbW} ${vbH}`} preserveAspectRatio="none" className="w-full h-full">
          {def.paths.map((p, idx) => {
            const slotColor =
              isMultiColor && p.colorSlot
                ? resolveIconPathColor(def, p, layer.iconColors, color)
                : color;
            return p.mode === 'stroke' ? (
              <path
                key={idx}
                d={p.d}
                fill="none"
                stroke={slotColor}
                strokeWidth={p.strokeOnlyWidth ?? 2}
                strokeLinecap={p.strokeLinecap ?? 'round'}
                strokeLinejoin={p.strokeLinejoin ?? 'round'}
              />
            ) : (
              <path
                key={idx}
                d={p.d}
                fill={slotColor}
                fillRule={p.fillRule}
                fillOpacity={p.fillOpacity}
              />
            );
          })}
        </svg>
      </div>
    );
  }

  return (
    <div
      style={{
        ...baseStyle,
        background: getLayerFillStyle(layer.fill, layer.fillGradient),
        borderRadius: layer.cornerRadius
          ? `${(layer.cornerRadius / Math.min(layer.width, layer.height)) * 50}%`
          : undefined,
        border:
          layer.strokeWidth > 0 && layer.stroke !== 'transparent'
            ? `1px solid ${layer.stroke}`
            : undefined,
      }}
    />
  );
};

export const CarouselGridModal: React.FC<CarouselGridModalProps> = ({
  open,
  slides,
  activeSlideId,
  onClose,
  onSelectSlide,
  onAddSlide,
  onDuplicateSlide,
  onDeleteSlide,
  onReorderSlides,
}) => {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-3 sm:p-6"
      onClick={onClose}
    >
      <div
        className="w-full max-w-5xl max-h-[90vh] rounded-2xl bg-[#101310] border border-[#242C24] shadow-2xl flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-4 sm:px-5 py-3.5 border-b border-[#242C24] flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-lg bg-[#84CC16]/15 border border-[#84CC16]/40 flex items-center justify-center text-[#A3E635] shrink-0">
              <LayoutGrid className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h2
                className="text-sm font-semibold text-[#F3F6F1] truncate"
                style={{ fontFamily: '"Plus Jakarta Sans", sans-serif' }}
              >
                All Slides Overview
              </h2>
              <p className="text-[11px] text-[#7D8C7B] truncate">
                {slides.length} carousel {slides.length === 1 ? 'slide' : 'slides'} · Tap a slide to edit
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onAddSlide}
              className="h-8 px-3 rounded-lg bg-[#84CC16] hover:bg-[#A3E635] text-[#0A0D07] text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Add Slide</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-lg text-[#98A695] hover:text-[#F3F6F1] hover:bg-[#1A1F1A] transition-colors cursor-pointer"
              aria-label="Close grid overview"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Grid Body */}
        <div className="flex-1 overflow-y-auto studio-scroll p-4 sm:p-5">
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4">
            {slides.map((slide, idx) => {
              const isActive = slide.id === activeSlideId;
              const bgStyle: React.CSSProperties = slide.canvas.backgroundGradient.enabled
                ? {
                    background: gradientToCss(slide.canvas.backgroundGradient),
                  }
                : { backgroundColor: slide.canvas.backgroundColor };

              return (
                <div
                  key={slide.id}
                  className={`group rounded-xl border p-2.5 flex flex-col gap-2 transition-colors ${
                    isActive
                      ? 'bg-[#84CC16]/10 border-[#84CC16]'
                      : 'bg-[#131713] border-[#242C24] hover:border-[#313B31]'
                  }`}
                >
                  {/* Visual Preview */}
                  <button
                    type="button"
                    onClick={() => {
                      onSelectSlide(slide.id);
                      onClose();
                    }}
                    className="relative w-full rounded-lg overflow-hidden ring-1 ring-white/10 cursor-pointer flex items-center justify-center bg-[#090B09]"
                    style={{
                      aspectRatio: `${slide.canvas.width} / ${slide.canvas.height}`,
                      maxHeight: 240,
                      containerType: 'inline-size',
                      ...bgStyle,
                    }}
                    title={`Open Slide ${idx + 1}`}
                  >
                    {slide.layers.map((layer) => (
                      <MiniLayerPreview
                        key={layer.id}
                        layer={layer}
                        canvasW={slide.canvas.width}
                        canvasH={slide.canvas.height}
                      />
                    ))}

                    <span className="absolute top-1.5 left-1.5 px-1.5 py-0.5 rounded bg-black/70 text-[10px] font-mono font-semibold text-white">
                      {idx + 1}
                    </span>
                    {isActive && (
                      <span className="absolute top-1.5 right-1.5 px-1.5 py-0.5 rounded bg-[#84CC16] text-[9px] font-bold uppercase tracking-wide text-[#0A0D07]">
                        Active
                      </span>
                    )}
                  </button>

                  {/* Metadata & Quick Actions */}
                  <div className="flex items-center justify-between gap-1.5">
                    <div className="min-w-0">
                      <div className="text-[11px] font-medium text-[#E3E9E0] truncate">
                        Slide {idx + 1}
                      </div>
                      <div className="text-[10px] font-mono tabular-nums text-[#637061]">
                        {slide.layers.length} {slide.layers.length === 1 ? 'layer' : 'layers'} · {slide.canvas.width}×{slide.canvas.height}
                      </div>
                    </div>

                    <div className="flex items-center gap-0.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          if (idx > 0) onReorderSlides(idx, idx - 1);
                        }}
                        disabled={idx === 0}
                        className="p-1 rounded text-[#98A695] hover:text-[#F3F6F1] hover:bg-[#1A1F1A] disabled:opacity-25 cursor-pointer"
                        title="Move left"
                        aria-label={`Move Slide ${idx + 1} left`}
                      >
                        <ChevronLeft className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          if (idx < slides.length - 1) onReorderSlides(idx, idx + 1);
                        }}
                        disabled={idx === slides.length - 1}
                        className="p-1 rounded text-[#98A695] hover:text-[#F3F6F1] hover:bg-[#1A1F1A] disabled:opacity-25 cursor-pointer"
                        title="Move right"
                        aria-label={`Move Slide ${idx + 1} right`}
                      >
                        <ChevronRight className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDuplicateSlide(slide.id)}
                        className="p-1 rounded text-[#98A695] hover:text-[#F3F6F1] hover:bg-[#1A1F1A] cursor-pointer"
                        title="Duplicate slide"
                        aria-label={`Duplicate Slide ${idx + 1}`}
                      >
                        <Copy className="w-3.5 h-3.5" />
                      </button>
                      {slides.length > 1 && (
                        <button
                          type="button"
                          onClick={() => onDeleteSlide(slide.id)}
                          className="p-1 rounded text-[#98A695] hover:text-[#EF4444] hover:bg-[#2A1619] cursor-pointer"
                          title="Delete slide"
                          aria-label={`Delete Slide ${idx + 1}`}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}

            {/* Add New Slide Card */}
            <button
              type="button"
              onClick={onAddSlide}
              className="rounded-xl border border-dashed border-[#313B31] hover:border-[#84CC16] bg-[#131713]/60 hover:bg-[#84CC16]/8 min-h-[160px] flex flex-col items-center justify-center gap-2 text-[#98A695] hover:text-[#A3E635] transition-colors cursor-pointer"
            >
              <div className="w-9 h-9 rounded-full border border-current/40 flex items-center justify-center">
                <Plus className="w-4 h-4" />
              </div>
              <span className="text-xs font-medium">New Slide</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
