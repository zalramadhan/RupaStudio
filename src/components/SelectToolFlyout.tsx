import React, { useEffect, useRef } from 'react';
import {
  BoxSelect,
  Circle,
  Lasso,
  MousePointer2,
  Scan,
  Type,
  Palette,
  Layers,
  CheckSquare,
  XCircle,
  Repeat2,
} from 'lucide-react';
import type { AutoSelectMode, SelectSubTool } from '../lib/selectTools';

interface SelectToolFlyoutProps {
  open: boolean;
  onClose: () => void;
  subTool: SelectSubTool;
  onSubToolChange: (tool: SelectSubTool) => void;
  autoSelect: boolean;
  onAutoSelectChange: (enabled: boolean) => void;
  autoSelectMode: AutoSelectMode;
  onAutoSelectModeChange: (mode: AutoSelectMode) => void;
  showTransformControls: boolean;
  onShowTransformControlsChange: (show: boolean) => void;
  hasSelection: boolean;
  canSelectSameFill: boolean;
  canSelectSameFont: boolean;
  onSelectAll: () => void;
  onDeselect: () => void;
  onInvertSelection: () => void;
  onSelectSameType: () => void;
  onSelectSameFill: () => void;
  onSelectSameFont: () => void;
}

const SUB_TOOLS: Array<{
  id: SelectSubTool;
  label: string;
  hint: string;
  Icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'move', label: 'Move', hint: 'V', Icon: MousePointer2 },
  { id: 'mask-rect', label: 'Rect Mask', hint: 'Photo', Icon: BoxSelect },
  { id: 'mask-ellipse', label: 'Ellipse', hint: 'Photo', Icon: Circle },
  { id: 'mask-lasso', label: 'Lasso', hint: 'Free', Icon: Lasso },
];

