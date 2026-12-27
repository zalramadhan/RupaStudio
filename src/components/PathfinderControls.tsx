import React from 'react';
import { PATHFINDER_OPS, type PathfinderOperation } from '../lib/pathfinder';

interface PathfinderControlsProps {
  selectedCount: number;
  variant: 'grid' | 'toolbar';
  onOp: (op: PathfinderOperation) => void;
}

const CUT_BG_GRID = '#090B09';
const CUT_BG_TOOLBAR = '#131713';

function PathfinderIcon({ op, cutBg }: { op: PathfinderOperation; cutBg: string }) {
  return (
    <svg viewBox="0 0 24 24" className="w-4 h-4 shrink-0" aria-hidden="true">
      {op === 'unite' && (
        <>
          <rect x="3" y="3" width="11" height="11" rx="1.5" fill="currentColor" opacity="0.92" />
          <rect x="10" y="10" width="11" height="11" rx="1.5" fill="currentColor" opacity="0.92" />
        </>
      )}
      {op === 'subtract' && (
        <>
          <rect x="3" y="3" width="11" height="11" rx="1.5" fill="currentColor" />
          <rect
            x="10"
            y="10"
            width="11"
            height="11"
            rx="1.5"
            fill={cutBg}
            stroke="currentColor"
            strokeWidth="1.5"
            strokeDasharray="2 1.5"
          />
        </>
      )}
      {op === 'intersect' && (
        <>
          <rect x="3" y="3" width="11" height="11" rx="1.5" fill="none" stroke="currentColor" strokeWidth="1.4" opacity="0.55" />
          <rect x="10" y="10" width="11" height="11" rx="1.5" fill="none" stroke="currentColor" strokeWidth="1.4" opacity="0.55" />
          <rect x="10" y="10" width="4" height="4" rx="0.5" fill="currentColor" />
        </>
      )}
      {op === 'exclude' && (
        <>
          <rect x="3" y="3" width="11" height="11" rx="1.5" fill="currentColor" opacity="0.88" />
          <rect x="10" y="10" width="11" height="11" rx="1.5" fill="currentColor" opacity="0.88" />
          <rect x="10" y="10" width="4" height="4" fill={cutBg} />
        </>
      )}
      {op === 'minus-back' && (
        <>
          <rect
            x="3"
            y="3"
            width="11"
            height="11"
            rx="1.5"
            fill={cutBg}
            stroke="currentColor"
            strokeWidth="1.5"
            strokeDasharray="2 1.5"
          />
          <rect x="10" y="10" width="11" height="11" rx="1.5" fill="currentColor" />
        </>
      )}
      {op === 'divide' && (
        <>
          <rect x="3" y="3" width="11" height="11" rx="1.5" fill="currentColor" opacity="0.45" stroke="currentColor" strokeWidth="1.3" />
          <rect x="10" y="10" width="11" height="11" rx="1.5" fill="currentColor" opacity="0.45" stroke="currentColor" strokeWidth="1.3" />
          <rect x="10" y="10" width="4" height="4" fill={cutBg} stroke="currentColor" strokeWidth="1.3" />
          <line x1="10" y1="3" x2="10" y2="21" stroke="currentColor" strokeWidth="1" opacity="0.35" strokeDasharray="1.5 1.5" />
          <line x1="3" y1="10" x2="21" y2="10" stroke="currentColor" strokeWidth="1" opacity="0.35" strokeDasharray="1.5 1.5" />
        </>
      )}
    </svg>
  );
}

export const PathfinderControls: React.FC<PathfinderControlsProps> = ({
  selectedCount,
  variant,
  onOp,
}) => {
  if (variant === 'toolbar') {
    return (
      <div
        role="toolbar"
        aria-label="Pathfinder boolean operations"
        className="flex items-center gap-1 px-2 py-1.5 rounded-xl bg-[#131713]/95 border border-[#313B31] shadow-2xl backdrop-blur-md max-w-full overflow-x-auto no-scrollbar-x"
      >
        <span className="text-[10px] font-medium text-[#98A695] whitespace-nowrap shrink-0 pl-1 pr-1.5 border-r border-[#242C24]">
          Pathfinder
        </span>
        {PATHFINDER_OPS.map((op) => (
          <button
            key={op.id}
            type="button"
            onClick={() => onOp(op.id)}
            title={op.title}
            aria-label={`Pathfinder ${op.label}`}
            className="h-8 px-2 rounded-lg text-[#CBD5C8] hover:text-[#A3E635] hover:bg-[#84CC16]/12 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#84CC16] inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors duration-150 cursor-pointer"
          >
            <PathfinderIcon op={op.id} cutBg={CUT_BG_TOOLBAR} />
            <span className="text-[11px] font-medium hidden sm:inline">{op.shortLabel}</span>
          </button>
        ))}
        <span className="text-[10px] font-mono tabular-nums text-[#637061] whitespace-nowrap shrink-0 pl-1.5 pr-1 border-l border-[#242C24] hidden md:inline">
          {selectedCount}
        </span>
      </div>
    );
  }

  return (
    <div className="rounded-lg bg-[#090B09] border border-[#242C24] p-2.5 space-y-2">
      <div className="flex items-center justify-between gap-2">
        <span className="text-[11px] font-medium text-[#F3F6F1]">Pathfinder</span>
        <span className="text-[10px] font-mono tabular-nums text-[#637061]">
          {selectedCount} shapes
        </span>
      </div>
      <div className="grid grid-cols-3 gap-1.5">
        {PATHFINDER_OPS.map((op) => (
          <button
            key={op.id}
            type="button"
            onClick={() => onOp(op.id)}
            title={op.title}
            aria-label={`Pathfinder ${op.label}`}
            className="h-12 rounded-md bg-[#131713] border border-[#242C24] hover:border-[#84CC16]/70 hover:text-[#A3E635] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#84CC16] text-[#CBD5C8] flex flex-col items-center justify-center gap-1 transition-colors duration-150 cursor-pointer"
          >
            <PathfinderIcon op={op.id} cutBg={CUT_BG_GRID} />
            <span className="text-[9.5px] font-medium leading-none whitespace-nowrap">
              {op.shortLabel}
            </span>
          </button>
        ))}
      </div>
    </div>
  );
};
