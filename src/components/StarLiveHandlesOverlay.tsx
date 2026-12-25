import React, { useMemo, useRef, useState } from 'react';
import { Minus, Plus } from 'lucide-react';
import type { ShapeLayer } from '../types/editor';
import {
  getMaxRadialCornerRadius,
  getRadialShapeSpecs,
  resolveRadialShapeConfig,
} from '../lib/radialShape';

interface StarLiveHandlesOverlayProps {
  layer: ShapeLayer;
  zoom: number;
  onUpdateLive: (id: string, patch: Partial<ShapeLayer>) => void;
  onCommit: (id: string, patch: Partial<ShapeLayer>) => void;
}

type HandleMode = 'inner' | 'corner';

export const StarLiveHandlesOverlay: React.FC<StarLiveHandlesOverlayProps> = ({
  layer,
  zoom,
  onUpdateLive,
  onCommit,
}) => {
  const [liveInner, setLiveInner] = useState<number | null>(null);
  const [liveCorner, setLiveCorner] = useState<number | null>(null);
  const draggingRef = useRef<HandleMode | null>(null);

  const shapeType = layer.type === 'badge' ? 'badge' : 'star';
  const specs = getRadialShapeSpecs(shapeType);
  const cfg = useMemo(() => resolveRadialShapeConfig(layer), [layer]);
  const maxCornerR = useMemo(() => getMaxRadialCornerRadius(cfg), [cfg]);
  const effectiveCornerR = Math.min(cfg.cornerRadius, maxCornerR);

  const w = layer.width;
  const h = layer.height;
  const deg = layer.rotation || 0;
  const radRot = (deg * Math.PI) / 180;
  const cosR = Math.cos(radRot);
  const sinR = Math.sin(radRot);

  const toScreen = (lx: number, ly: number) => ({
    x: (layer.x + lx * cosR - ly * sinR) * zoom,
    y: (layer.y + lx * sinR + ly * cosR) * zoom,
  });

  const cx = w / 2;
  const cy = h / 2;
  const outerRx = w / 2;
  const outerRy = h / 2;

  // Inner valley diamond handle (between top outer tip and next clockwise tip)
  const innerAngle = Math.PI / cfg.points - Math.PI / 2;
  const innerPt = toScreen(
    cx + Math.cos(innerAngle) * outerRx * cfg.innerRatio,
    cy + Math.sin(innerAngle) * outerRy * cfg.innerRatio
  );
  const centerPt = toScreen(cx, cy);

  // Corner-radius live dot handle (inset along the top outer spike toward center, Illustrator-style)
  const topTipLocalY = 0;
  const safeMaxHandleTravel = Math.max(18 / Math.max(0.15, zoom), outerRy * 0.58);
  const minInsetLocal = Math.min(outerRy * 0.35, 16 / Math.max(0.15, zoom));
  const cornerFrac = maxCornerR > 0.1 ? Math.max(0, Math.min(1, effectiveCornerR / maxCornerR)) : 0;
  const cornerLocalY = topTipLocalY + minInsetLocal + cornerFrac * Math.max(10, safeMaxHandleTravel - minInsetLocal);
  const topTipPt = toScreen(cx, topTipLocalY);
  const cornerPt = toScreen(cx, cornerLocalY);

  // Compact Points stepper pill just below shape bounding box
  const pillPt = toScreen(cx, h + 18 / Math.max(0.15, zoom));

  const startDrag = (mode: HandleMode) => (e: React.PointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    draggingRef.current = mode;
    e.currentTarget.setPointerCapture?.(e.pointerId);

    const parent = e.currentTarget.parentElement;
    const rect = parent?.getBoundingClientRect();
    if (!rect) return;

    const toLocal = (clientX: number, clientY: number) => {
      const px = (clientX - rect.left) / Math.max(0.05, zoom);
      const py = (clientY - rect.top) / Math.max(0.05, zoom);
      const dx = px - layer.x;
      const dy = py - layer.y;
      return {
        lx: dx * cosR + dy * sinR,
        ly: -dx * sinR + dy * cosR,
      };
    };

    const calcInnerRatio = (clientX: number, clientY: number) => {
      const { lx, ly } = toLocal(clientX, clientY);
      const normDist = Math.hypot((lx - cx) / Math.max(1, outerRx), (ly - cy) / Math.max(1, outerRy));
      const snapped = normDist < 0.03 ? 0 : Math.round(normDist * 100) / 100;
      return Math.max(specs.minInnerRatio, Math.min(specs.maxInnerRatio, snapped));
    };

    const calcCornerRadius = (clientX: number, clientY: number) => {
      const { ly } = toLocal(clientX, clientY);
      const travel = Math.max(10, safeMaxHandleTravel - minInsetLocal);
      const rawFrac = (ly - minInsetLocal) / travel;
      const clampedFrac = Math.max(0, Math.min(1, rawFrac));
      const rawR = clampedFrac * maxCornerR;
      return maxCornerR >= 10 ? Math.round(rawR) : Math.round(rawR * 10) / 10;
    };

    const onMove = (ev: PointerEvent) => {
      if (!draggingRef.current) return;
      if (draggingRef.current === 'inner') {
        const nextRatio = calcInnerRatio(ev.clientX, ev.clientY);
        setLiveInner(nextRatio);
        onUpdateLive(layer.id, { starInnerRatio: nextRatio });
      } else {
        const nextCorner = calcCornerRadius(ev.clientX, ev.clientY);
        setLiveCorner(nextCorner);
        onUpdateLive(layer.id, { cornerRadius: nextCorner });
      }
    };

    const onUp = (ev: PointerEvent) => {
      const finishedMode = draggingRef.current;
      draggingRef.current = null;
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      if (finishedMode === 'inner') {
        const nextRatio = calcInnerRatio(ev.clientX, ev.clientY);
        setLiveInner(null);
        onCommit(layer.id, { starInnerRatio: nextRatio });
      } else if (finishedMode === 'corner') {
        const nextCorner = calcCornerRadius(ev.clientX, ev.clientY);
        setLiveCorner(null);
        onCommit(layer.id, { cornerRadius: nextCorner });
      }
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  };

  return (
    <div className="pointer-events-none absolute inset-0 z-25 overflow-visible">
      <svg className="pointer-events-none overflow-visible absolute inset-0 w-full h-full">
        {/* Inner radius tether */}
        <line
          x1={centerPt.x}
          y1={centerPt.y}
          x2={innerPt.x}
          y2={innerPt.y}
          stroke="#A3E635"
          strokeOpacity={0.5}
          strokeWidth={1}
          strokeDasharray="3 3"
        />
        <circle cx={centerPt.x} cy={centerPt.y} r={2} fill="#84CC16" />

        {/* Corner radius tether from top spike tip */}
        {maxCornerR > 0.2 && (
          <line
            x1={topTipPt.x}
            y1={topTipPt.y}
            x2={cornerPt.x}
            y2={cornerPt.y}
            stroke="#F3F6F1"
            strokeOpacity={0.45}
            strokeWidth={1}
            strokeDasharray="2 2"
          />
        )}
      </svg>

      {/* Draggable Corner-Radius Live Dot Handle (uniform roundness for all tips & valleys) */}
      {maxCornerR > 0.2 && (
        <div
          role="slider"
          aria-label="Corner radius"
          title="Drag inward/outward to round all tips and valleys"
          onPointerDown={startDrag('corner')}
          style={{ left: cornerPt.x - 6, top: cornerPt.y - 6 }}
          className="pointer-events-auto absolute w-3 h-3 rounded-full bg-[#F3F6F1] border-2 border-[#84CC16] shadow-[0_0_0_2px_rgba(9,11,9,0.75)] hover:bg-[#A3E635] hover:scale-125 transition-transform cursor-ns-resize"
        />
      )}

      {/* Draggable Inner-Radius Diamond Handle */}
      <div
        role="slider"
        aria-label={shapeType === 'badge' ? 'Badge depth' : 'Star inner radius'}
        title={
          shapeType === 'badge'
            ? 'Drag inward/outward to adjust badge tooth depth'
            : 'Drag inward/outward to customize star spike sharpness'
        }
        onPointerDown={startDrag('inner')}
        style={{ left: innerPt.x - 6, top: innerPt.y - 6 }}
        className="pointer-events-auto absolute w-3 h-3 rotate-45 rounded-[2px] bg-[#090B09] border-2 border-[#A3E635] shadow-[0_0_0_2px_rgba(0,0,0,0.65)] hover:bg-[#84CC16] hover:scale-125 transition-transform cursor-grab active:cursor-grabbing"
      />

      {/* Live readout while dragging corner radius */}
      {liveCorner !== null && (
        <div
          style={{ left: cornerPt.x + 12, top: cornerPt.y - 10 }}
          className="pointer-events-none absolute px-1.5 py-0.5 rounded bg-[#090B09]/95 border border-[#84CC16] text-[10px] font-mono tabular-nums text-[#A3E635] shadow-lg whitespace-nowrap"
        >
          R {maxCornerR >= 10 ? Math.round(liveCorner) : liveCorner.toFixed(1)}px
        </div>
      )}

      {/* Live readout while dragging inner radius */}
      {liveInner !== null && (
        <div
          style={{ left: innerPt.x + 12, top: innerPt.y - 12 }}
          className="pointer-events-none absolute px-1.5 py-0.5 rounded bg-[#090B09]/95 border border-[#84CC16] text-[10px] font-mono tabular-nums text-[#A3E635] shadow-lg whitespace-nowrap"
        >
          Inner {Math.round(liveInner * 100)}%
        </div>
      )}

      {/* Quick Points Stepper */}
      <div
        style={{
          left: pillPt.x,
          top: pillPt.y,
          transform: 'translateX(-50%)',
        }}
        onMouseDown={(e) => e.stopPropagation()}
        className="pointer-events-auto absolute inline-flex items-center gap-0.5 px-1 h-6 rounded-md bg-[#131713]/95 border border-[#2D382B] shadow-lg text-[10px] text-[#CBD5C8]"
      >
        <button
          type="button"
          disabled={cfg.points <= specs.minPoints}
          onClick={() =>
            onCommit(layer.id, { starPoints: Math.max(specs.minPoints, cfg.points - 1) })
          }
          title={shapeType === 'badge' ? 'Remove badge point' : 'Remove star point'}
          className="w-4 h-4 rounded hover:bg-[#1E251E] hover:text-[#F3F6F1] disabled:opacity-35 flex items-center justify-center cursor-pointer"
        >
          <Minus className="w-2.5 h-2.5" />
        </button>
        <span className="px-1 font-mono tabular-nums text-[#A3E635] whitespace-nowrap">
          {cfg.points} pts
        </span>
        <button
          type="button"
          disabled={cfg.points >= specs.maxPoints}
          onClick={() =>
            onCommit(layer.id, { starPoints: Math.min(specs.maxPoints, cfg.points + 1) })
          }
          title={shapeType === 'badge' ? 'Add badge point' : 'Add star point'}
          className="w-4 h-4 rounded hover:bg-[#1E251E] hover:text-[#F3F6F1] disabled:opacity-35 flex items-center justify-center cursor-pointer"
        >
          <Plus className="w-2.5 h-2.5" />
        </button>
      </div>
    </div>
  );
};
