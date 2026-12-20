import React, { useState } from 'react';
import {
  Plus,
  Copy,
  Trash2,
  ChevronLeft,
  ChevronRight,
  GripVertical,
  LayoutGrid,
} from 'lucide-react';
import type { Slide } from '../types/editor';

interface SlideDeckBarProps {
  slides: Slide[];
  activeSlideId: string;
  draftSavedLabel?: string | null;
  onSelectSlide: (id: string) => void;
  onAddSlide: () => void;
  onDuplicateSlide: (id: string) => void;
  onDeleteSlide: (id: string) => void;
  onReorderSlides: (fromIndex: number, toIndex: number) => void;
  onOpenGrid?: () => void;
}

export const SlideDeckBar: React.FC<SlideDeckBarProps> = ({
  slides,
  activeSlideId,
  draftSavedLabel,
  onSelectSlide,
  onAddSlide,
  onDuplicateSlide,
  onDeleteSlide,
  onReorderSlides,
  onOpenGrid,
}) => {
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [dropIndex, setDropIndex] = useState<number | null>(null);

  return (
    <div className="shrink-0 h-[58px] lg:h-[68px] border-t border-[#242C24] bg-[#101310] px-2.5 lg:px-4 flex items-center gap-2 lg:gap-3 overflow-x-auto no-scrollbar-x z-20">
      <div className="flex items-center gap-1.5 lg:gap-2 shrink-0">
        {slides.map((slide, idx) => {
          const active = slide.id === activeSlideId;
          const isLandscape = slide.canvas.width > slide.canvas.height * 1.15;
          const isTall = slide.canvas.height > slide.canvas.width * 1.15;
          const thumbW = isLandscape ? 54 : isTall ? 28 : 38;
          const thumbH = isLandscape ? 32 : isTall ? 46 : 38;
          const bgStyle: React.CSSProperties = slide.canvas.backgroundGradient.enabled
            ? {
                background: `linear-gradient(${slide.canvas.backgroundGradient.angle}deg, ${slide.canvas.backgroundGradient.from}, ${slide.canvas.backgroundGradient.to})`,
              }
            : { backgroundColor: slide.canvas.backgroundColor };

          const showDropBefore = dragIndex !== null && dropIndex === idx && dragIndex !== idx;

          return (
            <div
              key={slide.id}
              draggable
              onDragStart={(e) => {
                setDragIndex(idx);
                e.dataTransfer.effectAllowed = 'move';
                e.dataTransfer.setData('text/plain', String(idx));
              }}
              onDragOver={(e) => {
                if (dragIndex === null) return;
                e.preventDefault();
                e.dataTransfer.dropEffect = 'move';
                if (dropIndex !== idx) setDropIndex(idx);
              }}
              onDragLeave={() => {
                if (dropIndex === idx) setDropIndex(null);
              }}
              onDrop={(e) => {
                e.preventDefault();
                if (dragIndex !== null && dragIndex !== idx) {
                  onReorderSlides(dragIndex, idx);
                }
                setDragIndex(null);
                setDropIndex(null);
              }}
              onDragEnd={() => {
                setDragIndex(null);
                setDropIndex(null);
              }}
              className={`group relative flex items-center gap-1.5 pl-1.5 pr-1.5 lg:pr-2 py-1 rounded-lg border transition-colors shrink-0 cursor-pointer ${
                active
                  ? 'bg-[#84CC16]/12 border-[#84CC16]'
                  : 'bg-[#131713] border-[#242C24] hover:border-[#313B31]'
              } ${showDropBefore ? 'ring-2 ring-[#A3E635] ring-offset-1 ring-offset-[#101310]' : ''} ${
                dragIndex === idx ? 'opacity-50' : ''
              }`}
              onClick={() => onSelectSlide(slide.id)}
            >
              <GripVertical className="w-3 h-3 text-[#4C594B] hidden lg:block cursor-grab shrink-0" />

              <div
                className="relative rounded-[3px] ring-1 ring-white/15 shrink-0 flex items-center justify-center overflow-hidden"
                style={{ width: thumbW, height: thumbH, ...bgStyle }}
              >
                <span className="text-[9px] font-mono tabular-nums font-semibold px-1 rounded bg-black/60 text-white">
                  {idx + 1}
                </span>
              </div>

              <div className="hidden sm:flex flex-col min-w-0">
                <span
                  className={`text-[10px] font-medium whitespace-nowrap ${
                    active ? 'text-[#F3F6F1]' : 'text-[#98A695]'
                  }`}
                >
                  Slide {idx + 1}
                </span>
                <span className="text-[9px] font-mono tabular-nums text-[#637061]">
                  {slide.layers.length} {slide.layers.length === 1 ? 'layer' : 'layers'}
                </span>
              </div>

              {/* Compact Actions */}
              {active && (
                <div className="flex items-center gap-0.5 ml-0.5 pl-1 border-l border-[#242C24]">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      if (idx > 0) onReorderSlides(idx, idx - 1);
                    }}
                    disabled={idx === 0}
                    className="p-0.5 text-[#98A695] hover:text-[#F3F6F1] disabled:opacity-25 cursor-pointer"
                    title="Move left"
                    aria-label="Move slide left"
                  >
                    <ChevronLeft className="w-3 h-3" />
                  </button>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      if (idx < slides.length - 1) onReorderSlides(idx, idx + 1);
                    }}
                    disabled={idx === slides.length - 1}
                    className="p-0.5 text-[#98A695] hover:text-[#F3F6F1] disabled:opacity-25 cursor-pointer"
                    title="Move right"
                    aria-label="Move slide right"
                  >
                    <ChevronRight className="w-3 h-3" />
                  </button>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onDuplicateSlide(slide.id);
                    }}
                    className="p-0.5 text-[#98A695] hover:text-[#F3F6F1] cursor-pointer"
                    title="Duplicate slide"
                    aria-label="Duplicate slide"
                  >
                    <Copy className="w-3 h-3" />
                  </button>
                  {slides.length > 1 && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onDeleteSlide(slide.id);
                      }}
                      className="p-0.5 text-[#98A695] hover:text-[#EF4444] cursor-pointer"
                      title="Delete slide"
                      aria-label="Delete slide"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  )}
                </div>
              )}
            </div>
          );
        })}

        <button
          type="button"
          onClick={onAddSlide}
          className="h-[40px] lg:h-[46px] px-2.5 lg:px-3 rounded-lg border border-dashed border-[#313B31] hover:border-[#84CC16] bg-[#131713]/70 hover:bg-[#84CC16]/10 text-[#98A695] hover:text-[#A3E635] flex items-center gap-1.5 text-[11px] font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer"
          title="Add new slide"
        >
          <Plus className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">New Slide</span>
        </button>

        {onOpenGrid && (
          <button
            type="button"
            onClick={onOpenGrid}
            className="h-[40px] lg:h-[46px] px-2.5 lg:px-3 rounded-lg border border-[#242C24] hover:border-[#84CC16]/70 bg-[#131713] hover:bg-[#1A1F1A] text-[#CBD5C8] hover:text-[#A3E635] flex items-center gap-1.5 text-[11px] font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer"
            title="View all slides in a grid"
            aria-label="Preview all slides grid"
          >
            <LayoutGrid className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Grid</span>
          </button>
        )}
      </div>

      {draftSavedLabel && (
        <div className="ml-auto hidden md:flex items-center text-[10px] text-[#637061] whitespace-nowrap shrink-0 pl-2">
          {draftSavedLabel}
        </div>
      )}
    </div>
  );
};
