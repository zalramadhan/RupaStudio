import React, { useEffect, useMemo, useState } from 'react';
import { ALargeSmall, ArrowLeftRight, Globe, X } from 'lucide-react';
import type { GoogleFontMeta, TextLayer } from '../types/editor';
import {
  FONT_PAIRING_CATEGORIES,
  extractFontPairingRoles,
  type FontPairingItem,
} from '../lib/fontPairings';
import { loadGoogleFont } from '../lib/googleFonts';

interface CustomFontPairingModalProps {
  open: boolean;
  fonts: GoogleFontMeta[];
  fontsMap: Map<string, GoogleFontMeta>;
  seedLayers?: [TextLayer, TextLayer] | null;
  isAdmin?: boolean;
  onClose: () => void;
  onSave: (pairing: FontPairingItem) => void;
}

const FALLBACK_FONTS = [
  'Playfair Display',
  'Plus Jakarta Sans',
  'DM Sans',
  'Space Grotesk',
  'Syne',
  'Anton',
  'Bebas Neue',
  'Archivo Black',
  'Oswald',
  'Montserrat',
  'Cormorant Garamond',
  'Fraunces',
  'Outfit',
  'Manrope',
  'Lora',
  'DM Serif Display',
  'Bricolage Grotesque',
  'Pacifico',
  'Righteous',
  'JetBrains Mono',
  'IBM Plex Mono',
  'Work Sans',
  'Nunito',
];

const CATEGORIES = FONT_PAIRING_CATEGORIES.filter(
  (c): c is FontPairingItem['category'] => c !== 'All'
);

