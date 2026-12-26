import type { CSSProperties } from 'react';
import type {
  CustomTextEffectPreset,
  GradientFill,
  GrainTextEffect,
  TextEffect3D,
  TextEffectPresetId,
  TextLayer,
} from '../types/editor';
import { cloneGradientFill } from './gradientUtils';

export interface TextEffectPreset {
  id: Exclude<TextEffectPresetId, 'custom' | 'none'>;
  name: string;
  description: string;
  previewText: string;
  /** Default text fill/stroke patch when applying preset as a new hero layer or style */
  fill: string;
  fillGradient?: GradientFill;
  stroke: string;
  strokeWidth: number;
  fontFamily?: string;
  fontWeight?: number;
  letterSpacing?: number;
  curveAngle?: number;
  grainEffect?: GrainTextEffect;
  shadow?: {
    enabled: boolean;
    color: string;
    blur: number;
    offsetX: number;
    offsetY: number;
    opacity: number;
  };
  effect3d: TextEffect3D;
}

export const DEFAULT_TEXT_EFFECT_3D: TextEffect3D = {
  enabled: false,
  presetId: 'none',
  depth: 12,
  angle: 45,
  extrudeColor: '#111827',
  extrudeEndColor: '',
  outerStrokeWidth: 0,
  outerStrokeColor: '#000000',
  hollow: false,
  neonEnabled: false,
  neonColor: '#A3E635',
  neonBlur: 24,
};

