import React, { useEffect, useMemo, useRef, useState } from 'react';
import { SunMedium } from 'lucide-react';
import type { CanvasLayer } from '../types/editor';
import { getGlobalShadowSummary, normalizeShadowAngle } from '../lib/shadowUtils';
import { ShadowAngleDial } from './ShadowAngleDial';

const ANGLE_PRESETS = [0, 45, 90, 135, 180, 225, 270, 315] as const;

interface GlobalShadowAngleControlsProps {
  layers: CanvasLayer[];
  fallbackAngle?: number;
  onPreviewAngle: (angleDeg: number) => void;
  onCommitAngle: (angleDeg: number) => void;
  compact?: boolean;
}

export const GlobalShadowAngleControls: React.FC<GlobalShadowAngleControlsProps> = ({
  layers,
  fallbackAngle = 90,
  onPreviewAngle,
  onCommitAngle,
  compact = false,
}) => {
  const summary = useMemo(
    () => getGlobalShadowSummary(layers, fallbackAngle),
    [layers, fallbackAngle]
  );
  const [draft, setDraft] = useState(String(summary.angle));
  const [editing, setEditing] = useState(false);

  useEffect(() => {
    if (!editing) {
      setDraft(String(summary.angle));
    }
  }, [summary.angle, editing]);

  const commitDraft = () => {
    setEditing(false);
    const parsed = Number(draft);
    if (!Number.isFinite(parsed)) {
      setDraft(String(summary.angle));
      return;
    }
    onCommitAngle(normalizeShadowAngle(parsed));
  };

  return (
    <div className="space-y-2.5">
      <div className="flex items-center justify-between gap-2">
        <div className="min-w-0">
          <div className="text-[11px] font-medium text-[#E3E9E0]">
            Global Shadow Angle
          </div>
          <div className="text-[10px] text-[#7D8C7B] mt-0.5 tabular-nums">
            {summary.count === 0
              ? 'No directional shadows'
              : `${summary.count} shadowed ${summary.count === 1 ? 'layer' : 'layers'} · ${
                  summary.synced ? 'Synced' : 'Mixed'
                }`}
          </div>
        </div>
        <span
          className={`px-1.5 py-0.5 rounded text-[9.5px] font-mono font-semibold tabular-nums border ${
            summary.count === 0
              ? 'bg-[#141914] border-[#242C24] text-[#7D8C7B]'
              : summary.synced
                ? 'bg-[#84CC16]/16 border-[#A3E635]/45 text-[#A3E635]'
                : 'bg-amber-400/12 border-amber-400/40 text-amber-300'
          }`}
        >
          {summary.angle}°
        </span>
      </div>

      <div className="flex items-center gap-3">
        <ShadowAngleDial
          angle={summary.angle}
          distance={summary.count > 0 ? 28 : 18}
          maxDistance={40}
          size={compact ? 72 : 84}
          onChangeLive={onPreviewAngle}
          onCommit={onCommitAngle}
        />

        <div className="flex-1 min-w-0 space-y-2">
          <div className="flex items-center gap-1.5">
            <label className="text-[10.5px] text-[#98A695] shrink-0" htmlFor={compact ? 'global-shadow-angle-inline' : 'global-shadow-angle-popover'}>
              Angle
            </label>
            <div className="relative flex-1 min-w-0">
              <input
                id={compact ? 'global-shadow-angle-inline' : 'global-shadow-angle-popover'}
                type="number"
                min={0}
                max={359}
                value={draft}
                onFocus={() => setEditing(true)}
                onChange={(e) => {
                  const val = e.target.value;
                  setDraft(val);
                  const n = Number(val);
                  if (Number.isFinite(n)) onPreviewAngle(normalizeShadowAngle(n));
                }}
                onBlur={commitDraft}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.currentTarget.blur();
                  } else if (e.key === 'Escape') {
                    setEditing(false);
                    setDraft(String(summary.angle));
                    e.currentTarget.blur();
                  }
                }}
                className="w-full h-7 pl-2 pr-5 rounded-md bg-[#090B09] border border-[#242C24] focus:border-[#84CC16] text-xs font-mono tabular-nums text-[#F3F6F1] outline-none"
              />
              <span className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 text-[10px] font-mono text-[#637061]">
                °
              </span>
            </div>
          </div>

          <div className="grid grid-cols-4 gap-1">
            {ANGLE_PRESETS.map((a) => {
              const selected = summary.count > 0 && summary.synced && summary.angle === a;
              return (
                <button
                  key={a}
                  type="button"
                  onClick={() => onCommitAngle(a)}
                  title={`Sync all shadowed layers to ${a}°`}
                  className={`h-6 rounded border text-[9.5px] font-mono tabular-nums transition-colors cursor-pointer ${
                    selected
                      ? 'bg-[#84CC16]/20 border-[#A3E635]/70 text-[#A3E635]'
                      : 'bg-[#090B09] border-[#202720] text-[#7D8C7B] hover:text-[#F3F6F1] hover:border-[#354035]'
                  }`}
                >
                  {a}°
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {summary.count === 0 ? (
        <p className="text-[10px] text-[#637061] leading-snug">
          Enable Drop Shadow on any layer to synchronize lighting direction across the canvas.
        </p>
      ) : (
        <p className="text-[10px] text-[#637061] leading-snug">
          Drag the dial to rotate all shadows live (hold <kbd className="px-1 rounded bg-[#171C17] border border-[#263026] font-mono text-[9px] text-[#B7C3B4]">Shift</kbd> for 15° steps). Distances and blur stay intact.
        </p>
      )}
    </div>
  );
};

interface GlobalShadowAnglePickerProps {
  layers: CanvasLayer[];
  open: boolean;
  onOpenChange: (open: boolean) => void;
  fallbackAngle: number;
  onPreviewAngle: (angleDeg: number) => void;
  onCommitAngle: (angleDeg: number) => void;
}

export const GlobalShadowAnglePicker: React.FC<GlobalShadowAnglePickerProps> = ({
  layers,
  open,
  onOpenChange,
  fallbackAngle,
  onPreviewAngle,
  onCommitAngle,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const summary = useMemo(
    () => getGlobalShadowSummary(layers, fallbackAngle),
    [layers, fallbackAngle]
  );

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: PointerEvent) => {
      if (!containerRef.current?.contains(e.target as Node)) {
        onOpenChange(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onOpenChange(false);
      }
    };
    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open, onOpenChange]);

  return (
    <div ref={containerRef} className="sm:relative shrink-0">
      <button
        type="button"
        onClick={() => onOpenChange(!open)}
        aria-expanded={open}
        aria-haspopup="dialog"
        aria-label="Global shadow angle picker"
        title={
          summary.count === 0
            ? 'Global shadow angle — no shadowed layers yet'
            : `Global shadow angle: ${summary.angle}° across ${summary.count} ${
                summary.count === 1 ? 'layer' : 'layers'
              } (${summary.synced ? 'synced' : 'mixed'})`
        }
        className={`h-7 lg:h-6 px-2.5 lg:px-2 rounded-md border inline-flex items-center gap-1.5 text-[11px] font-medium transition-colors cursor-pointer whitespace-nowrap touch-manipulation active:scale-[0.97] ${
          open
            ? 'bg-[#84CC16]/22 border-[#A3E635]/70 text-[#A3E635]'
            : summary.count > 0
              ? 'bg-[#141914] border-[#2A352A] text-[#D9E3D6] hover:border-[#84CC16]/55 hover:text-[#A3E635]'
              : 'bg-[#141914] border-[#242C24] text-[#8E9B8B] hover:text-[#F3F6F1] hover:border-[#354035]'
        }`}
      >
        <SunMedium className="w-3.5 h-3.5 shrink-0 text-[#A3E635]" />
        <span className="hidden sm:inline">Light</span>
        <span
          className={`text-[10px] font-mono tabular-nums leading-none ${
            summary.count === 0
              ? 'text-[#6E7D6C]'
              : summary.synced
                ? 'text-[#A3E635]'
                : 'text-amber-300'
          }`}
        >
          {summary.count > 0 ? `${summary.angle}°` : '—'}
        </span>
        {summary.count > 0 && (
          <span
            className={`w-1.5 h-1.5 rounded-full shrink-0 ${
              summary.synced ? 'bg-[#A3E635]' : 'bg-amber-300'
            }`}
            aria-hidden="true"
          />
        )}
      </button>

      {open && (
        <div
          role="dialog"
          aria-label="Global shadow angle controls"
          className="absolute left-2.5 right-2.5 top-[calc(100%+6px)] sm:left-0 sm:right-auto sm:top-[calc(100%+8px)] sm:w-72 rounded-xl bg-[#101410]/98 backdrop-blur-md border border-[#283228] shadow-[0_20px_50px_rgba(0,0,0,0.72)] p-3.5 z-50"
        >
          <GlobalShadowAngleControls
            layers={layers}
            fallbackAngle={fallbackAngle}
            onPreviewAngle={onPreviewAngle}
            onCommitAngle={onCommitAngle}
          />
        </div>
      )}
    </div>
  );
};
