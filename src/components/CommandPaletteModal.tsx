import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Command, Keyboard, Search, X } from 'lucide-react';

export interface CommandItem {
  id: string;
  label: string;
  group: string;
  shortcut?: string;
  disabled?: boolean;
  onRun: () => void;
}

interface ShortcutRow {
  group: string;
  label: string;
  keys: string;
}

const SHORTCUT_ROWS: ShortcutRow[] = [
  { group: 'Quick Navigation', label: 'Command search', keys: 'Ctrl + K' },
  { group: 'Quick Navigation', label: 'Keyboard shortcuts', keys: '?' },
  { group: 'Quick Navigation', label: 'Toggle side panels', keys: 'Tab' },
  { group: 'Quick Navigation', label: 'Toggle left / right panel', keys: 'Ctrl + \\ / Ctrl + Shift + \\' },
  { group: 'Editing', label: 'Undo / Redo', keys: 'Ctrl + Z / Ctrl + Shift + Z' },
  { group: 'Editing', label: 'Copy / Cut / Paste layer', keys: 'Ctrl + C / X / V' },
  { group: 'Editing', label: 'Copy / Paste Style', keys: 'Ctrl + Shift + C / V' },
  { group: 'Editing', label: 'Duplicate layer', keys: 'Ctrl + D' },
  { group: 'Editing', label: 'Edit selected text', keys: 'Enter' },
  { group: 'Editing', label: 'Delete selected layer', keys: 'Delete / Backspace' },
  { group: 'Selection & Layout', label: 'Selection tool', keys: 'V' },
  { group: 'Selection & Layout', label: 'Hand / Pan tool', keys: 'H / Hold Space' },
  { group: 'Selection & Layout', label: 'Text placement tool', keys: 'T' },
  { group: 'Selection & Layout', label: 'Rectangle / Circle / Line tool', keys: 'R / O / L' },
  { group: 'Selection & Layout', label: 'Eyedropper color picker', keys: 'I' },
  { group: 'Selection & Layout', label: 'Select all unlocked layers', keys: 'Ctrl + A' },
  { group: 'Selection & Layout', label: 'Group / Ungroup layers', keys: 'Ctrl + G / Ctrl + Shift + G' },
  { group: 'Selection & Layout', label: 'Toggle smart snap guides', keys: 'Ctrl + ;' },
  { group: 'Selection & Layout', label: 'Bypass snap while dragging', keys: 'Hold Alt' },
  { group: 'Selection & Layout', label: 'Nudge 1px / 10px', keys: 'Arrows / Shift + Arrows' },
  { group: 'Selection & Layout', label: 'Exit overlay or deselect', keys: 'Esc' },
];

interface CommandPaletteModalProps {
  open: boolean;
  initialTab?: 'commands' | 'shortcuts';
  commands: CommandItem[];
  onClose: () => void;
}

