import React from 'react';
import type { ClipMaskTargetLayer } from '../lib/clippingMask';
import { radialShapeToSvgPathD, resolveRadialShapeConfig } from '../lib/radialShape';

interface ClipMaskGuideOverlayProps {
  mask: ClipMaskTargetLayer;
  zoom: number;
  editingInside?: boolean;
}

/**
 * Renders a subtle Illustrator-style dashed lime outline around the stationary mask frame
 * while the user repositions or resizes a clipped photo inside it.
 */
export const ClipMaskGuideOverlay: React.FC<ClipMaskGuideOverlayProps> = ({
  mask,
  zoom,
  editingInside = false,
}) => {
  const left = mask.x * zoom;
  const top = mask.y * zoom;
  const w = Math.max(1, mask.width * zoom);
  const h = Math.max(1, mask.height * zoom);
  const rot = mask.rotation || 0;

  let shapeSvg: React.ReactNode = null;
  if (mask.type === 'circle') {
    shapeSvg = (
      <ellipse
        cx={w / 2}
        cy={h / 2}
        rx={w / 2}
        ry={h / 2}
        fill="none"
        stroke="#A3E635"
        strokeWidth={editingInside ? 1.6 : 1.3}
        strokeDasharray="5 4"
        strokeOpacity={editingInside ? 0.95 : 0.85}
      />
    );
  } else if (mask.type === 'star' || mask.type === 'badge') {
    const cfg = resolveRadialShapeConfig({ ...mask, width: w, height: h, cornerRadius: (mask.cornerRadius || 0) * zoom });
    shapeSvg = (
      <path
        d={radialShapeToSvgPathD(cfg)}
        fill="none"
        stroke="#A3E635"
        strokeWidth={editingInside ? 1.6 : 1.3}
        strokeDasharray="5 4"
        strokeOpacity={editingInside ? 0.95 : 0.85}
      />
    );
  } else {
    const rx = mask.type === 'rect' ? Math.max(0, (mask.cornerRadius || 0) * zoom) : 0;
    shapeSvg = (
      <rect
        x={0}
        y={0}
        width={w}
        height={h}
        rx={rx}
        ry={rx}
        fill="none"
        stroke="#A3E635"
        strokeWidth={editingInside ? 1.5 : 1.2}
        strokeDasharray="5 4"
        strokeOpacity={editingInside ? 0.95 : 0.75}
      />
    );
  }

  return (
    <div
      style={{
        left,
        top,
        width: w,
        height: h,
        transform: rot ? `rotate(${rot}deg)` : undefined,
        transformOrigin: 'top left',
      }}
      className="pointer-events-none absolute z-20 overflow-visible"
    >
      <svg className="overflow-visible w-full h-full">{shapeSvg}</svg>
      <span
        style={{ top: -20, left: 0 }}
        className={`absolute px-1.5 py-0.5 rounded bg-[#090B09]/95 border text-[9.5px] font-medium whitespace-nowrap shadow ${
          editingInside
            ? 'border-[#A3E635] text-[#A3E635]'
            : 'border-[#84CC16]/60 text-[#A3E635]'
        }`}
      >
        {editingInside
          ? 'Editing photo inside mask · Esc to exit'
          : `Mask · ${mask.name || mask.type}`}
      </span>
    </div>
  );
};
