import React, { useEffect, useState } from 'react';
import { Palette, RotateCcw } from 'lucide-react';
import type { VectorIconDef } from '../lib/vectorIcons';
import { EARTHY_FLOWER_SWATCHES } from '../lib/flowerPacks';
import { BANNER_RIBBON_SWATCHES } from '../lib/bannerPacks';

interface IconColorSlotsEditorProps {
  def: VectorIconDef;
  iconColors?: Record<string, string>;
  brandColors?: string[];
  onChangeLive: (nextColors: Record<string, string>) => void;
  onCommit: (nextColors: Record<string, string>) => void;
}

function normalizeHexInput(raw: string): string | null {
  const cleaned = raw.trim().replace(/^#/, '');
  if (/^[0-9a-fA-F]{6}$/.test(cleaned)) {
    return `#${cleaned.toUpperCase()}`;
  }
  if (/^[0-9a-fA-F]{3}$/.test(cleaned)) {
    return `#${cleaned
      .split('')
      .map((ch) => ch + ch)
      .join('')
      .toUpperCase()}`;
  }
  return null;
}

export const IconColorSlotsEditor: React.FC<IconColorSlotsEditorProps> = ({
  def,
  iconColors,
  brandColors = [],
  onChangeLive,
  onCommit,
}) => {
  const slots = def.colorSlots ?? [];
  const [activeSlotId, setActiveSlotId] = useState<string>(slots[0]?.id ?? '');
  const [hexDrafts, setHexDrafts] = useState<Record<string, string>>({});

  useEffect(() => {
    if (!slots.some((s) => s.id === activeSlotId)) {
      setActiveSlotId(slots[0]?.id ?? '');
    }
  }, [def.id, slots, activeSlotId]);

  useEffect(() => {
    const nextDrafts: Record<string, string> = {};
    for (const slot of slots) {
      nextDrafts[slot.id] = (iconColors?.[slot.id] ?? slot.defaultColor).toUpperCase();
    }
    setHexDrafts(nextDrafts);
  }, [def.id, iconColors, slots]);

  if (slots.length === 0) return null;

  const getCurrentMap = (): Record<string, string> => {
    const map: Record<string, string> = {};
    for (const slot of slots) {
      map[slot.id] = iconColors?.[slot.id] ?? slot.defaultColor;
    }
    return map;
  };

  const isModified = slots.some(
    (slot) =>
      (iconColors?.[slot.id] ?? slot.defaultColor).toUpperCase() !==
      slot.defaultColor.toUpperCase()
  );

  const handleReset = () => {
    const defaults: Record<string, string> = {};
    for (const slot of slots) {
      defaults[slot.id] = slot.defaultColor;
    }
    onCommit(defaults);
  };

  const applySlotColor = (slotId: string, hex: string, commit: boolean) => {
    const next = { ...getCurrentMap(), [slotId]: hex.toUpperCase() };
    if (commit) {
      onCommit(next);
    } else {
      onChangeLive(next);
    }
  };

  const activeSlot = slots.find((s) => s.id === activeSlotId) ?? slots[0];
  const activeColor = (iconColors?.[activeSlot.id] ?? activeSlot.defaultColor).toUpperCase();
  const isBanner = def.category === 'Banners';
  const paletteLabel = isBanner ? 'Ribbon Palette' : 'Earthy Palette';
  const quickSwatches = isBanner ? BANNER_RIBBON_SWATCHES : EARTHY_FLOWER_SWATCHES;

  return (
    <div className="rounded-lg bg-[#090B09] border border-[#242C24] p-2.5 space-y-2.5">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 text-[11px] font-medium text-[#F3F6F1]">
          <Palette className="w-3.5 h-3.5 text-[#A3E635]" />
          <span>Element Colors</span>
        </div>
        <button
          type="button"
          onClick={handleReset}
          disabled={!isModified}
          title="Reset all parts to default earthy colors"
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

      <div className="space-y-1.5">
        {slots.map((slot) => {
          const current = (iconColors?.[slot.id] ?? slot.defaultColor).toUpperCase();
          const isActive = slot.id === activeSlot.id;
          const draft = hexDrafts[slot.id] ?? current;

          return (
            <div
              key={slot.id}
              onClick={() => setActiveSlotId(slot.id)}
              className={`flex items-center justify-between gap-2 rounded-md px-2 py-1.5 border transition-colors cursor-pointer ${
                isActive
                  ? 'bg-[#131713] border-[#84CC16]/55'
                  : 'bg-[#101310] border-[#1E251E] hover:border-[#2E382E]'
              }`}
            >
              <div className="flex items-center gap-2 min-w-0">
                <label
                  className="relative h-6 w-7 rounded border border-[#2E382E] overflow-hidden cursor-pointer shrink-0"
                  title={`Pick color for ${slot.label}`}
                  onClick={(e) => {
                    e.stopPropagation();
                    setActiveSlotId(slot.id);
                  }}
                >
                  <input
                    type="color"
                    value={normalizeHexInput(current) ?? '#C86D51'}
                    onChange={(e) => applySlotColor(slot.id, e.target.value, false)}
                    className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                  />
                  <span
                    className="block w-full h-full"
                    style={{ backgroundColor: current }}
                  />
                </label>
                <span className="text-[11px] font-medium text-[#CBD5C8] truncate">
                  {slot.label}
                </span>
              </div>

              <input
                type="text"
                value={draft}
                onFocus={() => setActiveSlotId(slot.id)}
                onClick={(e) => e.stopPropagation()}
                onChange={(e) => {
                  const val = e.target.value.toUpperCase();
                  setHexDrafts((prev) => ({ ...prev, [slot.id]: val }));
                  const parsed = normalizeHexInput(val);
                  if (parsed && val.replace(/^#/, '').length === 6) {
                    applySlotColor(slot.id, parsed, true);
                  }
                }}
                onBlur={() => {
                  const parsed = normalizeHexInput(draft);
                  if (parsed) {
                    applySlotColor(slot.id, parsed, true);
                  } else {
                    setHexDrafts((prev) => ({ ...prev, [slot.id]: current }));
                  }
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.currentTarget.blur();
                  }
                }}
                aria-label={`${slot.label} hex color`}
                className="w-[68px] h-6 px-1.5 rounded bg-[#090B09] border border-[#242C24] focus:border-[#84CC16] font-mono tabular-nums text-[10px] text-[#F3F6F1] text-right outline-none uppercase"
              />
            </div>
          );
        })}
      </div>

      <div className="pt-2 border-t border-[#1D231D] space-y-2">
        {brandColors.length > 0 && (
          <div className="space-y-1">
            <div className="flex items-center justify-between text-[10px] text-[#98A695]">
              <span>Brand Kit</span>
              <span className="text-[#CBD5C8] truncate max-w-[110px]">{activeSlot.label}</span>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {brandColors.map((swatch) => {
                const selected = swatch.toUpperCase() === activeColor;
                return (
                  <button
                    key={`bk-${swatch}`}
                    type="button"
                    title={`Set ${activeSlot.label} to brand color ${swatch}`}
                    aria-label={`Set ${activeSlot.label} to brand color ${swatch}`}
                    onClick={() => applySlotColor(activeSlot.id, swatch, true)}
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
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-[10px] text-[#98A695]">
            <span>{paletteLabel}</span>
            <span className="text-[#CBD5C8] truncate max-w-[110px]">{activeSlot.label}</span>
          </div>
          <div className="grid grid-cols-6 gap-1.5">
          {quickSwatches.map((swatch) => {
            const selected = swatch.toUpperCase() === activeColor;
            return (
              <button
                key={swatch}
                type="button"
                title={`Set ${activeSlot.label} to ${swatch}`}
                aria-label={`Set ${activeSlot.label} to ${swatch}`}
                onClick={() => applySlotColor(activeSlot.id, swatch, true)}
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
      </div>
    </div>
  );
};
