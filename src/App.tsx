import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Undo2,
  Redo2,
  Maximize,
  Download,
  Frame,
  FilePlus2,
  Grid3X3,
  Magnet,
  LayoutTemplate,
  Type,
  ALargeSmall,
  Sparkles,
  Image as ImageIcon,
  Shapes,
  Maximize2,
  Layers,
  SlidersHorizontal,
  Copy,
  Trash2,
  ArrowUpToLine,
  LogIn,
  LogOut,
  FolderOpen,
  Palette,
  PanelLeft,
  PanelRight,
  ChevronLeft,
  ChevronRight,
  MoreHorizontal,
  Check,
  LayoutGrid,
  Command,
  Lock,
  Unlock,
  AlignCenterHorizontal,
  Pencil,
  X,
} from 'lucide-react';
import JSZip from 'jszip';
import { jsPDF } from 'jspdf';
import { onAuthStateChanged, type User } from 'firebase/auth';
import type {
  BrandKit,
  BuiltinTemplateCategory,
  CanvasConfig,
  CanvasLayer,
  CustomTextEffectPreset,
  CutoutMaskConfig,
  GoogleFontMeta,
  GraphicPreset,
  GraphicPresetCategory,
  ImageBlurConfig,
  ImageLayer,
  ResizeFramePresetId,
  SavedElement,
  SavedProject,
  SavedProjectMeta,
  SavedTextStyle,
  ShapeLayer,
  Slide,
  TextLayer,
  TextTemplate,
  ToolMode,
} from './types/editor';
import { cloneGradientFill, gradientToCss } from './lib/gradientUtils';
import { buildGlobalLightUpdates } from './lib/shadowUtils';
import { CanvasStage, type CanvasStageHandle } from './components/CanvasStage';
import { LeftSidebar, type SidebarTab } from './components/LeftSidebar';
import { RightInspector } from './components/RightInspector';
import { SlideDeckBar } from './components/SlideDeckBar';
import { BrandMark } from './components/BrandMark';
import { GlobalShadowAnglePicker } from './components/GlobalShadowAnglePicker';
import { ExportModal, SaveTemplateModal, type ExportOptions } from './components/Modals';
import { ProjectsModal } from './components/ProjectsModal';
import { BrandKitModal } from './components/BrandKitModal';
import { CarouselGridModal } from './components/CarouselGridModal';
import { CanvasContextMenu, type ContextMenuState } from './components/CanvasContextMenu';
import { CommandPaletteModal, type CommandItem } from './components/CommandPaletteModal';
import { CustomTextEffectModal } from './components/CustomTextEffectModal';
import { CustomFontPairingModal } from './components/CustomFontPairingModal';
import { SaveGraphicPresetModal } from './components/SaveGraphicPresetModal';
import {
  FilterGalleryModal,
  isFilterGallerySupportedLayer,
} from './components/FilterGalleryModal';
import { RemoveBgModal } from './components/RemoveBgModal';
import { FILTER_GALLERY_MAP, getActiveFilterStack } from './lib/filterGallery';
import {
  getInvertSelectionIds,
  getSameFillIds,
  getSameFontIds,
  getSameTypeIds,
} from './lib/selectTools';
import {
  captureGraphicPreset,
  instantiateGraphicPreset,
  loadLocalGraphicPresets,
  saveLocalGraphicPresets,
} from './lib/graphicPresets';
import {
  generateTextureDataUrl,
  type TexturePreset,
} from './lib/texturePresets';
import {
  applySavedTextStyleToPatch,
  buildStylePatchForLayer,
  captureTextStyle,
  extractLayerStyle,
  loadSavedTextStyles,
  saveSavedTextStyles,
  type CopiedLayerStyle,
} from './lib/styleUtils';
import { fetchGoogleFontsCatalog, loadGoogleFont } from './lib/googleFonts';
import { compressElementForCloud, compressImageFile } from './lib/imageUtils';
import { buildTemplateFromSlide, instantiateTemplate, makeLayerId } from './lib/templates';
import {
  computeAlignmentPatches,
  scaleLayersForResize,
  type AlignAction,
  type DragDistanceTelemetry,
} from './lib/layoutUtils';
import {
  canConvertShapeToPath,
  computeExactConvertedPathBox,
  denormalizePathNodes,
  normalizeCanvasPathNodes,
  shapeToVectorPath,
  simplifyVectorPath,
  smoothVectorPath,
  type NormalizedPathResult,
} from './lib/vectorPath';
import {
  computeCoverPlacementForMask,
  findClipMaskTarget,
  getClipMaskPairFromSelection,
  isValidClipMaskTarget,
} from './lib/clippingMask';
import {
  applyPathfinderOperation,
  canRunPathfinder,
  type PathfinderOperation,
} from './lib/pathfinder';
import { PathfinderControls } from './components/PathfinderControls';
import {
  exportCanvasToSvg,
  parseSvgToLayers,
} from './lib/svgIO';
import { RESIZE_FRAME_PRESET_MAP } from './lib/resizeFrame';
import type { FilterGalleryConfig } from './types/editor';
import {
  computeAnchoredX,
  computeMinWidthToKeepLines,
  fitTextLayerBox,
} from './lib/textMetrics';
import {
  TEXT_EFFECT_PRESET_MAP,
  loadCustomTextEffectPresets,
  saveCustomTextEffectPresets,
} from './lib/textEffects';
import { getBlurStack } from './lib/blurEngine';
import { getDefaultIconColors, VECTOR_ICON_MAP } from './lib/vectorIcons';
import {
  PATTERN_MOTIF_MAP,
  buildPatternSvgDataUrl,
  getDefaultPatternConfig,
} from './lib/patterns';
import { replaceColorInSlide } from './lib/documentColors';
import type { PatternMotifId } from './types/editor';
import {
  clearDraft,
  deleteCustomTemplateLocal,
  deleteElementItem,
  deleteLocalProject,
  loadCustomTemplates,
  loadDraft,
  loadLocalBrandKit,
  loadLocalProject,
  loadLocalProjectsMeta,
  loadSavedElements,
  saveCustomTemplateLocal,
  saveDraft,
  saveElementItem,
  saveLocalBrandKit,
  saveLocalProject,
} from './lib/draftStorage';
import { auth, isAdminUser, signInWithGoogle, signOutUser } from './lib/firebase';
import {
  deleteCloudElement,
  deleteCloudGraphicPreset,
  deleteCloudProject,
  deleteCloudTemplate,
  deletePublicElement,
  deletePublicFontPairing,
  deletePublicTemplate,
  deletePublicTextPreset,
  fetchCloudBrandKit,
  fetchCloudElements,
  fetchCloudGraphicPresets,
  fetchCloudProjectsMeta,
  fetchCloudTemplates,
  fetchPublicElements,
  fetchPublicFontPairings,
  fetchPublicTemplates,
  fetchPublicTextPresets,
  loadCloudProject,
  migrateAdminAssetsToPublic,
  migrateLocalAssetsToCloud,
  renameCloudProject,
  saveCloudBrandKit,
  saveCloudElement,
  saveCloudGraphicPreset,
  saveCloudProject,
  saveCloudTemplate,
  savePublicElement,
  savePublicFontPairing,
  savePublicTemplate,
  savePublicTextPreset,
} from './lib/cloudLibrary';
import {
  loadCustomFontPairings,
  saveCustomFontPairings,
  type FontPairingItem,
} from './lib/fontPairings';
import type { SamplePhoto } from './lib/presets';

const DEFAULT_BRAND_KIT: BrandKit = {
  brandName: '',
  colors: [],
  primaryFont: 'Plus Jakarta Sans',
  secondaryFont: 'DM Sans',
  updatedAt: Date.now(),
};

const INITIAL_CANVAS: CanvasConfig = {
  width: 1080,
  height: 1080,
  presetId: 'ig-post',
  backgroundColor: '#F4F3EF',
  backgroundGradient: {
    enabled: false,
    from: '#0F172A',
    to: '#1E293B',
    angle: 135,
  },
};