export const TEXT_EFFECT_PRESETS: TextEffectPreset[] = [
  {
    id: 'outline3d',
    name: '3D Outline',
    description: 'Sharp 3D extrusion with double outline',
    previewText: '3D POP',
    fill: '#FFFFFF',
    stroke: '#0A0D07',
    strokeWidth: 4,
    fontFamily: 'Plus Jakarta Sans',
    fontWeight: 800,
    effect3d: {
      enabled: true,
      presetId: 'outline3d',
      depth: 16,
      angle: 45,
      extrudeColor: '#84CC16',
      extrudeEndColor: '#365314',
      outerStrokeWidth: 8,
      outerStrokeColor: '#0A0D07',
      hollow: false,
      neonEnabled: false,
      neonColor: '#A3E635',
      neonBlur: 18,
    },
  },
  {
    id: 'retro',
    name: 'Retro Block',
    description: 'Warm layered vintage block depth',
    previewText: 'RETRO',
    fill: '#FEF3C7',
    stroke: '#451A03',
    strokeWidth: 3,
    fontFamily: 'Anton',
    fontWeight: 400,
    effect3d: {
      enabled: true,
      presetId: 'retro',
      depth: 20,
      angle: 135,
      extrudeColor: '#F59E0B',
      extrudeEndColor: '#B45309',
      outerStrokeWidth: 6,
      outerStrokeColor: '#291205',
      hollow: false,
      neonEnabled: false,
      neonColor: '#F59E0B',
      neonBlur: 16,
    },
  },
  {
    id: 'pop',
    name: 'Pop Sticker',
    description: 'Bold white sticker border with extrusion',
    previewText: 'PROMO!',
    fill: '#F43F5E',
    stroke: '#FFFFFF',
    strokeWidth: 6,
    fontFamily: 'Plus Jakarta Sans',
    fontWeight: 800,
    effect3d: {
      enabled: true,
      presetId: 'pop',
      depth: 14,
      angle: 50,
      extrudeColor: '#111827',
      extrudeEndColor: '#000000',
      outerStrokeWidth: 12,
      outerStrokeColor: '#FFFFFF',
      hollow: false,
      neonEnabled: false,
      neonColor: '#F43F5E',
      neonBlur: 16,
    },
  },
  {
    id: 'neon',
    name: 'Neon Glow',
    description: 'Layered glowing neon with subtle depth',
    previewText: 'NEON',
    fill: '#ECFEFF',
    stroke: '#06B6D4',
    strokeWidth: 3,
    fontFamily: 'Space Grotesk',
    fontWeight: 700,
    effect3d: {
      enabled: true,
      presetId: 'neon',
      depth: 8,
      angle: 90,
      extrudeColor: '#0E7490',
      extrudeEndColor: '#164E63',
      outerStrokeWidth: 2,
      outerStrokeColor: '#67E8F9',
      hollow: false,
      neonEnabled: true,
      neonColor: '#22D3EE',
      neonBlur: 28,
    },
  },
  {
    id: 'hollow',
    name: 'Hollow 3D',
    description: 'Transparent front face with solid 3D block',
    previewText: 'HOLLOW',
    fill: '#A3E635',
    stroke: '#A3E635',
    strokeWidth: 3,
    fontFamily: 'Oswald',
    fontWeight: 700,
    effect3d: {
      enabled: true,
      presetId: 'hollow',
      depth: 14,
      angle: 45,
      extrudeColor: '#365314',
      extrudeEndColor: '#0F1A07',
      outerStrokeWidth: 4,
      outerStrokeColor: '#84CC16',
      hollow: true,
      neonEnabled: false,
      neonColor: '#A3E635',
      neonBlur: 16,
    },
  },
  {
    id: 'isometric',
    name: 'Clean 3D',
    description: 'Tall angled 3D block with no outline',
    previewText: 'BOLD',
    fill: '#F3F6F1',
    stroke: '#000000',
    strokeWidth: 0,
    fontFamily: 'Montserrat',
    fontWeight: 900,
    effect3d: {
      enabled: true,
      presetId: 'isometric',
      depth: 26,
      angle: 35,
      extrudeColor: '#8B5CF6',
      extrudeEndColor: '#3B0764',
      outerStrokeWidth: 0,
      outerStrokeColor: '#000000',
      hollow: false,
      neonEnabled: false,
      neonColor: '#A78BFA',
      neonBlur: 20,
    },
  },
  {
    id: 'brutalist',
    name: 'Hard Brutalist',
    description: 'Zero-blur solid block shadow with bold editorial border',
    previewText: 'BRUTAL',
    fill: '#F3F6F1',
    stroke: '#0A0D07',
    strokeWidth: 4,
    fontFamily: 'Space Grotesk',
    fontWeight: 700,
    letterSpacing: -1,
    effect3d: {
      enabled: true,
      presetId: 'brutalist',
      depth: 12,
      angle: 45,
      extrudeColor: '#84CC16',
      extrudeEndColor: '#84CC16',
      outerStrokeWidth: 6,
      outerStrokeColor: '#0A0D07',
      hollow: false,
      neonEnabled: false,
      neonColor: '#84CC16',
      neonBlur: 0,
    },
  },
  {
    id: 'risograph',
    name: 'Risograph Grain',
    description: 'Two-tone riso ink offset with subtle grain dissolve texture',
    previewText: 'RISO',
    fill: '#FB7185',
    stroke: '#1E1B4B',
    strokeWidth: 2,
    fontFamily: 'Anton',
    fontWeight: 400,
    letterSpacing: 2,
    grainEffect: {
      enabled: true,
      mode: 'dissolve',
      intensity: 34,
      size: 1.4,
      density: 58,
      softness: 30,
      seed: 17,
      invert: false,
      duotoneEnabled: true,
      shadowColor: '#1E1B4B',
      highlightColor: '#FDA4AF',
    },
    effect3d: {
      enabled: true,
      presetId: 'risograph',
      depth: 10,
      angle: 30,
      extrudeColor: '#38BDF8',
      extrudeEndColor: '#1E1B4B',
      outerStrokeWidth: 0,
      outerStrokeColor: '#1E1B4B',
      hollow: false,
      neonEnabled: false,
      neonColor: '#FB7185',
      neonBlur: 0,
    },
  },
  {
    id: 'chrome',
    name: 'Metallic Chrome',
    description: 'Glossy silver-slate gradient with beveled 3D edge',
    previewText: 'CHROME',
    fill: '#E2E8F0',
    fillGradient: {
      enabled: true,
      from: '#FFFFFF',
      to: '#475569',
      angle: 90,
    },
    stroke: '#0F172A',
    strokeWidth: 3,
    fontFamily: 'Montserrat',
    fontWeight: 900,
    letterSpacing: 1,
    effect3d: {
      enabled: true,
      presetId: 'chrome',
      depth: 10,
      angle: 90,
      extrudeColor: '#94A3B8',
      extrudeEndColor: '#0F172A',
      outerStrokeWidth: 4,
      outerStrokeColor: '#CBD5E1',
      hollow: false,
      neonEnabled: false,
      neonColor: '#E2E8F0',
      neonBlur: 12,
    },
  },
  {
    id: 'comic',
    name: 'Comic Pop',
    description: 'High-contrast yellow face with double coral sticker outline',
    previewText: 'BOOM!',
    fill: '#FACC15',
    stroke: '#111827',
    strokeWidth: 4,
    fontFamily: 'Bangers',
    fontWeight: 400,
    letterSpacing: 2,
    effect3d: {
      enabled: true,
      presetId: 'comic',
      depth: 14,
      angle: 38,
      extrudeColor: '#F43F5E',
      extrudeEndColor: '#9F1239',
      outerStrokeWidth: 8,
      outerStrokeColor: '#111827',
      hollow: false,
      neonEnabled: false,
      neonColor: '#FACC15',
      neonBlur: 0,
    },
  },
  {
    id: 'vapor',
    name: 'Soft Vapor',
    description: 'Airy pastel aura made to read clearly over dark photography',
    previewText: 'VAPOR',
    fill: '#FAF5FF',
    stroke: '#C084FC',
    strokeWidth: 1.5,
    fontFamily: 'Plus Jakarta Sans',
    fontWeight: 700,
    letterSpacing: 3,
    shadow: {
      enabled: true,
      color: '#581C87',
      blur: 22,
      offsetX: 0,
      offsetY: 8,
      opacity: 0.65,
    },
    effect3d: {
      enabled: true,
      presetId: 'vapor',
      depth: 0,
      angle: 90,
      extrudeColor: '#A855F7',
      extrudeEndColor: '#7E22CE',
      outerStrokeWidth: 0,
      outerStrokeColor: '#581C87',
      hollow: false,
      neonEnabled: true,
      neonColor: '#C084FC',
      neonBlur: 34,
    },
  },
  {
    id: 'stamp',
    name: 'Curved Stamp',
    description: 'Arched edition label with crisp outline and wide tracking',
    previewText: 'EDITION 2026',
    fill: '#F3F6F1',
    stroke: '#A3E635',
    strokeWidth: 2,
    fontFamily: 'JetBrains Mono',
    fontWeight: 700,
    letterSpacing: 4,
    curveAngle: 145,
    effect3d: {
      enabled: true,
      presetId: 'stamp',
      depth: 0,
      angle: 90,
      extrudeColor: '#365314',
      extrudeEndColor: '#0F1A07',
      outerStrokeWidth: 3,
      outerStrokeColor: '#0A0D07',
      hollow: true,
      neonEnabled: false,
      neonColor: '#A3E635',
      neonBlur: 0,
    },
  },
];

