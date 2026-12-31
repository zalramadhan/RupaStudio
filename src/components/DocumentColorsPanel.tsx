import React, { useMemo, useState } from 'react';
import { ArrowRight, Layers, Palette } from 'lucide-react';
import type { CanvasConfig, CanvasLayer } from '../types/editor';
import { collectDocumentColors, normalizeHexColor } from '../lib/documentColors';

interface DocumentColorsPanelProps {
  canvas: CanvasConfig;
  layers: CanvasLayer[];
  brandColors?: string[];
  slideCount?: number;
  onReplaceColor: (fromHex: string, toHex: string, applyAllSlides: boolean) => void;
}

export const DocumentColorsPanel: React.FC<DocumentColorsPanelProps> = ({
  canvas,
  layers,
  brandColors = [],
  slideCount = 1,
  onReplaceColor,
}) => {
  const entries = useMemo(() => collectDocumentColors(canvas, layers), [canvas, layers]);
  const [activeHex, setActiveHex] = useState<string | null>(null);
  const [targetHex, setTargetHex] = useState<string>('#A3E635');
  const [draftHex, setDraftHex] = useState<string>('#A3E635');

  const activeEntry = activeHex ? entries.find((e) => e.hex === activeHex) ?? null : null;

  const openEditor = (hex: string) => {
    if (activeHex === hex) {
      setActiveHex(null);
      return;
    }
    setActiveHex(hex);
    setTargetHex(hex);
    setDraftHex(hex);
  };

  const handleApply = (applyAll: boolean) => {
    if (!activeEntry) return;
    const normalized = normalizeHexColor(targetHex);
    if (!normalized || normalized === activeEntry.hex) return;
    onReplaceColor(activeEntry.hex, normalized, applyAll);
    setActiveHex(normalized);
    setTargetHex(normalized);
    setDraftHex(normalized);
  };

  if (entries.length === 0) return null;

  const validTarget = normalizeHexColor(targetHex);
  const canApply = Boolean(activeEntry && validTarget && validTarget !== activeEntry.hex);

  return (
    <div className="pt-4 border-t border-[#242C24] space-y-2.5">
      <div className="flex items-center justify-between gap-2">
        <div className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[#E3E9E0]">
          <Palette className="w-3.5 h-3.5 text-[#A3E635]" />
          <span>Document Colors</span>
        </div>
        <span className="text-[10px] text-[#7D8C7B] tabular-nums">
          {entries.length}
        </span>
      </div>

      <div className="grid grid-cols-6 gap-1.5">
        {entries.map((entry) => {
          const selected = activeEntry?.hex === entry.hex;
          return (
            <button
              key={entry.hex}
              type="button"
              onClick={() => openEditor(entry.hex)}
              title={`${entry.hex} · used ${entry.count}× — click to replace globally`}
              aria-label={`Replace document color ${entry.hex}`}
              aria-pressed={selected}
              className={`group relative aspect-square rounded-md border transition-transform cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#84CC16] ${
                selected
                  ? 'border-[#A3E635] ring-2 ring-[#84CC16]/40 scale-[1.06]'
                  : 'border-[#2E382E] hover:border-[#84CC16]/60 hover:scale-[1.05]'
              }`}
              style={{ backgroundColor: entry.hex }}
            >
              <span className="pointer-events-none sr-only">{entry.hex}</span>
            </button>
          );
        })}
      </div>

      {activeEntry && (
        <div className="rounded-lg bg-[#111611] border border-[#242C24] p-2.5 space-y-2.5">
          <div className="flex items-center justify-between gap-2 text-[10.5px] text-[#98A695]">
            <div className="flex items-center gap-1.5 font-mono tabular-nums min-w-0">
              <span
                className="w-4 h-4 rounded border border-white/15 shrink-0"
                style={{ backgroundColor: activeEntry.hex }}
                aria-hidden="true"
              />
              <span className="text-[#CBD5C8]">{activeEntry.hex}</span>
              <ArrowRight className="w-3 h-3 text-[#637061] shrink-0" />
              <span
                className="w-4 h-4 rounded border border-white/15 shrink-0"
                style={{ backgroundColor: validTarget ?? activeEntry.hex }}
                aria-hidden="true"
              />
            </div>
            <span className="tabular-nums shrink-0">{activeEntry.count}×</span>
          </div>

          <div className="flex items-center gap-1.5">
            <input
              type="color"
              value={validTarget ?? activeEntry.hex}
              onChange={(e) => {
                const next = e.target.value.toUpperCase();
                setTargetHex(next);
                setDraftHex(next);
              }}
              aria-label="Pick replacement color"
              className="w-8 h-8 rounded bg-[#090B09] border border-[#242C24] p-0.5 cursor-pointer shrink-0"
            />
            <input
              type="text"
              value={draftHex}
              onChange={(e) => {
                const val = e.target.value;
                setDraftHex(val);
                const norm = normalizeHexColor(val);
                if (norm) setTargetHex(norm);
              }}
              onBlur={() => {
                const norm = normalizeHexColor(draftHex);
                if (norm) {
                  setDraftHex(norm);
                  setTargetHex(norm);
                } else {
                  setDraftHex(targetHex);
                }
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && canApply) handleApply(false);
                if (e.key === 'Escape') setActiveHex(null);
              }}
              placeholder="#A3E635"
              aria-label="Replacement hex code"
              className="flex-1 min-w-0 h-8 px-2 rounded-md bg-[#090B09] border border-[#242C24] focus:border-[#84CC16] outline-none font-mono text-xs text-[#F3F6F1] uppercase tabular-nums"
            />
          </div>

          {brandColors.length > 0 && (
            <div className="space-y-1">
              <div className="text-[9.5px] text-[#7D8C7B]">Brand Kit</div>
              <div className="flex flex-wrap gap-1">
                {brandColors.slice(0, 12).map((hex) => {
                  const norm = normalizeHexColor(hex);
                  if (!norm) return null;
                  return (
                    <button
                      key={norm}
                      type="button"
                      onClick={() => {
                        setTargetHex(norm);
                        setDraftHex(norm);
                      }}
                      title={`Use Brand Kit color ${norm}`}
                      className={`w-5 h-5 rounded border cursor-pointer transition-transform hover:scale-110 ${
                        validTarget === norm ? 'border-[#A3E635]' : 'border-white/15'
                      }`}
                      style={{ backgroundColor: norm }}
                    />
                  );
                })}
              </div>
            </div>
          )}

          <div className="flex items-center gap-1.5 pt-0.5">
            <button
              type="button"
              disabled={!canApply}
              onClick={() => handleApply(false)}
              className="flex-1 h-7 px-2.5 rounded-md bg-[#84CC16] hover:bg-[#A3E635] disabled:opacity-40 disabled:cursor-not-allowed text-[#090B09] text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap"
            >
              Replace on Slide
            </button>
            {slideCount > 1 && (
              <button
                type="button"
                disabled={!canApply}
                onClick={() => handleApply(true)}
                title={`Replace ${activeEntry.hex} across all ${slideCount} slides`}
                className="h-7 px-2 rounded-md bg-[#1A1F1A] hover:bg-[#222922] disabled:opacity-40 disabled:cursor-not-allowed border border-[#2C362C] hover:border-[#84CC16]/50 text-[#A3E635] text-[10.5px] font-medium inline-flex items-center gap-1 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <Layers className="w-3 h-3" />
                All ({slideCount})
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
