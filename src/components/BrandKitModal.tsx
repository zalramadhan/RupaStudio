import React, { useEffect, useRef, useState } from 'react';
import {
  Cloud,
  HardDrive,
  ImagePlus,
  Loader2,
  Palette,
  Pipette,
  Plus,
  Save,
  Trash2,
  X,
} from 'lucide-react';
import type { BrandKit, GoogleFontMeta } from '../types/editor';
import { compressBrandLogo } from '../lib/imageUtils';
import { GoogleFontPicker } from './GoogleFontPicker';

interface BrandKitModalProps {
  open: boolean;
  onClose: () => void;
  brandKit: BrandKit;
  fonts: GoogleFontMeta[];
  fontsLoading: boolean;
  fontsSource: 'live' | 'fallback';
  cloudConnected: boolean;
  onSaveBrandKit: (kit: BrandKit) => Promise<void>;
  onInsertLogo: (logoSrc: string, width: number, height: number, name: string) => void;
}

export const BrandKitModal: React.FC<BrandKitModalProps> = ({
  open,
  onClose,
  brandKit,
  fonts,
  fontsLoading,
  fontsSource,
  cloudConnected,
  onSaveBrandKit,
  onInsertLogo,
}) => {
  const [draft, setDraft] = useState<BrandKit>(brandKit);
  const [newColor, setNewColor] = useState('#84CC16');
  const [saving, setSaving] = useState(false);
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const logoInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (open) {
      setDraft({ ...brandKit, colors: [...brandKit.colors] });
      setError(null);
    }
  }, [open, brandKit]);

  if (!open) return null;

  const canEyeDrop = typeof window !== 'undefined' && 'EyeDropper' in window;

  const handleAddColor = (hex: string) => {
    const clean = hex.trim().toUpperCase();
    if (!/^#[0-9A-F]{6}$/i.test(clean)) return;
    if (draft.colors.some((c) => c.toUpperCase() === clean)) return;
    if (draft.colors.length >= 24) {
      setError('Maksimal 24 warna dalam Brand Kit.');
      return;
    }
    setError(null);
    setDraft((prev) => ({ ...prev, colors: [...prev.colors, clean] }));
  };

  const handleEyeDropper = async () => {
    try {
      const EyeDropperCtor = (
        window as unknown as {
          EyeDropper?: new () => { open: () => Promise<{ sRGBHex: string }> };
        }
      ).EyeDropper;
      if (!EyeDropperCtor) return;
      const dropper = new EyeDropperCtor();
      const result = await dropper.open();
      if (result?.sRGBHex) {
        setNewColor(result.sRGBHex.toUpperCase());
        handleAddColor(result.sRGBHex);
      }
    } catch {
      // User cancelled eyedropper
    }
  };

  const handleUploadLogo = async (file: File) => {
    setError(null);
    setUploadingLogo(true);
    try {
      const prepared = await compressBrandLogo(file);
      setDraft((prev) => ({
        ...prev,
        logoSrc: prepared.dataUrl,
        logoWidth: prepared.naturalWidth,
        logoHeight: prepared.naturalHeight,
      }));
    } catch (err) {
      setError((err as Error).message || 'Gagal memproses logo.');
    } finally {
      setUploadingLogo(false);
      if (logoInputRef.current) logoInputRef.current.value = '';
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSaving(true);
    try {
      await onSaveBrandKit({
        ...draft,
        brandName: draft.brandName.trim().slice(0, 60),
        updatedAt: Date.now(),
      });
      onClose();
    } catch (err) {
      setError((err as Error).message || 'Gagal menyimpan Brand Kit.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={onClose}
    >
      <input
        ref={logoInputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) void handleUploadLogo(f);
        }}
      />

      <div
        className="w-full max-w-lg max-h-[86dvh] flex flex-col rounded-xl bg-[#131713] border border-[#242C24] shadow-[0_24px_80px_rgba(0,0,0,0.8)] overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-4 border-b border-[#242C24] flex items-center justify-between shrink-0">
          <div>
            <h2
              className="text-sm font-semibold text-[#F3F6F1] flex items-center gap-2"
              style={{ fontFamily: '"Plus Jakarta Sans", sans-serif' }}
            >
              <Palette className="w-4 h-4 text-[#A3E635]" />
              Brand Kit
            </h2>
            <p className="text-[11px] text-[#98A695] mt-0.5 flex items-center gap-1.5">
              {cloudConnected ? (
                <>
                  <Cloud className="w-3 h-3 text-[#A3E635]" />
                  <span>Tersinkron ke cloud Google</span>
                </>
              ) : (
                <>
                  <HardDrive className="w-3 h-3" />
                  <span>Tersimpan lokal di browser</span>
                </>
              )}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-[#98A695] hover:text-[#F3F6F1] rounded-md hover:bg-[#1A1F1A] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSave} className="flex-1 overflow-y-auto studio-scroll p-5 space-y-5">
          {/* Brand Name */}
          <label className="block space-y-1.5">
            <span className="text-xs font-medium text-[#CBD5C8]">Nama Brand</span>
            <input
              type="text"
              maxLength={60}
              value={draft.brandName}
              onChange={(e) => setDraft((prev) => ({ ...prev, brandName: e.target.value }))}
              placeholder="Mis. Rupa Studio"
              className="w-full h-9 px-3 rounded-lg bg-[#090B09] border border-[#242C24] focus:border-[#84CC16] outline-none text-xs text-[#F3F6F1] placeholder:text-[#637061]"
            />
          </label>

          {/* Logo */}
          <div className="space-y-2 pt-3 border-t border-[#242C24]">
            <span className="text-xs font-medium text-[#CBD5C8]">Logo Brand</span>
            <div className="flex items-center gap-3">
              <div className="w-16 h-16 rounded-lg border border-[#242C24] checkerboard-bg flex items-center justify-center overflow-hidden shrink-0">
                {draft.logoSrc ? (
                  <img
                    src={draft.logoSrc}
                    alt="Logo brand"
                    className="max-w-full max-h-full object-contain p-1"
                  />
                ) : (
                  <ImagePlus className="w-5 h-5 text-[#4C594B]" />
                )}
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={uploadingLogo}
                  onClick={() => logoInputRef.current?.click()}
                  className="h-8 px-3 rounded-lg bg-[#1A1F1A] hover:bg-[#222922] border border-[#242C24] text-xs font-medium text-[#F3F6F1] inline-flex items-center gap-1.5 cursor-pointer"
                >
                  {uploadingLogo ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <ImagePlus className="w-3.5 h-3.5 text-[#A3E635]" />
                  )}
                  {draft.logoSrc ? 'Ganti Logo' : 'Unggah Logo'}
                </button>
                {draft.logoSrc && (
                  <>
                    <button
                      type="button"
                      onClick={() =>
                        onInsertLogo(
                          draft.logoSrc!,
                          draft.logoWidth || 240,
                          draft.logoHeight || 240,
                          draft.brandName ? `Logo ${draft.brandName}` : 'Logo Brand'
                        )
                      }
                      className="h-8 px-3 rounded-lg bg-[#84CC16]/15 hover:bg-[#84CC16]/25 border border-[#84CC16]/45 text-xs font-medium text-[#A3E635] cursor-pointer"
                    >
                      Pasang di Kanvas
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setDraft((prev) => ({
                          ...prev,
                          logoSrc: undefined,
                          logoWidth: undefined,
                          logoHeight: undefined,
                        }))
                      }
                      className="p-1.5 text-[#98A695] hover:text-[#FCA5A5] cursor-pointer"
                      title="Hapus logo"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </>
                )}
              </div>
            </div>
          </div>

          {/* Colors Palette */}
          <div className="space-y-2.5 pt-3 border-t border-[#242C24]">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-[#CBD5C8]">Palet Warna Brand</span>
              <span className="text-[10px] font-mono tabular-nums text-[#637061]">
                {draft.colors.length}/24
              </span>
            </div>

            <div className="flex items-center gap-2">
              <label className="flex items-center gap-2 h-8 px-2.5 rounded-lg bg-[#090B09] border border-[#242C24] cursor-pointer">
                <input
                  type="color"
                  value={newColor}
                  onChange={(e) => setNewColor(e.target.value.toUpperCase())}
                  className="w-4 h-4 bg-transparent border-0 p-0 cursor-pointer"
                />
                <span className="text-xs font-mono text-[#E3E9E0] uppercase">{newColor}</span>
              </label>
              <button
                type="button"
                onClick={() => handleAddColor(newColor)}
                className="h-8 px-3 rounded-lg bg-[#1A1F1A] hover:bg-[#222922] border border-[#242C24] text-xs font-medium text-[#F3F6F1] inline-flex items-center gap-1 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5 text-[#A3E635]" />
                Tambah
              </button>
              {canEyeDrop && (
                <button
                  type="button"
                  onClick={() => void handleEyeDropper()}
                  className="h-8 px-2.5 rounded-lg bg-[#1A1F1A] hover:bg-[#222922] border border-[#242C24] text-xs text-[#CBD5C8] inline-flex items-center gap-1 cursor-pointer"
                  title="Ambil warna dari layar"
                >
                  <Pipette className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {draft.colors.length === 0 ? (
              <p className="text-[11px] text-[#637061]">
                Tambahkan warna favorit brand agar langsung muncul di pemilih warna panel kanan.
              </p>
            ) : (
              <div className="grid grid-cols-6 gap-2">
                {draft.colors.map((hex) => (
                  <div key={hex} className="group relative">
                    <div
                      className="h-8 rounded-md border border-white/15"
                      style={{ backgroundColor: hex }}
                      title={hex}
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setDraft((prev) => ({
                          ...prev,
                          colors: prev.colors.filter((c) => c !== hex),
                        }))
                      }
                      className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-black/85 border border-white/20 text-white flex items-center justify-center opacity-100 lg:opacity-0 lg:group-hover:opacity-100 transition-opacity cursor-pointer"
                      aria-label={`Hapus ${hex}`}
                    >
                      <X className="w-2.5 h-2.5" />
                    </button>
                    <div className="text-[9px] font-mono text-[#637061] text-center mt-0.5 truncate">
                      {hex}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Fonts Pairing */}
          <div className="space-y-3 pt-3 border-t border-[#242C24]">
            <span className="text-xs font-medium text-[#CBD5C8]">Pasangan Font Utama</span>
            <div className="space-y-2">
              <div>
                <div className="text-[11px] text-[#98A695] mb-1">Font Judul (Primary)</div>
                <GoogleFontPicker
                  fonts={fonts}
                  loading={fontsLoading}
                  source={fontsSource}
                  value={draft.primaryFont}
                  onChange={(fam) => setDraft((prev) => ({ ...prev, primaryFont: fam }))}
                />
              </div>
              <div>
                <div className="text-[11px] text-[#98A695] mb-1">Font Isi (Secondary)</div>
                <GoogleFontPicker
                  fonts={fonts}
                  loading={fontsLoading}
                  source={fontsSource}
                  value={draft.secondaryFont}
                  onChange={(fam) => setDraft((prev) => ({ ...prev, secondaryFont: fam }))}
                />
              </div>
            </div>
          </div>

          {error && <p className="text-xs text-[#F87171]">{error}</p>}

          <div className="flex items-center justify-end gap-2 pt-2 border-t border-[#242C24]">
            <button
              type="button"
              onClick={onClose}
              className="px-3.5 py-2 text-xs font-medium text-[#CBD5C8] hover:text-[#F3F6F1] bg-[#1A1F1A] hover:bg-[#222922] border border-[#242C24] rounded-lg cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-4 py-2 text-xs font-semibold text-[#0A0D07] bg-[#84CC16] hover:bg-[#A3E635] disabled:opacity-50 rounded-lg inline-flex items-center gap-1.5 cursor-pointer"
            >
              {saving ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Save className="w-3.5 h-3.5" />
              )}
              Simpan Brand Kit
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