export const TEXT_EFFECT_PRESET_MAP: Record<string, TextEffectPreset> = Object.fromEntries(
  TEXT_EFFECT_PRESETS.map((p) => [p.id, p])
);

export function normalizeTextEffect3D(cfg?: Partial<TextEffect3D>): TextEffect3D {
  return {
    enabled: Boolean(cfg?.enabled),
    presetId: cfg?.presetId ?? (cfg?.enabled ? 'custom' : 'none'),
    depth: Math.max(0, Math.min(60, Number(cfg?.depth ?? DEFAULT_TEXT_EFFECT_3D.depth))),
    angle: ((Number(cfg?.angle ?? DEFAULT_TEXT_EFFECT_3D.angle) % 360) + 360) % 360,
    extrudeColor: cfg?.extrudeColor || DEFAULT_TEXT_EFFECT_3D.extrudeColor,
    extrudeEndColor: cfg?.extrudeEndColor || '',
    outerStrokeWidth: Math.max(
      0,
      Math.min(32, Number(cfg?.outerStrokeWidth ?? DEFAULT_TEXT_EFFECT_3D.outerStrokeWidth))
    ),
    outerStrokeColor: cfg?.outerStrokeColor || DEFAULT_TEXT_EFFECT_3D.outerStrokeColor,
    hollow: Boolean(cfg?.hollow),
    neonEnabled: Boolean(cfg?.neonEnabled),
    neonColor: cfg?.neonColor || DEFAULT_TEXT_EFFECT_3D.neonColor,
    neonBlur: Math.max(0, Math.min(60, Number(cfg?.neonBlur ?? DEFAULT_TEXT_EFFECT_3D.neonBlur))),
  };
}

