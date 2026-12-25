import React, { useState } from 'react';
import {
  ArrowDown,
  ArrowRight,
  ArrowUp,
  BadgeCheck,
  Check,
  Circle,
  Copy,
  CornerDownRight,
  Eye,
  EyeOff,
  GripVertical,
  Group,
  Image as ImageIcon,
  Lock,
  Minus,
  Pencil,
  PenTool,
  Sparkles,
  Square,
  Star,
  Trash2,
  Type,
  Ungroup,
  Unlink2,
  Unlock,
} from 'lucide-react';
import type { CanvasLayer } from '../types/editor';
import { isTextureLayer } from '../lib/texturePresets';
import { findClipMaskTarget } from '../lib/clippingMask';

export interface LayerStackPanelProps {
  layers: CanvasLayer[];
  selectedLayerIds: string[];
  compact?: boolean;
  onSelectLayer: (id: string, additive?: boolean) => void;
  onToggleVisibility: (id: string) => void;
  onToggleLock: (id: string) => void;
  onMoveLayer: (id: string, direction: 'up' | 'down') => void;
  onReorderLayer: (fromIndex: number, toIndex: number) => void;
  onRenameLayer: (id: string, name: string) => void;
  onDuplicateLayer: (id: string) => void;
  onDeleteLayer: (id: string) => void;
  onGroupSelected: () => void;
  onUngroupSelected: () => void;
  onReleaseClippingMask?: (imageId: string) => void;
}

