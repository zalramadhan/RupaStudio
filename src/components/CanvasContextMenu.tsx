import React, { useEffect, useRef } from 'react';
import {
  ArrowDown,
  ArrowDownToLine,
  ArrowUp,
  ArrowUpToLine,
  ClipboardPaste,
  Copy,
  Download,
  Group,
  Link2,
  Lock,
  Paintbrush,
  Scissors,
  Trash2,
  Ungroup,
  Unlink2,
  Unlock,
  Wallpaper,
} from 'lucide-react';

export interface ContextMenuState {
  x: number;
  y: number;
  targetLayerId: string | null;
}

interface CanvasContextMenuProps {
  menu: ContextMenuState | null;
  selectedCount: number;
  canGroup: boolean;
  canUngroup: boolean;
  hasClipboard: boolean;
  hasCopiedStyle?: boolean;
  isLocked: boolean;
  onClose: () => void;
  onCopy: () => void;
  onCut: () => void;
  onPaste: () => void;
  onCopyStyle?: () => void;
  onPasteStyle?: () => void;
  onDuplicate: () => void;
  onGroup: () => void;
  onUngroup: () => void;
  onBringForward: () => void;
  onSendBackward: () => void;
  onBringToFront: () => void;
  onSendToBack: () => void;
  onToggleLock: () => void;
  onSetAsBackground?: () => void;
  onCreateClippingMask?: () => void;
  onReleaseClippingMask?: () => void;
  onExportSelection?: () => void;
  onDelete: () => void;
}

