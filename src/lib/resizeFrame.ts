import type {
  ResizeFrameConfig,
  ResizeFramePresetId,
  ShapeLayer,
  StrokeStyle,
} from '../types/editor';

export interface ResizeFramePreset {
  id: ResizeFramePresetId;
  label: string;
  /** Default aspect ratio sizing relative to canvas min dimension */
  widthRatio: number;
  heightRatio: number;
  stroke: string;
  strokeWidth: number;
  strokeStyle: StrokeStyle;
  cornerRadius: number;
  config: ResizeFrameConfig;
  /** Background swatch tone in Elements picker so dark & pastel strokes pop clearly */
  previewSurface: string;
}

export const RESIZE_FRAME_PRESETS: ResizeFramePreset[] = [
  {
    id: 'hollow-square',
    label: 'Hollow Frame',
    widthRatio: 0.34,
    heightRatio: 0.34,
    stroke: '#27272A',
    strokeWidth: 2,
    strokeStyle: 'solid',
    cornerRadius: 0,
    previewSurface: '#F5F4F0',
    config: {
      enabled: true,
      presetId: 'hollow-square',
      handleShape: 'square',
      handleFill: 'hollow',
      handleCount: 8,
      handleSize: 12,
      handleColor: '#FFFFFF',
      fillColor: 'transparent',
      fillOpacity: 0,
    },
  },
  {
    id: 'hollow-wide',
    label: 'Wide Banner',
    widthRatio: 0.56,
    heightRatio: 0.18,
    stroke: '#27272A',
    strokeWidth: 2,
    strokeStyle: 'solid',
    cornerRadius: 0,
    previewSurface: '#F5F4F0',
    config: {
      enabled: true,
      presetId: 'hollow-wide',
      handleShape: 'square',
      handleFill: 'hollow',
      handleCount: 8,
      handleSize: 12,
      handleColor: '#FFFFFF',
      fillColor: 'transparent',
      fillOpacity: 0,
    },
  },
  {
    id: 'corner-nodes',
    label: 'Corner Nodes',
    widthRatio: 0.34,
    heightRatio: 0.34,
    stroke: '#F472B6',
    strokeWidth: 2.5,
    strokeStyle: 'solid',
    cornerRadius: 0,
    previewSurface: '#F9F6F7',
    config: {
      enabled: true,
      presetId: 'corner-nodes',
      handleShape: 'square',
      handleFill: 'solid',
      handleCount: 4,
      handleSize: 14,
      handleColor: '#F472B6',
      fillColor: 'transparent',
      fillOpacity: 0,
    },
  },
  {
    id: 'dashed-box',
    label: 'Dashed Box',
    widthRatio: 0.28,
    heightRatio: 0.42,
    stroke: '#111827',
    strokeWidth: 2,
    strokeStyle: 'dashed',
    cornerRadius: 0,
    previewSurface: '#F5F4F0',
    config: {
      enabled: true,
      presetId: 'dashed-box',
      handleShape: 'square',
      handleFill: 'solid',
      handleCount: 8,
      handleSize: 12,
      handleColor: '#111827',
      fillColor: 'transparent',
      fillOpacity: 0,
    },
  },
  {
    id: 'pill-circle',
    label: 'Pill & Circle',
    widthRatio: 0.26,
    heightRatio: 0.42,
    stroke: '#F472B6',
    strokeWidth: 2.5,
    strokeStyle: 'solid',
    cornerRadius: 0,
    previewSurface: '#F9F6F7',
    config: {
      enabled: true,
      presetId: 'pill-circle',
      handleShape: 'pill-circle',
      handleFill: 'solid',
      handleCount: 8,
      handleSize: 16,
      handleColor: '#F472B6',
      fillColor: 'transparent',
      fillOpacity: 0,
    },
  },
  {
    id: 'text-highlight',
    label: 'Text Highlight',
    widthRatio: 0.56,
    heightRatio: 0.13,
    stroke: '#0EA5E9',
    strokeWidth: 3,
    strokeStyle: 'solid',
    cornerRadius: 2,
    previewSurface: '#F5F8FC',
    config: {
      enabled: true,
      presetId: 'text-highlight',
      handleShape: 'selection-bar',
      handleFill: 'solid',
      handleCount: 4,
      handleSize: 12,
      handleColor: '#0EA5E9',
      fillColor: '#7CC4F2',
      fillOpacity: 0.68,
    },
  },
];

