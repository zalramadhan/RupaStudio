import React, { useEffect, useRef, useState } from 'react';
import { Globe, Trash2 } from 'lucide-react';
import type { GoogleFontMeta, TextTemplate } from '../types/editor';
import { loadGoogleFont } from '../lib/googleFonts';

interface TemplatePreviewCardProps {
  template: TextTemplate;
  fontsMap?: Map<string, GoogleFontMeta>;
  onSelect: (template: TextTemplate) => void;
  onDelete?: (template: TextTemplate) => void;
}

const VIRTUAL_CANVAS = 240;

export const TemplatePreviewCard: React.FC<TemplatePreviewCardProps> = ({
  template,
  fontsMap,
  onSelect,
  onDelete,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [renderedSize, setRenderedSize] = useState(144);
  const [confirmDelete, setConfirmDelete] = useState(false);

  // Load actual Google Fonts for crisp real miniature previews
  useEffect(() => {
    template.fonts.forEach((fam) => {
      loadGoogleFont(fam, fontsMap?.get(fam));
    });
  }, [template.fonts, fontsMap]);

  // Auto-reset inline delete confirm after 3 seconds
  useEffect(() => {
    if (!confirmDelete) return;
    const t = setTimeout(() => setConfirmDelete(false), 3000);
    return () => clearTimeout(t);
  }, [confirmDelete]);

  // Measure fluid 2x2 grid card width so virtual 240x240 preview scales accurately
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const update = () => {
      const next = el.clientWidth;
      if (next > 0) setRenderedSize(next);
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const scale = VIRTUAL_CANVAS / 1080;
  const cssScale = renderedSize / VIRTUAL_CANVAS;

  const bgStyle: React.CSSProperties =
    template.suggestedGradient && template.suggestedGradient.enabled
      ? {
          background: `linear-gradient(${template.suggestedGradient.angle ?? 135}deg, ${template.suggestedGradient.from}, ${template.suggestedGradient.to})`,
        }
      : {
          backgroundColor: template.suggestedCanvasBg || template.previewBg,
        };

  return (
    <div className="relative w-full rounded-lg overflow-hidden border border-[#242C24] hover:border-[#84CC16] bg-[#1A1F1A] transition-colors group flex flex-col">
      <button
        type="button"
        onClick={() => onSelect(template)}
        className="w-full text-left cursor-pointer flex flex-col flex-1"
      >
        {/* Fluid Real Scaled Square Preview for 2x2 grid */}
        <div className="w-full bg-[#090B09] p-1.5">
          <div
            ref={containerRef}
            className="relative w-full aspect-square overflow-hidden rounded-[4px] ring-1 ring-white/10 shadow-inner"
            style={bgStyle}
          >
            <div
              className="absolute top-0 left-0 origin-top-left pointer-events-none"
              style={{
                width: VIRTUAL_CANVAS,
                height: VIRTUAL_CANVAS,
                transform: `scale(${cssScale})`,
                ...bgStyle,
              }}
            >
              {template.layers.map((spec, idx) => {
                const left = `${spec.nx * 100}%`;
                const top = `${spec.ny * 100}%`;
                const width = `${spec.nw * 100}%`;
                const height = `${spec.nh * 100}%`;
                const transform = spec.rotation ? `rotate(${spec.rotation}deg)` : undefined;

                if (spec.type === 'rect') {
                  return (
                    <div
                      key={idx}
                      className="absolute"
                      style={{
                        left,
                        top,
                        width,
                        height,
                        transform,
                        backgroundColor: spec.fill || '#84CC16',
                        opacity: spec.opacity ?? 1,
                        borderRadius: spec.cornerRadius
                          ? `${spec.cornerRadius * scale}px`
                          : undefined,
                      }}
                    />
                  );
                }

                if (spec.type === 'circle') {
                  return (
                    <div
                      key={idx}
                      className="absolute rounded-full"
                      style={{
                        left,
                        top,
                        width,
                        height,
                        transform,
                        backgroundColor: spec.fill || '#84CC16',
                        opacity: spec.opacity ?? 1,
                      }}
                    />
                  );
                }

                if (spec.type === 'line') {
                  return (
                    <div
                      key={idx}
                      className="absolute"
                      style={{
                        left,
                        top,
                        width,
                        height: '1.5px',
                        transform,
                        backgroundColor: spec.fill || '#CBD5E1',
                        opacity: spec.opacity ?? 1,
                      }}
                    />
                  );
                }

                if (spec.type === 'arrow') {
                  return (
                    <svg
                      key={idx}
                      viewBox="0 0 100 50"
                      preserveAspectRatio="none"
                      className="absolute overflow-visible"
                      style={{
                        left,
                        top,
                        width,
                        height,
                        transform,
                        opacity: spec.opacity ?? 1,
                      }}
                    >
                      <polygon
                        points="0,17 64,17 64,4 100,25 64,46 64,33 0,33"
                        fill={spec.fill || '#84CC16'}
                      />
                    </svg>
                  );
                }

                if (spec.type === 'star') {
                  return (
                    <svg
                      key={idx}
                      viewBox="0 0 100 100"
                      preserveAspectRatio="xMidYMid meet"
                      className="absolute"
                      style={{
                        left,
                        top,
                        width,
                        height,
                        transform,
                        opacity: spec.opacity ?? 1,
                      }}
                    >
                      <polygon
                        points="50,5 63,35 96,38 71,60 78,92 50,75 22,92 29,60 4,38 37,35"
                        fill={spec.fill || '#F59E0B'}
                      />
                    </svg>
                  );
                }

                if (spec.type === 'badge') {
                  return (
                    <svg
                      key={idx}
                      viewBox="0 0 100 100"
                      preserveAspectRatio="xMidYMid meet"
                      className="absolute"
                      style={{
                        left,
                        top,
                        width,
                        height,
                        transform,
                        opacity: spec.opacity ?? 1,
                      }}
                    >
                      <polygon
                        points="50,2 60,12 74,8 78,22 92,26 88,40 98,50 88,60 92,74 78,78 74,92 60,88 50,98 40,88 26,92 22,78 8,74 12,60 2,50 12,40 8,26 22,22 26,8 40,12"
                        fill={spec.fill || '#10B981'}
                      />
                    </svg>
                  );
                }

                // Real scaled text layer
                const scaledFontSize = Math.max(4.5, (spec.baseFontSize || 32) * scale);
                const rawText = spec.text || '';
                const displayed =
                  spec.textTransform === 'uppercase'
                    ? rawText.toUpperCase()
                    : spec.textTransform === 'lowercase'
                      ? rawText.toLowerCase()
                      : rawText;
                const isCurved = Boolean(spec.curveAngle && Math.abs(spec.curveAngle) >= 2);

                return (
                  <div
                    key={idx}
                    className="absolute whitespace-pre-wrap break-words pointer-events-none"
                    style={{
                      left,
                      top,
                      width,
                      transform,
                      fontFamily: `"${spec.fontFamily || 'Plus Jakarta Sans'}", sans-serif`,
                      fontSize: `${scaledFontSize}px`,
                      fontWeight: spec.fontWeight || 400,
                      fontStyle: spec.fontStyle || 'normal',
                      textAlign: spec.textAlign || 'left',
                      lineHeight: spec.lineHeight ?? 1.2,
                      letterSpacing: spec.letterSpacing
                        ? `${spec.letterSpacing * scale}px`
                        : undefined,
                      color: spec.fillGradient?.enabled
                        ? spec.fillGradient.from
                        : spec.fill || '#FFFFFF',
                      opacity: spec.opacity ?? 1,
                      borderBottom: isCurved
                        ? `1px dashed ${spec.fill || '#A3E635'}`
                        : undefined,
                      borderRadius: isCurved ? '50%' : undefined,
                      paddingBottom: isCurved ? '2px' : undefined,
                    }}
                  >
                    {displayed}
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Compact card footer for 2-column grid */}
        <div className="px-2.5 py-2 border-t border-[#242C24]/80 flex flex-col gap-0.5 min-w-0">
          <div className="flex items-center gap-1 min-w-0">
            <span className="text-[11px] font-medium text-[#F3F6F1] truncate group-hover:text-[#A3E635] transition-colors flex-1">
              {template.name}
            </span>
          </div>
          <div className="text-[10px] text-[#637061] truncate flex items-center gap-1">
            {template.isGlobal && (
              <span className="inline-flex items-center gap-0.5 text-[#A3E635] shrink-0">
                <Globe className="w-2.5 h-2.5" />
                <span>Official ·</span>
              </span>
            )}
            <span className="truncate">
              {template.isGlobal
                ? template.fonts[0] || 'Vector'
                : template.isCustom
                  ? `Custom · ${template.fonts[0] || 'Vector'}`
                  : template.fonts[0]}
            </span>
          </div>
        </div>
      </button>

      {template.isCustom && onDelete && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            if (!confirmDelete) {
              setConfirmDelete(true);
              return;
            }
            setConfirmDelete(false);
            onDelete(template);
          }}
          className={`absolute top-2.5 right-2.5 h-6 px-1.5 rounded flex items-center justify-center gap-1 transition-all cursor-pointer ${
            confirmDelete
              ? 'bg-[#7F1D1D] text-white text-[10px] font-medium opacity-100'
              : 'w-6 bg-black/75 text-[#CBD5C8] hover:text-[#FCA5A5] hover:bg-[#2A1619] opacity-100 lg:opacity-0 lg:group-hover:opacity-100'
          }`}
          title={confirmDelete ? 'Click again to delete permanently' : 'Delete custom template'}
          aria-label={`Delete template ${template.name}`}
        >
          {confirmDelete ? (
            <span>Delete?</span>
          ) : (
            <Trash2 className="w-3 h-3" />
          )}
        </button>
      )}
    </div>
  );
};
