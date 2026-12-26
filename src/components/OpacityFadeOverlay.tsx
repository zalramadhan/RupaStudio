import React, { useRef, useState } from 'react';
import { ArrowLeftRight, Check, RotateCcw } from 'lucide-react';
import type { CanvasLayer, PhotoOpacityFadeConfig } from '../types/editor';
import { DEFAULT_OPACITY_FADE, normalizeOpacityFade } from '../lib/photoGradients';

interface OpacityFadeOverlayProps {
  layer: CanvasLayer;
  zoom: number;
  onUpdateLive: (id: string, patch: Partial<CanvasLayer>) => void;
  onCommit: (id: string, patch: Partial<CanvasLayer>) => void;
  onDone: () => void;
}

type AnchorKind = 'start' | 'end';

export const OpacityFadeOverlay: React.FC<OpacityFadeOverlayProps> = ({
  layer,
  zoom,
  onUpdateLive,
  onCommit,
  onDone,
}) => {
  const fade = normalizeOpacityFade(layer.opacityFade);
  const draggingRef = useRef<AnchorKind | null>(null);
  const [liveBadge, setLiveBadge] = useState<string | null>(null);

  const deg = layer.rotation || 0;
  const rad = (deg * Math.PI) / 180;
  const cosR = Math.cos(rad);
  const sinR = Math.sin(rad);

  const toScreen = (nx: number, ny: number) => {
    const lx = nx * layer.width;
    const ly = ny * layer.height;
    return {
      x: (layer.x + lx * cosR - ly * sinR) * zoom,
      y: (layer.y + lx * sinR + ly * cosR) * zoom,
    };
  };

  const pStart = toScreen(fade.startX, fade.startY);
  const pEnd = toScreen(fade.endX, fade.endY);
  const radialDistPx = Math.hypot(pEnd.x - pStart.x, pEnd.y - pStart.y);

  const startDrag = (kind: AnchorKind) => (e: React.PointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    draggingRef.current = kind;
    e.currentTarget.setPointerCapture?.(e.pointerId);

    const parent = e.currentTarget.parentElement;
    const rect = parent?.getBoundingClientRect();
    if (!rect) return;

    const pointerToNorm = (clientX: number, clientY: number) => {
      const px = (clientX - rect.left) / Math.max(0.05, zoom);
      const py = (clientY - rect.top) / Math.max(0.05, zoom);
      const dx = px - layer.x;
      const dy = py - layer.y;
      const lx = dx * cosR + dy * sinR;
      const ly = -dx * sinR + dy * cosR;
      return {
        nx: Math.max(0, Math.min(1, Math.round((lx / Math.max(1, layer.width)) * 1000) / 1000)),
        ny: Math.max(0, Math.min(1, Math.round((ly / Math.max(1, layer.height)) * 1000) / 1000)),
      };
    };

    const buildNext = (clientX: number, clientY: number): PhotoOpacityFadeConfig => {
      const { nx, ny } = pointerToNorm(clientX, clientY);
      const next: PhotoOpacityFadeConfig =
        kind === 'start'
          ? { ...fade, enabled: true, startX: nx, startY: ny }
          : { ...fade, enabled: true, endX: nx, endY: ny };
      if (next.mode === 'radial') {
        const rPct = Math.round(Math.hypot(next.endX - next.startX, next.endY - next.startY) * 100);
        setLiveBadge(`Radius ${rPct}%`);
      } else {
        const ang = Math.round(
          ((Math.atan2(next.endY - next.startY, next.endX - next.startX) * 180) / Math.PI + 450) %
            360
        );
        setLiveBadge(`${ang}°`);
      }
      return next;
    };

    const onMove = (ev: PointerEvent) => {
      if (!draggingRef.current) return;
      onUpdateLive(layer.id, { opacityFade: buildNext(ev.clientX, ev.clientY) });
    };

    const onUp = (ev: PointerEvent) => {
      draggingRef.current = null;
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      const next = buildNext(ev.clientX, ev.clientY);
      setLiveBadge(null);
      onCommit(layer.id, { opacityFade: next });
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  };

  return (
    <div className="pointer-events-none absolute inset-0 z-25 overflow-visible">
      <svg className="pointer-events-none overflow-visible absolute inset-0 w-full h-full">
        {fade.mode === 'radial' && (
          <circle
            cx={pStart.x}
            cy={pStart.y}
            r={Math.max(4, radialDistPx)}
            fill="none"
            stroke="#A3E635"
            strokeOpacity={0.55}
            strokeWidth={1.2}
            strokeDasharray="5 4"
          />
        )}
        <line
          x1={pStart.x}
          y1={pStart.y}
          x2={pEnd.x}
          y2={pEnd.y}
          stroke="#090B09"
          strokeOpacity={0.65}
          strokeWidth={3}
        />
        <line
          x1={pStart.x}
          y1={pStart.y}
          x2={pEnd.x}
          y2={pEnd.y}
          stroke="#A3E635"
          strokeWidth={1.5}
          strokeDasharray="5 4"
        />
      </svg>

      {/* Solid (100% opaque) Anchor Handle */}
      <div
        role="slider"
        aria-label={fade.invert ? 'Transparent start anchor' : 'Opaque start anchor'}
        title={fade.invert ? 'Drag transparent center/start' : 'Drag solid (100% opaque) point'}
        onPointerDown={startDrag('start')}
        style={{ left: pStart.x - 8, top: pStart.y - 8 }}
        className={`pointer-events-auto absolute w-4 h-4 rounded-full border-2 shadow-[0_0_0_2px_rgba(9,11,9,0.75)] hover:scale-125 transition-transform cursor-grab active:cursor-grabbing ${
          fade.invert
            ? 'bg-[#090B09] border-[#F3F6F1]'
            : 'bg-[#A3E635] border-[#090B09]'
        }`}
      />

      {/* Fade (0% transparent) Anchor Handle */}
      <div
        role="slider"
        aria-label={fade.invert ? 'Opaque end anchor' : 'Transparent end anchor'}
        title={fade.invert ? 'Drag opaque outer/end' : 'Drag fade (0% transparent) point'}
        onPointerDown={startDrag('end')}
        style={{ left: pEnd.x - 8, top: pEnd.y - 8 }}
        className={`pointer-events-auto absolute w-4 h-4 rounded-full border-2 shadow-[0_0_0_2px_rgba(9,11,9,0.75)] hover:scale-125 transition-transform cursor-grab active:cursor-grabbing ${
          fade.invert
            ? 'bg-[#A3E635] border-[#090B09]'
            : 'bg-[#090B09] border-[#F3F6F1]'
        }`}
      />

      {/* Live drag readout */}
      {liveBadge && (
        <div
          style={{ left: (pStart.x + pEnd.x) / 2, top: (pStart.y + pEnd.y) / 2 - 26, transform: 'translateX(-50%)' }}
          className="pointer-events-none absolute px-1.5 py-0.5 rounded bg-[#090B09]/95 border border-[#84CC16] text-[10px] font-mono tabular-nums text-[#A3E635] shadow-lg whitespace-nowrap"
        >
          {liveBadge}
        </div>
      )}

      {/* Compact inline toolbar above top edge of photo */}
      <div
        style={{
          left: (layer.x + layer.width / 2) * zoom,
          top: Math.max(8, layer.y * zoom - 38),
          transform: 'translateX(-50%)',
        }}
        onMouseDown={(e) => e.stopPropagation()}
        className="pointer-events-auto absolute inline-flex items-center gap-0.5 px-1 h-7 rounded-lg bg-[#131713]/95 border border-[#2D382B] shadow-xl text-[10px] text-[#CBD5C8]"
      >
        <button
          type="button"
          onClick={() =>
            onCommit(layer.id, {
              opacityFade: { ...fade, enabled: true, mode: 'linear' },
            })
          }
          className={`h-5 px-2 rounded cursor-pointer font-medium ${
            fade.mode === 'linear' ? 'bg-[#84CC16] text-[#0A0D07]' : 'hover:bg-[#1E251E]'
          }`}
        >
          Linear
        </button>
        <button
          type="button"
          onClick={() =>
            onCommit(layer.id, {
              opacityFade: { ...fade, enabled: true, mode: 'radial', startX: 0.5, startY: 0.5, endX: 0.5, endY: 0.04 },
            })
          }
          className={`h-5 px-2 rounded cursor-pointer font-medium ${
            fade.mode === 'radial' ? 'bg-[#84CC16] text-[#0A0D07]' : 'hover:bg-[#1E251E]'
          }`}
        >
          Radial
        </button>
        <div className="w-px h-3.5 bg-[#242C24] mx-0.5" />
        <button
          type="button"
          onClick={() =>
            onCommit(layer.id, {
              opacityFade: { ...fade, enabled: true, invert: !fade.invert },
            })
          }
          title="Invert fade direction"
          className="h-5 px-1.5 rounded hover:bg-[#1E251E] inline-flex items-center gap-1 cursor-pointer"
        >
          <ArrowLeftRight className="w-2.5 h-2.5" />
        </button>
        <button
          type="button"
          onClick={() =>
            onCommit(layer.id, {
              opacityFade: { ...DEFAULT_OPACITY_FADE, enabled: true },
            })
          }
          title="Reset fade handles"
          className="h-5 px-1.5 rounded hover:bg-[#1E251E] inline-flex items-center gap-1 cursor-pointer"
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
