import React, { useEffect, useState } from 'react';
import { Sparkles, X } from 'lucide-react';
import type {
  CustomTextEffectPreset,
  GrainMode,
  TextEffect3D,
  TextLayer,
} from '../types/editor';
import { buildCssTextEffectStyle, DEFAULT_TEXT_EFFECT_3D } from '../lib/textEffects';
import { DEFAULT_GRAIN_EFFECT } from '../lib/grainEffects';

interface CustomTextEffectModalProps {
  open: boolean;
  seedLayer?: TextLayer | null;
  onClose: () => void;
  onSave: (preset: CustomTextEffectPreset) => void;
}

const FONT_OPTIONS = [
  'Plus Jakarta Sans',
  'Oswald',
  'Anton',
  'Syne',
  'Archivo Black',
  'Playfair Display',
  'Bebas Neue',
  'Space Grotesk',
  'DM Sans',
  'Montserrat',
];

export const CustomTextEffectModal: React.FC<CustomTextEffectModalProps> = ({
  open,
  seedLayer,
  onClose,
  onSave,
}) => {
  const [name, setName] = useState('Custom Style');
  const [previewText, setPreviewText] = useState('STYLE');
  const [fontFamily, setFontFamily] = useState('Plus Jakarta Sans');
  const [fontWeight, setFontWeight] = useState(800);
  const [fill, setFill] = useState('#F3F6F1');
  const [stroke, setStroke] = useState('#0A0D07');
  const [strokeWidth, setStrokeWidth] = useState(0);
  const [effect3d, setEffect3d] = useState<TextEffect3D>({
    ...DEFAULT_TEXT_EFFECT_3D,
    enabled: true,
    depth: 10,
    extrudeColor: '#4D7C0F',
    outerStrokeWidth: 2,
    outerStrokeColor: '#0A0D07',
  });
  const [shadowEnabled, setShadowEnabled] = useState(false);
  const [shadowColor, setShadowColor] = useState('#000000');
  const [shadowBlur, setShadowBlur] = useState(14);
  const [grainEnabled, setGrainEnabled] = useState(false);
  const [grainMode, setGrainMode] = useState<GrainMode>('soft');
  const [grainIntensity, setGrainIntensity] = useState(85);
  const [grainSize, setGrainSize] = useState(1.2);
  const [grainSoftness, setGrainSoftness] = useState(45);

  useEffect(() => {
    if (!open) return;
    if (seedLayer) {
      setName(
        (seedLayer.name || seedLayer.text || 'Custom Style').replace(/\s+/g, ' ').trim().slice(0, 28)
      );
      setPreviewText(
        (seedLayer.text || 'STYLE').replace(/\s+/g, ' ').trim().slice(0, 8).toUpperCase() || 'STYLE'
      );
      setFontFamily(seedLayer.fontFamily || 'Plus Jakarta Sans');
      setFontWeight(seedLayer.fontWeight || 800);
      setFill(seedLayer.fill || '#F3F6F1');
      setStroke(seedLayer.stroke || '#0A0D07');
      setStrokeWidth(seedLayer.strokeWidth || 0);
      setEffect3d(
        seedLayer.effect3d
          ? { ...DEFAULT_TEXT_EFFECT_3D, ...seedLayer.effect3d }
          : { ...DEFAULT_TEXT_EFFECT_3D, enabled: false }
      );
      setShadowEnabled(Boolean(seedLayer.shadowEnabled));
      setShadowColor(seedLayer.shadowColor || '#000000');
      setShadowBlur(seedLayer.shadowBlur ?? 14);
      setGrainEnabled(Boolean(seedLayer.grainEffect?.enabled));
      setGrainMode(seedLayer.grainEffect?.mode || 'soft');
      setGrainIntensity(seedLayer.grainEffect?.intensity ?? 85);
      setGrainSize(seedLayer.grainEffect?.size ?? 1.2);
      setGrainSoftness(seedLayer.grainEffect?.softness ?? 45);
    } else {
      setName('Custom Effect');
      setPreviewText('STYLE');
      setFontFamily('Plus Jakarta Sans');
      setFontWeight(800);
      setFill('#A3E635');
      setStroke('#0A0D07');
      setStrokeWidth(2);
      setEffect3d({
        ...DEFAULT_TEXT_EFFECT_3D,
        enabled: true,
        presetId: 'custom',
        depth: 10,
        angle: 45,
        extrudeColor: '#3F6212',
        outerStrokeWidth: 2,
        outerStrokeColor: '#0A0D07',
      });
      setShadowEnabled(false);
      setShadowColor('#000000');
      setShadowBlur(14);
      setGrainEnabled(false);
      setGrainMode('soft');
      setGrainIntensity(85);
      setGrainSize(1.2);
      setGrainSoftness(45);
    }
  }, [open, seedLayer]);

  if (!open) return null;

  const handleSave = () => {
    const cleanName = name.trim() || 'Custom Effect';
    const cleanPreview = previewText.trim().slice(0, 8).toUpperCase() || 'STYLE';
    const preset: CustomTextEffectPreset = {
      id: `custom-fx-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`,
      name: cleanName,
      previewText: cleanPreview,
      createdAt: Date.now(),
      fontFamily,
      fontWeight,
      fill,
      fillGradient: seedLayer?.fillGradient ? { ...seedLayer.fillGradient } : undefined,
      stroke,
      strokeWidth,
      effect3d: effect3d.enabled ? { ...effect3d, presetId: 'custom' } : undefined,
      shadowEnabled,
      shadowColor,
      shadowBlur,
      shadowOffsetX: seedLayer?.shadowOffsetX ?? 0,
      shadowOffsetY: seedLayer?.shadowOffsetY ?? 6,
      blurConfig: seedLayer?.blurConfig
        ? JSON.parse(JSON.stringify(seedLayer.blurConfig))
        : undefined,
      grainEffect: grainEnabled
        ? {
            ...DEFAULT_GRAIN_EFFECT,
            ...(seedLayer?.grainEffect || {}),
            enabled: true,
            mode: grainMode,
            intensity: grainIntensity,
            size: grainSize,
            softness: grainSoftness,
          }
        : undefined,
    };
    onSave(preset);
    onClose();
  };

  const previewStyle = buildCssTextEffectStyle(
    fill,
    stroke,
    strokeWidth,
    effect3d.enabled ? effect3d : undefined,
    0.58
  );

  return (
    <div
      className="fixed inset-0 z-[140] bg-black/70 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-xl bg-[#131713] border border-[#242C24] shadow-2xl overflow-hidden flex flex-col max-h-[90vh]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="h-12 px-4 border-b border-[#242C24] flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-[#A3E635]" />
            <h2
              className="text-sm font-semibold text-[#F3F6F1]"
              style={{ fontFamily: '"Plus Jakarta Sans", sans-serif' }}
            >
              {seedLayer ? 'Save Text Effect Preset' : 'Create Text Effect Preset'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-md text-[#98A695] hover:text-[#F3F6F1] hover:bg-[#1A1F1A] cursor-pointer"
            aria-label="Close modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto studio-scroll p-4 space-y-3.5">
          {/* Live Preview */}
          <div className="h-24 rounded-lg bg-[#090B09] border border-[#242C24] flex items-center justify-center overflow-hidden">
            <span
              className="text-4xl tracking-tight leading-none select-none"
              style={{
                fontFamily: `"${fontFamily}", sans-serif`,
                fontWeight,
                ...previewStyle,
                textShadow: previewStyle.textShadow
                  ? shadowEnabled
                    ? `${previewStyle.textShadow}, 0 6px ${Math.round(shadowBlur * 0.7)}px ${shadowColor}`
                    : previewStyle.textShadow
                  : shadowEnabled
                    ? `0 6px ${Math.round(shadowBlur * 0.7)}px ${shadowColor}`
                    : undefined,
              }}
            >
              {previewText || 'STYLE'}
            </span>
          </div>

          {/* Identity */}
          <div className="grid grid-cols-[1.5fr_1fr] gap-2">
            <div>
              <label className="block text-[10px] text-[#7D8C7B] mb-1">Preset Name</label>
              <input
                type="text"
                value={name}
                maxLength={32}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Poster Lime"
                className="w-full h-8 px-2.5 rounded-md bg-[#090B09] border border-[#242C24] text-xs text-[#F3F6F1] focus:outline-none focus:border-[#84CC16]"
              />
            </div>
            <div>
              <label className="block text-[10px] text-[#7D8C7B] mb-1">Preview Text</label>
              <input
                type="text"
                value={previewText}
                maxLength={8}
                onChange={(e) => setPreviewText(e.target.value)}
                placeholder="STYLE"
                className="w-full h-8 px-2.5 rounded-md bg-[#090B09] border border-[#242C24] text-xs text-[#F3F6F1] uppercase focus:outline-none focus:border-[#84CC16]"
              />
            </div>
          </div>

          {/* Font & Colors */}
          <div className="grid grid-cols-[1fr_76px] gap-2">
            <div>
              <label className="block text-[10px] text-[#7D8C7B] mb-1">Font Family</label>
              <select
                value={fontFamily}
                onChange={(e) => setFontFamily(e.target.value)}
                className="w-full h-8 px-2 rounded-md bg-[#090B09] border border-[#242C24] text-xs text-[#F3F6F1] focus:outline-none focus:border-[#84CC16]"
              >
                {FONT_OPTIONS.includes(fontFamily) ? null : (
                  <option value={fontFamily}>{fontFamily}</option>
                )}
                {FONT_OPTIONS.map((f) => (
                  <option key={f} value={f}>
                    {f}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[10px] text-[#7D8C7B] mb-1">Weight</label>
              <select
                value={fontWeight}
                onChange={(e) => setFontWeight(Number(e.target.value))}
                className="w-full h-8 px-2 rounded-md bg-[#090B09] border border-[#242C24] text-xs font-mono text-[#F3F6F1] focus:outline-none focus:border-[#84CC16]"
              >
                {[400, 600, 700, 800, 900].map((w) => (
                  <option key={w} value={w}>
                    {w}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2">
            <label className="flex items-center justify-between h-8 px-2 rounded-md bg-[#090B09] border border-[#242C24] cursor-pointer">
              <span className="text-[10px] text-[#7D8C7B]">Fill</span>
              <input
                type="color"
                value={fill}
                onChange={(e) => setFill(e.target.value)}
                className="w-4 h-4 bg-transparent border-0 p-0 cursor-pointer"
              />
            </label>
            <label className="flex items-center justify-between h-8 px-2 rounded-md bg-[#090B09] border border-[#242C24] cursor-pointer">
              <span className="text-[10px] text-[#7D8C7B]">Stroke</span>
              <input
                type="color"
                value={stroke}
                onChange={(e) => setStroke(e.target.value)}
                className="w-4 h-4 bg-transparent border-0 p-0 cursor-pointer"
              />
            </label>
            <div>
              <div className="flex justify-between text-[10px] text-[#7D8C7B] mb-0.5">
                <span>Width</span>
                <span className="font-mono tabular-nums text-[#A3E635]">{strokeWidth}</span>
              </div>
              <input
                type="range"
                min={0}
                max={16}
                step={0.5}
                value={strokeWidth}
                onChange={(e) => setStrokeWidth(Number(e.target.value))}
                className="studio-range"
              />
            </div>
          </div>

          {/* 3D Effect Toggle & Controls */}
          <div className="pt-2 border-t border-[#242C24] space-y-2">
            <label className="flex items-center justify-between h-8 px-2.5 rounded-md bg-[#090B09] border border-[#242C24] cursor-pointer">
              <span className="text-[11px] text-[#CBD5C8]">3D Extrude & Neon</span>
              <input
                type="checkbox"
                checked={effect3d.enabled}
                onChange={(e) => setEffect3d({ ...effect3d, enabled: e.target.checked })}
                className="accent-[#84CC16] cursor-pointer"
              />
            </label>
            {effect3d.enabled && (
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <div className="flex justify-between text-[10px] text-[#637061] mb-1">
                    <span>Depth</span>
                    <span className="font-mono tabular-nums text-[#A3E635]">{effect3d.depth}px</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={36}
                    value={effect3d.depth}
                    onChange={(e) => setEffect3d({ ...effect3d, depth: Number(e.target.value) })}
                    className="studio-range"
                  />
                </div>
                <div>
                  <div className="flex justify-between text-[10px] text-[#637061] mb-1">
                    <span>Angle</span>
                    <span className="font-mono tabular-nums">{effect3d.angle}°</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={360}
                    value={effect3d.angle}
                    onChange={(e) => setEffect3d({ ...effect3d, angle: Number(e.target.value) })}
                    className="studio-range"
                  />
                </div>
                <label className="flex items-center justify-between h-7 px-2 rounded-md bg-[#090B09] border border-[#242C24] cursor-pointer">
                  <span className="text-[10px] text-[#7D8C7B]">Extrude</span>
                  <input
                    type="color"
                    value={effect3d.extrudeColor}
                    onChange={(e) => setEffect3d({ ...effect3d, extrudeColor: e.target.value })}
                    className="w-4 h-4 bg-transparent border-0 p-0 cursor-pointer"
                  />
                </label>
                <label className="flex items-center justify-between h-7 px-2 rounded-md bg-[#090B09] border border-[#242C24] cursor-pointer">
                  <span className="text-[10px] text-[#7D8C7B]">Neon Glow</span>
                  <input
                    type="checkbox"
                    checked={effect3d.neonEnabled}
                    onChange={(e) => setEffect3d({ ...effect3d, neonEnabled: e.target.checked })}
                    className="accent-[#84CC16] cursor-pointer"
                  />
                </label>
              </div>
            )}
          </div>

          {/* Shadow & Grain */}
          <div className="pt-2 border-t border-[#242C24] space-y-2">
            <div className="grid grid-cols-2 gap-2">
              <label className="flex items-center justify-between h-8 px-2.5 rounded-md bg-[#090B09] border border-[#242C24] cursor-pointer">
                <span className="text-[11px] text-[#CBD5C8]">Drop Shadow</span>
                <input
                  type="checkbox"
                  checked={shadowEnabled}
                  onChange={(e) => setShadowEnabled(e.target.checked)}
                  className="accent-[#84CC16] cursor-pointer"
                />
              </label>
              <label className="flex items-center justify-between h-8 px-2.5 rounded-md bg-[#090B09] border border-[#242C24] cursor-pointer">
                <span className="text-[11px] text-[#CBD5C8]">Grain Effect</span>
                <input
                  type="checkbox"
                  checked={grainEnabled}
                  onChange={(e) => setGrainEnabled(e.target.checked)}
                  className="accent-[#84CC16] cursor-pointer"
                />
              </label>
            </div>
            {grainEnabled && (
              <div className="grid grid-cols-3 gap-1 p-0.5 rounded-md bg-[#090B09] border border-[#242C24]">
                {(['dissolve', 'soft', 'halftone'] as GrainMode[]).map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setGrainMode(m)}
                    className={`h-6 rounded text-[10px] font-medium capitalize cursor-pointer ${
                      grainMode === m
                        ? 'bg-[#84CC16] text-[#0A0D07]'
                        : 'text-[#98A695] hover:text-[#F3F6F1]'
                    }`}
                  >
                    {m}
                  </button>
                ))}
              </div>
            )}
            {seedLayer?.blurConfig && (
              <p className="text-[10px] text-[#7D8C7B]">
                Current layer&apos;s Blur Studio stack will be included in this preset.
              </p>
            )}
          </div>
        </div>

        <div className="h-14 px-4 border-t border-[#242C24] flex items-center justify-end gap-2 shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="h-8 px-3 rounded-md bg-[#090B09] hover:bg-[#1A1F1A] border border-[#242C24] text-xs text-[#CBD5C8] cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleSave}
            className="h-8 px-4 rounded-md bg-[#84CC16] hover:bg-[#A3E635] text-[#0A0D07] text-xs font-semibold cursor-pointer"
          >
            Save Preset
          </button>
        </div>
      </div>
    </div>
  );
};
