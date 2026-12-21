import React, { useMemo, useState } from 'react';
import {
  LayoutTemplate,
  Type,
  Image as ImageIcon,
  Shapes,
  Maximize2,
  Upload,
  Square,
  Circle,
  Minus,
  Trash2,
  Copy,
  RectangleHorizontal,
  X,
  Grid3X3,
  ArrowRight,
  Star,
  BadgeCheck,
  FolderPlus,
  BookmarkPlus,
  Cloud,
  HardDrive,
  Plus,
  Sparkles,
  PanelLeftClose,
} from 'lucide-react';
import type {
  CanvasConfig,
  CanvasLayer,
  CustomTextEffectPreset,
  GoogleFontMeta,
  SavedElement,
  TemplateCategory,
  TextTemplate,
} from '../types/editor';
import { SAMPLE_PHOTOS, SOCIAL_PRESETS, type SamplePhoto } from '../lib/presets';
import { TEXT_TEMPLATES } from '../lib/templates';
import {
  VECTOR_ICONS,
  VECTOR_ICON_CATEGORIES,
  type VectorIconCategory,
} from '../lib/vectorIcons';
import {
  TEXT_EFFECT_PRESETS,
  buildCssTextEffectStyle,
} from '../lib/textEffects';
import { TemplatePreviewCard } from './TemplatePreviewCard';

export type SidebarTab = 'template' | 'text' | 'photo' | 'elements' | 'size';

interface LeftSidebarProps {
  activeTab: SidebarTab;
  onTabChange: (tab: SidebarTab) => void;
  canvas: CanvasConfig;
  layers: CanvasLayer[];
  selectedLayerIds: string[];
  fontsMap: Map<string, GoogleFontMeta>;
  savedElements: SavedElement[];
  customTemplates: TextTemplate[];
  uploadingElement: boolean;
  cloudLoading?: boolean;
  cloudConnected?: boolean;
  showSafeZones: boolean;
  showGrid: boolean;
  showThirds: boolean;
  snapToGrid: boolean;
  gridSize: number;
  autoScaleOnResize: boolean;
  uploadingPhoto: boolean;
  drawerOpen?: boolean;
  mobileMode?: boolean;
  onToggleDrawer?: () => void;
  onHidePanel?: () => void;
  onCloseMobile?: () => void;
  onToggleSafeZones: () => void;
  onToggleGrid: () => void;
  onToggleThirds: () => void;
  onToggleSnapToGrid: () => void;
  onGridSizeChange: (size: number) => void;
  onToggleAutoScaleOnResize: () => void;
  onApplyTemplate: (template: TextTemplate, replaceExisting: boolean) => void;
  onOpenSaveTemplate: () => void;
  onDeleteCustomTemplate: (id: string) => void;
  onSignInGoogle: () => void;
  onAddTextPreset: (preset: 'heading' | 'subheading' | 'body' | 'kicker' | 'quote') => void;
  onAddTextEffectPreset?: (presetId: string) => void;
  customTextEffects?: CustomTextEffectPreset[];
  hasSelectedText?: boolean;
  onAddCustomTextEffect?: (preset: CustomTextEffectPreset) => void;
  onDeleteCustomTextEffect?: (id: string) => void;
  onOpenCreateCustomEffect?: (fromSelected: boolean) => void;
  onTriggerUpload: () => void;
  onTriggerUploadElement: () => void;
  onAddSavedElement: (element: SavedElement) => void;
  onDeleteSavedElement: (id: string) => void;
  onAddSamplePhoto: (photo: SamplePhoto) => void;
  onAddShape: (type: 'rect' | 'circle' | 'line' | 'scrim' | 'arrow' | 'star' | 'badge') => void;
  onAddVectorIcon?: (iconId: string) => void;
  onApplyPresetSize: (presetId: string, width: number, height: number) => void;
}

const RAIL_ITEMS: Array<{
  id: SidebarTab;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'template', label: 'Templates', icon: LayoutTemplate },
  { id: 'text', label: 'Text', icon: Type },
  { id: 'photo', label: 'Photo', icon: ImageIcon },
  { id: 'elements', label: 'Elements', icon: Shapes },
  { id: 'size', label: 'Size', icon: Maximize2 },
];

const TEMPLATE_CATEGORIES: TemplateCategory[] = [
  'Semua',
  'Template Saya',
  'Editorial & Poster',
  'Promosi Bisnis & Katalog',
  'Quote & Storytelling',
  'Edukasi & Carousel',
  'Event & Pengumuman',
];

