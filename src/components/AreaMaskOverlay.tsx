import React from 'react';
import type { MeasureLine } from '../lib/selectTools';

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
