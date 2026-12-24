import React from 'react';
import { Check, Eraser, Scissors, X } from 'lucide-react';
import type { AreaMaskDraft, MeasureLine } from '../lib/selectTools';

interface AreaMaskOverlayProps {
  draft: AreaMaskDraft;
  canvasWidth: number;
  canvasHeight: number;
  zoom: number;
  busy?: boolean;
  onFeatherChange: (feather: number) => void;
  onKeepInside: () => void;
  onEraseInside: () => void;
  onOpenRemoveBg?: () => void;
  onCancel: () => void;
}

export const AreaMaskOverlay: React.FC<AreaMaskOverlayProps> = ({
  draft,
  canvasWidth,
  canvasHeight,
  zoom,
  busy = false,
  onFeatherChange,
  onKeepInside,
  onEraseInside,
  onOpenRemoveBg,
  onCancel,
}) => {
  if (draft.points.length < 2) return null;

  const xs = draft.points.map((p) => p.x);
  const ys = draft.points.map((p) => p.y);
  const minX = Math.min(...xs);
  const maxX = Math.max(...xs);
  const minY = Math.min(...ys);
  const maxY = Math.max(...ys);
  const w = Math.max(1, maxX - minX);
  const h = Math.max(1, maxY - minY);

  const pathData = (() => {
    if (draft.kind === 'lasso') {
      return (
        draft.points
          .map((pt, i) => `${i === 0 ? 'M' : 'L'} ${pt.x * zoom} ${pt.y * zoom}`)
          .join(' ') + (draft.active ? '' : ' Z')
      );
    }
    return '';
  })();

  const readyToApply = !draft.active && (draft.kind === 'lasso' ? draft.points.length >= 3 : w >= 6 && h >= 6);

  const barLeft = Math.max(8, Math.min(canvasWidth * zoom - 340, (minX + maxX) * 0.5 * zoom - 165));
  const preferBelow = maxY * zoom + 56 < canvasHeight * zoom;
  const barTop = preferBelow
    ? maxY * zoom + 12
    : Math.max(8, minY * zoom - 48);

  return (
    <>
      <svg
        width={canvasWidth * zoom}
        height={canvasHeight * zoom}
        className="pointer-events-none absolute inset-0 z-30 overflow-visible"
      >
        <defs>
          <style>{`
            @keyframes rupaMarchingAnts {
              from { stroke-dashoffset: 0; }
              to { stroke-dashoffset: 16; }
            }
            @media (prefers-reduced-motion: reduce) {
              .rupa-ants { animation: none !important; }
            }
            .rupa-ants {
              animation: rupaMarchingAnts 0.7s linear infinite;
            }
          `}</style>
        </defs>

        {draft.kind === 'rect' && (
          <>
            <rect
              x={minX * zoom}
              y={minY * zoom}
              width={w * zoom}
              height={h * zoom}
              fill="rgba(132, 204, 22, 0.12)"
              stroke="rgba(0,0,0,0.65)"
              strokeWidth={1.5}
            />
            <rect
              x={minX * zoom}
              y={minY * zoom}
              width={w * zoom}
              height={h * zoom}
              fill="none"
              stroke="#A3E635"
              strokeWidth={1.5}
              strokeDasharray="6 4"
              className="rupa-ants"
            />
          </>
        )}

        {draft.kind === 'ellipse' && (
          <>
            <ellipse
              cx={((minX + maxX) / 2) * zoom}
              cy={((minY + maxY) / 2) * zoom}
              rx={(w / 2) * zoom}
              ry={(h / 2) * zoom}
              fill="rgba(132, 204, 22, 0.12)"
              stroke="rgba(0,0,0,0.65)"
              strokeWidth={1.5}
            />
            <ellipse
              cx={((minX + maxX) / 2) * zoom}
              cy={((minY + maxY) / 2) * zoom}
              rx={(w / 2) * zoom}
              ry={(h / 2) * zoom}
              fill="none"
              stroke="#A3E635"
              strokeWidth={1.5}
              strokeDasharray="6 4"
              className="rupa-ants"
            />
          </>
        )}

        {draft.kind === 'lasso' && pathData && (
          <>
            <path
              d={pathData}
              fill={draft.active ? 'rgba(132, 204, 22, 0.08)' : 'rgba(132, 204, 22, 0.14)'}
              stroke="rgba(0,0,0,0.65)"
              strokeWidth={1.5}
              strokeLinejoin="round"
            />
            <path
              d={pathData}
              fill="none"
              stroke="#A3E635"
              strokeWidth={1.5}
              strokeDasharray="6 4"
              strokeLinejoin="round"
              className="rupa-ants"
            />
          </>
        )}
      </svg>

      {readyToApply && (
        <div
          className="absolute z-40 flex items-center gap-1 p-1.5 rounded-xl bg-[#131713]/96 backdrop-blur-md border border-[#242C24] shadow-[0_14px_34px_rgba(0,0,0,0.75)]"
          style={{ left: barLeft, top: barTop }}
          onMouseDown={(e) => e.stopPropagation()}
        >
          <button
            type="button"
            disabled={busy}
            onClick={onKeepInside}
            className="h-7 px-2.5 rounded-lg bg-[#84CC16] hover:bg-[#A3E635] text-[#090B09] text-[11px] font-semibold inline-flex items-center gap-1 disabled:opacity-50 cursor-pointer whitespace-nowrap"
            title="Non-destructively keep only the area inside the selection"
          >
            <Check className="w-3 h-3" />
            Keep Inside
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={onEraseInside}
            className="h-7 px-2.5 rounded-lg bg-[#1A1F1A] hover:bg-[#242C24] border border-[#242C24] text-[#F3F6F1] text-[11px] font-medium inline-flex items-center gap-1 disabled:opacity-50 cursor-pointer whitespace-nowrap"
            title="Non-destructively erase the area inside the selection"
          >
            <Eraser className="w-3 h-3" />
            Erase
          </button>
          <div className="w-px h-4 bg-[#242C24] mx-0.5" />
          <label className="inline-flex items-center gap-1.5 px-1 text-[10px] text-[#98A695] whitespace-nowrap">
            <span>Feather</span>
            <input
              type="range"
              min={0}
              max={24}
              step={1}
              value={draft.feather}
              onChange={(e) => onFeatherChange(Number(e.target.value))}
              className="w-14 accent-[#84CC16] cursor-pointer"
            />
            <span className="font-mono tabular-nums text-[#A3E635] w-6 text-right">
              {Math.round(draft.feather)}
            </span>
          </label>
          {onOpenRemoveBg && (
            <button
              type="button"
              disabled={busy}
              onClick={onOpenRemoveBg}
              title="Open Remove Background Studio"
              aria-label="Open Remove Background Studio"
              className="w-7 h-7 rounded-lg bg-[#1A1F1A] hover:bg-[#242C24] border border-[#242C24] text-[#A3E635] flex items-center justify-center cursor-pointer"
            >
              <Scissors className="w-3.5 h-3.5" />
            </button>
          )}
          <button
            type="button"
            onClick={onCancel}
            title="Clear selection (Esc)"
            aria-label="Clear selection"
            className="w-7 h-7 rounded-lg hover:bg-[#2A1619] text-[#98A695] hover:text-[#FCA5A5] flex items-center justify-center cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}
    </>
  );
};

interface AltMeasureOverlayProps {
  lines: MeasureLine[];
  canvasWidth: number;
  canvasHeight: number;
  zoom: number;
}

export const AltMeasureOverlay: React.FC<AltMeasureOverlayProps> = ({
  lines,
  canvasWidth,
  canvasHeight,
  zoom,
}) => {
  if (lines.length === 0) return null;

  return (
    <svg
      width={canvasWidth * zoom}
      height={canvasHeight * zoom}
      className="pointer-events-none absolute inset-0 z-30 overflow-visible"
    >
      {lines.map((line, i) => {
        const x1 = line.x1 * zoom;
        const y1 = line.y1 * zoom;
        const x2 = line.x2 * zoom;
        const y2 = line.y2 * zoom;
        const mx = (x1 + x2) / 2;
        const my = (y1 + y2) / 2;
        const cap = 4;
        return (
          <g key={i}>
            <line
              x1={x1}
              y1={y1}
              x2={x2}
              y2={y2}
              stroke="#A3E635"
              strokeWidth={1.25}
            />
            {line.orientation === 'h' ? (
              <>
                <line x1={x1} y1={y1 - cap} x2={x1} y2={y1 + cap} stroke="#A3E635" strokeWidth={1.25} />
                <line x1={x2} y1={y2 - cap} x2={x2} y2={y2 + cap} stroke="#A3E635" strokeWidth={1.25} />
              </>
            ) : (
              <>
                <line x1={x1 - cap} y1={y1} x2={x1 + cap} y2={y1} stroke="#A3E635" strokeWidth={1.25} />
                <line x1={x2 - cap} y1={y2} x2={x2 + cap} y2={y2} stroke="#A3E635" strokeWidth={1.25} />
              </>
            )}
            <rect
              x={mx - 22}
              y={my - 9}
              width={44}
              height={18}
              rx={4}
              fill="#090B09"
              stroke="#84CC16"
              strokeWidth={1}
            />
            <text
              x={mx}
              y={my + 3.5}
              textAnchor="middle"
              fill="#A3E635"
              fontSize={9.5}
              fontFamily="JetBrains Mono, monospace"
              fontWeight={600}
            >
              {line.label}
            </text>
          </g>
        );
      })}
    </svg>
  );
};
