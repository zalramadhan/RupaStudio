import React, { useMemo, useRef, useState } from 'react';
import { FlipVertical2, RotateCcw } from 'lucide-react';
import type { TextLayer } from '../types/editor';
import { computeCurvedTextGeometry } from '../lib/curvedText';

interface CurvedTextArcOverlayProps {
  layer: TextLayer;
  zoom: number;
  onUpdateLive: (id: string, patch: Partial<TextLayer>) => void;
  onCommit: (id: string, patch: Partial<TextLayer>) => void;
}

type DragKind = 'radius' | 'offset';

export const CurvedTextArcOverlay: React.FC<CurvedTextArcOverlayProps> = ({
  layer,
  zoom,
  onUpdateLive,
  onCommit,
}) => {
  const dragRef = useRef<{
    kind: DragKind;
    startClientX: number;
    startClientY: number;
    startRadius: number;
    startAngle: number;
    startOffset: number;
    cxScreen: number;
    cyScreen: number;
  } | null>(null);
  const [liveBadge, setLiveBadge] = useState<string | null>(null);

  const geom = useMemo(() => computeCurvedTextGeometry(layer, layer.height), [layer]);
  if (!geom) return null;

  const deg = layer.rotation || 0;
  const radRot = (deg * Math.PI) / 180;
  const cosR = Math.cos(radRot);
  const sinR = Math.sin(radRot);

  const toCanvas = (lx: number, ly: number) => ({
    x: layer.x + lx * cosR - ly * sinR,
    y: layer.y + lx * sinR + ly * cosR,
  });

  // Compute screen coordinates for SVG arc guide
  const centerCanvas = toCanvas(geom.cx, geom.cy);
  const cxS = centerCanvas.x * zoom;
  const cyS = centerCanvas.y * zoom;
  const rS = geom.radius * zoom;

  const fullCircle = Math.abs(layer.curveAngle ?? 0) >= 340 || geom.effectiveArcRad >= Math.PI * 1.92;
  const startTheta = geom.guideStartTheta + radRot;
  const endTheta = geom.guideEndTheta + radRot;
  const arcSpan = Math.max(0.01, geom.guideEndTheta - geom.guideStartTheta);
  const largeArcFlag = arcSpan > Math.PI ? 1 : 0;

  const x1 = cxS + Math.cos(startTheta) * rS;
  const y1 = cyS + Math.sin(startTheta) * rS;
  const x2 = cxS + Math.cos(endTheta) * rS;
  const y2 = cyS + Math.sin(endTheta) * rS;

  // Handle 1: Center Arc Bend / Radius Handle (at centerTheta)
  const midTheta = geom.centerTheta + radRot;
  const bendHx = cxS + Math.cos(midTheta) * rS;
  const bendHy = cyS + Math.sin(midTheta) * rS;

  // Handle 2: Start Offset Slide Handle (positioned at start edge of text on arc)
  const offsetTheta = (geom.clockwise
    ? geom.centerTheta - geom.effectiveArcRad / 2
    : geom.centerTheta + geom.effectiveArcRad / 2) + radRot;
  const offHx = cxS + Math.cos(offsetTheta) * rS;
  const offHy = cyS + Math.sin(offsetTheta) * rS;

  const startDrag = (kind: DragKind) => (e: React.PointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    const target = e.currentTarget;
    target.setPointerCapture?.(e.pointerId);

    const startClientX = e.clientX;
    const startClientY = e.clientY;
    const startRadius = geom.radius;
    const startAngle = layer.curveAngle ?? 0;
    const startOffset = layer.curveOffset ?? 0;
    dragRef.current = {
      kind,
      startClientX,
      startClientY,
      startRadius,
      startAngle,
      startOffset,
      cxScreen: cxS,
      cyScreen: cyS,
    };

    const onMove = (ev: PointerEvent) => {
      const d = dragRef.current;
      if (!d) return;
      const dx = (ev.clientX - d.startClientX) / Math.max(0.05, zoom);
      const dy = (ev.clientY - d.startClientY) / Math.max(0.05, zoom);

      if (d.kind === 'radius') {
        // Project vertical drag along handle normal to adjust curve radius intuitively
        const normalX = Math.cos(midTheta);
        const normalY = Math.sin(midTheta);
        const deltaAlong = dx * normalX + dy * normalY;
        const nextR = Math.round(Math.max(layer.fontSize * 0.9, Math.min(1200, d.startRadius + deltaAlong)));
        setLiveBadge(`R ${nextR}px`);
        onUpdateLive(layer.id, { curveRadius: nextR });
      } else {
        // Project drag along tangent vector to slide text smoothly along arc
        const tanX = -Math.sin(offsetTheta);
        const tanY = Math.cos(offsetTheta);
        const arcMovePx = dx * tanX + dy * tanY;
        const arcMoveDeg = (arcMovePx / Math.max(30, geom.radius)) * (180 / Math.PI);
        const deltaPct = (arcMoveDeg / 180) * 100;
        const nextOffset = Math.max(-100, Math.min(100, Math.round(d.startOffset + deltaPct)));
        setLiveBadge(`Offset ${nextOffset > 0 ? `+${nextOffset}` : nextOffset}%`);
        onUpdateLive(layer.id, { curveOffset: nextOffset });
      }
    };

    const onUp = (ev: PointerEvent) => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      const d = dragRef.current;
      dragRef.current = null;
      setLiveBadge(null);
      if (!d) return;
      const dx = (ev.clientX - d.startClientX) / Math.max(0.05, zoom);
      const dy = (ev.clientY - d.startClientY) / Math.max(0.05, zoom);
      if (d.kind === 'radius') {
        const normalX = Math.cos(midTheta);
        const normalY = Math.sin(midTheta);
        const nextR = Math.round(
          Math.max(layer.fontSize * 0.9, Math.min(1200, d.startRadius + dx * normalX + dy * normalY))
        );
        onCommit(layer.id, { curveRadius: nextR });
      } else {
        const tanX = -Math.sin(offsetTheta);
        const tanY = Math.cos(offsetTheta);
        const arcMovePx = dx * tanX + dy * tanY;
        const arcMoveDeg = (arcMovePx / Math.max(30, geom.radius)) * (180 / Math.PI);
        const nextOffset = Math.max(
          -100,
          Math.min(100, Math.round(d.startOffset + (arcMoveDeg / 180) * 100))
        );
        onCommit(layer.id, { curveOffset: nextOffset });
      }
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  };

  return (
    <div className="pointer-events-none absolute inset-0 z-25 overflow-visible">
      <svg className="overflow-visible absolute inset-0 w-full h-full">
        {/* Dashed Illustrator-style path arc */}
        {fullCircle ? (
          <circle
            cx={cxS}
            cy={cyS}
            r={rS}
            fill="none"
            stroke="#A3E635"
            strokeOpacity={0.7}
            strokeWidth={1.25}
            strokeDasharray="5 4"
          />
        ) : (
          <path
            d={`M ${x1} ${y1} A ${rS} ${rS} 0 ${largeArcFlag} 1 ${x2} ${y2}`}
            fill="none"
            stroke="#A3E635"
            strokeOpacity={0.75}
            strokeWidth={1.25}
            strokeDasharray="5 4"
          />
        )}
        {/* Subtle tether from center to bend handle */}
        <line
          x1={cxS}
          y1={cyS}
          x2={bendHx}
          y2={bendHy}
          stroke="#84CC16"
          strokeOpacity={0.3}
          strokeWidth={1}
          strokeDasharray="3 3"
        />
        <circle cx={cxS} cy={cyS} r={2.5} fill="#84CC16" fillOpacity={0.65} />
      </svg>

      {/* Center Bend / Radius Handle */}
      <div
        role="slider"
        aria-label="Drag to adjust curve radius"
        title="Drag to adjust curve radius"
        onPointerDown={startDrag('radius')}
        style={{ left: bendHx - 7, top: bendHy - 7 }}
        className="pointer-events-auto absolute w-3.5 h-3.5 rounded-full bg-[#090B09] border-2 border-[#A3E635] shadow-[0_0_0_2px_rgba(0,0,0,0.65)] hover:scale-125 hover:bg-[#84CC16] transition-transform cursor-ns-resize"
      />

      {/* Start Offset Handle (slide text along arc) */}
      <div
        role="slider"
        aria-label="Drag to slide text along arc"
        title="Drag along curve to shift text position"
        onPointerDown={startDrag('offset')}
        style={{ left: offHx - 6, top: offHy - 6 }}
        className="pointer-events-auto absolute w-3 h-3 rotate-45 rounded-[2px] bg-[#A3E635] border border-[#090B09] shadow-[0_0_0_1.5px_rgba(0,0,0,0.65)] hover:scale-125 transition-transform cursor-grab active:cursor-grabbing"
      />

      {/* Quick Inline Flip / Reset Control near Bend Handle */}
      <div
        style={{
          left: bendHx,
          top: bendHy - 34,
          transform: 'translateX(-50%)',
        }}
        onMouseDown={(e) => e.stopPropagation()}
        className="pointer-events-auto absolute inline-flex items-center gap-0.5 px-1 h-6 rounded-md bg-[#131713]/95 border border-[#2D382B] shadow-lg text-[10px] text-[#CBD5C8]"
      >
        {liveBadge ? (
          <span className="px-1 font-mono tabular-nums text-[#A3E635] whitespace-nowrap">
            {liveBadge}
          </span>
        ) : (
          <>
            <button
              type="button"
              onClick={() => onCommit(layer.id, { curveFlip: !layer.curveFlip })}
              title="Flip text to inside/outside of curve"
              className={`h-4 px-1.5 rounded inline-flex items-center gap-1 cursor-pointer whitespace-nowrap ${
                layer.curveFlip
                  ? 'bg-[#84CC16]/25 text-[#A3E635]'
                  : 'hover:bg-[#1E251E] hover:text-[#F3F6F1]'
              }`}
            >
              <FlipVertical2 className="w-2.5 h-2.5" />
              Flip
            </button>
            {(geom.hasManualRadius || Math.abs(layer.curveOffset ?? 0) > 0 || layer.curveFlip) && (
              <button
                type="button"
                onClick={() =>
                  onCommit(layer.id, { curveRadius: undefined, curveOffset: 0, curveFlip: false })
                }
                title="Reset arc radius, offset & flip"
                className="w-4 h-4 rounded hover:bg-[#1E251E] hover:text-[#A3E635] flex items-center justify-center cursor-pointer"
              >
                <RotateCcw className="w-2.5 h-2.5" />
              </button>
            )}
          </>
        )}
      </div>
    </div>
  );
};
