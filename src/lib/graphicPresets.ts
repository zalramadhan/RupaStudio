import type {
  CanvasConfig,
  CanvasLayer,
  GraphicPreset,
  GraphicPresetCategory,
  TextLayer,
} from '../types/editor';
import { makeLayerId } from './templates';

export const GRAPHIC_PRESET_CATEGORIES: GraphicPresetCategory[] = [
  'Badges',
  'Cards',
  'Labels',
  'Stickers',
  'Headers',
  'Custom',
];

const GRAPHIC_PRESETS_STORAGE_KEY = 'rupa_graphic_presets_v1';
export const MAX_GRAPHIC_PRESET_JSON_BYTES = 240_000;

export function loadLocalGraphicPresets(): GraphicPreset[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(GRAPHIC_PRESETS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as GraphicPreset[]) : [];
  } catch {
    return [];
  }
}

export function saveLocalGraphicPresets(presets: GraphicPreset[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(
      GRAPHIC_PRESETS_STORAGE_KEY,
      JSON.stringify(presets.slice(0, 60))
    );
  } catch {
    // ignore storage quota errors
  }
}

export function captureGraphicPreset(
  selectedLayers: CanvasLayer[],
  name: string,
  category: GraphicPresetCategory,
  previewBg: string
): { preset?: GraphicPreset; error?: string } {
  if (selectedLayers.length === 0) {
    return { error: 'Select at least one layer first.' };
  }

  // Compute tight bounding box across selected layers
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;

  for (const l of selectedLayers) {
    minX = Math.min(minX, l.x);
    minY = Math.min(minY, l.y);
    maxX = Math.max(maxX, l.x + Math.max(1, l.width));
    maxY = Math.max(maxY, l.y + Math.max(1, l.height));
  }

  const width = Math.max(16, Math.round(maxX - minX));
  const height = Math.max(16, Math.round(maxY - minY));

  const fontsSet = new Set<string>();
  let previewText: string | undefined;
  let previewAccent: string | undefined;

  const normalized = selectedLayers.map((l) => {
    const clone = JSON.parse(JSON.stringify(l)) as CanvasLayer;
    clone.x = Math.round(l.x - minX);
    clone.y = Math.round(l.y - minY);
    clone.groupId = undefined;
    clone.locked = false;

    if (clone.type === 'text') {
      if (clone.fontFamily) fontsSet.add(clone.fontFamily);
      if (!previewText && clone.text.trim()) {
        previewText = clone.text.replace(/\s+/g, ' ').trim().slice(0, 28);
      }
      if (!previewAccent && clone.fill) previewAccent = clone.fill;
    } else if (clone.type !== 'image' && !previewAccent && clone.fill) {
      previewAccent = clone.fill;
    }
    return clone;
  });

  const layersJson = JSON.stringify(normalized);
  if (layersJson.length > MAX_GRAPHIC_PRESET_JSON_BYTES) {
    return {
      error:
        'Selected graphic is too large for preset sync (try removing large photos or compressing them first).',
    };
  }

  const now = Date.now();
  const preset: GraphicPreset = {
    id: `grp-${now.toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    name: name.trim().slice(0, 60) || 'Graphic Preset',
    category,
    layersJson,
    layerCount: normalized.length,
    fonts: Array.from(fontsSet).slice(0, 10),
    width,
    height,
    previewBg: previewBg || '#131713',
    previewText,
    previewAccent: previewAccent || '#84CC16',
    createdAt: now,
    updatedAt: now,
    source: 'local',
  };

  return { preset };
}

export function instantiateGraphicPreset(
  preset: GraphicPreset,
  canvas: CanvasConfig
): CanvasLayer[] {
  let rawLayers: CanvasLayer[] = [];
  try {
    const parsed = JSON.parse(preset.layersJson);
    if (Array.isArray(parsed)) rawLayers = parsed as CanvasLayer[];
  } catch {
    return [];
  }
  if (rawLayers.length === 0) return [];

  const maxW = canvas.width * 0.84;
  const maxH = canvas.height * 0.84;
  const scaleFactor =
    preset.width > maxW || preset.height > maxH
      ? Math.min(maxW / Math.max(1, preset.width), maxH / Math.max(1, preset.height))
      : 1;

  const finalW = preset.width * scaleFactor;
  const finalH = preset.height * scaleFactor;
  const offsetX = Math.round((canvas.width - finalW) / 2);
  const offsetY = Math.round((canvas.height - finalH) / 2);
  const groupId = rawLayers.length > 1 ? makeLayerId('grp') : undefined;

  return rawLayers.map((l) => {
    const copy = JSON.parse(JSON.stringify(l)) as CanvasLayer;
    copy.id = makeLayerId(copy.type === 'text' ? 'txt' : copy.type === 'image' ? 'img' : 'shp');
    copy.groupId = groupId;
    copy.locked = false;
    copy.x = Math.round(offsetX + copy.x * scaleFactor);
    copy.y = Math.round(offsetY + copy.y * scaleFactor);
    copy.width = Math.max(8, Math.round(copy.width * scaleFactor));
    copy.height = Math.max(4, Math.round(copy.height * scaleFactor));

    if (copy.type === 'text' && scaleFactor !== 1) {
      const t = copy as TextLayer;
      t.fontSize = Math.max(10, Math.round(t.fontSize * scaleFactor));
      t.letterSpacing = Math.round((t.letterSpacing || 0) * scaleFactor * 10) / 10;
      t.strokeWidth = Math.round((t.strokeWidth || 0) * scaleFactor * 10) / 10;
      if (t.effect3d) {
        t.effect3d = {
          ...t.effect3d,
          depth: Math.round((t.effect3d.depth || 0) * scaleFactor * 10) / 10,
          outerStrokeWidth: Math.round((t.effect3d.outerStrokeWidth || 0) * scaleFactor * 10) / 10,
          neonBlur: Math.round((t.effect3d.neonBlur || 0) * scaleFactor * 10) / 10,
        };
      }
      if (t.shadowEnabled) {
        t.shadowBlur = Math.round((t.shadowBlur || 0) * scaleFactor);
        t.shadowOffsetX = Math.round((t.shadowOffsetX || 0) * scaleFactor);
        t.shadowOffsetY = Math.round((t.shadowOffsetY || 0) * scaleFactor);
      }
    }
    return copy;
  });
}