export const CustomFontPairingModal: React.FC<CustomFontPairingModalProps> = ({
  open,
  fonts,
  fontsMap,
  seedLayers = null,
  isAdmin = false,
  onClose,
  onSave,
}) => {
  const [name, setName] = useState('');
  const [category, setCategory] = useState<FontPairingItem['category']>('Modern');
  const [headingFont, setHeadingFont] = useState('Playfair Display');
  const [headingWeight, setHeadingWeight] = useState(700);
  const [headingItalic, setHeadingItalic] = useState(false);
  const [headingTransform, setHeadingTransform] = useState<'none' | 'uppercase' | 'lowercase'>('none');
  const [headingLetterSpacing, setHeadingLetterSpacing] = useState(-0.5);
  const [headingLineHeight, setHeadingLineHeight] = useState(1.08);
  const [headingSample, setHeadingSample] = useState('Bold Headline');
  const [bodyFont, setBodyFont] = useState('DM Sans');
  const [bodyWeight, setBodyWeight] = useState(400);
  const [bodyLineHeight, setBodyLineHeight] = useState(1.5);
  const [bodySample, setBodySample] = useState(
    'Paired body copy that balances contrast, clarity, and rhythm for social slides.'
  );
  const [description, setDescription] = useState('');

  const fontNames = useMemo(() => {
    const names = fonts.length > 0 ? fonts.map((f) => f.family) : FALLBACK_FONTS;
    const set = new Set<string>(names);
    set.add(headingFont);
    set.add(bodyFont);
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [fonts, headingFont, bodyFont]);

  useEffect(() => {
    if (!open) return;
    if (seedLayers) {
      const { heading, body } = extractFontPairingRoles(seedLayers);
      setName(`${heading.fontFamily} + ${body.fontFamily}`.slice(0, 60));
      setCategory('Modern');
      setHeadingFont(heading.fontFamily);
      setHeadingWeight(heading.fontWeight);
      setHeadingItalic(heading.isItalic);
      setHeadingTransform(heading.textTransform);
      setHeadingLetterSpacing(heading.letterSpacing);
      setHeadingLineHeight(Math.max(0.7, Math.min(2.5, heading.lineHeight)));
      setHeadingSample(heading.sample);
      setBodyFont(body.fontFamily);
      setBodyWeight(body.fontWeight);
      setBodyLineHeight(Math.max(0.8, Math.min(2.8, body.lineHeight)));
      setBodySample(body.sample);
      setDescription(`${heading.fontFamily} paired with ${body.fontFamily}.`.slice(0, 140));
      return;
    }
    setName('');
    setCategory('Modern');
    setHeadingFont('Playfair Display');
    setHeadingWeight(700);
    setHeadingItalic(false);
    setHeadingTransform('none');
    setHeadingLetterSpacing(-0.5);
    setHeadingLineHeight(1.08);
    setHeadingSample('Bold Headline');
    setBodyFont('DM Sans');
    setBodyWeight(400);
    setBodyLineHeight(1.5);
    setBodySample('Paired body copy that balances contrast, clarity, and rhythm for social slides.');
    setDescription('');
  }, [open, seedLayers]);

  const handleSwapRoles = () => {
    const prevHeading = {
      font: headingFont,
      weight: headingWeight,
      lineHeight: headingLineHeight,
      sample: headingSample,
    };
    setHeadingFont(bodyFont);
    setHeadingWeight(bodyWeight);
    setHeadingItalic(false);
    setHeadingTransform('none');
    setHeadingLetterSpacing(0);
    setHeadingLineHeight(Math.max(0.7, Math.min(2.5, bodyLineHeight)));
    setHeadingSample(bodySample.slice(0, 60));
    setBodyFont(prevHeading.font);
    setBodyWeight(prevHeading.weight);
    setBodyLineHeight(Math.max(0.8, Math.min(2.8, prevHeading.lineHeight)));
    setBodySample(prevHeading.sample.slice(0, 160));
  };

  // Load both selected Google Fonts live for accurate modal preview
  useEffect(() => {
    if (!open) return;
    const hMeta = fontsMap.get(headingFont);
    loadGoogleFont(
      headingFont,
      hMeta
        ? { weights: hMeta.weights, hasItalic: Boolean(hMeta.hasItalic || headingItalic) }
        : headingItalic
          ? { weights: [400, 600, 700], hasItalic: true }
          : undefined
    );
    const bMeta = fontsMap.get(bodyFont);
    loadGoogleFont(bodyFont, bMeta ? { weights: bMeta.weights, hasItalic: bMeta.hasItalic } : undefined);
  }, [open, headingFont, headingItalic, bodyFont, fontsMap]);

  if (!open) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = name.trim().slice(0, 60) || `${headingFont} + ${bodyFont}`.slice(0, 60);
    const pairing: FontPairingItem = {
      id: `fp-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
      name: cleanName,
      category,
      headingFont,
      headingWeight,
      headingItalic,
      headingTransform,
      headingLetterSpacing: Math.max(-20, Math.min(40, headingLetterSpacing)),
      headingLineHeight: Math.max(0.7, Math.min(2.5, headingLineHeight)),
      headingSample: headingSample.trim().slice(0, 60) || 'Headline Sample',
      bodyFont,
      bodyWeight,
      bodyLineHeight: Math.max(0.8, Math.min(2.8, bodyLineHeight)),
      bodySample: bodySample.trim().slice(0, 160) || 'Supporting body text sample.',
      description:
        description.trim().slice(0, 140) || `${headingFont} paired with ${bodyFont}.`.slice(0, 140),
      isCustom: true,
      source: isAdmin ? 'global' : 'local',
      isGlobal: isAdmin || undefined,
      createdAt: Date.now(),
    };
    onSave(pairing);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-[140] bg-black/70 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={onClose}
    >
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-lg rounded-xl bg-[#131713] border border-[#242C24] shadow-2xl overflow-hidden flex flex-col max-h-[90vh]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="h-12 px-4 border-b border-[#242C24] flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2">
            <ALargeSmall className="w-4 h-4 text-[#A3E635]" />
            <h2
              className="text-sm font-semibold text-[#F3F6F1]"
              style={{ fontFamily: '"Plus Jakarta Sans", sans-serif' }}
            >
              Create Font Pairing Preset
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-md text-[#98A695] hover:text-[#F3F6F1] hover:bg-[#1A1F1A] cursor-pointer"
            aria-label="Close font pairing modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto studio-scroll p-4 space-y-3.5">
          {/* Live Preview */}
          <div className="rounded-lg bg-[#090B09] border border-[#242C24] p-4 space-y-1.5">
            <div className="flex items-center justify-between gap-2 text-[10px]">
              <span className="font-medium text-[#A3E635] truncate">
                {name.trim() || 'Untitled Pairing'}
              </span>
              <span className="text-[#637061] shrink-0">{category}</span>
            </div>
            <div
              className="text-[28px] text-[#F3F6F1] leading-tight truncate"
              style={{
                fontFamily: `"${headingFont}", sans-serif`,
                fontWeight: headingWeight,
                fontStyle: headingItalic ? 'italic' : 'normal',
                letterSpacing: `${headingLetterSpacing * 0.45}px`,
                lineHeight: headingLineHeight,
                textTransform: headingTransform,
              }}
            >
              {headingSample || 'Bold Headline'}
            </div>
            <div
              className="text-xs text-[#98A695] line-clamp-2"
              style={{
                fontFamily: `"${bodyFont}", sans-serif`,
                fontWeight: bodyWeight,
                lineHeight: bodyLineHeight,
              }}
            >
              {bodySample || 'Paired body copy preview.'}
            </div>
            <div className="text-[10px] font-mono text-[#637061] pt-1">
              {headingFont} ({headingWeight}
              {headingItalic ? ' Italic' : ''}) + {bodyFont} ({bodyWeight})
            </div>
          </div>

          {seedLayers && (
            <div className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-md bg-[#1A1F1A] border border-[#242C24] text-[11px] text-[#CBD5C8]">
              <span className="truncate">Captured from 2 selected text layers</span>
              <button
                type="button"
                onClick={handleSwapRoles}
                className="h-6 px-2 rounded bg-[#090B09] hover:bg-[#222922] border border-[#242C24] hover:border-[#84CC16]/55 text-[10px] font-medium text-[#A3E635] inline-flex items-center gap-1 shrink-0 cursor-pointer transition-colors"
                title="Swap Heading and Body fonts & samples"
              >
                <ArrowLeftRight className="w-3 h-3" />
                Swap Heading / Body
              </button>
            </div>
          )}

          {isAdmin && (
            <div className="flex items-center gap-2 px-2.5 py-1.5 rounded-md bg-[#84CC16]/10 border border-[#84CC16]/30 text-[11px] text-[#A3E635]">
              <Globe className="w-3.5 h-3.5 shrink-0" />
              <span>Admin account — this pairing will be published as Official for all users.</span>
            </div>
          )}

          {/* Identity */}
          <div className="grid grid-cols-[1.5fr_1fr] gap-2">
            <div>
              <label className="block text-[10px] text-[#7D8C7B] mb-1">Pairing Name</label>
              <input
                type="text"
                value={name}
                maxLength={60}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Studio Editorial"
                className="w-full h-8 px-2.5 rounded-md bg-[#090B09] border border-[#242C24] text-xs text-[#F3F6F1] focus:outline-none focus:border-[#84CC16]"
              />
            </div>
            <div>
              <label className="block text-[10px] text-[#7D8C7B] mb-1">Category</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as FontPairingItem['category'])}
                className="w-full h-8 px-2 rounded-md bg-[#090B09] border border-[#242C24] text-xs text-[#F3F6F1] focus:outline-none focus:border-[#84CC16]"
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Heading Controls */}
          <div className="pt-2 border-t border-[#242C24] space-y-2.5">
            <div className="text-[11px] font-medium text-[#CBD5C8]">Heading Typography</div>
            <div className="grid grid-cols-[1fr_80px] gap-2">
              <select
                value={headingFont}
                onChange={(e) => setHeadingFont(e.target.value)}
                aria-label="Heading font family"
                className="w-full h-8 px-2 rounded-md bg-[#090B09] border border-[#242C24] text-xs text-[#F3F6F1] focus:outline-none focus:border-[#84CC16]"
              >
                {fontNames.map((f) => (
                  <option key={f} value={f}>
                    {f}
                  </option>
                ))}
              </select>
              <select
                value={headingWeight}
                onChange={(e) => setHeadingWeight(Number(e.target.value))}
                aria-label="Heading font weight"
                className="w-full h-8 px-2 rounded-md bg-[#090B09] border border-[#242C24] text-xs font-mono text-[#F3F6F1] focus:outline-none focus:border-[#84CC16]"
              >
                {[300, 400, 500, 600, 700, 800, 900].map((w) => (
                  <option key={w} value={w}>
                    {w}
                  </option>
                ))}
              </select>
            </div>
            <div className="grid grid-cols-[1fr_auto] gap-2 items-center">
              <input
                type="text"
                value={headingSample}
                maxLength={60}
                onChange={(e) => setHeadingSample(e.target.value)}
                placeholder="Heading sample text"
                className="w-full h-8 px-2.5 rounded-md bg-[#090B09] border border-[#242C24] text-xs text-[#F3F6F1] focus:outline-none focus:border-[#84CC16]"
              />
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => setHeadingItalic((v) => !v)}
                  className={`h-8 px-2.5 rounded-md border text-xs italic cursor-pointer ${
                    headingItalic
                      ? 'bg-[#84CC16]/15 border-[#84CC16] text-[#A3E635]'
                      : 'bg-[#090B09] border-[#242C24] text-[#98A695]'
                  }`}
                  title="Toggle italic"
                >
                  I
                </button>
                <select
                  value={headingTransform}
                  onChange={(e) =>
                    setHeadingTransform(e.target.value as 'none' | 'uppercase' | 'lowercase')
                  }
                  aria-label="Heading transform"
                  className="h-8 px-1.5 rounded-md bg-[#090B09] border border-[#242C24] text-[10px] text-[#CBD5C8] focus:outline-none focus:border-[#84CC16]"
                >
                  <option value="none">Normal</option>
                  <option value="uppercase">UPPER</option>
                  <option value="lowercase">lower</option>
                </select>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <div className="flex justify-between text-[10px] text-[#637061] mb-1">
                  <span>Letter Spacing</span>
                  <span className="font-mono tabular-nums text-[#A3E635]">
                    {headingLetterSpacing}
                  </span>
                </div>
                <input
                  type="range"
                  min={-6}
                  max={12}
                  step={0.5}
                  value={headingLetterSpacing}
                  onChange={(e) => setHeadingLetterSpacing(Number(e.target.value))}
                  className="studio-range"
                />
              </div>
              <div>
                <div className="flex justify-between text-[10px] text-[#637061] mb-1">
                  <span>Line Height</span>
                  <span className="font-mono tabular-nums text-[#A3E635]">{headingLineHeight}</span>
                </div>
                <input
                  type="range"
                  min={0.8}
                  max={1.8}
                  step={0.02}
                  value={headingLineHeight}
                  onChange={(e) => setHeadingLineHeight(Number(e.target.value))}
                  className="studio-range"
                />
              </div>
            </div>
          </div>

          {/* Body Controls */}
          <div className="pt-2 border-t border-[#242C24] space-y-2.5">
            <div className="text-[11px] font-medium text-[#CBD5C8]">Body Typography</div>
            <div className="grid grid-cols-[1fr_80px] gap-2">
              <select
                value={bodyFont}
                onChange={(e) => setBodyFont(e.target.value)}
                aria-label="Body font family"
                className="w-full h-8 px-2 rounded-md bg-[#090B09] border border-[#242C24] text-xs text-[#F3F6F1] focus:outline-none focus:border-[#84CC16]"
              >
                {fontNames.map((f) => (
                  <option key={f} value={f}>
                    {f}
                  </option>
                ))}
              </select>
              <select
                value={bodyWeight}
                onChange={(e) => setBodyWeight(Number(e.target.value))}
                aria-label="Body font weight"
                className="w-full h-8 px-2 rounded-md bg-[#090B09] border border-[#242C24] text-xs font-mono text-[#F3F6F1] focus:outline-none focus:border-[#84CC16]"
              >
                {[300, 400, 500, 600, 700].map((w) => (
                  <option key={w} value={w}>
                    {w}
                  </option>
                ))}
              </select>
            </div>
            <textarea
              value={bodySample}
              maxLength={160}
              rows={2}
              onChange={(e) => setBodySample(e.target.value)}
              placeholder="Body sample text"
              className="w-full px-2.5 py-1.5 rounded-md bg-[#090B09] border border-[#242C24] text-xs text-[#F3F6F1] focus:outline-none focus:border-[#84CC16] resize-none"
            />
            <div className="grid grid-cols-2 gap-3">
              <div>
                <div className="flex justify-between text-[10px] text-[#637061] mb-1">
                  <span>Body Line Height</span>
                  <span className="font-mono tabular-nums text-[#A3E635]">{bodyLineHeight}</span>
                </div>
                <input
                  type="range"
                  min={1.0}
                  max={2.2}
                  step={0.05}
                  value={bodyLineHeight}
                  onChange={(e) => setBodyLineHeight(Number(e.target.value))}
                  className="studio-range"
                />
              </div>
              <div>
                <label className="block text-[10px] text-[#637061] mb-1">Notes (optional)</label>
                <input
                  type="text"
                  value={description}
                  maxLength={140}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Short description"
                  className="w-full h-7 px-2 rounded-md bg-[#090B09] border border-[#242C24] text-[11px] text-[#F3F6F1] focus:outline-none focus:border-[#84CC16]"
                />
              </div>
            </div>
          </div>
        </div>

        <div className="h-14 px-4 border-t border-[#242C24] flex items-center justify-end gap-2 shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="h-8 px-3 rounded-md bg-[#090B09] hover:bg-[#1A1F1A] border border-[#242C24] text-xs text-[#CBD5C8] cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="h-8 px-4 rounded-md bg-[#84CC16] hover:bg-[#A3E635] text-[#0A0D07] text-xs font-semibold cursor-pointer"
          >
            {isAdmin ? 'Publish Pairing' : 'Save Pairing'}
          </button>
        </div>
      </form>
    </div>
  );
};