export const CanvasContextMenu: React.FC<CanvasContextMenuProps> = ({
  menu,
  selectedCount,
  canGroup,
  canUngroup,
  hasClipboard,
  hasCopiedStyle = false,
  isLocked,
  onClose,
  onCopy,
  onCut,
  onPaste,
  onCopyStyle,
  onPasteStyle,
  onDuplicate,
  onGroup,
  onUngroup,
  onBringForward,
  onSendBackward,
  onBringToFront,
  onSendToBack,
  onToggleLock,
  onSetAsBackground,
  onCreateClippingMask,
  onReleaseClippingMask,
  onExportSelection,
  onDelete,
}) => {
  const menuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!menu) return;
    const onMouseDown = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        onClose();
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('mousedown', onMouseDown);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('mousedown', onMouseDown);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [menu, onClose]);

  if (!menu) return null;

  const menuW = 220;
  const menuH = selectedCount > 0 ? 428 : 60;
  const left = Math.min(menu.x, window.innerWidth - menuW - 8);
  const top = Math.min(menu.y, window.innerHeight - menuH - 8);

  const run = (fn: () => void) => {
    fn();
    onClose();
  };

  return (
    <div
      ref={menuRef}
      style={{ left: Math.max(8, left), top: Math.max(8, top), width: menuW }}
      className="fixed z-50 rounded-xl bg-[#131713] border border-[#2D382B] shadow-[0_18px_50px_rgba(0,0,0,0.75)] py-1.5 text-xs text-[#E3E9E0]"
      onContextMenu={(e) => e.preventDefault()}
    >
      {selectedCount > 0 && (
        <>
          <MenuItem icon={Copy} label="Copy" hint="Ctrl+C" onClick={() => run(onCopy)} />
          <MenuItem icon={Scissors} label="Cut" hint="Ctrl+X" onClick={() => run(onCut)} />
        </>
      )}
      <MenuItem
        icon={ClipboardPaste}
        label="Paste"
        hint="Ctrl+V"
        disabled={!hasClipboard}
        onClick={() => run(onPaste)}
      />
      {selectedCount > 0 && (
        <>
          <MenuItem icon={Copy} label="Duplicate" hint="Ctrl+D" onClick={() => run(onDuplicate)} />
          {(onCopyStyle || onPasteStyle) && (
            <>
              <Divider />
              {selectedCount === 1 && onCopyStyle && (
                <MenuItem
                  icon={Paintbrush}
                  label="Copy Style"
                  hint="Ctrl+Shift+C"
                  onClick={() => run(onCopyStyle)}
                />
              )}
              {onPasteStyle && (
                <MenuItem
                  icon={ClipboardPaste}
                  label="Paste Style"
                  hint="Ctrl+Shift+V"
                  disabled={!hasCopiedStyle}
                  onClick={() => run(onPasteStyle)}
                />
              )}
            </>
          )}
          <Divider />
          {canGroup && (
            <MenuItem icon={Group} label="Group Layers" hint="Ctrl+G" onClick={() => run(onGroup)} />
          )}
          {canUngroup && (
            <MenuItem
              icon={Ungroup}
              label="Ungroup"
              hint="Ctrl+Shift+G"
              onClick={() => run(onUngroup)}
            />
          )}
          {onCreateClippingMask && (
            <MenuItem
              icon={Link2}
              label="Create Clipping Mask"
              hint="Ctrl+Alt+G"
              onClick={() => run(onCreateClippingMask)}
            />
          )}
          {onReleaseClippingMask && (
            <MenuItem
              icon={Unlink2}
              label="Release Clipping Mask"
              hint="Ctrl+Alt+G"
              onClick={() => run(onReleaseClippingMask)}
            />
          )}
          {(canGroup || canUngroup || onCreateClippingMask || onReleaseClippingMask) && <Divider />}
          {selectedCount === 1 && (
            <>
              <MenuItem icon={ArrowUpToLine} label="Bring to Front" onClick={() => run(onBringToFront)} />
              <MenuItem icon={ArrowUp} label="Bring Forward" onClick={() => run(onBringForward)} />
              <MenuItem icon={ArrowDown} label="Send Backward" onClick={() => run(onSendBackward)} />
              <MenuItem icon={ArrowDownToLine} label="Send to Back" onClick={() => run(onSendToBack)} />
              {onSetAsBackground && (
                <MenuItem
                  icon={Wallpaper}
                  label="Set as Background"
                  onClick={() => run(onSetAsBackground)}
                />
              )}
              <Divider />
              <MenuItem
                icon={isLocked ? Unlock : Lock}
                label={isLocked ? 'Unlock Layer' : 'Lock Layer'}
                onClick={() => run(onToggleLock)}
              />
            </>
          )}
          {onExportSelection && (
            <>
              <Divider />
              <MenuItem
                icon={Download}
                label={
                  selectedCount > 1
                    ? `Export Selection (${selectedCount})...`
                    : 'Export Selection...'
                }
                onClick={() => run(onExportSelection)}
              />
            </>
          )}
          <Divider />
          <MenuItem
            icon={Trash2}
            label={selectedCount > 1 ? `Delete (${selectedCount})` : 'Delete'}
            hint="Del"
            danger
            onClick={() => run(onDelete)}
          />
        </>
      )}
    </div>
  );
};

const Divider = () => <div className="my-1 border-t border-[#242C24]" />;

const MenuItem: React.FC<{
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  hint?: string;
  danger?: boolean;
  disabled?: boolean;
  onClick: () => void;
}> = ({ icon: Icon, label, hint, danger, disabled, onClick }) => (
  <button
    type="button"
    disabled={disabled}
    onClick={onClick}
    className={`w-full px-3 py-1.5 flex items-center justify-between gap-2 text-left transition-colors ${
      disabled
        ? 'opacity-35 cursor-not-allowed'
        : danger
          ? 'text-[#FCA5A5] hover:bg-[#2A1619] cursor-pointer'
          : 'hover:bg-[#1E251E] hover:text-[#A3E635] cursor-pointer'
    }`}
  >
    <span className="inline-flex items-center gap-2">
      <Icon className="w-3.5 h-3.5" />
      {label}
    </span>
    {hint && <span className="text-[10px] font-mono text-[#637061]">{hint}</span>}
  </button>
);
