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
  ArrowLeft,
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
  ALargeSmall,
  Search,
  Globe,
  Wand2,
  Layers,
  Repeat2,
  Clock,
} from 'lucide-react';
import type {
  CanvasConfig,
  CanvasLayer,
  CustomTextEffectPreset,
  GoogleFontMeta,
  GraphicPreset,
  GraphicPresetCategory,
  ResizeFramePresetId,
  SavedElement,
  TemplateCategory,
  TextTemplate,
} from '../types/editor';
import { GRAPHIC_PRESET_CATEGORIES } from '../lib/graphicPresets';
import { TEXTURE_PRESETS, type TexturePreset } from '../lib/texturePresets';
import { SAMPLE_PHOTOS, SOCIAL_PRESETS, type SamplePhoto } from '../lib/presets';
import { gradientToCss } from '../lib/gradientUtils';
import { TEXT_TEMPLATES } from '../lib/templates';
import {
  VECTOR_ICONS,
  VECTOR_ICON_MAP,
  VECTOR_ICON_THEMES,
  resolveIconPathColor,
  type VectorIconCategory,
  type VectorIconThemeId,
} from '../lib/vectorIcons';
import {
  RESIZE_FRAME_PRESETS,
  type ResizeFramePreset,
} from '../lib/resizeFrame';
import {
  PATTERN_MOTIFS,
  buildPatternPreviewDataUrl,
} from '../lib/patterns';
import type { PatternMotifId } from '../types/editor';
import {
  TEXT_EFFECT_PRESETS,
  buildCssTextEffectStyle,
} from '../lib/textEffects';
import {
  FONT_PAIRINGS,
  FONT_PAIRING_CATEGORIES,
  type FontPairingCategory,
  type FontPairingItem,
} from '../lib/fontPairings';
import { loadGoogleFont } from '../lib/googleFonts';
import { TemplatePreviewCard } from './TemplatePreviewCard';

export type SidebarTab = 'template' | 'text' | 'fonts' | 'effects' | 'photo' | 'elements' | 'size';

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
  onApplyTextEffectPreset?: (presetId: string) => void;
  customTextEffects?: CustomTextEffectPreset[];
  customFontPairings?: FontPairingItem[];
  hasSelectedText?: boolean;
  selectedTextCount?: number;
  isAdmin?: boolean;
  onAddFontPairing?: (pairing: FontPairingItem) => void;
  onApplyFontPairing?: (pairing: FontPairingItem) => void;
  onOpenCreateFontPairing?: () => void;
  canSaveFontPairing?: boolean;
  onSaveFontPairingFromSelection?: () => void;
  onDeleteFontPairing?: (id: string) => void;
  onAddCustomTextEffect?: (preset: CustomTextEffectPreset) => void;
  onApplyCustomTextEffect?: (preset: CustomTextEffectPreset) => void;
  onDeleteCustomTextEffect?: (id: string) => void;
  onOpenCreateCustomEffect?: (fromSelected: boolean) => void;
  onTriggerUpload: () => void;
  onTriggerUploadElement: () => void;
  onAddSavedElement: (element: SavedElement) => void;
  onDeleteSavedElement: (id: string) => void;
  onAddSamplePhoto: (photo: SamplePhoto) => void;
  onAddShape: (type: 'rect' | 'circle' | 'line' | 'scrim' | 'arrow' | 'star' | 'badge') => void;
  onAddResizeFrame?: (presetId: ResizeFramePresetId) => void;
  onAddVectorIcon?: (iconId: string) => void;
  favoriteIconIds?: string[];
  recentIconIds?: string[];
  onToggleFavoriteIcon?: (iconId: string) => void;
  hasSelectedIcon?: boolean;
  swapIconMode?: boolean;
  onSwapIconModeChange?: (val: boolean) => void;
  onAddPattern?: (motifId: PatternMotifId) => void;
  onApplyPresetSize: (presetId: string, width: number, height: number) => void;
  graphicPresets?: GraphicPreset[];
  onApplyGraphicPreset?: (preset: GraphicPreset) => void;
  onDeleteGraphicPreset?: (id: string) => void;
  onOpenSaveGraphicPreset?: () => void;
  canSaveGraphicPreset?: boolean;
  onApplyTexturePreset?: (preset: TexturePreset) => void;
}