export const RESIZE_FRAME_PRESET_MAP: Record<ResizeFramePresetId, ResizeFramePreset> =
  Object.fromEntries(RESIZE_FRAME_PRESETS.map((p) => [p.id, p])) as Record<
    ResizeFramePresetId,
    ResizeFramePreset
  >;

export function isResizeFrameActive(layer?: ShapeLayer | null): boolean {
  return Boolean(layer && layer.type === 'rect' && layer.resizeFrame?.enabled);
}

export function normalizeResizeFrame(
  cfg?: ResizeFrameConfig | null,
  fallbackColor = '#27272A'
): ResizeFrameConfig {
  const handleFill = cfg?.handleFill === 'hollow' ? 'hollow' : 'solid';
  return {
    enabled: Boolean(cfg?.enabled),
    presetId: cfg?.presetId,
    handleShape: cfg?.handleShape || 'square',
    handleFill,
    handleCount: cfg?.handleCount === 4 ? 4 : 8,
    handleSize: Math.max(6, Math.min(32, Math.round(cfg?.handleSize ?? 12))),
    handleColor: cfg?.handleColor || (handleFill === 'hollow' ? '#FFFFFF' : fallbackColor),
    fillColor: cfg?.fillColor || (cfg?.handleShape === 'selection-bar' ? '#7CC4F2' : 'transparent'),
    fillOpacity: Math.max(0, Math.min(1, cfg?.fillOpacity ?? (cfg?.handleShape === 'selection-bar' ? 0.68 : 0))),
  };
}

export function getResizeFrameDashArray(
  style: StrokeStyle | undefined,
  strokeWidth: number
): number[] {
  const sw = Math.max(1, strokeWidth);
  if (style === 'dashed') return [sw * 2.8, sw * 2.2];
  if (style === 'dotted') return [0.01, sw * 2.4];
  return [];
}

/** Returns outer padding needed so protruding handles never clip in cached groups/shadows/SVG. */
export function getResizeFramePad(strokeWidth: number, cfg?: ResizeFrameConfig | null): number {
  if (!cfg?.enabled) return 0;
  const norm = normalizeResizeFrame(cfg);
  const halfHandle = norm.handleSize * 0.65;
  const pillExtra = norm.handleShape === 'pill-circle' ? norm.handleSize * 0.3 : 0;
  const selExtra = norm.handleShape === 'selection-bar' ? norm.handleSize * 1.1 : 0;
  return Math.ceil(Math.max(strokeWidth * 1.5, halfHandle + pillExtra + selExtra) + 4);
}

function getColorWithAlpha(color: string, opacity: number): string {
  const alpha = Math.max(0, Math.min(1, opacity));
  if (alpha <= 0.001 || color === 'transparent') return 'transparent';
  const raw = color.trim();
  if (raw.startsWith('#')) {
    let hex = raw.slice(1);
    if (hex.length === 3) {
      hex = hex
        .split('')
        .map((c) => c + c)
        .join('');
    }
    if (hex.length === 6) {
      const r = parseInt(hex.slice(0, 2), 16);
      const g = parseInt(hex.slice(2, 4), 16);
      const b = parseInt(hex.slice(4, 6), 16);
      if ([r, g, b].every(Number.isFinite)) {
        return `rgba(${r}, ${g}, ${b}, ${alpha.toFixed(3)})`;
      }
    }
  }
  return raw;
}

/**
 * Draws a crisp non-distorting dynamic Resize Frame (border, optional inner tint fill,
 * and handles) directly onto a Canvas2D context using the layer's live width & height.
 */