export function isTextEffect3DActive(layer: Pick<TextLayer, 'effect3d'>): boolean {
  const e = layer.effect3d;
  if (!e || !e.enabled) return false;
  return (
    (e.depth ?? 0) > 0 ||
    (e.outerStrokeWidth ?? 0) > 0 ||
    Boolean(e.hollow) ||
    Boolean(e.neonEnabled)
  );
}

/** Parses #RGB or #RRGGBB into RGB tuple */
function parseHexColor(hex: string): [number, number, number] | null {
  if (!hex || typeof hex !== 'string') return null;
  const clean = hex.trim().replace('#', '');
  if (clean.length === 3) {
    const r = parseInt(clean[0] + clean[0], 16);
    const g = parseInt(clean[1] + clean[1], 16);
    const b = parseInt(clean[2] + clean[2], 16);
    if (Number.isNaN(r) || Number.isNaN(g) || Number.isNaN(b)) return null;
    return [r, g, b];
  }
  if (clean.length === 6) {
    const r = parseInt(clean.slice(0, 2), 16);
    const g = parseInt(clean.slice(2, 4), 16);
    const b = parseInt(clean.slice(4, 6), 16);
    if (Number.isNaN(r) || Number.isNaN(g) || Number.isNaN(b)) return null;
    return [r, g, b];
  }
  return null;
}

export function interpolateExtrudeColor(
  fromHex: string,
  toHex: string | undefined,
  t: number
): string {
  if (!toHex) return fromHex;
  const c1 = parseHexColor(fromHex);
  const c2 = parseHexColor(toHex);
  if (!c1 || !c2) return fromHex;
  const clamped = Math.max(0, Math.min(1, t));
  const r = Math.round(c1[0] + (c2[0] - c1[0]) * clamped);
  const g = Math.round(c1[1] + (c2[1] - c1[1]) * clamped);
  const b = Math.round(c1[2] + (c2[2] - c1[2]) * clamped);
  return `rgb(${r}, ${g}, ${b})`;
}

export function getExtrudeVector(depth: number, angleDeg: number): {
  totalDx: number;
  totalDy: number;
  steps: number;
} {
  const safeDepth = Math.max(0, Math.min(60, depth));
  const rad = (angleDeg * Math.PI) / 180;
  // Cap steps cleanly so drag & pinch-zoom stay silky smooth even at max depth
  const steps = safeDepth <= 0 ? 0 : Math.min(36, Math.max(1, Math.round(safeDepth / 1.25)));
  return {
    totalDx: Math.cos(rad) * safeDepth,
    totalDy: Math.sin(rad) * safeDepth,
    steps,
  };
}