const RAIL_ITEMS: Array<{
  id: SidebarTab;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'template', label: 'Templates', icon: LayoutTemplate },
  { id: 'text', label: 'Text', icon: Type },
  { id: 'fonts', label: 'Fonts', icon: ALargeSmall },
  { id: 'effects', label: 'Effects', icon: Sparkles },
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
  'Social & Thumbnails',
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
  onApplyTextEffectPreset,
  customTextEffects = [],
  customFontPairings = [],
  hasSelectedText = false,
  selectedTextCount = 0,
  isAdmin = false,
  onAddFontPairing,
  onApplyFontPairing,
  onOpenCreateFontPairing,
  canSaveFontPairing = false,
  onSaveFontPairingFromSelection,
  onDeleteFontPairing,
  onAddCustomTextEffect,
  onApplyCustomTextEffect,
  onDeleteCustomTextEffect,
  onOpenCreateCustomEffect,
  onTriggerUpload,
  onTriggerUploadElement,
  onAddSavedElement,
  onDeleteSavedElement,
  onAddSamplePhoto,
  onAddShape,
  onAddResizeFrame,
  onAddVectorIcon,
  favoriteIconIds = [],
  recentIconIds = [],
  onToggleFavoriteIcon,
  hasSelectedIcon = false,
  swapIconMode = false,
  onSwapIconModeChange,
  onAddPattern,
  onApplyPresetSize,
  graphicPresets = [],
  onApplyGraphicPreset,
  onDeleteGraphicPreset,
  onOpenSaveGraphicPreset,
  canSaveGraphicPreset = false,
  onApplyTexturePreset,
}) => {
  const [templateCat, setTemplateCat] = useState<TemplateCategory>('Semua');
  const [pairingCat, setPairingCat] = useState<FontPairingCategory>('All');
  const [pairingSearch, setPairingSearch] = useState('');
  const [effectFilter, setEffectFilter] = useState<'all' | 'saved' | 'builtin'>('all');
  const [effectSearch, setEffectSearch] = useState('');
  const [selectedIconTheme, setSelectedIconTheme] = useState<
    VectorIconThemeId | 'resize-frames' | 'patterns' | null
  >(null);
  const [selectedIconSubCategory, setSelectedIconSubCategory] = useState<
    'All' | VectorIconCategory
  >('All');
  const [elementSearch, setElementSearch] = useState('');
  const [elementsSubTab, setElementsSubTab] = useState<'assets' | 'graphics' | 'textures'>('assets');
  const [graphicCat, setGraphicCat] = useState<'All' | GraphicPresetCategory>('All');
  const [replaceMode, setReplaceMode] = useState(false);
  const [customW, setCustomW] = useState(String(canvas.width));
  const [customH, setCustomH] = useState(String(canvas.height));

  React.useEffect(() => {
    setCustomW(String(canvas.width));
    setCustomH(String(canvas.height));
  }, [canvas.width, canvas.height]);

  const filteredPairings = useMemo(() => {
    const q = pairingSearch.trim().toLowerCase();
    const combined = [...customFontPairings, ...FONT_PAIRINGS];
    return combined.filter((item) => {
      if (pairingCat !== 'All' && item.category !== pairingCat) return false;
      if (!q) return true;
      return (
        item.name.toLowerCase().includes(q) ||
        item.headingFont.toLowerCase().includes(q) ||
        item.bodyFont.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q)
      );
    });
  }, [customFontPairings, pairingCat, pairingSearch]);

  const filteredCustomEffects = useMemo(() => {
    const q = effectSearch.trim().toLowerCase();
    return customTextEffects.filter((preset) => {
      if (!q) return true;
      return (
        preset.name.toLowerCase().includes(q) ||
        preset.fontFamily.toLowerCase().includes(q) ||
        (preset.previewText || '').toLowerCase().includes(q)
      );
    });
  }, [customTextEffects, effectSearch]);

  const filteredBuiltinEffects = useMemo(() => {
    const q = effectSearch.trim().toLowerCase();
    return TEXT_EFFECT_PRESETS.filter((preset) => {
      if (!q) return true;
      return (
        preset.name.toLowerCase().includes(q) ||
        preset.description.toLowerCase().includes(q) ||
        (preset.fontFamily || '').toLowerCase().includes(q)
      );
    });
  }, [effectSearch]);

  // Preload live Google Fonts for visible pairing cards whenever the Fonts tab is open
  React.useEffect(() => {
    if (activeTab !== 'fonts') return;
    filteredPairings.forEach((pair) => {
      const headingMeta = fontsMap.get(pair.headingFont);
      loadGoogleFont(
        pair.headingFont,
        headingMeta
          ? { weights: headingMeta.weights, hasItalic: Boolean(headingMeta.hasItalic || pair.headingItalic) }
          : pair.headingItalic
            ? { weights: [400, 600, 700], hasItalic: true }
            : undefined
      );
      loadGoogleFont(pair.bodyFont, fontsMap.get(pair.bodyFont));
    });
  }, [activeTab, filteredPairings, fontsMap]);

  // Preload fonts used by saved custom text effects when Effects tab is open
  React.useEffect(() => {
    if (activeTab !== 'effects') return;
    filteredCustomEffects.forEach((preset) => {
      if (preset.fontFamily) {
        loadGoogleFont(preset.fontFamily, fontsMap.get(preset.fontFamily));
      }
    });
  }, [activeTab, filteredCustomEffects, fontsMap]);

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
            {activeTab === 'fonts' && 'Font Pairings'}
            {activeTab === 'effects' && 'Text Effects'}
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
                                : cat === 'Social & Thumbnails'
                                  ? 'Social & Thumbnails'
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
                  {filteredTemplates.map((tpl) => {
                    const canDelete = Boolean(tpl.isCustom && (!tpl.isGlobal || isAdmin));
                    return (
                      <TemplatePreviewCard
                        key={tpl.id}
                        template={tpl}
                        fontsMap={fontsMap}
                        onSelect={(selected) => onApplyTemplate(selected, replaceMode)}
                        onDelete={canDelete ? (t) => onDeleteCustomTemplate(t.id) : undefined}
                      />
                    );
                  })}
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

              <div className="pt-3 mt-1 border-t border-[#242C24]">
                <button
                  type="button"
                  onClick={() => onTabChange('effects')}
                  className="w-full py-2.5 px-3 rounded-lg bg-[#101310] hover:bg-[#1A1F1A] border border-[#242C24] hover:border-[#84CC16]/55 flex items-center justify-between gap-2 text-xs text-[#E3E9E0] transition-colors cursor-pointer"
                >
                  <span className="inline-flex items-center gap-2 font-medium">
                    <Sparkles className="w-3.5 h-3.5 text-[#A3E635]" />
                    Browse Text Effects
                    {customTextEffects.length > 0 && (
                      <span className="text-[10px] font-mono tabular-nums text-[#7D8C7B]">
                        ({customTextEffects.length})
                      </span>
                    )}
                  </span>
                  <ArrowRight className="w-3.5 h-3.5 text-[#7D8C7B]" />
                </button>
              </div>
            </div>
          )}

          {/* FONT PAIRINGS */}
          {activeTab === 'fonts' && (
            <div className="space-y-3">
              {(onOpenCreateFontPairing || onSaveFontPairingFromSelection) && (
                <div className="flex items-center gap-1.5">
                  {onOpenCreateFontPairing && (
                    <button
                      type="button"
                      onClick={onOpenCreateFontPairing}
                      className="flex-1 h-8 px-2.5 rounded-lg bg-[#84CC16]/15 hover:bg-[#84CC16]/25 border border-[#84CC16]/50 text-[#A3E635] text-[11px] font-semibold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      New Pairing
                    </button>
                  )}
                  {onSaveFontPairingFromSelection && (
                    <button
                      type="button"
                      onClick={onSaveFontPairingFromSelection}
                      disabled={!canSaveFontPairing}
                      title={
                        canSaveFontPairing
                          ? 'Save Font Pairing from the 2 selected text layers'
                          : 'Select exactly 2 text layers to save a pairing'
                      }
                      className="flex-1 h-8 px-2.5 rounded-lg bg-[#1A1F1A] hover:bg-[#222922] disabled:opacity-40 disabled:cursor-not-allowed border border-[#242C24] hover:border-[#84CC16]/50 text-[#E3E9E0] text-[11px] font-medium inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
                    >
                      <BookmarkPlus className="w-3.5 h-3.5 text-[#A3E635]" />
                      Save Selection
                    </button>
                  )}
                </div>
              )}

              <div className="relative">
                <Search className="w-3.5 h-3.5 text-[#637061] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={pairingSearch}
                  onChange={(e) => setPairingSearch(e.target.value)}
                  placeholder="Search pairing or font..."
                  className="w-full h-8 pl-8 pr-7 rounded-lg bg-[#090B09] border border-[#242C24] focus:border-[#84CC16] focus:outline-none text-xs text-[#F3F6F1] placeholder:text-[#637061]"
                />
                {pairingSearch && (
                  <button
                    type="button"
                    onClick={() => setPairingSearch('')}
                    className="absolute right-2 top-1/2 -translate-y-1/2 text-[#637061] hover:text-[#F3F6F1] cursor-pointer"
                    aria-label="Clear font search"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              <div className="flex items-center gap-1 overflow-x-auto no-scrollbar-x pb-0.5">
                {FONT_PAIRING_CATEGORIES.map((cat) => {
                  const active = pairingCat === cat;
                  return (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setPairingCat(cat)}
                      className={`px-2.5 py-1 text-[11px] rounded-md whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                        active
                          ? 'bg-[#84CC16] text-[#0A0D07] font-semibold'
                          : 'bg-[#1A1F1A] text-[#98A695] hover:text-[#F3F6F1] border border-[#242C24]'
                      }`}
                    >
                      {cat}
                    </button>
                  );
                })}
              </div>

              <p className="text-[11px] text-[#7D8C7B] leading-snug">
                {selectedTextCount > 0
                  ? `${selectedTextCount} text layer${selectedTextCount > 1 ? 's' : ''} selected — apply fonts or insert a new pair.`
                  : 'Click a card to add a paired heading & body block to the canvas.'}
              </p>

              {filteredPairings.length === 0 ? (
                <div className="rounded-lg border border-dashed border-[#242C24] bg-[#090B09]/60 p-4 text-center space-y-2">
                  <p className="text-xs text-[#CBD5C8] font-medium">No pairings found</p>
                  <button
                    type="button"
                    onClick={() => {
                      setPairingSearch('');
                      setPairingCat('All');
                    }}
                    className="h-7 px-3 rounded-md bg-[#1A1F1A] hover:bg-[#222922] border border-[#242C24] text-[11px] text-[#A3E635] cursor-pointer"
                  >
                    Clear Filter
                  </button>
                </div>
              ) : (
                <div className="space-y-2.5">
                  {filteredPairings.map((pair) => {
                    const canDelete = Boolean(
                      pair.isCustom && onDeleteFontPairing && (!pair.isGlobal || isAdmin)
                    );
                    return (
                      <div
                        key={pair.id}
                        className="group relative rounded-lg bg-[#101310] hover:bg-[#1A1F1A] border border-[#242C24] hover:border-[#84CC16]/55 transition-colors overflow-hidden"
                      >
                        {canDelete && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onDeleteFontPairing?.(pair.id);
                            }}
                            className="absolute top-2 right-2 z-10 w-5 h-5 rounded bg-[#090B09]/90 border border-[#242C24] text-[#7D8C7B] hover:text-[#FCA5A5] hover:border-[#7F1D1D]/70 opacity-100 lg:opacity-0 lg:group-hover:opacity-100 flex items-center justify-center cursor-pointer transition-opacity"
                            title="Delete font pairing"
                            aria-label={`Delete ${pair.name}`}
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => onAddFontPairing?.(pair)}
                          className="w-full p-3 text-left space-y-1.5 cursor-pointer"
                          title={`Add "${pair.name}" heading & body pair`}
                        >
                          <div className={`flex items-center justify-between gap-2 ${canDelete ? 'pr-6' : ''}`}>
                            <span className="inline-flex items-center gap-1 min-w-0 text-[10px] font-medium text-[#A3E635] tracking-wide">
                              {pair.isGlobal && (
                                <Globe
                                  className="w-2.5 h-2.5 shrink-0 text-[#A3E635]"
                                  aria-label="Official published pairing"
                                />
                              )}
                              <span className="truncate">{pair.name}</span>
                            </span>
                            <span className="text-[9px] text-[#637061] shrink-0">
                              {pair.isGlobal ? 'Official' : pair.category}
                            </span>
                          </div>
                          <div
                            className="text-[20px] text-[#F3F6F1] leading-tight truncate"
                            style={{
                              fontFamily: `"${pair.headingFont}", sans-serif`,
                              fontWeight: pair.headingWeight,
                              fontStyle: pair.headingItalic ? 'italic' : 'normal',
                              letterSpacing: pair.headingLetterSpacing
                                ? `${pair.headingLetterSpacing * 0.35}px`
                                : undefined,
                              textTransform: pair.headingTransform || 'none',
                            }}
                          >
                            {pair.headingSample}
                          </div>
                          <div
                            className="text-[11px] text-[#98A695] leading-snug line-clamp-2"
                            style={{
                              fontFamily: `"${pair.bodyFont}", sans-serif`,
                              fontWeight: pair.bodyWeight,
                            }}
                          >
                            {pair.bodySample}
                          </div>
                          <div className="text-[9.5px] font-mono text-[#637061] truncate pt-0.5">
                            {pair.headingFont} + {pair.bodyFont}
                          </div>
                        </button>

                        <div className="px-2.5 pb-2.5 pt-1.5 border-t border-[#242C24]/70 flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => onAddFontPairing?.(pair)}
                            className="flex-1 h-7 rounded-md bg-[#84CC16]/15 hover:bg-[#84CC16]/25 border border-[#84CC16]/45 text-[10px] font-semibold text-[#A3E635] inline-flex items-center justify-center gap-1 transition-colors cursor-pointer"
                          >
                            <Plus className="w-3 h-3" />
                            Add Pair
                          </button>
                          <button
                            type="button"
                            onClick={() => onApplyFontPairing?.(pair)}
                            disabled={selectedTextCount === 0}
                            title={
                              selectedTextCount === 0
                                ? 'Select a text layer first to apply'
                                : selectedTextCount === 1
                                  ? `Apply ${pair.headingFont} to selected text`
                                  : `Apply ${pair.headingFont} to heading & ${pair.bodyFont} to body`
                            }
                            className="flex-1 h-7 rounded-md bg-[#1A1F1A] hover:bg-[#222922] disabled:opacity-40 disabled:cursor-not-allowed border border-[#242C24] hover:border-[#84CC16]/50 text-[10px] font-medium text-[#E3E9E0] inline-flex items-center justify-center gap-1 transition-colors cursor-pointer"
                          >
                            <Wand2 className="w-3 h-3 text-[#A3E635]" />
                            Apply
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* TEXT EFFECTS (DEDICATED TAB) */}
          {activeTab === 'effects' && (
            <div className="space-y-3">
              <div className="flex items-center gap-1.5">
                {onOpenCreateCustomEffect && (
                  <button
                    type="button"
                    onClick={() => onOpenCreateCustomEffect(false)}
                    className="flex-1 h-8 px-2.5 rounded-lg bg-[#84CC16]/15 hover:bg-[#84CC16]/25 border border-[#84CC16]/50 text-[#A3E635] text-[11px] font-semibold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    New Effect
                  </button>
                )}
                {onOpenCreateCustomEffect && (
                  <button
                    type="button"
                    onClick={() => onOpenCreateCustomEffect(true)}
                    disabled={!hasSelectedText && selectedTextCount === 0}
                    className="flex-1 h-8 px-2.5 rounded-lg bg-[#1A1F1A] hover:bg-[#222922] disabled:opacity-40 disabled:cursor-not-allowed border border-[#242C24] hover:border-[#84CC16]/50 text-[#E3E9E0] text-[11px] font-medium inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
                    title={
                      hasSelectedText || selectedTextCount > 0
                        ? 'Save effects from the selected text layer'
                        : 'Select a text layer first'
                    }
                  >
                    <BookmarkPlus className="w-3.5 h-3.5 text-[#A3E635]" />
                    Save Selected
                  </button>
                )}
              </div>

              <div className="relative">
                <Search className="w-3.5 h-3.5 text-[#637061] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={effectSearch}
                  onChange={(e) => setEffectSearch(e.target.value)}
                  placeholder="Search effects..."
                  className="w-full h-8 pl-8 pr-7 rounded-lg bg-[#090B09] border border-[#242C24] focus:border-[#84CC16] focus:outline-none text-xs text-[#F3F6F1] placeholder:text-[#637061]"
                />
                {effectSearch && (
                  <button
                    type="button"
                    onClick={() => setEffectSearch('')}
                    className="absolute right-2 top-1/2 -translate-y-1/2 text-[#637061] hover:text-[#F3F6F1] cursor-pointer"
                    aria-label="Clear effect search"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              <div className="flex items-center gap-1">
                {(['all', 'saved', 'builtin'] as const).map((tab) => {
                  const active = effectFilter === tab;
                  const label =
                    tab === 'all'
                      ? 'All'
                      : tab === 'saved'
                        ? `Saved${customTextEffects.length > 0 ? ` (${customTextEffects.length})` : ''}`
                        : 'Built-in';
                  return (
                    <button
                      key={tab}
                      type="button"
                      onClick={() => setEffectFilter(tab)}
                      className={`flex-1 py-1 text-[11px] rounded-md whitespace-nowrap transition-colors cursor-pointer ${
                        active
                          ? 'bg-[#84CC16] text-[#0A0D07] font-semibold'
                          : 'bg-[#1A1F1A] text-[#98A695] hover:text-[#F3F6F1] border border-[#242C24]'
                      }`}
                    >
                      {label}
                    </button>
                  );
                })}
              </div>

              <p className="text-[11px] text-[#7D8C7B] leading-snug">
                {selectedTextCount > 0
                  ? `${selectedTextCount} text layer${selectedTextCount > 1 ? 's' : ''} selected — apply an effect or add styled text.`
                  : 'Add a styled text layer, or select text to apply an effect stack.'}
              </p>

              {/* Saved / Custom Effects */}
              {(effectFilter === 'all' || effectFilter === 'saved') && (
                <div className="space-y-2">
                  {effectFilter === 'all' && filteredCustomEffects.length > 0 && (
                    <div className="flex items-center justify-between text-[10px] text-[#7D8C7B]">
                      <span>Saved Effects</span>
                      <span className="font-mono tabular-nums">{filteredCustomEffects.length}</span>
                    </div>
                  )}

                  {filteredCustomEffects.length === 0 ? (
                    effectFilter === 'saved' && (
                      <div className="rounded-lg border border-dashed border-[#242C24] bg-[#090B09]/60 p-4 text-center space-y-2">
                        <p className="text-xs text-[#CBD5C8] font-medium">
                          {effectSearch ? 'No saved effects match' : 'No saved effects yet'}
                        </p>
                        <p className="text-[11px] text-[#637061] leading-relaxed">
                          Style any text with blur, grain, outline, 3D, or shadow, then click Save Selected to reuse it.
                        </p>
                      </div>
                    )
                  ) : (
                    <div className="grid grid-cols-2 gap-2">
                      {filteredCustomEffects.map((preset) => {
                        const canDelete = Boolean(
                          onDeleteCustomTextEffect && (!preset.isGlobal || isAdmin)
                        );
                        const previewStyle = buildCssTextEffectStyle(
                          preset.fill,
                          preset.stroke,
                          preset.strokeWidth,
                          preset.effect3d,
                          0.34
                        );
                        const hasBlur = Boolean(
                          preset.blurConfig &&
                            ((preset.blurConfig.stack &&
                              preset.blurConfig.stack.some(
                                (s) => s.enabled && (s.amount > 0 || s.pins.some((p) => p.blur > 0))
                              )) ||
                              (preset.blurConfig.mode !== 'none' &&
                                ((preset.blurConfig.amount ?? 0) > 0 ||
                                  preset.blurConfig.pins.some((p) => p.blur > 0))))
                        );
                        const hasGrain = Boolean(preset.grainEffect?.enabled && (preset.grainEffect.intensity ?? 0) > 0);
                        const hasGrad = Boolean(preset.fillGradient?.enabled);
                        const cssBlurPx = hasBlur
                          ? Math.min(
                              2.5,
                              Math.max(
                                0.5,
                                (preset.blurConfig?.stack?.find((s) => s.enabled)?.amount ||
                                  (preset.blurConfig?.mode !== 'none' ? preset.blurConfig?.amount ?? 0 : 0) ||
                                  0) * 0.08
                              )
                            )
                          : 0;
                        return (
                          <div
                            key={preset.id}
                            className="group relative rounded-lg bg-[#101310] hover:bg-[#1A1F1A] border border-[#242C24] hover:border-[#84CC16]/60 overflow-hidden transition-colors flex flex-col"
                          >
                            <button
                              type="button"
                              onClick={() => onAddCustomTextEffect?.(preset)}
                              className="w-full p-2 pb-1.5 flex flex-col items-center gap-1 cursor-pointer"
                              title={`Add "${preset.name}" text effect`}
                            >
                              <div className="relative h-12 w-full flex items-center justify-center rounded-md bg-[#090B09] overflow-hidden px-1">
                                {preset.isGlobal && (
                                  <span
                                    className="absolute top-1 left-1 inline-flex items-center text-[#A3E635] bg-[#090B09]/85 p-0.5 rounded"
                                    title="Official published effect"
                                  >
                                    <Globe className="w-2.5 h-2.5" />
                                  </span>
                                )}
                                <span
                                  className="text-[15px] tracking-tight leading-none select-none truncate transition-transform group-hover:scale-105"
                                  style={{
                                    fontFamily: `"${preset.fontFamily}", sans-serif`,
                                    fontWeight: preset.fontWeight,
                                    ...previewStyle,
                                    ...(hasGrad && preset.fillGradient
                                      ? {
                                          backgroundImage: gradientToCss(preset.fillGradient),
                                          WebkitBackgroundClip: 'text',
                                          color: 'transparent',
                                          WebkitTextFillColor: 'transparent',
                                        }
                                      : {}),
                                    ...(cssBlurPx > 0 ? { filter: `blur(${cssBlurPx}px)` } : {}),
                                  }}
                                >
                                  {preset.previewText || 'STYLE'}
                                </span>
                              </div>
                              <span className="text-[10px] font-medium text-[#CBD5C8] group-hover:text-[#F3F6F1] truncate w-full text-center">
                                {preset.name}
                              </span>
                              {(hasBlur || hasGrain || hasGrad) && (
                                <span className="text-[8.5px] font-mono text-[#637061] truncate w-full text-center">
                                  {[hasBlur && 'Blur', hasGrain && 'Grain', hasGrad && 'Grad']
                                    .filter(Boolean)
                                    .join(' · ')}
                                </span>
                              )}
                            </button>
                            <div className="px-1.5 pb-1.5 pt-1 border-t border-[#242C24]/70 flex items-center gap-1 mt-auto">
                              <button
                                type="button"
                                onClick={() => onAddCustomTextEffect?.(preset)}
                                className="flex-1 h-6 rounded bg-[#84CC16]/15 hover:bg-[#84CC16]/25 border border-[#84CC16]/45 text-[9.5px] font-semibold text-[#A3E635] cursor-pointer transition-colors"
                              >
                                Add
                              </button>
                              <button
                                type="button"
                                onClick={() => onApplyCustomTextEffect?.(preset)}
                                disabled={selectedTextCount === 0}
                                title={
                                  selectedTextCount === 0
                                    ? 'Select a text layer first to apply'
                                    : `Apply "${preset.name}" to selected text`
                                }
                                className="flex-1 h-6 rounded bg-[#1A1F1A] hover:bg-[#222922] disabled:opacity-40 disabled:cursor-not-allowed border border-[#242C24] hover:border-[#84CC16]/50 text-[9.5px] font-medium text-[#E3E9E0] cursor-pointer transition-colors"
                              >
                                Apply
                              </button>
                            </div>
                            {canDelete && (
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  onDeleteCustomTextEffect?.(preset.id);
                                }}
                                className="absolute top-1 right-1 w-5 h-5 rounded bg-[#090B09]/90 border border-[#242C24] text-[#7D8C7B] hover:text-[#FCA5A5] hover:border-[#7F1D1D]/70 opacity-100 lg:opacity-0 lg:group-hover:opacity-100 flex items-center justify-center cursor-pointer transition-opacity"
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
                  )}
                </div>
              )}

              {/* Built-in 3D Effects */}
              {(effectFilter === 'all' || effectFilter === 'builtin') && (
                <div className="space-y-2">
                  {effectFilter === 'all' && filteredBuiltinEffects.length > 0 && (
                    <div className="flex items-center justify-between text-[10px] text-[#7D8C7B] pt-1">
                      <span>Built-in 3D Effects</span>
                      <span className="font-mono tabular-nums">{filteredBuiltinEffects.length}</span>
                    </div>
                  )}
                  {filteredBuiltinEffects.length === 0 ? (
                    <div className="rounded-lg border border-dashed border-[#242C24] bg-[#090B09]/60 p-4 text-center space-y-2">
                      <p className="text-xs text-[#CBD5C8] font-medium">No effects found</p>
                      <button
                        type="button"
                        onClick={() => {
                          setEffectSearch('');
                          setEffectFilter('all');
                        }}
                        className="h-7 px-3 rounded-md bg-[#1A1F1A] hover:bg-[#222922] border border-[#242C24] text-[11px] text-[#A3E635] cursor-pointer"
                      >
                        Clear Filter
                      </button>
                    </div>
                  ) : (
                    <div className="grid grid-cols-2 gap-2">
                      {filteredBuiltinEffects.map((preset) => (
                        <div
                          key={preset.id}
                          className="group rounded-lg bg-[#101310] hover:bg-[#1A1F1A] border border-[#242C24] hover:border-[#84CC16]/60 overflow-hidden transition-colors flex flex-col"
                        >
                          <button
                            type="button"
                            onClick={() => onAddTextEffectPreset?.(preset.id)}
                            className="w-full p-2 pb-1.5 flex flex-col items-center gap-1 cursor-pointer"
                            title={preset.description}
                          >
                            <div className="h-12 w-full flex items-center justify-center rounded-md bg-[#090B09] overflow-hidden">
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
                          <div className="px-1.5 pb-1.5 pt-1 border-t border-[#242C24]/70 flex items-center gap-1 mt-auto">
                            <button
                              type="button"
                              onClick={() => onAddTextEffectPreset?.(preset.id)}
                              className="flex-1 h-6 rounded bg-[#84CC16]/15 hover:bg-[#84CC16]/25 border border-[#84CC16]/45 text-[9.5px] font-semibold text-[#A3E635] cursor-pointer transition-colors"
                            >
                              Add
                            </button>
                            <button
                              type="button"
                              onClick={() => onApplyTextEffectPreset?.(preset.id)}
                              disabled={selectedTextCount === 0}
                              title={
                                selectedTextCount === 0
                                  ? 'Select a text layer first to apply'
                                  : `Apply "${preset.name}" to selected text`
                              }
                              className="flex-1 h-6 rounded bg-[#1A1F1A] hover:bg-[#222922] disabled:opacity-40 disabled:cursor-not-allowed border border-[#242C24] hover:border-[#84CC16]/50 text-[9.5px] font-medium text-[#E3E9E0] cursor-pointer transition-colors"
                            >
                              Apply
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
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

          {/* ELEMENTS, GRAPHIC PRESETS & TEXTURE PRESETS */}
          {activeTab === 'elements' && (
            <div className="space-y-4">
              {/* Sub-tab switcher */}
              <div className="grid grid-cols-3 gap-1 p-0.5 rounded-lg bg-[#090B09] border border-[#242C24]">
                {(
                  [
                    ['assets', 'Assets'],
                    ['graphics', 'Graphics'],
                    ['textures', 'Textures'],
                  ] as const
                ).map(([id, label]) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setElementsSubTab(id)}
                    className={`h-7 rounded-md text-[11px] font-medium transition-colors cursor-pointer ${
                      elementsSubTab === id
                        ? 'bg-[#84CC16] text-[#0A0D07] font-semibold'
                        : 'text-[#98A695] hover:text-[#F3F6F1]'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>

              {elementsSubTab === 'graphics' && (
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-xs font-medium text-[#F3F6F1]">Graphic Presets</h3>
                    <span className="text-[10px] font-mono tabular-nums text-[#637061]">
                      {graphicPresets.length} saved
                    </span>
                  </div>

                  {onOpenSaveGraphicPreset && (
                    <button
                      type="button"
                      onClick={onOpenSaveGraphicPreset}
                      disabled={!canSaveGraphicPreset}
                      className="w-full py-2.5 px-3 rounded-lg bg-[#84CC16] hover:bg-[#A3E635] disabled:opacity-45 disabled:hover:bg-[#84CC16] text-[#0A0D07] text-xs font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:cursor-not-allowed"
                    >
                      <BookmarkPlus className="w-4 h-4" />
                      Save Selected as Graphic
                    </button>
                  )}

                  {!canSaveGraphicPreset && (
                    <p className="text-[10.5px] text-[#637061] leading-snug">
                      Select one or more elements and text layers on the canvas to bundle them as a reusable preset.
                    </p>
                  )}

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

                  <div className="flex items-center gap-1 overflow-x-auto no-scrollbar-x pb-0.5">
                    {(['All', ...GRAPHIC_PRESET_CATEGORIES] as const).map((cat) => {
                      const active = graphicCat === cat;
                      return (
                        <button
                          key={cat}
                          type="button"
                          onClick={() => setGraphicCat(cat)}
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

                  {(() => {
                    const filtered = graphicPresets.filter(
                      (p) => graphicCat === 'All' || p.category === graphicCat
                    );
                    if (filtered.length === 0) {
                      return (
                        <div className="rounded-lg border border-dashed border-[#242C24] bg-[#090B09]/60 p-4 text-[11px] text-[#637061] leading-relaxed text-center">
                          {graphicPresets.length === 0
                            ? 'No graphic presets yet. Combine shapes, badges, or icons with text and click Save Selected as Graphic.'
                            : 'No graphic presets in this category.'}
                        </div>
                      );
                    }
                    return (
                      <div className="grid grid-cols-2 gap-2">
                        {filtered.map((preset) => (
                          <div
                            key={preset.id}
                            className="group relative rounded-lg overflow-hidden border border-[#242C24] hover:border-[#84CC16] transition-colors bg-[#1A1F1A]"
                          >
                            <button
                              type="button"
                              onClick={() => onApplyGraphicPreset?.(preset)}
                              className="w-full text-left cursor-pointer"
                              title={`Insert "${preset.name}" onto canvas`}
                            >
                              <div
                                className="h-20 px-2 flex flex-col items-center justify-center relative overflow-hidden"
                                style={{ background: preset.previewBg || '#131713' }}
                              >
                                <div
                                  className="w-8 h-1 rounded-full mb-1.5"
                                  style={{ background: preset.previewAccent || '#84CC16' }}
                                />
                                <span className="text-[11px] font-semibold text-white text-center leading-tight line-clamp-2 drop-shadow-[0_1px_2px_rgba(0,0,0,0.85)]">
                                  {preset.previewText || `${preset.layerCount} Layers`}
                                </span>
                                <span className="absolute bottom-1 left-1.5 px-1.5 py-0.5 rounded bg-black/65 text-[9px] font-mono tabular-nums text-[#E3E9E0] inline-flex items-center gap-0.5">
                                  <Layers className="w-2.5 h-2.5 text-[#A3E635]" />
                                  {preset.layerCount}
                                </span>
                                {preset.source === 'cloud' && (
                                  <span
                                    className="absolute top-1 left-1 w-4 h-4 rounded bg-black/70 text-[#A3E635] flex items-center justify-center"
                                    title="Synced to cloud"
                                  >
                                    <Cloud className="w-2.5 h-2.5" />
                                  </span>
                                )}
                              </div>
                              <div className="px-2 py-1.5 border-t border-[#242C24] bg-[#131713]">
                                <div className="text-[11px] font-medium text-[#E3E9E0] truncate">
                                  {preset.name}
                                </div>
                                <div className="text-[9px] font-mono tabular-nums text-[#637061] flex items-center justify-between mt-0.5">
                                  <span>{preset.category}</span>
                                  <span>
                                    {preset.width}×{preset.height}
                                  </span>
                                </div>
                              </div>
                            </button>
                            {onDeleteGraphicPreset && (
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  onDeleteGraphicPreset(preset.id);
                                }}
                                className="absolute top-1 right-1 w-5 h-5 rounded bg-black/75 text-[#CBD5C8] hover:text-[#FCA5A5] hover:bg-[#2A1619] flex items-center justify-center opacity-100 lg:opacity-0 lg:group-hover:opacity-100 transition-opacity cursor-pointer"
                                title="Delete graphic preset"
                                aria-label={`Delete ${preset.name}`}
                              >
                                <Trash2 className="w-3 h-3" />
                              </button>
                            )}
                          </div>
                        ))}
                      </div>
                    );
                  })()}
                </div>
              )}

              {elementsSubTab === 'textures' && (
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-xs font-medium text-[#F3F6F1]">Texture Presets</h3>
                    <span className="text-[10px] font-mono tabular-nums text-[#637061]">
                      {TEXTURE_PRESETS.length} overlays
                    </span>
                  </div>
                  <p className="text-[11px] text-[#637061] leading-relaxed">
                    Click a texture to insert a full-canvas overlay layer above your design with pre-tuned blend mode and opacity.
                  </p>
                  <div className="grid grid-cols-2 gap-2">
                    {TEXTURE_PRESETS.map((preset) => (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => onApplyTexturePreset?.(preset)}
                        className="group text-left rounded-lg overflow-hidden border border-[#242C24] hover:border-[#84CC16] transition-colors bg-[#1A1F1A] cursor-pointer"
                        title={`Add ${preset.name} overlay (${preset.blendMode}, ${Math.round(preset.opacity * 100)}%)`}
                      >
                        <div
                          className="h-20 relative overflow-hidden"
                          style={{ background: preset.previewBg }}
                        >
                          <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent" />
                          <span className="absolute top-1.5 right-1.5 px-1.5 py-0.5 rounded bg-black/75 border border-white/10 text-[8.5px] font-mono uppercase tracking-wide text-[#A3E635]">
                            {preset.blendMode === 'source-over' ? 'NORMAL' : preset.blendMode}
                          </span>
                          <span className="absolute bottom-1.5 left-1.5 text-[9px] font-mono tabular-nums text-white/85 bg-black/60 px-1 py-0.5 rounded">
                            {Math.round(preset.opacity * 100)}%
                          </span>
                        </div>
                        <div className="px-2 py-1.5 border-t border-[#242C24] bg-[#131713]">
                          <div className="text-[11px] font-medium text-[#E3E9E0] truncate group-hover:text-[#A3E635] transition-colors">
                            {preset.name}
                          </div>
                          <div className="text-[9.5px] text-[#637061] truncate mt-0.5">
                            {preset.description}
                          </div>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {elementsSubTab === 'assets' && (
                <>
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
                    {savedElements.map((el) => {
                      const canDelete = !el.isGlobal || isAdmin;
                      return (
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
                          {el.isGlobal && (
                            <span
                              className="absolute top-1 left-1 w-4 h-4 rounded bg-black/75 text-[#A3E635] flex items-center justify-center pointer-events-none"
                              title="Official published element"
                            >
                              <Globe className="w-2.5 h-2.5" />
                            </span>
                          )}
                          {canDelete && (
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
                          )}
                          <div className="px-1.5 py-1 border-t border-[#242C24] bg-[#131713]">
                            <div className="text-[9px] text-[#98A695] truncate">
                              {el.isGlobal ? `Official · ${el.name}` : el.name}
                            </div>
                          </div>
                        </div>
                      );
                    })}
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

              {/* Built-in Vector Icons, Stickers & Resize Frames (7 Grouped Theme Cards) */}
              {(onAddVectorIcon || onAddResizeFrame) && (
                <div className="pt-3 border-t border-[#242C24] space-y-2.5">
                  {(() => {
                    const renderResizeFrameSvg = (
                      preset: ResizeFramePreset,
                      isMini = false
                    ) => {
                      const cfg = preset.config;
                      const maxW = isMini ? 74 : 68;
                      const maxH = isMini ? 42 : 44;
                      const ratio = preset.widthRatio / Math.max(0.05, preset.heightRatio);
                      let fw = maxW;
                      let fh = fw / ratio;
                      if (fh > maxH) {
                        fh = maxH;
                        fw = fh * ratio;
                      }
                      if (cfg.handleShape === 'selection-bar') {
                        fw = isMini ? 80 : 74;
                        fh = isMini ? 18 : 20;
                      }
                      const fx = (112 - fw) / 2;
                      const fy = (64 - fh) / 2;
                      const hs = isMini ? 7.5 : 6.5;
                      const dash =
                        preset.strokeStyle === 'dashed'
                          ? '4.5 3.5'
                          : preset.strokeStyle === 'dotted'
                            ? '0.1 4'
                            : undefined;
                      const hFill = cfg.handleFill === 'hollow' ? '#FFFFFF' : cfg.handleColor;
                      const hStroke = cfg.handleFill === 'hollow' ? preset.stroke : undefined;
                      const hStrokeW = cfg.handleFill === 'hollow' ? 1.5 : undefined;
                      const corners: Array<[number, number]> = [
                        [fx, fy],
                        [fx + fw, fy],
                        [fx + fw, fy + fh],
                        [fx, fy + fh],
                      ];
                      const mids: Array<[number, number]> = [
                        [fx + fw / 2, fy],
                        [fx + fw / 2, fy + fh],
                        [fx, fy + fh / 2],
                        [fx + fw, fy + fh / 2],
                      ];
                      return (
                        <svg
                          viewBox="0 0 112 64"
                          className={`w-full h-full transition-transform duration-150 ${
                            isMini ? '' : 'group-hover:scale-[1.04]'
                          }`}
                          aria-hidden="true"
                        >
                          {cfg.fillColor && cfg.fillColor !== 'transparent' && (cfg.fillOpacity ?? 0) > 0 && (
                            <rect
                              x={fx}
                              y={fy}
                              width={fw}
                              height={fh}
                              rx={preset.cornerRadius}
                              fill={cfg.fillColor}
                              fillOpacity={cfg.fillOpacity}
                            />
                          )}
                          {cfg.handleShape === 'selection-bar' ? (
                            <>
                              <line
                                x1={fx}
                                y1={fy - 4}
                                x2={fx}
                                y2={fy + fh + 7}
                                stroke={preset.stroke}
                                strokeWidth={2.4}
                                strokeLinecap="round"
                              />
                              <line
                                x1={fx + fw}
                                y1={fy - 7}
                                x2={fx + fw}
                                y2={fy + fh + 4}
                                stroke={preset.stroke}
                                strokeWidth={2.4}
                                strokeLinecap="round"
                              />
                              <circle cx={fx} cy={fy + fh + 7} r={3.6} fill={cfg.handleColor} />
                              <circle cx={fx + fw} cy={fy - 7} r={3.6} fill={cfg.handleColor} />
                            </>
                          ) : (
                            <>
                              <rect
                                x={fx}
                                y={fy}
                                width={fw}
                                height={fh}
                                rx={preset.cornerRadius}
                                fill="none"
                                stroke={preset.stroke}
                                strokeWidth={isMini ? 2.2 : 1.8}
                                strokeDasharray={dash}
                              />
                              {cfg.handleShape === 'pill-circle' ? (
                                <>
                                  {corners.map(([cx, cy], idx) => (
                                    <circle
                                      key={`c-${idx}`}
                                      cx={cx}
                                      cy={cy}
                                      r={3.8}
                                      fill={hFill}
                                      stroke={hStroke}
                                      strokeWidth={hStrokeW}
                                    />
                                  ))}
                                  <rect
                                    x={fx - 2.3}
                                    y={fy + fh / 2 - 9}
                                    width={4.6}
                                    height={18}
                                    rx={2.3}
                                    fill={hFill}
                                    stroke={hStroke}
                                    strokeWidth={hStrokeW}
                                  />
                                  <rect
                                    x={fx + fw - 2.3}
                                    y={fy + fh / 2 - 9}
                                    width={4.6}
                                    height={18}
                                    rx={2.3}
                                    fill={hFill}
                                    stroke={hStroke}
                                    strokeWidth={hStrokeW}
                                  />
                                </>
                              ) : (
                                <>
                                  {(cfg.handleCount === 8 ? [...corners, ...mids] : corners).map(
                                    ([hx, hy], idx) =>
                                      cfg.handleShape === 'circle' ? (
                                        <circle
                                          key={`h-${idx}`}
                                          cx={hx}
                                          cy={hy}
                                          r={hs / 2}
                                          fill={hFill}
                                          stroke={hStroke}
                                          strokeWidth={hStrokeW}
                                        />
                                      ) : (
                                        <rect
                                          key={`h-${idx}`}
                                          x={hx - hs / 2}
                                          y={hy - hs / 2}
                                          width={hs}
                                          height={hs}
                                          fill={hFill}
                                          stroke={hStroke}
                                          strokeWidth={hStrokeW}
                                        />
                                      )
                                  )}
                                </>
                              )}
                            </>
                          )}
                        </svg>
                      );
                    };

                    const renderMiniSvg = (
                      icon: (typeof VECTOR_ICONS)[number],
                      className: string
                    ) => (
                      <svg
                        viewBox={`0 0 ${icon.viewBoxW ?? 24} ${icon.viewBoxH ?? 24}`}
                        preserveAspectRatio="xMidYMid meet"
                        className={className}
                        aria-hidden="true"
                      >
                        {icon.paths.map((p, idx) =>
                          p.mode === 'stroke' ? (
                            <path
                              key={idx}
                              d={p.d}
                              fill="none"
                              stroke={resolveIconPathColor(icon, p)}
                              strokeWidth={p.strokeOnlyWidth ?? 2}
                              strokeLinecap={p.strokeLinecap ?? 'round'}
                              strokeLinejoin={p.strokeLinejoin ?? 'round'}
                            />
                          ) : (
                            <path
                              key={idx}
                              d={p.d}
                              fill={resolveIconPathColor(icon, p)}
                              fillRule={p.fillRule}
                              fillOpacity={p.fillOpacity}
                            />
                          )
                        )}
                      </svg>
                    );

                    // Unified search across all 414+ icons, 16 patterns, and 6 resize frames
                    const qEl = elementSearch.trim().toLowerCase();
                    const searchBar = (
                      <div className="relative">
                        <Search className="w-3.5 h-3.5 text-[#637061] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                        <input
                          type="text"
                          value={elementSearch}
                          onChange={(e) => setElementSearch(e.target.value)}
                          placeholder="Search icons, flowers, banners, patterns..."
                          aria-label="Search elements, icons, flowers, banners, and patterns"
                          className="w-full h-8 pl-8 pr-7 rounded-lg bg-[#090B09] border border-[#242C24] focus:border-[#84CC16] focus:outline-none text-xs text-[#F3F6F1] placeholder:text-[#637061]"
                        />
                        {elementSearch && (
                          <button
                            type="button"
                            onClick={() => setElementSearch('')}
                            className="absolute right-2 top-1/2 -translate-y-1/2 text-[#637061] hover:text-[#F3F6F1] cursor-pointer"
                            aria-label="Clear elements search"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    );

                    if (qEl) {
                      const matchedPatterns = onAddPattern
                        ? PATTERN_MOTIFS.filter(
                            (m) =>
                              m.label.toLowerCase().includes(qEl) ||
                              m.group.toLowerCase().includes(qEl) ||
                              'pattern'.includes(qEl) ||
                              m.id.toLowerCase().includes(qEl)
                          )
                        : [];
                      const matchedFrames = onAddResizeFrame
                        ? RESIZE_FRAME_PRESETS.filter(
                            (f) =>
                              f.label.toLowerCase().includes(qEl) ||
                              f.id.toLowerCase().includes(qEl) ||
                              'frame'.includes(qEl) ||
                              'resize'.includes(qEl)
                          )
                        : [];
                      const matchedIcons = onAddVectorIcon
                        ? VECTOR_ICONS.filter(
                            (ic) =>
                              ic.label.toLowerCase().includes(qEl) ||
                              ic.category.toLowerCase().includes(qEl) ||
                              ic.id.toLowerCase().includes(qEl)
                          )
                        : [];
                      const totalHits =
                        matchedPatterns.length + matchedFrames.length + matchedIcons.length;
                      const visibleIcons = matchedIcons.slice(0, 60);

                      return (
                        <>
                          <div className="flex items-center justify-between gap-2">
                            <h3 className="text-xs font-medium text-[#CBD5C8] inline-flex items-center gap-1.5">
                              <Sparkles className="w-3.5 h-3.5 text-[#A3E635]" />
                              Vector Icons & Stickers
                            </h3>
                            <span className="text-[10px] font-mono tabular-nums text-[#7D8C7B]">
                              {totalHits} found
                            </span>
                          </div>
                          {searchBar}
                          {totalHits === 0 ? (
                            <div className="rounded-lg bg-[#101310] border border-[#242C24] p-4 text-center space-y-1.5">
                              <p className="text-[11px] text-[#98A695]">
                                No matches for &ldquo;{elementSearch}&rdquo;
                              </p>
                              <button
                                type="button"
                                onClick={() => setElementSearch('')}
                                className="text-[11px] font-medium text-[#A3E635] hover:underline cursor-pointer"
                              >
                                Clear search
                              </button>
                            </div>
                          ) : (
                            <div className="space-y-3">
                              {matchedPatterns.length > 0 && (
                                <div className="space-y-1.5">
                                  <div className="text-[10px] text-[#7D8C7B]">
                                    Patterns · {matchedPatterns.length}
                                  </div>
                                  <div className="grid grid-cols-2 gap-1.5">
                                    {matchedPatterns.map((motif) => (
                                      <button
                                        key={motif.id}
                                        type="button"
                                        onClick={() => onAddPattern?.(motif.id)}
                                        className="group rounded-lg bg-[#1A1F1A] hover:bg-[#222922] border border-[#242C24] hover:border-[#84CC16]/60 p-1.5 flex items-center gap-2 text-left transition-colors cursor-pointer"
                                      >
                                        <div className="w-10 h-8 rounded overflow-hidden border border-[#242C24] shrink-0">
                                          <img
                                            src={buildPatternPreviewDataUrl(motif.id, '#E8EDE6', '#101310')}
                                            alt={motif.label}
                                            className="w-full h-full object-cover"
                                            draggable={false}
                                          />
                                        </div>
                                        <span className="text-[10.5px] font-medium text-[#E3E9E0] truncate">
                                          {motif.label}
                                        </span>
                                      </button>
                                    ))}
                                  </div>
                                </div>
                              )}
                              {matchedFrames.length > 0 && (
                                <div className="space-y-1.5">
                                  <div className="text-[10px] text-[#7D8C7B]">
                                    Resize Frames · {matchedFrames.length}
                                  </div>
                                  <div className="grid grid-cols-2 gap-1.5">
                                    {matchedFrames.map((preset) => (
                                      <button
                                        key={preset.id}
                                        type="button"
                                        onClick={() => onAddResizeFrame?.(preset.id)}
                                        className="rounded-lg bg-[#1A1F1A] hover:bg-[#222922] border border-[#242C24] hover:border-[#84CC16]/60 p-2 flex flex-col gap-1 text-left transition-colors cursor-pointer"
                                      >
                                        <div
                                          className="h-9 w-full rounded flex items-center justify-center border border-black/10"
                                          style={{ backgroundColor: preset.previewSurface }}
                                        >
                                          {renderResizeFrameSvg(preset, true)}
                                        </div>
                                        <span className="text-[10px] font-medium text-[#E3E9E0] truncate">
                                          {preset.label}
                                        </span>
                                      </button>
                                    ))}
                                  </div>
                                </div>
                              )}
                              {visibleIcons.length > 0 && (
                                <div className="space-y-1.5">
                                  <div className="flex items-center justify-between text-[10px] text-[#7D8C7B]">
                                    <span>Vectors · {matchedIcons.length}</span>
                                    {matchedIcons.length > visibleIcons.length && (
                                      <span>Showing first {visibleIcons.length}</span>
                                    )}
                                  </div>
                                  <div className="grid grid-cols-4 gap-1.5">
                                    {visibleIcons.map((icon) => {
                                      const isFav = favoriteIconIds.includes(icon.id);
                                      return (
                                        <div key={icon.id} className="group relative">
                                          <button
                                            type="button"
                                            onClick={() => onAddVectorIcon?.(icon.id)}
                                            title={`${swapIconMode && hasSelectedIcon ? 'Swap to' : 'Add'} ${icon.label} (${icon.category})`}
                                            aria-label={`${swapIconMode && hasSelectedIcon ? 'Swap to' : 'Add'} ${icon.label}`}
                                            className={`w-full aspect-square rounded-lg bg-[#1A1F1A] hover:bg-[#222922] border ${
                                              swapIconMode && hasSelectedIcon
                                                ? 'border-[#84CC16]/40 hover:border-[#A3E635]'
                                                : 'border-[#242C24] hover:border-[#84CC16]/60'
                                            } flex items-center justify-center p-1.5 transition-colors cursor-pointer`}
                                          >
                                            {renderMiniSvg(icon, 'w-full h-full')}
                                          </button>
                                          {onToggleFavoriteIcon && (
                                            <button
                                              type="button"
                                              onClick={(e) => {
                                                e.stopPropagation();
                                                onToggleFavoriteIcon(icon.id);
                                              }}
                                              aria-label={isFav ? `Unstar ${icon.label}` : `Star ${icon.label}`}
                                              title={isFav ? 'Remove from favorites' : 'Save to favorites'}
                                              className={`absolute top-0.5 right-0.5 w-4 h-4 rounded flex items-center justify-center transition-opacity cursor-pointer ${
                                                isFav
                                                  ? 'opacity-100 bg-[#090B09]/80 text-[#FACC15]'
                                                  : 'opacity-0 group-hover:opacity-100 focus-visible:opacity-100 [@media(hover:none)]:opacity-75 bg-[#090B09]/75 text-[#8E9B8B] hover:text-[#FACC15]'
                                              }`}
                                            >
                                              <Star className={`w-2.5 h-2.5 ${isFav ? 'fill-current' : ''}`} />
                                            </button>
                                          )}
                                        </div>
                                      );
                                    })}
                                  </div>
                                </div>
                              )}
                            </div>
                          )}
                        </>
                      );
                    }

                    const swapToggleBtn =
                      hasSelectedIcon && onSwapIconModeChange ? (
                        <button
                          type="button"
                          onClick={() => onSwapIconModeChange(!swapIconMode)}
                          aria-pressed={swapIconMode}
                          title="Toggle Swap mode — click any icon to replace the selected icon keeping its position, rotation, color, and effects"
                          className={`h-6 px-2 rounded-md border inline-flex items-center gap-1 text-[10.5px] font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer touch-manipulation ${
                            swapIconMode
                              ? 'bg-[#84CC16]/20 border-[#A3E635]/60 text-[#A3E635]'
                              : 'bg-[#141914] border-[#242C24] text-[#98A695] hover:text-[#F3F6F1] hover:border-[#354035]'
                          }`}
                        >
                          <Repeat2 className="w-3 h-3 shrink-0" />
                          <span>{swapIconMode ? 'Swap On' : 'Swap'}</span>
                        </button>
                      ) : null;

                    const recentIcons = recentIconIds
                      .map((id) => VECTOR_ICON_MAP[id])
                      .filter((item): item is (typeof VECTOR_ICONS)[number] => Boolean(item));
                    const favoriteIcons = favoriteIconIds
                      .map((id) => VECTOR_ICON_MAP[id])
                      .filter((item): item is (typeof VECTOR_ICONS)[number] => Boolean(item));

                    // Top-level: 10 icon theme cards + Resize Frames + Patterns (balanced 6x2)
                    if (!selectedIconTheme) {
                      return (
                        <>
                          <div className="flex items-center justify-between gap-2">
                            <h3 className="text-xs font-medium text-[#CBD5C8] inline-flex items-center gap-1.5 truncate">
                              <Sparkles className="w-3.5 h-3.5 text-[#A3E635] shrink-0" />
                              <span className="truncate">Vector Icons & Stickers</span>
                            </h3>
                            {swapToggleBtn}
                          </div>
                          {swapIconMode && hasSelectedIcon && (
                            <p className="text-[10px] text-[#A3E635]/90 leading-tight -mt-1">
                              Click any icon to replace the selected icon in place.
                            </p>
                          )}
                          {searchBar}

                          {recentIcons.length > 0 && onAddVectorIcon && (
                            <div className="space-y-1.5">
                              <div className="flex items-center gap-1.5 text-[10px] text-[#7D8C7B]">
                                <Clock className="w-3 h-3" />
                                <span>Recent · {recentIcons.length}</span>
                              </div>
                              <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar-x pb-0.5">
                                {recentIcons.map((icon) => (
                                  <button
                                    key={icon.id}
                                    type="button"
                                    onClick={() => onAddVectorIcon(icon.id)}
                                    title={`${swapIconMode && hasSelectedIcon ? 'Swap to' : 'Add'} ${icon.label}`}
                                    aria-label={`${swapIconMode && hasSelectedIcon ? 'Swap to' : 'Add'} ${icon.label}`}
                                    className={`w-10 h-10 shrink-0 rounded-lg bg-[#1A1F1A] hover:bg-[#222922] border ${
                                      swapIconMode && hasSelectedIcon
                                        ? 'border-[#84CC16]/40 hover:border-[#A3E635]'
                                        : 'border-[#242C24] hover:border-[#84CC16]/60'
                                    } flex items-center justify-center p-1.5 transition-colors cursor-pointer touch-manipulation`}
                                  >
                                    {renderMiniSvg(icon, 'w-full h-full')}
                                  </button>
                                ))}
                              </div>
                            </div>
                          )}

                          {favoriteIcons.length > 0 && onAddVectorIcon && (
                            <div className="space-y-1.5">
                              <div className="flex items-center gap-1.5 text-[10px] text-[#7D8C7B]">
                                <Star className="w-3 h-3 text-[#FACC15] fill-[#FACC15]" />
                                <span>Favorites · {favoriteIcons.length}</span>
                              </div>
                              <div className="grid grid-cols-4 gap-1.5">
                                {favoriteIcons.map((icon) => (
                                  <div key={icon.id} className="group relative">
                                    <button
                                      type="button"
                                      onClick={() => onAddVectorIcon(icon.id)}
                                      title={`${swapIconMode && hasSelectedIcon ? 'Swap to' : 'Add'} ${icon.label}`}
                                      aria-label={`${swapIconMode && hasSelectedIcon ? 'Swap to' : 'Add'} ${icon.label}`}
                                      className={`w-full aspect-square rounded-lg bg-[#1A1F1A] hover:bg-[#222922] border ${
                                        swapIconMode && hasSelectedIcon
                                          ? 'border-[#84CC16]/40 hover:border-[#A3E635]'
                                          : 'border-[#242C24] hover:border-[#84CC16]/60'
                                      } flex flex-col items-center justify-center gap-1 p-1 transition-colors cursor-pointer`}
                                    >
                                      {renderMiniSvg(icon, 'w-7 h-7')}
                                      <span className="text-[9px] text-[#7D8C7B] group-hover:text-[#E3E9E0] truncate w-full text-center leading-none">
                                        {icon.label}
                                      </span>
                                    </button>
                                    {onToggleFavoriteIcon && (
                                      <button
                                        type="button"
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          onToggleFavoriteIcon(icon.id);
                                        }}
                                        aria-label={`Unstar ${icon.label}`}
                                        title="Remove from favorites"
                                        className="absolute top-0.5 right-0.5 w-4 h-4 rounded flex items-center justify-center bg-[#090B09]/80 text-[#FACC15] hover:text-[#FDE68A] cursor-pointer"
                                      >
                                        <Star className="w-2.5 h-2.5 fill-current" />
                                      </button>
                                    )}
                                  </div>
                                ))}
                              </div>
                            </div>
                          )}

                          <div className="grid grid-cols-2 gap-2">
                            {onAddVectorIcon &&
                              VECTOR_ICON_THEMES.map((theme) => {
                                const previewIcons = theme.previewIds
                                  .map((id) => VECTOR_ICON_MAP[id])
                                  .filter((item): item is (typeof VECTOR_ICONS)[number] => Boolean(item));

                                return (
                                  <button
                                    key={theme.id}
                                    type="button"
                                    onClick={() => {
                                      setSelectedIconTheme(theme.id);
                                      setSelectedIconSubCategory('All');
                                    }}
                                    className="group rounded-lg bg-[#1A1F1A] hover:bg-[#222922] border border-[#242C24] hover:border-[#84CC16]/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#84CC16] p-2.5 flex flex-col gap-2 text-left transition-colors duration-150 cursor-pointer"
                                  >
                                    <div className="w-full rounded-md bg-[#101310] grid grid-cols-2 gap-1.5 place-items-center p-2 aspect-[4/3]">
                                      {previewIcons.map((icon) => (
                                        <div
                                          key={icon.id}
                                          className="flex items-center justify-center transition-transform duration-150 group-hover:scale-110"
                                        >
                                          {renderMiniSvg(icon, 'w-6 h-6')}
                                        </div>
                                      ))}
                                    </div>
                                    <div className="min-w-0 space-y-0.5">
                                      <div className="text-[11px] font-medium text-[#E3E9E0] group-hover:text-[#F3F6F1] truncate leading-tight">
                                        {theme.label}
                                      </div>
                                      <div className="text-[9.5px] text-[#7D8C7B] truncate leading-tight">
                                        {theme.subtitle}
                                      </div>
                                    </div>
                                  </button>
                                );
                              })}

                            {onAddResizeFrame && (
                              <button
                                type="button"
                                onClick={() => setSelectedIconTheme('resize-frames')}
                                className="group rounded-lg bg-[#1A1F1A] hover:bg-[#222922] border border-[#242C24] hover:border-[#84CC16]/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#84CC16] p-2.5 flex flex-col gap-2 text-left transition-colors duration-150 cursor-pointer"
                              >
                                <div className="w-full rounded-md bg-[#101310] grid grid-cols-2 gap-1.5 p-2 aspect-[4/3]">
                                  {RESIZE_FRAME_PRESETS.slice(0, 4).map((preset) => (
                                    <div
                                      key={preset.id}
                                      className="rounded overflow-hidden flex items-center justify-center border border-black/10 transition-transform duration-150 group-hover:scale-[1.04]"
                                      style={{ backgroundColor: preset.previewSurface }}
                                    >
                                      {renderResizeFrameSvg(preset, true)}
                                    </div>
                                  ))}
                                </div>
                                <div className="min-w-0 space-y-0.5">
                                  <div className="text-[11px] font-medium text-[#E3E9E0] group-hover:text-[#F3F6F1] truncate leading-tight">
                                    Resize Frames
                                  </div>
                                  <div className="text-[9.5px] text-[#7D8C7B] truncate leading-tight">
                                    Hollow · Nodes · Dashed · Pill
                                  </div>
                                </div>
                              </button>
                            )}

                            {onAddPattern && (
                              <button
                                type="button"
                                onClick={() => setSelectedIconTheme('patterns')}
                                className="group rounded-lg bg-[#1A1F1A] hover:bg-[#222922] border border-[#242C24] hover:border-[#84CC16]/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#84CC16] p-2.5 flex flex-col gap-2 text-left transition-colors duration-150 cursor-pointer"
                              >
                                <div className="w-full rounded-md bg-[#101310] grid grid-cols-2 gap-1 p-1.5 aspect-[4/3]">
                                  {(['grid', 'waves', 'dots', 'terrazzo'] as PatternMotifId[]).map((mid) => (
                                    <div
                                      key={mid}
                                      className="rounded overflow-hidden border border-[#242C24] transition-transform duration-150 group-hover:scale-[1.04]"
                                    >
                                      <img
                                        src={buildPatternPreviewDataUrl(mid, '#E8EDE6', '#151915')}
                                        alt={mid}
                                        className="w-full h-full object-cover"
                                        draggable={false}
                                      />
                                    </div>
                                  ))}
                                </div>
                                <div className="min-w-0 space-y-0.5">
                                  <div className="text-[11px] font-medium text-[#E3E9E0] group-hover:text-[#F3F6F1] truncate leading-tight">
                                    Patterns
                                  </div>
                                  <div className="text-[9.5px] text-[#7D8C7B] truncate leading-tight">
                                    Grid · Lines · Dots · Deco
                                  </div>
                                </div>
                              </button>
                            )}
                          </div>
                        </>
                      );
                    }

                    // Drill-in: Seamless Patterns view
                    if (selectedIconTheme === 'patterns' && onAddPattern) {
                      return (
                        <>
                          <div className="flex items-center justify-between gap-2 pb-1">
                            <button
                              type="button"
                              onClick={() => setSelectedIconTheme(null)}
                              className="inline-flex items-center gap-1.5 px-2.5 py-2 -ml-1.5 rounded-md text-xs font-medium text-[#A3E635] hover:bg-[#84CC16]/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#84CC16] whitespace-nowrap shrink-0 transition-colors duration-150 cursor-pointer min-h-[36px]"
                            >
                              <ArrowLeft className="w-3.5 h-3.5" />
                              Categories
                            </button>
                            <span className="text-[11px] font-medium text-[#CBD5C8] truncate">
                              Patterns · {PATTERN_MOTIFS.length}
                            </span>
                          </div>
                          <p className="text-[10.5px] text-[#7D8C7B] leading-snug">
                            Auto-fills full canvas. Customize color, scale, rotation, set as background, or mask inside any shape or text.
                          </p>
                          <div className="grid grid-cols-2 gap-1.5">
                            {PATTERN_MOTIFS.map((motif) => (
                              <button
                                key={motif.id}
                                type="button"
                                onClick={() => onAddPattern(motif.id)}
                                title={`Add ${motif.label} pattern (full canvas)`}
                                className="group rounded-lg bg-[#1A1F1A] hover:bg-[#222922] border border-[#242C24] hover:border-[#84CC16]/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#84CC16] p-1.5 flex flex-col gap-1.5 text-left transition-colors duration-150 cursor-pointer"
                              >
                                <div className="w-full h-14 rounded overflow-hidden border border-[#242C24] bg-[#101310]">
                                  <img
                                    src={buildPatternPreviewDataUrl(motif.id, '#E8EDE6', '#101310')}
                                    alt={motif.label}
                                    className="w-full h-full object-cover transition-transform duration-150 group-hover:scale-105"
                                    draggable={false}
                                  />
                                </div>
                                <div className="flex items-baseline justify-between gap-1 px-0.5 min-w-0">
                                  <span className="text-[10.5px] font-medium text-[#E3E9E0] truncate">
                                    {motif.label}
                                  </span>
                                  <span className="text-[9px] text-[#7D8C7B] shrink-0">
                                    {motif.group}
                                  </span>
                                </div>
                              </button>
                            ))}
                          </div>
                        </>
                      );
                    }

                    // Drill-in: Resize Frames view
                    if (selectedIconTheme === 'resize-frames' && onAddResizeFrame) {
                      return (
                        <>
                          <div className="flex items-center justify-between gap-2 pb-1">
                            <button
                              type="button"
                              onClick={() => setSelectedIconTheme(null)}
                              className="inline-flex items-center gap-1.5 px-2.5 py-2 -ml-1.5 rounded-md text-xs font-medium text-[#A3E635] hover:bg-[#84CC16]/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#84CC16] whitespace-nowrap shrink-0 transition-colors duration-150 cursor-pointer min-h-[36px]"
                            >
                              <ArrowLeft className="w-3.5 h-3.5" />
                              <span>Categories</span>
                            </button>
                            <h3 className="text-xs font-medium text-[#F3F6F1] truncate text-right">
                              Resize Frames
                            </h3>
                          </div>

                          <p className="text-[10px] text-[#7D8C7B] leading-tight -mt-1.5">
                            Hollow · Corner Nodes · Dashed · Pill · Highlight
                          </p>

                          <div className="grid grid-cols-2 gap-2">
                            {RESIZE_FRAME_PRESETS.map((preset: ResizeFramePreset) => (
                              <button
                                key={preset.id}
                                type="button"
                                onClick={() => onAddResizeFrame(preset.id)}
                                className="group rounded-lg bg-[#1A1F1A] hover:bg-[#222922] border border-[#242C24] hover:border-[#84CC16]/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#84CC16] p-1.5 flex flex-col gap-1.5 text-left transition-colors duration-150 cursor-pointer"
                              >
                                <div
                                  className="w-full h-[64px] rounded-md overflow-hidden flex items-center justify-center border border-black/10"
                                  style={{ backgroundColor: preset.previewSurface }}
                                >
                                  {renderResizeFrameSvg(preset, false)}
                                </div>
                                <span className="text-[11px] text-[#CBD5C8] group-hover:text-[#F3F6F1] truncate px-0.5">
                                  {preset.label}
                                </span>
                              </button>
                            ))}
                          </div>
                        </>
                      );
                    }

                    // Drill-in: Vector Icon theme view
                    const activeTheme = VECTOR_ICON_THEMES.find((t) => t.id === selectedIconTheme);
                    if (!activeTheme || !onAddVectorIcon) return null;

                    const themeIcons = VECTOR_ICONS.filter((icon) =>
                      activeTheme.categories.includes(icon.category)
                    );
                    const showSubTabs =
                      (activeTheme.id === 'botanical-silhouettes' ||
                        activeTheme.id === 'micrographics') &&
                      activeTheme.categories.length > 1;
                    const activeSubCat =
                      showSubTabs &&
                      (selectedIconSubCategory === 'All' ||
                        activeTheme.categories.includes(selectedIconSubCategory))
                        ? selectedIconSubCategory
                        : 'All';
                    const visibleIcons =
                      activeSubCat === 'All'
                        ? themeIcons
                        : themeIcons.filter((icon) => icon.category === activeSubCat);

                    return (
                      <>
                        <div className="flex items-center justify-between gap-2 pb-1">
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedIconTheme(null);
                              setSelectedIconSubCategory('All');
                            }}
                            className="inline-flex items-center gap-1.5 px-2.5 py-2 -ml-1.5 rounded-md text-xs font-medium text-[#A3E635] hover:bg-[#84CC16]/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#84CC16] whitespace-nowrap shrink-0 transition-colors duration-150 cursor-pointer min-h-[36px]"
                          >
                            <ArrowLeft className="w-3.5 h-3.5" />
                            <span>Categories</span>
                          </button>
                          <div className="flex items-center justify-end gap-1.5 min-w-0">
                            {swapToggleBtn}
                            <h3 className="text-xs font-medium text-[#F3F6F1] truncate text-right">
                              {activeTheme.label}
                            </h3>
                          </div>
                        </div>

                        {swapIconMode && hasSelectedIcon && (
                          <p className="text-[10px] text-[#A3E635]/90 leading-tight -mt-1.5">
                            Swap active — tap any icon to replace selection in place.
                          </p>
                        )}

                        <p className="text-[10px] text-[#7D8C7B] leading-tight -mt-1.5 tabular-nums">
                          {activeTheme.subtitle} · {visibleIcons.length}
                        </p>

                        {showSubTabs && (
                          <div
                            role="tablist"
                            aria-label={`${activeTheme.label} categories`}
                            className="flex items-center gap-1 p-1 rounded-lg bg-[#0D100D] border border-[#1E251E] overflow-x-auto no-scrollbar-x"
                          >
                            {(['All', ...activeTheme.categories] as const).map((cat) => {
                              const active = activeSubCat === cat;
                              return (
                                <button
                                  key={cat}
                                  type="button"
                                  role="tab"
                                  aria-selected={active}
                                  onClick={() => setSelectedIconSubCategory(cat)}
                                  className={`flex-1 min-w-fit min-h-[30px] lg:min-h-[26px] px-2 rounded-md text-[10.5px] font-medium whitespace-nowrap shrink-0 transition-colors duration-150 cursor-pointer touch-manipulation ${
                                    active
                                      ? 'bg-[#84CC16]/20 text-[#A3E635] border border-[#A3E635]/40'
                                      : 'text-[#8E9B8B] hover:text-[#F3F6F1] hover:bg-[#181D18] border border-transparent'
                                  }`}
                                >
                                  {cat}
                                </button>
                              );
                            })}
                          </div>
                        )}

                        <div className="grid grid-cols-4 gap-1.5">
                          {visibleIcons.map((icon) => {
                            const isFav = favoriteIconIds.includes(icon.id);
                            return (
                              <div key={icon.id} className="group relative">
                                <button
                                  type="button"
                                  onClick={() => onAddVectorIcon(icon.id)}
                                  title={`${swapIconMode && hasSelectedIcon ? 'Swap to' : 'Add'} ${icon.label}`}
                                  aria-label={`${swapIconMode && hasSelectedIcon ? 'Swap to' : 'Add'} icon ${icon.label}`}
                                  className={`w-full aspect-square rounded-lg bg-[#1A1F1A] hover:bg-[#222922] border ${
                                    swapIconMode && hasSelectedIcon
                                      ? 'border-[#84CC16]/40 hover:border-[#A3E635]'
                                      : 'border-[#242C24] hover:border-[#84CC16]/60'
                                  } focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#84CC16] flex flex-col items-center justify-center gap-1 p-1 transition-colors duration-150 cursor-pointer`}
                                >
                                  {renderMiniSvg(
                                    icon,
                                    'w-7 h-7 transition-transform duration-150 group-hover:scale-110'
                                  )}
                                  <span className="text-[9px] text-[#7D8C7B] group-hover:text-[#E3E9E0] truncate w-full text-center leading-none">
                                    {icon.label}
                                  </span>
                                </button>
                                {onToggleFavoriteIcon && (
                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      onToggleFavoriteIcon(icon.id);
                                    }}
                                    aria-label={isFav ? `Unstar ${icon.label}` : `Star ${icon.label}`}
                                    title={isFav ? 'Remove from favorites' : 'Save to favorites'}
                                    className={`absolute top-0.5 right-0.5 w-4 h-4 rounded flex items-center justify-center transition-opacity cursor-pointer ${
                                      isFav
                                        ? 'opacity-100 bg-[#090B09]/80 text-[#FACC15]'
                                        : 'opacity-0 group-hover:opacity-100 focus-visible:opacity-100 [@media(hover:none)]:opacity-75 bg-[#090B09]/75 text-[#8E9B8B] hover:text-[#FACC15]'
                                    }`}
                                  >
                                    <Star className={`w-2.5 h-2.5 ${isFav ? 'fill-current' : ''}`} />
                                  </button>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      </>
                    );
                  })()}
                </div>
              )}
                </>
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