export function drawResizeFrameOnCtx(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  strokeColor: string,
  strokeWidth: number,
  strokeStyle: StrokeStyle | undefined,
  rawCfg: ResizeFrameConfig,
  cornerRadius = 0
): void {
  const cfg = normalizeResizeFrame(rawCfg, strokeColor);
  const sw = Math.max(0.5, strokeWidth || 2);
  const lineColor = strokeColor && strokeColor !== 'transparent' ? strokeColor : '#27272A';
  const hs = cfg.handleSize;
  const r = Math.max(0, Math.min(cornerRadius, Math.min(w, h) / 2));

  ctx.save();

  // 1. Optional inner highlight fill
  if (cfg.fillColor && cfg.fillColor !== 'transparent' && (cfg.fillOpacity ?? 0) > 0.005) {
    ctx.fillStyle = getColorWithAlpha(cfg.fillColor, cfg.fillOpacity ?? 0);
    ctx.beginPath();
    if (r > 0 && typeof ctx.roundRect === 'function') {
      ctx.roundRect(0, 0, w, h, r);
    } else {
      ctx.rect(0, 0, w, h);
    }
    ctx.fill();
  }

  // 2. Text-selection highlight bar mode (left & right vertical bars + opposing dots)
  if (cfg.handleShape === 'selection-bar') {
    const ext = Math.max(4, hs * 0.55);
    const dotR = Math.max(2.5, hs * 0.42);
    const barColor = lineColor;
    const dotColor = cfg.handleFill === 'hollow' ? cfg.handleColor : lineColor;

    ctx.strokeStyle = barColor;
    ctx.lineWidth = sw;
    ctx.lineCap = 'round';
    ctx.setLineDash(getResizeFrameDashArray(strokeStyle, sw));

    // Left vertical bar extending slightly downward
    ctx.beginPath();
    ctx.moveTo(0, -ext * 0.35);
    ctx.lineTo(0, h + ext);
    ctx.stroke();

    // Right vertical bar extending slightly upward
    ctx.beginPath();
    ctx.moveTo(w, -ext);
    ctx.lineTo(w, h + ext * 0.35);
    ctx.stroke();

    ctx.setLineDash([]);

    // Bottom-left endpoint dot & Top-right endpoint dot
    for (const [dx, dy] of [
      [0, h + ext],
      [w, -ext],
    ] as const) {
      ctx.beginPath();
      ctx.arc(dx, dy, dotR, 0, Math.PI * 2);
      ctx.fillStyle = dotColor;
      ctx.fill();
      if (cfg.handleFill === 'hollow') {
        ctx.strokeStyle = barColor;
        ctx.lineWidth = Math.max(1, sw * 0.8);
        ctx.stroke();
      }
    }

    ctx.restore();
    return;
  }

  // 3. Standard frame rectangle border
  const dash = getResizeFrameDashArray(strokeStyle, sw);
  ctx.strokeStyle = lineColor;
  ctx.lineWidth = sw;
  ctx.lineJoin = 'miter';
  ctx.lineCap = strokeStyle === 'dotted' ? 'round' : 'butt';
  ctx.setLineDash(dash);
  ctx.beginPath();
  if (r > 0 && typeof ctx.roundRect === 'function') {
    ctx.roundRect(0, 0, w, h, r);
  } else {
    ctx.rect(0, 0, w, h);
  }
  ctx.stroke();
  ctx.setLineDash([]);

  // 4. Handles (non-distorting squares, circles, or pill+circle combo)
  const cornerPts: Array<[number, number]> = [
    [0, 0],
    [w, 0],
    [w, h],
    [0, h],
  ];
  const sidePts: Array<[number, number, 'h' | 'v']> = [
    [w / 2, 0, 'h'],
    [w / 2, h, 'h'],
    [0, h / 2, 'v'],
    [w, h / 2, 'v'],
  ];

  const handleStrokeW = Math.max(1, Math.min(3, sw * 0.85));
  const fillCol = cfg.handleFill === 'hollow' ? cfg.handleColor || '#FFFFFF' : cfg.handleColor || lineColor;

  const paintNode = (x: number, y: number, kind: 'square' | 'circle') => {
    ctx.beginPath();
    if (kind === 'circle') {
      ctx.arc(x, y, hs / 2, 0, Math.PI * 2);
    } else {
      ctx.rect(x - hs / 2, y - hs / 2, hs, hs);
    }
    ctx.fillStyle = fillCol;
    ctx.fill();
    if (cfg.handleFill === 'hollow') {
      ctx.strokeStyle = lineColor;
      ctx.lineWidth = handleStrokeW;
      ctx.stroke();
    }
  };

  if (cfg.handleShape === 'pill-circle') {
    for (const [x, y] of cornerPts) paintNode(x, y, 'circle');
    // Vertical capsule side handles (matching reference Canva-style frame)
    const pillThick = Math.max(5, hs * 0.54);
    const pillLen = Math.min(Math.max(18, hs * 2.5), Math.max(18, h * 0.28));
    for (const [x, y] of [
      [0, h / 2],
      [w, h / 2],
    ] as const) {
      ctx.beginPath();
      const px = x - pillThick / 2;
      const py = y - pillLen / 2;
      if (typeof ctx.roundRect === 'function') {
        ctx.roundRect(px, py, pillThick, pillLen, pillThick / 2);
      } else {
        ctx.rect(px, py, pillThick, pillLen);
      }
      ctx.fillStyle = fillCol;
      ctx.fill();
      if (cfg.handleFill === 'hollow') {
        ctx.strokeStyle = lineColor;
        ctx.lineWidth = handleStrokeW;
        ctx.stroke();
      }
    }
    ctx.restore();
    return;
  }

  const nodeKind = cfg.handleShape === 'circle' ? 'circle' : 'square';
  for (const [x, y] of cornerPts) paintNode(x, y, nodeKind);
  if (cfg.handleCount === 8) {
    for (const [x, y] of sidePts) paintNode(x, y, nodeKind);
  }

  ctx.restore();
}

