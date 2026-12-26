import React, { useEffect, useRef, useState } from 'react';
import { ArrowLeftRight, Move, Plus, RotateCcw, Trash2 } from 'lucide-react';
import type { GradientFill } from '../types/editor';
import { GRADIENT_PRESETS } from '../lib/presets';
import {
  addGradientStop,
  clamp01,
  getGradientType,
  getNormalizedStops,
  gradientToCss,
  gradientToRampCss,
  presetToGradientFill,
  removeGradientStop,
  resetGradientAnchors,
  reverseGradientStops,
  setGradientType,
  stopColorToCss,
  updateGradientStop,
} from '../lib/gradientUtils';

interface GradientEditorProps {
  gradient: GradientFill;
  brandColors?: string[];
  handlesActive?: boolean;
  onToggleHandles?: () => void;
  onChange: (next: GradientFill) => void;
  maxPresets?: number;
}

export const GradientEditor: React.FC<GradientEditorProps> = ({
  gradient,
  brandColors = [],
  handlesActive = false,
  onToggleHandles,
  onChange,
  maxPresets = 8,
}) => {
  const gType = getGradientType(gradient);
  const stops = getNormalizedStops(gradient);
  const [selectedId, setSelectedId] = useState<string>(stops[0].id);
  const barRef = useRef<HTMLDivElement | null>(null);
  const latestRef = useRef<GradientFill>(gradient);
  latestRef.current = gradient;

  useEffect(() => {
    if (!stops.some((s) => s.id === selectedId)) {
      setSelectedId(stops[0].id);
    }
  }, [stops, selectedId]);

  const activeStop = stops.find((s) => s.id === selectedId) || stops[0];
  const rampCss = gradientToRampCss(gradient);

  const clientXToOffset = (clientX: number) => {
    const rect = barRef.current?.getBoundingClientRect();
    if (!rect || rect.width <= 0) return 0.5;
    return clamp01((clientX - rect.left) / rect.width);
  };

  const handleBarClick = (e: React.MouseEvent<HTMLDivElement>) => {
    // Only add stop if clicking directly on the track, not on an existing stop marker
    if ((e.target as HTMLElement).dataset.stopMarker === 'true') return;
    const offset = clientXToOffset(e.clientX);
    const { gradient: next, stopId } = addGradientStop(latestRef.current, offset);
    setSelectedId(stopId);
    onChange(next);
  };

  const startStopMarkerDrag = (stopId: string) => (e: React.PointerEvent<HTMLButtonElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setSelectedId(stopId);
    e.currentTarget.setPointerCapture?.(e.pointerId);

    const onMove = (ev: PointerEvent) => {
      const offset = clientXToOffset(ev.clientX);
      onChange(updateGradientStop(latestRef.current, stopId, { offset }));
    };

    const onUp = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  };

  const handleAddStop = () => {
    let bestOffset = 0.5;
    let maxGap = -1;
    for (let i = 0; i < stops.length - 1; i++) {
      const gap = stops[i + 1].offset - stops[i].offset;
      if (gap > maxGap) {
        maxGap = gap;
        bestOffset = (stops[i].offset + stops[i + 1].offset) / 2;
      }
    }
    const { gradient: next, stopId } = addGradientStop(latestRef.current, bestOffset);
    setSelectedId(stopId);
    onChange(next);
  };

  return (
    <div className="space-y-2.5">
      {/* Mode toggle + Edit on Canvas trigger */}
      <div className="flex items-center justify-between gap-1.5">
        <div className="inline-flex items-center gap-0.5 p-0.5 rounded-md bg-[#090B09] border border-[#242C24]">
          <button
            type="button"
            onClick={() => onChange(setGradientType(gradient, 'linear'))}
            className={`px-2 py-0.5 text-[10px] rounded transition-colors cursor-pointer ${
              gType === 'linear'
                ? 'bg-[#84CC16] text-[#0A0D07] font-semibold'
                : 'text-[#637061] hover:text-[#CBD5C8]'
            }`}
          >
            Linear
          </button>
          <button
            type="button"
            onClick={() => onChange(setGradientType(gradient, 'radial'))}
            className={`px-2 py-0.5 text-[10px] rounded transition-colors cursor-pointer ${
              gType === 'radial'
                ? 'bg-[#84CC16] text-[#0A0D07] font-semibold'
                : 'text-[#637061] hover:text-[#CBD5C8]'
            }`}
          >
            Radial
          </button>
        </div>

        <div className="flex items-center gap-1">
          {onToggleHandles && (
            <button
              type="button"
              onClick={onToggleHandles}
              className={`h-6 px-2 rounded-md border text-[10px] font-medium inline-flex items-center gap-1 transition-colors cursor-pointer ${
                handlesActive
                  ? 'bg-[#84CC16] text-[#0A0D07] border-[#84CC16]'
                  : 'bg-[#090B09] text-[#A3E635] border-[#2D382B] hover:border-[#84CC16]/70'
              }`}
              title="Toggle interactive gradient handles on canvas"
            >
              <Move className="w-2.5 h-2.5" />
              {handlesActive ? 'Done Handles' : 'Edit Handles'}
            </button>
          )}
        </div>
      </div>

      {/* Interactive multi-stop ramp bar */}
      <div className="space-y-1">
        <div className="flex items-center justify-between text-[10px] text-[#7D8C7B]">
          <span>Stops ({stops.length}) · click bar to add</span>
          <div className="flex items-center gap-0.5">
            <button
              type="button"
              onClick={handleAddStop}
              className="p-0.5 rounded hover:bg-[#1E251E] text-[#98A695] hover:text-[#A3E635] cursor-pointer"
              title="Add color stop"
            >
              <Plus className="w-3 h-3" />
            </button>
            <button
              type="button"
              onClick={() => onChange(reverseGradientStops(gradient))}
              className="p-0.5 rounded hover:bg-[#1E251E] text-[#98A695] hover:text-[#A3E635] cursor-pointer"
              title="Reverse gradient stops"
            >
              <ArrowLeftRight className="w-3 h-3" />
            </button>
            <button
              type="button"
              onClick={() => onChange(resetGradientAnchors(gradient))}
              className="p-0.5 rounded hover:bg-[#1E251E] text-[#98A695] hover:text-[#A3E635] cursor-pointer"
              title="Reset gradient angle & position"
            >
              <RotateCcw className="w-3 h-3" />
            </button>
          </div>
        </div>

        <div
          ref={barRef}
          onClick={handleBarClick}
          className="relative h-6 rounded-md border border-[#2D382B] checkerboard-bg cursor-copy select-none overflow-visible"
        >
          <div
            className="absolute inset-0 rounded-[5px] pointer-events-none"
            style={{ background: rampCss }}
          />
          {stops.map((stop) => {
            const isSelected = stop.id === activeStop.id;
            return (
              <button
                key={stop.id}
                type="button"
                data-stop-marker="true"
                onPointerDown={startStopMarkerDrag(stop.id)}
                onClick={(e) => {
                  e.stopPropagation();
                  setSelectedId(stop.id);
                }}
                style={{
                  left: `${stop.offset * 100}%`,
                  transform: 'translate(-50%, -50%)',
                  backgroundColor: stopColorToCss(stop.color, stop.opacity ?? 1),
                }}
                className={`absolute top-1/2 w-3.5 h-5 rounded-[4px] border-2 shadow-[0_0_0_1px_rgba(9,11,9,0.9)] cursor-ew-resize transition-transform ${
                  isSelected
                    ? 'border-[#A3E635] scale-110 z-10 ring-1 ring-[#A3E635]/50'
                    : 'border-[#F3F6F1] hover:scale-105'
                }`}
                title={`${stop.color} (${Math.round(stop.offset * 100)}%)`}
              />
            );
          })}
        </div>
      </div>

      {/* Selected stop editor */}
      <div className="rounded-md bg-[#090B09] border border-[#242C24] p-2 space-y-2">
        <div className="flex items-center justify-between gap-2">
          <label className="flex items-center gap-1.5 cursor-pointer min-w-0">
            <input
              type="color"
              value={activeStop.color}
              onChange={(e) => onChange(updateGradientStop(gradient, activeStop.id, { color: e.target.value }))}
              className="w-5 h-5 rounded bg-transparent border-0 p-0 cursor-pointer shrink-0"
            />
            <span className="text-[11px] font-mono text-[#F3F6F1] uppercase truncate">
              {activeStop.color}
            </span>
          </label>
          <div className="flex items-center gap-1.5 shrink-0">
            <span className="text-[10px] font-mono tabular-nums text-[#7D8C7B]">
              Pos {Math.round(activeStop.offset * 100)}%
            </span>
            <button
              type="button"
              disabled={stops.length <= 2}
              onClick={() => {
                const next = removeGradientStop(gradient, activeStop.id);
                const nextStops = getNormalizedStops(next);
                setSelectedId(nextStops[0].id);
                onChange(next);
              }}
              className="p-1 rounded text-[#98A695] hover:text-red-400 hover:bg-red-500/10 disabled:opacity-30 disabled:pointer-events-none cursor-pointer"
              title="Delete selected stop"
            >
              <Trash2 className="w-3 h-3" />
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div>
            <div className="flex justify-between text-[9.5px] text-[#637061] mb-0.5">
              <span>Position</span>
              <span className="font-mono tabular-nums">{Math.round(activeStop.offset * 100)}%</span>
            </div>
            <input
              type="range"
              min={0}
              max={100}
              value={Math.round(activeStop.offset * 100)}
              onChange={(e) =>
                onChange(
                  updateGradientStop(gradient, activeStop.id, {
                    offset: Number(e.target.value) / 100,
                  })
                )
              }
              className="studio-range"
            />
          </div>
          <div>
            <div className="flex justify-between text-[9.5px] text-[#637061] mb-0.5">
              <span>Opacity</span>
              <span className="font-mono tabular-nums">
                {Math.round((activeStop.opacity ?? 1) * 100)}%
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={100}
              value={Math.round((activeStop.opacity ?? 1) * 100)}
              onChange={(e) =>
                onChange(
                  updateGradientStop(gradient, activeStop.id, {
                    opacity: Number(e.target.value) / 100,
                  })
                )
              }
              className="studio-range"
            />
          </div>
        </div>

        {brandColors.length > 0 && (
          <div className="flex flex-wrap gap-1 pt-0.5">
            {brandColors.slice(0, 8).map((hex) => (
              <button
                key={hex}
                type="button"
                onClick={() => onChange(updateGradientStop(gradient, activeStop.id, { color: hex }))}
                style={{ backgroundColor: hex }}
                className="w-4 h-4 rounded border border-white/20 hover:scale-110 transition-transform cursor-pointer"
                title={`Set stop color to ${hex}`}
              />
            ))}
          </div>
        )}
      </div>

      {/* Angle / Radial geometry controls */}
      {gType === 'linear' ? (
        <div>
          <div className="flex justify-between text-[10px] text-[#637061] mb-1">
            <span>Angle</span>
            <span className="font-mono tabular-nums">{Math.round(gradient.angle ?? 135)}°</span>
          </div>
          <input
            type="range"
            min={0}
            max={360}
            value={Math.round(((gradient.angle ?? 135) % 360 + 360) % 360)}
            onChange={(e) => {
              const { startX: _sx, startY: _sy, endX: _ex, endY: _ey, ...rest } = gradient;
              void _sx;
              void _sy;
              void _ex;
              void _ey;
              onChange({ ...rest, enabled: true, angle: Number(e.target.value) });
            }}
            className="studio-range"
          />
        </div>
      ) : (
        <div className="space-y-1.5">
          <div>
            <div className="flex justify-between text-[10px] text-[#637061] mb-0.5">
              <span>Radius</span>
              <span className="font-mono tabular-nums">
                {Math.round((gradient.radius ?? 0.85) * 100)}%
              </span>
            </div>
            <input
              type="range"
              min={10}
              max={180}
              value={Math.round((gradient.radius ?? 0.85) * 100)}
              onChange={(e) =>
                onChange({
                  ...gradient,
                  enabled: true,
                  type: 'radial',
                  radius: Number(e.target.value) / 100,
                })
              }
              className="studio-range"
            />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <div className="flex justify-between text-[9.5px] text-[#637061] mb-0.5">
                <span>Center X</span>
                <span className="font-mono tabular-nums">
                  {Math.round((gradient.centerX ?? 0.5) * 100)}%
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={100}
                value={Math.round((gradient.centerX ?? 0.5) * 100)}
                onChange={(e) =>
                  onChange({
                    ...gradient,
                    enabled: true,
                    type: 'radial',
                    centerX: Number(e.target.value) / 100,
                  })
                }
                className="studio-range"
              />
            </div>
            <div>
              <div className="flex justify-between text-[9.5px] text-[#637061] mb-0.5">
                <span>Center Y</span>
                <span className="font-mono tabular-nums">
                  {Math.round((gradient.centerY ?? 0.5) * 100)}%
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={100}
                value={Math.round((gradient.centerY ?? 0.5) * 100)}
                onChange={(e) =>
                  onChange({
                    ...gradient,
                    enabled: true,
                    type: 'radial',
                    centerY: Number(e.target.value) / 100,
                  })
                }
                className="studio-range"
              />
            </div>
          </div>
        </div>
      )}

      {/* Curated multi-stop & radial presets */}
      <div className="grid grid-cols-4 gap-1.5">
        {GRADIENT_PRESETS.slice(0, maxPresets).map((preset) => {
          const pGrad = presetToGradientFill(preset);
          return (
            <button
              key={preset.name}
              type="button"
              onClick={() => onChange(pGrad)}
              className="h-7 rounded border border-white/15 hover:border-[#84CC16] transition-colors cursor-pointer"
              style={{ background: gradientToCss(pGrad) }}
              title={`${preset.name}${preset.type === 'radial' ? ' (Radial)' : ''}`}
            />
          );
        })}
      </div>
    </div>
  );
};
