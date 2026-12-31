import type { CanvasConfig, CanvasLayer, GradientFill } from '../types/editor';
import { buildPatternSvgDataUrl } from './patterns';

export interface DocumentColorEntry {
  hex: string;
  count: number;
}

/** Normalizes #RGB, #RRGGBB, or rgb(r,g,b) into uppercase #RRGGBB. Returns null for transparent/invalid. */
export function normalizeHexColor(value?: string | null): string | null {
  if (!value) return null;
  const v = value.trim().toLowerCase();
  if (!v || v === 'transparent' || v === 'none' || v === 'inherit' || v === 'currentcolor') {
    return null;
  }
  const shortHex = v.match(/^#([0-9a-f]{3})$/);
  if (shortHex) {
    const [r, g, b] = shortHex[1].split('');
    return `#${r}${r}${g}${g}${b}${b}`.toUpperCase();
  }
  const fullHex = v.match(/^#([0-9a-f]{6})$/);
  if (fullHex) {
    return `#${fullHex[1]}`.toUpperCase();
  }
  const fullHexAlpha = v.match(/^#([0-9a-f]{6})[0-9a-f]{2}$/);
  if (fullHexAlpha) {
    return `#${fullHexAlpha[1]}`.toUpperCase();
  }
  const rgb = v.match(/^rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/);
  if (rgb) {
    const toHex = (n: string) =>
      Math.max(0, Math.min(255, Number(n))).toString(16).padStart(2, '0');
    return `#${toHex(rgb[1])}${toHex(rgb[2])}${toHex(rgb[3])}`.toUpperCase();
  }
  return null;
}

function recordColor(map: Map<string, number>, value?: string | null) {
  const hex = normalizeHexColor(value);
  if (!hex) return;
  map.set(hex, (map.get(hex) ?? 0) + 1);
}

function recordGradient(map: Map<string, number>, grad?: GradientFill) {
  if (!grad?.enabled) return;
  if (grad.stops && grad.stops.length > 0) {
    for (const s of grad.stops) {
      recordColor(map, s.color);
    }
  } else {
    recordColor(map, grad.from);
    recordColor(map, grad.to);
  }
}

/** Collects all distinct solid colors used across the active slide canvas and layers, sorted by count desc. */
export function collectDocumentColors(
  canvas: CanvasConfig,
  layers: CanvasLayer[]
): DocumentColorEntry[] {
  const counts = new Map<string, number>();

  if (canvas.backgroundGradient?.enabled) {
    recordGradient(counts, canvas.backgroundGradient);
  } else {
    recordColor(counts, canvas.backgroundColor);
  }

  for (const layer of layers) {
    if (layer.type === 'text') {
      if (layer.fillGradient?.enabled) {
        recordGradient(counts, layer.fillGradient);
      } else {
        recordColor(counts, layer.fill);
      }
      if ((layer.strokeWidth ?? 0) > 0) {
        recordColor(counts, layer.stroke);
      }
      if (layer.backgroundColor && layer.backgroundColor !== 'transparent') {
        recordColor(counts, layer.backgroundColor);
      }
    } else if (layer.type === 'image') {
      if (layer.patternConfig) {
        recordColor(counts, layer.patternConfig.fgColor);
        recordColor(counts, layer.patternConfig.bgColor);
      }
    } else {
      if (layer.type === 'icon' && layer.iconColors && Object.keys(layer.iconColors).length > 0) {
        for (const c of Object.values(layer.iconColors)) {
          recordColor(counts, c);
        }
      } else if (layer.fillGradient?.enabled) {
        recordGradient(counts, layer.fillGradient);
      } else {
        recordColor(counts, layer.fill);
      }
      if ((layer.strokeWidth ?? 0) > 0) {
        recordColor(counts, layer.stroke);
      }
    }
  }

  return Array.from(counts.entries())
    .map(([hex, count]) => ({ hex, count }))
    .sort((a, b) => b.count - a.count || a.hex.localeCompare(b.hex));
}

function replaceGradient(
  grad: GradientFill,
  fromHex: string,
  toHex: string
): { next: GradientFill; changed: boolean } {
  if (!grad.enabled) return { next: grad, changed: false };
  let changed = false;
  const fromMatch = normalizeHexColor(grad.from) === fromHex;
  const toMatch = normalizeHexColor(grad.to) === fromHex;
  let stops = grad.stops;
  if (grad.stops && grad.stops.length > 0) {
    let stopsChanged = false;
    const mapped = grad.stops.map((s) => {
      if (normalizeHexColor(s.color) === fromHex) {
        stopsChanged = true;
        return { ...s, color: toHex };
      }
      return s;
    });
    if (stopsChanged) {
      stops = mapped;
      changed = true;
    }
  }
  if (fromMatch || toMatch || changed) {
    return {
      next: {
        ...grad,
        from: fromMatch ? toHex : grad.from,
        to: toMatch ? toHex : grad.to,
        stops,
      },
      changed: true,
    };
  }
  return { next: grad, changed: false };
}

/** Replaces every matching color across a slide's canvas background and layers. */
export function replaceColorInSlide(
  canvas: CanvasConfig,
  layers: CanvasLayer[],
  rawFromHex: string,
  rawToHex: string
): { canvas: CanvasConfig; layers: CanvasLayer[]; changed: boolean; replacedCount: number } {
  const fromHex = normalizeHexColor(rawFromHex);
  const toHex = normalizeHexColor(rawToHex);
  if (!fromHex || !toHex || fromHex === toHex) {
    return { canvas, layers, changed: false, replacedCount: 0 };
  }

  let changed = false;
  let replacedCount = 0;
  let nextCanvas = canvas;

  if (canvas.backgroundGradient?.enabled) {
    const res = replaceGradient(canvas.backgroundGradient, fromHex, toHex);
    if (res.changed) {
      nextCanvas = { ...nextCanvas, backgroundGradient: res.next };
      changed = true;
      replacedCount += 1;
    }
  } else if (normalizeHexColor(canvas.backgroundColor) === fromHex) {
    nextCanvas = { ...nextCanvas, backgroundColor: toHex };
    changed = true;
    replacedCount += 1;
  }

  const nextLayers = layers.map((layer) => {
    let layerChanged = false;

    if (layer.type === 'text') {
      let next = layer;
      if (layer.fillGradient?.enabled) {
        const res = replaceGradient(layer.fillGradient, fromHex, toHex);
        if (res.changed) {
          next = { ...next, fillGradient: res.next };
          layerChanged = true;
          replacedCount += 1;
        }
      } else if (normalizeHexColor(layer.fill) === fromHex) {
        next = { ...next, fill: toHex };
        layerChanged = true;
        replacedCount += 1;
      }
      if ((layer.strokeWidth ?? 0) > 0 && normalizeHexColor(layer.stroke) === fromHex) {
        next = { ...next, stroke: toHex };
        layerChanged = true;
        replacedCount += 1;
      }
      if (
        layer.backgroundColor &&
        layer.backgroundColor !== 'transparent' &&
        normalizeHexColor(layer.backgroundColor) === fromHex
      ) {
        next = { ...next, backgroundColor: toHex };
        layerChanged = true;
        replacedCount += 1;
      }
      if (layerChanged) changed = true;
      return next;
    }

    if (layer.type === 'image') {
      if (layer.patternConfig) {
        const fgMatch = normalizeHexColor(layer.patternConfig.fgColor) === fromHex;
        const bgMatch = normalizeHexColor(layer.patternConfig.bgColor) === fromHex;
        if (fgMatch || bgMatch) {
          const nextCfg = {
            ...layer.patternConfig,
            fgColor: fgMatch ? toHex : layer.patternConfig.fgColor,
            bgColor: bgMatch ? toHex : layer.patternConfig.bgColor,
          };
          const nextSrc = buildPatternSvgDataUrl(
            nextCfg,
            Math.max(64, Math.round(layer.width)),
            Math.max(64, Math.round(layer.height))
          );
          changed = true;
          replacedCount += (fgMatch ? 1 : 0) + (bgMatch ? 1 : 0);
          return { ...layer, patternConfig: nextCfg, src: nextSrc };
        }
      }
      return layer;
    }

    let next = layer;
    if (layer.type === 'icon' && layer.iconColors && Object.keys(layer.iconColors).length > 0) {
      let slotsChanged = false;
      const nextSlots: Record<string, string> = { ...layer.iconColors };
      for (const [k, v] of Object.entries(layer.iconColors)) {
        if (normalizeHexColor(v) === fromHex) {
          nextSlots[k] = toHex;
          slotsChanged = true;
          replacedCount += 1;
        }
      }
      if (slotsChanged) {
        next = { ...next, iconColors: nextSlots };
        layerChanged = true;
      }
    } else if (layer.fillGradient?.enabled) {
      const res = replaceGradient(layer.fillGradient, fromHex, toHex);
      if (res.changed) {
        next = { ...next, fillGradient: res.next };
        layerChanged = true;
        replacedCount += 1;
      }
    } else if (normalizeHexColor(layer.fill) === fromHex) {
      next = { ...next, fill: toHex };
      layerChanged = true;
      replacedCount += 1;
    }

    if ((layer.strokeWidth ?? 0) > 0 && normalizeHexColor(layer.stroke) === fromHex) {
      next = { ...next, stroke: toHex };
      layerChanged = true;
      replacedCount += 1;
    }

    if (layerChanged) changed = true;
    return next;
  });

  return { canvas: nextCanvas, layers: nextLayers, changed, replacedCount };
}