/** Lightweight CSS text-shadow preview for preset cards & CarouselGridModal */
export function buildCssTextEffectStyle(
  fill: string,
  stroke: string,
  strokeWidth: number,
  effect?: TextEffect3D,
  scaleFactor = 1
): CSSProperties {
  if (!effect?.enabled) return { color: fill };

  const shadows: string[] = [];
  const depth = Math.max(0, Math.min(60, effect.depth * scaleFactor));
  const rad = (effect.angle * Math.PI) / 180;
  const steps = Math.min(10, Math.max(0, Math.round(depth)));

  if (effect.neonEnabled) {
    const b1 = Math.max(2, Math.round(effect.neonBlur * 0.4 * scaleFactor));
    const b2 = Math.max(4, Math.round(effect.neonBlur * 0.9 * scaleFactor));
    shadows.push(`0 0 ${b1}px ${effect.neonColor}`, `0 0 ${b2}px ${effect.neonColor}`);
  }

  for (let i = 1; i <= steps; i++) {
    const t = steps > 1 ? (i - 1) / (steps - 1) : 0;
    const dx = Math.cos(rad) * (i * (depth / steps));
    const dy = Math.sin(rad) * (i * (depth / steps));
    const col = interpolateExtrudeColor(effect.extrudeColor, effect.extrudeEndColor, t);
    shadows.push(`${dx.toFixed(1)}px ${dy.toFixed(1)}px 0 ${col}`);
  }

  if (effect.outerStrokeWidth > 0) {
    const r = Math.max(1, Math.min(3, effect.outerStrokeWidth * 0.25 * scaleFactor));
    const bx = Math.cos(rad) * depth;
    const by = Math.sin(rad) * depth;
    shadows.push(
      `${(bx + r).toFixed(1)}px ${(by + r).toFixed(1)}px 0 ${effect.outerStrokeColor}`,
      `${(bx - r).toFixed(1)}px ${(by + r).toFixed(1)}px 0 ${effect.outerStrokeColor}`,
      `${(bx + r).toFixed(1)}px ${(by - r).toFixed(1)}px 0 ${effect.outerStrokeColor}`,
      `${(bx - r).toFixed(1)}px ${(by - r).toFixed(1)}px 0 ${effect.outerStrokeColor}`
    );
  }

  const effectiveStrokeW = Math.max(0, strokeWidth * scaleFactor);

  return {
    color: effect.hollow ? 'transparent' : fill,
    WebkitTextStroke:
      effectiveStrokeW > 0 ? `${Math.max(0.75, effectiveStrokeW * 0.45).toFixed(2)}px ${stroke}` : undefined,
    textShadow: shadows.length > 0 ? shadows.join(', ') : undefined,
  };
}

const CUSTOM_TEXT_EFFECTS_KEY = 'rupa_custom_text_effects_v1';

export function loadCustomTextEffectPresets(): CustomTextEffectPreset[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(CUSTOM_TEXT_EFFECTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveCustomTextEffectPresets(presets: CustomTextEffectPreset[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(CUSTOM_TEXT_EFFECTS_KEY, JSON.stringify(presets.slice(0, 48)));
  } catch {
    // ignore storage quota errors
  }
}

export function captureCustomTextEffectPreset(
  layer: TextLayer,
  name: string,
  previewText?: string
): CustomTextEffectPreset {
  const cleanPreview =
    (previewText || layer.text || 'TEXT').replace(/\s+/g, ' ').trim().slice(0, 8).toUpperCase() ||
    'TEXT';
  return {
    id: `custom-fx-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`,
    name: name.trim() || 'Custom Effect',
    previewText: cleanPreview,
    createdAt: Date.now(),
    fontFamily: layer.fontFamily,
    fontWeight: layer.fontWeight,
    fill: layer.fill,
    fillGradient: layer.fillGradient ? cloneGradientFill(layer.fillGradient) : undefined,
    stroke: layer.stroke,
    strokeWidth: layer.strokeWidth,
    effect3d: layer.effect3d ? { ...layer.effect3d } : undefined,
    shadowEnabled: layer.shadowEnabled,
    shadowColor: layer.shadowColor,
    shadowBlur: layer.shadowBlur,
    shadowOffsetX: layer.shadowOffsetX,
    shadowOffsetY: layer.shadowOffsetY,
    blurConfig: layer.blurConfig ? JSON.parse(JSON.stringify(layer.blurConfig)) : undefined,
    grainEffect: layer.grainEffect ? { ...layer.grainEffect } : undefined,
  };
}