export const SelectToolFlyout: React.FC<SelectToolFlyoutProps> = ({
  open,
  onClose,
  subTool,
  onSubToolChange,
  autoSelect,
  onAutoSelectChange,
  autoSelectMode,
  onAutoSelectModeChange,
  showTransformControls,
  onShowTransformControlsChange,
  hasSelection,
  canSelectSameFill,
  canSelectSameFont,
  onSelectAll,
  onDeselect,
  onInvertSelection,
  onSelectSameType,
  onSelectSameFill,
  onSelectSameFont,
}) => {
  const ref = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: PointerEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        const target = e.target as HTMLElement | null;
        if (target?.closest('[data-select-flyout-trigger="true"]')) return;
        onClose();
      }
    };
    window.addEventListener('pointerdown', onPointerDown);
    return () => window.removeEventListener('pointerdown', onPointerDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      ref={ref}
      role="menu"
      aria-label="Select tool options"
      className="absolute bottom-11 left-0 z-30 w-[268px] rounded-xl bg-[#131713]/96 backdrop-blur-md border border-[#242C24] shadow-[0_20px_48px_rgba(0,0,0,0.75)] p-3 space-y-3"
    >
      {/* Mode Grid */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between text-[10.5px] font-medium text-[#98A695]">
          <span>Select Mode</span>
          <span className="font-mono text-[10px] text-[#637061]">V</span>
        </div>
        <div className="grid grid-cols-2 gap-1.5">
          {SUB_TOOLS.map(({ id, label, hint, Icon }) => {
            const active = subTool === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => {
                  onSubToolChange(id);
                  if (id !== 'move') onClose();
                }}
                className={`h-8 px-2 rounded-lg border text-[11px] font-medium flex items-center justify-between gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
                  active
                    ? 'border-[#84CC16] bg-[#84CC16]/15 text-[#A3E635]'
                    : 'border-[#242C24] bg-[#090B09] text-[#CBD5C8] hover:border-[#313B31] hover:text-[#F3F6F1]'
                }`}
              >
                <span className="inline-flex items-center gap-1.5 min-w-0 truncate">
                  <Icon className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate">{label}</span>
                </span>
                <span className="text-[9.5px] font-mono text-[#637061] shrink-0">
                  {hint}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Photoshop Move Options */}
      <div className="border-t border-[#242C24] pt-2.5 space-y-2">
        <div className="text-[10.5px] font-medium text-[#98A695]">Move Options</div>

        <div className="flex items-center justify-between gap-2">
          <label className="inline-flex items-center gap-2 text-[11px] text-[#CBD5C8] cursor-pointer select-none">
            <input
              type="checkbox"
              checked={autoSelect}
              onChange={(e) => onAutoSelectChange(e.target.checked)}
              className="accent-[#84CC16] rounded cursor-pointer"
            />
            <span>Auto-Select</span>
          </label>
          <div className="inline-flex rounded-md bg-[#090B09] border border-[#242C24] p-0.5">
            {(['layer', 'group'] as const).map((m) => (
              <button
                key={m}
                type="button"
                disabled={!autoSelect}
                onClick={() => onAutoSelectModeChange(m)}
                className={`px-2 py-0.5 rounded text-[10px] font-medium capitalize transition-colors cursor-pointer disabled:opacity-40 ${
                  autoSelectMode === m && autoSelect
                    ? 'bg-[#84CC16] text-[#090B09]'
                    : 'text-[#98A695] hover:text-[#F3F6F1]'
                }`}
              >
                {m}
              </button>
            ))}
          </div>
        </div>

        <label className="flex items-center gap-2 text-[11px] text-[#CBD5C8] cursor-pointer select-none">
          <input
            type="checkbox"
            checked={showTransformControls}
            onChange={(e) => onShowTransformControlsChange(e.target.checked)}
            className="accent-[#84CC16] rounded cursor-pointer"
          />
          <span>Show Transform Controls</span>
        </label>
      </div>

      {/* Selection Queries */}
      <div className="border-t border-[#242C24] pt-2.5 space-y-1.5">
        <div className="text-[10.5px] font-medium text-[#98A695]">Quick Select</div>
        <div className="grid grid-cols-3 gap-1">
          <button
            type="button"
            onClick={() => {
              onSelectAll();
              onClose();
            }}
            className="h-7 px-1.5 rounded-md bg-[#090B09] hover:bg-[#1A1F1A] border border-[#242C24] text-[10.5px] text-[#CBD5C8] hover:text-[#F3F6F1] inline-flex items-center justify-center gap-1 cursor-pointer whitespace-nowrap"
          >
            <CheckSquare className="w-3 h-3 shrink-0" />
            All
          </button>
          <button
            type="button"
            onClick={() => {
              onInvertSelection();
              onClose();
            }}
            className="h-7 px-1.5 rounded-md bg-[#090B09] hover:bg-[#1A1F1A] border border-[#242C24] text-[10.5px] text-[#CBD5C8] hover:text-[#F3F6F1] inline-flex items-center justify-center gap-1 cursor-pointer whitespace-nowrap"
          >
            <Repeat2 className="w-3 h-3 shrink-0" />
            Invert
          </button>
          <button
            type="button"
            disabled={!hasSelection}
            onClick={() => {
              onDeselect();
              onClose();
            }}
            className="h-7 px-1.5 rounded-md bg-[#090B09] hover:bg-[#1A1F1A] border border-[#242C24] text-[10.5px] text-[#CBD5C8] hover:text-[#F3F6F1] inline-flex items-center justify-center gap-1 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer whitespace-nowrap"
          >
            <XCircle className="w-3 h-3 shrink-0" />
            None
          </button>
        </div>

        <div className="grid grid-cols-3 gap-1">
          <button
            type="button"
            disabled={!hasSelection}
            onClick={() => {
              onSelectSameType();
              onClose();
            }}
            title="Select all layers of the same type"
            className="h-7 px-1.5 rounded-md bg-[#090B09] hover:bg-[#1A1F1A] border border-[#242C24] text-[10px] text-[#CBD5C8] hover:text-[#F3F6F1] inline-flex items-center justify-center gap-1 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer whitespace-nowrap"
          >
            <Layers className="w-3 h-3 shrink-0" />
            Type
          </button>
          <button
            type="button"
            disabled={!canSelectSameFill}
            onClick={() => {
              onSelectSameFill();
              onClose();
            }}
            title="Select all layers sharing the same fill color"
            className="h-7 px-1.5 rounded-md bg-[#090B09] hover:bg-[#1A1F1A] border border-[#242C24] text-[10px] text-[#CBD5C8] hover:text-[#F3F6F1] inline-flex items-center justify-center gap-1 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer whitespace-nowrap"
          >
            <Palette className="w-3 h-3 shrink-0" />
            Fill
          </button>
          <button
            type="button"
            disabled={!canSelectSameFont}
            onClick={() => {
              onSelectSameFont();
              onClose();
            }}
            title="Select all text layers using the same font"
            className="h-7 px-1.5 rounded-md bg-[#090B09] hover:bg-[#1A1F1A] border border-[#242C24] text-[10px] text-[#CBD5C8] hover:text-[#F3F6F1] inline-flex items-center justify-center gap-1 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer whitespace-nowrap"
          >
            <Type className="w-3 h-3 shrink-0" />
            Font
          </button>
        </div>
      </div>

      {/* Concise Hint Legend */}
      <div className="border-t border-[#242C24] pt-2 text-[10px] text-[#637061] flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1">
          <Scan className="w-3 h-3" />
          Alt+Drag copy · Shift axis
        </span>
        <span className="font-mono">Alt measure</span>
      </div>
    </div>
  );
};
