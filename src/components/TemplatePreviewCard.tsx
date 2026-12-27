import React, { useEffect, useRef, useState } from 'react';
import { Globe, Trash2 } from 'lucide-react';
import type { GoogleFontMeta, PhotoOpacityFadeConfig, TextTemplate } from '../types/editor';
import { loadGoogleFont } from '../lib/googleFonts';
import { gradientToCss } from '../lib/gradientUtils';
import { shadowColorWithOpacity } from '../lib/shadowUtils';
import { isOpacityFadeActive, normalizeOpacityFade } from '../lib/photoGradients';
import { resolveIconPathColor, VECTOR_ICON_MAP } from '../lib/vectorIcons';

interface TemplatePreviewCardProps {
  template: TextTemplate;
  fontsMap?: Map<string, GoogleFontMeta>;
  onSelect: (template: TextTemplate) => void;
  onDelete?: (template: TextTemplate) => void;
}

const VIRTUAL_CANVAS = 240;

function opacityFadeToCssMask(cfg?: PhotoOpacityFadeConfig): string | undefined {
  if (!isOpacityFadeActive(cfg)) return undefined;
  const f = normalizeOpacityFade(cfg);
  const alphaStart = f.invert ? 0 : 1;
  const alphaEnd = f.invert ? 1 : 0;
  const soft = Math.max(0.02, Math.min(1, f.softness));
  const holdStop = Math.max(0, Math.min(0.92, (1 - soft) * 0.48));
  const endStop = Math.min(1, Math.max(holdStop + 0.04, 1 - (1 - soft) * 0.48));
  const midStop = (holdStop + endStop) * 0.5;
  const aMid = ((alphaStart + alphaEnd) * 0.5).toFixed(3);

  const stops = [
    `rgba(255,255,255,${alphaStart}) 0%`,
    `rgba(255,255,255,${alphaStart}) ${(holdStop * 100).toFixed(1)}%`,
    `rgba(255,255,255,${aMid}) ${(midStop * 100).toFixed(1)}%`,
    `rgba(255,255,255,${alphaEnd}) ${(endStop * 100).toFixed(1)}%`,
    `rgba(255,255,255,${alphaEnd}) 100%`,
  ].join(', ');

  if (f.mode === 'radial') {
    const cx = (f.startX * 100).toFixed(1);
    const cy = (f.startY * 100).toFixed(1);
    const r = Math.max(8, Math.hypot(f.endX - f.startX, f.endY - f.startY) * 100).toFixed(1);
    return `radial-gradient(${r}% ${r}% at ${cx}% ${cy}%, ${stops})`;
  }

  const dx = f.endX - f.startX;
  const dy = f.endY - f.startY;
  const angleDeg =
    Math.hypot(dx, dy) < 0.01
      ? 180
      : Math.round(((Math.atan2(dy, dx) * 180) / Math.PI + 450) % 360);
  return `linear-gradient(${angleDeg}deg, ${stops})`;
}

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
          background: gradientToCss(template.suggestedGradient),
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
              {template.backgroundImage?.src && (
                <img
                  src={template.backgroundImage.src}
                  alt=""
                  className="absolute inset-0 w-full h-full object-cover pointer-events-none"
                  style={{
                    objectPosition: template.backgroundImage.previewPosition || '50% 50%',
                  }}
                />
              )}
              {template.layers.map((spec, idx) => {
                const left = `${spec.nx * 100}%`;
                const top = `${spec.ny * 100}%`;
                const width = `${spec.nw * 100}%`;
                const height = `${spec.nh * 100}%`;
                const transform = spec.rotation ? `rotate(${spec.rotation}deg)` : undefined;
                const maskCss = opacityFadeToCssMask(spec.opacityFade);
                const maskStyle: React.CSSProperties = maskCss
                  ? { maskImage: maskCss, WebkitMaskImage: maskCss }
                  : {};
                const hasShadow = Boolean(spec.shadowEnabled);
                const sx = (spec.shadowOffsetX ?? 0) * scale;
                const sy = (spec.shadowOffsetY ?? 4) * scale;
                const sBlur = Math.max(0, (spec.shadowBlur ?? 16) * scale);
                const sSpread = (spec.shadowSpread ?? 0) * scale;
                const sColor = shadowColorWithOpacity(
                  spec.shadowColor || '#000000',
                  spec.shadowOpacity ?? 0.5
                );
                const hasStroke = Boolean(
                  spec.strokeWidth && spec.strokeWidth > 0 && spec.stroke && spec.stroke !== 'transparent'
                );

                if (spec.type === 'rect') {
                  const hasGrad = Boolean(spec.fillGradient?.enabled);
                  return (
                    <div
                      key={idx}
                      className="absolute box-border"
                      style={{
                        left,
                        top,
                        width,
                        height,
                        transform,
                        background: hasGrad ? gradientToCss(spec.fillGradient) : undefined,
                        backgroundColor: hasGrad ? undefined : spec.fill || '#84CC16',
                        opacity: spec.opacity ?? 1,
                        borderRadius: spec.cornerRadius
                          ? `${spec.cornerRadius * scale}px`
                          : undefined,
                        border: hasStroke
                          ? `${Math.max(0.5, (spec.strokeWidth || 0) * scale)}px solid ${spec.stroke}`
                          : undefined,
                        boxShadow: hasShadow
                          ? `${sx.toFixed(2)}px ${sy.toFixed(2)}px ${sBlur.toFixed(2)}px ${sSpread.toFixed(2)}px ${sColor}`
                          : undefined,
                        ...maskStyle,
                      }}
                    />
                  );
                }

                if (spec.type === 'circle') {
                  const hasGrad = Boolean(spec.fillGradient?.enabled);
                  return (
                    <div
                      key={idx}
                      className="absolute rounded-full box-border"
                      style={{
                        left,
                        top,
                        width,
                        height,
                        transform,
                        background: hasGrad ? gradientToCss(spec.fillGradient) : undefined,
                        backgroundColor: hasGrad ? undefined : spec.fill || '#84CC16',
                        opacity: spec.opacity ?? 1,
                        border: hasStroke
                          ? `${Math.max(0.5, (spec.strokeWidth || 0) * scale)}px solid ${spec.stroke}`
                          : undefined,
                        boxShadow: hasShadow
                          ? `${sx.toFixed(2)}px ${sy.toFixed(2)}px ${sBlur.toFixed(2)}px ${sSpread.toFixed(2)}px ${sColor}`
                          : undefined,
                        ...maskStyle,
                      }}
                    />
                  );
                }

                if (spec.type === 'line') {
                  const hasGrad = Boolean(spec.fillGradient?.enabled);
                  return (
                    <div
                      key={idx}
                      className="absolute"
                      style={{
                        left,
                        top,
                        width,
                        height: `${Math.max(1.2, spec.nh * VIRTUAL_CANVAS)}px`,
                        transform,
                        background: hasGrad ? gradientToCss(spec.fillGradient) : undefined,
                        backgroundColor: hasGrad ? undefined : spec.fill || '#CBD5E1',
                        opacity: spec.opacity ?? 1,
                        boxShadow: hasShadow
                          ? `${sx.toFixed(2)}px ${sy.toFixed(2)}px ${sBlur.toFixed(2)}px ${sSpread.toFixed(2)}px ${sColor}`
                          : undefined,
                        ...maskStyle,
                      }}
                    />
                  );
                }

                if (spec.type === 'arrow' || spec.type === 'star' || spec.type === 'badge') {
                  const gradId = `tpl-g-${template.id}-${idx}`;
                  const useGrad = Boolean(spec.fillGradient?.enabled);
                  const filterCss = hasShadow
                    ? `drop-shadow(${sx.toFixed(2)}px ${sy.toFixed(2)}px ${sBlur.toFixed(2)}px ${sColor})`
                    : undefined;
                  const points =
                    spec.type === 'arrow'
                      ? '0,17 64,17 64,4 100,25 64,46 64,33 0,33'
                      : spec.type === 'star'
                        ? '50,5 63,35 96,38 71,60 78,92 50,75 22,92 29,60 4,38 37,35'
                        : '50,2 60,12 74,8 78,22 92,26 88,40 98,50 88,60 92,74 78,78 74,92 60,88 50,98 40,88 26,92 22,78 8,74 12,60 2,50 12,40 8,26 22,22 26,8 40,12';
                  const defaultFill =
                    spec.type === 'arrow'
                      ? '#84CC16'
                      : spec.type === 'star'
                        ? '#F59E0B'
                        : '#10B981';

                  return (
                    <svg
                      key={idx}
                      viewBox={spec.type === 'arrow' ? '0 0 100 50' : '0 0 100 100'}
                      preserveAspectRatio={spec.type === 'arrow' ? 'none' : 'xMidYMid meet'}
                      className="absolute overflow-visible"
                      style={{
                        left,
                        top,
                        width,
                        height,
                        transform,
                        opacity: spec.opacity ?? 1,
                        filter: filterCss,
                        ...maskStyle,
                      }}
                    >
                      {useGrad && spec.fillGradient && (
                        <defs>
                          <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="100%">
                            <stop offset="0%" stopColor={spec.fillGradient.from} />
                            <stop offset="100%" stopColor={spec.fillGradient.to} />
                          </linearGradient>
                        </defs>
                      )}
                      <polygon
                        points={points}
                        fill={useGrad ? `url(#${gradId})` : spec.fill || defaultFill}
                      />
                    </svg>
                  );
                }

                if (spec.type === 'icon' && spec.iconId) {
                  const iconDef = VECTOR_ICON_MAP[spec.iconId];
                  if (iconDef) {
                    const iconFill = spec.fill || iconDef.defaultColor;
                    const vbW = iconDef.viewBoxW ?? 24;
                    const vbH = iconDef.viewBoxH ?? 24;
                    const isMultiColor = Boolean(iconDef.colorSlots && iconDef.colorSlots.length > 0);
                    return (
                      <svg
                        key={idx}
                        viewBox={`0 0 ${vbW} ${vbH}`}
                        preserveAspectRatio="xMidYMid meet"
                        className="absolute overflow-visible"
                        style={{
                          left,
                          top,
                          width,
                          height,
                          transform,
                          opacity: spec.opacity ?? 1,
                          ...maskStyle,
                        }}
                      >
                        {iconDef.paths.map((p, pi) => {
                          const slotColor =
                            isMultiColor && p.colorSlot
                              ? resolveIconPathColor(iconDef, p, spec.iconColors, iconFill)
                              : iconFill;
                          return p.mode === 'stroke' ? (
                            <path
                              key={pi}
                              d={p.d}
                              fill="none"
                              stroke={slotColor}
                              strokeWidth={p.strokeOnlyWidth || 2}
                              strokeLinecap={p.strokeLinecap || 'round'}
                              strokeLinejoin={p.strokeLinejoin || 'round'}
                            />
                          ) : (
                            <path
                              key={pi}
                              d={p.d}
                              fill={slotColor}
                              fillRule={p.fillRule}
                              fillOpacity={p.fillOpacity ?? 1}
                            />
                          );
                        })}
                      </svg>
                    );
                  }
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
                const hasTextGrad = Boolean(spec.fillGradient?.enabled);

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
                      color: hasTextGrad ? 'transparent' : spec.fill || '#FFFFFF',
                      backgroundImage: hasTextGrad ? gradientToCss(spec.fillGradient) : undefined,
                      WebkitBackgroundClip: hasTextGrad ? 'text' : undefined,
                      backgroundClip: hasTextGrad ? 'text' : undefined,
                      WebkitTextFillColor: hasTextGrad ? 'transparent' : undefined,
                      opacity: spec.opacity ?? 1,
                      textShadow:
                        hasShadow && !hasTextGrad
                          ? `${sx.toFixed(2)}px ${sy.toFixed(2)}px ${sBlur.toFixed(2)}px ${sColor}`
                          : undefined,
                      filter:
                        hasShadow && hasTextGrad
                          ? `drop-shadow(${sx.toFixed(2)}px ${sy.toFixed(2)}px ${sBlur.toFixed(2)}px ${sColor})`
                          : undefined,
                      borderBottom: isCurved
                        ? `1px dashed ${spec.fill || '#A3E635'}`
                        : undefined,
                      borderRadius: isCurved ? '50%' : undefined,
                      paddingBottom: isCurved ? '2px' : undefined,
                      ...maskStyle,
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