function createSlide(index: number, canvasOverride?: CanvasConfig): Slide {
  return {
    id: `slide-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    name: `Slide ${index}`,
    canvas: canvasOverride
      ? {
          ...canvasOverride,
          backgroundGradient: { ...canvasOverride.backgroundGradient },
        }
      : {
          ...INITIAL_CANVAS,
          backgroundGradient: { ...INITIAL_CANVAS.backgroundGradient },
        },
    layers: [],
  };
}

const INITIAL_SLIDE = createSlide(1);

function computeFitZoom(
  canvasW: number,
  canvasH: number,
  drawerOpen = true,
  leftVisible = true,
  rightVisible = true,
  mobilePanelOpen = false
): number {
  const isDesktop = window.innerWidth >= 1024;
  const leftW = isDesktop && leftVisible ? (drawerOpen ? 318 : 54) : 0;
  const rightW = isDesktop && rightVisible ? 286 : 0;
  const sidebarW = leftW + rightW;
  const topBarH = isDesktop ? 56 : 52;
  const deckBarH = isDesktop ? 68 : mobilePanelOpen ? 0 : 58;
  const bottomNavH = isDesktop ? 0 : 60;
  const workspaceH = Math.max(200, window.innerHeight - topBarH - bottomNavH);
  const mobilePanelH = !isDesktop && mobilePanelOpen ? Math.round(workspaceH * 0.5) : 0;
  const padX = isDesktop ? 96 : 24;
  const padY = isDesktop ? 88 : mobilePanelOpen ? 56 : 64;
  const availW = Math.max(180, window.innerWidth - sidebarW - padX);
  const availH = Math.max(120, workspaceH - deckBarH - mobilePanelH - padY);
  const ratio = Math.min(availW / canvasW, availH / canvasH, 1);
  return Math.max(0.14, Math.round(ratio * 100) / 100);
}

const TEXT_AUTOFIT_KEYS = new Set([
  'text',
  'fontSize',
  'fontFamily',
  'fontWeight',
  'fontStyle',
  'lineHeight',
  'letterSpacing',
  'wordSpacing',
  'kerning',
  'kerningPairs',
  'textTransform',
  'textScaleX',
  'textScaleY',
  'curveAngle',
  'curveRadius',
  'strokeWidth',
]);

function applyAutoFitPatch(layer: CanvasLayer, patch: Partial<CanvasLayer>): Partial<CanvasLayer> {
  if (layer.type !== 'text') return patch;
  const nextLayer = { ...layer, ...patch } as TextLayer;
  const patchKeys = Object.keys(patch);
  const hasTypographyChange = patchKeys.some((k) => TEXT_AUTOFIT_KEYS.has(k));
  const explicitBoxOnly =
    !hasTypographyChange && ('width' in patch || 'height' in patch);
  if (explicitBoxOnly) {
    if ('width' in patch && !('height' in patch) && nextLayer.autoFitBox === false) {
      const fitted = fitTextLayerBox(nextLayer, { preserveWrapWidth: true });
      return { ...patch, height: fitted.height };
    }
    return patch;
  }
  if (!hasTypographyChange) return patch;

  const letterSpacingChanged = 'letterSpacing' in patch;

  if (nextLayer.autoFitBox === false) {
    // When adjusting letter spacing on a Fixed Width text layer, widen the box
    // enough so existing lines never break onto a new line.
    if (letterSpacingChanged && !('width' in patch)) {
      const minKeepWidth = computeMinWidthToKeepLines(layer, nextLayer);
      if (minKeepWidth > layer.width) {
        const nextWidth = minKeepWidth;
        const nextX = computeAnchoredX(
          layer.x,
          layer.width,
          nextWidth,
          nextLayer.textAlign,
          nextLayer.rotation
        );
        const fitted = fitTextLayerBox(
          { ...nextLayer, width: nextWidth },
          { preserveWrapWidth: true }
        );
        return { ...patch, x: nextX, width: nextWidth, height: fitted.height };
      }
    }
    if (!('width' in patch) && !('height' in patch)) {
      const fitted = fitTextLayerBox(nextLayer, { preserveWrapWidth: true });
      return { ...patch, height: fitted.height };
    }
    return patch;
  }

  const fitted = fitTextLayerBox(nextLayer, { preserveWrapWidth: false });
  const nextX = computeAnchoredX(
    layer.x,
    layer.width,
    fitted.width,
    nextLayer.textAlign,
    nextLayer.rotation
  );
  return { ...patch, x: nextX, width: fitted.width, height: fitted.height };
}

const MOBILE_NAV_ITEMS: Array<{
  id: SidebarTab | 'layers' | 'inspector';
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'template', label: 'Templates', icon: LayoutTemplate },
  { id: 'text', label: 'Text', icon: Type },
  { id: 'fonts', label: 'Fonts', icon: ALargeSmall },
  { id: 'effects', label: 'Effects', icon: Sparkles },
  { id: 'photo', label: 'Photos', icon: ImageIcon },
  { id: 'elements', label: 'Elements', icon: Shapes },
  { id: 'size', label: 'Size', icon: Maximize2 },
  { id: 'layers', label: 'Layers', icon: Layers },
  { id: 'inspector', label: 'Properties', icon: SlidersHorizontal },
];

export default function App() {
  const [title, setTitle] = useState('Untitled Design');
  const [slides, setSlides] = useState<Slide[]>([INITIAL_SLIDE]);
  const [activeSlideId, setActiveSlideId] = useState<string>(INITIAL_SLIDE.id);
  const [selectedLayerIds, setSelectedLayerIds] = useState<string[]>([]);
  const [draftHydrated, setDraftHydrated] = useState(false);
  const [draftSavedLabel, setDraftSavedLabel] = useState<string | null>(null);

  const [activeTab, setActiveTab] = useState<SidebarTab>('template');
  const [desktopDrawerOpen, setDesktopDrawerOpen] = useState(true);
  const [leftPanelVisible, setLeftPanelVisible] = useState(true);
  const [rightPanelVisible, setRightPanelVisible] = useState(true);
  const [inspectorTab, setInspectorTab] = useState<'canvas' | 'layers'>('canvas');
  const [blurOverlayLayerId, setBlurOverlayLayerId] = useState<string | null>(null);
  const [activeBlurPinId, setActiveBlurPinId] = useState<string | null>(null);
  const [activeBlurStackItemId, setActiveBlurStackItemId] = useState<string | null>(null);
  const [editTextRequestId, setEditTextRequestId] = useState<string | null>(null);
  const [editingPathLayerId, setEditingPathLayerId] = useState<string | null>(null);
  const [editingWarpLayerId, setEditingWarpLayerId] = useState<string | null>(null);
  const [editingFadeLayerId, setEditingFadeLayerId] = useState<string | null>(null);
  const [editingGradientTarget, setEditingGradientTarget] = useState<string | null>(null);
  const [editingClipPhotoId, setEditingClipPhotoId] = useState<string | null>(null);
  const [filterGalleryLayerId, setFilterGalleryLayerId] = useState<string | null>(null);
  const [removeBgLayerId, setRemoveBgLayerId] = useState<string | null>(null);
  const [smartSnapEnabled, setSmartSnapEnabled] = useState(true);
  const [dragDistance, setDragDistance] = useState<DragDistanceTelemetry | null>(null);
  const [globalShadowOpen, setGlobalShadowOpen] = useState(false);
  const [globalShadowAngle, setGlobalShadowAngle] = useState(90);
  const globalLightUndoSnapshotRef = useRef<CanvasLayer[] | null>(null);
  const [favoriteIconIds, setFavoriteIconIds] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem('rupa_favorite_icons_v1');
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string') : [];
    } catch {
      return [];
    }
  });
  const [recentIconIds, setRecentIconIds] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem('rupa_recent_icons_v1');
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string').slice(0, 10) : [];
    } catch {
      return [];
    }
  });
  const [swapIconMode, setSwapIconMode] = useState(false);

  useEffect(() => {
    try {
      localStorage.setItem('rupa_favorite_icons_v1', JSON.stringify(favoriteIconIds));
    } catch {
      // Ignore storage quota errors
    }
  }, [favoriteIconIds]);

  useEffect(() => {
    try {
      localStorage.setItem('rupa_recent_icons_v1', JSON.stringify(recentIconIds));
    } catch {
      // Ignore storage quota errors
    }
  }, [recentIconIds]);
  const [toolMode, setToolMode] = useState<ToolMode>('select');
  const [spacePanning, setSpacePanning] = useState(false);
  const [mobileSheet, setMobileSheet] = useState<SidebarTab | 'inspector' | null>(null);
  const [mobileSheetDetent, setMobileSheetDetent] = useState<'mini' | 'half' | 'full'>('half');
  const [mobileSheetDragPct, setMobileSheetDragPct] = useState<number | null>(null);
  const workspaceRef = useRef<HTMLDivElement | null>(null);
  const mobileSheetDragRef = useRef<{
    active: boolean;
    startY: number;
    startPct: number;
    lastY: number;
    lastTime: number;
    moved: boolean;
  }>({ active: false, startY: 0, startPct: 50, lastY: 0, lastTime: 0, moved: false });
  const [showSafeZones, setShowSafeZones] = useState(false);
  const [showGrid, setShowGrid] = useState(false);
  const [showThirds, setShowThirds] = useState(false);
  const [snapToGrid, setSnapToGrid] = useState(true);
  const [gridSize, setGridSize] = useState(40);
  const [autoScaleOnResize, setAutoScaleOnResize] = useState(true);
  const [zoom, setZoom] = useState<number>(() =>
    computeFitZoom(INITIAL_CANVAS.width, INITIAL_CANVAS.height, true)
  );
  const [exportOpen, setExportOpen] = useState(false);
  const [exportInitialScope, setExportInitialScope] = useState<'active' | 'selection'>('active');
  const [exportInitialTransparent, setExportInitialTransparent] = useState(false);
  const [saveTemplateOpen, setSaveTemplateOpen] = useState(false);
  const [projectsOpen, setProjectsOpen] = useState(false);
  const [projects, setProjects] = useState<SavedProjectMeta[]>([]);
  const [activeProjectId, setActiveProjectId] = useState<string | null>(null);
  const [projectsLoading, setProjectsLoading] = useState(false);
  const [projectsSaving, setProjectsSaving] = useState(false);
  const [brandKit, setBrandKit] = useState<BrandKit>(DEFAULT_BRAND_KIT);
  const [brandKitOpen, setBrandKitOpen] = useState(false);
  const [carouselGridOpen, setCarouselGridOpen] = useState(false);
  const [topMenuOpen, setTopMenuOpen] = useState(false);
  const topMenuRef = useRef<HTMLDivElement | null>(null);
  const [clipboardLayers, setClipboardLayers] = useState<CanvasLayer[]>([]);
  const [copiedStyle, setCopiedStyle] = useState<CopiedLayerStyle | null>(null);
  const [savedTextStyles, setSavedTextStyles] = useState<SavedTextStyle[]>(() =>
    loadSavedTextStyles()
  );
  const [customTextEffects, setCustomTextEffects] = useState<CustomTextEffectPreset[]>(() =>
    loadCustomTextEffectPresets()
  );
  const [customFontPairings, setCustomFontPairings] = useState<FontPairingItem[]>(() =>
    loadCustomFontPairings()
  );
  const [fontPairingModalOpen, setFontPairingModalOpen] = useState(false);
  const [fontPairingSeedLayers, setFontPairingSeedLayers] = useState<[TextLayer, TextLayer] | null>(
    null
  );
  const [customEffectModalOpen, setCustomEffectModalOpen] = useState(false);
  const [customEffectSeedLayer, setCustomEffectSeedLayer] = useState<TextLayer | null>(null);
  const [commandOpen, setCommandOpen] = useState(false);
  const [commandTab, setCommandTab] = useState<'commands' | 'shortcuts'>('commands');
  const [contextMenu, setContextMenu] = useState<ContextMenuState | null>(null);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [savedElements, setSavedElements] = useState<SavedElement[]>([]);
  const [graphicPresets, setGraphicPresets] = useState<GraphicPreset[]>(() =>
    loadLocalGraphicPresets()
  );
  const [saveGraphicModalOpen, setSaveGraphicModalOpen] = useState(false);
  const [customTemplates, setCustomTemplates] = useState<TextTemplate[]>([]);
  const [publicTemplates, setPublicTemplates] = useState<TextTemplate[]>([]);
  const [publicElements, setPublicElements] = useState<SavedElement[]>([]);
  const [publicTextPresets, setPublicTextPresets] = useState<CustomTextEffectPreset[]>([]);
  const [publicFontPairings, setPublicFontPairings] = useState<FontPairingItem[]>([]);
  const [uploadingElement, setUploadingElement] = useState(false);
  const [authUser, setAuthUser] = useState<User | null>(null);
  const [authBusy, setAuthBusy] = useState(false);
  const [cloudLoading, setCloudLoading] = useState(false);
  const migratedUidsRef = useRef<Set<string>>(new Set());
  const migratedAdminPublicRef = useRef<Set<string>>(new Set());
  const customTextEffectsRef = useRef<CustomTextEffectPreset[]>(customTextEffects);
  customTextEffectsRef.current = customTextEffects;
  const customFontPairingsRef = useRef<FontPairingItem[]>(customFontPairings);
  customFontPairingsRef.current = customFontPairings;
  const userZoomedRef = useRef(false);

  const isAdmin = useMemo(() => isAdminUser(authUser), [authUser]);

  const mergedCustomTemplates = useMemo(() => {
    const seen = new Set<string>();
    const out: TextTemplate[] = [];
    for (const tpl of publicTemplates) {
      if (seen.has(tpl.id)) continue;
      seen.add(tpl.id);
      out.push({ ...tpl, isCustom: true, isGlobal: true, source: 'global' });
    }
    for (const tpl of customTemplates) {
      if (seen.has(tpl.id)) continue;
      seen.add(tpl.id);
      out.push(tpl);
    }
    return out;
  }, [publicTemplates, customTemplates]);

  const mergedSavedElements = useMemo(() => {
    const seen = new Set<string>();
    const out: SavedElement[] = [];
    for (const el of publicElements) {
      if (seen.has(el.id)) continue;
      seen.add(el.id);
      out.push({ ...el, isGlobal: true, source: 'global' });
    }
    for (const el of savedElements) {
      if (seen.has(el.id)) continue;
      seen.add(el.id);
      out.push(el);
    }
    return out;
  }, [publicElements, savedElements]);

  const mergedCustomTextEffects = useMemo(() => {
    const seen = new Set<string>();
    const out: CustomTextEffectPreset[] = [];
    for (const fx of publicTextPresets) {
      if (seen.has(fx.id)) continue;
      seen.add(fx.id);
      out.push({ ...fx, isGlobal: true, source: 'global' });
    }
    for (const fx of customTextEffects) {
      if (seen.has(fx.id)) continue;
      seen.add(fx.id);
      out.push(fx);
    }
    return out;
  }, [publicTextPresets, customTextEffects]);

  const mergedFontPairings = useMemo(() => {
    const seen = new Set<string>();
    const out: FontPairingItem[] = [];
    for (const pair of publicFontPairings) {
      if (seen.has(pair.id)) continue;
      seen.add(pair.id);
      out.push({ ...pair, isCustom: true, isGlobal: true, source: 'global' });
    }
    for (const pair of customFontPairings) {
      if (seen.has(pair.id)) continue;
      seen.add(pair.id);
      out.push({ ...pair, isCustom: true });
    }
    return out;
  }, [publicFontPairings, customFontPairings]);

  // Google Fonts Catalog
  const [fonts, setFonts] = useState<GoogleFontMeta[]>([]);
  const [fontsLoading, setFontsLoading] = useState(true);
  const [fontsSource, setFontsSource] = useState<'live' | 'fallback'>('live');

  // Undo / Redo Stacks (scoped to active slide)
  const [undoStack, setUndoStack] = useState<CanvasLayer[][]>([]);
  const [redoStack, setRedoStack] = useState<CanvasLayer[][]>([]);
  const lastLiveUndoTimeRef = useRef(0);

  // Toast
  const [toast, setToast] = useState<{ text: string; tone?: 'info' | 'error' } | null>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const stageHandleRef = useRef<CanvasStageHandle | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const svgInputRef = useRef<HTMLInputElement | null>(null);
  const replaceImageInputRef = useRef<HTMLInputElement | null>(null);
  const replaceImageTargetIdRef = useRef<string | null>(null);
  const elementInputRef = useRef<HTMLInputElement | null>(null);

  const activeSlideIndex = useMemo(() => {
    const idx = slides.findIndex((s) => s.id === activeSlideId);
    return idx >= 0 ? idx : 0;
  }, [slides, activeSlideId]);

  const activeSlide = slides[activeSlideIndex] || slides[0];
  const canvas = activeSlide.canvas;
  const layers = activeSlide.layers;

  const layersRef = useRef<CanvasLayer[]>(layers);
  layersRef.current = layers;
  const activeSlideIdRef = useRef<string>(activeSlide.id);
  activeSlideIdRef.current = activeSlide.id;
  const slidesRef = useRef<Slide[]>(slides);
  slidesRef.current = slides;

  const fontsMap = useMemo(() => {
    const map = new Map<string, GoogleFontMeta>();
    for (const f of fonts) map.set(f.family, f);
    return map;
  }, [fonts]);

  const showToast = useCallback((text: string, tone: 'info' | 'error' = 'info') => {
    setToast({ text, tone });
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setToast(null), 2600);
  }, []);

  // Load Google Fonts
  useEffect(() => {
    let active = true;
    fetchGoogleFontsCatalog()
      .then((res) => {
        if (!active) return;
        setFonts(res.fonts);
        setFontsSource(res.source);
      })
      .catch(() => {
        if (!active) return;
        showToast('Font catalog is using the fallback collection.', 'error');
      })
      .finally(() => {
        if (active) setFontsLoading(false);
      });
    return () => {
      active = false;
    };
  }, [showToast]);

  // Restore saved local draft on startup
  useEffect(() => {
    let active = true;
    loadDraft()
      .then((draft) => {
        if (!active) return;
        if (draft && draft.slides.length > 0) {
          const targetSlide =
            draft.slides.find((s) => s.id === draft.activeSlideId) || draft.slides[0];
          setTitle(draft.title || 'Untitled Design');
          setSlides(draft.slides);
          setActiveSlideId(targetSlide.id);
          setZoom(computeFitZoom(targetSlide.canvas.width, targetSlide.canvas.height, true));
          const hasContent = draft.slides.some((s) => s.layers.length > 0);
          if (hasContent) {
            setDraftSavedLabel('Browser draft restored');
            showToast('Latest draft restored from browser.');
          }
        }
      })
      .finally(() => {
        if (active) setDraftHydrated(true);
      });
    loadSavedElements().then((items) => {
      if (active) setSavedElements(items);
    });
    loadCustomTemplates().then((items) => {
      if (active) setCustomTemplates(items);
    });
    loadLocalProjectsMeta().then((items) => {
      if (active) setProjects(items);
    });
    loadLocalBrandKit().then((kit) => {
      if (active && kit) setBrandKit(kit);
    });

    // Fetch public admin-published library on startup (available to guests & logged-in users alike)
    Promise.allSettled([
      fetchPublicTemplates(),
      fetchPublicElements(),
      fetchPublicTextPresets(),
      fetchPublicFontPairings(),
    ]).then(([tplRes, elRes, fxRes, pairRes]) => {
      if (!active) return;
      if (tplRes.status === 'fulfilled') setPublicTemplates(tplRes.value);
      if (elRes.status === 'fulfilled') setPublicElements(elRes.value);
      if (fxRes.status === 'fulfilled') setPublicTextPresets(fxRes.value);
      if (pairRes.status === 'fulfilled') setPublicFontPairings(pairRes.value);
    });

    return () => {
      active = false;
    };
  }, [showToast]);

  // Sync elements, custom templates, projects & Brand Kit with Firebase Firestore when signed in
  useEffect(() => {
    let active = true;
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (!active) return;
      setAuthUser(user);

      if (!user) {
        setCloudLoading(false);
        setProjectsLoading(false);
        const [localEls, localTpls, localPrjs, localKit] = await Promise.all([
          loadSavedElements(),
          loadCustomTemplates(),
          loadLocalProjectsMeta(),
          loadLocalBrandKit(),
        ]);
        if (!active) return;
        setSavedElements(localEls);
        setCustomTemplates(localTpls);
        setGraphicPresets(loadLocalGraphicPresets());
        setProjects(localPrjs);
        if (localKit) setBrandKit(localKit);
        return;
      }

      setCloudLoading(true);
      setProjectsLoading(true);
      try {
        let [cloudTpls, cloudEls, cloudPrjs, cloudKit, cloudGraphics] = await Promise.all([
          fetchCloudTemplates(user.uid),
          fetchCloudElements(user.uid),
          fetchCloudProjectsMeta(user.uid),
          fetchCloudBrandKit(user.uid),
          fetchCloudGraphicPresets(user.uid),
        ]);

        if (!migratedUidsRef.current.has(user.uid)) {
          migratedUidsRef.current.add(user.uid);
          const [localEls, localTpls] = await Promise.all([
            loadSavedElements(),
            loadCustomTemplates(),
          ]);
          const localOnlyEls = localEls.filter((x) => x.source !== 'cloud');
          const localOnlyTpls = localTpls.filter((x) => x.source !== 'cloud');
          const { migratedElements, migratedTemplates } = await migrateLocalAssetsToCloud(
            user.uid,
            localOnlyEls,
            localOnlyTpls,
            new Set(cloudEls.map((x) => x.id)),
            new Set(cloudTpls.map((x) => x.id))
          );

          if (migratedElements > 0 || migratedTemplates > 0) {
            [cloudTpls, cloudEls] = await Promise.all([
              fetchCloudTemplates(user.uid),
              fetchCloudElements(user.uid),
            ]);
            if (active) {
              showToast('Local library synced to the cloud.');
            }
          }
        }

        if (!active) return;
        setCustomTemplates(cloudTpls);
        setSavedElements(cloudEls);
        setProjects(cloudPrjs);
        {
          const localGraphics = loadLocalGraphicPresets();
          const mergedMap = new Map<string, GraphicPreset>();
          for (const gp of localGraphics) {
            mergedMap.set(gp.id, gp);
          }
          for (const gp of cloudGraphics) {
            mergedMap.set(gp.id, { ...gp, source: 'cloud' });
          }
          const mergedGraphics = Array.from(mergedMap.values()).sort(
            (a, b) => (b.updatedAt || b.createdAt) - (a.updatedAt || a.createdAt)
          );
          setGraphicPresets(mergedGraphics);
          saveLocalGraphicPresets(mergedGraphics);
        }
        if (cloudKit) {
          setBrandKit(cloudKit);
          void saveLocalBrandKit(cloudKit);
        }

        // One-time idempotent auto-publish of verified admin's existing assets to public collections
        if (isAdminUser(user) && !migratedAdminPublicRef.current.has(user.uid)) {
          migratedAdminPublicRef.current.add(user.uid);
          try {
            const [pubTpls, pubEls, pubFx, pubPairs] = await Promise.all([
              fetchPublicTemplates().catch(() => [] as TextTemplate[]),
              fetchPublicElements().catch(() => [] as SavedElement[]),
              fetchPublicTextPresets().catch(() => [] as CustomTextEffectPreset[]),
              fetchPublicFontPairings().catch(() => [] as FontPairingItem[]),
            ]);
            const localFx = customTextEffectsRef.current.filter((p) => !p.isGlobal);
            const localPairs = customFontPairingsRef.current.filter((p) => !p.isGlobal);
            const result = await migrateAdminAssetsToPublic(
              user.uid,
              cloudTpls,
              cloudEls,
              localFx,
              new Set(pubTpls.map((x) => x.id)),
              new Set(pubEls.map((x) => x.id)),
              new Set(pubFx.map((x) => x.id)),
              localPairs,
              new Set(pubPairs.map((x) => x.id))
            );
            const [nextPubTpls, nextPubEls, nextPubFx, nextPubPairs] =
              result.templates > 0 || result.elements > 0 || result.presets > 0 || result.pairings > 0
                ? await Promise.all([
                    fetchPublicTemplates(),
                    fetchPublicElements(),
                    fetchPublicTextPresets(),
                    fetchPublicFontPairings(),
                  ])
                : [pubTpls, pubEls, pubFx, pubPairs];
            if (active) {
              setPublicTemplates(nextPubTpls);
              setPublicElements(nextPubEls);
              setPublicTextPresets(nextPubFx);
              setPublicFontPairings(nextPubPairs);
              const total = result.templates + result.elements + result.presets + result.pairings;
              if (total > 0) {
                showToast(`Published ${total} existing admin item${total > 1 ? 's' : ''} for all users.`);
              }
            }
          } catch {
            // Leave existing public state intact if migration encounters a network issue
          }
        }

        // Refresh local cache quietly for faster startup offline
        for (const el of cloudEls.slice(0, 30)) {
          void saveElementItem({ ...el, source: 'cloud' });
        }
        for (const tpl of cloudTpls.slice(0, 40)) {
          void saveCustomTemplateLocal({ ...tpl, source: 'cloud' });
        }
      } catch {
        if (active) {
          showToast('Failed to load cloud library. Showing local data.', 'error');
        }
      } finally {
        if (active) {
          setCloudLoading(false);
          setProjectsLoading(false);
        }
      }
    });

    return () => {
      active = false;
      unsubscribe();
    };
  }, [showToast]);

  const handleSignInGoogle = useCallback(async () => {
    setAuthBusy(true);
    try {
      await signInWithGoogle();
      showToast('Signed in with Google.');
    } catch (err) {
      const msg = (err as Error)?.message || '';
      if (!msg.includes('popup-closed-by-user')) {
        showToast('Google sign-in failed. Please try again.', 'error');
      }
    } finally {
      setAuthBusy(false);
    }
  }, [showToast]);

  const handleSignOut = useCallback(async () => {
    setAuthBusy(true);
    try {
      await signOutUser();
      showToast('Signed out of cloud sync.');
    } catch {
      showToast('Failed to sign out.', 'error');
    } finally {
      setAuthBusy(false);
    }
  }, [showToast]);

  // Auto-save active draft locally (debounced)
  useEffect(() => {
    if (!draftHydrated) return;
    const timer = setTimeout(() => {
      saveDraft({
        version: 1,
        title,
        slides,
        activeSlideId,
        updatedAt: Date.now(),
      }).then(() => {
        const now = new Date();
        const hh = String(now.getHours()).padStart(2, '0');
        const mm = String(now.getMinutes()).padStart(2, '0');
        setDraftSavedLabel(`Saved locally ${hh}:${mm}`);
      });
    }, 800);
    return () => clearTimeout(timer);
  }, [draftHydrated, title, slides, activeSlideId]);

  const setActiveLayers = useCallback(
    (updater: CanvasLayer[] | ((prev: CanvasLayer[]) => CanvasLayer[])) => {
      const targetId = activeSlideIdRef.current;
      setSlides((prevSlides) =>
        prevSlides.map((s) => {
          if (s.id !== targetId) return s;
          const nextLayers = typeof updater === 'function' ? updater(s.layers) : updater;
          return { ...s, layers: nextLayers };
        })
      );
    },
    []
  );

  const isMobilePanelOpen = Boolean(mobileSheet);

  const handleFitZoom = useCallback(() => {
    userZoomedRef.current = false;
    setZoom(
      computeFitZoom(
        canvas.width,
        canvas.height,
        desktopDrawerOpen,
        leftPanelVisible,
        rightPanelVisible,
        isMobilePanelOpen
      )
    );
  }, [
    canvas.width,
    canvas.height,
    desktopDrawerOpen,
    leftPanelVisible,
    rightPanelVisible,
    isMobilePanelOpen,
  ]);

  const handleManualZoom = useCallback((nextZoom: number) => {
    userZoomedRef.current = true;
    setZoom(Math.max(0.14, Math.min(2.5, Math.round(nextZoom * 100) / 100)));
  }, []);

  // Keep canvas fitted cleanly on viewport/orientation changes and panel toggles
  useEffect(() => {
    let rafId = 0;
    const onResize = () => {
      if (rafId) cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(() => {
        if (window.innerWidth >= 1024) {
          setMobileSheet(null);
        }
        if (!userZoomedRef.current) {
          setZoom(
            computeFitZoom(
              canvas.width,
              canvas.height,
              desktopDrawerOpen,
              leftPanelVisible,
              rightPanelVisible,
              window.innerWidth < 1024 && Boolean(mobileSheet)
            )
          );
        }
      });
    };
    window.addEventListener('resize', onResize);
    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      window.removeEventListener('resize', onResize);
    };
  }, [
    canvas.width,
    canvas.height,
    desktopDrawerOpen,
    leftPanelVisible,
    rightPanelVisible,
    mobileSheet,
  ]);

  useEffect(() => {
    if (!userZoomedRef.current && window.innerWidth >= 1024) {
      setZoom(
        computeFitZoom(
          canvas.width,
          canvas.height,
          desktopDrawerOpen,
          leftPanelVisible,
          rightPanelVisible,
          false
        )
      );
    }
  }, [desktopDrawerOpen, leftPanelVisible, rightPanelVisible, canvas.width, canvas.height]);

  // Auto-fit canvas smoothly whenever mobile split-panel opens or closes
  useEffect(() => {
    if (window.innerWidth >= 1024) return;
    userZoomedRef.current = false;
    setZoom(
      computeFitZoom(
        canvas.width,
        canvas.height,
        desktopDrawerOpen,
        leftPanelVisible,
        rightPanelVisible,
        isMobilePanelOpen
      )
    );
  }, [
    isMobilePanelOpen,
    canvas.width,
    canvas.height,
    desktopDrawerOpen,
    leftPanelVisible,
    rightPanelVisible,
  ]);

  // Exit blur overlay when selection moves away from that layer
  useEffect(() => {
    if (blurOverlayLayerId && !selectedLayerIds.includes(blurOverlayLayerId)) {
      setBlurOverlayLayerId(null);
      setActiveBlurStackItemId(null);
    }
  }, [blurOverlayLayerId, selectedLayerIds]);

  // -------------------------------------------------------------------------
  // Slide Deck Actions
  // -------------------------------------------------------------------------

  const handleSelectSlide = useCallback(
    (id: string) => {
      if (id === activeSlideIdRef.current) return;
      const target = slidesRef.current.find((s) => s.id === id);
      if (!target) return;
      setActiveSlideId(id);
      setSelectedLayerIds([]);
      setUndoStack([]);
      setRedoStack([]);
      if (!userZoomedRef.current) {
        setZoom(computeFitZoom(target.canvas.width, target.canvas.height, desktopDrawerOpen));
      }
    },
    [desktopDrawerOpen]
  );

  const handleAddSlide = useCallback(() => {
    const newSlide = createSlide(slidesRef.current.length + 1, canvas);
    setSlides((prev) => [...prev, newSlide]);
    setActiveSlideId(newSlide.id);
    setSelectedLayerIds([]);
    setUndoStack([]);
    setRedoStack([]);
    showToast(`Slide ${slidesRef.current.length + 1} added.`);
  }, [canvas, showToast]);

  const handleDuplicateSlide = useCallback(
    (id: string) => {
      const idx = slidesRef.current.findIndex((s) => s.id === id);
      if (idx === -1) return;
      const source = slidesRef.current[idx];
      const clonedLayers: CanvasLayer[] = source.layers.map((l) => ({
        ...l,
        id: makeLayerId(l.type === 'text' ? 'txt' : l.type === 'image' ? 'img' : 'shp'),
      }));
      const copy: Slide = {
        id: `slide-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
        name: `${source.name} (Copy)`,
        canvas: {
          ...source.canvas,
          backgroundGradient: cloneGradientFill(source.canvas.backgroundGradient),
        },
        layers: clonedLayers,
      };
      setSlides((prev) => {
        const next = [...prev];
        next.splice(idx + 1, 0, copy);
        return next;
      });
      setActiveSlideId(copy.id);
      setSelectedLayerIds([]);
      setUndoStack([]);
      setRedoStack([]);
      showToast(`Slide ${idx + 1} duplicated.`);
    },
    [showToast]
  );

  const handleDeleteSlide = useCallback(
    (id: string) => {
      if (slidesRef.current.length <= 1) return;
      const idx = slidesRef.current.findIndex((s) => s.id === id);
      if (idx === -1) return;
      const next = slidesRef.current.filter((s) => s.id !== id);
      setSlides(next);
      if (activeSlideIdRef.current === id) {
        const fallback = next[Math.min(idx, next.length - 1)];
        setActiveSlideId(fallback.id);
        setSelectedLayerIds([]);
        setUndoStack([]);
        setRedoStack([]);
      }
      showToast('Slide deleted.');
    },
    [showToast]
  );

  const handleReorderSlides = useCallback((fromIndex: number, toIndex: number) => {
    setSlides((prev) => {
      if (
        fromIndex < 0 ||
        toIndex < 0 ||
        fromIndex >= prev.length ||
        toIndex >= prev.length ||
        fromIndex === toIndex
      ) {
        return prev;
      }
      const next = [...prev];
      const [moved] = next.splice(fromIndex, 1);
      next.splice(toIndex, 0, moved);
      return next;
    });
  }, []);

  // -------------------------------------------------------------------------
  // Selection & Undo/Redo
  // -------------------------------------------------------------------------

  const handleSelectLayers = useCallback((ids: string[]) => {
    setSelectedLayerIds(ids);
    setEditingPathLayerId((prev) => (prev && ids.includes(prev) ? prev : null));
    setEditingWarpLayerId((prev) => (prev && ids.includes(prev) ? prev : null));
    setEditingFadeLayerId((prev) => (prev && ids.includes(prev) ? prev : null));
    setEditingClipPhotoId((prev) => (prev && ids.includes(prev) ? prev : null));
  }, []);

  const handleToggleSelectLayer = useCallback((id: string) => {
    setSelectedLayerIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  }, []);

  const handleSidebarSelectLayer = useCallback(
    (id: string, additive = false) => {
      if (additive) {
        handleToggleSelectLayer(id);
        return;
      }
      const target = layersRef.current.find((l) => l.id === id);
      if (target?.groupId) {
        const grouped = layersRef.current
          .filter((l) => l.groupId === target.groupId && l.visible)
          .map((l) => l.id);
        handleSelectLayers(grouped);
      } else {
        handleSelectLayers([id]);
      }
    },
    [handleSelectLayers, handleToggleSelectLayer]
  );

  const pushUndo = useCallback((snapshot?: CanvasLayer[]) => {
    const snap = (snapshot || layersRef.current).map((l) => ({ ...l }));
    setUndoStack((prev) => [...prev.slice(-29), snap]);
    setRedoStack([]);
  }, []);

  const handleUndo = useCallback(() => {
    setUndoStack((prev) => {
      if (prev.length === 0) return prev;
      const previous = prev[prev.length - 1];
      setRedoStack((r) => [...r.slice(-29), layersRef.current.map((l) => ({ ...l }))]);
      setActiveLayers(previous);
      return prev.slice(0, -1);
    });
  }, [setActiveLayers]);

  const handleRedo = useCallback(() => {
    setRedoStack((prev) => {
      if (prev.length === 0) return prev;
      const next = prev[prev.length - 1];
      setUndoStack((u) => [...u.slice(-29), layersRef.current.map((l) => ({ ...l }))]);
      setActiveLayers(next);
      return prev.slice(0, -1);
    });
  }, [setActiveLayers]);

  const handleResetCanvas = useCallback(async () => {
    const fresh = createSlide(1);
    setSlides([fresh]);
    setActiveSlideId(fresh.id);
    setActiveProjectId(null);
    setSelectedLayerIds([]);
    setUndoStack([]);
    setRedoStack([]);
    setTitle('Untitled Design');
    setMobileSheet(null);
    userZoomedRef.current = false;
    setZoom(computeFitZoom(INITIAL_CANVAS.width, INITIAL_CANVAS.height, desktopDrawerOpen));
    setDraftSavedLabel(null);
    await clearDraft();
    showToast('New canvas is ready.');
  }, [desktopDrawerOpen, showToast]);

  // -------------------------------------------------------------------------
  // Canvas & Layer Actions
  // -------------------------------------------------------------------------

  const handleUpdateCanvas = useCallback(
    (patch: Partial<CanvasConfig>) => {
      const targetId = activeSlideIdRef.current;
      setSlides((prevSlides) =>
        prevSlides.map((s) => {
          if (s.id !== targetId) return s;
          const nextCanvas = { ...s.canvas, ...patch };
          const resized =
            s.canvas.width !== nextCanvas.width || s.canvas.height !== nextCanvas.height;
          if (resized) {
            userZoomedRef.current = false;
            setZoom(computeFitZoom(nextCanvas.width, nextCanvas.height, desktopDrawerOpen));
            const nextLayers = s.layers.map((l) => {
              if (l.type !== 'image' || !l.patternConfig) return l;
              const wasFullCanvas =
                Math.abs(l.x) <= 4 &&
                Math.abs(l.y) <= 4 &&
                Math.abs(l.width - s.canvas.width) <= 8 &&
                Math.abs(l.height - s.canvas.height) <= 8;
              if (!wasFullCanvas) return l;
              const w = Math.max(64, Math.round(nextCanvas.width));
              const h = Math.max(64, Math.round(nextCanvas.height));
              return {
                ...l,
                x: 0,
                y: 0,
                width: w,
                height: h,
                naturalWidth: w,
                naturalHeight: h,
                src: buildPatternSvgDataUrl(l.patternConfig, w, h),
              };
            });
            return { ...s, canvas: nextCanvas, layers: nextLayers };
          }
          return { ...s, canvas: nextCanvas };
        })
      );
    },
    [desktopDrawerOpen]
  );

  const handleApplyPresetSize = useCallback(
    (presetId: string, width: number, height: number) => {
      const oldW = canvas.width;
      const oldH = canvas.height;
      const changed = oldW !== width || oldH !== height;

      if (changed && layersRef.current.length > 0) {
        const w = Math.max(64, Math.round(width));
        const h = Math.max(64, Math.round(height));
        const hasFullPattern = layersRef.current.some(
          (l) =>
            l.type === 'image' &&
            Boolean(l.patternConfig) &&
            Math.abs(l.x) <= 4 &&
            Math.abs(l.y) <= 4 &&
            Math.abs(l.width - oldW) <= 8 &&
            Math.abs(l.height - oldH) <= 8
        );
        if (autoScaleOnResize || hasFullPattern) {
          pushUndo();
          const base = autoScaleOnResize
            ? scaleLayersForResize(layersRef.current, oldW, oldH, width, height)
            : layersRef.current;
          const nextLayers = base.map((l, idx) => {
            const orig = layersRef.current[idx];
            if (l.type !== 'image' || !l.patternConfig) return l;
            const origFull =
              orig &&
              orig.type === 'image' &&
              Math.abs(orig.x) <= 4 &&
              Math.abs(orig.y) <= 4 &&
              Math.abs(orig.width - oldW) <= 8 &&
              Math.abs(orig.height - oldH) <= 8;
            if (!origFull && !autoScaleOnResize) return l;
            const targetW = origFull ? w : Math.max(64, Math.round(l.width));
            const targetH = origFull ? h : Math.max(64, Math.round(l.height));
            return {
              ...l,
              ...(origFull ? { x: 0, y: 0, width: w, height: h } : {}),
              naturalWidth: targetW,
              naturalHeight: targetH,
              src: buildPatternSvgDataUrl(l.patternConfig, targetW, targetH),
            };
          });
          setActiveLayers(nextLayers);
        }
      }

      handleUpdateCanvas({ presetId, width, height });
      showToast(
        changed && autoScaleOnResize && layersRef.current.length > 0
          ? `Canvas & layers scaled to ${width} × ${height} px.`
          : `Canvas resized to ${width} × ${height} px.`
      );
    },
    [autoScaleOnResize, canvas.height, canvas.width, handleUpdateCanvas, pushUndo, setActiveLayers, showToast]
  );

  const handleUpdateLayerLocal = useCallback(
    (id: string, patch: Partial<CanvasLayer>) => {
      setActiveLayers((prev) =>
        prev.map((l) => {
          if (l.id !== id) return l;
          const nextPatch = applyAutoFitPatch(l, patch);
          return { ...l, ...nextPatch } as CanvasLayer;
        })
      );
    },
    [setActiveLayers]
  );

  const handleUpdateLayerLive = useCallback(
    (id: string, patch: Partial<CanvasLayer>) => {
      const now = Date.now();
      if (now - lastLiveUndoTimeRef.current > 700) {
        pushUndo();
      }
      lastLiveUndoTimeRef.current = now;
      handleUpdateLayerLocal(id, patch);
    },
    [handleUpdateLayerLocal, pushUndo]
  );

  const handleCommitLayerUpdate = useCallback(
    (id: string, patch: Partial<CanvasLayer>, prevSnapshot?: CanvasLayer[]) => {
      pushUndo(prevSnapshot);
      setActiveLayers((prev) =>
        prev.map((l) => {
          if (l.id !== id) return l;
          const nextPatch = applyAutoFitPatch(l, patch);
          return { ...l, ...nextPatch } as CanvasLayer;
        })
      );
    },
    [pushUndo, setActiveLayers]
  );

  const handleFitTextBox = useCallback(
    (id: string) => {
      const target = layersRef.current.find((l): l is TextLayer => l.id === id && l.type === 'text');
      if (!target) return;
      const fitted = fitTextLayerBox({ ...target, autoFitBox: true }, { preserveWrapWidth: false });
      const nextX = computeAnchoredX(
        target.x,
        target.width,
        fitted.width,
        target.textAlign,
        target.rotation
      );
      handleCommitLayerUpdate(id, {
        x: nextX,
        width: fitted.width,
        height: fitted.height,
        autoFitBox: true,
      });
    },
    [handleCommitLayerUpdate]
  );

  const handleToggleBlurOverlay = useCallback(
    (layerId: string | null, stackItemId?: string | null) => {
      setBlurOverlayLayerId(layerId);
      setActiveBlurStackItemId(layerId ? stackItemId ?? null : null);
    },
    []
  );

  const handleUpdateBlurConfig = useCallback(
    (layerId: string, config: ImageBlurConfig, live = false) => {
      const activeGaussian = getBlurStack(config).find(
        (it) => it.enabled && it.mode === 'gaussian'
      );
      const patch: Partial<ImageLayer | TextLayer> = {
        blurConfig: config,
        blur: activeGaussian ? activeGaussian.amount : 0,
      };
      if (live) handleUpdateLayerLive(layerId, patch);
      else handleCommitLayerUpdate(layerId, patch);
    },
    [handleCommitLayerUpdate, handleUpdateLayerLive]
  );

  const handleCommitBatchUpdates = useCallback(
    (
      updates: Array<{ id: string; patch: Partial<CanvasLayer> }>,
      prevSnapshot?: CanvasLayer[]
    ) => {
      if (updates.length === 0) return;
      pushUndo(prevSnapshot);
      const patchMap = new Map(updates.map((u) => [u.id, u.patch]));
      setActiveLayers((prev) =>
        prev.map((l) => {
          const p = patchMap.get(l.id);
          return p ? ({ ...l, ...p } as CanvasLayer) : l;
        })
      );
    },
    [pushUndo, setActiveLayers]
  );

  const handlePreviewGlobalShadowAngle = useCallback(
    (angleDeg: number) => {
      const norm = Math.round(((angleDeg % 360) + 360) % 360);
      setGlobalShadowAngle(norm);
      if (!globalLightUndoSnapshotRef.current) {
        globalLightUndoSnapshotRef.current = layersRef.current;
      }
      const baseSnapshot = globalLightUndoSnapshotRef.current;
      const updates = buildGlobalLightUpdates(baseSnapshot, norm);
      if (updates.length === 0) return;
      const patchMap = new Map(updates.map((u) => [u.id, u.patch]));
      setActiveLayers(
        baseSnapshot.map((l) => {
          const p = patchMap.get(l.id);
          return p ? ({ ...l, ...p } as CanvasLayer) : l;
        })
      );
    },
    [setActiveLayers]
  );

  const handleApplyGlobalShadowAngle = useCallback(
    (angleDeg: number) => {
      const norm = Math.round(((angleDeg % 360) + 360) % 360);
      setGlobalShadowAngle(norm);
      const dragSnapshot = globalLightUndoSnapshotRef.current;
      globalLightUndoSnapshotRef.current = null;
      const baseLayers = dragSnapshot ?? layersRef.current;
      const updates = buildGlobalLightUpdates(baseLayers, norm);
      if (updates.length === 0) {
        if (!dragSnapshot) {
          showToast('All shadowed layers already match this angle.');
        }
        return;
      }
      pushUndo(baseLayers);
      const patchMap = new Map(updates.map((u) => [u.id, u.patch]));
      setActiveLayers(
        baseLayers.map((l) => {
          const p = patchMap.get(l.id);
          return p ? ({ ...l, ...p } as CanvasLayer) : l;
        })
      );
      showToast(`Shadow angle synced to ${norm}° (${updates.length} updated).`);
    },
    [pushUndo, setActiveLayers, showToast]
  );

  const handleAlignSelection = useCallback(
    (action: AlignAction) => {
      const patchMap = computeAlignmentPatches(layersRef.current, selectedLayerIds, canvas, action);
      if (patchMap.size === 0) return;
      const updates: Array<{ id: string; patch: Partial<CanvasLayer> }> = [];
      patchMap.forEach((patch, id) => updates.push({ id, patch }));
      handleCommitBatchUpdates(updates);
    },
    [canvas, handleCommitBatchUpdates, selectedLayerIds]
  );

  const handleBatchOpacity = useCallback(
    (opacity: number) => {
      const now = Date.now();
      if (now - lastLiveUndoTimeRef.current > 700) pushUndo();
      lastLiveUndoTimeRef.current = now;
      const idSet = new Set(selectedLayerIds);
      setActiveLayers((prev) =>
        prev.map((l) => (idSet.has(l.id) ? ({ ...l, opacity } as CanvasLayer) : l))
      );
    },
    [pushUndo, selectedLayerIds, setActiveLayers]
  );

  const handleDeleteLayer = useCallback(
    (id: string) => {
      pushUndo();
      setActiveLayers((prev) =>
        prev
          .filter((l) => l.id !== id)
          .map((l) =>
            l.type === 'image' && l.clipMaskId === id ? { ...l, clipMaskId: undefined } : l
          )
      );
      setSelectedLayerIds((prev) => prev.filter((sid) => sid !== id));
    },
    [pushUndo, setActiveLayers]
  );

  const handleDeleteSelected = useCallback(() => {
    if (selectedLayerIds.length === 0) return;
    pushUndo();
    const idSet = new Set(selectedLayerIds);
    setActiveLayers((prev) =>
      prev
        .filter((l) => !idSet.has(l.id))
        .map((l) =>
          l.type === 'image' && l.clipMaskId && idSet.has(l.clipMaskId)
            ? { ...l, clipMaskId: undefined }
            : l
        )
    );
    handleSelectLayers([]);
  }, [handleSelectLayers, pushUndo, selectedLayerIds, setActiveLayers]);

  const handleDuplicateLayer = useCallback(
    (id: string) => {
      const source = layersRef.current.find((l) => l.id === id);
      if (!source) return;
      pushUndo();
      const copy: CanvasLayer = {
        ...source,
        id: makeLayerId(source.type === 'text' ? 'txt' : source.type === 'image' ? 'img' : 'shp'),
        name: `${source.name} (Copy)`,
        x: Math.round(source.x + 24),
        y: Math.round(source.y + 24),
        locked: false,
      };
      setActiveLayers((prev) => [...prev, copy]);
      handleSelectLayers([copy.id]);
    },
    [handleSelectLayers, pushUndo, setActiveLayers]
  );

  const handleDuplicateSelected = useCallback(() => {
    if (selectedLayerIds.length === 0) return;
    const sources = layersRef.current.filter((l) => selectedLayerIds.includes(l.id));
    if (sources.length === 0) return;
    pushUndo();
    const copies: CanvasLayer[] = sources.map((source) => ({
      ...source,
      id: makeLayerId(source.type === 'text' ? 'txt' : source.type === 'image' ? 'img' : 'shp'),
      name: `${source.name} (Copy)`,
      x: Math.round(source.x + 24),
      y: Math.round(source.y + 24),
      locked: false,
    }));
    setActiveLayers((prev) => [...prev, ...copies]);
    handleSelectLayers(copies.map((c) => c.id));
  }, [handleSelectLayers, pushUndo, selectedLayerIds, setActiveLayers]);

  const handleDuplicateAtOffset = useCallback(
    (layerIds: string[], dx: number, dy: number, snapshot?: CanvasLayer[]) => {
      const sourcePool = snapshot || layersRef.current;
      const sources = sourcePool.filter((l) => layerIds.includes(l.id));
      if (sources.length === 0) return;
      pushUndo(snapshot);
      const groupIdMap = new Map<string, string>();
      const copies: CanvasLayer[] = sources.map((source) => {
        let nextGroupId = source.groupId;
        if (source.groupId) {
          if (!groupIdMap.has(source.groupId)) {
            groupIdMap.set(source.groupId, makeLayerId('grp'));
          }
          nextGroupId = groupIdMap.get(source.groupId);
        }
        return {
          ...source,
          id: makeLayerId(source.type === 'text' ? 'txt' : source.type === 'image' ? 'img' : 'shp'),
          name: `${source.name} (Copy)`,
          groupId: nextGroupId,
          x: Math.round(source.x + dx),
          y: Math.round(source.y + dy),
          locked: false,
        };
      });
      setActiveLayers((prev) => [...prev, ...copies]);
      handleSelectLayers(copies.map((c) => c.id));
      showToast(copies.length > 1 ? `Duplicated ${copies.length} layers` : 'Duplicated layer');
    },
    [handleSelectLayers, pushUndo, setActiveLayers, showToast]
  );

  const handleToggleVisibility = useCallback(
    (id: string) => {
      const target = layersRef.current.find((l) => l.id === id);
      if (!target) return;
      handleCommitLayerUpdate(id, { visible: !target.visible });
    },
    [handleCommitLayerUpdate]
  );

  const handleToggleLock = useCallback(
    (id: string) => {
      const target = layersRef.current.find((l) => l.id === id);
      if (!target) return;
      handleCommitLayerUpdate(id, { locked: !target.locked });
    },
    [handleCommitLayerUpdate]
  );

  const handleMoveLayer = useCallback(
    (id: string, direction: 'up' | 'down') => {
      const current = [...layersRef.current];
      const idx = current.findIndex((l) => l.id === id);
      if (idx === -1) return;
      const targetIdx = direction === 'up' ? idx + 1 : idx - 1;
      if (targetIdx < 0 || targetIdx >= current.length) return;
      pushUndo();
      const [item] = current.splice(idx, 1);
      current.splice(targetIdx, 0, item);
      setActiveLayers(current);
    },
    [pushUndo, setActiveLayers]
  );

  const handleReorderLayer = useCallback(
    (fromLayerIndex: number, toLayerIndex: number) => {
      const current = [...layersRef.current];
      if (
        fromLayerIndex < 0 ||
        toLayerIndex < 0 ||
        fromLayerIndex >= current.length ||
        toLayerIndex >= current.length ||
        fromLayerIndex === toLayerIndex
      ) {
        return;
      }
      pushUndo();
      const [moved] = current.splice(fromLayerIndex, 1);
      current.splice(toLayerIndex, 0, moved);
      setActiveLayers(current);
    },
    [pushUndo, setActiveLayers]
  );

  const handleBringToFront = useCallback(
    (id: string) => {
      const current = [...layersRef.current];
      const idx = current.findIndex((l) => l.id === id);
      if (idx === -1 || idx === current.length - 1) return;
      pushUndo();
      const [item] = current.splice(idx, 1);
      current.push(item);
      setActiveLayers(current);
    },
    [pushUndo, setActiveLayers]
  );

  const handleSendToBack = useCallback(
    (id: string) => {
      const current = [...layersRef.current];
      const idx = current.findIndex((l) => l.id === id);
      if (idx <= 0) return;
      pushUndo();
      const [item] = current.splice(idx, 1);
      current.unshift(item);
      setActiveLayers(current);
    },
    [pushUndo, setActiveLayers]
  );

  const handleApplyBackgroundToAllSlides = useCallback(() => {
    const bgColor = canvas.backgroundColor;
    const bgGrad = cloneGradientFill(canvas.backgroundGradient);
    setSlides((prev) =>
      prev.map((s) => ({
        ...s,
        canvas: {
          ...s.canvas,
          backgroundColor: bgColor,
          backgroundGradient: cloneGradientFill(bgGrad),
        },
      }))
    );
    showToast(`Background applied to all ${slidesRef.current.length} slides.`);
  }, [canvas.backgroundColor, canvas.backgroundGradient, showToast]);

  const handleApplyLayerToAllSlides = useCallback(
    (layerId: string) => {
      const source = layersRef.current.find((l) => l.id === layerId);
      if (!source) return;
      const totalSlides = slidesRef.current.length;
      if (totalSlides < 2) {
        showToast('Add another slide first to sync layers across your carousel.');
        return;
      }
      const activeId = activeSlideIdRef.current;
      const isFullPattern =
        source.type === 'image' &&
        Boolean(source.patternConfig) &&
        Math.abs(source.x) <= 4 &&
        Math.abs(source.y) <= 4 &&
        Math.abs(source.width - canvas.width) <= 8 &&
        Math.abs(source.height - canvas.height) <= 8;

      setSlides((prev) =>
        prev.map((s) => {
          if (s.id === activeId) return s;
          const cloned = structuredClone(source) as CanvasLayer;
          cloned.id = makeLayerId(
            source.type === 'image' && source.patternConfig ? 'pat' : source.type.slice(0, 3)
          );
          delete cloned.groupId;
          if (cloned.type === 'image') {
            delete cloned.clipMaskId;
          }
          if (isFullPattern && cloned.type === 'image' && cloned.patternConfig) {
            const w = Math.max(64, Math.round(s.canvas.width));
            const h = Math.max(64, Math.round(s.canvas.height));
            const bgPattern: ImageLayer = {
              ...cloned,
              x: 0,
              y: 0,
              width: w,
              height: h,
              rotation: 0,
              naturalWidth: w,
              naturalHeight: h,
              src: buildPatternSvgDataUrl(cloned.patternConfig, w, h),
            };
            const withoutOldFullPattern = s.layers.filter(
              (l) =>
                !(
                  l.type === 'image' &&
                  Boolean(l.patternConfig) &&
                  Math.abs(l.x) <= 4 &&
                  Math.abs(l.y) <= 4 &&
                  Math.abs(l.width - s.canvas.width) <= 8 &&
                  Math.abs(l.height - s.canvas.height) <= 8
                )
            );
            return { ...s, layers: [bgPattern, ...withoutOldFullPattern] };
          }
          return { ...s, layers: [...s.layers, cloned] };
        })
      );
      showToast(
        isFullPattern
          ? `Pattern synced to all ${totalSlides} slides.`
          : `"${source.name}" copied to all ${totalSlides - 1} other slide${totalSlides - 1 > 1 ? 's' : ''}.`
      );
    },
    [canvas.height, canvas.width, showToast]
  );

  const handleRenameLayer = useCallback(
    (id: string, name: string) => {
      const clean = name.trim().slice(0, 60);
      if (!clean) return;
      handleCommitLayerUpdate(id, { name: clean });
    },
    [handleCommitLayerUpdate]
  );

  const handleGroupSelected = useCallback(() => {
    if (selectedLayerIds.length < 2) return;
    const newGroupId = `grp-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`;
    const idSet = new Set(selectedLayerIds);
    pushUndo();
    setActiveLayers((prev) =>
      prev.map((l) => (idSet.has(l.id) ? ({ ...l, groupId: newGroupId } as CanvasLayer) : l))
    );
    showToast(`${selectedLayerIds.length} layers grouped.`);
  }, [pushUndo, selectedLayerIds, setActiveLayers, showToast]);

  const handleUngroupSelected = useCallback(() => {
    if (selectedLayerIds.length === 0) return;
    const selectedGroupIds = new Set(
      layersRef.current
        .filter((l) => selectedLayerIds.includes(l.id) && l.groupId)
        .map((l) => l.groupId as string)
    );
    if (selectedGroupIds.size === 0) return;
    pushUndo();
    setActiveLayers((prev) =>
      prev.map((l) => {
        if (l.groupId && selectedGroupIds.has(l.groupId)) {
          const next = { ...l } as CanvasLayer;
          delete next.groupId;
          return next;
        }
        return l;
      })
    );
    showToast('Layer group ungrouped.');
  }, [pushUndo, selectedLayerIds, setActiveLayers, showToast]);

  const handleCopyLayers = useCallback(() => {
    if (selectedLayerIds.length === 0) return;
    const items = layersRef.current
      .filter((l) => selectedLayerIds.includes(l.id))
      .map((l) => ({ ...l } as CanvasLayer));
    if (items.length === 0) return;
    setClipboardLayers(items);
    showToast(items.length > 1 ? `${items.length} layers copied.` : 'Layer copied.');
  }, [selectedLayerIds, showToast]);

  const handleCutLayers = useCallback(() => {
    if (selectedLayerIds.length === 0) return;
    const items = layersRef.current
      .filter((l) => selectedLayerIds.includes(l.id))
      .map((l) => ({ ...l } as CanvasLayer));
    if (items.length === 0) return;
    setClipboardLayers(items);
    handleDeleteSelected();
    showToast(items.length > 1 ? `${items.length} layers cut.` : 'Layer cut.');
  }, [handleDeleteSelected, selectedLayerIds, showToast]);

  const handlePasteLayers = useCallback(() => {
    if (clipboardLayers.length === 0) return;
    pushUndo();
    const groupMap = new Map<string, string>();
    const pasted: CanvasLayer[] = clipboardLayers.map((src) => {
      let nextGroupId: string | undefined;
      if (src.groupId) {
        nextGroupId = groupMap.get(src.groupId);
        if (!nextGroupId) {
          nextGroupId = `grp-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`;
          groupMap.set(src.groupId, nextGroupId);
        }
      }
      return {
        ...src,
        id: makeLayerId(src.type === 'text' ? 'txt' : src.type === 'image' ? 'img' : 'shp'),
        groupId: nextGroupId,
        x: Math.round(src.x + 24),
        y: Math.round(src.y + 24),
        locked: false,
      } as CanvasLayer;
    });
    setActiveLayers((prev) => [...prev, ...pasted]);
    handleSelectLayers(pasted.map((l) => l.id));
    showToast(pasted.length > 1 ? `${pasted.length} layers pasted.` : 'Layer pasted.');
  }, [clipboardLayers, handleSelectLayers, pushUndo, setActiveLayers, showToast]);

  // Saved Projects (Cloud + Local IndexedDB)
  const handleSaveProject = useCallback(
    async (asNew: boolean) => {
      setProjectsSaving(true);
      try {
        let thumb = '';
        if (stageHandleRef.current) {
          try {
            const thumbScale = Math.min(0.4, 360 / Math.max(1, canvas.width));
            thumb = await stageHandleRef.current.exportToDataUrl({
              format: 'jpeg',
              quality: 0.65,
              scale: Math.max(0.15, thumbScale),
            });
          } catch {
            thumb = '';
          }
        }

        const isUpdatingExisting = !asNew && Boolean(activeProjectId);
        const targetId = isUpdatingExisting
          ? (activeProjectId as string)
          : `prj-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
        const now = Date.now();
        const existingMeta = projects.find((p) => p.id === targetId);
        const projectObj: SavedProject = {
          id: targetId,
          title: title.trim() || 'Untitled Design',
          slideCount: slidesRef.current.length,
          width: slidesRef.current[0].canvas.width,
          height: slidesRef.current[0].canvas.height,
          thumbnailDataUrl: thumb,
          activeSlideId: activeSlideIdRef.current,
          createdAt: existingMeta?.createdAt || now,
          updatedAt: now,
          source: authUser ? 'cloud' : 'local',
          slides: slidesRef.current,
        };

        let meta: SavedProjectMeta;
        if (authUser) {
          meta = await saveCloudProject(authUser.uid, projectObj, isUpdatingExisting);
          await saveLocalProject({ ...projectObj, ...meta, source: 'cloud' });
        } else {
          await saveLocalProject(projectObj);
          const { slides: _s, ...localMeta } = projectObj;
          meta = localMeta;
        }

        setActiveProjectId(meta.id);
        setProjects((prev) => [meta, ...prev.filter((p) => p.id !== meta.id)]);
        showToast(
          authUser
            ? `Project “${meta.title}” saved to cloud.`
            : `Project “${meta.title}” saved locally.`
        );
      } catch (err) {
        showToast((err as Error).message || 'Failed to save project.', 'error');
      } finally {
        setProjectsSaving(false);
      }
    },
    [activeProjectId, authUser, canvas.width, projects, showToast, title]
  );

  const handleOpenProject = useCallback(
    async (id: string) => {
      setProjectsLoading(true);
      try {
        let loaded: SavedProject | null = null;
        if (authUser) {
          loaded = await loadCloudProject(authUser.uid, id);
        }
        if (!loaded) {
          loaded = await loadLocalProject(id);
        }
        if (!loaded || loaded.slides.length === 0) {
          showToast('Project not found.', 'error');
          return;
        }
        const targetSlide =
          loaded.slides.find((s) => s.id === loaded!.activeSlideId) || loaded.slides[0];
        setTitle(loaded.title || 'Untitled Design');
        setSlides(loaded.slides);
        setActiveSlideId(targetSlide.id);
        setActiveProjectId(loaded.id);
        setSelectedLayerIds([]);
        setUndoStack([]);
        setRedoStack([]);
        userZoomedRef.current = false;
        setZoom(computeFitZoom(targetSlide.canvas.width, targetSlide.canvas.height, desktopDrawerOpen));
        setProjectsOpen(false);
        showToast(`Opened project “${loaded.title}”.`);
      } catch (err) {
        showToast((err as Error).message || 'Failed to open project.', 'error');
      } finally {
        setProjectsLoading(false);
      }
    },
    [authUser, desktopDrawerOpen, showToast]
  );

  const handleRenameProject = useCallback(
    async (id: string, nextTitle: string) => {
      const clean = nextTitle.trim().slice(0, 80) || 'Untitled Design';
      try {
        if (authUser) {
          await renameCloudProject(authUser.uid, id, clean);
        }
        const local = await loadLocalProject(id);
        if (local) {
          await saveLocalProject({ ...local, title: clean, updatedAt: Date.now() });
        }
        setProjects((prev) =>
          prev.map((p) => (p.id === id ? { ...p, title: clean, updatedAt: Date.now() } : p))
        );
        if (activeProjectId === id) setTitle(clean);
        showToast('Project name updated.');
      } catch {
        showToast('Failed to rename project.', 'error');
      }
    },
    [activeProjectId, authUser, showToast]
  );

  const handleDeleteProject = useCallback(
    async (id: string) => {
      try {
        if (authUser) {
          await deleteCloudProject(authUser.uid, id);
        }
        await deleteLocalProject(id);
        setProjects((prev) => prev.filter((p) => p.id !== id));
        if (activeProjectId === id) setActiveProjectId(null);
        showToast('Project deleted.');
      } catch {
        showToast('Failed to delete project.', 'error');
      }
    },
    [activeProjectId, authUser, showToast]
  );

  // Brand Kit handlers
  const handleSaveBrandKit = useCallback(
    async (nextKit: BrandKit) => {
      let saved = nextKit;
      if (authUser) {
        saved = await saveCloudBrandKit(authUser.uid, nextKit);
      } else {
        saved = { ...nextKit, updatedAt: Date.now(), source: 'local' };
      }
      await saveLocalBrandKit(saved);
      setBrandKit(saved);
      showToast(authUser ? 'Brand Kit saved to cloud.' : 'Brand Kit saved locally.');
    },
    [authUser, showToast]
  );

  const handleSaveCustomSwatch = useCallback(
    (hex: string) => {
      const clean = hex.trim().toUpperCase();
      if (!/^#[0-9A-F]{6}$/.test(clean)) return;
      if (brandKit.colors.includes(clean)) {
        showToast(`${clean} is already in Brand Kit.`);
        return;
      }
      if (brandKit.colors.length >= 24) {
        showToast('Maximum of 24 colors in Brand Kit.', 'error');
        return;
      }
      const nextKit: BrandKit = {
        ...brandKit,
        colors: [...brandKit.colors, clean],
        updatedAt: Date.now(),
      };
      setBrandKit(nextKit);
      void saveLocalBrandKit(nextKit);
      if (authUser) {
        void saveCloudBrandKit(authUser.uid, nextKit).catch(() => {});
      }
      showToast(`Color ${clean} saved to Brand Kit.`);
    },
    [authUser, brandKit, showToast]
  );

  const handleInsertBrandLogo = useCallback(
    (logoSrc: string, naturalWidth: number, naturalHeight: number, name: string) => {
      const maxDim = Math.min(canvas.width, canvas.height) * 0.22;
      const ratio = Math.min(maxDim / Math.max(1, naturalWidth), maxDim / Math.max(1, naturalHeight), 1);
      const width = Math.max(48, Math.round(naturalWidth * ratio));
      const height = Math.max(48, Math.round(naturalHeight * ratio));

      const imgLayer: ImageLayer = {
        id: makeLayerId('img'),
        type: 'image',
        name: name || 'Brand Logo',
        src: logoSrc,
        naturalWidth,
        naturalHeight,
        x: Math.round((canvas.width - width) / 2),
        y: Math.round((canvas.height - height) / 2),
        width,
        height,
        rotation: 0,
        opacity: 1,
        visible: true,
        locked: false,
        cornerRadius: 0,
        frameShape: 'none',
        brightness: 0,
        contrast: 0,
        saturation: 0,
        hue: 0,
        blur: 0,
        grayscale: false,
        flipX: false,
        flipY: false,
        cropScale: 1,
        cropX: 0,
        cropY: 0,
        filterPreset: 'none',
      };
      pushUndo();
      setActiveLayers((prev) => [...prev, imgLayer]);
      handleSelectLayers([imgLayer.id]);
      setBrandKitOpen(false);
      showToast('Brand logo added to canvas.');
    },
    [canvas.height, canvas.width, handleSelectLayers, pushUndo, setActiveLayers, showToast]
  );

  // Add Text Preset
  const handleAddTextPreset = useCallback(
    async (preset: 'heading' | 'subheading' | 'body' | 'kicker' | 'quote') => {
      const scale = Math.min(canvas.width, canvas.height) / 1080;
      const isDarkBg =
        canvas.backgroundGradient.enabled ||
        parseInt(canvas.backgroundColor.slice(1, 3) || 'ff', 16) < 120;
      const defaultColor = isDarkBg ? '#F4F3EF' : '#111318';

      const cfg: Record<
        typeof preset,
        {
          name: string;
          text: string;
          fontFamily: string;
          size: number;
          weight: number;
          style?: 'normal' | 'italic';
          tracking?: number;
        }
      > = {
        heading: {
          name: 'Headline',
          text: 'Your Main Headline',
          fontFamily: 'Plus Jakarta Sans',
          size: 76,
          weight: 700,
        },
        subheading: {
          name: 'Subheading',
          text: 'A supporting subheading for your message',
          fontFamily: 'DM Sans',
          size: 42,
          weight: 500,
        },
        body: {
          name: 'Body Text',
          text: 'Write a short, clear story or description right here.',
          fontFamily: 'DM Sans',
          size: 30,
          weight: 400,
        },
        kicker: {
          name: 'Kicker Label',
          text: 'LABEL · EDITION 2026',
          fontFamily: 'JetBrains Mono',
          size: 22,
          weight: 600,
          tracking: 2,
        },
        quote: {
          name: 'Quote',
          text: '“Simplicity is the highest form of clarity.”',
          fontFamily: 'Playfair Display',
          size: 54,
          weight: 500,
          style: 'italic',
        },
      };

      const item = cfg[preset];
      await loadGoogleFont(item.fontFamily, fontsMap.get(item.fontFamily));

      const w = Math.round(canvas.width * 0.72);
      const layer: TextLayer = {
        id: makeLayerId('txt'),
        type: 'text',
        name: item.name,
        x: Math.round((canvas.width - w) / 2),
        y: Math.round(canvas.height * 0.42),
        width: w,
        height: Math.round(item.size * scale * 2),
        rotation: 0,
        opacity: 1,
        visible: true,
        locked: false,
        text: item.text,
        fontFamily: item.fontFamily,
        fontSize: Math.max(12, Math.round(item.size * scale)),
        fontWeight: item.weight,
        fontStyle: item.style || 'normal',
        textAlign: preset === 'quote' ? 'center' : 'left',
        lineHeight: 1.25,
        letterSpacing: item.tracking || 0,
        fill: defaultColor,
        textTransform: 'none',
        backgroundColor: '#111318',
        backgroundOpacity: 0,
        backgroundPadding: 16,
        backgroundRadius: 8,
        shadowEnabled: false,
        shadowColor: '#000000',
        shadowBlur: 16,
        shadowOffsetX: 0,
        shadowOffsetY: 6,
        shadowOpacity: 0.5,
        stroke: '#000000',
        strokeWidth: 0,
        curveAngle: 0,
        autoFitBox: true,
      };
      const fitted = fitTextLayerBox(layer, { preserveWrapWidth: false });
      layer.width = fitted.width;
      layer.height = fitted.height;
      layer.x = Math.round((canvas.width - fitted.width) / 2);

      pushUndo();
      setActiveLayers((prev) => [...prev, layer]);
      handleSelectLayers([layer.id]);
      if (window.innerWidth < 1024) setMobileSheet(null);
    },
    [canvas, fontsMap, handleSelectLayers, pushUndo, setActiveLayers]
  );

  // Place Text at Clicked Canvas Coordinate (Text Tool Mode)
  const handlePlaceTextAt = useCallback(
    (x: number, y: number) => {
      const scale = Math.min(canvas.width, canvas.height) / 1080;
      const isDarkBg =
        canvas.backgroundGradient.enabled ||
        parseInt(canvas.backgroundColor.slice(1, 3) || 'ff', 16) < 120;
      const defaultColor = isDarkBg ? '#F4F3EF' : '#111318';
      const fontSize = Math.max(18, Math.round(52 * scale));

      const layer: TextLayer = {
        id: makeLayerId('txt'),
        type: 'text',
        name: 'Text',
        x: Math.round(x),
        y: Math.round(y),
        width: Math.round(canvas.width * 0.5),
        height: Math.round(fontSize * 1.4),
        rotation: 0,
        opacity: 1,
        visible: true,
        locked: false,
        text: 'Type here',
        fontFamily: 'Plus Jakarta Sans',
        fontSize,
        fontWeight: 600,
        fontStyle: 'normal',
        textAlign: 'left',
        lineHeight: 1.25,
        letterSpacing: 0,
        fill: defaultColor,
        textTransform: 'none',
        backgroundColor: '#111318',
        backgroundOpacity: 0,
        backgroundPadding: 16,
        backgroundRadius: 8,
        shadowEnabled: false,
        shadowColor: '#000000',
        shadowBlur: 16,
        shadowOffsetX: 0,
        shadowOffsetY: 6,
        shadowOpacity: 0.5,
        stroke: '#000000',
        strokeWidth: 0,
        curveAngle: 0,
        autoFitBox: true,
      };
      const fitted = fitTextLayerBox(layer, { preserveWrapWidth: false });
      layer.width = fitted.width;
      layer.height = fitted.height;
      layer.x = Math.round(Math.max(0, Math.min(canvas.width - fitted.width, x - fitted.width / 2)));
      layer.y = Math.round(Math.max(0, Math.min(canvas.height - fitted.height, y - fitted.height / 2)));

      pushUndo();
      setActiveLayers((prev) => [...prev, layer]);
      handleSelectLayers([layer.id]);
      setToolMode('select');
      setEditTextRequestId(layer.id);
      if (window.innerWidth < 1024) setMobileSheet(null);
      void loadGoogleFont(layer.fontFamily, fontsMap.get(layer.fontFamily));
    },
    [canvas, fontsMap, handleSelectLayers, pushUndo, setActiveLayers]
  );

  // Add Hero Text with 3D Outline Effect Preset
  const handleAddTextEffectPreset = useCallback(
    async (presetId: string) => {
      const preset = TEXT_EFFECT_PRESET_MAP[presetId];
      if (!preset) return;
      const scale = Math.min(canvas.width, canvas.height) / 1080;
      const fontFamily = preset.fontFamily || 'Plus Jakarta Sans';
      await loadGoogleFont(fontFamily, fontsMap.get(fontFamily));

      const w = Math.round(canvas.width * 0.78);
      const fontSize = Math.max(24, Math.round(112 * scale));
      const layer: TextLayer = {
        id: makeLayerId('txt'),
        type: 'text',
        name: preset.name,
        x: Math.round((canvas.width - w) / 2),
        y: Math.round(canvas.height * 0.38),
        width: w,
        height: Math.round(fontSize * 1.4),
        rotation: 0,
        opacity: 1,
        visible: true,
        locked: false,
        text: preset.previewText,
        fontFamily,
        fontSize,
        fontWeight: preset.fontWeight ?? 800,
        fontStyle: 'normal',
        textAlign: 'center',
        lineHeight: 1.15,
        letterSpacing:
          preset.letterSpacing ?? (preset.id === 'retro' || preset.id === 'hollow' ? 2 : 0),
        fill: preset.fill,
        fillGradient: preset.fillGradient ? { ...preset.fillGradient } : undefined,
        textTransform: 'uppercase',
        backgroundColor: '#111318',
        backgroundOpacity: 0,
        backgroundPadding: 16,
        backgroundRadius: 8,
        shadowEnabled: preset.shadow?.enabled ?? false,
        shadowColor: preset.shadow?.color ?? '#000000',
        shadowBlur: preset.shadow?.blur ?? 18,
        shadowOffsetX: preset.shadow?.offsetX ?? 0,
        shadowOffsetY: preset.shadow?.offsetY ?? 8,
        shadowOpacity: preset.shadow?.opacity ?? 0.5,
        stroke: preset.stroke,
        strokeWidth: preset.strokeWidth,
        curveAngle: preset.curveAngle ?? 0,
        grainEffect: preset.grainEffect ? { ...preset.grainEffect } : undefined,
        autoFitBox: true,
        effect3d: { ...preset.effect3d },
      };
      const fitted = fitTextLayerBox(layer, { preserveWrapWidth: false });
      layer.width = fitted.width;
      layer.height = fitted.height;
      layer.x = Math.round((canvas.width - fitted.width) / 2);

      pushUndo();
      setActiveLayers((prev) => [...prev, layer]);
      handleSelectLayers([layer.id]);
      if (window.innerWidth < 1024) setMobileSheet(null);
    },
    [canvas.width, canvas.height, fontsMap, handleSelectLayers, pushUndo, setActiveLayers]
  );

  const handleOpenCreateCustomEffect = useCallback((fromSelected: boolean) => {
    if (fromSelected) {
      const sel = layersRef.current.find(
        (l): l is TextLayer => selectedLayerIds.includes(l.id) && l.type === 'text'
      );
      setCustomEffectSeedLayer(sel || null);
    } else {
      setCustomEffectSeedLayer(null);
    }
    setCustomEffectModalOpen(true);
  }, [selectedLayerIds]);

  const handleSaveCustomTextEffect = useCallback(
    async (preset: CustomTextEffectPreset) => {
      setCustomEffectModalOpen(false);
      setCustomEffectSeedLayer(null);

      if (isAdmin && authUser) {
        try {
          const published = await savePublicTextPreset(authUser.uid, preset);
          setPublicTextPresets((prev) => [published, ...prev.filter((p) => p.id !== published.id)]);
          setCustomTextEffects((prev) => {
            const next = [published, ...prev.filter((p) => p.id !== published.id)];
            saveCustomTextEffectPresets(next);
            return next;
          });
          showToast(`Published “${published.name}” for all users.`);
          return;
        } catch {
          showToast('Failed to publish preset globally. Saved locally.', 'error');
        }
      }

      setCustomTextEffects((prev) => {
        const next = [preset, ...prev.filter((p) => p.id !== preset.id)];
        saveCustomTextEffectPresets(next);
        return next;
      });
      showToast(`Saved “${preset.name}”`);
    },
    [authUser, isAdmin, showToast]
  );

  const handleDeleteCustomTextEffect = useCallback(
    async (id: string) => {
      const isGlobalItem = publicTextPresets.some((p) => p.id === id);
      if (isGlobalItem) {
        if (!isAdmin) {
          showToast('Only admin can delete official presets.', 'error');
          return;
        }
        try {
          await deletePublicTextPreset(id);
          setPublicTextPresets((prev) => prev.filter((p) => p.id !== id));
          showToast('Official preset deleted.');
        } catch {
          showToast('Failed to delete official preset.', 'error');
          return;
        }
      }

      setCustomTextEffects((prev) => {
        const next = prev.filter((p) => p.id !== id);
        saveCustomTextEffectPresets(next);
        return next;
      });
    },
    [isAdmin, publicTextPresets, showToast]
  );

  const handleOpenCreateBlankFontPairing = useCallback(() => {
    setFontPairingSeedLayers(null);
    setFontPairingModalOpen(true);
  }, []);

  const handleOpenSaveFontPairingPair = useCallback((pair: [TextLayer, TextLayer]) => {
    setFontPairingSeedLayers(pair);
    setFontPairingModalOpen(true);
  }, []);

  const handleOpenSaveFontPairingFromSelection = useCallback(() => {
    const selected = layersRef.current.filter((l) => selectedLayerIds.includes(l.id));
    if (selected.length !== 2 || selected[0].type !== 'text' || selected[1].type !== 'text') {
      showToast('Select exactly 2 text layers first.', 'error');
      return;
    }
    setFontPairingSeedLayers([selected[0] as TextLayer, selected[1] as TextLayer]);
    setFontPairingModalOpen(true);
  }, [selectedLayerIds, showToast]);

  const handleSaveFontPairing = useCallback(
    async (pairing: FontPairingItem) => {
      setFontPairingModalOpen(false);
      setFontPairingSeedLayers(null);
      if (isAdmin && authUser) {
        try {
          const published = await savePublicFontPairing(authUser.uid, pairing);
          setPublicFontPairings((prev) => [published, ...prev.filter((p) => p.id !== published.id)]);
          setCustomFontPairings((prev) => {
            const next = [published, ...prev.filter((p) => p.id !== published.id)];
            saveCustomFontPairings(next);
            return next;
          });
          showToast(`Published “${published.name}” for all users.`);
          return;
        } catch {
          showToast('Failed to publish font pairing globally. Saved locally.', 'error');
        }
      }

      const localItem: FontPairingItem = { ...pairing, isCustom: true, isGlobal: false, source: 'local' };
      setCustomFontPairings((prev) => {
        const next = [localItem, ...prev.filter((p) => p.id !== localItem.id)];
        saveCustomFontPairings(next);
        return next;
      });
      showToast(`Saved “${localItem.name}”`);
    },
    [authUser, isAdmin, showToast]
  );

  const handleDeleteFontPairing = useCallback(
    async (id: string) => {
      const isGlobalItem = publicFontPairings.some((p) => p.id === id);
      if (isGlobalItem) {
        if (!isAdmin) {
          showToast('Only admin can delete official font pairings.', 'error');
          return;
        }
        try {
          await deletePublicFontPairing(id);
          setPublicFontPairings((prev) => prev.filter((p) => p.id !== id));
          showToast('Official font pairing deleted.');
        } catch {
          showToast('Failed to delete official font pairing.', 'error');
          return;
        }
      }

      setCustomFontPairings((prev) => {
        const next = prev.filter((p) => p.id !== id);
        saveCustomFontPairings(next);
        return next;
      });
    },
    [isAdmin, publicFontPairings, showToast]
  );

  const handleApplyTextEffectPreset = useCallback(
    (presetId: string) => {
      const preset = TEXT_EFFECT_PRESET_MAP[presetId];
      if (!preset) return;
      const targets = layersRef.current.filter(
        (l): l is TextLayer => selectedLayerIds.includes(l.id) && l.type === 'text' && !l.locked
      );
      if (targets.length === 0) {
        showToast('Select an unlocked text layer first.', 'error');
        return;
      }
      const updates = targets.map((t) => ({
        id: t.id,
        patch: {
          fill: preset.fill,
          fillGradient: undefined,
          stroke: preset.stroke,
          strokeWidth: preset.strokeWidth,
          effect3d: { ...preset.effect3d },
          shadowEnabled: false,
          grainEffect: undefined,
          blurConfig: undefined,
          blur: 0,
        } as Partial<TextLayer>,
      }));
      handleCommitBatchUpdates(updates);
      showToast(`Applied “${preset.name}”`);
      if (window.innerWidth < 1024) setMobileSheet(null);
    },
    [handleCommitBatchUpdates, selectedLayerIds, showToast]
  );

  const handleApplyCustomTextEffect = useCallback(
    (preset: CustomTextEffectPreset) => {
      const targets = layersRef.current.filter(
        (l): l is TextLayer => selectedLayerIds.includes(l.id) && l.type === 'text' && !l.locked
      );
      if (targets.length === 0) {
        showToast('Select an unlocked text layer first.', 'error');
        return;
      }
      const updates = targets.map((t) => ({
        id: t.id,
        patch: {
          fill: preset.fill,
          fillGradient: preset.fillGradient ? { ...preset.fillGradient } : undefined,
          stroke: preset.stroke,
          strokeWidth: preset.strokeWidth,
          effect3d: preset.effect3d ? { ...preset.effect3d } : undefined,
          shadowEnabled: Boolean(preset.shadowEnabled),
          shadowColor: preset.shadowColor ?? '#000000',
          shadowBlur: preset.shadowBlur ?? 18,
          shadowOffsetX: preset.shadowOffsetX ?? 0,
          shadowOffsetY: preset.shadowOffsetY ?? 8,
          grainEffect: preset.grainEffect ? { ...preset.grainEffect } : undefined,
          blurConfig: preset.blurConfig
            ? {
                ...preset.blurConfig,
                pins: preset.blurConfig.pins.map((p) => ({ ...p })),
                stack: preset.blurConfig.stack?.map((it) => ({
                  ...it,
                  pins: it.pins.map((p) => ({ ...p })),
                })),
              }
            : undefined,
          blur: 0,
        } as Partial<TextLayer>,
      }));
      handleCommitBatchUpdates(updates);
      showToast(`Applied “${preset.name}”`);
      if (window.innerWidth < 1024) setMobileSheet(null);
    },
    [handleCommitBatchUpdates, selectedLayerIds, showToast]
  );

  // Add paired Heading + Body layers from Font Pairings Explorer
  const handleAddFontPairing = useCallback(
    async (pairing: FontPairingItem) => {
      const scale = Math.min(canvas.width, canvas.height) / 1080;
      const isDarkBg =
        canvas.backgroundGradient.enabled ||
        parseInt(canvas.backgroundColor.slice(1, 3) || 'ff', 16) < 120;
      const headingColor = isDarkBg ? '#F4F3EF' : '#111318';
      const bodyColor = isDarkBg ? '#CBD5C8' : '#334155';

      const headingMeta = fontsMap.get(pairing.headingFont);
      await Promise.all([
        loadGoogleFont(
          pairing.headingFont,
          headingMeta
            ? { weights: headingMeta.weights, hasItalic: Boolean(headingMeta.hasItalic || pairing.headingItalic) }
            : pairing.headingItalic
              ? { weights: [400, 600, 700], hasItalic: true }
              : undefined
        ),
        loadGoogleFont(pairing.bodyFont, fontsMap.get(pairing.bodyFont)),
      ]);

      const maxWidth = Math.round(canvas.width * 0.78);
      const headingSize = Math.max(20, Math.round(78 * scale));
      const bodySize = Math.max(12, Math.round(30 * scale));
      const gap = Math.max(10, Math.round(24 * scale));

      const headingLayer: TextLayer = {
        id: makeLayerId('txt'),
        type: 'text',
        name: `${pairing.name} Heading`,
        x: Math.round((canvas.width - maxWidth) / 2),
        y: 0,
        width: maxWidth,
        height: Math.round(headingSize * 1.3),
        rotation: 0,
        opacity: 1,
        visible: true,
        locked: false,
        text: pairing.headingSample,
        fontFamily: pairing.headingFont,
        fontSize: headingSize,
        fontWeight: pairing.headingWeight,
        fontStyle: pairing.headingItalic ? 'italic' : 'normal',
        textAlign: 'center',
        lineHeight: pairing.headingLineHeight ?? 1.08,
        letterSpacing: Math.round((pairing.headingLetterSpacing ?? 0) * scale),
        fill: headingColor,
        textTransform: pairing.headingTransform || 'none',
        backgroundColor: '#111318',
        backgroundOpacity: 0,
        backgroundPadding: 16,
        backgroundRadius: 8,
        shadowEnabled: false,
        shadowColor: '#000000',
        shadowBlur: 18,
        shadowOffsetY: 8,
        stroke: '#000000',
        strokeWidth: 0,
        curveAngle: 0,
        autoFitBox: true,
      };
      const fittedHeading = fitTextLayerBox(headingLayer, { preserveWrapWidth: false });
      if (fittedHeading.width > maxWidth) {
        headingLayer.autoFitBox = false;
        headingLayer.width = maxWidth;
        headingLayer.height = fitTextLayerBox(headingLayer, { preserveWrapWidth: true }).height;
      } else {
        headingLayer.width = fittedHeading.width;
        headingLayer.height = fittedHeading.height;
      }

      const bodyLayer: TextLayer = {
        id: makeLayerId('txt'),
        type: 'text',
        name: `${pairing.name} Body`,
        x: Math.round((canvas.width - Math.round(canvas.width * 0.7)) / 2),
        y: 0,
        width: Math.round(canvas.width * 0.7),
        height: Math.round(bodySize * 2.8),
        rotation: 0,
        opacity: 1,
        visible: true,
        locked: false,
        text: pairing.bodySample,
        fontFamily: pairing.bodyFont,
        fontSize: bodySize,
        fontWeight: pairing.bodyWeight,
        fontStyle: 'normal',
        textAlign: 'center',
        lineHeight: pairing.bodyLineHeight ?? 1.5,
        letterSpacing: 0,
        fill: bodyColor,
        textTransform: 'none',
        backgroundColor: '#111318',
        backgroundOpacity: 0,
        backgroundPadding: 16,
        backgroundRadius: 8,
        shadowEnabled: false,
        shadowColor: '#000000',
        shadowBlur: 18,
        shadowOffsetY: 8,
        stroke: '#000000',
        strokeWidth: 0,
        curveAngle: 0,
        autoFitBox: false,
      };
      const fittedBody = fitTextLayerBox(bodyLayer, { preserveWrapWidth: true });
      bodyLayer.height = fittedBody.height;

      const totalH = headingLayer.height + gap + bodyLayer.height;
      const startY = Math.round((canvas.height - totalH) / 2);
      headingLayer.x = Math.round((canvas.width - headingLayer.width) / 2);
      headingLayer.y = Math.max(24, startY);
      bodyLayer.x = Math.round((canvas.width - bodyLayer.width) / 2);
      bodyLayer.y = headingLayer.y + headingLayer.height + gap;

      pushUndo();
      setActiveLayers((prev) => [...prev, headingLayer, bodyLayer]);
      handleSelectLayers([headingLayer.id, bodyLayer.id]);
      if (window.innerWidth < 1024) setMobileSheet(null);
      showToast(`Added “${pairing.name}” font pair.`);
    },
    [canvas, fontsMap, handleSelectLayers, pushUndo, setActiveLayers, showToast]
  );

  // Apply Font Pairing to selected text layer(s)
  const handleApplyFontPairing = useCallback(
    async (pairing: FontPairingItem) => {
      const selectedTexts = layersRef.current.filter(
        (l): l is TextLayer => selectedLayerIds.includes(l.id) && l.type === 'text' && !l.locked
      );
      if (selectedTexts.length === 0) return;

      const headingMeta = fontsMap.get(pairing.headingFont);
      await Promise.all([
        loadGoogleFont(
          pairing.headingFont,
          headingMeta
            ? { weights: headingMeta.weights, hasItalic: Boolean(headingMeta.hasItalic || pairing.headingItalic) }
            : pairing.headingItalic
              ? { weights: [400, 600, 700], hasItalic: true }
              : undefined
        ),
        loadGoogleFont(pairing.bodyFont, fontsMap.get(pairing.bodyFont)),
      ]);

      const sorted = [...selectedTexts].sort((a, b) => {
        if (b.fontSize !== a.fontSize) return b.fontSize - a.fontSize;
        return a.y - b.y;
      });
      const headingTargetId = sorted[0].id;

      const updates: Array<{ id: string; patch: Partial<CanvasLayer> }> = selectedTexts.map((t) => {
        if (t.id === headingTargetId) {
          return {
            id: t.id,
            patch: {
              fontFamily: pairing.headingFont,
              fontWeight: pairing.headingWeight,
              fontStyle: pairing.headingItalic ? 'italic' : 'normal',
              lineHeight: pairing.headingLineHeight ?? t.lineHeight,
              letterSpacing: pairing.headingLetterSpacing ?? t.letterSpacing,
              textTransform: pairing.headingTransform ?? t.textTransform,
            },
          };
        }
        return {
          id: t.id,
          patch: {
            fontFamily: pairing.bodyFont,
            fontWeight: pairing.bodyWeight,
            fontStyle: 'normal',
            lineHeight: pairing.bodyLineHeight ?? t.lineHeight,
          },
        };
      });

      handleCommitBatchUpdates(updates);
      if (window.innerWidth < 1024) setMobileSheet(null);
      showToast(
        selectedTexts.length === 1
          ? `Applied ${pairing.headingFont}.`
          : `Applied “${pairing.name}” pairing.`
      );
    },
    [fontsMap, handleCommitBatchUpdates, selectedLayerIds, showToast]
  );

  const handleAddCustomTextEffect = useCallback(
    async (preset: CustomTextEffectPreset) => {
      const scale = Math.min(canvas.width, canvas.height) / 1080;
      const fontFamily = preset.fontFamily || 'Plus Jakarta Sans';
      await loadGoogleFont(fontFamily, fontsMap.get(fontFamily));

      const w = Math.round(canvas.width * 0.78);
      const fontSize = Math.max(24, Math.round(112 * scale));
      const layer: TextLayer = {
        id: makeLayerId('txt'),
        type: 'text',
        name: preset.name,
        x: Math.round((canvas.width - w) / 2),
        y: Math.round(canvas.height * 0.38),
        width: w,
        height: Math.round(fontSize * 1.4),
        rotation: 0,
        opacity: 1,
        visible: true,
        locked: false,
        text: preset.previewText || 'STYLE',
        fontFamily,
        fontSize,
        fontWeight: preset.fontWeight ?? 800,
        fontStyle: 'normal',
        textAlign: 'center',
        lineHeight: 1.15,
        letterSpacing: 0,
        fill: preset.fill,
        fillGradient: preset.fillGradient ? { ...preset.fillGradient } : undefined,
        textTransform: 'uppercase',
        backgroundColor: '#111318',
        backgroundOpacity: 0,
        backgroundPadding: 16,
        backgroundRadius: 8,
        shadowEnabled: Boolean(preset.shadowEnabled),
        shadowColor: preset.shadowColor ?? '#000000',
        shadowBlur: preset.shadowBlur ?? 18,
        shadowOffsetX: preset.shadowOffsetX ?? 0,
        shadowOffsetY: preset.shadowOffsetY ?? 8,
        shadowOpacity: 0.5,
        stroke: preset.stroke,
        strokeWidth: preset.strokeWidth,
        curveAngle: 0,
        autoFitBox: true,
        effect3d: preset.effect3d ? { ...preset.effect3d } : undefined,
        blurConfig: preset.blurConfig
          ? {
              ...preset.blurConfig,
              pins: preset.blurConfig.pins.map((p) => ({ ...p })),
              stack: preset.blurConfig.stack?.map((it) => ({
                ...it,
                pins: it.pins.map((p) => ({ ...p })),
              })),
            }
          : undefined,
        grainEffect: preset.grainEffect ? { ...preset.grainEffect } : undefined,
      };
      const fitted = fitTextLayerBox(layer, { preserveWrapWidth: false });
      layer.width = fitted.width;
      layer.height = fitted.height;
      layer.x = Math.round((canvas.width - fitted.width) / 2);

      pushUndo();
      setActiveLayers((prev) => [...prev, layer]);
      handleSelectLayers([layer.id]);
      if (window.innerWidth < 1024) setMobileSheet(null);
    },
    [canvas.width, canvas.height, fontsMap, handleSelectLayers, pushUndo, setActiveLayers]
  );

  // Apply Text Layout Template
  const handleApplyTemplate = useCallback(
    async (template: TextTemplate, replaceExisting: boolean) => {
      await Promise.all(
        template.fonts.map((fam) => loadGoogleFont(fam, fontsMap.get(fam)))
      );

      const newLayers = instantiateTemplate(template, canvas.width, canvas.height);
      const tplBgLayer: CanvasLayer | null = template.backgroundImage
        ? {
            id: makeLayerId('img'),
            type: 'image',
            name: template.backgroundImage.name || 'Template Background',
            x: 0,
            y: 0,
            width: canvas.width,
            height: canvas.height,
            rotation: 0,
            opacity: 1,
            visible: true,
            locked: false,
            blendMode: 'source-over',
            src: template.backgroundImage.src,
            naturalWidth: template.backgroundImage.naturalWidth,
            naturalHeight: template.backgroundImage.naturalHeight,
            cornerRadius: 0,
            brightness: 0,
            contrast: 0,
            saturation: 0,
            blur: 0,
            grayscale: false,
            cropScale: 1,
            cropX: 0,
            cropY: template.backgroundImage.cropY ?? 0,
            filterPreset: 'none',
          }
        : null;

      pushUndo();

      if (replaceExisting) {
        if (tplBgLayer) {
          setActiveLayers([tplBgLayer, ...newLayers]);
        } else {
          const keepImages = layersRef.current.filter((l) => l.type === 'image');
          setActiveLayers([...keepImages, ...newLayers]);
        }
      } else {
        setActiveLayers((prev) => {
          const alreadyHasImage = prev.some((l) => l.type === 'image');
          if (tplBgLayer && !alreadyHasImage) {
            return [tplBgLayer, ...prev, ...newLayers];
          }
          return [...prev, ...newLayers];
        });
      }

      const hasImageLayer =
        Boolean(tplBgLayer) || layersRef.current.some((l) => l.type === 'image');
      if (!hasImageLayer) {
        if (template.suggestedGradient && template.suggestedGradient.enabled) {
          handleUpdateCanvas({
            backgroundColor: template.suggestedCanvasBg || template.suggestedGradient.from,
            backgroundGradient: cloneGradientFill(template.suggestedGradient),
          });
        } else if (template.suggestedCanvasBg) {
          handleUpdateCanvas({
            backgroundColor: template.suggestedCanvasBg,
            backgroundGradient: { ...canvas.backgroundGradient, enabled: false },
          });
        } else if (template.previewBg !== '#F4F3EF') {
          handleUpdateCanvas({
            backgroundColor: template.previewBg,
            backgroundGradient: { ...canvas.backgroundGradient, enabled: false },
          });
        }
      }

      const firstText = newLayers.find((l) => l.type === 'text');
      if (firstText) handleSelectLayers([firstText.id]);
      if (window.innerWidth < 1024) setMobileSheet(null);
      showToast(`Template “${template.name}” applied.`);
    },
    [canvas, fontsMap, handleSelectLayers, handleUpdateCanvas, pushUndo, setActiveLayers, showToast]
  );

  // Save active slide's text, shape layers & canvas background as reusable custom template
  const handleSaveCustomTemplate = useCallback(
    async (meta: {
      name: string;
      category: BuiltinTemplateCategory;
      description: string;
    }) => {
      const built = buildTemplateFromSlide(canvas, layersRef.current, meta);
      let saved = built;

      if (isAdmin && authUser) {
        saved = await savePublicTemplate(authUser.uid, built);
        setPublicTemplates((prev) => [saved, ...prev.filter((t) => t.id !== saved.id)]);
        await saveCustomTemplateLocal({ ...saved, source: 'global', isGlobal: true });
        setActiveTab('template');
        showToast(`Published “${saved.name}” for all users.`);
        return;
      }

      if (authUser) {
        saved = await saveCloudTemplate(authUser.uid, built);
        await saveCustomTemplateLocal({ ...saved, source: 'cloud' });
      } else {
        saved = { ...built, source: 'local' };
        await saveCustomTemplateLocal(saved);
      }

      setCustomTemplates((prev) => [saved, ...prev.filter((t) => t.id !== saved.id)]);
      setActiveTab('template');
      showToast(
        authUser
          ? `Template “${saved.name}” saved to cloud.`
          : `Template “${saved.name}” saved locally.`
      );
    },
    [authUser, canvas, isAdmin, showToast]
  );

  const handleDeleteCustomTemplate = useCallback(
    async (id: string) => {
      const isGlobalItem = publicTemplates.some((t) => t.id === id);
      if (isGlobalItem && !isAdmin) {
        showToast('Only admin can delete official templates.', 'error');
        return;
      }
      try {
        if (isGlobalItem && isAdmin) {
          await deletePublicTemplate(id);
          setPublicTemplates((prev) => prev.filter((t) => t.id !== id));
        }
        if (authUser && customTemplates.some((t) => t.id === id)) {
          await deleteCloudTemplate(authUser.uid, id);
        }
        await deleteCustomTemplateLocal(id);
        setCustomTemplates((prev) => prev.filter((t) => t.id !== id));
        showToast(isGlobalItem ? 'Official template deleted.' : 'Custom template deleted.');
      } catch {
        showToast('Failed to delete custom template.', 'error');
      }
    },
    [authUser, customTemplates, isAdmin, publicTemplates, showToast]
  );

  // Place Shape at Clicked / Dragged Canvas Coordinates (R / O / L tools)
  const handlePlaceShapeAt = useCallback(
    (
      type: 'rect' | 'circle' | 'line',
      spec: { x: number; y: number; width?: number; height?: number; rotation?: number; isClick?: boolean }
    ) => {
      pushUndo();
      let layer: ShapeLayer;
      if (type === 'line') {
        const defaultW = Math.round(canvas.width * 0.35);
        const w = spec.isClick ? defaultW : Math.max(20, Math.round(spec.width ?? defaultW));
        layer = {
          id: makeLayerId('shp'),
          type: 'line',
          name: 'Line',
          x: Math.round(spec.isClick ? spec.x - w / 2 : spec.x),
          y: Math.round(spec.y),
          width: w,
          height: 4,
          rotation: spec.isClick ? 0 : (spec.rotation ?? 0),
          opacity: 1,
          visible: true,
          locked: false,
          fill: '#84CC16',
          stroke: 'transparent',
          strokeWidth: 0,
          cornerRadius: 2,
        };
      } else if (type === 'circle') {
        const defaultSize = Math.round(Math.min(canvas.width, canvas.height) * 0.24);
        const w = spec.isClick ? defaultSize : Math.max(16, Math.round(spec.width ?? defaultSize));
        const h = spec.isClick ? defaultSize : Math.max(16, Math.round(spec.height ?? defaultSize));
        layer = {
          id: makeLayerId('shp'),
          type: 'circle',
          name: 'Circle',
          x: Math.round(spec.isClick ? spec.x - w / 2 : spec.x),
          y: Math.round(spec.isClick ? spec.y - h / 2 : spec.y),
          width: w,
          height: h,
          rotation: 0,
          opacity: 1,
          visible: true,
          locked: false,
          fill: '#84CC16',
          stroke: 'transparent',
          strokeWidth: 0,
          cornerRadius: 0,
        };
      } else {
        const defaultW = Math.round(Math.min(canvas.width, canvas.height) * 0.32);
        const defaultH = Math.round(defaultW * 0.65);
        const w = spec.isClick ? defaultW : Math.max(16, Math.round(spec.width ?? defaultW));
        const h = spec.isClick ? defaultH : Math.max(16, Math.round(spec.height ?? defaultH));
        layer = {
          id: makeLayerId('shp'),
          type: 'rect',
          name: 'Rectangle',
          x: Math.round(spec.isClick ? spec.x - w / 2 : spec.x),
          y: Math.round(spec.isClick ? spec.y - h / 2 : spec.y),
          width: w,
          height: h,
          rotation: 0,
          opacity: 1,
          visible: true,
          locked: false,
          fill: '#1E251E',
          stroke: '#84CC16',
          strokeWidth: 2,
          cornerRadius: 16,
        };
      }
      setActiveLayers((prev) => [...prev, layer]);
      handleSelectLayers([layer.id]);
      setToolMode('select');
      if (window.innerWidth < 1024) setMobileSheet(null);
    },
    [canvas.height, canvas.width, handleSelectLayers, pushUndo, setActiveLayers]
  );

  // Create Vector Path layer from Pen Tool (P)
  const handleCreatePathLayer = useCallback(
    (result: NormalizedPathResult) => {
      pushUndo();
      const closed = result.pathClosed;
      const layer: ShapeLayer = {
        id: makeLayerId('pth'),
        type: 'path',
        name: closed ? 'Vector Shape' : 'Vector Path',
        x: Math.round(result.x),
        y: Math.round(result.y),
        width: Math.max(8, Math.round(result.width)),
        height: Math.max(8, Math.round(result.height)),
        rotation: 0,
        opacity: 1,
        visible: true,
        locked: false,
        fill: closed ? '#84CC16' : 'transparent',
        stroke: '#A3E635',
        strokeWidth: closed ? 0 : 3,
        cornerRadius: 0,
        pathNodes: result.pathNodes,
        pathClosed: closed,
      };
      setActiveLayers((prev) => [...prev, layer]);
      handleSelectLayers([layer.id]);
      setEditingPathLayerId(null);
      setToolMode('select');
      showToast(closed ? 'Closed path created — double-click to edit' : 'Path created — double-click to edit');
    },
    [handleSelectLayers, pushUndo, setActiveLayers, showToast]
  );

  // Convert basic shapes (rect, circle, star, arrow) into editable Bezier vector paths
  const handleConvertShapeToPath = useCallback(
    (layerId: string) => {
      const target = layersRef.current.find((l) => l.id === layerId);
      if (!target || target.locked || !canConvertShapeToPath(target.type)) return;
      const shape = target as ShapeLayer;
      const converted = shapeToVectorPath(shape);
      if (!converted) return;
      const exact = computeExactConvertedPathBox(shape, converted);
      pushUndo();
      setActiveLayers((prev) =>
        prev.map((l) =>
          l.id === layerId
            ? ({
                ...l,
                type: 'path',
                name: l.name.endsWith('Path') ? l.name : `${l.name} Path`,
                x: exact.x,
                y: exact.y,
                width: exact.width,
                height: exact.height,
                rotation: exact.rotation,
                cornerRadius: 0,
                cornerRadii: undefined,
                starPoints: undefined,
                starInnerRatio: undefined,
                iconId: undefined,
                pathSubPaths: undefined,
                pathNodes: exact.pathNodes,
                pathClosed: exact.pathClosed,
              } as ShapeLayer)
            : l
        )
      );
      handleSelectLayers([layerId]);
      setToolMode('select');
      setEditingPathLayerId(layerId);
      showToast('Converted to editable vector path');
    },
    [handleSelectLayers, pushUndo, setActiveLayers, showToast]
  );

  // Import SVG text as editable vector ShapeLayers
  const handleImportSvgText = useCallback(
    (svgText: string, fileName?: string) => {
      const groupId = `grp-svg-${Date.now()}`;
      const imported = parseSvgToLayers(
        svgText,
        canvas.width,
        canvas.height,
        () => makeLayerId('svg'),
        groupId
      );
      if (imported.length === 0) {
        showToast('No supported vector shapes found in SVG.');
        return;
      }
      pushUndo();
      setActiveLayers((prev) => [...prev, ...imported]);
      handleSelectLayers(imported.map((l) => l.id));
      setToolMode('select');
      const label = fileName ? fileName.replace(/\.svg$/i, '') : 'SVG';
      showToast(
        `Imported ${label} (${imported.length} editable ${imported.length === 1 ? 'path' : 'paths'})`
      );
    },
    [canvas.height, canvas.width, handleSelectLayers, pushUndo, setActiveLayers, showToast]
  );

  // Execute Vector Pathfinder boolean operation (Unite / Subtract / Intersect / Exclude / Minus Back / Divide)
  const handlePathfinderOp = useCallback(
    (op: PathfinderOperation) => {
      const ordered = layersRef.current.filter((l) => selectedLayerIds.includes(l.id));
      if (!canRunPathfinder(ordered)) {
        showToast('Select 2 or more unlocked shapes or vector icons to combine.');
        return;
      }
      const results = applyPathfinderOperation(
        ordered as ShapeLayer[],
        op,
        () => makeLayerId('pth')
      );
      if (results.length === 0) {
        showToast('Shapes do not overlap or produced an empty path.');
        return;
      }
      pushUndo();
      const removeSet = new Set(ordered.map((l) => l.id));
      const firstIdx = layersRef.current.findIndex((l) => removeSet.has(l.id));
      setActiveLayers((prev) => {
        const filtered = prev.filter((l) => !removeSet.has(l.id));
        const insertAt = Math.max(0, Math.min(filtered.length, firstIdx));
        filtered.splice(insertAt, 0, ...results);
        return filtered;
      });
      handleSelectLayers(results.map((r) => r.id));
      setEditingPathLayerId(null);
      const labelMap: Record<PathfinderOperation, string> = {
        unite: 'Shapes united',
        subtract: 'Front subtracted',
        intersect: 'Intersection created',
        exclude: 'Overlap excluded',
        'minus-back': 'Back subtracted',
        divide: `Divided into ${results.length} ${results.length === 1 ? 'piece' : 'pieces'}`,
      };
      showToast(labelMap[op]);
    },
    [handleSelectLayers, pushUndo, selectedLayerIds, setActiveLayers, showToast]
  );

  // Sample pixel color via canvas Eyedropper (I)
  const handleEyedropperPick = useCallback(
    (hex: string) => {
      const normalized = hex.toUpperCase();
      if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
        navigator.clipboard.writeText(normalized).catch(() => {});
      }
      const editable = layersRef.current.filter(
        (l) => selectedLayerIds.includes(l.id) && !l.locked && l.type !== 'image'
      );
      if (editable.length > 0) {
        const updates = editable.map((l) => {
          if (l.type === 'text') {
            return {
              id: l.id,
              patch: {
                fill: normalized,
                ...(l.fillGradient?.enabled
                  ? { fillGradient: { ...l.fillGradient, enabled: false } }
                  : {}),
              } as Partial<CanvasLayer>,
            };
          }
          return {
            id: l.id,
            patch: { fill: normalized } as Partial<CanvasLayer>,
          };
        });
        handleCommitBatchUpdates(updates);
        showToast(`Applied ${normalized} (copied)`);
      } else {
        showToast(`Color ${normalized} copied`);
      }
      setToolMode('select');
    },
    [handleCommitBatchUpdates, selectedLayerIds, showToast]
  );

  // Add Shapes & Decorative Elements
  const handleAddShape = useCallback(
    (type: 'rect' | 'circle' | 'line' | 'scrim' | 'arrow' | 'star' | 'badge') => {
      pushUndo();
      let layer: ShapeLayer;

      if (type === 'scrim') {
        layer = {
          id: makeLayerId('shp'),
          type: 'rect',
          name: 'Dark Overlay',
          x: 0,
          y: 0,
          width: canvas.width,
          height: canvas.height,
          rotation: 0,
          opacity: 0.45,
          visible: true,
          locked: false,
          fill: '#0E1015',
          stroke: 'transparent',
          strokeWidth: 0,
          cornerRadius: 0,
        };
      } else if (type === 'line') {
        const w = Math.round(canvas.width * 0.45);
        layer = {
          id: makeLayerId('shp'),
          type: 'line',
          name: 'Line',
          x: Math.round((canvas.width - w) / 2),
          y: Math.round(canvas.height / 2),
          width: w,
          height: 4,
          rotation: 0,
          opacity: 1,
          visible: true,
          locked: false,
          fill: '#84CC16',
          stroke: 'transparent',
          strokeWidth: 0,
          cornerRadius: 2,
        };
      } else if (type === 'arrow') {
        const w = Math.round(Math.min(canvas.width, canvas.height) * 0.34);
        const h = Math.round(w * 0.48);
        layer = {
          id: makeLayerId('shp'),
          type: 'arrow',
          name: 'Arrow',
          x: Math.round((canvas.width - w) / 2),
          y: Math.round((canvas.height - h) / 2),
          width: w,
          height: h,
          rotation: 0,
          opacity: 1,
          visible: true,
          locked: false,
          fill: '#84CC16',
          stroke: 'transparent',
          strokeWidth: 0,
          cornerRadius: 0,
        };
      } else if (type === 'star') {
        const size = Math.round(Math.min(canvas.width, canvas.height) * 0.24);
        layer = {
          id: makeLayerId('shp'),
          type: 'star',
          name: 'Star',
          x: Math.round((canvas.width - size) / 2),
          y: Math.round((canvas.height - size) / 2),
          width: size,
          height: size,
          rotation: 0,
          opacity: 1,
          visible: true,
          locked: false,
          fill: '#F59E0B',
          stroke: 'transparent',
          strokeWidth: 0,
          cornerRadius: 0,
        };
      } else if (type === 'badge') {
        const size = Math.round(Math.min(canvas.width, canvas.height) * 0.26);
        layer = {
          id: makeLayerId('shp'),
          type: 'badge',
          name: 'Promo Badge',
          x: Math.round((canvas.width - size) / 2),
          y: Math.round((canvas.height - size) / 2),
          width: size,
          height: size,
          rotation: 0,
          opacity: 1,
          visible: true,
          locked: false,
          fill: '#10B981',
          stroke: 'transparent',
          strokeWidth: 0,
          cornerRadius: 0,
        };
      } else {
        const size = Math.round(Math.min(canvas.width, canvas.height) * 0.28);
        layer = {
          id: makeLayerId('shp'),
          type,
          name: type === 'circle' ? 'Circle' : 'Rectangle',
          x: Math.round((canvas.width - size) / 2),
          y: Math.round((canvas.height - size) / 2),
          width: size,
          height: size,
          rotation: 0,
          opacity: 1,
          visible: true,
          locked: false,
          fill: '#84CC16',
          stroke: 'transparent',
          strokeWidth: 0,
          cornerRadius: type === 'rect' ? 16 : 0,
        };
      }

      setActiveLayers((prev) => [...prev, layer]);
      handleSelectLayers([layer.id]);
      if (window.innerWidth < 1024) setMobileSheet(null);
    },
    [canvas.width, canvas.height, handleSelectLayers, pushUndo, setActiveLayers]
  );

  const handleToggleFavoriteIcon = useCallback((iconId: string) => {
    setFavoriteIconIds((prev) =>
      prev.includes(iconId) ? prev.filter((id) => id !== iconId) : [iconId, ...prev]
    );
  }, []);

  const handleReplaceDocumentColor = useCallback(
    (fromHex: string, toHex: string, applyAllSlides: boolean) => {
      pushUndo();
      if (applyAllSlides) {
        let totalReplaced = 0;
        setSlides((prev) =>
          prev.map((slide) => {
            const res = replaceColorInSlide(slide.canvas, slide.layers, fromHex, toHex);
            if (!res.changed) return slide;
            totalReplaced += res.replacedCount;
            return { ...slide, canvas: res.canvas, layers: res.layers };
          })
        );
        if (totalReplaced > 0) {
          showToast(`Replaced ${fromHex} → ${toHex} (${totalReplaced}× across all slides)`);
        } else {
          showToast(`No matching ${fromHex} colors found`);
        }
        return;
      }

      const res = replaceColorInSlide(canvas, layers, fromHex, toHex);
      if (!res.changed) {
        showToast(`No matching ${fromHex} colors found on this slide`);
        return;
      }
      setSlides((prev) =>
        prev.map((slide) =>
          slide.id === activeSlideId
            ? { ...slide, canvas: res.canvas, layers: res.layers }
            : slide
        )
      );
      showToast(`Replaced ${fromHex} → ${toHex} (${res.replacedCount}×)`);
    },
    [activeSlideId, canvas, layers, pushUndo, showToast]
  );

  // Add built-in vector icon / sticker (or swap selected icon in-place when swapIconMode is active)
  const handleAddVectorIcon = useCallback(
    (iconId: string) => {
      const def = VECTOR_ICON_MAP[iconId];
      if (!def) return;

      // Always track in recent elements (deduped, max 10)
      setRecentIconIds((prev) => [def.id, ...prev.filter((id) => id !== def.id)].slice(0, 10));

      // Swap selected vector icon in-place preserving center, rotation, opacity, flip, shadow, blend & color
      const selectedTarget =
        swapIconMode && selectedLayerIds.length === 1
          ? layers.find((l) => l.id === selectedLayerIds[0] && l.type === 'icon')
          : undefined;

      if (selectedTarget && selectedTarget.type === 'icon') {
        pushUndo();
        const cx = selectedTarget.x + selectedTarget.width / 2;
        const cy = selectedTarget.y + selectedTarget.height / 2;
        const vbW = def.viewBoxW ?? 24;
        const vbH = def.viewBoxH ?? 24;
        const maxDim = Math.max(selectedTarget.width, selectedTarget.height, 24);
        const nextW = Math.max(
          20,
          Math.round(vbW >= vbH ? maxDim : maxDim * (vbW / vbH))
        );
        const nextH = Math.max(
          16,
          Math.round(vbH >= vbW ? maxDim : maxDim * (vbH / vbW))
        );
        setActiveLayers((prev) =>
          prev.map((l) => {
            if (l.id !== selectedTarget.id || l.type !== 'icon') return l;
            return {
              ...l,
              iconId: def.id,
              name: def.label,
              x: Math.round(cx - nextW / 2),
              y: Math.round(cy - nextH / 2),
              width: nextW,
              height: nextH,
              iconColors: def.colorSlots?.length ? getDefaultIconColors(def) : undefined,
            };
          })
        );
        showToast(`Swapped to ${def.label}`);
        if (window.innerWidth < 1024) setMobileSheet(null);
        return;
      }

      pushUndo();
      const base = Math.min(canvas.width, canvas.height);
      const vbW = def.viewBoxW ?? 24;
      const vbH = def.viewBoxH ?? 24;
      const width = Math.max(
        24,
        Math.round(
          def.defaultWidthRatio != null
            ? base * def.defaultWidthRatio
            : vbW >= vbH
              ? base * 0.22
              : base * 0.22 * (vbW / vbH)
        )
      );
      const height = Math.max(
        18,
        Math.round(
          def.defaultHeightRatio != null
            ? base * def.defaultHeightRatio
            : vbH >= vbW
              ? base * 0.22
              : base * 0.22 * (vbH / vbW)
        )
      );
      const layer: ShapeLayer = {
        id: makeLayerId('ico'),
        type: 'icon',
        iconId: def.id,
        name: def.label,
        x: Math.round((canvas.width - width) / 2),
        y: Math.round((canvas.height - height) / 2),
        width,
        height,
        rotation: 0,
        opacity: 1,
        visible: true,
        locked: false,
        fill: def.defaultColor,
        ...(def.colorSlots?.length ? { iconColors: getDefaultIconColors(def) } : {}),
        stroke: 'transparent',
        strokeWidth: 0,
        cornerRadius: 0,
      };
      setActiveLayers((prev) => [...prev, layer]);
      handleSelectLayers([layer.id]);
      if (window.innerWidth < 1024) setMobileSheet(null);
    },
    [canvas.width, canvas.height, handleSelectLayers, layers, pushUndo, selectedLayerIds, setActiveLayers, showToast, swapIconMode]
  );

  // Add seamless procedural Pattern layer automatically sized to the full canvas
  const handleAddPattern = useCallback(
    (motifId: PatternMotifId) => {
      const def = PATTERN_MOTIF_MAP[motifId];
      if (!def) return;
      pushUndo();
      const w = Math.max(64, Math.round(canvas.width));
      const h = Math.max(64, Math.round(canvas.height));
      const config = getDefaultPatternConfig(motifId);
      const src = buildPatternSvgDataUrl(config, w, h);
      const layer: ImageLayer = {
        id: makeLayerId('pat'),
        type: 'image',
        name: `Pattern · ${def.label}`,
        src,
        naturalWidth: w,
        naturalHeight: h,
        x: 0,
        y: 0,
        width: w,
        height: h,
        rotation: 0,
        opacity: 1,
        visible: true,
        locked: false,
        cornerRadius: 0,
        frameShape: 'none',
        brightness: 0,
        contrast: 0,
        saturation: 0,
        blur: 0,
        grayscale: false,
        cropScale: 1,
        cropX: 0,
        cropY: 0,
        patternConfig: config,
      };
      setActiveLayers((prev) => [...prev, layer]);
      handleSelectLayers([layer.id]);
      if (window.innerWidth < 1024) setMobileSheet(null);
      showToast(`Added ${def.label} pattern across canvas`);
    },
    [canvas.width, canvas.height, handleSelectLayers, pushUndo, setActiveLayers, showToast]
  );

  // Add dynamic Resize Frame graphic element
  const handleAddResizeFrame = useCallback(
    (presetId: ResizeFramePresetId) => {
      const preset = RESIZE_FRAME_PRESET_MAP[presetId];
      if (!preset) return;
      pushUndo();
      const base = Math.min(canvas.width, canvas.height);
      const width = Math.max(48, Math.round(base * preset.widthRatio));
      const height = Math.max(24, Math.round(base * preset.heightRatio));
      const layer: ShapeLayer = {
        id: makeLayerId('frm'),
        type: 'rect',
        name: preset.label,
        x: Math.round((canvas.width - width) / 2),
        y: Math.round((canvas.height - height) / 2),
        width,
        height,
        rotation: 0,
        opacity: 1,
        visible: true,
        locked: false,
        fill: 'transparent',
        stroke: preset.stroke,
        strokeWidth: preset.strokeWidth,
        strokeStyle: preset.strokeStyle,
        cornerRadius: preset.cornerRadius,
        resizeFrame: { ...preset.config },
      };
      setActiveLayers((prev) => [...prev, layer]);
      handleSelectLayers([layer.id]);
      if (window.innerWidth < 1024) setMobileSheet(null);
    },
    [canvas.width, canvas.height, handleSelectLayers, pushUndo, setActiveLayers]
  );

  // Add local photos directly in browser
  const handleUploadFiles = useCallback(
    async (files: FileList | File[]) => {
      const list = Array.from(files);
      if (list.length === 0) return;

      setUploadingPhoto(true);
      try {
        for (const file of list) {
          if (
            file.type === 'image/svg+xml' ||
            file.name.toLowerCase().endsWith('.svg')
          ) {
            const text = await file.text();
            handleImportSvgText(text, file.name);
            continue;
          }
          const prepared = await compressImageFile(file);

          const scale = Math.min(
            (canvas.width * 0.85) / prepared.naturalWidth,
            (canvas.height * 0.85) / prepared.naturalHeight,
            1
          );
          const width = Math.max(80, Math.round(prepared.naturalWidth * scale));
          const height = Math.max(80, Math.round(prepared.naturalHeight * scale));

          const imgLayer: ImageLayer = {
            id: makeLayerId('img'),
            type: 'image',
            name: file.name.replace(/\.[^/.]+$/, '') || 'Photo',
            src: prepared.dataUrl,
            naturalWidth: prepared.naturalWidth,
            naturalHeight: prepared.naturalHeight,
            x: Math.round((canvas.width - width) / 2),
            y: Math.round((canvas.height - height) / 2),
            width,
            height,
            rotation: 0,
            opacity: 1,
            visible: true,
            locked: false,
            cornerRadius: 0,
            frameShape: 'none',
            brightness: 0,
            contrast: 0,
            saturation: 0,
            hue: 0,
            blur: 0,
            grayscale: false,
            flipX: false,
            flipY: false,
            cropScale: 1,
            cropX: 0,
            cropY: 0,
            filterPreset: 'none',
          };

          pushUndo();
          setActiveLayers((prev) => [...prev, imgLayer]);
          handleSelectLayers([imgLayer.id]);
        }
        if (window.innerWidth < 1024) setMobileSheet(null);
        const photoCount = list.filter(
          (f) => f.type !== 'image/svg+xml' && !f.name.toLowerCase().endsWith('.svg')
        ).length;
        if (photoCount > 0) {
          showToast(photoCount > 1 ? `${photoCount} photos added.` : 'Photo added.');
        }
      } catch (err) {
        showToast((err as Error).message || 'Failed to open photo.', 'error');
      } finally {
        setUploadingPhoto(false);
        if (fileInputRef.current) fileInputRef.current.value = '';
      }
    },
    [
      canvas.width,
      canvas.height,
      handleImportSvgText,
      handleSelectLayers,
      pushUndo,
      setActiveLayers,
      showToast,
    ]
  );

  const handleTriggerReplaceImage = useCallback((layerId: string) => {
    replaceImageTargetIdRef.current = layerId;
    replaceImageInputRef.current?.click();
  }, []);

  const handleReplaceImageFile = useCallback(
    async (file: File) => {
      const targetId = replaceImageTargetIdRef.current;
      replaceImageTargetIdRef.current = null;
      if (!targetId) return;
      try {
        setUploadingPhoto(true);
        const prepared = await compressImageFile(file);
        const existing = layersRef.current.find((l) => l.id === targetId && l.type === 'image');
        if (!existing) return;
        handleCommitLayerUpdate(targetId, {
          src: prepared.dataUrl,
          naturalWidth: prepared.naturalWidth,
          naturalHeight: prepared.naturalHeight,
          name: file.name.replace(/\.[^/.]+$/, '') || existing.name,
        });
        showToast('Photo replaced (edits preserved).');
      } catch (err) {
        showToast((err as Error).message || 'Failed to replace photo.', 'error');
      } finally {
        setUploadingPhoto(false);
        if (replaceImageInputRef.current) replaceImageInputRef.current.value = '';
      }
    },
    [handleCommitLayerUpdate, showToast]
  );

  // Upload JPG/PNG/WebP reusable elements to cloud (when signed in) + local IndexedDB cache
  const handleUploadElementFiles = useCallback(
    async (files: FileList | File[]) => {
      const list = Array.from(files);
      if (list.length === 0) return;

      setUploadingElement(true);
      try {
        const added: SavedElement[] = [];
        for (const file of list) {
          const prepared = await compressElementForCloud(file);
          const draftItem: SavedElement = {
            id: `el-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
            name: (file.name.replace(/\.[^/.]+$/, '') || 'Element').slice(0, 80),
            src: prepared.dataUrl,
            mimeType: prepared.mimeType,
            naturalWidth: prepared.naturalWidth,
            naturalHeight: prepared.naturalHeight,
            createdAt: Date.now(),
            source: isAdmin ? 'global' : authUser ? 'cloud' : 'local',
            isGlobal: isAdmin || undefined,
          };

          const saved =
            isAdmin && authUser
              ? await savePublicElement(authUser.uid, draftItem)
              : authUser
                ? await saveCloudElement(authUser.uid, draftItem)
                : draftItem;

          await saveElementItem(saved);
          added.push(saved);
        }
        if (isAdmin && authUser) {
          setPublicElements((prev) => [...added.reverse(), ...prev]);
          showToast(
            added.length > 1
              ? `Published ${added.length} elements for all users.`
              : `Published “${added[0].name}” for all users.`
          );
        } else {
          setSavedElements((prev) => [...added.reverse(), ...prev]);
          showToast(
            added.length > 1
              ? `${added.length} elements saved${authUser ? ' to cloud.' : ' locally.'}`
              : `Element “${added[0].name}” saved${authUser ? ' to cloud.' : ' locally.'}`
          );
        }
      } catch (err) {
        showToast((err as Error).message || 'Failed to save element.', 'error');
      } finally {
        setUploadingElement(false);
        if (elementInputRef.current) elementInputRef.current.value = '';
      }
    },
    [authUser, isAdmin, showToast]
  );

  const handleAddSavedElement = useCallback(
    (el: SavedElement) => {
      const maxDim = Math.min(canvas.width, canvas.height) * 0.36;
      const scale = Math.min(maxDim / el.naturalWidth, maxDim / el.naturalHeight, 1);
      const width = Math.max(48, Math.round(el.naturalWidth * scale));
      const height = Math.max(48, Math.round(el.naturalHeight * scale));

      const imgLayer: ImageLayer = {
        id: makeLayerId('img'),
        type: 'image',
        name: el.name,
        src: el.src,
        naturalWidth: el.naturalWidth,
        naturalHeight: el.naturalHeight,
        x: Math.round((canvas.width - width) / 2),
        y: Math.round((canvas.height - height) / 2),
        width,
        height,
        rotation: 0,
        opacity: 1,
        visible: true,
        locked: false,
        cornerRadius: 0,
        frameShape: 'none',
        brightness: 0,
        contrast: 0,
        saturation: 0,
        hue: 0,
        blur: 0,
        grayscale: false,
        flipX: false,
        flipY: false,
        cropScale: 1,
        cropX: 0,
        cropY: 0,
        filterPreset: 'none',
      };

      pushUndo();
      setActiveLayers((prev) => [...prev, imgLayer]);
      handleSelectLayers([imgLayer.id]);
      if (window.innerWidth < 1024) setMobileSheet(null);
      showToast(`Element “${el.name}” added.`);
    },
    [canvas.width, canvas.height, handleSelectLayers, pushUndo, setActiveLayers, showToast]
  );

  const handleDeleteSavedElement = useCallback(
    async (id: string) => {
      const isGlobalItem = publicElements.some((el) => el.id === id);
      if (isGlobalItem && !isAdmin) {
        showToast('Only admin can delete official elements.', 'error');
        return;
      }
      try {
        if (isGlobalItem && isAdmin) {
          await deletePublicElement(id);
          setPublicElements((prev) => prev.filter((item) => item.id !== id));
        }
        if (authUser && savedElements.some((item) => item.id === id)) {
          await deleteCloudElement(authUser.uid, id);
        }
        await deleteElementItem(id);
        setSavedElements((prev) => prev.filter((item) => item.id !== id));
        showToast(isGlobalItem ? 'Official element deleted.' : 'Element removed from library.');
      } catch {
        showToast('Failed to delete element.', 'error');
      }
    },
    [authUser, isAdmin, publicElements, savedElements, showToast]
  );

  const canvasPreviewBg = useMemo(() => {
    if (canvas.backgroundGradient.enabled) {
      return gradientToCss(canvas.backgroundGradient);
    }
    return canvas.backgroundColor || '#131713';
  }, [canvas.backgroundColor, canvas.backgroundGradient]);

  const handleSaveGraphicPreset = useCallback(
    async (name: string, category: GraphicPresetCategory): Promise<string | null> => {
      const currentSelected = layersRef.current.filter((l) => selectedLayerIds.includes(l.id));
      const captured = captureGraphicPreset(currentSelected, name, category, canvasPreviewBg);
      if (captured.error || !captured.preset) {
        return captured.error || 'Could not capture selected layers.';
      }
      let nextPreset: GraphicPreset = captured.preset;
      if (authUser) {
        try {
          await saveCloudGraphicPreset(authUser.uid, nextPreset);
          nextPreset = { ...nextPreset, source: 'cloud' };
        } catch {
          showToast('Saved locally (cloud sync failed).', 'error');
        }
      }
      setGraphicPresets((prev) => {
        const next = [nextPreset, ...prev.filter((p) => p.id !== nextPreset.id)].slice(0, 60);
        saveLocalGraphicPresets(next);
        return next;
      });
      showToast(
        nextPreset.source === 'cloud'
          ? `Graphic “${nextPreset.name}” saved & synced.`
          : `Graphic “${nextPreset.name}” saved locally.`
      );
      return null;
    },
    [authUser, canvasPreviewBg, selectedLayerIds, showToast]
  );

  const handleApplyGraphicPreset = useCallback(
    async (preset: GraphicPreset) => {
      if (preset.fonts && preset.fonts.length > 0) {
        await Promise.all(
          preset.fonts.map((family) => loadGoogleFont(family, fontsMap.get(family)))
        );
      }
      const inserted = instantiateGraphicPreset(preset, canvas);
      if (inserted.length === 0) {
        showToast('Graphic preset is empty or invalid.', 'error');
        return;
      }
      pushUndo();
      setActiveLayers((prev) => [...prev, ...inserted]);
      handleSelectLayers(inserted.map((l) => l.id));
      if (window.innerWidth < 1024) setMobileSheet(null);
      showToast(`Graphic “${preset.name}” inserted.`);
    },
    [canvas, fontsMap, handleSelectLayers, pushUndo, setActiveLayers, showToast]
  );

  const handleDeleteGraphicPreset = useCallback(
    async (id: string) => {
      const target = graphicPresets.find((p) => p.id === id);
      if (authUser && target?.source === 'cloud') {
        try {
          await deleteCloudGraphicPreset(authUser.uid, id);
        } catch {
          showToast('Failed to remove graphic preset from cloud.', 'error');
          return;
        }
      }
      setGraphicPresets((prev) => {
        const next = prev.filter((p) => p.id !== id);
        saveLocalGraphicPresets(next);
        return next;
      });
      showToast('Graphic preset deleted.');
    },
    [authUser, graphicPresets, showToast]
  );

  const handleApplyTexturePreset = useCallback(
    (preset: TexturePreset) => {
      const generated = generateTextureDataUrl(preset.id, canvas.width, canvas.height);
      if (!generated.src) {
        showToast('Could not generate texture overlay.', 'error');
        return;
      }
      const texLayer: ImageLayer = {
        id: makeLayerId('img'),
        type: 'image',
        name: `${preset.name} Texture`,
        src: generated.src,
        naturalWidth: generated.width,
        naturalHeight: generated.height,
        x: 0,
        y: 0,
        width: canvas.width,
        height: canvas.height,
        rotation: 0,
        opacity: preset.opacity,
        blendMode: preset.blendMode,
        visible: true,
        locked: false,
        cornerRadius: 0,
        frameShape: 'none',
        brightness: 0,
        contrast: 0,
        saturation: 0,
        hue: 0,
        blur: 0,
        grayscale: false,
        flipX: false,
        flipY: false,
        cropScale: 1,
        cropX: 0,
        cropY: 0,
        filterPreset: 'none',
        isTexture: true,
      };
      pushUndo();
      setActiveLayers((prev) => [...prev, texLayer]);
      handleSelectLayers([texLayer.id]);
      if (window.innerWidth < 1024) setMobileSheet(null);
      showToast(`Added ${preset.name} overlay (click-through — select via Layers).`);
    },
    [canvas.width, canvas.height, handleSelectLayers, pushUndo, setActiveLayers, showToast]
  );

  const handleAddSamplePhoto = useCallback(
    (photo: SamplePhoto) => {
      const imgLayer: ImageLayer = {
        id: makeLayerId('img'),
        type: 'image',
        name: photo.title,
        src: photo.src,
        naturalWidth: photo.width,
        naturalHeight: photo.height,
        x: 0,
        y: 0,
        width: canvas.width,
        height: canvas.height,
        rotation: 0,
        opacity: 1,
        visible: true,
        locked: false,
        cornerRadius: 0,
        frameShape: 'none',
        brightness: 0,
        contrast: 0,
        saturation: 0,
        hue: 0,
        blur: 0,
        grayscale: false,
        flipX: false,
        flipY: false,
        cropScale: 1,
        cropX: 0,
        cropY: 0,
        filterPreset: 'none',
      };
      pushUndo();
      setActiveLayers((prev) => [imgLayer, ...prev]);
      handleSelectLayers([imgLayer.id]);
      if (window.innerWidth < 1024) setMobileSheet(null);
      showToast(`Photo “${photo.title}” added to canvas.`);
    },
    [canvas.width, canvas.height, handleSelectLayers, pushUndo, setActiveLayers, showToast]
  );

  const handleFitImageToCanvas = useCallback(
    (id: string) => {
      handleCommitLayerUpdate(id, {
        x: 0,
        y: 0,
        width: canvas.width,
        height: canvas.height,
        rotation: 0,
        frameShape: 'none',
        cropScale: 1,
        cropX: 0,
        cropY: 0,
      });
    },
    [canvas.width, canvas.height, handleCommitLayerUpdate]
  );

  // Convert an image layer into an aspect-fill bottom background layer kept unlocked so users can reposition/resize freely
  const handleSetImageAsBackground = useCallback(
    (id: string) => {
      const target = layersRef.current.find(
        (l): l is ImageLayer => l.id === id && l.type === 'image'
      );
      if (!target) return;
      pushUndo();
      const isPattern = Boolean(target.patternConfig);
      const natW = isPattern
        ? Math.max(64, Math.round(canvas.width))
        : Math.max(1, target.naturalWidth || target.width);
      const natH = isPattern
        ? Math.max(64, Math.round(canvas.height))
        : Math.max(1, target.naturalHeight || target.height);
      const coverScale = Math.max(canvas.width / natW, canvas.height / natH);
      const coverW = isPattern ? natW : Math.round(natW * coverScale);
      const coverH = isPattern ? natH : Math.round(natH * coverScale);
      const coverX = isPattern ? 0 : Math.round((canvas.width - coverW) / 2);
      const coverY = isPattern ? 0 : Math.round((canvas.height - coverH) / 2);
      const updatedBg: ImageLayer = {
        ...target,
        name: isPattern ? target.name : 'Background',
        ...(isPattern && target.patternConfig
          ? {
              src: buildPatternSvgDataUrl(target.patternConfig, natW, natH),
              naturalWidth: natW,
              naturalHeight: natH,
            }
          : {}),
        x: coverX,
        y: coverY,
        width: coverW,
        height: coverH,
        rotation: 0,
        cornerRadius: 0,
        frameShape: 'none',
        clipMaskId: undefined,
        cropScale: 1,
        cropX: 0,
        cropY: 0,
        visible: true,
        locked: false,
      };
      setActiveLayers((prev) => [updatedBg, ...prev.filter((l) => l.id !== id)]);
      setSelectedLayerIds([id]);
      setBlurOverlayLayerId(null);
      setActiveBlurStackItemId(null);
      showToast('Set as background — drag or resize to frame, then lock when ready');
    },
    [canvas.height, canvas.width, pushUndo, setActiveLayers, showToast]
  );

  // Non-destructive Photoshop/Illustrator-style Clipping Masks
  const handleCreateClippingMask = useCallback(
    (imageId: string, maskId: string) => {
      const current = layersRef.current;
      const image = current.find((l): l is ImageLayer => l.id === imageId && l.type === 'image');
      const mask = current.find((l) => l.id === maskId);
      if (!image || !mask || !isValidClipMaskTarget(mask)) return;
      pushUndo();
      const cover = computeCoverPlacementForMask(image, mask);
      const updatedImage: ImageLayer = {
        ...image,
        clipMaskId: mask.id,
        frameShape: 'none',
        cornerRadius: 0,
        locked: false,
        x: cover.x,
        y: cover.y,
        width: cover.width,
        height: cover.height,
        rotation: cover.rotation,
      };
      // Place clipped image directly above its mask base in the layer stack (Photoshop convention)
      setActiveLayers((prev) => {
        const withoutImg = prev.filter((l) => l.id !== image.id);
        const maskIdx = withoutImg.findIndex((l) => l.id === mask.id);
        if (maskIdx === -1) return prev;
        const next = [...withoutImg];
        next.splice(maskIdx + 1, 0, updatedImage);
        return next;
      });
      setSelectedLayerIds([image.id]);
      setBlurOverlayLayerId(null);
      setActiveBlurStackItemId(null);
      showToast(`Clipped to ${mask.name || mask.type} — drag photo to reframe`);
    },
    [pushUndo, setActiveLayers, showToast]
  );

  const handleReleaseClippingMask = useCallback(
    (imageId: string) => {
      const target = layersRef.current.find(
        (l): l is ImageLayer => l.id === imageId && l.type === 'image' && Boolean(l.clipMaskId)
      );
      if (!target) return;
      pushUndo();
      setActiveLayers((prev) =>
        prev.map((l) =>
          l.id === imageId && l.type === 'image' ? { ...l, clipMaskId: undefined } : l
        )
      );
      showToast('Clipping mask released');
    },
    [pushUndo, setActiveLayers, showToast]
  );

  const handleFitPhotoToMask = useCallback(
    (imageId: string) => {
      const current = layersRef.current;
      const image = current.find((l): l is ImageLayer => l.id === imageId && l.type === 'image');
      if (!image) return;
      const mask = findClipMaskTarget(current, image);
      if (!mask) return;
      pushUndo();
      const cover = computeCoverPlacementForMask(image, mask);
      setActiveLayers((prev) =>
        prev.map((l) =>
          l.id === imageId && l.type === 'image'
            ? { ...l, x: cover.x, y: cover.y, width: cover.width, height: cover.height, rotation: cover.rotation }
            : l
        )
      );
      showToast('Photo fitted to clipping mask');
    },
    [pushUndo, setActiveLayers, showToast]
  );

  // Trigger download helper
  const triggerDownload = (dataUrl: string, filename: string) => {
    const link = document.createElement('a');
    link.download = filename;
    link.href = dataUrl;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleOpenExportSelection = useCallback(() => {
    if (selectedLayerIds.length === 0) return;
    setExportInitialScope('selection');
    setExportInitialTransparent(true);
    setExportOpen(true);
  }, [selectedLayerIds.length]);

  // Export PNG / JPG / WebP / SVG (Selection, Active Slide, Separate Files, ZIP Archive, or Multi-page PDF)
  const handleExport = useCallback(
    async (
      {
        format,
        quality,
        scale,
        transparentBg,
        scope,
        selectionPadding,
        selectionMode,
      }: ExportOptions,
      onProgress?: (current: number, total: number) => void
    ) => {
      if (!stageHandleRef.current) throw new Error('Canvas is not ready.');
      const safeName =
        title
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/^-|-$/g, '') || 'rupa-studio-design';
      const ext = format === 'jpeg' ? 'jpg' : format;

      // Export by Selection (tight crop around selected layers, combined or separate ZIP)
      if (scope === 'selection') {
        if (selectedLayerIds.length === 0) {
          throw new Error('Select at least one layer to export.');
        }
        const pad = Math.max(0, Math.round(selectionPadding ?? 16));
        const mode = selectedLayerIds.length > 1 ? selectionMode ?? 'combined' : 'combined';
        const allLayers = layersRef.current;

        const expandWithMasks = (ids: string[]) => {
          const idSet = new Set(ids);
          let changed = true;
          while (changed) {
            changed = false;
            for (const l of allLayers) {
              if (l.type === 'image' && l.clipMaskId) {
                const mask = findClipMaskTarget(allLayers, l);
                if (mask) {
                  if (idSet.has(l.id) && !idSet.has(mask.id)) {
                    idSet.add(mask.id);
                    changed = true;
                  }
                  if (idSet.has(mask.id) && !idSet.has(l.id)) {
                    idSet.add(l.id);
                    changed = true;
                  }
                }
              }
            }
          }
          return Array.from(idSet);
        };

        const sanitizeLayerFileName = (layerId: string, idx: number) => {
          const layer = allLayers.find((l) => l.id === layerId);
          const raw = layer?.name || layer?.type || `layer-${idx + 1}`;
          const slug = raw
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, '-')
            .replace(/^-|-$/g, '')
            .slice(0, 32);
          return `${String(idx + 1).padStart(2, '0')}-${slug || 'layer'}`;
        };

        if (format === 'svg') {
          if (mode === 'separate' && selectedLayerIds.length > 1) {
            const zip = new JSZip();
            for (let i = 0; i < selectedLayerIds.length; i++) {
              const id = selectedLayerIds[i];
              onProgress?.(i + 1, selectedLayerIds.length);
              const svgStr = exportCanvasToSvg(canvas, allLayers, {
                transparentBg,
                layerIds: expandWithMasks([id]),
                cropToBounds: true,
                padding: pad,
              });
              zip.file(`${safeName}-${sanitizeLayerFileName(id, i)}.svg`, svgStr);
            }
            const zipBlob = await zip.generateAsync({ type: 'blob' });
            const url = URL.createObjectURL(zipBlob);
            triggerDownload(url, `${safeName}-selection-${selectedLayerIds.length}-svg.zip`);
            setTimeout(() => URL.revokeObjectURL(url), 3000);
            showToast(`${selectedLayerIds.length} SVG layers packaged into ZIP.`);
            return;
          }
          const svgStr = exportCanvasToSvg(canvas, allLayers, {
            transparentBg,
            layerIds: expandWithMasks(selectedLayerIds),
            cropToBounds: true,
            padding: pad,
          });
          const blob = new Blob([svgStr], { type: 'image/svg+xml;charset=utf-8' });
          const url = URL.createObjectURL(blob);
          triggerDownload(url, `${safeName}-selection.svg`);
          setTimeout(() => URL.revokeObjectURL(url), 3000);
          showToast('Selection exported as SVG.');
          return;
        }

        if (mode === 'separate' && selectedLayerIds.length > 1) {
          const zip = new JSZip();
          for (let i = 0; i < selectedLayerIds.length; i++) {
            const id = selectedLayerIds[i];
            onProgress?.(i + 1, selectedLayerIds.length);
            const blob = await stageHandleRef.current.exportSelectionToBlob({
              layerIds: [id],
              padding: pad,
              format,
              quality,
              scale,
              transparentBg,
            });
            zip.file(`${safeName}-${sanitizeLayerFileName(id, i)}.${ext}`, blob);
          }
          const zipBlob = await zip.generateAsync({ type: 'blob' });
          const url = URL.createObjectURL(zipBlob);
          triggerDownload(url, `${safeName}-selection-${selectedLayerIds.length}-${ext}.zip`);
          setTimeout(() => URL.revokeObjectURL(url), 3000);
          showToast(`${selectedLayerIds.length} cropped ${ext.toUpperCase()} layers packaged into ZIP.`);
          return;
        }

        const dataUrl = await stageHandleRef.current.exportSelectionToDataUrl({
          layerIds: selectedLayerIds,
          padding: pad,
          format,
          quality,
          scale,
          transparentBg,
        });
        triggerDownload(dataUrl, `${safeName}-selection-${scale}x.${ext}`);
        showToast(`Selection exported (${ext.toUpperCase()} ${scale}×).`);
        return;
      }

      // Pure vector SVG export (active, ZIP, or separate slides)
      if (format === 'svg') {
        const allSlides = slidesRef.current;
        if (scope === 'active' || allSlides.length <= 1) {
          const svgStr = exportCanvasToSvg(canvas, layersRef.current, { transparentBg });
          const blob = new Blob([svgStr], { type: 'image/svg+xml;charset=utf-8' });
          const url = URL.createObjectURL(blob);
          const suffix = allSlides.length > 1 ? `-slide-${activeSlideIndex + 1}` : '';
          triggerDownload(url, `${safeName}${suffix}.svg`);
          setTimeout(() => URL.revokeObjectURL(url), 3000);
          showToast('Design downloaded as SVG.');
          return;
        }
        if (scope === 'zip') {
          const zip = new JSZip();
          for (let i = 0; i < allSlides.length; i++) {
            const s = allSlides[i];
            onProgress?.(i + 1, allSlides.length);
            const svgStr = exportCanvasToSvg(s.canvas, s.layers, { transparentBg });
            zip.file(`${safeName}-slide-${String(i + 1).padStart(2, '0')}.svg`, svgStr);
          }
          const zipBlob = await zip.generateAsync({ type: 'blob' });
          const url = URL.createObjectURL(zipBlob);
          triggerDownload(url, `${safeName}-${allSlides.length}-slide-svg.zip`);
          setTimeout(() => URL.revokeObjectURL(url), 3000);
          showToast(`${allSlides.length} SVG slides packaged into ZIP.`);
          return;
        }
        for (let i = 0; i < allSlides.length; i++) {
          const s = allSlides[i];
          onProgress?.(i + 1, allSlides.length);
          const svgStr = exportCanvasToSvg(s.canvas, s.layers, { transparentBg });
          const blob = new Blob([svgStr], { type: 'image/svg+xml;charset=utf-8' });
          const url = URL.createObjectURL(blob);
          triggerDownload(url, `${safeName}-slide-${i + 1}.svg`);
          setTimeout(() => URL.revokeObjectURL(url), 3000);
          await new Promise<void>((resolve) => setTimeout(resolve, 140));
        }
        showToast(`${allSlides.length} slides downloaded as SVG.`);
        return;
      }

      if (scope === 'active' || slidesRef.current.length <= 1) {
        if (scope === 'pdf') {
          const dataUrl = await stageHandleRef.current.exportToDataUrl({
            format: format === 'webp' ? 'jpeg' : format,
            quality: format === 'png' ? 1 : quality,
            scale,
            transparentBg: false,
          });
          const orientation = canvas.width >= canvas.height ? 'landscape' : 'portrait';
          const pdf = new jsPDF({
            orientation,
            unit: 'px',
            format: [canvas.width, canvas.height],
          });
          pdf.addImage(
            dataUrl,
            format === 'png' ? 'PNG' : 'JPEG',
            0,
            0,
            canvas.width,
            canvas.height
          );
          pdf.save(`${safeName}.pdf`);
          showToast('Design downloaded as PDF.');
          return;
        }

        const dataUrl = await stageHandleRef.current.exportToDataUrl({
          format,
          quality,
          scale,
          transparentBg,
        });
        const suffix = slidesRef.current.length > 1 ? `-slide-${activeSlideIndex + 1}` : '';
        triggerDownload(
          dataUrl,
          `${safeName}${suffix}-${canvas.width * scale}x${canvas.height * scale}.${ext}`
        );
        showToast(`Design downloaded (${ext.toUpperCase()} ${scale}×).`);
        return;
      }

      const originalSlideId = activeSlideIdRef.current;
      const allSlides = slidesRef.current;

      if (scope === 'zip') {
        const zip = new JSZip();
        for (let i = 0; i < allSlides.length; i++) {
          const s = allSlides[i];
          onProgress?.(i + 1, allSlides.length);
          setActiveSlideId(s.id);
          await new Promise<void>((resolve) =>
            requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(resolve, 140)))
          );
          const blob = await stageHandleRef.current.exportToBlob({
            format,
            quality,
            scale,
            transparentBg,
          });
          zip.file(
            `${safeName}-slide-${String(i + 1).padStart(2, '0')}-${s.canvas.width * scale}x${s.canvas.height * scale}.${ext}`,
            blob
          );
        }
        setActiveSlideId(originalSlideId);
        const zipBlob = await zip.generateAsync({ type: 'blob' });
        const url = URL.createObjectURL(zipBlob);
        triggerDownload(url, `${safeName}-${allSlides.length}-slide.zip`);
        setTimeout(() => URL.revokeObjectURL(url), 3000);
        showToast(`${allSlides.length} slides packaged into ZIP.`);
        return;
      }

      if (scope === 'pdf') {
        const pdfFormat: 'png' | 'jpeg' = format === 'png' ? 'png' : 'jpeg';
        const first = allSlides[0].canvas;
        const pdf = new jsPDF({
          orientation: first.width >= first.height ? 'landscape' : 'portrait',
          unit: 'px',
          format: [first.width, first.height],
        });

        for (let i = 0; i < allSlides.length; i++) {
          const s = allSlides[i];
          onProgress?.(i + 1, allSlides.length);
          setActiveSlideId(s.id);
          await new Promise<void>((resolve) =>
            requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(resolve, 140)))
          );
          const dataUrl = await stageHandleRef.current.exportToDataUrl({
            format: pdfFormat,
            quality: pdfFormat === 'png' ? 1 : quality,
            scale,
            transparentBg: false,
          });
          if (i > 0) {
            pdf.addPage(
              [s.canvas.width, s.canvas.height],
              s.canvas.width >= s.canvas.height ? 'landscape' : 'portrait'
            );
          }
          pdf.addImage(
            dataUrl,
            pdfFormat === 'png' ? 'PNG' : 'JPEG',
            0,
            0,
            s.canvas.width,
            s.canvas.height
          );
        }
        setActiveSlideId(originalSlideId);
        pdf.save(`${safeName}-${allSlides.length}-slide.pdf`);
        showToast(`${allSlides.length}-slide carousel downloaded as PDF.`);
        return;
      }

      for (let i = 0; i < allSlides.length; i++) {
        const s = allSlides[i];
        onProgress?.(i + 1, allSlides.length);
        setActiveSlideId(s.id);
        await new Promise<void>((resolve) =>
          requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(resolve, 140)))
        );
        const dataUrl = await stageHandleRef.current.exportToDataUrl({
          format,
          quality,
          scale,
          transparentBg,
        });
        triggerDownload(
          dataUrl,
          `${safeName}-slide-${i + 1}-${s.canvas.width * scale}x${s.canvas.height * scale}.${ext}`
        );
        await new Promise<void>((resolve) => setTimeout(resolve, 180));
      }
      setActiveSlideId(originalSlideId);
      showToast(`${allSlides.length} slides downloaded (${ext.toUpperCase()}).`);
    },
    [activeSlideIndex, canvas, selectedLayerIds, showToast, title]
  );

  // Copy active slide or current selection as PNG to clipboard
  const handleCopyImage = useCallback(
    async ({
      scale,
      transparentBg,
      scope,
      selectionPadding,
    }: Omit<ExportOptions, 'scope'> & {
      scope?: 'active' | 'selection';
      selectionPadding?: number;
    }) => {
      if (!stageHandleRef.current) throw new Error('Canvas is not ready.');
      if (!navigator.clipboard || typeof ClipboardItem === 'undefined') {
        throw new Error('This browser does not support copying images to clipboard.');
      }
      const isSelection = scope === 'selection' && selectedLayerIds.length > 0;
      const blob = isSelection
        ? await stageHandleRef.current.exportSelectionToBlob({
            layerIds: selectedLayerIds,
            padding: Math.max(0, Math.round(selectionPadding ?? 16)),
            format: 'png',
            quality: 1,
            scale,
            transparentBg,
          })
        : await stageHandleRef.current.exportToBlob({
            format: 'png',
            quality: 1,
            scale,
            transparentBg,
          });
      await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
      showToast(
        isSelection ? 'Selection copied to clipboard.' : 'Slide image copied to clipboard.'
      );
    },
    [selectedLayerIds, showToast]
  );

  // Global Keyboard Shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isTyping =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable);

      if (isTyping) return;

      const mod = e.metaKey || e.ctrlKey;
      if (mod && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCommandTab('commands');
        setCommandOpen((prev) => !prev);
        return;
      }
      if (e.key === '?' && !mod && !e.altKey) {
        e.preventDefault();
        setCommandTab('shortcuts');
        setCommandOpen(true);
        return;
      }
      if (mod && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) handleRedo();
        else handleUndo();
        return;
      }
      if (mod && e.key.toLowerCase() === 'y') {
        e.preventDefault();
        handleRedo();
        return;
      }
      if (mod && e.key.toLowerCase() === 'a') {
        e.preventDefault();
        handleSelectLayers(
          layersRef.current.filter((l) => l.visible && !l.locked).map((l) => l.id)
        );
        return;
      }
      if (mod && e.key.toLowerCase() === 'd' && selectedLayerIds.length > 0) {
        e.preventDefault();
        handleDuplicateSelected();
        return;
      }
      if (mod && e.shiftKey && e.key.toLowerCase() === 'c' && selectedLayerIds.length === 1) {
        e.preventDefault();
        const target = layersRef.current.find((l) => l.id === selectedLayerIds[0]);
        if (target) {
          setCopiedStyle(extractLayerStyle(target));
          showToast('Style copied');
        }
        return;
      }
      if (mod && e.shiftKey && e.key.toLowerCase() === 'v' && selectedLayerIds.length > 0 && copiedStyle) {
        e.preventDefault();
        const updates = selectedLayerIds
          .map((id) => {
            const target = layersRef.current.find((l) => l.id === id);
            if (!target || target.locked) return null;
            return { id, patch: buildStylePatchForLayer(target, copiedStyle) };
          })
          .filter((u): u is { id: string; patch: Partial<CanvasLayer> } => Boolean(u));
        if (updates.length > 0) {
          handleCommitBatchUpdates(updates);
          showToast('Style pasted');
        }
        return;
      }
      if (mod && e.key.toLowerCase() === 'c' && selectedLayerIds.length > 0) {
        e.preventDefault();
        handleCopyLayers();
        return;
      }
      if (mod && e.key.toLowerCase() === 'x' && selectedLayerIds.length > 0) {
        e.preventDefault();
        handleCutLayers();
        return;
      }
      if (mod && e.key.toLowerCase() === 'v' && clipboardLayers.length > 0) {
        e.preventDefault();
        handlePasteLayers();
        return;
      }
      if (mod && e.key.toLowerCase() === 'g') {
        e.preventDefault();
        if (e.shiftKey) handleUngroupSelected();
        else handleGroupSelected();
        return;
      }
      if (e.key === 'Tab' && window.innerWidth >= 1024) {
        e.preventDefault();
        const shouldHide = leftPanelVisible || rightPanelVisible;
        setLeftPanelVisible(!shouldHide);
        setRightPanelVisible(!shouldHide);
        return;
      }
      if (mod && e.key === '\\' && window.innerWidth >= 1024) {
        e.preventDefault();
        if (e.shiftKey) setRightPanelVisible((prev) => !prev);
        else setLeftPanelVisible((prev) => !prev);
        return;
      }
      if (mod && !e.altKey && !e.shiftKey && (e.key === ';' || e.code === 'Semicolon')) {
        e.preventDefault();
        setSmartSnapEnabled((prev) => {
          const next = !prev;
          showToast(next ? 'Smart snap guides ON' : 'Smart snap guides OFF');
          return next;
        });
        return;
      }
      if (mod && e.altKey && e.key.toLowerCase() === 'g') {
        e.preventDefault();
        const current = layersRef.current;
        const selected = current.filter((l) => selectedLayerIds.includes(l.id));
        const pair = getClipMaskPairFromSelection(selected);
        if (pair) {
          handleCreateClippingMask(pair.image.id, pair.mask.id);
          return;
        }
        if (selected.length === 1 && selected[0].type === 'image') {
          const img = selected[0];
          if (img.clipMaskId) {
            handleReleaseClippingMask(img.id);
            return;
          }
          const idx = current.findIndex((l) => l.id === img.id);
          const below =
            idx > 0
              ? [...current.slice(0, idx)].reverse().find((l) => isValidClipMaskTarget(l))
              : undefined;
          if (below) handleCreateClippingMask(img.id, below.id);
        }
        return;
      }
      if (e.key === 'Enter' && selectedLayerIds.length === 1) {
        const targetLayer = layersRef.current.find((l) => l.id === selectedLayerIds[0]);
        if (targetLayer && targetLayer.type === 'text' && !targetLayer.locked) {
          e.preventDefault();
          setEditTextRequestId(targetLayer.id);
          return;
        }
      }
      if ((e.key === 'Delete' || e.key === 'Backspace') && selectedLayerIds.length > 0) {
        if (toolMode === 'pen' || editingPathLayerId || editingWarpLayerId || filterGalleryLayerId || removeBgLayerId) {
          return;
        }
        e.preventDefault();
        handleDeleteSelected();
        return;
      }
      if (removeBgLayerId) {
        return;
      }
      if (e.code === 'Space' && !mod && !e.altKey) {
        e.preventDefault();
        if (!e.repeat) setSpacePanning(true);
        return;
      }
      if (!mod && !e.altKey) {
        if (editingPathLayerId) {
          // Keep A, +, -, Shift+C owned by PathNodeEditOverlay
          return;
        }
        const key = e.key.toLowerCase();
        const toolShortcutMap: Record<string, ToolMode> = {
          v: 'select',
          h: 'hand',
          t: 'text',
          r: 'rect',
          o: 'circle',
          l: 'line',
          p: 'pen',
          i: 'eyedropper',
        };
        const nextTool = toolShortcutMap[key];
        if (nextTool) {
          e.preventDefault();
          setBlurOverlayLayerId(null);
          setActiveBlurStackItemId(null);
          setEditingPathLayerId(null);
          setEditingWarpLayerId(null);
          setEditingFadeLayerId(null);
          setEditingClipPhotoId(null);
          setToolMode(nextTool);
          return;
        }
      }
      if (e.key === 'Escape') {
        if (editingPathLayerId || editingWarpLayerId || filterGalleryLayerId || removeBgLayerId || toolMode === 'pen') {
          // Handled cleanly by active overlay/modal
          return;
        }
        if (editingFadeLayerId) {
          setEditingFadeLayerId(null);
          return;
        }
        if (editingGradientTarget) {
          setEditingGradientTarget(null);
          return;
        }
        if (editingGradientTarget) {
          setEditingGradientTarget(null);
          return;
        }
        if (editingClipPhotoId) {
          const editedImg = layersRef.current.find((l) => l.id === editingClipPhotoId);
          setEditingClipPhotoId(null);
          if (editedImg && editedImg.type === 'image' && editedImg.clipMaskId) {
            handleSelectLayers([editedImg.clipMaskId]);
          } else {
            handleSelectLayers([]);
          }
          return;
        }
        if (toolMode !== 'select') {
          setToolMode('select');
          return;
        }
        if (blurOverlayLayerId) {
          setBlurOverlayLayerId(null);
          setActiveBlurStackItemId(null);
          return;
        }
        setContextMenu(null);
        handleSelectLayers([]);
        return;
      }
      if (
        !editingPathLayerId &&
        selectedLayerIds.length > 0 &&
        ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.key)
      ) {
        e.preventDefault();
        const step = e.shiftKey ? 10 : 1;
        const dx = e.key === 'ArrowLeft' ? -step : e.key === 'ArrowRight' ? step : 0;
        const dy = e.key === 'ArrowUp' ? -step : e.key === 'ArrowDown' ? step : 0;
        selectedLayerIds.forEach((id) => {
          const layer = layersRef.current.find((l) => l.id === id);
          if (!layer || layer.locked) return;
          handleUpdateLayerLocal(id, { x: layer.x + dx, y: layer.y + dy });
        });
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'Space') setSpacePanning(false);
    };
    const onBlur = () => setSpacePanning(false);

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
    };
  }, [
    blurOverlayLayerId,
    clipboardLayers.length,
    copiedStyle,
    handleCommitBatchUpdates,
    handleCopyLayers,
    handleCutLayers,
    handleDeleteSelected,
    handleDuplicateSelected,
    handleGroupSelected,
    handlePasteLayers,
    handleRedo,
    handleSelectLayers,
    handleUndo,
    showToast,
    handleUngroupSelected,
    handleCreateClippingMask,
    handleReleaseClippingMask,
    handleUpdateLayerLocal,
    leftPanelVisible,
    rightPanelVisible,
    selectedLayerIds,
    editingPathLayerId,
    editingWarpLayerId,
    editingFadeLayerId,
    editingGradientTarget,
    editingClipPhotoId,
    filterGalleryLayerId,
    removeBgLayerId,
    toolMode,
  ]);

  // Close top bar dropdown on outside click or Escape
  useEffect(() => {
    if (!topMenuOpen) return;
    const onPointerDown = (e: PointerEvent) => {
      if (topMenuRef.current && !topMenuRef.current.contains(e.target as Node)) {
        setTopMenuOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setTopMenuOpen(false);
    };
    window.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [topMenuOpen]);

  const selectedLayers = useMemo(
    () => layers.filter((l) => selectedLayerIds.includes(l.id)),
    [layers, selectedLayerIds]
  );
  const selectedTextCount = useMemo(
    () => selectedLayers.filter((l) => l.type === 'text').length,
    [selectedLayers]
  );

  const SHEET_DETENT_PCT: Record<'mini' | 'half' | 'full', number> = {
    mini: 28,
    half: 50,
    full: 84,
  };

  const handleSheetPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    const startPct = mobileSheetDragPct ?? SHEET_DETENT_PCT[mobileSheetDetent];
    mobileSheetDragRef.current = {
      active: true,
      startY: e.clientY,
      startPct,
      lastY: e.clientY,
      lastTime: performance.now(),
      moved: false,
    };
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handleSheetPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const drag = mobileSheetDragRef.current;
    if (!drag.active) return;
    const dy = e.clientY - drag.startY;
    if (Math.abs(dy) > 4) drag.moved = true;
    const containerH =
      workspaceRef.current?.getBoundingClientRect().height || Math.max(360, window.innerHeight - 120);
    const nextPct = Math.max(14, Math.min(88, drag.startPct - (dy / containerH) * 100));
    drag.lastY = e.clientY;
    drag.lastTime = performance.now();
    setMobileSheetDragPct(nextPct);
  };

  const handleSheetPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    const drag = mobileSheetDragRef.current;
    if (!drag.active) return;
    drag.active = false;
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // Ignore if pointer capture already released
    }

    if (!drag.moved) {
      setMobileSheetDragPct(null);
      setMobileSheetDetent((prev) =>
        prev === 'half' ? 'full' : prev === 'full' ? 'mini' : 'half'
      );
      return;
    }

    const containerH =
      workspaceRef.current?.getBoundingClientRect().height || Math.max(360, window.innerHeight - 120);
    const finalDy = e.clientY - drag.startY;
    const finalPct = Math.max(14, Math.min(88, drag.startPct - (finalDy / containerH) * 100));
    const dt = Math.max(1, performance.now() - drag.lastTime);
    const velocity = (e.clientY - drag.lastY) / dt; // positive = flick down

    setMobileSheetDragPct(null);
    if (finalPct < 20 || (velocity > 0.45 && finalPct < 42)) {
      setMobileSheet(null);
      return;
    }
    if (velocity < -0.45) {
      setMobileSheetDetent((prev) => (prev === 'mini' ? 'half' : 'full'));
      return;
    }
    if (finalPct < 39) setMobileSheetDetent('mini');
    else if (finalPct < 67) setMobileSheetDetent('half');
    else setMobileSheetDetent('full');
  };

  const handleMobileNavTap = (tab: SidebarTab | 'layers' | 'inspector') => {
    if (tab === 'layers') {
      if (mobileSheet === 'inspector' && inspectorTab === 'layers' && selectedLayerIds.length === 0) {
        setMobileSheet(null);
        return;
      }
      if (!mobileSheet) setMobileSheetDetent('half');
      setSelectedLayerIds([]);
      setInspectorTab('layers');
      setMobileSheet('inspector');
      return;
    }
    setMobileSheet((prev) => {
      if (prev === tab) {
        if (tab === 'inspector' && inspectorTab === 'layers' && selectedLayerIds.length === 0) {
          setInspectorTab('canvas');
          return 'inspector';
        }
        return null;
      }
      if (!prev) setMobileSheetDetent('half');
      if (tab === 'inspector') {
        setInspectorTab('canvas');
      } else {
        setActiveTab(tab);
      }
      return tab;
    });
  };

  return (
    <div className="h-[100dvh] w-screen flex flex-col bg-[#090B09] text-[#F3F6F1] overflow-hidden select-none">
      <input
        ref={fileInputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp,image/svg+xml,.svg"
        multiple
        className="hidden"
        onChange={(e) => {
          if (e.target.files) handleUploadFiles(e.target.files);
        }}
      />
      <input
        ref={svgInputRef}
        type="file"
        accept=".svg,image/svg+xml"
        className="hidden"
        onChange={async (e) => {
          const file = e.target.files?.[0];
          if (file) {
            const text = await file.text();
            handleImportSvgText(text, file.name);
          }
          e.target.value = '';
        }}
      />
      <input
        ref={elementInputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp"
        multiple
        className="hidden"
        onChange={(e) => {
          if (e.target.files) handleUploadElementFiles(e.target.files);
        }}
      />
      <input
        ref={replaceImageInputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) void handleReplaceImageFile(f);
        }}
      />

      {/* TOP STUDIO BAR (Super Clean, Safe-Area Ready) */}
      <header className="pt-safe px-safe shrink-0 border-b border-[#242C24] bg-[#101310] z-30">
        <div className="h-[52px] lg:h-14 px-2.5 lg:px-4 flex items-center justify-between gap-1.5 lg:gap-4">
        {/* Left: Logo + Design Title */}
        <div className="flex items-center gap-2 lg:gap-3 min-w-0 flex-1">
          <div className="flex items-center gap-2 shrink-0">
            <BrandMark size={26} />
            <span
              className="hidden sm:inline text-sm font-bold tracking-tight text-[#F3F6F1] whitespace-nowrap shrink-0"
              style={{ fontFamily: '"Plus Jakarta Sans", sans-serif' }}
            >
              Rupa Studio
            </span>
          </div>
          <span className="hidden sm:inline text-[#313B31] select-none">/</span>
          <input
            type="text"
            value={title}
            maxLength={80}
            onChange={(e) => setTitle(e.target.value)}
            aria-label="Design title"
            className="hidden sm:block w-36 md:w-52 lg:w-64 h-8 px-2 rounded-md bg-transparent hover:bg-[#1A1F1A] focus:bg-[#1A1F1A] border border-transparent focus:border-[#313B31] text-xs font-medium text-[#E3E9E0] outline-none truncate select-text"
          />
        </div>

        {/* Center: Undo / Redo */}
        <div className="flex items-center gap-0.5 shrink-0">
          <button
            type="button"
            onClick={handleUndo}
            disabled={undoStack.length === 0}
            className="min-w-[40px] min-h-[40px] lg:min-w-0 lg:min-h-0 p-2 lg:p-1.5 inline-flex items-center justify-center rounded-lg text-[#98A695] hover:text-[#F3F6F1] hover:bg-[#1A1F1A] active:scale-[0.96] disabled:opacity-35 transition-colors cursor-pointer touch-manipulation"
            title="Undo (Ctrl+Z)"
            aria-label="Undo"
          >
            <Undo2 className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={handleRedo}
            disabled={redoStack.length === 0}
            className="min-w-[40px] min-h-[40px] lg:min-w-0 lg:min-h-0 p-2 lg:p-1.5 inline-flex items-center justify-center rounded-lg text-[#98A695] hover:text-[#F3F6F1] hover:bg-[#1A1F1A] active:scale-[0.96] disabled:opacity-35 transition-colors cursor-pointer touch-manipulation"
            title="Redo (Ctrl+Shift+Z)"
            aria-label="Redo"
          >
            <Redo2 className="w-4 h-4" />
          </button>
        </div>

        {/* Right: Smart Snap Quick Switch + Command Search + Grouped Menu Dropdown + Primary Export */}
        <div className="flex items-center justify-end gap-1.5 lg:gap-2 shrink-0 flex-1">
          <button
            type="button"
            onClick={() =>
              setSmartSnapEnabled((prev) => {
                const next = !prev;
                showToast(next ? 'Smart snap guides ON' : 'Smart snap guides OFF');
                return next;
              })
            }
            aria-pressed={smartSnapEnabled}
            aria-label={
              smartSnapEnabled
                ? 'Hide smart snap alignment guides'
                : 'Show smart snap alignment guides'
            }
            title={
              smartSnapEnabled
                ? 'Smart snap guides ON (Ctrl+; · hold Alt to bypass)'
                : 'Smart snap guides OFF (Ctrl+;)'
            }
            className={`hidden sm:inline-flex h-8 px-2.5 rounded-lg border text-xs font-medium items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
              smartSnapEnabled
                ? 'bg-[#84CC16]/16 border-[#A3E635]/55 text-[#A3E635] hover:bg-[#84CC16]/24'
                : 'bg-[#1A1F1A] hover:bg-[#222922] border-[#242C24] text-[#98A695] hover:text-[#F3F6F1]'
            }`}
          >
            <Magnet className="w-3.5 h-3.5 shrink-0" />
            <span className="hidden md:inline">Snap</span>
            <span
              className={`w-6 h-3.5 rounded-full p-0.5 flex items-center transition-colors ${
                smartSnapEnabled ? 'bg-[#A3E635] justify-end' : 'bg-[#2C352C] justify-start'
              }`}
              aria-hidden="true"
            >
              <span
                className={`w-2.5 h-2.5 rounded-full shadow-sm ${
                  smartSnapEnabled ? 'bg-[#080B06]' : 'bg-[#839180]'
                }`}
              />
            </span>
          </button>
          <button
            type="button"
            onClick={() => {
              setCommandTab('commands');
              setCommandOpen(true);
            }}
            className="hidden sm:inline-flex h-8 px-2.5 rounded-lg bg-[#1A1F1A] hover:bg-[#222922] border border-[#242C24] text-xs text-[#98A695] hover:text-[#F3F6F1] items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors cursor-pointer"
            title="Command search & shortcuts (Ctrl+K)"
            aria-label="Command search"
          >
            <Command className="w-3.5 h-3.5" />
            <span className="font-mono text-[10px] text-[#637061]">Ctrl+K</span>
          </button>
          <div className="relative" ref={topMenuRef}>
            <button
              type="button"
              onClick={() => setTopMenuOpen((prev) => !prev)}
              aria-expanded={topMenuOpen}
              aria-haspopup="menu"
              aria-label="More options"
              className={`min-w-[40px] min-h-[40px] lg:min-w-0 lg:min-h-0 h-9 lg:h-8 px-2.5 rounded-lg border text-xs font-medium inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 transition-colors cursor-pointer active:scale-[0.96] touch-manipulation ${
                topMenuOpen
                  ? 'bg-[#1E251E] border-[#84CC16]/60 text-[#A3E635]'
                  : 'bg-[#1A1F1A] hover:bg-[#222922] border-[#242C24] text-[#E3E9E0]'
              }`}
              title="More options"
            >
              <MoreHorizontal className="w-4 h-4" />
              <span className="hidden sm:inline">Menu</span>
            </button>

            {topMenuOpen && (
              <div
                role="menu"
                className="absolute right-0 top-[calc(100%+8px)] w-64 rounded-xl bg-[#131713] border border-[#242C24] shadow-2xl overflow-hidden py-1.5 z-50"
              >
                {/* Section 1: File & Brand */}
                <div className="px-3 pt-1 pb-1 text-[10px] font-semibold uppercase tracking-wider text-[#637061]">
                  File & Brand
                </div>
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setTopMenuOpen(false);
                    setProjectsOpen(true);
                  }}
                  className="w-full px-3 py-2 text-xs text-[#E3E9E0] hover:bg-[#1A1F1A] flex items-center gap-2.5 transition-colors cursor-pointer"
                >
                  <FolderOpen className="w-3.5 h-3.5 text-[#A3E635]" />
                  <span>Saved Projects</span>
                </button>
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setTopMenuOpen(false);
                    setBrandKitOpen(true);
                  }}
                  className="w-full px-3 py-2 text-xs text-[#E3E9E0] hover:bg-[#1A1F1A] flex items-center gap-2.5 transition-colors cursor-pointer"
                >
                  <Palette className="w-3.5 h-3.5 text-[#A3E635]" />
                  <span>Brand Kit</span>
                </button>
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setTopMenuOpen(false);
                    void handleResetCanvas();
                  }}
                  className="w-full px-3 py-2 text-xs text-[#E3E9E0] hover:bg-[#1A1F1A] flex items-center gap-2.5 transition-colors cursor-pointer"
                >
                  <FilePlus2 className="w-3.5 h-3.5 text-[#98A695]" />
                  <span>New Canvas</span>
                </button>
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setTopMenuOpen(false);
                    setCarouselGridOpen(true);
                  }}
                  className="w-full px-3 py-2 text-xs text-[#E3E9E0] hover:bg-[#1A1F1A] flex items-center justify-between transition-colors cursor-pointer"
                >
                  <span className="inline-flex items-center gap-2.5">
                    <LayoutGrid className="w-3.5 h-3.5 text-[#A3E635]" />
                    Slide Grid Preview
                  </span>
                  <span className="text-[10px] font-mono tabular-nums text-[#637061]">
                    {slides.length}
                  </span>
                </button>

                {/* Section 2: View (Desktop) */}
                <div className="hidden lg:block my-1.5 border-t border-[#242C24]" />
                <div className="hidden lg:block px-3 pt-1 pb-1 text-[10px] font-semibold uppercase tracking-wider text-[#637061]">
                  View
                </div>
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => setLeftPanelVisible((prev) => !prev)}
                  className="hidden lg:flex w-full px-3 py-2 text-xs text-[#E3E9E0] hover:bg-[#1A1F1A] items-center justify-between transition-colors cursor-pointer"
                >
                  <span className="inline-flex items-center gap-2.5">
                    <PanelLeft className="w-3.5 h-3.5 text-[#98A695]" />
                    Left Panel
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="text-[10px] font-mono text-[#637061]">Ctrl+\</span>
                    {leftPanelVisible && <Check className="w-3.5 h-3.5 text-[#A3E635]" />}
                  </span>
                </button>
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => setRightPanelVisible((prev) => !prev)}
                  className="hidden lg:flex w-full px-3 py-2 text-xs text-[#E3E9E0] hover:bg-[#1A1F1A] items-center justify-between transition-colors cursor-pointer"
                >
                  <span className="inline-flex items-center gap-2.5">
                    <PanelRight className="w-3.5 h-3.5 text-[#98A695]" />
                    Right Panel
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="text-[10px] font-mono text-[#637061]">Ctrl+⇧+\</span>
                    {rightPanelVisible && <Check className="w-3.5 h-3.5 text-[#A3E635]" />}
                  </span>
                </button>
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setTopMenuOpen(false);
                    setActiveTab('size');
                    setLeftPanelVisible(true);
                    setDesktopDrawerOpen(true);
                  }}
                  className="hidden lg:flex w-full px-3 py-2 text-xs text-[#E3E9E0] hover:bg-[#1A1F1A] items-center justify-between transition-colors cursor-pointer"
                >
                  <span className="inline-flex items-center gap-2.5">
                    <Maximize2 className="w-3.5 h-3.5 text-[#98A695]" />
                    Canvas Size
                  </span>
                  <span className="text-[10px] font-mono tabular-nums text-[#637061]">
                    {canvas.width}×{canvas.height}
                  </span>
                </button>

                {/* Section 3: Canvas Guides */}
                <div className="my-1.5 border-t border-[#242C24]" />
                <div className="px-3 pt-1 pb-1 text-[10px] font-semibold uppercase tracking-wider text-[#637061]">
                  Canvas Guides
                </div>
                <button
                  type="button"
                  role="menuitem"
                  onClick={() =>
                    setSmartSnapEnabled((prev) => {
                      const next = !prev;
                      showToast(next ? 'Smart snap guides ON' : 'Smart snap guides OFF');
                      return next;
                    })
                  }
                  className="w-full px-3 py-2 text-xs text-[#E3E9E0] hover:bg-[#1A1F1A] flex items-center justify-between transition-colors cursor-pointer"
                >
                  <span className="inline-flex items-center gap-2.5">
                    <Magnet className="w-3.5 h-3.5 text-[#98A695]" />
                    Smart Snap Guides
                  </span>
                  <span className="inline-flex items-center gap-2">
                    <span className="text-[10px] font-mono text-[#637061]">Ctrl+;</span>
                    {smartSnapEnabled && <Check className="w-3.5 h-3.5 text-[#A3E635]" />}
                  </span>
                </button>
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => setShowGrid((prev) => !prev)}
                  className="w-full px-3 py-2 text-xs text-[#E3E9E0] hover:bg-[#1A1F1A] flex items-center justify-between transition-colors cursor-pointer"
                >
                  <span className="inline-flex items-center gap-2.5">
                    <Grid3X3 className="w-3.5 h-3.5 text-[#98A695]" />
                    Precision Grid
                  </span>
                  {showGrid && <Check className="w-3.5 h-3.5 text-[#A3E635]" />}
                </button>
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => setShowSafeZones((prev) => !prev)}
                  className="w-full px-3 py-2 text-xs text-[#E3E9E0] hover:bg-[#1A1F1A] flex items-center justify-between transition-colors cursor-pointer"
                >
                  <span className="inline-flex items-center gap-2.5">
                    <Frame className="w-3.5 h-3.5 text-[#98A695]" />
                    Safe Zone
                  </span>
                  {showSafeZones && <Check className="w-3.5 h-3.5 text-[#A3E635]" />}
                </button>
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setTopMenuOpen(false);
                    handleFitZoom();
                  }}
                  className="w-full px-3 py-2 text-xs text-[#E3E9E0] hover:bg-[#1A1F1A] flex items-center justify-between transition-colors cursor-pointer"
                >
                  <span className="inline-flex items-center gap-2.5">
                    <Maximize className="w-3.5 h-3.5 text-[#98A695]" />
                    Fit to Screen
                  </span>
                  <span className="text-[10px] font-mono tabular-nums text-[#637061]">
                    {Math.round(zoom * 100)}%
                  </span>
                </button>

                {/* Section 4: Account */}
                <div className="my-1.5 border-t border-[#242C24]" />
                <div className="px-3 pt-1 pb-1 text-[10px] font-semibold uppercase tracking-wider text-[#637061]">
                  Account
                </div>
                {authUser ? (
                  <div className="px-3 py-1.5 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      {authUser.photoURL ? (
                        <img
                          src={authUser.photoURL}
                          alt={authUser.displayName || 'Account'}
                          referrerPolicy="no-referrer"
                          className="w-6 h-6 rounded-full object-cover shrink-0"
                        />
                      ) : (
                        <span className="w-6 h-6 rounded-full bg-[#84CC16]/20 text-[#A3E635] text-[10px] font-bold flex items-center justify-center shrink-0">
                          {(authUser.displayName || authUser.email || 'U').slice(0, 1).toUpperCase()}
                        </span>
                      )}
                      <div className="min-w-0">
                        <div className="text-xs font-medium text-[#E3E9E0] truncate">
                          {authUser.displayName || 'Google Account'}
                        </div>
                        <div className="text-[10px] text-[#637061] truncate">
                          {authUser.email}
                        </div>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setTopMenuOpen(false);
                        void handleSignOut();
                      }}
                      disabled={authBusy}
                      className="p-1.5 rounded-md text-[#98A695] hover:text-[#FCA5A5] hover:bg-[#2A1619] disabled:opacity-50 cursor-pointer shrink-0"
                      title="Sign out of cloud sync"
                      aria-label="Sign out"
                    >
                      <LogOut className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setTopMenuOpen(false);
                      void handleSignInGoogle();
                    }}
                    disabled={authBusy}
                    className="w-full px-3 py-2 text-xs font-medium text-[#A3E635] hover:bg-[#1A1F1A] disabled:opacity-50 flex items-center gap-2.5 transition-colors cursor-pointer"
                  >
                    <LogIn className="w-3.5 h-3.5" />
                    <span>Sign in with Google</span>
                  </button>
                )}
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={() => {
              setExportInitialScope('active');
              setExportInitialTransparent(false);
              setExportOpen(true);
            }}
            className="h-9 lg:h-8 px-3 lg:px-3.5 rounded-lg bg-[#84CC16] hover:bg-[#A3E635] active:scale-[0.97] text-xs font-semibold text-[#0A0D07] inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors cursor-pointer touch-manipulation"
          >
            <Download className="w-3.5 h-3.5" />
            Export
          </button>
        </div>
        </div>
      </header>

      {/* MAIN WORKSPACE (Desktop: row | Mobile: split column when panel is open) */}
      <div
        ref={workspaceRef}
        className="relative flex-1 flex flex-col lg:flex-row min-h-0 overflow-hidden"
      >
        {/* Desktop Left Sidebar */}
        {leftPanelVisible && (
          <LeftSidebar
            activeTab={activeTab}
            onTabChange={(tab) => {
              setActiveTab(tab);
              setDesktopDrawerOpen(true);
            }}
            drawerOpen={desktopDrawerOpen}
            onToggleDrawer={() => setDesktopDrawerOpen((prev) => !prev)}
            onHidePanel={() => setLeftPanelVisible(false)}
            canvas={canvas}
            layers={layers}
            selectedLayerIds={selectedLayerIds}
            fontsMap={fontsMap}
            savedElements={mergedSavedElements}
            customTemplates={mergedCustomTemplates}
            uploadingElement={uploadingElement}
            cloudLoading={cloudLoading}
            cloudConnected={Boolean(authUser)}
            isAdmin={isAdmin}
            showSafeZones={showSafeZones}
            showGrid={showGrid}
            showThirds={showThirds}
            snapToGrid={snapToGrid}
            gridSize={gridSize}
            autoScaleOnResize={autoScaleOnResize}
            uploadingPhoto={uploadingPhoto}
            onToggleSafeZones={() => setShowSafeZones((prev) => !prev)}
            onToggleGrid={() => setShowGrid((prev) => !prev)}
            onToggleThirds={() => setShowThirds((prev) => !prev)}
            onToggleSnapToGrid={() => setSnapToGrid((prev) => !prev)}
            onGridSizeChange={setGridSize}
            onToggleAutoScaleOnResize={() => setAutoScaleOnResize((prev) => !prev)}
            onApplyTemplate={handleApplyTemplate}
            onOpenSaveTemplate={() => setSaveTemplateOpen(true)}
            onDeleteCustomTemplate={handleDeleteCustomTemplate}
            onSignInGoogle={handleSignInGoogle}
            onAddTextPreset={handleAddTextPreset}
            onAddTextEffectPreset={handleAddTextEffectPreset}
            onApplyTextEffectPreset={handleApplyTextEffectPreset}
            customTextEffects={mergedCustomTextEffects}
            customFontPairings={mergedFontPairings}
            hasSelectedText={selectedTextCount > 0}
            selectedTextCount={selectedTextCount}
            onAddFontPairing={handleAddFontPairing}
            onApplyFontPairing={handleApplyFontPairing}
            onOpenCreateFontPairing={handleOpenCreateBlankFontPairing}
            canSaveFontPairing={selectedLayers.length === 2 && selectedTextCount === 2}
            onSaveFontPairingFromSelection={handleOpenSaveFontPairingFromSelection}
            onDeleteFontPairing={handleDeleteFontPairing}
            onAddCustomTextEffect={handleAddCustomTextEffect}
            onApplyCustomTextEffect={handleApplyCustomTextEffect}
            onDeleteCustomTextEffect={handleDeleteCustomTextEffect}
            onOpenCreateCustomEffect={handleOpenCreateCustomEffect}
            onTriggerUpload={() => fileInputRef.current?.click()}
            onTriggerUploadElement={() => elementInputRef.current?.click()}
            onAddSavedElement={handleAddSavedElement}
            onDeleteSavedElement={handleDeleteSavedElement}
            onAddSamplePhoto={handleAddSamplePhoto}
            onAddShape={handleAddShape}
            onAddResizeFrame={handleAddResizeFrame}
            onAddVectorIcon={handleAddVectorIcon}
            favoriteIconIds={favoriteIconIds}
            recentIconIds={recentIconIds}
            onToggleFavoriteIcon={handleToggleFavoriteIcon}
            hasSelectedIcon={selectedLayers.length === 1 && selectedLayers[0].type === 'icon'}
            swapIconMode={swapIconMode}
            onSwapIconModeChange={setSwapIconMode}
            onAddPattern={handleAddPattern}
            onApplyPresetSize={handleApplyPresetSize}
            graphicPresets={graphicPresets}
            onApplyGraphicPreset={(preset) => void handleApplyGraphicPreset(preset)}
            onDeleteGraphicPreset={(id) => void handleDeleteGraphicPreset(id)}
            onOpenSaveGraphicPreset={() => setSaveGraphicModalOpen(true)}
            canSaveGraphicPreset={selectedLayers.length > 0}
            onApplyTexturePreset={handleApplyTexturePreset}
          />
        )}

        {/* Floating Re-open Handle for Hidden Left Panel */}
        {!leftPanelVisible && (
          <button
            type="button"
            onClick={() => setLeftPanelVisible(true)}
            className="hidden lg:flex fixed left-0 top-1/2 -translate-y-1/2 z-30 h-14 w-5 items-center justify-center rounded-r-lg bg-[#131713]/92 hover:bg-[#1E251E] border border-l-0 border-[#242C24] hover:border-[#84CC16]/60 text-[#98A695] hover:text-[#A3E635] shadow-xl transition-colors cursor-pointer"
            title="Show left panel (Ctrl+\)"
            aria-label="Show left panel"
          >
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        )}

        {/* Center Column: Quick-Access Stage Toolbar + Stage + Multi-Slide Deck Bar */}
        <div className="relative flex-1 flex flex-col min-w-0 min-h-0 overflow-hidden">
          <div className="relative shrink-0 h-10 lg:h-9 px-2.5 lg:px-3 bg-[#0D100D] border-b border-[#1E251E] flex items-center justify-between gap-2 z-20">
            <div className="flex items-center gap-1.5 lg:gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setSmartSnapEnabled((prev) => !prev)}
                aria-pressed={smartSnapEnabled}
                aria-label={
                  smartSnapEnabled
                    ? 'Disable smart snap guides and alignment feedback'
                    : 'Enable smart snap guides and alignment feedback'
                }
                title={
                  smartSnapEnabled
                    ? 'Smart snap guides ON — click to disable (Ctrl+;, or hold Alt while dragging to bypass)'
                    : 'Smart snap guides OFF — click to enable (Ctrl+;)'
                }
                className={`h-7 lg:h-6 px-2.5 rounded-md border inline-flex items-center gap-1.5 text-[11px] font-medium transition-colors cursor-pointer whitespace-nowrap touch-manipulation active:scale-[0.97] ${
                  smartSnapEnabled
                    ? 'bg-[#84CC16]/18 border-[#A3E635]/55 text-[#A3E635] hover:bg-[#84CC16]/26'
                    : 'bg-[#141914] border-[#242C24] text-[#98A695] hover:text-[#F3F6F1] hover:border-[#354035]'
                }`}
              >
                <Magnet className="w-3.5 h-3.5 shrink-0" />
                <span>Smart Snap</span>
                <span
                  className={`text-[9.5px] font-mono uppercase tracking-wider px-1 py-px rounded-[3px] leading-none ${
                    smartSnapEnabled
                      ? 'bg-[#A3E635] text-[#080B06] font-bold'
                      : 'bg-[#242C24] text-[#839180]'
                  }`}
                >
                  {smartSnapEnabled ? 'On' : 'Off'}
                </span>
              </button>
              {smartSnapEnabled && (
                <span className="hidden lg:inline text-[10.5px] text-[#7B8878] truncate">
                  Hold <kbd className="px-1 py-0.5 rounded bg-[#171C17] border border-[#263026] text-[9.5px] font-mono text-[#B7C3B4]">Alt</kbd> to bypass
                </span>
              )}
              <span className="w-px h-4 bg-[#1F261F] shrink-0 mx-0.5" aria-hidden="true" />
              <GlobalShadowAnglePicker
                layers={layers}
                open={globalShadowOpen}
                onOpenChange={setGlobalShadowOpen}
                fallbackAngle={globalShadowAngle}
                onPreviewAngle={handlePreviewGlobalShadowAngle}
                onCommitAngle={handleApplyGlobalShadowAngle}
              />
            </div>

            {dragDistance && (
              <div
                aria-live="polite"
                aria-label="Live drag distance measurements"
                className="flex items-center gap-1 min-w-0 overflow-x-auto no-scrollbar-x font-mono text-[10px] tabular-nums pl-1"
              >
                {([
                  { key: 'L', data: dragDistance.left, title: 'Left distance' },
                  { key: 'R', data: dragDistance.right, title: 'Right distance' },
                  { key: 'T', data: dragDistance.top, title: 'Top distance' },
                  { key: 'B', data: dragDistance.bottom, title: 'Bottom distance' },
                ] as const).map(({ key, data, title }) => {
                  if (!data) return null;
                  const isEqual = data.kind === 'equal';
                  const isLayer = data.kind === 'layer';
                  return (
                    <span
                      key={key}
                      title={`${title} (${isEqual ? 'equal spacing' : isLayer ? 'to layer' : 'to canvas edge'})`}
                      className={`inline-flex items-center gap-1 px-1.5 h-5 rounded border whitespace-nowrap ${
                        isEqual
                          ? 'bg-[#A3E635]/18 border-[#A3E635]/60 text-[#A3E635] font-semibold'
                          : isLayer
                            ? 'bg-[#84CC16]/12 border-[#84CC16]/40 text-[#D9F99D]'
                            : 'bg-[#141914] border-[#242C24] text-[#98A695]'
                      }`}
                    >
                      <span className="opacity-65">{key}</span>
                      <span>{isEqual ? `=${data.distance}px` : `${data.distance}px`}</span>
                    </span>
                  );
                })}
                {dragDistance.snapLabel && (
                  <span
                    className={`hidden md:inline-flex items-center gap-1 px-1.5 h-5 rounded border whitespace-nowrap font-semibold ${
                      dragDistance.bypassed
                        ? 'bg-amber-400/12 border-amber-400/45 text-amber-300'
                        : 'bg-[#84CC16]/18 border-[#A3E635]/55 text-[#A3E635]'
                    }`}
                  >
                    <span
                      className={`w-1.5 h-1.5 rounded-full ${
                        dragDistance.bypassed ? 'bg-amber-300' : 'bg-[#A3E635]'
                      }`}
                    />
                    {dragDistance.snapLabel}
                  </span>
                )}
              </div>
            )}
          </div>
          <div className="relative flex-1 flex flex-col min-w-0 min-h-0 overflow-hidden">
          {canRunPathfinder(selectedLayers) && !editingPathLayerId && (
            <div className="absolute top-3 left-1/2 -translate-x-1/2 z-30 max-w-[calc(100%-24px)] pointer-events-auto">
              <PathfinderControls
                selectedCount={selectedLayers.length}
                variant="toolbar"
                onOp={handlePathfinderOp}
              />
            </div>
          )}
          <CanvasStage
            ref={stageHandleRef}
            canvas={canvas}
            layers={layers}
            selectedLayerIds={selectedLayerIds}
            zoom={zoom}
            showSafeZones={showSafeZones}
            showGrid={showGrid}
            showThirds={showThirds}
            snapToGrid={snapToGrid}
            gridSize={gridSize}
            onSelectLayers={handleSelectLayers}
            onToggleSelectLayer={handleToggleSelectLayer}
            onUpdateLayerLocal={handleUpdateLayerLocal}
            onCommitLayerUpdate={handleCommitLayerUpdate}
            onCommitBatchUpdates={handleCommitBatchUpdates}
            onDropFiles={handleUploadFiles}
            onQuickAction={(action) => {
              if (action === 'upload') fileInputRef.current?.click();
              if (action === 'template') {
                setActiveTab('template');
                if (window.innerWidth < 1024) setMobileSheet('template');
                else {
                  setLeftPanelVisible(true);
                  setDesktopDrawerOpen(true);
                }
              }
              if (action === 'text') handleAddTextPreset('heading');
            }}
            onZoomChange={handleManualZoom}
            onFitZoom={handleFitZoom}
            onToggleGrid={() => setShowGrid((prev) => !prev)}
            onToggleSafeZones={() => setShowSafeZones((prev) => !prev)}
            onContextMenu={setContextMenu}
            blurOverlayLayerId={blurOverlayLayerId}
            activeBlurPinId={activeBlurPinId}
            activeBlurStackItemId={activeBlurStackItemId}
            onSelectBlurPin={setActiveBlurPinId}
            onUpdateBlurConfig={handleUpdateBlurConfig}
            onExitBlurOverlay={() => handleToggleBlurOverlay(null, null)}
            editTextRequestId={editTextRequestId}
            onClearEditTextRequest={() => setEditTextRequestId(null)}
            toolMode={toolMode}
            spacePanning={spacePanning}
            onToolModeChange={(nextMode) => {
              setEditingPathLayerId(null);
              setEditingWarpLayerId(null);
              setEditingFadeLayerId(null);
              setEditingClipPhotoId(null);
              setToolMode(nextMode);
            }}
            onPlaceTextAt={handlePlaceTextAt}
            onPlaceShapeAt={handlePlaceShapeAt}
            onPickColor={handleEyedropperPick}
            onSetImageAsBackground={handleSetImageAsBackground}
            onCreateClippingMask={handleCreateClippingMask}
            onReleaseClippingMask={handleReleaseClippingMask}
            onFitPhotoToMask={handleFitPhotoToMask}
            editingPathLayerId={editingPathLayerId}
            onEditPathChange={setEditingPathLayerId}
            onCreatePathLayer={handleCreatePathLayer}
            onConvertShapeToPath={handleConvertShapeToPath}
            smartSnapEnabled={smartSnapEnabled}
            onToggleSmartSnap={() => setSmartSnapEnabled((prev) => !prev)}
            onDragDistanceChange={setDragDistance}
            editingWarpLayerId={editingWarpLayerId}
            onEditWarpChange={setEditingWarpLayerId}
            editingFadeLayerId={editingFadeLayerId}
            onEditFadeChange={setEditingFadeLayerId}
            editingGradientTarget={editingGradientTarget}
            onEditGradientChange={(target) => {
              if (target) {
                setEditingFadeLayerId(null);
                setEditingClipPhotoId(null);
              }
              setEditingGradientTarget(target);
            }}
            onUpdateCanvasGradient={(backgroundGradient) =>
              handleUpdateCanvas({ backgroundGradient })
            }
            editingClipPhotoId={editingClipPhotoId}
            onEditClipPhotoChange={setEditingClipPhotoId}
            onOpenFilterGallery={setFilterGalleryLayerId}
            onOpenRemoveBg={setRemoveBgLayerId}
            onOpenExportSelection={handleOpenExportSelection}
            onDuplicateAtOffset={handleDuplicateAtOffset}
            onToast={showToast}
            hasCopiedStyle={Boolean(copiedStyle)}
            onCopyStyle={() => {
              if (selectedLayers.length === 1) {
                setCopiedStyle(extractLayerStyle(selectedLayers[0]));
                showToast('Style copied');
              }
            }}
            onPasteStyle={() => {
              if (!copiedStyle || selectedLayerIds.length === 0) return;
              const updates = selectedLayerIds
                .map((id) => {
                  const target = layersRef.current.find((l) => l.id === id);
                  if (!target || target.locked) return null;
                  return { id, patch: buildStylePatchForLayer(target, copiedStyle) };
                })
                .filter((u): u is { id: string; patch: Partial<CanvasLayer> } => Boolean(u));
              if (updates.length > 0) {
                handleCommitBatchUpdates(updates);
                showToast('Style pasted');
              }
            }}
            onDuplicateLayer={handleDuplicateLayer}
            onBringToFront={handleBringToFront}
            onDeleteLayer={handleDeleteLayer}
            onToggleLockLayer={handleToggleLock}
            onSaveAsEffect={(layer) => {
              setCustomEffectSeedLayer(layer);
              setCustomEffectModalOpen(true);
            }}
            onSaveFontPairing={handleOpenSaveFontPairingPair}
            onSaveGraphicPreset={() => setSaveGraphicModalOpen(true)}
            onGroupSelected={handleGroupSelected}
          />
          </div>

          <div className={mobileSheet ? 'hidden lg:block' : 'block'}>
            <SlideDeckBar
              slides={slides}
              activeSlideId={activeSlide.id}
              draftSavedLabel={draftSavedLabel}
              onSelectSlide={handleSelectSlide}
              onAddSlide={handleAddSlide}
              onDuplicateSlide={handleDuplicateSlide}
              onDeleteSlide={handleDeleteSlide}
              onReorderSlides={handleReorderSlides}
              onOpenGrid={() => setCarouselGridOpen(true)}
            />
          </div>
        </div>

        {/* Floating Re-open Handle for Hidden Right Panel */}
        {!rightPanelVisible && (
          <button
            type="button"
            onClick={() => setRightPanelVisible(true)}
            className="hidden lg:flex fixed right-0 top-1/2 -translate-y-1/2 z-30 h-14 w-5 items-center justify-center rounded-l-lg bg-[#131713]/92 hover:bg-[#1E251E] border border-r-0 border-[#242C24] hover:border-[#84CC16]/60 text-[#98A695] hover:text-[#A3E635] shadow-xl transition-colors cursor-pointer"
            title="Show canvas settings (Ctrl+Shift+\)"
            aria-label="Show canvas settings"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
          </button>
        )}

        {/* Desktop Right Inspector */}
        {rightPanelVisible && (
          <RightInspector
            canvas={canvas}
            slideCount={slides.length}
            selectedLayers={selectedLayers}
            fonts={fonts}
            fontsLoading={fontsLoading}
            fontsSource={fontsSource}
            brandKit={brandKit}
            onUpdateCanvas={handleUpdateCanvas}
            onApplyBackgroundToAllSlides={handleApplyBackgroundToAllSlides}
            onApplyLayerToAllSlides={handleApplyLayerToAllSlides}
            onUpdateLayer={handleCommitLayerUpdate}
            onUpdateLayerLive={handleUpdateLayerLive}
            onAlignSelection={handleAlignSelection}
            onDuplicateSelected={handleDuplicateSelected}
            onDeleteSelected={handleDeleteSelected}
            onBringToFront={handleBringToFront}
            onSendToBack={handleSendToBack}
            onFitImageToCanvas={handleFitImageToCanvas}
            onSetImageAsBackground={handleSetImageAsBackground}
            onCreateClippingMask={handleCreateClippingMask}
            onReleaseClippingMask={handleReleaseClippingMask}
            onFitPhotoToMask={handleFitPhotoToMask}
            onReplaceImage={handleTriggerReplaceImage}
            editingPathLayerId={editingPathLayerId}
            onEditPathChange={setEditingPathLayerId}
            onConvertShapeToPath={handleConvertShapeToPath}
            onPathfinderOp={handlePathfinderOp}
            editingWarpLayerId={editingWarpLayerId}
            onEditWarpChange={setEditingWarpLayerId}
            editingFadeLayerId={editingFadeLayerId}
            onEditFadeChange={(id) => {
              setEditingClipPhotoId(null);
              setEditingGradientTarget(null);
              setEditingFadeLayerId(id);
            }}
            editingGradientTarget={editingGradientTarget}
            onEditGradientChange={(target) => {
              setEditingFadeLayerId(null);
              setEditingClipPhotoId(null);
              setEditingGradientTarget(target);
            }}
            onEditClipPhoto={(imageId) => {
              setEditingFadeLayerId(null);
              setEditingClipPhotoId(imageId);
              setSelectedLayerIds([imageId]);
            }}
            onOpenFilterGallery={setFilterGalleryLayerId}
            onOpenRemoveBg={setRemoveBgLayerId}
            onApplyGlobalShadowAngle={handleApplyGlobalShadowAngle}
            onPreviewGlobalShadowAngle={handlePreviewGlobalShadowAngle}
            onReplaceDocumentColor={handleReplaceDocumentColor}
            onBatchOpacity={handleBatchOpacity}
            onSaveCustomSwatch={handleSaveCustomSwatch}
            onGroupSelected={handleGroupSelected}
            onUngroupSelected={handleUngroupSelected}
            onOpenBrandKit={() => setBrandKitOpen(true)}
            blurOverlayActive={
              selectedLayers.length === 1 && blurOverlayLayerId === selectedLayers[0].id
            }
            activeBlurPinId={activeBlurPinId}
            activeBlurStackItemId={activeBlurStackItemId}
            onToggleBlurOverlay={handleToggleBlurOverlay}
            onSelectBlurPin={setActiveBlurPinId}
            onFitTextBox={handleFitTextBox}
            hasCopiedStyle={Boolean(copiedStyle)}
            onCopyStyle={() => {
              if (selectedLayers.length === 1) {
                setCopiedStyle(extractLayerStyle(selectedLayers[0]));
                showToast('Style copied');
              }
            }}
            onPasteStyle={() => {
              if (!copiedStyle || selectedLayerIds.length === 0) return;
              const updates = selectedLayerIds
                .map((id) => {
                  const target = layersRef.current.find((l) => l.id === id);
                  if (!target || target.locked) return null;
                  return { id, patch: buildStylePatchForLayer(target, copiedStyle) };
                })
                .filter((u): u is { id: string; patch: Partial<CanvasLayer> } => Boolean(u));
              if (updates.length > 0) {
                handleCommitBatchUpdates(updates);
                showToast('Style pasted');
              }
            }}
            savedTextStyles={savedTextStyles}
            onSaveTextStyle={(layer) => {
              const next = [captureTextStyle(layer), ...savedTextStyles].slice(0, 12);
              setSavedTextStyles(next);
              saveSavedTextStyles(next);
              showToast('Text style saved');
            }}
            onSaveAsEffect={(layer) => {
              setCustomEffectSeedLayer(layer);
              setCustomEffectModalOpen(true);
            }}
            onSaveFontPairing={handleOpenSaveFontPairingPair}
            onSaveGraphicPreset={() => setSaveGraphicModalOpen(true)}
            onApplyTextStyle={(layerId, style) => {
              void loadGoogleFont(style.fontFamily, fontsMap.get(style.fontFamily)).then(() => {
                handleCommitLayerUpdate(layerId, applySavedTextStyleToPatch(style));
                showToast(`Applied ${style.name}`);
              });
            }}
            onDeleteTextStyle={(styleId) => {
              const next = savedTextStyles.filter((s) => s.id !== styleId);
              setSavedTextStyles(next);
              saveSavedTextStyles(next);
            }}
            inspectorTab={inspectorTab}
            onInspectorTabChange={setInspectorTab}
            allLayers={layers}
            selectedLayerIds={selectedLayerIds}
            onSelectLayer={handleSidebarSelectLayer}
            onToggleVisibility={handleToggleVisibility}
            onToggleLock={handleToggleLock}
            onMoveLayer={handleMoveLayer}
            onReorderLayer={handleReorderLayer}
            onRenameLayer={handleRenameLayer}
            onDuplicateLayerById={handleDuplicateLayer}
            onDeleteLayerById={handleDeleteLayer}
            onOpenLayers={() => {
              setSelectedLayerIds([]);
              setInspectorTab('layers');
              setRightPanelVisible(true);
            }}
            onHidePanel={() => setRightPanelVisible(false)}
          />
        )}
        {/* MOBILE DRAGGABLE 3-DETENT BOTTOM SHEET (Mini 28% / Sedang 50% / Penuh 84%) */}
        {mobileSheet && (
          <div
            style={{
              height: `${mobileSheetDragPct ?? SHEET_DETENT_PCT[mobileSheetDetent]}%`,
            }}
            className={`lg:hidden min-h-[168px] max-h-[88%] shrink-0 rounded-t-2xl border-t border-[#313B31] bg-[#131713] shadow-[0_-14px_36px_rgba(0,0,0,0.52)] flex flex-col overflow-hidden ${
              mobileSheetDragPct === null
                ? 'transition-[height] duration-200 ease-[cubic-bezier(0.16,1,0.3,1)]'
                : ''
            }`}
          >
            <div className="shrink-0 h-10 px-2.5 flex items-center justify-between gap-2 bg-[#131713] border-b border-[#1E251E]">
              {/* Detent Quick Buttons */}
              <div className="flex items-center gap-1 shrink-0" role="group" aria-label="Tinggi panel">
                {(
                  [
                    { id: 'mini', label: 'Mini', title: 'Ringkas (28%)' },
                    { id: 'half', label: '½', title: 'Sedang (50%)' },
                    { id: 'full', label: 'Full', title: 'Penuh (84%)' },
                  ] as const
                ).map((d) => {
                  const active = mobileSheetDetent === d.id && mobileSheetDragPct === null;
                  return (
                    <button
                      key={d.id}
                      type="button"
                      onClick={() => {
                        setMobileSheetDragPct(null);
                        setMobileSheetDetent(d.id);
                      }}
                      title={d.title}
                      className={`h-6 px-2 rounded text-[10px] font-medium transition-colors cursor-pointer touch-manipulation ${
                        active
                          ? 'bg-[#84CC16]/20 text-[#A3E635]'
                          : 'text-[#7D8C7B] hover:text-[#F3F6F1] hover:bg-[#1E251E]'
                      }`}
                    >
                      {d.label}
                    </button>
                  );
                })}
              </div>

              {/* Draggable Grab Handle */}
              <div
                onPointerDown={handleSheetPointerDown}
                onPointerMove={handleSheetPointerMove}
                onPointerUp={handleSheetPointerUp}
                onPointerCancel={handleSheetPointerUp}
                role="separator"
                aria-orientation="horizontal"
                aria-label="Geser untuk mengatur tinggi panel bawah"
                className="flex-1 h-full flex items-center justify-center cursor-ns-resize touch-none select-none"
              >
                <span className="w-10 h-1.5 rounded-full bg-[#435143]" />
              </div>

              <button
                type="button"
                onClick={() => setMobileSheet(null)}
                className="min-w-[36px] min-h-[36px] rounded-lg flex items-center justify-center text-[#98A695] hover:text-[#F3F6F1] hover:bg-[#1E251E] cursor-pointer touch-manipulation"
                aria-label="Tutup panel bawah"
                title="Tutup panel"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 min-h-0 overflow-hidden">
              {mobileSheet !== 'inspector' && (
                <LeftSidebar
                  mobileMode
                  activeTab={mobileSheet}
                  onTabChange={(tab) => {
                    setActiveTab(tab);
                    setMobileSheet(tab);
                  }}
                  onCloseMobile={() => setMobileSheet(null)}
                  canvas={canvas}
                  layers={layers}
                  selectedLayerIds={selectedLayerIds}
                  fontsMap={fontsMap}
                  savedElements={mergedSavedElements}
                  customTemplates={mergedCustomTemplates}
                  uploadingElement={uploadingElement}
                  cloudLoading={cloudLoading}
                  cloudConnected={Boolean(authUser)}
                  isAdmin={isAdmin}
                  showSafeZones={showSafeZones}
                  showGrid={showGrid}
                  showThirds={showThirds}
                  snapToGrid={snapToGrid}
                  gridSize={gridSize}
                  autoScaleOnResize={autoScaleOnResize}
                  uploadingPhoto={uploadingPhoto}
                  onToggleSafeZones={() => setShowSafeZones((prev) => !prev)}
                  onToggleGrid={() => setShowGrid((prev) => !prev)}
                  onToggleThirds={() => setShowThirds((prev) => !prev)}
                  onToggleSnapToGrid={() => setSnapToGrid((prev) => !prev)}
                  onGridSizeChange={setGridSize}
                  onToggleAutoScaleOnResize={() => setAutoScaleOnResize((prev) => !prev)}
                  onApplyTemplate={handleApplyTemplate}
                  onOpenSaveTemplate={() => setSaveTemplateOpen(true)}
                  onDeleteCustomTemplate={handleDeleteCustomTemplate}
                  onSignInGoogle={handleSignInGoogle}
                  onAddTextPreset={handleAddTextPreset}
                  onAddTextEffectPreset={handleAddTextEffectPreset}
                  onApplyTextEffectPreset={handleApplyTextEffectPreset}
                  customTextEffects={mergedCustomTextEffects}
                  customFontPairings={mergedFontPairings}
                  hasSelectedText={selectedTextCount > 0}
                  selectedTextCount={selectedTextCount}
                  onAddFontPairing={handleAddFontPairing}
                  onApplyFontPairing={handleApplyFontPairing}
                  onOpenCreateFontPairing={handleOpenCreateBlankFontPairing}
                  canSaveFontPairing={selectedLayers.length === 2 && selectedTextCount === 2}
                  onSaveFontPairingFromSelection={handleOpenSaveFontPairingFromSelection}
                  onDeleteFontPairing={handleDeleteFontPairing}
                  onAddCustomTextEffect={handleAddCustomTextEffect}
                  onApplyCustomTextEffect={handleApplyCustomTextEffect}
                  onDeleteCustomTextEffect={handleDeleteCustomTextEffect}
                  onOpenCreateCustomEffect={handleOpenCreateCustomEffect}
                  onTriggerUpload={() => fileInputRef.current?.click()}
                  onTriggerUploadElement={() => elementInputRef.current?.click()}
                  onAddSavedElement={handleAddSavedElement}
                  onDeleteSavedElement={handleDeleteSavedElement}
                  onAddSamplePhoto={handleAddSamplePhoto}
                  onAddShape={handleAddShape}
                  onAddResizeFrame={handleAddResizeFrame}
                  onAddVectorIcon={handleAddVectorIcon}
                  favoriteIconIds={favoriteIconIds}
                  recentIconIds={recentIconIds}
                  onToggleFavoriteIcon={handleToggleFavoriteIcon}
                  hasSelectedIcon={selectedLayers.length === 1 && selectedLayers[0].type === 'icon'}
                  swapIconMode={swapIconMode}
                  onSwapIconModeChange={setSwapIconMode}
                  onAddPattern={handleAddPattern}
                  onApplyPresetSize={handleApplyPresetSize}
                  graphicPresets={graphicPresets}
                  onApplyGraphicPreset={(preset) => void handleApplyGraphicPreset(preset)}
                  onDeleteGraphicPreset={(id) => void handleDeleteGraphicPreset(id)}
                  onOpenSaveGraphicPreset={() => setSaveGraphicModalOpen(true)}
                  canSaveGraphicPreset={selectedLayers.length > 0}
                  onApplyTexturePreset={handleApplyTexturePreset}
                />
              )}

              {mobileSheet === 'inspector' && (
                <RightInspector
                  mobileMode
                  onClose={() => setMobileSheet(null)}
                  canvas={canvas}
                  slideCount={slides.length}
                  selectedLayers={selectedLayers}
                  fonts={fonts}
                  fontsLoading={fontsLoading}
                  fontsSource={fontsSource}
                  brandKit={brandKit}
                  onUpdateCanvas={handleUpdateCanvas}
                  onApplyBackgroundToAllSlides={handleApplyBackgroundToAllSlides}
                  onApplyLayerToAllSlides={handleApplyLayerToAllSlides}
                  onUpdateLayer={handleCommitLayerUpdate}
                  onUpdateLayerLive={handleUpdateLayerLive}
                  onAlignSelection={handleAlignSelection}
                  onDuplicateSelected={handleDuplicateSelected}
                  onDeleteSelected={handleDeleteSelected}
                  onBringToFront={handleBringToFront}
                  onSendToBack={handleSendToBack}
                  onFitImageToCanvas={handleFitImageToCanvas}
                  onSetImageAsBackground={handleSetImageAsBackground}
                  onCreateClippingMask={handleCreateClippingMask}
                  onReleaseClippingMask={handleReleaseClippingMask}
                  onFitPhotoToMask={handleFitPhotoToMask}
            onReplaceImage={handleTriggerReplaceImage}
                  editingPathLayerId={editingPathLayerId}
                  onEditPathChange={setEditingPathLayerId}
                  onConvertShapeToPath={handleConvertShapeToPath}
                  onPathfinderOp={handlePathfinderOp}
                  editingWarpLayerId={editingWarpLayerId}
                  onEditWarpChange={setEditingWarpLayerId}
                  editingFadeLayerId={editingFadeLayerId}
                  onEditFadeChange={(id) => {
                    setEditingClipPhotoId(null);
                    setEditingGradientTarget(null);
                    setEditingFadeLayerId(id);
                  }}
                  editingGradientTarget={editingGradientTarget}
                  onEditGradientChange={(target) => {
                    setEditingFadeLayerId(null);
                    setEditingClipPhotoId(null);
                    setEditingGradientTarget(target);
                  }}
                  onEditClipPhoto={(imageId) => {
                    setEditingFadeLayerId(null);
                    setEditingClipPhotoId(imageId);
                    setSelectedLayerIds([imageId]);
                  }}
                  onOpenFilterGallery={setFilterGalleryLayerId}
                  onOpenRemoveBg={setRemoveBgLayerId}
                  onApplyGlobalShadowAngle={handleApplyGlobalShadowAngle}
                  onPreviewGlobalShadowAngle={handlePreviewGlobalShadowAngle}
                  onReplaceDocumentColor={handleReplaceDocumentColor}
                  onBatchOpacity={handleBatchOpacity}
                  onSaveCustomSwatch={handleSaveCustomSwatch}
                  onGroupSelected={handleGroupSelected}
                  onUngroupSelected={handleUngroupSelected}
                  onOpenBrandKit={() => setBrandKitOpen(true)}
                  blurOverlayActive={
                    selectedLayers.length === 1 && blurOverlayLayerId === selectedLayers[0].id
                  }
                  activeBlurPinId={activeBlurPinId}
                  activeBlurStackItemId={activeBlurStackItemId}
                  onToggleBlurOverlay={(layerId, stackItemId) => {
                    handleToggleBlurOverlay(layerId, stackItemId);
                    if (layerId) setMobileSheet(null);
                  }}
                  onSelectBlurPin={setActiveBlurPinId}
                  onFitTextBox={handleFitTextBox}
                  hasCopiedStyle={Boolean(copiedStyle)}
                  onCopyStyle={() => {
                    if (selectedLayers.length === 1) {
                      setCopiedStyle(extractLayerStyle(selectedLayers[0]));
                      showToast('Style copied');
                    }
                  }}
                  onPasteStyle={() => {
                    if (!copiedStyle || selectedLayerIds.length === 0) return;
                    const updates = selectedLayerIds
                      .map((id) => {
                        const target = layersRef.current.find((l) => l.id === id);
                        if (!target || target.locked) return null;
                        return { id, patch: buildStylePatchForLayer(target, copiedStyle) };
                      })
                      .filter((u): u is { id: string; patch: Partial<CanvasLayer> } => Boolean(u));
                    if (updates.length > 0) {
                      handleCommitBatchUpdates(updates);
                      showToast('Style pasted');
                    }
                  }}
                  savedTextStyles={savedTextStyles}
                  onSaveTextStyle={(layer) => {
                    const next = [captureTextStyle(layer), ...savedTextStyles].slice(0, 12);
                    setSavedTextStyles(next);
                    saveSavedTextStyles(next);
                    showToast('Text style saved');
                  }}
                  onSaveAsEffect={(layer) => {
                    setCustomEffectSeedLayer(layer);
                    setCustomEffectModalOpen(true);
                  }}
                  onSaveFontPairing={handleOpenSaveFontPairingPair}
                  onSaveGraphicPreset={() => setSaveGraphicModalOpen(true)}
                  onApplyTextStyle={(layerId, style) => {
                    void loadGoogleFont(style.fontFamily, fontsMap.get(style.fontFamily)).then(() => {
                      handleCommitLayerUpdate(layerId, applySavedTextStyleToPatch(style));
                      showToast(`Applied ${style.name}`);
                    });
                  }}
                  onDeleteTextStyle={(styleId) => {
                    const next = savedTextStyles.filter((s) => s.id !== styleId);
                    setSavedTextStyles(next);
                    saveSavedTextStyles(next);
                  }}
                  inspectorTab={inspectorTab}
                  onInspectorTabChange={setInspectorTab}
                  allLayers={layers}
                  selectedLayerIds={selectedLayerIds}
                  onSelectLayer={handleSidebarSelectLayer}
                  onToggleVisibility={handleToggleVisibility}
                  onToggleLock={handleToggleLock}
                  onMoveLayer={handleMoveLayer}
                  onReorderLayer={handleReorderLayer}
                  onRenameLayer={handleRenameLayer}
                  onDuplicateLayerById={handleDuplicateLayer}
                  onDeleteLayerById={handleDeleteLayer}
                  onOpenLayers={() => {
                    setSelectedLayerIds([]);
                    setInspectorTab('layers');
                  }}
                />
              )}
            </div>
          </div>
        )}
      </div>

      {/* MOBILE CONTEXTUAL QUICK BAR (docked cleanly above bottom nav, never overlaps slides/zoom) */}
      {selectedLayerIds.length > 0 && !mobileSheet && (() => {
        const singleSel = selectedLayers.length === 1 ? selectedLayers[0] : null;
        const canEditText = Boolean(singleSel && singleSel.type === 'text' && !singleSel.locked);
        const allLocked = selectedLayers.length > 0 && selectedLayers.every((l) => l.locked);
        return (
          <div className="lg:hidden shrink-0 px-safe border-t border-[#242C24] bg-[#111511]/96 backdrop-blur-md z-40">
            <div className="flex items-center gap-1 px-2 py-1.5 overflow-x-auto no-scrollbar-x">
              <button
                type="button"
                onClick={() => {
                  setMobileSheetDetent('half');
                  setInspectorTab('canvas');
                  setMobileSheet('inspector');
                }}
                className="min-h-[42px] px-3 rounded-xl bg-[#84CC16]/20 border border-[#A3E635]/40 text-[#A3E635] text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer active:scale-[0.97] touch-manipulation"
              >
                <SlidersHorizontal className="w-4 h-4" />
                Properties
              </button>
              {canEditText && singleSel && (
                <button
                  type="button"
                  onClick={() => setEditTextRequestId(singleSel.id)}
                  className="min-h-[42px] px-2.5 rounded-xl bg-[#1A1F1A] border border-[#242C24] text-[#E3E9E0] text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer active:scale-[0.97] touch-manipulation"
                  title="Edit teks"
                >
                  <Pencil className="w-3.5 h-3.5 text-[#A3E635]" />
                  Edit
                </button>
              )}
              <button
                type="button"
                onClick={handleDuplicateSelected}
                className="min-w-[42px] min-h-[42px] px-2.5 rounded-xl bg-[#171C17] border border-[#242C24] text-[#CBD5C8] inline-flex items-center justify-center gap-1 text-[11px] font-medium whitespace-nowrap shrink-0 cursor-pointer active:scale-[0.97] touch-manipulation"
                title="Duplikat layer"
                aria-label="Duplikat layer"
              >
                <Copy className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => {
                  if (singleSel) {
                    handleToggleLock(singleSel.id);
                  } else {
                    const nextLocked = !allLocked;
                    handleCommitBatchUpdates(
                      selectedLayerIds.map((id) => ({ id, patch: { locked: nextLocked } }))
                    );
                  }
                }}
                className={`min-w-[42px] min-h-[42px] px-2.5 rounded-xl border inline-flex items-center justify-center whitespace-nowrap shrink-0 cursor-pointer active:scale-[0.97] touch-manipulation ${
                  allLocked
                    ? 'bg-amber-400/15 border-amber-400/45 text-amber-300'
                    : 'bg-[#171C17] border-[#242C24] text-[#CBD5C8]'
                }`}
                title={allLocked ? 'Buka kunci layer' : 'Kunci layer'}
                aria-label={allLocked ? 'Buka kunci layer' : 'Kunci layer'}
              >
                {allLocked ? <Unlock className="w-4 h-4" /> : <Lock className="w-4 h-4" />}
              </button>
              {singleSel && (
                <button
                  type="button"
                  onClick={() => handleBringToFront(singleSel.id)}
                  className="min-w-[42px] min-h-[42px] px-2.5 rounded-xl bg-[#171C17] border border-[#242C24] text-[#CBD5C8] inline-flex items-center justify-center whitespace-nowrap shrink-0 cursor-pointer active:scale-[0.97] touch-manipulation"
                  title="Bawa ke depan"
                  aria-label="Bawa ke depan"
                >
                  <ArrowUpToLine className="w-4 h-4" />
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  const hMap = computeAlignmentPatches(layersRef.current, selectedLayerIds, canvas, 'center-h');
                  const vMap = computeAlignmentPatches(layersRef.current, selectedLayerIds, canvas, 'center-v');
                  const merged = new Map<string, Partial<CanvasLayer>>();
                  hMap.forEach((p, id) => merged.set(id, { ...p }));
                  vMap.forEach((p, id) => merged.set(id, { ...(merged.get(id) ?? {}), ...p }));
                  if (merged.size > 0) {
                    const updates: Array<{ id: string; patch: Partial<CanvasLayer> }> = [];
                    merged.forEach((patch, id) => updates.push({ id, patch }));
                    handleCommitBatchUpdates(updates);
                    showToast('Layer dipusatkan ke tengah kanvas');
                  }
                }}
                className="min-w-[42px] min-h-[42px] px-2.5 rounded-xl bg-[#171C17] border border-[#242C24] text-[#CBD5C8] inline-flex items-center justify-center whitespace-nowrap shrink-0 cursor-pointer active:scale-[0.97] touch-manipulation"
                title="Posisikan tengah kanvas"
                aria-label="Posisikan tengah kanvas"
              >
                <AlignCenterHorizontal className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={handleDeleteSelected}
                className="min-w-[42px] min-h-[42px] px-2.5 rounded-xl bg-[#241417] border border-[#442228] text-[#FCA5A5] inline-flex items-center justify-center whitespace-nowrap shrink-0 cursor-pointer active:scale-[0.97] touch-manipulation"
                title="Hapus layer"
                aria-label="Hapus layer"
              >
                <Trash2 className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setSelectedLayerIds([])}
                className="ml-auto min-w-[42px] min-h-[42px] px-2.5 rounded-xl bg-[#171C17] border border-[#242C24] text-[#98A695] inline-flex items-center justify-center whitespace-nowrap shrink-0 cursor-pointer active:scale-[0.97] touch-manipulation"
                title="Selesai / lepas pilihan"
                aria-label="Lepas pilihan layer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        );
      })()}

      {/* MOBILE BOTTOM NAVIGATION RAIL (Icon + concise label, generous 48px targets, safe area bottom) */}
      <nav className="lg:hidden shrink-0 border-t border-[#242C24] bg-[#101310] pb-safe px-safe z-50">
        <div className="min-h-[64px] flex items-center overflow-x-auto no-scrollbar-x px-2 py-1.5 gap-1.5">
          {MOBILE_NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active =
              item.id === 'layers'
                ? mobileSheet === 'inspector' && inspectorTab === 'layers' && selectedLayerIds.length === 0
                : item.id === 'inspector'
                  ? mobileSheet === 'inspector' && !(inspectorTab === 'layers' && selectedLayerIds.length === 0)
                  : mobileSheet === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleMobileNavTap(item.id)}
                className={`flex-1 shrink-0 min-w-[62px] min-h-[48px] px-1.5 rounded-xl flex flex-col items-center justify-center gap-1 transition-colors cursor-pointer touch-manipulation active:scale-[0.96] ${
                  active
                    ? 'bg-[#84CC16]/16 text-[#A3E635]'
                    : 'text-[#98A695] hover:text-[#F3F6F1]'
                }`}
              >
                <Icon className="w-[19px] h-[19px] shrink-0" />
                <span className="text-[10px] font-medium leading-none whitespace-nowrap truncate max-w-full">
                  {item.label}
                </span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* EXPORT MODAL */}
      <ExportModal
        open={exportOpen}
        onClose={() => setExportOpen(false)}
        title={title}
        canvas={canvas}
        slideCount={slides.length}
        activeSlideIndex={activeSlideIndex}
        selectedCount={selectedLayerIds.length}
        initialScope={exportInitialScope}
        initialTransparentBg={exportInitialTransparent}
        selectionBounds={
          exportOpen && selectedLayerIds.length > 0
            ? stageHandleRef.current?.getSelectionBounds(selectedLayerIds, 0) ?? null
            : null
        }
        onExport={handleExport}
        onCopyImage={handleCopyImage}
      />

      {/* SAVE CUSTOM TEMPLATE MODAL */}
      <SaveTemplateModal
        open={saveTemplateOpen}
        onClose={() => setSaveTemplateOpen(false)}
        canvas={canvas}
        layers={layers}
        cloudConnected={Boolean(authUser)}
        onSave={handleSaveCustomTemplate}
      />

      {/* SAVE GRAPHIC PRESET MODAL */}
      <SaveGraphicPresetModal
        open={saveGraphicModalOpen}
        onClose={() => setSaveGraphicModalOpen(false)}
        selectedLayers={selectedLayers}
        previewBg={canvasPreviewBg}
        cloudConnected={Boolean(authUser)}
        onSave={handleSaveGraphicPreset}
      />

      {/* PROJECTS GALLERY MODAL */}
      <ProjectsModal
        open={projectsOpen}
        onClose={() => setProjectsOpen(false)}
        projects={projects}
        activeProjectId={activeProjectId}
        activeTitle={title}
        loading={projectsLoading}
        saving={projectsSaving}
        cloudConnected={Boolean(authUser)}
        onSaveCurrent={handleSaveProject}
        onOpenProject={handleOpenProject}
        onRenameProject={handleRenameProject}
        onDeleteProject={handleDeleteProject}
        onNewProject={async () => {
          await handleResetCanvas();
          setProjectsOpen(false);
        }}
        onSignInGoogle={handleSignInGoogle}
      />

      {/* BRAND KIT MODAL */}
      <BrandKitModal
        open={brandKitOpen}
        onClose={() => setBrandKitOpen(false)}
        brandKit={brandKit}
        fonts={fonts}
        fontsLoading={fontsLoading}
        fontsSource={fontsSource}
        cloudConnected={Boolean(authUser)}
        onSaveBrandKit={handleSaveBrandKit}
        onInsertLogo={handleInsertBrandLogo}
      />

      {/* CAROUSEL SLIDES GRID PREVIEW MODAL */}
      <CarouselGridModal
        open={carouselGridOpen}
        slides={slides}
        activeSlideId={activeSlide.id}
        onClose={() => setCarouselGridOpen(false)}
        onSelectSlide={handleSelectSlide}
        onAddSlide={handleAddSlide}
        onDuplicateSlide={handleDuplicateSlide}
        onDeleteSlide={handleDeleteSlide}
        onReorderSlides={handleReorderSlides}
      />

      {/* CANVAS RIGHT-CLICK CONTEXT MENU */}
      <CanvasContextMenu
        menu={contextMenu}
        selectedCount={selectedLayers.length}
        canGroup={selectedLayers.length >= 2}
        canUngroup={selectedLayers.some((l) => Boolean(l.groupId))}
        hasClipboard={clipboardLayers.length > 0}
        hasCopiedStyle={Boolean(copiedStyle)}
        isLocked={selectedLayers.length === 1 ? Boolean(selectedLayers[0].locked) : false}
        onClose={() => setContextMenu(null)}
        onCopy={handleCopyLayers}
        onCut={handleCutLayers}
        onPaste={handlePasteLayers}
        onCopyStyle={() => {
          if (selectedLayers.length === 1) {
            setCopiedStyle(extractLayerStyle(selectedLayers[0]));
            showToast('Style copied');
          }
        }}
        onPasteStyle={() => {
          if (!copiedStyle || selectedLayerIds.length === 0) return;
          const updates = selectedLayerIds
            .map((id) => {
              const target = layersRef.current.find((l) => l.id === id);
              if (!target || target.locked) return null;
              return { id, patch: buildStylePatchForLayer(target, copiedStyle) };
            })
            .filter((u): u is { id: string; patch: Partial<CanvasLayer> } => Boolean(u));
          if (updates.length > 0) {
            handleCommitBatchUpdates(updates);
            showToast('Style pasted');
          }
        }}
        onDuplicate={handleDuplicateSelected}
        onGroup={handleGroupSelected}
        onUngroup={handleUngroupSelected}
        onBringForward={() => {
          if (selectedLayerIds.length > 0) handleMoveLayer(selectedLayerIds[0], 'up');
        }}
        onSendBackward={() => {
          if (selectedLayerIds.length > 0) handleMoveLayer(selectedLayerIds[0], 'down');
        }}
        onBringToFront={() => {
          if (selectedLayerIds.length > 0) handleBringToFront(selectedLayerIds[0]);
        }}
        onSendToBack={() => {
          if (selectedLayerIds.length > 0) handleSendToBack(selectedLayerIds[0]);
        }}
        onToggleLock={() => {
          if (selectedLayerIds.length === 1) handleToggleLock(selectedLayerIds[0]);
        }}
        onSetAsBackground={
          selectedLayers.length === 1 && selectedLayers[0]?.type === 'image'
            ? () => handleSetImageAsBackground(selectedLayers[0].id)
            : undefined
        }
        onCreateClippingMask={(() => {
          const pair = getClipMaskPairFromSelection(selectedLayers);
          if (pair) return () => handleCreateClippingMask(pair.image.id, pair.mask.id);
          if (selectedLayers.length === 1 && selectedLayers[0]?.type === 'image' && !selectedLayers[0].clipMaskId) {
            const idx = layers.findIndex((l) => l.id === selectedLayers[0].id);
            const below =
              idx > 0
                ? [...layers.slice(0, idx)].reverse().find((l) => isValidClipMaskTarget(l))
                : undefined;
            if (below) return () => handleCreateClippingMask(selectedLayers[0].id, below.id);
          }
          return undefined;
        })()}
        onReleaseClippingMask={
          selectedLayers.length === 1 &&
          selectedLayers[0]?.type === 'image' &&
          Boolean(selectedLayers[0].clipMaskId)
            ? () => handleReleaseClippingMask(selectedLayers[0].id)
            : undefined
        }
        onExportSelection={selectedLayers.length > 0 ? handleOpenExportSelection : undefined}
        onDelete={handleDeleteSelected}
      />

      {/* QUICK COMMAND SEARCH & KEYBOARD SHORTCUTS MODAL */}
      <CommandPaletteModal
        open={commandOpen}
        initialTab={commandTab}
        onClose={() => setCommandOpen(false)}
        commands={
          [
            { id: 'tool-select', label: 'Selection Tool', group: 'Tools', shortcut: 'V', onRun: () => { setBlurOverlayLayerId(null); setActiveBlurStackItemId(null); setToolMode('select'); } },
            { id: 'tool-hand', label: 'Hand / Pan Tool', group: 'Tools', shortcut: 'H', onRun: () => { setBlurOverlayLayerId(null); setActiveBlurStackItemId(null); setToolMode('hand'); } },
            { id: 'tool-text', label: 'Text Placement Tool', group: 'Tools', shortcut: 'T', onRun: () => { setBlurOverlayLayerId(null); setActiveBlurStackItemId(null); setToolMode('text'); } },
            { id: 'tool-rect', label: 'Rectangle Draw Tool', group: 'Tools', shortcut: 'R', onRun: () => { setBlurOverlayLayerId(null); setActiveBlurStackItemId(null); setToolMode('rect'); } },
            { id: 'tool-circle', label: 'Circle Draw Tool', group: 'Tools', shortcut: 'O', onRun: () => { setBlurOverlayLayerId(null); setActiveBlurStackItemId(null); setToolMode('circle'); } },
            { id: 'tool-line', label: 'Line Draw Tool', group: 'Tools', shortcut: 'L', onRun: () => { setBlurOverlayLayerId(null); setActiveBlurStackItemId(null); setEditingPathLayerId(null); setToolMode('line'); } },
            { id: 'tool-pen', label: 'Pen Tool (Vector Path)', group: 'Tools', shortcut: 'P', onRun: () => { setBlurOverlayLayerId(null); setActiveBlurStackItemId(null); setEditingPathLayerId(null); setToolMode('pen'); } },
            { id: 'tool-eyedropper', label: 'Eyedropper Color Picker', group: 'Tools', shortcut: 'I', onRun: () => { setBlurOverlayLayerId(null); setActiveBlurStackItemId(null); setEditingPathLayerId(null); setToolMode('eyedropper'); } },
            { id: 'add-heading', label: 'Add Heading Text', group: 'Create', onRun: () => void handleAddTextPreset('heading') },
            { id: 'add-3d', label: 'Add 3D Effect Text', group: 'Create', onRun: () => void handleAddTextEffectPreset('retro') },
            { id: 'upload-photo', label: 'Upload Photo', group: 'Create', onRun: () => fileInputRef.current?.click() },
            { id: 'add-rect', label: 'Add Rectangle Shape', group: 'Create', onRun: () => handleAddShape('rect') },
            { id: 'add-circle', label: 'Add Circle Shape', group: 'Create', onRun: () => handleAddShape('circle') },
            { id: 'copy-style', label: 'Copy Selected Layer Style', group: 'Style', shortcut: 'Ctrl+Shift+C', disabled: selectedLayers.length !== 1, onRun: () => { if (selectedLayers.length === 1) { setCopiedStyle(extractLayerStyle(selectedLayers[0])); showToast('Style copied'); } } },
            { id: 'paste-style', label: 'Paste Style to Selected', group: 'Style', shortcut: 'Ctrl+Shift+V', disabled: !copiedStyle || selectedLayers.length === 0, onRun: () => { if (!copiedStyle) return; const updates = selectedLayerIds.map((id) => { const t = layersRef.current.find((l) => l.id === id); return t && !t.locked ? { id, patch: buildStylePatchForLayer(t, copiedStyle) } : null; }).filter((u): u is { id: string; patch: Partial<CanvasLayer> } => Boolean(u)); if (updates.length > 0) { handleCommitBatchUpdates(updates); showToast('Style pasted'); } } },
            { id: 'duplicate', label: 'Duplicate Selected Layer', group: 'Edit', shortcut: 'Ctrl+D', disabled: selectedLayers.length === 0, onRun: handleDuplicateSelected },
            { id: 'group', label: 'Group Selected Layers', group: 'Edit', shortcut: 'Ctrl+G', disabled: selectedLayers.length < 2, onRun: handleGroupSelected },
            { id: 'ungroup', label: 'Ungroup Layers', group: 'Edit', shortcut: 'Ctrl+Shift+G', disabled: !selectedLayers.some((l) => Boolean(l.groupId)), onRun: handleUngroupSelected },
            { id: 'align-center', label: 'Center Horizontally & Vertically', group: 'Layout', disabled: selectedLayers.length === 0, onRun: () => { const hMap = computeAlignmentPatches(layersRef.current, selectedLayerIds, canvas, 'center-h'); const vMap = computeAlignmentPatches(layersRef.current, selectedLayerIds, canvas, 'center-v'); const merged = new Map<string, Partial<CanvasLayer>>(); hMap.forEach((p, id) => merged.set(id, { ...p })); vMap.forEach((p, id) => merged.set(id, { ...(merged.get(id) ?? {}), ...p })); if (merged.size > 0) { const updates: Array<{ id: string; patch: Partial<CanvasLayer> }> = []; merged.forEach((patch, id) => updates.push({ id, patch })); handleCommitBatchUpdates(updates); } } },
            { id: 'fit-text', label: 'Fit Text Box to Content', group: 'Layout', disabled: selectedLayers.length !== 1 || selectedLayers[0]?.type !== 'text', onRun: () => { if (selectedLayers[0]) handleFitTextBox(selectedLayers[0].id); } },
            { id: 'set-photo-bg', label: 'Set Photo as Background', group: 'Layout', disabled: selectedLayers.length !== 1 || selectedLayers[0]?.type !== 'image', onRun: () => { if (selectedLayers[0]) handleSetImageAsBackground(selectedLayers[0].id); } },
            { id: 'create-clip-mask', label: 'Create Clipping Mask (Photo in Shape/Text)', group: 'Edit', shortcut: 'Ctrl+Alt+G', disabled: !getClipMaskPairFromSelection(selectedLayers) && !(selectedLayers.length === 1 && selectedLayers[0]?.type === 'image' && !selectedLayers[0].clipMaskId && layers.slice(0, layers.findIndex((l) => l.id === selectedLayers[0].id)).some((l) => isValidClipMaskTarget(l))), onRun: () => { const pair = getClipMaskPairFromSelection(selectedLayers); if (pair) { handleCreateClippingMask(pair.image.id, pair.mask.id); return; } if (selectedLayers.length === 1 && selectedLayers[0]?.type === 'image') { const idx = layers.findIndex((l) => l.id === selectedLayers[0].id); const below = idx > 0 ? [...layers.slice(0, idx)].reverse().find((l) => isValidClipMaskTarget(l)) : undefined; if (below) handleCreateClippingMask(selectedLayers[0].id, below.id); } } },
            { id: 'release-clip-mask', label: 'Release Clipping Mask', group: 'Edit', shortcut: 'Ctrl+Alt+G', disabled: !(selectedLayers.length === 1 && selectedLayers[0]?.type === 'image' && Boolean(selectedLayers[0].clipMaskId)), onRun: () => { if (selectedLayers[0]) handleReleaseClippingMask(selectedLayers[0].id); } },
            { id: 'fit-photo-mask', label: 'Fit Photo to Clipping Mask', group: 'Layout', disabled: !(selectedLayers.length === 1 && selectedLayers[0]?.type === 'image' && Boolean(selectedLayers[0].clipMaskId)), onRun: () => { if (selectedLayers[0]) handleFitPhotoToMask(selectedLayers[0].id); } },
            { id: 'undo', label: 'Undo', group: 'Edit', shortcut: 'Ctrl+Z', disabled: undoStack.length === 0, onRun: handleUndo },
            { id: 'redo', label: 'Redo', group: 'Edit', shortcut: 'Ctrl+Shift+Z', disabled: redoStack.length === 0, onRun: handleRedo },
            { id: 'toggle-grid', label: 'Toggle Grid Overlay', group: 'View', onRun: () => setShowGrid((prev) => !prev) },
            { id: 'toggle-smart-snap', label: 'Toggle Smart Alignment Guides', group: 'View', shortcut: 'Ctrl+;', onRun: () => setSmartSnapEnabled((prev) => { const next = !prev; showToast(next ? 'Smart snap guides ON' : 'Smart snap guides OFF'); return next; }) },
            { id: 'open-global-light', label: 'Global Shadow Angle Picker', group: 'Layout', onRun: () => setGlobalShadowOpen(true) },
            { id: 'toggle-safe', label: 'Toggle Safe Zones', group: 'View', onRun: () => setShowSafeZones((prev) => !prev) },
            { id: 'invert-selection', label: 'Invert Selection', group: 'Select', shortcut: 'Ctrl+Shift+I', onRun: () => { const next = getInvertSelectionIds(layersRef.current, selectedLayerIds); handleSelectLayers(next); showToast(`Inverted selection (${next.length} layers)`); } },
            { id: 'select-same-type', label: 'Select Same Layer Type', group: 'Select', disabled: selectedLayers.length === 0, onRun: () => { const ref = selectedLayers[0]; if (!ref) return; const next = getSameTypeIds(layersRef.current, ref); handleSelectLayers(next); showToast(`Selected ${next.length} ${ref.type} layers`); } },
            { id: 'select-same-fill', label: 'Select Same Fill Color', group: 'Select', disabled: selectedLayers.length === 0 || selectedLayers[0]?.type === 'image', onRun: () => { const ref = selectedLayers[0]; if (!ref) return; const next = getSameFillIds(layersRef.current, ref); handleSelectLayers(next); showToast(`Selected ${next.length} matching fill`); } },
            { id: 'select-same-font', label: 'Select Same Font Family', group: 'Select', disabled: selectedLayers.length === 0 || selectedLayers[0]?.type !== 'text', onRun: () => { const ref = selectedLayers[0]; if (!ref) return; const next = getSameFontIds(layersRef.current, ref); handleSelectLayers(next); showToast(`Selected ${next.length} matching font`); } },
            { id: 'open-filter-gallery', label: 'Open Filter Gallery (Photo / Text)', group: 'Style', disabled: selectedLayers.length !== 1 || !isFilterGallerySupportedLayer(selectedLayers[0]), onRun: () => { if (selectedLayers[0]) setFilterGalleryLayerId(selectedLayers[0].id); } },
            { id: 'remove-background', label: 'Remove Background (Cutout Studio)', group: 'Style', disabled: selectedLayers.length !== 1 || selectedLayers[0]?.type !== 'image' || Boolean(selectedLayers[0]?.locked), onRun: () => { if (selectedLayers[0]) setRemoveBgLayerId(selectedLayers[0].id); } },
            { id: 'warp-text', label: 'Warp & Perspective Text on Canvas', group: 'Layout', disabled: selectedLayers.length !== 1 || selectedLayers[0]?.type !== 'text' || Boolean(selectedLayers[0]?.locked), onRun: () => { if (selectedLayers[0]) setEditingWarpLayerId(selectedLayers[0].id); } },
            { id: 'convert-shape-path', label: 'Convert Shape to Editable Path', group: 'Edit', disabled: selectedLayers.length !== 1 || !canConvertShapeToPath(selectedLayers[0]?.type ?? '') || Boolean(selectedLayers[0]?.locked), onRun: () => { if (selectedLayers[0]) handleConvertShapeToPath(selectedLayers[0].id); } },
            { id: 'smooth-path', label: 'Auto-Smooth Selected Path', group: 'Edit', disabled: selectedLayers.length !== 1 || selectedLayers[0]?.type !== 'path' || Boolean(selectedLayers[0]?.locked), onRun: () => { const target = selectedLayers[0]; if (!target || target.type !== 'path') return; const abs = denormalizePathNodes(target); const next = smoothVectorPath(abs, Boolean(target.pathClosed), 0.55, true); handleCommitLayerUpdate(target.id, normalizeCanvasPathNodes(next, Boolean(target.pathClosed))); showToast('Path smoothed'); } },
            { id: 'simplify-path', label: 'Simplify Selected Path (Reduce Points)', group: 'Edit', disabled: selectedLayers.length !== 1 || selectedLayers[0]?.type !== 'path' || Boolean(selectedLayers[0]?.locked), onRun: () => { const target = selectedLayers[0]; if (!target || target.type !== 'path') return; const abs = denormalizePathNodes(target); const before = abs.length; const next = simplifyVectorPath(abs, Boolean(target.pathClosed), 5, true); handleCommitLayerUpdate(target.id, normalizeCanvasPathNodes(next, Boolean(target.pathClosed))); showToast(`Path simplified (${before} → ${next.length} pts)`); } },
            { id: 'pf-unite', label: 'Pathfinder: Unite Shapes', group: 'Vector', disabled: !canRunPathfinder(selectedLayers), onRun: () => handlePathfinderOp('unite') },
            { id: 'pf-subtract', label: 'Pathfinder: Subtract Front', group: 'Vector', disabled: !canRunPathfinder(selectedLayers), onRun: () => handlePathfinderOp('subtract') },
            { id: 'pf-intersect', label: 'Pathfinder: Intersect Shapes', group: 'Vector', disabled: !canRunPathfinder(selectedLayers), onRun: () => handlePathfinderOp('intersect') },
            { id: 'pf-exclude', label: 'Pathfinder: Exclude Overlap (XOR)', group: 'Vector', disabled: !canRunPathfinder(selectedLayers), onRun: () => handlePathfinderOp('exclude') },
            { id: 'pf-minus-back', label: 'Pathfinder: Minus Back', group: 'Vector', disabled: !canRunPathfinder(selectedLayers), onRun: () => handlePathfinderOp('minus-back') },
            { id: 'pf-divide', label: 'Pathfinder: Divide Shapes', group: 'Vector', disabled: !canRunPathfinder(selectedLayers), onRun: () => handlePathfinderOp('divide') },
            { id: 'import-svg', label: 'Import SVG as Editable Paths', group: 'File', onRun: () => svgInputRef.current?.click() },
            { id: 'export-svg', label: 'Export Active Slide as SVG', group: 'File', onRun: () => void handleExport({ format: 'svg', quality: 1, scale: 1, transparentBg: false, scope: 'active' }) },
            { id: 'fit-zoom', label: 'Fit Canvas to Screen', group: 'View', onRun: handleFitZoom },
            { id: 'slide-grid', label: 'Open Slide Grid Preview', group: 'Slides', onRun: () => setCarouselGridOpen(true) },
            { id: 'add-slide', label: 'Add New Slide', group: 'Slides', onRun: handleAddSlide },
            { id: 'sync-layer-slides', label: 'Copy Selected Layer to All Slides', group: 'Slides', disabled: slides.length < 2 || selectedLayers.length !== 1, onRun: () => { if (selectedLayers[0]) handleApplyLayerToAllSlides(selectedLayers[0].id); } },
            { id: 'open-fonts', label: 'Open Font Pairings', group: 'View', onRun: () => { setActiveTab('fonts'); setLeftPanelVisible(true); setDesktopDrawerOpen(true); if (window.innerWidth < 1024) setMobileSheet('fonts'); } },
            { id: 'create-pairing', label: 'Create Font Pairing', group: 'Create', onRun: handleOpenCreateBlankFontPairing },
            { id: 'save-pairing-selection', label: 'Save Selection as Font Pairing', group: 'Create', disabled: selectedLayers.length !== 2 || selectedTextCount !== 2, onRun: handleOpenSaveFontPairingFromSelection },
            { id: 'save-graphic-preset', label: 'Save Selection as Graphic Preset', group: 'Create', disabled: selectedLayers.length === 0, onRun: () => setSaveGraphicModalOpen(true) },
            { id: 'open-effects', label: 'Open Effects Panel', group: 'View', onRun: () => { setActiveTab('effects'); setLeftPanelVisible(true); setDesktopDrawerOpen(true); if (window.innerWidth < 1024) setMobileSheet('effects'); } },
            { id: 'open-layers', label: 'Open Layers Panel', group: 'View', onRun: () => { setSelectedLayerIds([]); setInspectorTab('layers'); setRightPanelVisible(true); if (window.innerWidth < 1024) setMobileSheet('inspector'); } },
            { id: 'open-projects', label: 'Open Saved Projects', group: 'File', onRun: () => setProjectsOpen(true) },
            { id: 'open-brand', label: 'Open Brand Kit', group: 'File', onRun: () => setBrandKitOpen(true) },
            { id: 'export-selection', label: 'Export Selection (Tight Crop)', group: 'File', disabled: selectedLayerIds.length === 0, onRun: handleOpenExportSelection },
            { id: 'export', label: 'Export Design', group: 'File', onRun: () => { setExportInitialScope('active'); setExportInitialTransparent(false); setExportOpen(true); } },
          ] as CommandItem[]
        }
      />

      {/* CUSTOM TEXT EFFECT CREATOR MODAL */}
      <CustomTextEffectModal
        open={customEffectModalOpen}
        seedLayer={customEffectSeedLayer}
        isAdmin={isAdmin}
        onClose={() => {
          setCustomEffectModalOpen(false);
          setCustomEffectSeedLayer(null);
        }}
        onSave={handleSaveCustomTextEffect}
      />

      {/* CUSTOM FONT PAIRING CREATOR MODAL */}
      <CustomFontPairingModal
        open={fontPairingModalOpen}
        fonts={fonts}
        fontsMap={fontsMap}
        seedLayers={fontPairingSeedLayers}
        isAdmin={isAdmin}
        onClose={() => {
          setFontPairingModalOpen(false);
          setFontPairingSeedLayers(null);
        }}
        onSave={handleSaveFontPairing}
      />

      {/* PHOTOSHOP-STYLE FILTER GALLERY MODAL (Photos & Text) */}
      <FilterGalleryModal
        open={Boolean(filterGalleryLayerId)}
        layer={
          (() => {
            const found = filterGalleryLayerId
              ? layers.find((l) => l.id === filterGalleryLayerId)
              : null;
            return isFilterGallerySupportedLayer(found) ? found : null;
          })()
        }
        onApply={(layerId, config: FilterGalleryConfig | undefined) => {
          handleCommitLayerUpdate(layerId, { filterGallery: config } as Partial<CanvasLayer>);
          if (config) {
            const active = getActiveFilterStack(config);
            if (active.length > 1) {
              showToast(`Applied ${active.length} filter effects`);
            } else if (active.length === 1) {
              showToast(`Applied ${FILTER_GALLERY_MAP[active[0].id]?.name || 'filter'}`);
            } else {
              showToast('Filter stack saved (all layers hidden)');
            }
          } else {
            showToast('All filter effects removed');
          }
        }}
        onClose={() => setFilterGalleryLayerId(null)}
      />

      {/* NON-DESTRUCTIVE REMOVE BACKGROUND STUDIO MODAL */}
      <RemoveBgModal
        layer={
          (() => {
            const found = removeBgLayerId
              ? layers.find((l) => l.id === removeBgLayerId)
              : null;
            return found && found.type === 'image' ? found : null;
          })()
        }
        onApply={(layerId, cutoutMask: CutoutMaskConfig | undefined) => {
          handleCommitLayerUpdate(layerId, { cutoutMask } as Partial<CanvasLayer>);
          showToast(cutoutMask ? 'Background cutout applied' : 'Original photo restored');
          setRemoveBgLayerId(null);
        }}
        onClose={() => setRemoveBgLayerId(null)}
      />

      {/* TOAST */}
      {toast && (
        <div
          className={`fixed top-[62px] lg:top-auto lg:bottom-5 left-1/2 -translate-x-1/2 z-50 px-4 py-2 rounded-lg text-xs font-medium shadow-xl border whitespace-nowrap max-w-[90vw] truncate ${
            toast.tone === 'error'
              ? 'bg-[#2A1619] border-[#7F1D1D] text-[#FCA5A5]'
              : 'bg-[#1A1F1A] border-[#313B31] text-[#F3F6F1]'
          }`}
        >
          {toast.text}
        </div>
      )}
    </div>
  );
}
