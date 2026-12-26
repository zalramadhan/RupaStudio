import React, { useEffect, useRef, useState } from 'react';
import { ArrowLeftRight, Check, Plus, RotateCcw, Trash2 } from 'lucide-react';
import type { GradientFill, GradientStop } from '../types/editor';
import {
  addGradientStop,
  clamp01,
  getGradientBoxGeometry,
  getGradientType,
  getNormalizedStops,
  removeGradientStop,
  resetGradientAnchors,
  reverseGradientStops,
  setGradientType,
  stopColorToCss,
  updateGradientStop,
} from '../lib/gradientUtils';

export interface GradientTargetBox {
  x: number;
  y: number;
  width: number;
  height: number;
  rotation: number;
  label?: string;
}

interface GradientHandlesOverlayProps {
  box: GradientTargetBox;
  gradient: GradientFill;
  zoom: number;
  isCanvasBg?: boolean;
  onUpdateLive: (next: GradientFill) => void;
  onCommit: (next: GradientFill) => void;
  onDone: () => void;
}

type DragMode =
  | { kind: 'start' }
  | { kind: 'end' }
  | { kind: 'stop'; stopId: string; startClientX: number; startClientY: number; moved: boolean };

export const GradientHandlesOverlay: React.FC<GradientHandlesOverlayProps> = ({
  box,
  gradient,
  zoom,
  isCanvasBg = false,
  onUpdateLive,
  onCommit,
  onDone,
}) => {
  const safeZoom = Math.max(0.05, zoom);
  const gType = getGradientType(gradient);
  const stops = getNormalizedStops(gradient);
  const geom = getGradientBoxGeometry(gradient, box.width, box.height);

  const [selectedStopId, setSelectedStopId] = useState<string | null>(null);
  const [liveBadge, setLiveBadge] = useState<string | null>(null);
  const [popoverOpen, setPopoverOpen] = useState(false);

  const containerRef = useRef<HTMLDivElement | null>(null);
  const dragRef = useRef<DragMode | null>(null);
  const latestGradRef = useRef<GradientFill>(gradient);
  latestGradRef.current = gradient;

  const deg = box.rotation || 0;
  const rad = (deg * Math.PI) / 180;
  const cosR = Math.cos(rad);
  const sinR = Math.sin(rad);

  const localToScreen = (lx: number, ly: number) => ({
    x: (box.x + lx * cosR - ly * sinR) * safeZoom,
    y: (box.y + lx * sinR + ly * cosR) * safeZoom,
  });

  const clientToLocal = (clientX: number, clientY: number) => {
    const rect = containerRef.current?.getBoundingClientRect();
    if (!rect) return { lx: box.width / 2, ly: box.height / 2 };
    const px = (clientX - rect.left) / safeZoom;
    const py = (clientY - rect.top) / safeZoom;
    const dx = px - box.x;
    const dy = py - box.y;
    return {
      lx: dx * cosR + dy * sinR,
      ly: -dx * sinR + dy * cosR,
    };
  };

  // Ensure selected stop remains valid when stops change
  useEffect(() => {
    if (selectedStopId && !stops.some((s) => s.id === selectedStopId)) {
      setSelectedStopId(null);
      setPopoverOpen(false);
    }
  }, [selectedStopId, stops]);

  const pStartLocal = geom.type === 'radial' ? geom.center : geom.start;
  const pEndLocal = geom.type === 'radial' ? geom.edge : geom.end;
  const pStart = localToScreen(pStartLocal.x, pStartLocal.y);
  const pEnd = localToScreen(pEndLocal.x, pEndLocal.y);
  const axisDx = pEnd.x - pStart.x;
  const axisDy = pEnd.y - pStart.y;
  const radialRadiusPx = geom.type === 'radial' ? geom.radius * safeZoom : 0;

  const selectedStop: GradientStop | null = selectedStopId
    ? stops.find((s) => s.id === selectedStopId) || null
    : null;

  const snapAngleIfShift = (
    anchorX: number,
    anchorY: number,
    moveX: number,
    moveY: number,
    shiftKey: boolean
  ) => {
    const dx = moveX - anchorX;
    const dy = moveY - anchorY;
    const dist = Math.hypot(dx, dy);
    if (!shiftKey || dist < 1e-3) return { x: moveX, y: moveY, deg: (Math.atan2(dy, dx) * 180) / Math.PI };
    const rawDeg = (Math.atan2(dy, dx) * 180) / Math.PI;
    const snappedDeg = Math.round(rawDeg / 15) * 15;
    const sRad = (snappedDeg * Math.PI) / 180;
    return {
      x: anchorX + Math.cos(sRad) * dist,
      y: anchorY + Math.sin(sRad) * dist,
      deg: snappedDeg,
    };
  };

  const applyAnchorDrag = (kind: 'start' | 'end', clientX: number, clientY: number, shiftKey: boolean): GradientFill => {
    const cur = latestGradRef.current;
    const curStops = getNormalizedStops(cur);
    const { lx, ly } = clientToLocal(clientX, clientY);
    const w = Math.max(1, box.width);
    const h = Math.max(1, box.height);
    const curGeom = getGradientBoxGeometry(cur, w, h);

    if (curGeom.type === 'radial') {
      if (kind === 'start') {
        const cx = Math.max(-0.5, Math.min(1.5, Math.round((lx / w) * 1000) / 1000));
        const cy = Math.max(-0.5, Math.min(1.5, Math.round((ly / h) * 1000) / 1000));
        setLiveBadge(`${Math.round(cx * 100)}%, ${Math.round(cy * 100)}%`);
        return {
          ...cur,
          enabled: true,
          type: 'radial',
          stops: curStops,
          centerX: cx,
          centerY: cy,
        };
      }
      const pt = snapAngleIfShift(curGeom.center.x, curGeom.center.y, lx, ly, shiftKey);
      const dist = Math.hypot(pt.x - curGeom.center.x, pt.y - curGeom.center.y);
      const maxHalf = Math.max(w, h) / 2;
      const radiusNorm = Math.max(0.05, Math.min(2.5, Math.round((dist / maxHalf) * 1000) / 1000));
      const ang = Math.round((pt.deg + 360) % 360);
      setLiveBadge(`Radius ${Math.round(radiusNorm * 100)}%`);
      return {
        ...cur,
        enabled: true,
        type: 'radial',
        stops: curStops,
        radius: radiusNorm,
        angle: ang,
      };
    }

    // Linear mode
    if (kind === 'start') {
      const pt = snapAngleIfShift(curGeom.end.x, curGeom.end.y, lx, ly, shiftKey);
      const sx = Math.max(-0.75, Math.min(1.75, Math.round((pt.x / w) * 1000) / 1000));
      const sy = Math.max(-0.75, Math.min(1.75, Math.round((pt.y / h) * 1000) / 1000));
      const ex = Math.round((curGeom.end.x / w) * 1000) / 1000;
      const ey = Math.round((curGeom.end.y / h) * 1000) / 1000;
      const ang = Math.round(((Math.atan2(ey * h - sy * h, ex * w - sx * w) * 180) / Math.PI + 360) % 360);
      setLiveBadge(`${ang}°`);
      return {
        ...cur,
        enabled: true,
        type: 'linear',
        stops: curStops,
        startX: sx,
        startY: sy,
        endX: ex,
        endY: ey,
        angle: ang,
      };
    }

    const pt = snapAngleIfShift(curGeom.start.x, curGeom.start.y, lx, ly, shiftKey);
    const sx = Math.round((curGeom.start.x / w) * 1000) / 1000;
    const sy = Math.round((curGeom.start.y / h) * 1000) / 1000;
    const ex = Math.max(-0.75, Math.min(1.75, Math.round((pt.x / w) * 1000) / 1000));
    const ey = Math.max(-0.75, Math.min(1.75, Math.round((pt.y / h) * 1000) / 1000));
    const ang = Math.round(((Math.atan2(ey * h - sy * h, ex * w - sx * w) * 180) / Math.PI + 360) % 360);
    setLiveBadge(`${ang}°`);
    return {
      ...cur,
      enabled: true,
      type: 'linear',
      stops: curStops,
      startX: sx,
      startY: sy,
      endX: ex,
      endY: ey,
      angle: ang,
    };
  };

  const projectClientToStopOffset = (clientX: number, clientY: number) => {
    const curGeom = getGradientBoxGeometry(latestGradRef.current, box.width, box.height);
    const { lx, ly } = clientToLocal(clientX, clientY);
    const a = curGeom.type === 'radial' ? curGeom.center : curGeom.start;
    const b = curGeom.type === 'radial' ? curGeom.edge : curGeom.end;
    const vx = b.x - a.x;
    const vy = b.y - a.y;
    const lenSq = vx * vx + vy * vy;
    if (lenSq < 1e-4) return 0.5;
    return clamp01(((lx - a.x) * vx + (ly - a.y) * vy) / lenSq);
  };

  const startAnchorDrag = (kind: 'start' | 'end') => (e: React.PointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setPopoverOpen(false);
    dragRef.current = { kind };
    e.currentTarget.setPointerCapture?.(e.pointerId);

    const onMove = (ev: PointerEvent) => {
      if (!dragRef.current) return;
      const next = applyAnchorDrag(kind, ev.clientX, ev.clientY, ev.shiftKey);
      latestGradRef.current = next;
      onUpdateLive(next);
    };

    const onUp = (ev: PointerEvent) => {
      dragRef.current = null;
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      const next = applyAnchorDrag(kind, ev.clientX, ev.clientY, ev.shiftKey);
      latestGradRef.current = next;
      setLiveBadge(null);
      onCommit(next);
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  };

  const startStopDrag = (stop: GradientStop) => (e: React.PointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setSelectedStopId(stop.id);
    dragRef.current = {
      kind: 'stop',
      stopId: stop.id,
      startClientX: e.clientX,
      startClientY: e.clientY,
      moved: false,
    };
    e.currentTarget.setPointerCapture?.(e.pointerId);

    const onMove = (ev: PointerEvent) => {
      const state = dragRef.current;
      if (!state || state.kind !== 'stop') return;
      if (!state.moved && Math.hypot(ev.clientX - state.startClientX, ev.clientY - state.startClientY) > 3) {
        state.moved = true;
        setPopoverOpen(false);
      }
      if (!state.moved) return;
      const offset = projectClientToStopOffset(ev.clientX, ev.clientY);
      setLiveBadge(`${Math.round(offset * 100)}%`);
      const next = updateGradientStop(latestGradRef.current, state.stopId, { offset });
      latestGradRef.current = next;
      onUpdateLive(next);
    };

    const onUp = (ev: PointerEvent) => {
      const state = dragRef.current;
      dragRef.current = null;
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      setLiveBadge(null);
      if (state && state.kind === 'stop') {
        if (state.moved) {
          const offset = projectClientToStopOffset(ev.clientX, ev.clientY);
          const next = updateGradientStop(latestGradRef.current, state.stopId, { offset });
          latestGradRef.current = next;
          onCommit(next);
        } else {
          setPopoverOpen((prev) => (selectedStopId === stop.id ? !prev : true));
        }
      }
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  };

  const handleAxisClick = (e: React.MouseEvent<SVGLineElement>) => {
    e.stopPropagation();
    const offset = projectClientToStopOffset(e.clientX, e.clientY);
    const { gradient: next, stopId } = addGradientStop(latestGradRef.current, offset);
    latestGradRef.current = next;
    setSelectedStopId(stopId);
    setPopoverOpen(true);
    onCommit(next);
  };

  const handleAddMidStop = () => {
    const sorted = getNormalizedStops(latestGradRef.current);
    // Find largest gap between adjacent stops to insert nicely
    let bestOffset = 0.5;
    let maxGap = -1;
    for (let i = 0; i < sorted.length - 1; i++) {
      const gap = sorted[i + 1].offset - sorted[i].offset;
      if (gap > maxGap) {
        maxGap = gap;
        bestOffset = (sorted[i].offset + sorted[i + 1].offset) / 2;
      }
    }
    const { gradient: next, stopId } = addGradientStop(latestGradRef.current, bestOffset);
    latestGradRef.current = next;
    setSelectedStopId(stopId);
    setPopoverOpen(true);
    onCommit(next);
  };

  const toolbarTop = isCanvasBg
    ? 12
    : Math.max(8, Math.min(box.y * safeZoom - 40, (box.y + box.height) * safeZoom + 12));
  const toolbarLeft = isCanvasBg
    ? (box.width * safeZoom) / 2
    : (box.x + box.width / 2) * safeZoom;

  const selectedStopScreen = selectedStop
    ? {
        x: pStart.x + axisDx * selectedStop.offset,
        y: pStart.y + axisDy * selectedStop.offset,
      }
    : null;

  return (
    <div
      ref={containerRef}
      className="pointer-events-none absolute inset-0 z-30 overflow-visible"
    >
      <svg className="pointer-events-none overflow-visible absolute inset-0 w-full h-full">
        {gType === 'radial' && (
          <circle
            cx={pStart.x}
            cy={pStart.y}
            r={Math.max(4, radialRadiusPx)}
            fill="none"
            stroke="#A3E635"
            strokeOpacity={0.5}
            strokeWidth={1.2}
            strokeDasharray="5 4"
          />
        )}
        {/* Dark halo under axis for contrast */}
        <line
          x1={pStart.x}
          y1={pStart.y}
          x2={pEnd.x}
          y2={pEnd.y}
          stroke="#090B09"
          strokeOpacity={0.7}
          strokeWidth={3.2}
          strokeLinecap="round"
        />
        {/* Dashed lime axis line */}
        <line
          x1={pStart.x}
          y1={pStart.y}
          x2={pEnd.x}
          y2={pEnd.y}
          stroke="#A3E635"
          strokeWidth={1.6}
          strokeDasharray="5 4"
          strokeLinecap="round"
        />
        {/* Wide invisible hit target to click axis and insert a color stop */}
        <line
          x1={pStart.x}
          y1={pStart.y}
          x2={pEnd.x}
          y2={pEnd.y}
          stroke="transparent"
          strokeWidth={14}
          className="pointer-events-auto cursor-copy"
          onClick={handleAxisClick}
        >
          <title>Click axis to add color stop</title>
        </line>
      </svg>

      {/* Intermediate stop dots along axis */}
      {stops.map((stop, idx) => {
        const isFirst = idx === 0;
        const isLast = idx === stops.length - 1;
        // Skip endpoints if sitting right on top of start/end anchor handles so they don't overlap drag targets
        const onStartEndpoint = isFirst && stop.offset <= 0.02;
        const onEndEndpoint = isLast && stop.offset >= 0.98;
        if (onStartEndpoint || onEndEndpoint) return null;

        const sx = pStart.x + axisDx * stop.offset;
        const sy = pStart.y + axisDy * stop.offset;
        const isSelected = selectedStopId === stop.id;
        return (
          <div
            key={stop.id}
            role="slider"
            aria-label={`Gradient stop ${Math.round(stop.offset * 100)}%`}
            title={`Drag stop (${Math.round(stop.offset * 100)}%) · Click to edit`}
            onPointerDown={startStopDrag(stop)}
            style={{
              left: sx - 7,
              top: sy - 7,
              backgroundColor: stopColorToCss(stop.color, stop.opacity ?? 1),
            }}
            className={`pointer-events-auto absolute w-3.5 h-3.5 rounded-full border-2 shadow-[0_0_0_1.5px_rgba(9,11,9,0.85)] transition-transform cursor-grab active:cursor-grabbing ${
              isSelected
                ? 'border-[#A3E635] scale-125 ring-2 ring-[#A3E635]/40'
                : 'border-[#F3F6F1] hover:scale-125'
            }`}
          />
        );
      })}

      {/* Start / Center Anchor Handle */}
      <div
        role="slider"
        aria-label={gType === 'radial' ? 'Radial gradient center' : 'Gradient start anchor'}
        title={
          gType === 'radial'
            ? 'Drag radial center · Click to edit first stop'
            : 'Drag start anchor (hold Shift to snap 15°)'
        }
        onPointerDown={startAnchorDrag('start')}
        onDoubleClick={(e) => {
          e.stopPropagation();
          setSelectedStopId(stops[0].id);
          setPopoverOpen(true);
        }}
        style={{
          left: pStart.x - 9,
          top: pStart.y - 9,
          backgroundColor: stopColorToCss(stops[0].color, stops[0].opacity ?? 1),
        }}
        className="pointer-events-auto absolute w-[18px] h-[18px] rounded-full border-2 border-[#A3E635] shadow-[0_0_0_2px_rgba(9,11,9,0.85)] hover:scale-125 transition-transform cursor-grab active:cursor-grabbing"
      />

      {/* End / Radius Anchor Handle */}
      <div
        role="slider"
        aria-label={gType === 'radial' ? 'Radial gradient radius handle' : 'Gradient end anchor'}
        title={
          gType === 'radial'
            ? 'Drag to resize radial radius (hold Shift to snap angle)'
            : 'Drag end anchor (hold Shift to snap 15°)'
        }
        onPointerDown={startAnchorDrag('end')}
        onDoubleClick={(e) => {
          e.stopPropagation();
          setSelectedStopId(stops[stops.length - 1].id);
          setPopoverOpen(true);
        }}
        style={{
          left: pEnd.x - 9,
          top: pEnd.y - 9,
          backgroundColor: stopColorToCss(
            stops[stops.length - 1].color,
            stops[stops.length - 1].opacity ?? 1
          ),
        }}
        className="pointer-events-auto absolute w-[18px] h-[18px] rounded-full border-2 border-[#F3F6F1] shadow-[0_0_0_2px_rgba(9,11,9,0.85)] hover:scale-125 transition-transform cursor-grab active:cursor-grabbing"
      />

      {/* Live drag readout badge */}
      {liveBadge && (
        <div
          style={{
            left: (pStart.x + pEnd.x) / 2,
            top: (pStart.y + pEnd.y) / 2 - 28,
            transform: 'translateX(-50%)',
          }}
          className="pointer-events-none absolute px-1.5 py-0.5 rounded bg-[#090B09]/95 border border-[#84CC16] text-[10px] font-mono tabular-nums text-[#A3E635] shadow-lg whitespace-nowrap"
        >
          {liveBadge}
        </div>
      )}

      {/* Compact color/opacity popover when a stop is clicked */}
      {popoverOpen && selectedStop && selectedStopScreen && (
        <div
          style={{
            left: selectedStopScreen.x,
            top: selectedStopScreen.y + 16,
            transform: 'translateX(-50%)',
          }}
          onMouseDown={(e) => e.stopPropagation()}
          onPointerDown={(e) => e.stopPropagation()}
          className="pointer-events-auto absolute w-48 rounded-lg bg-[#111611]/98 border border-[#2D382B] shadow-2xl p-2 space-y-2 z-40"
        >
          <div className="flex items-center justify-between gap-2">
            <label className="flex items-center gap-1.5 cursor-pointer min-w-0">
              <input
                type="color"
                value={selectedStop.color}
                onChange={(e) => {
                  const next = updateGradientStop(latestGradRef.current, selectedStop.id, {
                    color: e.target.value,
                  });
                  latestGradRef.current = next;
                  onUpdateLive(next);
                }}
                onBlur={() => onCommit(latestGradRef.current)}
                className="w-5 h-5 rounded border border-white/20 bg-transparent p-0 cursor-pointer"
              />
              <span className="text-[10px] font-mono text-[#F3F6F1] uppercase">
                {selectedStop.color}
              </span>
            </label>
            <div className="flex items-center gap-1">
              <span className="text-[10px] font-mono tabular-nums text-[#7D8C7B]">
                {Math.round(selectedStop.offset * 100)}%
              </span>
              {stops.length > 2 && (
                <button
                  type="button"
                  onClick={() => {
                    const next = removeGradientStop(latestGradRef.current, selectedStop.id);
                    latestGradRef.current = next;
                    setPopoverOpen(false);
                    setSelectedStopId(null);
                    onCommit(next);
                  }}
                  title="Delete color stop"
                  className="p-1 rounded text-[#98A695] hover:text-red-400 hover:bg-red-500/10 cursor-pointer"
                >
                  <Trash2 className="w-3 h-3" />
                </button>
              )}
            </div>
          </div>
          <div>
            <div className="flex justify-between text-[9.5px] text-[#7D8C7B] mb-0.5">
              <span>Stop Opacity</span>
              <span className="font-mono tabular-nums">
                {Math.round((selectedStop.opacity ?? 1) * 100)}%
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={100}
              value={Math.round((selectedStop.opacity ?? 1) * 100)}
              onChange={(e) => {
                const next = updateGradientStop(latestGradRef.current, selectedStop.id, {
                  opacity: Number(e.target.value) / 100,
                });
                latestGradRef.current = next;
                onUpdateLive(next);
              }}
              onPointerUp={() => onCommit(latestGradRef.current)}
              className="studio-range"
            />
          </div>
        </div>
      )}

      {/* Compact inline toolbar matching OpacityFadeOverlay */}
      <div
        style={{
          left: toolbarLeft,
          top: toolbarTop,
          transform: 'translateX(-50%)',
        }}
        onMouseDown={(e) => e.stopPropagation()}
        onPointerDown={(e) => e.stopPropagation()}
        className="pointer-events-auto absolute inline-flex items-center gap-0.5 px-1 h-7 rounded-lg bg-[#131713]/95 border border-[#2D382B] shadow-xl text-[10px] text-[#CBD5C8] whitespace-nowrap"
      >
        <button
          type="button"
          onClick={() => onCommit(setGradientType(latestGradRef.current, 'linear'))}
          className={`h-5 px-2 rounded cursor-pointer font-medium ${
            gType === 'linear' ? 'bg-[#84CC16] text-[#0A0D07]' : 'hover:bg-[#1E251E]'
          }`}
        >
          Linear
        </button>
        <button
          type="button"
          onClick={() => onCommit(setGradientType(latestGradRef.current, 'radial'))}
          className={`h-5 px-2 rounded cursor-pointer font-medium ${
            gType === 'radial' ? 'bg-[#84CC16] text-[#0A0D07]' : 'hover:bg-[#1E251E]'
          }`}
        >
          Radial
        </button>
        <div className="w-px h-3.5 bg-[#242C24] mx-0.5" />
        <button
          type="button"
          onClick={handleAddMidStop}
          title="Add color stop"
          className="h-5 px-1.5 rounded hover:bg-[#1E251E] inline-flex items-center gap-0.5 cursor-pointer"
        >
          <Plus className="w-2.5 h-2.5" />
          Stop
        </button>
        <button
          type="button"
          onClick={() => onCommit(reverseGradientStops(latestGradRef.current))}
          title="Reverse stops"
          className="h-5 px-1.5 rounded hover:bg-[#1E251E] inline-flex items-center cursor-pointer"
        >
          <ArrowLeftRight className="w-2.5 h-2.5" />
        </button>
        <button
          type="button"
          onClick={() => onCommit(resetGradientAnchors(latestGradRef.current))}
          title="Reset gradient handles"
          className="h-5 px-1.5 rounded hover:bg-[#1E251E] inline-flex items-center cursor-pointer"
        >
          <RotateCcw className="w-2.5 h-2.5" />
        </button>
        <button
          type="button"
          onClick={onDone}
          className="h-5 px-2 ml-0.5 rounded bg-[#1E251E] hover:bg-[#2A332A] text-[#A3E635] inline-flex items-center gap-1 font-medium cursor-pointer"
        >
          <Check className="w-2.5 h-2.5" />
          Done
        </button>
      </div>
    </div>
  );
};