export const LayerStackPanel: React.FC<LayerStackPanelProps> = ({
  layers,
  selectedLayerIds,
  compact = false,
  onSelectLayer,
  onToggleVisibility,
  onToggleLock,
  onMoveLayer,
  onReorderLayer,
  onRenameLayer,
  onDuplicateLayer,
  onDeleteLayer,
  onGroupSelected,
  onUngroupSelected,
  onReleaseClippingMask,
}) => {
  const [dragTopIdx, setDragTopIdx] = useState<number | null>(null);
  const [dropTopIdx, setDropTopIdx] = useState<number | null>(null);
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameDraft, setRenameDraft] = useState('');

  const layersTopToBottom = [...layers].reverse();

  if (layersTopToBottom.length === 0) {
    return (
      <div className="py-10 px-4 text-center space-y-1.5">
        <p className="text-xs text-[#98A695]">No layers on the canvas yet.</p>
        <p className="text-[10px] text-[#637061]">
          Add text, a photo, or a shape from the left panel to build your stack.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-1.5">
      {selectedLayerIds.length >= 1 && (
        <div className="flex items-center gap-1.5 pb-1">
          {selectedLayerIds.length >= 2 && (
            <button
              type="button"
              onClick={onGroupSelected}
              className="flex-1 h-7 rounded-md bg-[#84CC16]/15 hover:bg-[#84CC16]/25 border border-[#84CC16]/45 text-[10px] font-medium text-[#A3E635] inline-flex items-center justify-center gap-1 cursor-pointer"
            >
              <Group className="w-3 h-3" />
              Group ({selectedLayerIds.length})
            </button>
          )}
          {layers.some((l) => selectedLayerIds.includes(l.id) && l.groupId) && (
            <button
              type="button"
              onClick={onUngroupSelected}
              className="flex-1 h-7 rounded-md bg-[#1A1F1A] hover:bg-[#222922] border border-[#242C24] text-[10px] font-medium text-[#CBD5C8] inline-flex items-center justify-center gap-1 cursor-pointer"
            >
              <Ungroup className="w-3 h-3" />
              Ungroup
            </button>
          )}
        </div>
      )}

      <p className="text-[10px] text-[#637061] pb-0.5">
        Double-click a name to rename. Drag handle to reorder.
      </p>

      {layersTopToBottom.map((layer, topIdx) => {
        const isSelected = selectedLayerIds.includes(layer.id);
        const isDragging = dragTopIdx === topIdx;
        const isDropTarget =
          dragTopIdx !== null && dropTopIdx === topIdx && dragTopIdx !== topIdx;
        const isRenaming = renamingId === layer.id;
        const displayLabel =
          layer.name || (layer.type === 'text' ? layer.text.replace(/\n/g, ' ') : layer.type);
        const clipMask = layer.type === 'image' ? findClipMaskTarget(layers, layer) : null;
        const isMaskUsed = layers.some((l) => l.type === 'image' && l.clipMaskId === layer.id);

        return (
          <div
            key={layer.id}
            draggable={!isRenaming}
            onDragStart={(e) => {
              setDragTopIdx(topIdx);
              e.dataTransfer.effectAllowed = 'move';
              e.dataTransfer.setData('text/plain', String(topIdx));
            }}
            onDragOver={(e) => {
              if (dragTopIdx === null) return;
              e.preventDefault();
              e.dataTransfer.dropEffect = 'move';
              if (dropTopIdx !== topIdx) setDropTopIdx(topIdx);
            }}
            onDragLeave={() => {
              if (dropTopIdx === topIdx) setDropTopIdx(null);
            }}
            onDrop={(e) => {
              e.preventDefault();
              if (dragTopIdx !== null && dragTopIdx !== topIdx) {
                const last = layers.length - 1;
                onReorderLayer(last - dragTopIdx, last - topIdx);
              }
              setDragTopIdx(null);
              setDropTopIdx(null);
            }}
            onDragEnd={() => {
              setDragTopIdx(null);
              setDropTopIdx(null);
            }}
            onClick={(e) => onSelectLayer(layer.id, e.shiftKey || e.metaKey || e.ctrlKey)}
            className={`group rounded-lg px-2 py-2 border flex items-center gap-1.5 transition-colors cursor-pointer ${
              clipMask ? 'ml-3.5' : ''
            } ${
              isSelected
                ? 'bg-[#84CC16]/15 border-[#84CC16]'
                : 'bg-[#101310] border-[#242C24] hover:border-[#313B31]'
            } ${isDragging ? 'opacity-45' : ''} ${
              isDropTarget ? 'ring-2 ring-[#A3E635]' : ''
            }`}
          >
            {clipMask && (
              <CornerDownRight
                className="w-3 h-3 text-[#A3E635]/80 shrink-0 -ml-0.5"
                aria-label="Clipped to mask below"
              />
            )}
            <span
              className="text-[#4C594B] hover:text-[#98A695] shrink-0 cursor-grab"
              title="Drag to reorder"
            >
              <GripVertical className="w-3.5 h-3.5" />
            </span>
            <span className={isSelected ? 'text-[#A3E635] shrink-0' : 'text-[#98A695] shrink-0'}>
              {layer.type === 'text' && <Type className="w-3.5 h-3.5" />}
              {layer.type === 'image' && <ImageIcon className="w-3.5 h-3.5" />}
              {layer.type === 'rect' && <Square className="w-3.5 h-3.5" />}
              {layer.type === 'circle' && <Circle className="w-3.5 h-3.5" />}
              {layer.type === 'line' && <Minus className="w-3.5 h-3.5" />}
              {layer.type === 'arrow' && <ArrowRight className="w-3.5 h-3.5" />}
              {layer.type === 'star' && <Star className="w-3.5 h-3.5" />}
              {layer.type === 'badge' && <BadgeCheck className="w-3.5 h-3.5" />}
              {layer.type === 'icon' && <Sparkles className="w-3.5 h-3.5" />}
              {layer.type === 'path' && <PenTool className="w-3.5 h-3.5" />}
            </span>

            <div
              className="min-w-0 flex-1"
              onDoubleClick={(e) => {
                e.stopPropagation();
                setRenamingId(layer.id);
                setRenameDraft(displayLabel);
              }}
            >
              {isRenaming ? (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    const nextName = renameDraft.trim();
                    if (nextName) onRenameLayer(layer.id, nextName.slice(0, 60));
                    setRenamingId(null);
                  }}
                  className="flex items-center gap-1"
                  onClick={(e) => e.stopPropagation()}
                >
                  <input
                    type="text"
                    value={renameDraft}
                    autoFocus
                    maxLength={60}
                    onChange={(e) => setRenameDraft(e.target.value)}
                    onBlur={() => {
                      const nextName = renameDraft.trim();
                      if (nextName) onRenameLayer(layer.id, nextName.slice(0, 60));
                      setRenamingId(null);
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Escape') setRenamingId(null);
                    }}
                    className="w-full h-6 px-1.5 rounded bg-[#090B09] border border-[#84CC16] text-[11px] text-[#F3F6F1] outline-none"
                  />
                  <button
                    type="submit"
                    className="p-0.5 text-[#A3E635] cursor-pointer"
                    aria-label="Save layer name"
                  >
                    <Check className="w-3 h-3" />
                  </button>
                </form>
              ) : (
                <div className="min-w-0">
                  <div className="flex items-center gap-1 min-w-0">
                    <div className="text-[11px] text-[#F3F6F1] truncate">{displayLabel}</div>
                    {layer.groupId && (
                      <Group
                        className="w-3 h-3 text-[#A3E635]/80 shrink-0"
                        aria-label="In group"
                      />
                    )}
                  </div>
                  {clipMask && (
                    <div className="text-[9.5px] text-[#A3E635]/85 leading-tight truncate">
                      Masked by {clipMask.name || clipMask.type}
                    </div>
                  )}
                  {isMaskUsed && !clipMask && (
                    <div className="text-[9.5px] text-[#98A695] leading-tight truncate">
                      Clipping mask base
                    </div>
                  )}
                  {isTextureLayer(layer) && (
                    <div className="text-[9.5px] text-[#637061] leading-tight truncate">
                      Texture · Layers only
                    </div>
                  )}
                </div>
              )}
            </div>

            {!isRenaming && (
              <div className="flex items-center gap-0.5 shrink-0">
                {clipMask && onReleaseClippingMask && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onReleaseClippingMask(layer.id);
                    }}
                    className={`p-1 text-[#A3E635]/80 hover:text-[#FCA5A5] cursor-pointer ${
                      compact || isSelected ? 'inline-flex' : 'hidden group-hover:inline-flex'
                    }`}
                    title="Release clipping mask"
                  >
                    <Unlink2 className="w-3 h-3" />
                  </button>
                )}
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setRenamingId(layer.id);
                    setRenameDraft(displayLabel);
                  }}
                  className={`p-1 text-[#637061] hover:text-[#F3F6F1] cursor-pointer ${
                    compact || isSelected ? 'inline-flex' : 'hidden group-hover:inline-flex'
                  }`}
                  title="Rename layer"
                >
                  <Pencil className="w-3 h-3" />
                </button>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onMoveLayer(layer.id, 'up');
                  }}
                  className="p-1 text-[#637061] hover:text-[#F3F6F1] cursor-pointer"
                  title="Move up"
                >
                  <ArrowUp className="w-3 h-3" />
                </button>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onMoveLayer(layer.id, 'down');
                  }}
                  className="p-1 text-[#637061] hover:text-[#F3F6F1] cursor-pointer"
                  title="Move down"
                >
                  <ArrowDown className="w-3 h-3" />
                </button>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onToggleVisibility(layer.id);
                  }}
                  className="p-1 text-[#637061] hover:text-[#F3F6F1] cursor-pointer"
                  title={layer.visible ? 'Hide' : 'Show'}
                >
                  {layer.visible ? (
                    <Eye className="w-3 h-3" />
                  ) : (
                    <EyeOff className="w-3 h-3 text-[#F59E0B]" />
                  )}
                </button>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onToggleLock(layer.id);
                  }}
                  className="p-1 text-[#637061] hover:text-[#F3F6F1] cursor-pointer"
                  title={layer.locked ? 'Unlock' : 'Lock layer'}
                >
                  {layer.locked ? (
                    <Lock className="w-3 h-3 text-[#F59E0B]" />
                  ) : (
                    <Unlock className="w-3 h-3" />
                  )}
                </button>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onDuplicateLayer(layer.id);
                  }}
                  className={`p-1 text-[#637061] hover:text-[#F3F6F1] cursor-pointer ${
                    compact || isSelected ? 'inline-flex' : 'hidden group-hover:inline-flex'
                  }`}
                  title="Duplicate"
                >
                  <Copy className="w-3 h-3" />
                </button>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onDeleteLayer(layer.id);
                  }}
                  className={`p-1 text-[#637061] hover:text-[#EF4444] cursor-pointer ${
                    compact || isSelected ? 'inline-flex' : 'hidden group-hover:inline-flex'
                  }`}
                  title="Delete"
                >
                  <Trash2 className="w-3 h-3" />
                </button>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
};
