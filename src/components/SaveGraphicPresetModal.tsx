import React, { useEffect, useMemo, useState } from 'react';
import { Layers, Save, X } from 'lucide-react';
import type { CanvasLayer, GraphicPresetCategory } from '../types/editor';
import {
  GRAPHIC_PRESET_CATEGORIES,
  MAX_GRAPHIC_PRESET_JSON_BYTES,
  captureGraphicPreset,
} from '../lib/graphicPresets';

interface SaveGraphicPresetModalProps {
  open: boolean;
  onClose: () => void;
  selectedLayers: CanvasLayer[];
  previewBg: string;
  cloudConnected: boolean;
  onSave: (name: string, category: GraphicPresetCategory) => Promise<string | null>;
}

export const SaveGraphicPresetModal: React.FC<SaveGraphicPresetModalProps> = ({
  open,
  onClose,
  selectedLayers,
  previewBg,
  cloudConnected,
  onSave,
}) => {
  const [name, setName] = useState('');
  const [category, setCategory] = useState<GraphicPresetCategory>('Badges');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    const firstText = selectedLayers.find((l) => l.type === 'text');
    const suggested =
      firstText && firstText.type === 'text'
        ? firstText.text.replace(/\s+/g, ' ').trim().slice(0, 28)
        : selectedLayers[0]?.name || 'Graphic Preset';
    setName(suggested || 'Graphic Preset');
    setCategory(
      selectedLayers.some((l) => l.type === 'text') && selectedLayers.length >= 2
        ? 'Badges'
        : 'Custom'
    );
    setError(null);
    setSaving(false);
  }, [open, selectedLayers]);

  const previewInfo = useMemo(() => {
    if (!open || selectedLayers.length === 0) return null;
    return captureGraphicPreset(selectedLayers, name || 'Graphic Preset', category, previewBg);
  }, [open, selectedLayers, name, category, previewBg]);

  if (!open) return null;

  const presetPreview = previewInfo?.preset;
  const sizeError = previewInfo?.error;
  const bytesUsed = presetPreview ? presetPreview.layersJson.length : 0;
  const sizeKb = (bytesUsed / 1024).toFixed(1);
  const maxKb = Math.round(MAX_GRAPHIC_PRESET_JSON_BYTES / 1024);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) {
      setError('Enter a name for this graphic preset.');
      return;
    }
    if (sizeError) {
      setError(sizeError);
      return;
    }
    setSaving(true);
    setError(null);
    try {
      const err = await onSave(trimmed, category);
      if (err) {
        setError(err);
        return;
      }
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={onClose}
    >
      <form
        onSubmit={handleSubmit}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md rounded-xl bg-[#131713] border border-[#242C24] shadow-[0_24px_80px_rgba(0,0,0,0.8)] overflow-hidden"
      >
        <div className="px-5 py-4 border-b border-[#242C24] flex items-center justify-between">
          <div>
            <h2
              className="text-sm font-semibold text-[#F3F6F1]"
              style={{ fontFamily: '"Plus Jakarta Sans", sans-serif' }}
            >
              Save Graphic Preset
            </h2>
            <p className="text-[11px] text-[#98A695] mt-0.5">
              Save selected elements &amp; text together to reuse anytime.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-[#98A695] hover:text-[#F3F6F1] rounded-md hover:bg-[#1A1F1A] cursor-pointer"
            aria-label="Close save graphic preset modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          {/* Preview Summary Card */}
          {presetPreview && (
            <div className="rounded-lg border border-[#242C24] overflow-hidden flex items-stretch bg-[#090B09]">
              <div
                className="w-24 shrink-0 flex flex-col items-center justify-center p-2 border-r border-[#242C24] relative"
                style={{ background: presetPreview.previewBg }}
              >
                <div
                  className="w-8 h-1 rounded-full mb-1.5"
                  style={{ background: presetPreview.previewAccent || '#84CC16' }}
                />
                <span className="text-[10px] font-semibold text-white text-center leading-tight line-clamp-2 drop-shadow-[0_1px_2px_rgba(0,0,0,0.8)]">
                  {presetPreview.previewText || `${presetPreview.layerCount} Layers`}
                </span>
              </div>
              <div className="flex-1 p-3 flex flex-col justify-between gap-2 min-w-0">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-[11px] text-[#E3E9E0] font-medium">
                    <Layers className="w-3.5 h-3.5 text-[#A3E635]" />
                    <span className="font-mono tabular-nums">{presetPreview.layerCount}</span>{' '}
                    {presetPreview.layerCount === 1 ? 'layer' : 'layers'}
                  </span>
                  <span className="text-[10px] font-mono tabular-nums text-[#98A695]">
                    {presetPreview.width}×{presetPreview.height}
                  </span>
                </div>
                <div className="flex items-center justify-between text-[10px] text-[#637061]">
                  <span>
                    {cloudConnected ? 'Saves locally & syncs to cloud' : 'Saves locally on device'}
                  </span>
                  <span className="font-mono tabular-nums">
                    {sizeKb}/{maxKb} KB
                  </span>
                </div>
              </div>
            </div>
          )}

          {/* Preset Name */}
          <label className="block space-y-1.5">
            <span className="text-xs font-medium text-[#CBD5C8]">Preset Name</span>
            <input
              type="text"
              autoFocus
              maxLength={60}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Lime Promo Badge"
              className="w-full h-9 px-3 rounded-lg bg-[#090B09] border border-[#242C24] focus:border-[#84CC16] text-xs text-[#F3F6F1] placeholder-[#637061] outline-none"
            />
          </label>

          {/* Category */}
          <div className="space-y-1.5">
            <span className="text-xs font-medium text-[#CBD5C8]">Category</span>
            <div className="grid grid-cols-3 gap-1.5">
              {GRAPHIC_PRESET_CATEGORIES.map((cat) => {
                const active = category === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setCategory(cat)}
                    className={`h-8 rounded-md border text-[11px] font-medium transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#84CC16]/15 border-[#84CC16] text-[#A3E635]'
                        : 'bg-[#090B09] border-[#242C24] text-[#98A695] hover:text-[#F3F6F1] hover:border-[#313B31]'
                    }`}
                  >
                    {cat}
                  </button>
                );
              })}
            </div>
          </div>

          {(error || sizeError) && (
            <div className="rounded-lg border border-[#7F1D1D] bg-[#2A1619] px-3 py-2 text-[11px] text-[#FCA5A5]">
              {error || sizeError}
            </div>
          )}
        </div>

        <div className="px-5 py-3.5 border-t border-[#242C24] flex items-center justify-end gap-2 bg-[#0F130F]">
          <button
            type="button"
            onClick={onClose}
            className="h-8 px-3.5 rounded-lg border border-[#242C24] bg-[#1A1F1A] hover:bg-[#222922] text-xs font-medium text-[#CBD5C8] transition-colors cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={saving || Boolean(sizeError) || selectedLayers.length === 0}
            className="h-8 px-4 rounded-lg bg-[#84CC16] hover:bg-[#A3E635] disabled:opacity-50 text-[#0A0D07] text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <Save className="w-3.5 h-3.5" />
            {saving ? 'Saving...' : 'Save Preset'}
          </button>
        </div>
      </form>
    </div>
  );
};