export const LeftSidebar: React.FC<LeftSidebarProps> = ({
  activeTab,
  onTabChange,
  canvas,
  layers,
  selectedLayerIds,
  fontsMap,
  savedElements,
  customTemplates,
  uploadingElement,
  cloudLoading = false,
  cloudConnected = false,
  showSafeZones,
  showGrid,
  showThirds,
  snapToGrid,
  gridSize,
  autoScaleOnResize,
  uploadingPhoto,
  drawerOpen = true,
  mobileMode = false,
  onToggleDrawer,
  onHidePanel,
  onCloseMobile,
  onToggleSafeZones,
  onToggleGrid,
  onToggleThirds,
  onToggleSnapToGrid,
  onGridSizeChange,
  onToggleAutoScaleOnResize,
  onApplyTemplate,
  onOpenSaveTemplate,
  onDeleteCustomTemplate,
  onSignInGoogle,
  onAddTextPreset,
  onAddTextEffectPreset,
  customTextEffects = [],
  hasSelectedText = false,
  onAddCustomTextEffect,
  onDeleteCustomTextEffect,
  onOpenCreateCustomEffect,
  onTriggerUpload,
  onTriggerUploadElement,
  onAddSavedElement,
  onDeleteSavedElement,
  onAddSamplePhoto,
  onAddShape,
  onAddVectorIcon,
  onApplyPresetSize,
}) => {
  const [templateCat, setTemplateCat] = useState<TemplateCategory>('Semua');
  const [iconCat, setIconCat] = useState<'All' | VectorIconCategory>('All');
  const [replaceMode, setReplaceMode] = useState(false);
  const [customW, setCustomW] = useState(String(canvas.width));
  const [customH, setCustomH] = useState(String(canvas.height));

  React.useEffect(() => {
    setCustomW(String(canvas.width));
    setCustomH(String(canvas.height));
  }, [canvas.width, canvas.height]);

  const filteredTemplates = useMemo(() => {
    const combined = [...customTemplates, ...TEXT_TEMPLATES];
    if (templateCat === 'Semua') return combined;
    if (templateCat === 'Template Saya') return customTemplates;
    return combined.filter((t) => t.category === templateCat);
  }, [customTemplates, templateCat]);

  const handleApplyCustomSize = (e: React.FormEvent) => {
    e.preventDefault();
    const w = Math.max(200, Math.min(4096, Math.round(Number(customW) || canvas.width)));
    const h = Math.max(200, Math.min(4096, Math.round(Number(customH) || canvas.height)));
    setCustomW(String(w));
    setCustomH(String(h));
    onApplyPresetSize('custom', w, h);
  };

  const handleRailClick = (tab: SidebarTab) => {
    if (tab === activeTab && onToggleDrawer) {
      onToggleDrawer();
    } else {
      onTabChange(tab);
      if (!drawerOpen && onToggleDrawer) {
        onToggleDrawer();
      }
    }
  };

  return (
    <aside
      className={
        mobileMode
          ? 'flex w-full h-full bg-[#131713] overflow-hidden'
          : 'hidden lg:flex shrink-0 h-full border-r border-[#242C24] bg-[#131713]'
      }
    >
      {/* Icon Rail (desktop only) */}
      {!mobileMode && (
        <nav className="w-[54px] shrink-0 border-r border-[#242C24] py-2 flex flex-col items-center gap-1 bg-[#101310]">
          {RAIL_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id && drawerOpen;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleRailClick(item.id)}
                className={`w-[44px] py-1.5 rounded-lg flex flex-col items-center justify-center gap-0.5 transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#84CC16]/15 text-[#A3E635]'
                    : 'text-[#98A695] hover:text-[#F3F6F1] hover:bg-[#1A1F1A]'
                }`}
              >
                <Icon className="w-[17px] h-[17px]" />
                <span className="text-[9px] font-medium whitespace-nowrap">{item.label}</span>
              </button>
            );
          })}

          {onHidePanel && (
            <button
              type="button"
              onClick={onHidePanel}
              className="mt-auto w-[44px] py-1.5 rounded-lg flex flex-col items-center justify-center gap-0.5 text-[#7D8C7B] hover:text-[#F3F6F1] hover:bg-[#1A1F1A] transition-colors cursor-pointer"
              title="Hide left panel (Ctrl+\)"
              aria-label="Hide left panel"
            >
              <PanelLeftClose className="w-[16px] h-[16px]" />
              <span className="text-[9px] font-medium whitespace-nowrap">Hide</span>
            </button>
          )}
        </nav>
      )}

      {/* Drawer Content (compact 264px width so canvas gets maximum room) */}
      <div
        className={
          mobileMode
            ? 'w-full h-full flex flex-col overflow-hidden'
            : `h-full flex flex-col overflow-hidden transition-[width,opacity] duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] ${
                drawerOpen ? 'w-[264px] opacity-100' : 'w-0 opacity-0 pointer-events-none'
              }`
        }
      >
        <div className="h-11 px-4 border-b border-[#242C24] flex items-center justify-between shrink-0">
          <h2
            className="text-xs font-semibold tracking-wide text-[#F3F6F1]"
            style={{ fontFamily: '"Plus Jakarta Sans", sans-serif' }}
          >
            {activeTab === 'template' && 'Layout Templates'}
            {activeTab === 'text' && 'Add Text'}
            {activeTab === 'photo' && 'Photos & Gallery'}
            {activeTab === 'elements' && 'Elements & Icons'}
            {activeTab === 'size' && 'Size & Guides'}
          </h2>
          <div className="flex items-center gap-2">
            {!mobileMode && onHidePanel && (
              <button
                type="button"
                onClick={onHidePanel}
                className="p-1.5 -mr-1 rounded-md text-[#98A695] hover:text-[#F3F6F1] hover:bg-[#1A1F1A] cursor-pointer"
                title="Hide left panel (Ctrl+\)"
                aria-label="Hide left panel"
              >
                <PanelLeftClose className="w-3.5 h-3.5" />
              </button>
            )}
            {mobileMode && onCloseMobile && (
              <button
                type="button"
                onClick={onCloseMobile}
                className="p-1.5 -mr-1 rounded-md text-[#98A695] hover:text-[#F3F6F1] hover:bg-[#1A1F1A] cursor-pointer"
                aria-label="Close panel"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>

        <div className="flex-1 overflow-y-auto studio-scroll no-scrollbar-x p-3.5">
          {/* TEMPLATES (2x2 Grid) */}
          {activeTab === 'template' && (
            <div className="space-y-3">
              <button
                type="button"
                onClick={onOpenSaveTemplate}
                className="w-full py-2 px-3 rounded-lg bg-[#84CC16]/15 hover:bg-[#84CC16]/25 border border-[#84CC16]/50 text-[#A3E635] text-xs font-medium flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                <BookmarkPlus className="w-4 h-4" />
                Save Slide as Template
              </button>

              <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar-x pb-0.5">
                {TEMPLATE_CATEGORIES.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setTemplateCat(cat)}
                    className={`px-2.5 py-1 text-[11px] rounded-md whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                      templateCat === cat
                        ? 'bg-[#84CC16] text-[#0A0D07] font-semibold'
                        : 'bg-[#1A1F1A] text-[#98A695] hover:text-[#F3F6F1] border border-[#242C24]'
                    }`}
                  >
                    {cat === 'Template Saya'
                      ? `My Templates${customTemplates.length > 0 ? ` (${customTemplates.length})` : ''}`
                      : cat === 'Promosi Bisnis & Katalog'
                        ? 'Business & Promo'
                        : cat === 'Quote & Storytelling'
                          ? 'Quotes'
                          : cat === 'Edukasi & Carousel'
                            ? 'Education'
                            : cat === 'Event & Pengumuman'
                              ? 'Events'
                              : cat === 'Editorial & Poster'
                                ? 'Editorial'
                                : 'All'}
                  </button>
                ))}
              </div>

              <label className="flex items-center gap-2 text-[11px] text-[#98A695] cursor-pointer py-0.5">
                <input
                  type="checkbox"
                  checked={replaceMode}
                  onChange={(e) => setReplaceMode(e.target.checked)}
                  className="accent-[#84CC16] rounded"
                />
                <span>Replace existing text & elements</span>
              </label>

              {templateCat === 'Template Saya' && !cloudConnected && (
                <div className="rounded-lg border border-[#242C24] bg-[#090B09]/70 px-3 py-2 flex items-center justify-between gap-2">
                  <span className="text-[10px] text-[#98A695]">
                    Saved locally in browser.
                  </span>
                  <button
                    type="button"
                    onClick={onSignInGoogle}
                    className="text-[10px] font-semibold text-[#A3E635] hover:underline whitespace-nowrap cursor-pointer"
                  >
                    Sign in
                  </button>
                </div>
              )}

              {cloudLoading && templateCat === 'Template Saya' ? (
                <div className="py-8 text-center text-[11px] text-[#98A695]">
                  Loading cloud templates...
                </div>
              ) : filteredTemplates.length === 0 ? (
                <div className="rounded-lg border border-dashed border-[#242C24] bg-[#090B09]/60 p-4 text-center space-y-2">
                  <p className="text-xs text-[#CBD5C8] font-medium">
                    No saved templates yet
                  </p>
                  <p className="text-[11px] text-[#637061] leading-relaxed">
                    Arrange text, shapes, and background on the active slide, then click the button above to save it for reuse.
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-2.5">
                  {filteredTemplates.map((tpl) => (
                    <TemplatePreviewCard
                      key={tpl.id}
                      template={tpl}
                      fontsMap={fontsMap}
                      onSelect={(selected) => onApplyTemplate(selected, replaceMode)}
                      onDelete={tpl.isCustom ? (t) => onDeleteCustomTemplate(t.id) : undefined}
                    />
                  ))}
                </div>
              )}
            </div>
          )}

          {/* TEXT PRESETS */}
          {activeTab === 'text' && (
            <div className="space-y-2.5">
              <p className="text-xs text-[#98A695] leading-relaxed">
                Double-click text on the canvas to edit inline, then customize fonts, curves, or 3D effects in the right panel.
              </p>
              <button
                type="button"
                onClick={() => onAddTextPreset('heading')}
                className="w-full p-3.5 rounded-lg bg-[#1A1F1A] hover:bg-[#222922] border border-[#242C24] hover:border-[#84CC16]/60 text-left transition-colors cursor-pointer"
              >
                <div
                  className="text-xl font-bold text-[#F3F6F1]"
                  style={{ fontFamily: '"Plus Jakarta Sans", sans-serif' }}
                >
                  Add a Heading
                </div>
                <div className="text-[11px] text-[#637061] mt-0.5">Plus Jakarta Sans · 72px Bold</div>
              </button>
              <button
                type="button"
                onClick={() => onAddTextPreset('subheading')}
                className="w-full p-3.5 rounded-lg bg-[#1A1F1A] hover:bg-[#222922] border border-[#242C24] hover:border-[#84CC16]/60 text-left transition-colors cursor-pointer"
              >
                <div className="text-base font-medium text-[#E3E9E0]">Add a Subheading</div>
                <div className="text-[11px] text-[#637061] mt-0.5">DM Sans · 40px Medium</div>
              </button>
              <button
                type="button"
                onClick={() => onAddTextPreset('body')}
                className="w-full p-3.5 rounded-lg bg-[#1A1F1A] hover:bg-[#222922] border border-[#242C24] hover:border-[#84CC16]/60 text-left transition-colors cursor-pointer"
              >
                <div className="text-sm text-[#CBD5C8]">Add a short body paragraph</div>
                <div className="text-[11px] text-[#637061] mt-0.5">DM Sans · 28px Regular</div>
              </button>
              <button
                type="button"
                onClick={() => onAddTextPreset('kicker')}
                className="w-full p-3.5 rounded-lg bg-[#1A1F1A] hover:bg-[#222922] border border-[#242C24] hover:border-[#84CC16]/60 text-left transition-colors cursor-pointer"
              >
                <div
                  className="text-xs tracking-widest text-[#A3E635]"
                  style={{ fontFamily: '"JetBrains Mono", monospace' }}
                >
                  EDITION · SMALL LABEL
                </div>
                <div className="text-[11px] text-[#637061] mt-1">JetBrains Mono · 22px</div>
              </button>
              <button
                type="button"
                onClick={() => onAddTextPreset('quote')}
                className="w-full p-3.5 rounded-lg bg-[#1A1F1A] hover:bg-[#222922] border border-[#242C24] hover:border-[#84CC16]/60 text-left transition-colors cursor-pointer"
              >
                <div
                  className="text-base italic text-[#F3F6F1]"
                  style={{ fontFamily: 'Georgia, serif' }}
                >
                  “Expressive editorial quote”
                </div>
                <div className="text-[11px] text-[#637061] mt-0.5">Playfair Display · 52px Italic</div>
              </button>

              {onAddTextEffectPreset && (
                <div className="pt-3 mt-1 border-t border-[#242C24] space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-xs font-medium text-[#CBD5C8] inline-flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5 text-[#A3E635]" />
                      Text Effects
                    </h3>
                    <div className="flex items-center gap-1">
                      {hasSelectedText && onOpenCreateCustomEffect && (
                        <button
                          type="button"
                          onClick={() => onOpenCreateCustomEffect(true)}
                          className="h-6 px-2 rounded-md bg-[#101310] hover:bg-[#1A1F1A] border border-[#242C24] hover:border-[#84CC16]/50 text-[10px] font-medium text-[#CBD5C8] inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
                          title="Save selected text layer as a preset"
                        >
                          <BookmarkPlus className="w-3 h-3 text-[#A3E635]" />
                          Save
                        </button>
                      )}
                      {onOpenCreateCustomEffect && (
                        <button
                          type="button"
                          onClick={() => onOpenCreateCustomEffect(false)}
                          className="h-6 px-2 rounded-md bg-[#84CC16]/15 hover:bg-[#84CC16]/25 border border-[#84CC16]/45 text-[10px] font-medium text-[#A3E635] inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
                          title="Create a new custom text effect preset"
                        >
                          <Plus className="w-3 h-3" />
                          New
                        </button>
                      )}
                    </div>
                  </div>

                  {customTextEffects.length > 0 && (
                    <div className="space-y-1.5">
                      <div className="text-[10px] text-[#7D8C7B]">Custom Effects</div>
                      <div className="grid grid-cols-2 gap-2">
                        {customTextEffects.map((preset) => {
                          const previewStyle = buildCssTextEffectStyle(
                            preset.fill,
                            preset.stroke,
                            preset.strokeWidth,
                            preset.effect3d,
                            0.34
                          );
                          return (
                            <div
                              key={preset.id}
                              className="group relative rounded-lg bg-[#101310] hover:bg-[#1A1F1A] border border-[#242C24] hover:border-[#84CC16]/60 overflow-hidden transition-colors"
                            >
                              <button
                                type="button"
                                onClick={() => onAddCustomTextEffect?.(preset)}
                                className="w-full p-2.5 flex flex-col items-center gap-1.5 cursor-pointer"
                                title={`Add "${preset.name}" text effect`}
                              >
                                <div className="h-11 w-full flex items-center justify-center rounded-md bg-[#090B09] overflow-hidden px-1">
                                  <span
                                    className="text-[15px] tracking-tight leading-none select-none truncate transition-transform group-hover:scale-105"
                                    style={{
                                      fontFamily: `"${preset.fontFamily}", sans-serif`,
                                      fontWeight: preset.fontWeight,
                                      ...previewStyle,
                                    }}
                                  >
                                    {preset.previewText || 'STYLE'}
                                  </span>
                                </div>
                                <span className="text-[10px] font-medium text-[#CBD5C8] group-hover:text-[#F3F6F1] truncate w-full text-center">
                                  {preset.name}
                                </span>
                              </button>
                              {onDeleteCustomTextEffect && (
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    onDeleteCustomTextEffect(preset.id);
                                  }}
                                  className="absolute top-1 right-1 w-5 h-5 rounded bg-[#090B09]/90 border border-[#242C24] text-[#7D8C7B] hover:text-[#FCA5A5] hover:border-[#7F1D1D]/70 hidden group-hover:flex items-center justify-center cursor-pointer"
                                  title="Delete preset"
                                  aria-label={`Delete ${preset.name}`}
                                >
                                  <X className="w-3 h-3" />
                                </button>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  <div className="space-y-1.5">
                    {customTextEffects.length > 0 && (
                      <div className="text-[10px] text-[#7D8C7B]">Built-in 3D Effects</div>
                    )}
                    <div className="grid grid-cols-2 gap-2">
                      {TEXT_EFFECT_PRESETS.map((preset) => (
                        <button
                          key={preset.id}
                          type="button"
                          onClick={() => onAddTextEffectPreset(preset.id)}
                          className="group p-2.5 rounded-lg bg-[#101310] hover:bg-[#1A1F1A] border border-[#242C24] hover:border-[#84CC16]/60 flex flex-col items-center gap-1.5 transition-colors cursor-pointer overflow-hidden"
                          title={preset.description}
                        >
                          <div className="h-11 w-full flex items-center justify-center rounded-md bg-[#090B09] overflow-hidden">
                            <span
                              className="text-[17px] font-extrabold tracking-tight leading-none select-none transition-transform group-hover:scale-105"
                              style={{
                                fontFamily: `"Plus Jakarta Sans", sans-serif`,
                                ...buildCssTextEffectStyle(
                                  preset.fill,
                                  preset.stroke,
                                  preset.strokeWidth,
                                  preset.effect3d,
                                  0.34
                                ),
                              }}
                            >
                              {preset.previewText}
                            </span>
                          </div>
                          <span className="text-[10px] font-medium text-[#CBD5C8] group-hover:text-[#F3F6F1] truncate w-full text-center">
                            {preset.name}
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* PHOTOS */}
          {activeTab === 'photo' && (
            <div className="space-y-4">
              <button
                type="button"
                onClick={onTriggerUpload}
                disabled={uploadingPhoto}
                className="w-full py-3 px-4 rounded-lg bg-[#84CC16] hover:bg-[#A3E635] disabled:opacity-60 text-[#0A0D07] text-xs font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                <Upload className="w-4 h-4" />
                {uploadingPhoto ? 'Uploading...' : 'Upload Photo from Device'}
              </button>
              <p className="text-[11px] text-[#637061] leading-relaxed">
                Supports PNG, JPG, and WebP. Photos are processed directly in your browser without uploading to a server.
              </p>

              <div className="pt-3 border-t border-[#242C24]">
                <h3 className="text-xs font-medium text-[#CBD5C8] mb-2.5">Studio Sample Photos</h3>
                <div className="grid grid-cols-2 gap-2.5">
                  {SAMPLE_PHOTOS.map((photo) => (
                    <button
                      key={photo.id}
                      type="button"
                      onClick={() => onAddSamplePhoto(photo)}
                      className="group relative rounded-lg overflow-hidden border border-[#242C24] hover:border-[#84CC16] bg-[#1A1F1A] aspect-square cursor-pointer"
                    >
                      <img
                        src={photo.src}
                        alt={photo.title}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover transition-transform duration-200 group-hover:scale-105"
                      />
                      <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 via-black/45 to-transparent p-2 text-left">
                        <div className="text-[11px] font-medium text-white truncate">
                          {photo.category}
                        </div>
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* ELEMENTS & SAVED JPG/PNG ELEMENTS */}
          {activeTab === 'elements' && (
            <div className="space-y-4">
              {/* Saved Reusable JPG/PNG Elements */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-xs font-medium text-[#F3F6F1]">Saved Elements</h3>
                  <span className="text-[10px] font-mono tabular-nums text-[#637061]">
                    {savedElements.length} items
                  </span>
                </div>

                <button
                  type="button"
                  onClick={onTriggerUploadElement}
                  disabled={uploadingElement}
                  className="w-full py-2.5 px-3 rounded-lg bg-[#84CC16] hover:bg-[#A3E635] disabled:opacity-60 text-[#0A0D07] text-xs font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer"
                >
                  <FolderPlus className="w-4 h-4" />
                  {uploadingElement ? 'Saving...' : 'Upload JPG/PNG Element'}
                </button>

                <div className="flex items-center justify-between gap-2 px-1 text-[10px]">
                  {cloudConnected ? (
                    <span className="inline-flex items-center gap-1 text-[#A3E635]">
                      <Cloud className="w-3 h-3" />
                      {cloudLoading ? 'Syncing...' : 'Synced to Google Cloud'}
                    </span>
                  ) : (
                    <>
                      <span className="inline-flex items-center gap-1 text-[#637061]">
                        <HardDrive className="w-3 h-3" />
                        Stored locally
                      </span>
                      <button
                        type="button"
                        onClick={onSignInGoogle}
                        className="font-semibold text-[#A3E635] hover:underline whitespace-nowrap cursor-pointer"
                      >
                        Sign in to sync
                      </button>
                    </>
                  )}
                </div>

                {savedElements.length === 0 ? (
                  <div className="rounded-lg border border-dashed border-[#242C24] bg-[#090B09]/60 p-3 text-[11px] text-[#637061] leading-relaxed">
                    Save logos, stickers, signatures, or transparent PNG/JPG assets to reuse on any template or slide.
                  </div>
                ) : (
                  <div className="grid grid-cols-3 gap-2">
                    {savedElements.map((el) => (
                      <div
                        key={el.id}
                        className="group relative rounded-lg overflow-hidden border border-[#242C24] hover:border-[#84CC16] transition-colors bg-[#1A1F1A]"
                      >
                        <button
                          type="button"
                          onClick={() => onAddSavedElement(el)}
                          className="w-full aspect-square p-1.5 checkerboard-bg flex items-center justify-center cursor-pointer"
                          title={`Add "${el.name}" to canvas`}
                        >
                          <img
                            src={el.src}
                            alt={el.name}
                            className="max-w-full max-h-full object-contain transition-transform duration-150 group-hover:scale-105"
                          />
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onDeleteSavedElement(el.id);
                          }}
                          className="absolute top-1 right-1 w-5 h-5 rounded bg-black/75 text-[#CBD5C8] hover:text-[#FCA5A5] hover:bg-[#2A1619] flex items-center justify-center opacity-100 lg:opacity-0 lg:group-hover:opacity-100 transition-opacity cursor-pointer"
                          title="Delete saved element"
                          aria-label={`Delete ${el.name}`}
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                        <div className="px-1.5 py-1 border-t border-[#242C24] bg-[#131713]">
                          <div className="text-[9px] text-[#98A695] truncate">{el.name}</div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Built-in Vector Shapes */}
              <div className="pt-3 border-t border-[#242C24] space-y-2.5">
                <h3 className="text-xs font-medium text-[#CBD5C8]">Basic Shapes</h3>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => onAddShape('rect')}
                    className="p-3.5 rounded-lg bg-[#1A1F1A] hover:bg-[#222922] border border-[#242C24] hover:border-[#84CC16]/60 flex flex-col items-center gap-1.5 text-xs text-[#E3E9E0] transition-colors cursor-pointer"
                  >
                    <Square className="w-5 h-5 text-[#A3E635]" />
                    <span>Rectangle</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onAddShape('circle')}
                    className="p-3.5 rounded-lg bg-[#1A1F1A] hover:bg-[#222922] border border-[#242C24] hover:border-[#84CC16]/60 flex flex-col items-center gap-1.5 text-xs text-[#E3E9E0] transition-colors cursor-pointer"
                  >
                    <Circle className="w-5 h-5 text-[#A3E635]" />
                    <span>Circle</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onAddShape('line')}
                    className="p-3.5 rounded-lg bg-[#1A1F1A] hover:bg-[#222922] border border-[#242C24] hover:border-[#84CC16]/60 flex flex-col items-center gap-1.5 text-xs text-[#E3E9E0] transition-colors cursor-pointer"
                  >
                    <Minus className="w-5 h-5 text-[#A3E635]" />
                    <span>Line</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onAddShape('arrow')}
                    className="p-3.5 rounded-lg bg-[#1A1F1A] hover:bg-[#222922] border border-[#242C24] hover:border-[#84CC16]/60 flex flex-col items-center gap-1.5 text-xs text-[#E3E9E0] transition-colors cursor-pointer"
                  >
                    <ArrowRight className="w-5 h-5 text-[#A3E635]" />
                    <span>Arrow</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onAddShape('star')}
                    className="p-3.5 rounded-lg bg-[#1A1F1A] hover:bg-[#222922] border border-[#242C24] hover:border-[#84CC16]/60 flex flex-col items-center gap-1.5 text-xs text-[#E3E9E0] transition-colors cursor-pointer"
                  >
                    <Star className="w-5 h-5 text-[#FBBF24]" />
                    <span>Star</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onAddShape('badge')}
                    className="p-3.5 rounded-lg bg-[#1A1F1A] hover:bg-[#222922] border border-[#242C24] hover:border-[#84CC16]/60 flex flex-col items-center gap-1.5 text-xs text-[#E3E9E0] transition-colors cursor-pointer"
                  >
                    <BadgeCheck className="w-5 h-5 text-[#34D399]" />
                    <span>Badge</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onAddShape('scrim')}
                    className="col-span-2 p-3 rounded-lg bg-[#1A1F1A] hover:bg-[#222922] border border-[#242C24] hover:border-[#84CC16]/60 flex items-center justify-center gap-2 text-xs text-[#E3E9E0] transition-colors cursor-pointer"
                  >
                    <RectangleHorizontal className="w-5 h-5 text-[#98A695]" />
                    <span>Dark Overlay</span>
                  </button>
                </div>
                <p className="text-[11px] text-[#637061] leading-relaxed">
                  Use <span className="text-[#CBD5C8]">Dark Overlay</span> over photos for better text contrast, or pick a photo frame (Circle, Arch, Hexagon) in the Inspector.
                </p>
              </div>

              {/* Built-in Vector Icons & Stickers */}
              {onAddVectorIcon && (
                <div className="pt-3 border-t border-[#242C24] space-y-2.5">
                  <div className="flex items-center justify-between">
                    <h3 className="text-xs font-medium text-[#CBD5C8] inline-flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5 text-[#A3E635]" />
                      Vector Icons & Stickers
                    </h3>
                    <span className="text-[10px] font-mono text-[#637061]">
                      {iconCat === 'All'
                        ? VECTOR_ICONS.length
                        : VECTOR_ICONS.filter((i) => i.category === iconCat).length}
                    </span>
                  </div>

                  <div className="flex items-center gap-1 overflow-x-auto no-scrollbar-x pb-0.5">
                    {VECTOR_ICON_CATEGORIES.map((cat) => {
                      const active = iconCat === cat;
                      return (
                        <button
                          key={cat}
                          type="button"
                          onClick={() => setIconCat(cat)}
                          className={`px-2 py-1 rounded-md text-[10px] font-medium whitespace-nowrap shrink-0 border transition-colors cursor-pointer ${
                            active
                              ? 'bg-[#84CC16]/15 border-[#84CC16] text-[#A3E635]'
                              : 'bg-[#101310] border-[#242C24] text-[#98A695] hover:text-[#F3F6F1]'
                          }`}
                        >
                          {cat}
                        </button>
                      );
                    })}
                  </div>

                  <div className="grid grid-cols-4 gap-1.5">
                    {VECTOR_ICONS.filter(
                      (icon) => iconCat === 'All' || icon.category === iconCat
                    ).map((icon) => (
                      <button
                        key={icon.id}
                        type="button"
                        onClick={() => onAddVectorIcon(icon.id)}
                        title={`Add ${icon.label}`}
                        aria-label={`Add icon ${icon.label}`}
                        className="group aspect-square rounded-lg bg-[#1A1F1A] hover:bg-[#222922] border border-[#242C24] hover:border-[#84CC16]/60 flex flex-col items-center justify-center gap-1 p-1 transition-colors cursor-pointer"
                      >
                        <svg
                          viewBox="0 0 24 24"
                          className="w-6 h-6 transition-transform group-hover:scale-110"
                          aria-hidden="true"
                        >
                          {icon.paths.map((p, idx) =>
                            p.mode === 'stroke' ? (
                              <path
                                key={idx}
                                d={p.d}
                                fill="none"
                                stroke={icon.defaultColor}
                                strokeWidth={p.strokeOnlyWidth ?? 2}
                                strokeLinecap={p.strokeLinecap ?? 'round'}
                                strokeLinejoin={p.strokeLinejoin ?? 'round'}
                              />
                            ) : (
                              <path
                                key={idx}
                                d={p.d}
                                fill={icon.defaultColor}
                                fillOpacity={p.fillOpacity}
                              />
                            )
                          )}
                        </svg>
                        <span className="text-[9px] text-[#7D8C7B] group-hover:text-[#E3E9E0] truncate w-full text-center leading-none">
                          {icon.label}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* CANVAS SIZE PRESETS */}
          {activeTab === 'size' && (
            <div className="space-y-4">
              <div className="space-y-2.5 rounded-lg bg-[#1A1F1A] border border-[#242C24] p-3">
                <label className="flex items-center justify-between gap-2 text-xs text-[#E3E9E0] cursor-pointer">
                  <span>Auto-scale layers on resize</span>
                  <input
                    type="checkbox"
                    checked={autoScaleOnResize}
                    onChange={onToggleAutoScaleOnResize}
                    className="accent-[#84CC16] cursor-pointer"
                  />
                </label>
                <label className="flex items-center justify-between gap-2 text-xs text-[#E3E9E0] cursor-pointer pt-2 border-t border-[#242C24]">
                  <span>Social media safe zones</span>
                  <input
                    type="checkbox"
                    checked={showSafeZones}
                    onChange={onToggleSafeZones}
                    className="accent-[#84CC16] cursor-pointer"
                  />
                </label>
                <label className="flex items-center justify-between gap-2 text-xs text-[#E3E9E0] cursor-pointer pt-2 border-t border-[#242C24]">
                  <span className="inline-flex items-center gap-1.5">
                    <Grid3X3 className="w-3.5 h-3.5 text-[#A3E635]" />
                    Canvas grid lines
                  </span>
                  <input
                    type="checkbox"
                    checked={showGrid}
                    onChange={onToggleGrid}
                    className="accent-[#84CC16] cursor-pointer"
                  />
                </label>
                <label className="flex items-center justify-between gap-2 text-xs text-[#E3E9E0] cursor-pointer">
                  <span>Rule of thirds (3×3)</span>
                  <input
                    type="checkbox"
                    checked={showThirds}
                    onChange={onToggleThirds}
                    className="accent-[#84CC16] cursor-pointer"
                  />
                </label>
                <label className="flex items-center justify-between gap-2 text-xs text-[#E3E9E0] cursor-pointer">
                  <span>Snap to grid while dragging</span>
                  <input
                    type="checkbox"
                    checked={snapToGrid}
                    onChange={onToggleSnapToGrid}
                    className="accent-[#84CC16] cursor-pointer"
                  />
                </label>
                <div className="pt-2 border-t border-[#242C24] space-y-1.5">
                  <div className="flex items-center justify-between text-[11px] text-[#98A695]">
                    <span>Grid spacing</span>
                    <span className="font-mono tabular-nums text-[#CBD5C8]">{gridSize} px</span>
                  </div>
                  <div className="grid grid-cols-5 gap-1">
                    {[16, 24, 40, 60, 90].map((size) => (
                      <button
                        key={size}
                        type="button"
                        onClick={() => onGridSizeChange(size)}
                        className={`h-7 rounded text-[11px] font-mono tabular-nums transition-colors cursor-pointer ${
                          gridSize === size
                            ? 'bg-[#84CC16] text-[#0A0D07] font-semibold'
                            : 'bg-[#090B09] border border-[#242C24] text-[#98A695] hover:text-[#F3F6F1]'
                        }`}
                      >
                        {size}
                      </button>
                    ))}
                  </div>
                  <p className="text-[10px] text-[#637061] leading-snug pt-0.5">
                    Hold <span className="font-mono text-[#CBD5C8]">Alt</span> while dragging to temporarily disable snapping.
                  </p>
                </div>
              </div>

              <div className="space-y-1.5">
                {SOCIAL_PRESETS.map((preset) => {
                  const active =
                    canvas.width === preset.width && canvas.height === preset.height;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => {
                        setCustomW(String(preset.width));
                        setCustomH(String(preset.height));
                        onApplyPresetSize(preset.id, preset.width, preset.height);
                      }}
                      className={`w-full px-3 py-2.5 rounded-lg border text-left flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                        active
                          ? 'bg-[#84CC16]/15 border-[#84CC16] text-[#F3F6F1]'
                          : 'bg-[#1A1F1A] border-[#242C24] hover:bg-[#222922] text-[#E3E9E0]'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-medium truncate">{preset.name}</div>
                        <div className="text-[11px] text-[#98A695] font-mono tabular-nums mt-0.5">
                          {preset.width} × {preset.height} px
                        </div>
                      </div>
                      <span className="text-[11px] font-mono tabular-nums text-[#637061] shrink-0">
                        {preset.ratioLabel}
                      </span>
                    </button>
                  );
                })}
              </div>

              <form onSubmit={handleApplyCustomSize} className="pt-3 border-t border-[#242C24] space-y-2.5">
                <h3 className="text-xs font-medium text-[#CBD5C8]">Custom Size (px)</h3>
                <div className="grid grid-cols-2 gap-2">
                  <label className="space-y-1">
                    <span className="text-[11px] text-[#637061]">Width</span>
                    <input
                      type="number"
                      min={200}
                      max={4096}
                      value={customW}
                      onChange={(e) => setCustomW(e.target.value)}
                      className="w-full h-8 px-2.5 rounded-md bg-[#090B09] border border-[#242C24] focus:border-[#84CC16] outline-none text-xs font-mono tabular-nums text-[#F3F6F1]"
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="text-[11px] text-[#637061]">Height</span>
                    <input
                      type="number"
                      min={200}
                      max={4096}
                      value={customH}
                      onChange={(e) => setCustomH(e.target.value)}
                      className="w-full h-8 px-2.5 rounded-md bg-[#090B09] border border-[#242C24] focus:border-[#84CC16] outline-none text-xs font-mono tabular-nums text-[#F3F6F1]"
                    />
                  </label>
                </div>
                <button
                  type="submit"
                  className="w-full h-8 rounded-lg bg-[#222922] hover:bg-[#2C352C] border border-[#313B31] text-xs font-medium text-[#F3F6F1] transition-colors cursor-pointer"
                >
                  Apply Size
                </button>
              </form>
            </div>
          )}

        </div>
      </div>
    </aside>
  );
};
