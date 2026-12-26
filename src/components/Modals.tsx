import React, { useEffect, useState } from 'react';
import { Copy, Check, Download, Loader2, Save, X } from 'lucide-react';
import type { BuiltinTemplateCategory, CanvasConfig, CanvasLayer } from '../types/editor';

export interface ExportOptions {
  format: 'png' | 'jpeg' | 'webp' | 'svg';
  quality: number;
  scale: 1 | 2 | 3;
  transparentBg: boolean;
  scope: 'active' | 'selection' | 'all' | 'zip' | 'pdf';
  selectionPadding?: number;
  selectionMode?: 'combined' | 'separate';
}

interface ExportModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  canvas: CanvasConfig;
  slideCount: number;
  activeSlideIndex: number;
  selectedCount?: number;
  initialScope?: 'active' | 'selection';
  initialTransparentBg?: boolean;
  selectionBounds?: { width: number; height: number } | null;
  onExport: (
    options: ExportOptions,
    onProgress?: (current: number, total: number) => void
  ) => Promise<void>;
  onCopyImage: (
    options: Omit<ExportOptions, 'scope'> & {
      scope?: 'active' | 'selection';
      selectionPadding?: number;
    }
  ) => Promise<void>;
}

export const ExportModal: React.FC<ExportModalProps> = ({
  open,
  onClose,
  title,
  canvas,
  slideCount,
  activeSlideIndex,
  selectedCount = 0,
  initialScope = 'active',
  initialTransparentBg = false,
  selectionBounds = null,
  onExport,
  onCopyImage,
}) => {
  const [format, setFormat] = useState<'png' | 'jpeg' | 'webp' | 'svg'>('png');
  const [quality, setQuality] = useState(0.92);
  const [scale, setScale] = useState<1 | 2 | 3>(1);
  const [transparentBg, setTransparentBg] = useState(false);
  const [scope, setScope] = useState<'active' | 'selection' | 'all' | 'zip' | 'pdf'>('active');
  const [selectionPadding, setSelectionPadding] = useState(16);
  const [selectionMode, setSelectionMode] = useState<'combined' | 'separate'>('combined');
  const [exporting, setExporting] = useState(false);
  const [progressLabel, setProgressLabel] = useState<string | null>(null);
  const [copying, setCopying] = useState(false);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    const useSel = initialScope === 'selection' && selectedCount > 0;
    setScope(useSel ? 'selection' : 'active');
    setTransparentBg(Boolean(initialTransparentBg));
    setSelectionPadding(useSel ? 16 : 0);
    setSelectionMode('combined');
    setError(null);
    setCopied(false);
  }, [open, initialScope, initialTransparentBg, selectedCount]);

  if (!open) return null;

  const isSvg = format === 'svg';
  const isSelection = scope === 'selection' && selectedCount > 0;
  const canTransparent = format === 'png' || format === 'webp' || isSvg;
  const effectiveBaseW =
    isSelection && selectionBounds
      ? Math.max(1, Math.round(selectionBounds.width + selectionPadding * 2))
      : canvas.width;
  const effectiveBaseH =
    isSelection && selectionBounds
      ? Math.max(1, Math.round(selectionBounds.height + selectionPadding * 2))
      : canvas.height;
  const outW = effectiveBaseW * scale;
  const outH = effectiveBaseH * scale;
  const showScopePicker = selectedCount > 0 || slideCount > 1;

  const handleDownload = async () => {
    setError(null);
    setExporting(true);
    setProgressLabel(null);
    try {
      const resolvedScope: ExportOptions['scope'] = isSelection
        ? 'selection'
        : slideCount > 1 && scope !== 'selection'
          ? scope
          : 'active';
      await onExport(
        {
          format,
          quality,
          scale,
          transparentBg: canTransparent && transparentBg,
          scope: resolvedScope,
          selectionPadding: isSelection ? selectionPadding : undefined,
          selectionMode: isSelection ? selectionMode : undefined,
        },
        (cur, total) => setProgressLabel(`${cur}/${total}`)
      );
      onClose();
    } catch (err) {
      setError((err as Error).message || 'Export failed.');
    } finally {
      setExporting(false);
      setProgressLabel(null);
    }
  };

  const handleCopy = async () => {
    setError(null);
    setCopying(true);
    try {
      await onCopyImage({
        format: 'png',
        quality: 1,
        scale,
        transparentBg: canTransparent && transparentBg,
        scope: isSelection ? 'selection' : 'active',
        selectionPadding: isSelection ? selectionPadding : undefined,
      });
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch (err) {
      setError((err as Error).message || 'Failed to copy image to clipboard.');
    } finally {
      setCopying(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-xl bg-[#131713] border border-[#242C24] shadow-[0_24px_80px_rgba(0,0,0,0.8)] overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-4 border-b border-[#242C24] flex items-center justify-between">
          <div>
            <h2
              className="text-sm font-semibold text-[#F3F6F1]"
              style={{ fontFamily: '"Plus Jakarta Sans", sans-serif' }}
            >
              {isSelection ? 'Export Selection' : 'Export Design'}
            </h2>
            <p className="text-[11px] text-[#98A695] mt-0.5 truncate max-w-[300px]">
              {isSelection
                ? `${selectedCount} selected ${selectedCount === 1 ? 'layer' : 'layers'} · Tight crop`
                : `${title} · Slide ${activeSlideIndex + 1}/${slideCount}`}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-[#98A695] hover:text-[#F3F6F1] rounded-md hover:bg-[#1A1F1A] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4 max-h-[82vh] overflow-y-auto">
          {/* Format Selector */}
          <div className="space-y-1.5">
            <span className="text-xs font-medium text-[#CBD5C8]">File Format</span>
            <div className="grid grid-cols-4 gap-1.5">
              {(
                [
                  ['png', 'PNG', 'Crisp'],
                  ['jpeg', 'JPG', 'Light'],
                  ['webp', 'WebP', 'Compact'],
                  ['svg', 'SVG', 'Vector'],
                ] as const
              ).map(([id, label, desc]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => {
                    setFormat(id);
                    if (id === 'svg' && scope === 'pdf') setScope('active');
                  }}
                  className={`p-2 rounded-lg border text-left transition-colors cursor-pointer ${
                    format === id
                      ? 'bg-[#84CC16]/15 border-[#84CC16] text-[#F3F6F1]'
                      : 'bg-[#1A1F1A] border-[#242C24] text-[#98A695] hover:text-[#F3F6F1]'
                  }`}
                >
                  <div className="text-xs font-semibold font-mono">{label}</div>
                  <div className="text-[10px] text-[#98A695] mt-0.5 leading-tight">{desc}</div>
                </button>
              ))}
            </div>
          </div>

          {/* Scope Selector (Selection and/or Multi-slide) */}
          {showScopePicker && (
            <div className="space-y-1.5">
              <span className="text-xs font-medium text-[#CBD5C8]">Export Scope</span>
              <div className="grid grid-cols-2 gap-2">
                {selectedCount > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      setScope('selection');
                      if (canTransparent) setTransparentBg(true);
                    }}
                    className={`px-2.5 py-2 rounded-lg border text-left transition-colors cursor-pointer ${
                      scope === 'selection'
                        ? 'bg-[#84CC16]/15 border-[#84CC16] text-[#A3E635]'
                        : 'bg-[#1A1F1A] border-[#242C24] text-[#98A695] hover:text-[#F3F6F1]'
                    }`}
                  >
                    <div className="text-[11px] font-medium leading-tight">
                      Selection ({selectedCount})
                    </div>
                    <div className="text-[9px] text-[#637061] mt-0.5">Tight crop around layers</div>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setScope('active')}
                  className={`px-2.5 py-2 rounded-lg border text-left transition-colors cursor-pointer ${
                    scope === 'active'
                      ? 'bg-[#84CC16]/15 border-[#84CC16] text-[#A3E635]'
                      : 'bg-[#1A1F1A] border-[#242C24] text-[#98A695] hover:text-[#F3F6F1]'
                  }`}
                >
                  <div className="text-[11px] font-medium leading-tight">
                    {slideCount > 1 ? `Active Slide (#${activeSlideIndex + 1})` : 'Full Canvas'}
                  </div>
                  <div className="text-[9px] text-[#637061] mt-0.5">
                    {canvas.width} × {canvas.height} px
                  </div>
                </button>
                {slideCount > 1 &&
                  (
                    [
                      ['zip', `All Slides (ZIP)`, `${slideCount} files in 1 archive`],
                      ['pdf', `Carousel PDF`, 'Multi-page document'],
                      ['all', `Download Separately`, `${slideCount} individual files`],
                    ] as const
                  )
                    .filter(([id]) => !(isSvg && id === 'pdf'))
                    .map(([id, lbl, hint]) => (
                      <button
                        key={id}
                        type="button"
                        onClick={() => setScope(id)}
                        className={`px-2.5 py-2 rounded-lg border text-left transition-colors cursor-pointer ${
                          scope === id
                            ? 'bg-[#84CC16]/15 border-[#84CC16] text-[#A3E635]'
                            : 'bg-[#1A1F1A] border-[#242C24] text-[#98A695] hover:text-[#F3F6F1]'
                        }`}
                      >
                        <div className="text-[11px] font-medium leading-tight">{lbl}</div>
                        <div className="text-[9px] text-[#637061] mt-0.5">{hint}</div>
                      </button>
                    ))}
              </div>
            </div>
          )}

          {/* Selection Options: Padding & Combined vs Separate ZIP */}
          {isSelection && (
            <div className="rounded-lg bg-[#0D110D] border border-[#242C24] p-3 space-y-3">
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-[#CBD5C8]">Crop Padding</span>
                  <span className="font-mono tabular-nums text-[#A3E635]">
                    {selectionPadding} px
                  </span>
                </div>
                <div className="grid grid-cols-4 gap-1.5">
                  {[0, 16, 32, 64].map((p) => (
                    <button
                      key={p}
                      type="button"
                      onClick={() => setSelectionPadding(p)}
                      className={`h-7 rounded-md border text-[11px] font-mono tabular-nums transition-colors cursor-pointer ${
                        selectionPadding === p
                          ? 'bg-[#84CC16]/15 border-[#84CC16] text-[#A3E635] font-semibold'
                          : 'bg-[#161B16] border-[#242C24] text-[#98A695] hover:text-[#F3F6F1]'
                      }`}
                    >
                      {p}px
                    </button>
                  ))}
                </div>
                <input
                  type="range"
                  min={0}
                  max={160}
                  step={2}
                  value={selectionPadding}
                  onChange={(e) => setSelectionPadding(Number(e.target.value))}
                  className="studio-range"
                />
              </div>

              {selectedCount > 1 && (
                <div className="space-y-1.5">
                  <span className="text-xs font-medium text-[#CBD5C8]">Multiple Layers Output</span>
                  <div className="grid grid-cols-2 gap-1.5">
                    <button
                      type="button"
                      onClick={() => setSelectionMode('combined')}
                      className={`px-2.5 py-2 rounded-md border text-left transition-colors cursor-pointer ${
                        selectionMode === 'combined'
                          ? 'bg-[#84CC16]/15 border-[#84CC16] text-[#A3E635]'
                          : 'bg-[#161B16] border-[#242C24] text-[#98A695] hover:text-[#F3F6F1]'
                      }`}
                    >
                      <div className="text-[11px] font-medium leading-tight">Combined</div>
                      <div className="text-[9px] text-[#637061] mt-0.5">1 single file</div>
                    </button>
                    <button
                      type="button"
                      onClick={() => setSelectionMode('separate')}
                      className={`px-2.5 py-2 rounded-md border text-left transition-colors cursor-pointer ${
                        selectionMode === 'separate'
                          ? 'bg-[#84CC16]/15 border-[#84CC16] text-[#A3E635]'
                          : 'bg-[#161B16] border-[#242C24] text-[#98A695] hover:text-[#F3F6F1]'
                      }`}
                    >
                      <div className="text-[11px] font-medium leading-tight">Separate (ZIP)</div>
                      <div className="text-[9px] text-[#637061] mt-0.5">
                        {selectedCount} cropped files
                      </div>
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Scale Selector (Raster formats) */}
          {!isSvg ? (
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-[#CBD5C8]">Export Resolution</span>
                <span className="font-mono tabular-nums text-[#98A695]">
                  {isSelection && selectionMode === 'separate' && selectedCount > 1
                    ? `${selectedCount} files · ${scale}×`
                    : `${outW} × ${outH} px`}
                </span>
              </div>
              <div className="grid grid-cols-3 gap-2">
                {([1, 2, 3] as const).map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => setScale(s)}
                    className={`h-8 rounded-lg border text-xs font-mono tabular-nums transition-colors cursor-pointer ${
                      scale === s
                        ? 'bg-[#84CC16]/15 border-[#84CC16] text-[#A3E635] font-semibold'
                        : 'bg-[#1A1F1A] border-[#242C24] text-[#98A695] hover:text-[#F3F6F1]'
                    }`}
                  >
                    {s}× {s === 1 ? 'Standard' : s === 2 ? 'Retina' : 'Ultra'}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div className="rounded-lg bg-[#1A1F1A] border border-[#242C24] px-3 py-2 text-[11px] text-[#98A695]">
              {isSelection
                ? 'Exports cropped vector paths, text, gradients, and fade masks for the selected layers.'
                : 'Exports infinite-resolution editable paths, text, gradients, and shapes ready for Illustrator or Figma.'}
            </div>
          )}

          {/* Quality Slider (JPG / WebP) */}
          {format !== 'png' && !isSvg && (
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <span className="text-[#CBD5C8]">{format === 'jpeg' ? 'JPG' : 'WebP'} Quality</span>
                <span className="font-mono tabular-nums text-[#F3F6F1]">
                  {Math.round(quality * 100)}%
                </span>
              </div>
              <input
                type="range"
                min={0.3}
                max={1}
                step={0.02}
                value={quality}
                onChange={(e) => setQuality(Number(e.target.value))}
                className="studio-range"
              />
            </div>
          )}

          {/* Transparent Background Toggle */}
          {canTransparent && (
            <label className="flex items-center justify-between gap-3 rounded-lg bg-[#1A1F1A] border border-[#242C24] px-3 py-2.5 text-xs text-[#E3E9E0] cursor-pointer">
              <div>
                <div className="font-medium">Transparent background</div>
                <div className="text-[10px] text-[#98A695]">Hide canvas background color/gradient on export</div>
              </div>
              <input
                type="checkbox"
                checked={transparentBg}
                onChange={(e) => setTransparentBg(e.target.checked)}
                className="accent-[#84CC16] cursor-pointer"
              />
            </label>
          )}

          {error && <p className="text-xs text-[#F87171]">{error}</p>}

          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            <button
              type="button"
              onClick={handleCopy}
              disabled={copying || exporting}
              className="px-3 py-2 text-xs font-medium text-[#E3E9E0] hover:text-[#F3F6F1] bg-[#1A1F1A] hover:bg-[#222922] border border-[#242C24] disabled:opacity-60 rounded-lg inline-flex items-center gap-1.5 transition-colors cursor-pointer"
              title={
                isSelection
                  ? 'Copy cropped selection as PNG to clipboard'
                  : 'Copy active slide as PNG to clipboard'
              }
            >
              {copying ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : copied ? (
                <Check className="w-3.5 h-3.5 text-[#A3E635]" />
              ) : (
                <Copy className="w-3.5 h-3.5" />
              )}
              {copied ? 'Copied!' : isSelection ? 'Copy Selection' : 'Copy Image'}
            </button>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="px-3.5 py-2 text-xs font-medium text-[#CBD5C8] hover:text-[#F3F6F1] bg-[#1A1F1A] hover:bg-[#222922] border border-[#242C24] rounded-lg transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleDownload}
                disabled={exporting}
                className="px-4 py-2 text-xs font-semibold text-[#0A0D07] bg-[#84CC16] hover:bg-[#A3E635] disabled:opacity-60 rounded-lg inline-flex items-center gap-2 transition-colors cursor-pointer"
              >
                {exporting ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    {progressLabel ? `Downloading ${progressLabel}...` : 'Preparing...'}
                  </>
                ) : (
                  <>
                    <Download className="w-3.5 h-3.5" />
                    {isSelection
                      ? selectionMode === 'separate' && selectedCount > 1
                        ? `Download ZIP (${selectedCount})`
                        : `Export ${format.toUpperCase()}`
                      : scope === 'zip' && slideCount > 1
                        ? `Download ZIP (${slideCount})`
                        : scope === 'pdf' && slideCount > 1
                          ? `Download PDF (${slideCount} pg)`
                          : scope === 'all' && slideCount > 1
                            ? `Download ${slideCount} ${format.toUpperCase()}`
                            : `Download ${format.toUpperCase()}`}
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

const BUILTIN_CATEGORIES: Array<{ value: BuiltinTemplateCategory; label: string }> = [
  { value: 'Editorial & Poster', label: 'Editorial & Poster' },
  { value: 'Promosi Bisnis & Katalog', label: 'Business & Promo' },
  { value: 'Quote & Storytelling', label: 'Quotes & Stories' },
  { value: 'Edukasi & Carousel', label: 'Education & Carousel' },
  { value: 'Event & Pengumuman', label: 'Events & Announcements' },
  { value: 'Social & Thumbnails', label: 'Social & Thumbnails' },
];

interface SaveTemplateModalProps {
  open: boolean;
  onClose: () => void;
  canvas: CanvasConfig;
  layers: CanvasLayer[];
  cloudConnected: boolean;
  onSave: (meta: {
    name: string;
    category: BuiltinTemplateCategory;
    description: string;
  }) => Promise<void>;
}

export const SaveTemplateModal: React.FC<SaveTemplateModalProps> = ({
  open,
  onClose,
  canvas,
  layers,
  cloudConnected,
  onSave,
}) => {
  const [name, setName] = useState('');
  const [category, setCategory] = useState<BuiltinTemplateCategory>('Editorial & Poster');
  const [description, setDescription] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setName('');
      setDescription('');
      setError(null);
      setSaving(false);
    }
  }, [open]);

  if (!open) return null;

  const textCount = layers.filter((l) => l.visible && l.type === 'text').length;
  const shapeCount = layers.filter(
    (l) => l.visible && l.type !== 'text' && l.type !== 'image'
  ).length;
  const imageCount = layers.filter((l) => l.type === 'image').length;
  const exportableCount = textCount + shapeCount;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const trimmed = name.trim();
    if (!trimmed) {
      setError('Please enter a template name.');
      return;
    }
    if (exportableCount === 0) {
      setError('Add at least 1 visible text or shape layer on the canvas.');
      return;
    }
    setSaving(true);
    try {
      await onSave({
        name: trimmed.slice(0, 60),
        category,
        description: description.trim().slice(0, 140),
      });
      onClose();
    } catch (err) {
      setError((err as Error).message || 'Failed to save template.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-xl bg-[#131713] border border-[#242C24] shadow-[0_24px_80px_rgba(0,0,0,0.8)] overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-4 border-b border-[#242C24] flex items-center justify-between">
          <div>
            <h2
              className="text-sm font-semibold text-[#F3F6F1]"
              style={{ fontFamily: '"Plus Jakarta Sans", sans-serif' }}
            >
              Save as Template
            </h2>
            <p className="text-[11px] text-[#98A695] mt-0.5">
              {cloudConnected
                ? 'Will be synced to your Google cloud'
                : 'Will be saved locally in this browser'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-[#98A695] hover:text-[#F3F6F1] rounded-md hover:bg-[#1A1F1A] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          <div className="rounded-lg bg-[#090B09] border border-[#242C24] px-3.5 py-2.5 flex items-center justify-between gap-3">
            <div className="space-y-0.5 text-[11px] text-[#CBD5C8]">
              <div>
                <span className="font-mono tabular-nums text-[#A3E635] font-semibold">
                  {textCount}
                </span>{' '}
                text ·{' '}
                <span className="font-mono tabular-nums text-[#A3E635] font-semibold">
                  {shapeCount}
                </span>{' '}
                shapes · canvas bg
              </div>
              {imageCount > 0 && (
                <div className="text-[10px] text-[#637061]">
                  {imageCount} photo {imageCount === 1 ? 'layer is' : 'layers are'} excluded from template
                </div>
              )}
            </div>
            <div
              className="w-9 h-9 rounded-md border border-white/10 shrink-0"
              style={
                canvas.backgroundGradient.enabled
                  ? {
                      background: `linear-gradient(${canvas.backgroundGradient.angle}deg, ${canvas.backgroundGradient.from}, ${canvas.backgroundGradient.to})`,
                    }
                  : { backgroundColor: canvas.backgroundColor }
              }
              title="Canvas background preview"
            />
          </div>

          <label className="block space-y-1.5">
            <span className="text-xs font-medium text-[#CBD5C8]">Template Name</span>
            <input
              type="text"
              value={name}
              maxLength={60}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Product Carousel Cover"
              className="w-full h-9 px-3 rounded-lg bg-[#090B09] border border-[#242C24] focus:border-[#84CC16] outline-none text-xs text-[#F3F6F1] placeholder:text-[#637061]"
              autoFocus
            />
          </label>

          <label className="block space-y-1.5">
            <span className="text-xs font-medium text-[#CBD5C8]">Category</span>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as BuiltinTemplateCategory)}
              className="w-full h-9 px-3 rounded-lg bg-[#090B09] border border-[#242C24] focus:border-[#84CC16] outline-none text-xs text-[#F3F6F1] cursor-pointer"
            >
              {BUILTIN_CATEGORIES.map((cat) => (
                <option key={cat.value} value={cat.value} className="bg-[#131713]">
                  {cat.label}
                </option>
              ))}
            </select>
          </label>

          <label className="block space-y-1.5">
            <span className="text-xs font-medium text-[#CBD5C8]">
              Description <span className="text-[#637061] font-normal">(optional)</span>
            </span>
            <textarea
              value={description}
              maxLength={140}
              rows={2}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Short note about this layout..."
              className="w-full px-3 py-2 rounded-lg bg-[#090B09] border border-[#242C24] focus:border-[#84CC16] outline-none text-xs text-[#F3F6F1] placeholder:text-[#637061] resize-none"
            />
          </label>

          {error && <p className="text-xs text-[#F87171]">{error}</p>}

          <div className="flex items-center justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="px-3.5 py-2 text-xs font-medium text-[#CBD5C8] hover:text-[#F3F6F1] bg-[#1A1F1A] hover:bg-[#222922] border border-[#242C24] rounded-lg transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving || exportableCount === 0}
              className="px-4 py-2 text-xs font-semibold text-[#0A0D07] bg-[#84CC16] hover:bg-[#A3E635] disabled:opacity-50 rounded-lg inline-flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              {saving ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  Saving...
                </>
              ) : (
                <>
                  <Save className="w-3.5 h-3.5" />
                  Save Template
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
