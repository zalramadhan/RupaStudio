import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Check, RotateCcw } from 'lucide-react';
import type { TextLayer, TextTransformConfig } from '../types/editor';
import {
  DEFAULT_TEXT_TRANSFORM,
  normalizeTextTransform,
  ZERO_PERSPECTIVE_CORNERS,
} from '../lib/textTransform';

interface TextWarpOverlayProps {
  layer: TextLayer;
  zoom: number;
  displayW: number;
  displayH: number;
  onUpdateLive: (id: string, patch: Partial<TextLayer>) => void;
  onCommitAndExit: (id: string, patch: Partial<TextLayer> | null) => void;
}

type DragMode =
  | { kind: 'corner'; index: 0 | 1 | 2 | 3 }
  | { kind: 'bend' }
  | { kind: 'skewX' }
  | { kind: 'skewY' };

export const TextWarpOverlay: React.FC<TextWarpOverlayProps> = ({
  layer,
  zoom,
  displayW,
  displayH,
  onUpdateLive,
  onCommitAndExit,
}) => {
  const [cfg, setCfg] = useState<TextTransformConfig>(() =>
    normalizeTextTransform(layer.transformConfig)
  );
  const [readout, setReadout] = useState<string | null>(null);
  const dirtyRef = useRef(false);
  const cfgRef = useRef(cfg);
  cfgRef.current = cfg;

  const dragRef = useRef<{
    mode: DragMode;
    startClientX: number;
    startClientY: number;
    startCfg: TextTransformConfig;
  } | null>(null);

  // Sync external slider changes from Right Inspector while overlay stays open
  useEffect(() => {
    if (dragRef.current) return;
    setCfg(normalizeTextTransform(layer.transformConfig));
  }, [layer.transformConfig]);

  const finish = useCallback(() => {
    if (dirtyRef.current) {
      onCommitAndExit(layer.id, { transformConfig: cfgRef.current });
    } else {
      onCommitAndExit(layer.id, null);
    }
  }, [layer.id, onCommitAndExit]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Enter' || e.key === 'Escape') {
        e.preventDefault();
        finish();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [finish]);

  const w = Math.max(40, layer.width);
  const h = Math.max(28, layer.height);
  const rad = ((layer.rotation || 0) * Math.PI) / 180;
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);

  const localToScreen = (lx: number, ly: number): [number, number] => [
    (layer.x + lx * cos - ly * sin) * zoom,
    (layer.y + lx * sin + ly * cos) * zoom,
  ];

  const corners = cfg.perspectiveCorners || ZERO_PERSPECTIVE_CORNERS;
  const tanX = Math.tan(((cfg.skewX || 0) * Math.PI) / 180);
  const tanY = Math.tan(((cfg.skewY || 0) * Math.PI) / 180);

  const evalLocalPt = (u: number, v: number): [number, number] => {
    let px = u * w;
    let py = v * h;
    const cx = w / 2;
    const cy = h / 2;
    const amountNorm = (cfg.warpAmount || 0) / 100;
    const nx = u * 2 - 1;
    const ny = v * 2 - 1;
    if (cfg.warpStyle !== 'none' && Math.abs(amountNorm) > 0.005) {
      if (cfg.warpStyle === 'arc') py += -amountNorm * h * 0.58 * (1 - nx * nx);
      else if (cfg.warpStyle === 'wave') py += amountNorm * h * 0.34 * Math.sin(nx * Math.PI);
      else if (cfg.warpStyle === 'flag') py += amountNorm * h * 0.36 * Math.sin((u - 0.15) * Math.PI * 1.9);
      else if (cfg.warpStyle === 'bulge') py += amountNorm * h * 0.42 * ny * (1 - nx * nx);
      else if (cfg.warpStyle === 'rise') py += -amountNorm * h * 0.48 * u;
      else if (cfg.warpStyle === 'fisheye') {
        const r2 = nx * nx + ny * ny;
        const inf = 1 + amountNorm * 0.32 * (1 - Math.min(1.4, r2) / 1.4);
        px += (nx * inf - nx) * (w * 0.5);
        py += (ny * inf - ny) * (h * 0.5);
      }
    }
    const lx = px - cx;
    const ly = py - cy;
    px = cx + lx + ly * tanX;
    py = cy + ly + lx * tanY;
    const w00 = (1 - u) * (1 - v);
    const w10 = u * (1 - v);
    const w11 = u * v;
    const w01 = (1 - u) * v;
    px += (corners[0][0] * w00 + corners[1][0] * w10 + corners[2][0] * w11 + corners[3][0] * w01) * w;
    py += (corners[0][1] * w00 + corners[1][1] * w10 + corners[2][1] * w11 + corners[3][1] * w01) * h;
    return [px, py];
  };

  const applyCfg = (next: TextTransformConfig) => {
    setCfg(next);
    dirtyRef.current = true;
    onUpdateLive(layer.id, { transformConfig: next });
  };

  const startDrag = (mode: DragMode, e: React.PointerEvent) => {
    e.stopPropagation();
    e.preventDefault();
    (e.currentTarget as Element).setPointerCapture(e.pointerId);
    dragRef.current = {
      mode,
      startClientX: e.clientX,
      startClientY: e.clientY,
      startCfg: normalizeTextTransform(cfgRef.current),
    };
  };

  const handleMove = (e: React.PointerEvent) => {
    const d = dragRef.current;
    if (!d) return;
    e.stopPropagation();
    const dxWorld = (e.clientX - d.startClientX) / zoom;
    const dyWorld = (e.clientY - d.startClientY) / zoom;
    // Rotate screen delta into unrotated local text coordinates
    const ldx = dxWorld * cos + dyWorld * sin;
    const ldy = -dxWorld * sin + dyWorld * cos;

    if (d.mode.kind === 'corner') {
      const idx = d.mode.index;
      const base = d.startCfg.perspectiveCorners || ZERO_PERSPECTIVE_CORNERS;
      const nextCorners: [
        [number, number],
        [number, number],
        [number, number],
        [number, number],
      ] = [
        [...base[0]] as [number, number],
        [...base[1]] as [number, number],
        [...base[2]] as [number, number],
        [...base[3]] as [number, number],
      ];
      nextCorners[idx] = [
        Math.max(-0.55, Math.min(0.55, base[idx][0] + ldx / w)),
        Math.max(-0.55, Math.min(0.55, base[idx][1] + ldy / h)),
      ];
      const next = { ...d.startCfg, perspectiveCorners: nextCorners };
      applyCfg(next);
      setReadout(`Corner ${idx + 1} · ${Math.round(nextCorners[idx][0] * 100)}%, ${Math.round(nextCorners[idx][1] * 100)}%`);
    } else if (d.mode.kind === 'bend') {
      const activeStyle = d.startCfg.warpStyle === 'none' ? 'arc' : d.startCfg.warpStyle;
      const nextAmt = Math.max(
        -100,
        Math.min(100, Math.round(d.startCfg.warpAmount - (ldy / Math.max(30, h * 0.6)) * 100))
      );
      const next = { ...d.startCfg, warpStyle: activeStyle, warpAmount: nextAmt };
      applyCfg(next);
      setReadout(`${activeStyle[0].toUpperCase()}${activeStyle.slice(1)} · ${nextAmt}%`);
    } else if (d.mode.kind === 'skewX') {
      const nextSkew = Math.max(
        -45,
        Math.min(45, Math.round(d.startCfg.skewX - (ldx / Math.max(40, h)) * 38))
      );
      const next = { ...d.startCfg, skewX: nextSkew };
      applyCfg(next);
      setReadout(`Skew X · ${nextSkew}°`);
    } else if (d.mode.kind === 'skewY') {
      const nextSkew = Math.max(
        -45,
        Math.min(45, Math.round(d.startCfg.skewY + (ldy / Math.max(40, w * 0.5)) * 38))
      );
      const next = { ...d.startCfg, skewY: nextSkew };
      applyCfg(next);
      setReadout(`Skew Y · ${nextSkew}°`);
    }
  };

  const handleUp = (e: React.PointerEvent) => {
    if (!dragRef.current) return;
    e.stopPropagation();
    dragRef.current = null;
    setReadout(null);
  };

  // Build wireframe mesh paths (4x3 grid)
  const gridLines: string[] = [];
  for (let r = 0; r <= 3; r++) {
    const v = r / 3;
    const pts: string[] = [];
    for (let s = 0; s <= 16; s++) {
      const [lx, ly] = evalLocalPt(s / 16, v);
      const [sx, sy] = localToScreen(lx, ly);
      pts.push(`${s === 0 ? 'M' : 'L'}${sx.toFixed(1)},${sy.toFixed(1)}`);
    }
    gridLines.push(pts.join(' '));
  }
  for (let c = 0; c <= 4; c++) {
    const u = c / 4;
    const pts: string[] = [];
    for (let s = 0; s <= 12; s++) {
      const [lx, ly] = evalLocalPt(u, s / 12);
      const [sx, sy] = localToScreen(lx, ly);
      pts.push(`${s === 0 ? 'M' : 'L'}${sx.toFixed(1)},${sy.toFixed(1)}`);
    }
    gridLines.push(pts.join(' '));
  }

  const cornerPts = (
    [
      [0, 0],
      [1, 0],
      [1, 1],
      [0, 1],
    ] as const
  ).map(([u, v]) => {
    const [lx, ly] = evalLocalPt(u, v);
    return localToScreen(lx, ly);
  });

  const bendPt = (() => {
    const [lx, ly] = evalLocalPt(0.5, 0.5);
    return localToScreen(lx, ly);
  })();
  const skewXPt = (() => {
    const [lx, ly] = evalLocalPt(0.5, 0);
    return localToScreen(lx, ly);
  })();
  const skewYPt = (() => {
    const [lx, ly] = evalLocalPt(1, 0.5);
    return localToScreen(lx, ly);
  })();

  const cornerLabels = ['TL', 'TR', 'BR', 'BL'] as const;

  return (
    <div
      className="absolute inset-0 z-30 select-none"
      onPointerDown={(e) => {
        if (e.target === e.currentTarget) finish();
      }}
    >
      {/* Floating Control Bar */}
      <div
        onPointerDown={(e) => e.stopPropagation()}
        className="absolute top-3 left-1/2 -translate-x-1/2 z-40 flex items-center gap-2 px-3 py-1.5 rounded-xl bg-[#131713]/95 backdrop-blur-md border border-[#242C24] shadow-xl text-[11px] text-[#CBD5C8]"
      >
        <span className="font-medium text-[#F3F6F1] whitespace-nowrap">
          Warp & Perspective
        </span>
        <span className="text-[#637061] hidden sm:inline whitespace-nowrap">
          {readout || 'Drag corners, center bend, or edge skew'}
        </span>
        <button
          type="button"
          onClick={() => {
            applyCfg({
              ...DEFAULT_TEXT_TRANSFORM,
              perspectiveCorners: [
                [0, 0],
                [0, 0],
                [0, 0],
                [0, 0],
              ],
            });
          }}
          className="h-6 px-2 rounded-md border border-[#242C24] hover:border-[#313B31] text-[10px] font-medium text-[#CBD5C8] hover:text-[#F3F6F1] inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
          title="Reset warp, skew, and perspective"
        >
          <RotateCcw className="w-3 h-3" />
          Reset
        </button>
        <button
          type="button"
          onClick={finish}
          className="h-6 px-2.5 rounded-md bg-[#84CC16] hover:bg-[#A3E635] text-[#090B09] text-[10px] font-semibold inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
        >
          <Check className="w-3 h-3" />
          Done
        </button>
      </div>

      <svg
        width={displayW}
        height={displayH}
        className="absolute inset-0 overflow-visible"
        onPointerMove={handleMove}
        onPointerUp={handleUp}
        onPointerCancel={handleUp}
        onPointerDown={(e) => {
          if (e.target === e.currentTarget) finish();
        }}
      >
        {/* Inner wireframe mesh */}
        {gridLines.map((d, idx) => (
          <path
            key={idx}
            d={d}
            fill="none"
            stroke="#84CC16"
            strokeOpacity={idx === 0 || idx === 3 || idx === 4 || idx === 8 ? 0.85 : 0.35}
            strokeWidth={idx === 0 || idx === 3 || idx === 4 || idx === 8 ? 1.5 : 1}
            pointerEvents="none"
          />
        ))}

        {/* Top Edge Skew X Handle */}
        <g
          transform={`translate(${skewXPt[0]}, ${skewXPt[1]})`}
          className="cursor-ew-resize"
          onPointerDown={(e) => startDrag({ kind: 'skewX' }, e)}
        >
          <rect
            x={-11}
            y={-5}
            width={22}
            height={10}
            rx={3}
            fill="#131713"
            stroke="#A3E635"
            strokeWidth={1.6}
          />
          <title>Drag horizontally to Skew X</title>
        </g>

        {/* Right Edge Skew Y Handle */}
        <g
          transform={`translate(${skewYPt[0]}, ${skewYPt[1]})`}
          className="cursor-ns-resize"
          onPointerDown={(e) => startDrag({ kind: 'skewY' }, e)}
        >
          <rect
            x={-5}
            y={-11}
            width={10}
            height={22}
            rx={3}
            fill="#131713"
            stroke="#A3E635"
            strokeWidth={1.6}
          />
          <title>Drag vertically to Skew Y</title>
        </g>

        {/* Center Warp Bend Handle */}
        <g
          transform={`translate(${bendPt[0]}, ${bendPt[1]})`}
          className="cursor-ns-resize"
          onPointerDown={(e) => startDrag({ kind: 'bend' }, e)}
        >
          <polygon
            points="0,-8 8,0 0,8 -8,0"
            fill="#84CC16"
            stroke="#090B09"
            strokeWidth={1.8}
          />
          <title>Drag up/down to Bend / Warp text</title>
        </g>

        {/* 4 Perspective Corner Handles */}
        {cornerPts.map(([sx, sy], idx) => (
          <g
            key={cornerLabels[idx]}
            transform={`translate(${sx}, ${sy})`}
            className="cursor-move"
            onPointerDown={(e) => startDrag({ kind: 'corner', index: idx as 0 | 1 | 2 | 3 }, e)}
          >
            <circle r={11} fill="transparent" />
            <circle r={6} fill="#F3F6F1" stroke="#84CC16" strokeWidth={2.2} />
            <title>Drag {cornerLabels[idx]} corner for Perspective</title>
          </g>
        ))}
      </svg>
    </div>
  );
};
