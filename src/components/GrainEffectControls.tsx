import React from 'react';
import { Crosshair, RotateCcw, Shuffle } from 'lucide-react';
import type { GrainEffect, GrainMode } from '../types/editor';
import { DEFAULT_GRAIN_EFFECT, normalizeGrainEffect } from '../lib/grainEffects';

interface GrainEffectControlsProps {
  value?: GrainEffect;
  onChange: (next: GrainEffect, commit: boolean) => void;
  showFieldBlurButton?: boolean;
  isFieldBlurActive?: boolean;
  onOpenFieldBlur?: () => void;
  hintText?: string;
}

export const GrainEffectControls: React.FC<GrainEffectControlsProps> = ({
  value,
  onChange,
  showFieldBlurButton = false,
  isFieldBlurActive = false,
  onOpenFieldBlur,
  hintText = 'Use Soft with 0.5–1.0px size and higher Softness for silky film grain, or switch to Dissolve and Halftone.',
}) => {
  const grain = normalizeGrainEffect(value);
  const mode: GrainMode =
    grain.mode === 'halftone' ? 'halftone' : grain.mode === 'soft' ? 'soft' : 'dissolve';

  const patch = (partial: Partial<GrainEffect>, commit = false) => {
    onChange({ ...grain, ...partial }, commit);
  };

  if (!grain.enabled) {
    return (
      <div className="space-y-2">
        <p className="text-[10px] text-[#7D8C7B] leading-relaxed">{hintText}</p>
        <button
          type="button"
          onClick={() => onChange({ ...DEFAULT_GRAIN_EFFECT, enabled: true }, true)}
          className="w-full h-8 rounded-md bg-[#84CC16]/15 hover:bg-[#84CC16]/25 border border-[#84CC16]/45 text-[11px] font-medium text-[#A3E635] cursor-pointer transition-colors"
        >
          Enable Grain / Halftone
        </button>
      </div>
    );
  }

  const handleModeSwitch = (nextMode: GrainMode) => {
    const nextSoftness =
      nextMode === 'soft' && (value?.softness === undefined || value.softness === 0)
        ? 55
        : nextMode === 'dissolve' && value?.mode === 'soft'
          ? 0
          : grain.softness;
    patch({ mode: nextMode, softness: nextSoftness }, true);
  };

  return (
    <div className="space-y-2.5">
      {/* Mode Switch: Dissolve vs Soft vs Halftone */}
      <div className="grid grid-cols-3 gap-1 p-0.5 rounded-md bg-[#090B09] border border-[#242C24]">
        {(['dissolve', 'soft', 'halftone'] as GrainMode[]).map((m) => (
          <button
            key={m}
            type="button"
            onClick={() => handleModeSwitch(m)}
            className={`h-6 rounded text-[10px] font-medium capitalize whitespace-nowrap transition-colors cursor-pointer ${
              mode === m
                ? 'bg-[#84CC16] text-[#0A0D07]'
                : 'text-[#98A695] hover:text-[#F3F6F1]'
            }`}
          >
            {m}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-2 gap-2">
        <div>
          <div className="flex justify-between text-[10px] text-[#637061] mb-1">
            <span>Intensity</span>
            <span className="font-mono tabular-nums text-[#A3E635]">
              {Math.round(grain.intensity)}%
            </span>
          </div>
          <input
            type="range"
            min={0}
            max={100}
            step={1}
            value={Math.round(grain.intensity)}
            onChange={(e) => patch({ intensity: Number(e.target.value) })}
            className="studio-range"
          />
        </div>
        <div>
          <div className="flex justify-between text-[10px] text-[#637061] mb-1">
            <span>{mode === 'halftone' ? 'Dot Size' : 'Grain Size'}</span>
            <span className="font-mono tabular-nums text-[#A3E635]">
              {grain.size.toFixed(1)}px
            </span>
          </div>
          <input
            type="range"
            min={0.5}
            max={8}
            step={0.1}
            value={grain.size}
            onChange={(e) => patch({ size: Number(e.target.value) })}
            className="studio-range"
          />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2">
        <div>
          <div className="flex justify-between text-[10px] text-[#637061] mb-1">
            <span>{mode === 'halftone' ? 'Coverage' : 'Density'}</span>
            <span className="font-mono tabular-nums">{Math.round(grain.density)}%</span>
          </div>
          <input
            type="range"
            min={0}
            max={100}
            step={1}
            value={Math.round(grain.density)}
            onChange={(e) => patch({ density: Number(e.target.value) })}
            className="studio-range"
          />
        </div>
        <div>
          <div className="flex justify-between text-[10px] text-[#637061] mb-1">
            <span>Softness</span>
            <span className="font-mono tabular-nums text-[#A3E635]">
              {Math.round(grain.softness ?? 0)}%
            </span>
          </div>
          <input
            type="range"
            min={0}
            max={100}
            step={1}
            value={Math.round(grain.softness ?? 0)}
            onChange={(e) => patch({ softness: Number(e.target.value) })}
            className="studio-range"
          />
        </div>
      </div>

      {/* Seed Control */}
      <div className="grid grid-cols-[1fr_auto] gap-1.5 items-end pt-1 border-t border-[#242C24]/70">
        <div>
          <label className="block text-[10px] text-[#637061] mb-1">Seed</label>
          <input
            type="number"
            min={0}
            max={999999}
            value={grain.seed}
            onChange={(e) => {
              const raw = Number(e.target.value);
              const nextSeed = Number.isFinite(raw)
                ? Math.max(0, Math.min(999999, Math.round(raw)))
                : 0;
              patch({ seed: nextSeed }, true);
            }}
            className="w-full h-7 px-2 rounded-md bg-[#090B09] border border-[#242C24] text-[11px] font-mono tabular-nums text-[#F3F6F1] focus:outline-none focus:border-[#84CC16]"
          />
        </div>
        <button
          type="button"
          onClick={() => patch({ seed: Math.floor(Math.random() * 99999) }, true)}
          className="h-7 px-2.5 rounded-md bg-[#090B09] hover:bg-[#1A1F1A] border border-[#242C24] text-[10px] text-[#CBD5C8] inline-flex items-center gap-1 cursor-pointer transition-colors"
          title="Randomize pattern seed"
        >
          <Shuffle className="w-3 h-3" />
          Random
        </button>
      </div>

      {/* Duotone Tint Controls */}
      <div className="space-y-1.5 pt-1 border-t border-[#242C24]/70">
        <label className="flex items-center justify-between h-8 px-2.5 rounded-md bg-[#090B09] border border-[#242C24] cursor-pointer">
          <span className="text-[11px] text-[#CBD5C8]">Duotone Tint</span>
          <input
            type="checkbox"
            checked={Boolean(grain.duotoneEnabled)}
            onChange={(e) => patch({ duotoneEnabled: e.target.checked }, true)}
            className="accent-[#84CC16] cursor-pointer"
          />
        </label>
        {grain.duotoneEnabled && (
          <div className="grid grid-cols-2 gap-1.5">
            <label className="flex items-center justify-between h-7 px-2 rounded-md bg-[#090B09] border border-[#242C24] cursor-pointer">
              <span className="text-[10px] text-[#7D8C7B]">Shadow</span>
              <input
                type="color"
                value={grain.shadowColor || '#0E120C'}
                onChange={(e) => patch({ shadowColor: e.target.value }, true)}
                className="w-4 h-4 bg-transparent border-0 p-0 cursor-pointer"
              />
            </label>
            <label className="flex items-center justify-between h-7 px-2 rounded-md bg-[#090B09] border border-[#242C24] cursor-pointer">
              <span className="text-[10px] text-[#7D8C7B]">Highlight</span>
              <input
                type="color"
                value={grain.highlightColor || '#A3E635'}
                onChange={(e) => patch({ highlightColor: e.target.value }, true)}
                className="w-4 h-4 bg-transparent border-0 p-0 cursor-pointer"
              />
            </label>
          </div>
        )}
      </div>

      {/* Invert Colors */}
      <label className="flex items-center justify-between h-8 px-2.5 rounded-md bg-[#090B09] border border-[#242C24] cursor-pointer">
        <span className="text-[11px] text-[#CBD5C8]">Invert Colors</span>
        <input
          type="checkbox"
          checked={grain.invert}
          onChange={(e) => patch({ invert: e.target.checked }, true)}
          className="accent-[#84CC16] cursor-pointer"
        />
      </label>

      {showFieldBlurButton && onOpenFieldBlur && (
        <button
          type="button"
          onClick={onOpenFieldBlur}
          className="w-full h-7 rounded-md bg-[#84CC16]/12 hover:bg-[#84CC16]/22 border border-[#84CC16]/40 text-[10px] font-medium text-[#A3E635] inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
        >
          <Crosshair className="w-3 h-3" />
          {isFieldBlurActive ? 'Edit Field Blur Pins' : 'Enable Field Blur Pins'}
        </button>
      )}

      <div className="grid grid-cols-2 gap-1.5">
        <button
          type="button"
          onClick={() => onChange({ ...DEFAULT_GRAIN_EFFECT, enabled: true }, true)}
          className="h-7 rounded-md bg-[#090B09] hover:bg-[#1A1F1A] border border-[#242C24] text-[10px] text-[#98A695] hover:text-[#F3F6F1] inline-flex items-center justify-center gap-1 cursor-pointer"
        >
          <RotateCcw className="w-3 h-3" />
          Reset
        </button>
        <button
          type="button"
          onClick={() => onChange({ ...grain, enabled: false }, true)}
          className="h-7 rounded-md bg-[#090B09] hover:bg-[#2A1619] border border-[#242C24] hover:border-[#7F1D1D]/60 text-[10px] text-[#98A695] hover:text-[#FCA5A5] cursor-pointer"
        >
          Disable
        </button>
      </div>
    </div>
  );
};