export const CommandPaletteModal: React.FC<CommandPaletteModalProps> = ({
  open,
  initialTab = 'commands',
  commands,
  onClose,
}) => {
  const [tab, setTab] = useState<'commands' | 'shortcuts'>(initialTab);
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!open) return;
    setTab(initialTab);
    setQuery('');
    setActiveIndex(0);
    setTimeout(() => inputRef.current?.focus(), 20);
  }, [open, initialTab]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return commands.filter((cmd) => {
      if (cmd.disabled) return false;
      if (!q) return true;
      return (
        cmd.label.toLowerCase().includes(q) ||
        cmd.group.toLowerCase().includes(q)
      );
    });
  }, [commands, query]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query, tab]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
        return;
      }
      if (tab === 'commands' && filtered.length > 0) {
        if (e.key === 'ArrowDown') {
          e.preventDefault();
          setActiveIndex((prev) => (prev + 1) % filtered.length);
        } else if (e.key === 'ArrowUp') {
          e.preventDefault();
          setActiveIndex((prev) => (prev - 1 + filtered.length) % filtered.length);
        } else if (e.key === 'Enter') {
          e.preventDefault();
          const item = filtered[activeIndex];
          if (item) {
            onClose();
            item.onRun();
          }
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, tab, filtered, activeIndex, onClose]);

  if (!open) return null;

  const shortcutGroups = Array.from(new Set(SHORTCUT_ROWS.map((r) => r.group)));

  return (
    <div
      className="fixed inset-0 z-[130] flex items-start justify-center pt-[10vh] bg-black/75 backdrop-blur-sm px-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg rounded-xl bg-[#101310] border border-[#242C24] shadow-[0_28px_80px_rgba(0,0,0,0.8)] overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header Tabs */}
        <div className="px-3.5 py-2.5 border-b border-[#242C24] flex items-center justify-between gap-2">
          <div className="flex items-center gap-1 p-0.5 rounded-md bg-[#090B09] border border-[#242C24]">
            <button
              type="button"
              onClick={() => setTab('commands')}
              className={`h-7 px-2.5 rounded text-[11px] font-medium inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
                tab === 'commands'
                  ? 'bg-[#84CC16] text-[#0A0D07]'
                  : 'text-[#98A695] hover:text-[#F3F6F1]'
              }`}
            >
              <Command className="w-3 h-3" />
              Commands
            </button>
            <button
              type="button"
              onClick={() => setTab('shortcuts')}
              className={`h-7 px-2.5 rounded text-[11px] font-medium inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
                tab === 'shortcuts'
                  ? 'bg-[#84CC16] text-[#0A0D07]'
                  : 'text-[#98A695] hover:text-[#F3F6F1]'
              }`}
            >
              <Keyboard className="w-3 h-3" />
              Shortcuts
            </button>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-md text-[#7D8C7B] hover:text-[#F3F6F1] hover:bg-[#1A1F1A] cursor-pointer"
            aria-label="Close modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {tab === 'commands' ? (
          <>
            <div className="px-3.5 py-2.5 border-b border-[#242C24] flex items-center gap-2.5">
              <Search className="w-4 h-4 text-[#637061] shrink-0" />
              <input
                ref={inputRef}
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Type an action or effect..."
                className="flex-1 bg-transparent text-sm text-[#F3F6F1] placeholder:text-[#637061] outline-none"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery('')}
                  className="text-[#637061] hover:text-[#F3F6F1] cursor-pointer"
                  aria-label="Clear search"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <div className="max-h-[52vh] overflow-y-auto studio-scroll py-1.5">
              {filtered.length === 0 ? (
                <div className="py-10 text-center text-xs text-[#7D8C7B]">
                  No actions match “{query}”.
                </div>
              ) : (
                filtered.map((cmd, idx) => (
                  <button
                    key={cmd.id}
                    type="button"
                    onMouseEnter={() => setActiveIndex(idx)}
                    onClick={() => {
                      onClose();
                      cmd.onRun();
                    }}
                    className={`w-full px-3.5 py-2 flex items-center justify-between gap-3 text-left transition-colors cursor-pointer ${
                      idx === activeIndex
                        ? 'bg-[#84CC16]/15 text-[#A3E635]'
                        : 'text-[#E3E9E0] hover:bg-[#1A1F1A]'
                    }`}
                  >
                    <div className="min-w-0 flex items-center gap-2">
                      <span className="text-xs font-medium truncate">{cmd.label}</span>
                      <span className="text-[10px] text-[#637061] shrink-0">· {cmd.group}</span>
                    </div>
                    {cmd.shortcut && (
                      <span className="text-[10px] font-mono tabular-nums text-[#7D8C7B] shrink-0">
                        {cmd.shortcut}
                      </span>
                    )}
                  </button>
                ))
              )}
            </div>
          </>
        ) : (
          <div className="max-h-[58vh] overflow-y-auto studio-scroll p-3.5 space-y-4">
            {shortcutGroups.map((group) => (
              <div key={group} className="space-y-1.5">
                <div className="text-[10px] font-medium text-[#7D8C7B]">{group}</div>
                <div className="rounded-lg border border-[#242C24] divide-y divide-[#1E251E] bg-[#0C0F0C]">
                  {SHORTCUT_ROWS.filter((r) => r.group === group).map((row) => (
                    <div
                      key={row.label}
                      className="px-3 py-2 flex items-center justify-between gap-3 text-xs"
                    >
                      <span className="text-[#CBD5C8]">{row.label}</span>
                      <span className="font-mono tabular-nums text-[10px] text-[#A3E635] shrink-0">
                        {row.keys}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