function escapeXmlAttr(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

/**
 * Emits crisp, pure SVG markup for a Resize Frame ShapeLayer (for SVG export).
 */
export function buildResizeFrameSvgMarkup(
  w: number,
  h: number,
  strokeColor: string,
  strokeWidth: number,
  strokeStyle: StrokeStyle | undefined,
  rawCfg: ResizeFrameConfig,
  cornerRadius: number,
  groupAttrs: string
): string {
  const cfg = normalizeResizeFrame(rawCfg, strokeColor);
  const sw = Math.max(0.5, strokeWidth || 2);
  const lineColor = escapeXmlAttr(strokeColor && strokeColor !== 'transparent' ? strokeColor : '#27272A');
  const hs = cfg.handleSize;
  const r = Math.max(0, Math.min(cornerRadius, Math.min(w, h) / 2));
  const dash = getResizeFrameDashArray(strokeStyle, sw);
  const dashAttr = dash.length > 0 ? ` stroke-dasharray="${dash.map((d) => d.toFixed(1)).join(' ')}"` : '';
  const parts: string[] = [];

  if (cfg.fillColor && cfg.fillColor !== 'transparent' && (cfg.fillOpacity ?? 0) > 0.005) {
    parts.push(
      `<rect width="${w.toFixed(2)}" height="${h.toFixed(2)}" rx="${r.toFixed(2)}" fill="${escapeXmlAttr(cfg.fillColor)}" fill-opacity="${(cfg.fillOpacity ?? 0).toFixed(3)}" />`
    );
  }

  if (cfg.handleShape === 'selection-bar') {
    const ext = Math.max(4, hs * 0.55);
    const dotR = Math.max(2.5, hs * 0.42);
    const dotFill = escapeXmlAttr(cfg.handleFill === 'hollow' ? cfg.handleColor : strokeColor || '#0EA5E9');
    const dotStroke = cfg.handleFill === 'hollow' ? ` stroke="${lineColor}" stroke-width="${Math.max(1, sw * 0.8).toFixed(2)}"` : '';
    parts.push(
      `<line x1="0" y1="${(-ext * 0.35).toFixed(2)}" x2="0" y2="${(h + ext).toFixed(2)}" stroke="${lineColor}" stroke-width="${sw.toFixed(2)}" stroke-linecap="round"${dashAttr} />`,
      `<line x1="${w.toFixed(2)}" y1="${(-ext).toFixed(2)}" x2="${w.toFixed(2)}" y2="${(h + ext * 0.35).toFixed(2)}" stroke="${lineColor}" stroke-width="${sw.toFixed(2)}" stroke-linecap="round"${dashAttr} />`,
      `<circle cx="0" cy="${(h + ext).toFixed(2)}" r="${dotR.toFixed(2)}" fill="${dotFill}"${dotStroke} />`,
      `<circle cx="${w.toFixed(2)}" cy="${(-ext).toFixed(2)}" r="${dotR.toFixed(2)}" fill="${dotFill}"${dotStroke} />`
    );
    return `<g ${groupAttrs}>${parts.join('')}</g>`;
  }

  const capAttr = strokeStyle === 'dotted' ? ' stroke-linecap="round"' : '';
  parts.push(
    `<rect width="${w.toFixed(2)}" height="${h.toFixed(2)}" rx="${r.toFixed(2)}" fill="none" stroke="${lineColor}" stroke-width="${sw.toFixed(2)}"${capAttr}${dashAttr} />`
  );

  const handleFill = escapeXmlAttr(
    cfg.handleFill === 'hollow' ? cfg.handleColor || '#FFFFFF' : cfg.handleColor || strokeColor || '#27272A'
  );
  const handleStrokeW = Math.max(1, Math.min(3, sw * 0.85));
  const handleStroke =
    cfg.handleFill === 'hollow'
      ? ` stroke="${lineColor}" stroke-width="${handleStrokeW.toFixed(2)}"`
      : '';

  const corners: Array<[number, number]> = [
    [0, 0],
    [w, 0],
    [w, h],
    [0, h],
  ];
  const mids: Array<[number, number]> = [
    [w / 2, 0],
    [w / 2, h],
    [0, h / 2],
    [w, h / 2],
  ];

  const emitNode = (x: number, y: number, shape: 'square' | 'circle') => {
    if (shape === 'circle') {
      parts.push(
        `<circle cx="${x.toFixed(2)}" cy="${y.toFixed(2)}" r="${(hs / 2).toFixed(2)}" fill="${handleFill}"${handleStroke} />`
      );
    } else {
      parts.push(
        `<rect x="${(x - hs / 2).toFixed(2)}" y="${(y - hs / 2).toFixed(2)}" width="${hs.toFixed(2)}" height="${hs.toFixed(2)}" fill="${handleFill}"${handleStroke} />`
      );
    }
  };

  if (cfg.handleShape === 'pill-circle') {
    for (const [x, y] of corners) emitNode(x, y, 'circle');
    const pillThick = Math.max(5, hs * 0.54);
    const pillLen = Math.min(Math.max(18, hs * 2.5), Math.max(18, h * 0.28));
    for (const [x, y] of [
      [0, h / 2],
      [w, h / 2],
    ] as const) {
      parts.push(
        `<rect x="${(x - pillThick / 2).toFixed(2)}" y="${(y - pillLen / 2).toFixed(2)}" width="${pillThick.toFixed(2)}" height="${pillLen.toFixed(2)}" rx="${(pillThick / 2).toFixed(2)}" fill="${handleFill}"${handleStroke} />`
      );
    }
  } else {
    const shape = cfg.handleShape === 'circle' ? 'circle' : 'square';
    for (const [x, y] of corners) emitNode(x, y, shape);
    if (cfg.handleCount === 8) {
      for (const [x, y] of mids) emitNode(x, y, shape);
    }
  }

  return `<g ${groupAttrs}>${parts.join('')}</g>`;
}
