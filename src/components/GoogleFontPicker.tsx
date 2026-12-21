import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Check, ChevronDown, Loader2, Search, X } from 'lucide-react';
import type { FontCategory, GoogleFontMeta } from '../types/editor';
import { loadGoogleFont, prefetchFontPreview } from '../lib/googleFonts';

interface GoogleFontPickerProps {
  fonts: GoogleFontMeta[];
  loading: boolean;
  source: 'live' | 'fallback';
  value: string;
  onChange: (family: string, meta?: GoogleFontMeta) => void;
}

const CATEGORIES: Array<'All' | FontCategory> = [
  'All',
  'Sans Serif',
  'Serif',
  'Display',
  'Handwriting',
  'Monospace',
];

const PAGE_SIZE = 45;

export const GoogleFontPicker: React.FC<GoogleFontPickerProps> = ({
  fonts,
  loading,
  source,
  value,
  onChange,
}) => {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<'All' | FontCategory>('All');
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const [selectingFamily, setSelectingFamily] = useState<string | null>(null);
  const popoverRef = useRef<HTMLDivElement | null>(null);
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const menuRef = useRef<HTMLDivElement | null>(null);
  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const [menuPos, setMenuPos] = useState<{
    top?: number;
    bottom?: number;
    left: number;
    width: number;
    listMaxHeight: number;
  } | null>(null);

  const updatePosition = useCallback(() => {
    const trigger = triggerRef.current;
    if (!trigger) return;
    const rect = trigger.getBoundingClientRect();
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const pad = 10;
    const width = Math.min(Math.max(rect.width, 260), vw - pad * 2);
    const left = Math.max(pad, Math.min(rect.right - width, vw - width - pad));
    const spaceBelow = vh - rect.bottom - 12;
    const spaceAbove = rect.top - 12;
    const chromeHeight = 132;
    const openUp = spaceBelow < 240 && spaceAbove > spaceBelow;

    if (openUp) {
      const listMaxHeight = Math.max(140, Math.min(288, spaceAbove - chromeHeight));
      setMenuPos({
        bottom: vh - rect.top + 6,
        left,
        width,
        listMaxHeight,
      });
    } else {
      const listMaxHeight = Math.max(140, Math.min(288, spaceBelow - chromeHeight));
      setMenuPos({
        top: rect.bottom + 6,
        left,
        width,
        listMaxHeight,
      });
    }
  }, []);

  useLayoutEffect(() => {
    if (!open) {
      setMenuPos(null);
      return;
    }
    updatePosition();
  }, [open, updatePosition]);

  useEffect(() => {
    if (!open) return;
    setTimeout(() => searchInputRef.current?.focus(), 20);
    const handleOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      if (
        popoverRef.current?.contains(target) ||
        menuRef.current?.contains(target)
      ) {
        return;
      }
      setOpen(false);
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    const handleReposition = (e: Event) => {
      if (menuRef.current && e.target instanceof Node && menuRef.current.contains(e.target)) {
        return;
      }
      updatePosition();
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleEsc);
    window.addEventListener('resize', handleReposition);
    window.addEventListener('scroll', handleReposition, true);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleEsc);
      window.removeEventListener('resize', handleReposition);
      window.removeEventListener('scroll', handleReposition, true);
    };
  }, [open, updatePosition]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return fonts.filter((f) => {
      if (category !== 'All' && f.category !== category) return false;
      if (q && !f.family.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [fonts, query, category]);

  useEffect(() => {
    setVisibleCount(PAGE_SIZE);
  }, [query, category, open]);

  const visibleFonts = useMemo(() => filtered.slice(0, visibleCount), [filtered, visibleCount]);

  // Prefetch lightweight preview stylesheets for currently visible font entries
  useEffect(() => {
    if (!open) return;
    const timer = setTimeout(() => {
      visibleFonts.slice(0, 40).forEach((font) => {
        prefetchFontPreview(font.family, font);
      });
    }, 80);
    return () => clearTimeout(timer);
  }, [open, visibleFonts]);

  const handleSelect = async (font: GoogleFontMeta) => {
    setSelectingFamily(font.family);
    await loadGoogleFont(font.family, font);
    setSelectingFamily(null);
    onChange(font.family, font);
    setOpen(false);
  };

  return (
    <div ref={popoverRef} className="relative w-full">
      <button
        ref={triggerRef}
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        className="w-full h-9 px-3.5 rounded-lg bg-[#1A1F1A] hover:bg-[#222922] border border-[#242C24] hover:border-[#313B31] flex items-center justify-between gap-2.5 text-left transition-colors cursor-pointer"
      >
        <span
          className="text-sm text-[#F3F6F1] truncate"
          style={{ fontFamily: `"${value}", sans-serif` }}
        >
          {value}
        </span>
        <ChevronDown
          className={`w-4 h-4 text-[#98A695] shrink-0 transition-transform ${
            open ? 'rotate-180 text-[#A3E635]' : ''
          }`}
        />
      </button>

      {open &&
        menuPos &&
        createPortal(
          <div
            ref={menuRef}
            style={{
              position: 'fixed',
              top: menuPos.top,
              bottom: menuPos.bottom,
              left: menuPos.left,
              width: menuPos.width,
              zIndex: 120,
            }}
            className="rounded-xl bg-[#131713] border border-[#313B31] shadow-[0_20px_50px_rgba(0,0,0,0.8)] overflow-hidden"
          >
          <div className="p-3 border-b border-[#242C24] space-y-2.5">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-[#637061] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                ref={searchInputRef}
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search Google Fonts..."
                className="w-full h-8 pl-8.5 pr-7 rounded-md bg-[#090B09] border border-[#242C24] focus:border-[#84CC16] outline-none text-xs text-[#F3F6F1] placeholder:text-[#637061]"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery('')}
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-[#637061] hover:text-[#F3F6F1] cursor-pointer"
                  aria-label="Clear search"
                >
                  <X className="w-3 h-3" />
                </button>
              )}
            </div>

            <div className="flex items-center gap-1 overflow-x-auto pb-0.5 no-scrollbar-x">
              {CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategory(cat)}
                  className={`px-2 py-1 text-[11px] rounded-md whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    category === cat
                      ? 'bg-[#84CC16] text-[#0A0D07] font-semibold'
                      : 'text-[#98A695] hover:text-[#F3F6F1] hover:bg-[#1A1F1A]'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>

            <div className="flex items-center justify-between text-[10px] text-[#637061] px-0.5">
              <span className="tabular-nums font-mono">{filtered.length} fonts</span>
              <span>{source === 'live' ? 'Google Fonts Catalog' : 'Local collection'}</span>
            </div>
          </div>

          <div
            style={{ maxHeight: menuPos.listMaxHeight }}
            className="overflow-y-auto studio-scroll divide-y divide-[#1E251E]"
            onScroll={(e) => {
              const el = e.currentTarget;
              if (el.scrollHeight - el.scrollTop - el.clientHeight < 120) {
                setVisibleCount((prev) => Math.min(filtered.length, prev + PAGE_SIZE));
              }
            }}
          >
            {loading ? (
              <div className="py-10 flex flex-col items-center justify-center gap-2 text-xs text-[#98A695]">
                <Loader2 className="w-4 h-4 animate-spin text-[#84CC16]" />
                Loading Google Fonts catalog...
              </div>
            ) : visibleFonts.length === 0 ? (
              <div className="py-10 px-4 text-center text-xs text-[#98A695]">
                No fonts match “{query}”.
              </div>
            ) : (
              visibleFonts.map((font) => {
                const isSelected = font.family === value;
                const isLoadingThis = selectingFamily === font.family;
                return (
                  <button
                    key={font.family}
                    type="button"
                    onClick={() => handleSelect(font)}
                    onMouseEnter={() => prefetchFontPreview(font.family, font)}
                    className={`w-full px-3.5 py-2.5 flex items-center justify-between gap-2.5 text-left transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-[#84CC16]/15 text-[#A3E635]'
                        : 'hover:bg-[#1A1F1A] text-[#F3F6F1]'
                    }`}
                  >
                    <div className="min-w-0 flex-1">
                      <div
                        className="text-sm truncate leading-snug"
                        style={{ fontFamily: `"${font.family}", sans-serif` }}
                      >
                        {font.family}
                      </div>
                      <div className="text-[10px] text-[#637061] flex items-center gap-1.5 mt-0.5">
                        <span>{font.category}</span>
                        <span aria-hidden="true">·</span>
                        <span className="tabular-nums font-mono">
                          {font.weights.length} {font.weights.length === 1 ? 'weight' : 'weights'}
                        </span>
                      </div>
                    </div>
                    {isLoadingThis ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin text-[#A3E635] shrink-0" />
                    ) : isSelected ? (
                      <Check className="w-3.5 h-3.5 text-[#A3E635] shrink-0" />
                    ) : null}
                  </button>
                );
              })
            )}
          </div>
          </div>,
          document.body
        )}
    </div>
  );
};
