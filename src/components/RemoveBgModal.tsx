import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Check,
  Eraser,
  Paintbrush,
  RotateCcw,
  Sparkles,
  Undo2,
  Redo2,
  Wand2,
  X,
  ZoomIn,
  ZoomOut,
  FlipHorizontal2,
  Eye,
} from 'lucide-react';
import type { CutoutMaskConfig, ImageLayer } from '../types/editor';
import {
  applyMagicWandErase,
  autoRemoveBackgroundOnMask,
  compositeCutoutToCanvas,
  createWhiteMaskCanvas,
  loadImageElement,
} from '../lib/cutoutMask';

interface RemoveBgModalProps {
  layer: ImageLayer | null;
  onClose: () => void;
  onApply: (layerId: string, cutoutMask: CutoutMaskConfig | undefined) => void;
}

type StudioTool = 'wand' | 'erase' | 'restore';
type BackdropMode = 'checker' | 'dark' | 'light' | 'lime';

export const RemoveBgModal: React.FC<RemoveBgModalProps> = ({
  layer,
  onClose,
  onApply,
}) => {
  const [tool, setTool] = useState<StudioTool>('erase');
  const [autoSensitivity, setAutoSensitivity] = useState(34);
  const [wandTolerance, setWandTolerance] = useState(30);
  const [wandContiguous, setWandContiguous] = useState(true);
  const [brushSize, setBrushSize] = useState(36);
  const [brushHardness, setBrushHardness] = useState(72);
  const [feather, setFeather] = useState(1.5);
  const [edgeShift, setEdgeShift] = useState(0);
  const [invert, setInvert] = useState(false);
  const [backdrop, setBackdrop] = useState<BackdropMode>('checker');
  const [showOriginal, setShowOriginal] = useState(false);
  const [zoom, setZoom] = useState(1);
  const [loading, setLoading] = useState(true);
  const [busyText, setBusyText] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [imgDims, setImgDims] = useState<{ w: number; h: number }>({ w: 600, h: 600 });
  const [cursorPos, setCursorPos] = useState<{ x: number; y: number } | null>(null);
  const [undoCount, setUndoCount] = useState(0);
  const [redoCount, setRedoCount] = useState(0);

  const displayCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const viewportRef = useRef<HTMLDivElement | null>(null);
  const srcImgRef = useRef<HTMLImageElement | null>(null);
  const srcCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const srcImageDataRef = useRef<ImageData | null>(null);
  const maskCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const historyRef = useRef<{ undo: ImageData[]; redo: ImageData[] }>({ undo: [], redo: [] });
  const drawingRef = useRef<{ lastX: number; lastY: number; snapshot: ImageData } | null>(null);

  const refreshHistoryCounts = () => {
    setUndoCount(historyRef.current.undo.length);
    setRedoCount(historyRef.current.redo.length);
  };

  const renderPreview = useCallback(
    (opts?: { feather?: number; edgeShift?: number; invert?: boolean; showOrig?: boolean }) => {
      const display = displayCanvasRef.current;
      const srcCanvas = srcCanvasRef.current;
      const maskCanvas = maskCanvasRef.current;
      if (!display || !srcCanvas || !maskCanvas) return;

      const showOrig = opts?.showOrig ?? showOriginal;
      if (showOrig) {
        const ctx = display.getContext('2d');
        if (ctx) {
          ctx.clearRect(0, 0, display.width, display.height);
          ctx.drawImage(srcCanvas, 0, 0, display.width, display.height);
        }
        return;
      }

      compositeCutoutToCanvas(display, srcCanvas, maskCanvas, {
        feather: opts?.feather ?? feather,
        edgeShift: opts?.edgeShift ?? edgeShift,
        invert: opts?.invert ?? invert,
      });
    },
    [edgeShift, feather, invert, showOriginal]
  );

  // Initialize studio when opened for a layer
  useEffect(() => {
    if (!layer) return;
    let cancelled = false;
    setLoading(true);
    setError(null);
    setShowOriginal(false);
    historyRef.current = { undo: [], redo: [] };
    refreshHistoryCounts();

    const existing = layer.cutoutMask;
    setFeather(existing?.feather ?? 1.5);
    setEdgeShift(existing?.edgeShift ?? 0);
    setInvert(Boolean(existing?.invert));

    (async () => {
      try {
        const img = await loadImageElement(layer.src);
        if (cancelled) return;
        srcImgRef.current = img;

        // Keep working canvas sharp yet snappy for instant brush + morphological edge refine
        const maxWork = 920;
        const scale = Math.min(1, maxWork / Math.max(img.naturalWidth, img.naturalHeight, 1));
        const w = Math.max(1, Math.round(img.naturalWidth * scale));
        const h = Math.max(1, Math.round(img.naturalHeight * scale));

        const srcCanvas = document.createElement('canvas');
        srcCanvas.width = w;
        srcCanvas.height = h;
        const sCtx = srcCanvas.getContext('2d', { willReadFrequently: true });
        if (!sCtx) throw new Error('Could not initialize image canvas.');
        sCtx.drawImage(img, 0, 0, w, h);
        srcCanvasRef.current = srcCanvas;
        srcImageDataRef.current = sCtx.getImageData(0, 0, w, h);

        let mCanvas = createWhiteMaskCanvas(w, h);
        if (existing?.maskDataUrl) {
          try {
            const mImg = await loadImageElement(existing.maskDataUrl);
            const mCtx = mCanvas.getContext('2d', { willReadFrequently: true });
            if (mCtx) {
              mCtx.clearRect(0, 0, w, h);
              mCtx.drawImage(mImg, 0, 0, w, h);
            }
          } catch {
            // Fall back to fresh white mask
          }
        }
        maskCanvasRef.current = mCanvas;
        setImgDims({ w, h });

        // Compute comfortable initial fit zoom inside viewport
        const vp = viewportRef.current;
        if (vp) {
          const fit = Math.min(
            (vp.clientWidth - 64) / w,
            (vp.clientHeight - 64) / h,
            1.4
          );
          setZoom(Math.max(0.25, Math.min(2, fit)));
        }

        setLoading(false);
      } catch (err) {
        if (!cancelled) {
          setError((err as Error).message || 'Could not load photo.');
          setLoading(false);
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [layer]);

  // Re-render preview whenever dimensions or refinement sliders change
  useEffect(() => {
    if (!loading) {
      renderPreview();
    }
  }, [loading, imgDims, feather, edgeShift, invert, showOriginal, renderPreview]);

  const pushUndoSnapshot = (snap: ImageData) => {
    const h = historyRef.current;
    h.undo.push(snap);
    if (h.undo.length > 25) h.undo.shift();
    h.redo = [];
    refreshHistoryCounts();
  };

  const captureMaskSnapshot = (): ImageData | null => {
    const m = maskCanvasRef.current;
    if (!m) return null;
    const ctx = m.getContext('2d', { willReadFrequently: true });
    if (!ctx) return null;
    return ctx.getImageData(0, 0, m.width, m.height);
  };

  const handleUndo = useCallback(() => {
    const h = historyRef.current;
    const m = maskCanvasRef.current;
    if (!m || h.undo.length === 0) return;
    const cur = captureMaskSnapshot();
    const prev = h.undo.pop()!;
    if (cur) h.redo.push(cur);
    const ctx = m.getContext('2d');
    if (ctx) ctx.putImageData(prev, 0, 0);
    refreshHistoryCounts();
    renderPreview();
  }, [renderPreview]);

  const handleRedo = useCallback(() => {
    const h = historyRef.current;
    const m = maskCanvasRef.current;
    if (!m || h.redo.length === 0) return;
    const cur = captureMaskSnapshot();
    const next = h.redo.pop()!;
    if (cur) h.undo.push(cur);
    const ctx = m.getContext('2d');
    if (ctx) ctx.putImageData(next, 0, 0);
    refreshHistoryCounts();
    renderPreview();
  }, [renderPreview]);

  const handleAutoRemove = () => {
    const srcData = srcImageDataRef.current;
    const m = maskCanvasRef.current;
    if (!srcData || !m) return;
    setBusyText('Detecting background...');
    window.requestAnimationFrame(() => {
      const snap = captureMaskSnapshot();
      if (snap) pushUndoSnapshot(snap);
      autoRemoveBackgroundOnMask(srcData, m, autoSensitivity);
      setShowOriginal(false);
      renderPreview({ showOrig: false });
      setBusyText(null);
    });
  };

  const handleResetMask = () => {
    const m = maskCanvasRef.current;
    if (!m) return;
    const snap = captureMaskSnapshot();
    if (snap) pushUndoSnapshot(snap);
    const ctx = m.getContext('2d');
    if (ctx) {
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, m.width, m.height);
    }
    setFeather(0);
    setEdgeShift(0);
    setInvert(false);
    setShowOriginal(false);
    renderPreview({ feather: 0, edgeShift: 0, invert: false, showOrig: false });
  };

  const stampBrush = (x: number, y: number, mode: 'erase' | 'restore') => {
    const m = maskCanvasRef.current;
    if (!m) return;
    const ctx = m.getContext('2d');
    if (!ctx) return;
    const r = Math.max(2, brushSize / 2);
    const hardStop = Math.max(0, Math.min(0.98, brushHardness / 100));
    const color = mode === 'erase' ? '0, 0, 0' : '255, 255, 255';
    const grad = ctx.createRadialGradient(x, y, r * hardStop, x, y, r);
    grad.addColorStop(0, `rgba(${color}, 1)`);
    grad.addColorStop(1, `rgba(${color}, 0)`);
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  };

  const toImageCoords = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / Math.max(1, rect.width)) * imgDims.w;
    const y = ((e.clientY - rect.top) / Math.max(1, rect.height)) * imgDims.h;
    return { x, y };
  };

  const handleCanvasPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (loading || e.button !== 0) return;
    e.stopPropagation();
    const pt = toImageCoords(e);

    if (tool === 'wand') {
      const srcData = srcImageDataRef.current;
      const m = maskCanvasRef.current;
      if (!srcData || !m) return;
      const snap = captureMaskSnapshot();
      if (snap) pushUndoSnapshot(snap);
      applyMagicWandErase(srcData, m, pt.x, pt.y, wandTolerance, wandContiguous);
      setShowOriginal(false);
      renderPreview({ showOrig: false });
      return;
    }

    const snap = captureMaskSnapshot();
    if (!snap) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    drawingRef.current = { lastX: pt.x, lastY: pt.y, snapshot: snap };
    stampBrush(pt.x, pt.y, tool);
    renderPreview({ showOrig: false });
  };

  const handleCanvasPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    setCursorPos({ x: e.clientX - rect.left, y: e.clientY - rect.top });
    const d = drawingRef.current;
    if (!d || (tool !== 'erase' && tool !== 'restore')) return;
    const pt = toImageCoords(e);
    const dist = Math.hypot(pt.x - d.lastX, pt.y - d.lastY);
    const step = Math.max(1.5, brushSize * 0.14);
    const steps = Math.max(1, Math.ceil(dist / step));
    for (let i = 1; i <= steps; i++) {
      const t = i / steps;
      stampBrush(d.lastX + (pt.x - d.lastX) * t, d.lastY + (pt.y - d.lastY) * t, tool);
    }
    d.lastX = pt.x;
    d.lastY = pt.y;
    renderPreview({ showOrig: false });
  };

  const handleCanvasPointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const d = drawingRef.current;
    if (!d) return;
    drawingRef.current = null;
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // ignore
    }
    pushUndoSnapshot(d.snapshot);
  };

  useEffect(() => {
    if (!layer) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      } else if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) handleRedo();
        else handleUndo();
      } else if (e.key === '[') {
        setBrushSize((s) => Math.max(4, s - 6));
      } else if (e.key === ']') {
        setBrushSize((s) => Math.min(180, s + 6));
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleRedo, handleUndo, layer, onClose]);

  const handleApplyCutout = () => {
    if (!layer || !maskCanvasRef.current) return;
    const maskDataUrl = maskCanvasRef.current.toDataURL('image/png');
    onApply(layer.id, {
      enabled: true,
      maskDataUrl,
      feather,
      edgeShift,
      invert,
    });
    onClose();
  };

  if (!layer) return null;

  const dispW = Math.round(imgDims.w * zoom);
  const dispH = Math.round(imgDims.h * zoom);
  const brushScreenDiameter = Math.max(6, brushSize * zoom);

  const backdropStyle: React.CSSProperties =
    backdrop === 'checker'
      ? {
          backgroundImage:
            'linear-gradient(45deg, #1E241E 25%, transparent 25%), linear-gradient(-45deg, #1E241E 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #1E241E 75%), linear-gradient(-45deg, transparent 75%, #1E241E 75%)',
          backgroundSize: '18px 18px',
          backgroundPosition: '0 0, 0 9px, 9px -9px, -9px 0',
          backgroundColor: '#121612',
        }
      : backdrop === 'light'
        ? { backgroundColor: '#F3F6F1' }
        : backdrop === 'lime'
          ? { backgroundColor: '#84CC16' }
          : { backgroundColor: '#090B09' };

  return (
    <div className="fixed inset-0 z-50 bg-[#090B09]/96 backdrop-blur-md flex flex-col text-[#F3F6F1] select-none">
      {/* Top Header */}
      <div className="h-13 shrink-0 px-4 border-b border-[#242C24] bg-[#131713] flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-7 h-7 rounded-lg bg-[#84CC16]/15 border border-[#84CC16]/40 flex items-center justify-center shrink-0">
            <Sparkles className="w-3.5 h-3.5 text-[#A3E635]" />
          </div>
          <div className="min-w-0">
            <div className="text-xs font-semibold truncate">Remove Background Studio</div>
            <div className="text-[10px] text-[#98A695] truncate">
              {layer.name} · Non-destructive mask
            </div>
          </div>
        </div>

        {/* Backdrop & Compare Controls */}
        <div className="hidden md:flex items-center gap-2">
          <div className="flex items-center gap-1 p-0.5 rounded-lg bg-[#090B09] border border-[#242C24]">
            {(
              [
                ['checker', 'Grid'],
                ['dark', 'Dark'],
                ['light', 'Light'],
                ['lime', 'Lime'],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => setBackdrop(id)}
                className={`h-6 px-2 rounded text-[10px] font-medium cursor-pointer transition-colors ${
                  backdrop === id
                    ? 'bg-[#242C24] text-[#F3F6F1]'
                    : 'text-[#98A695] hover:text-[#F3F6F1]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onPointerDown={() => setShowOriginal(true)}
            onPointerUp={() => setShowOriginal(false)}
            onPointerLeave={() => setShowOriginal(false)}
            className="h-7 px-2.5 rounded-lg border border-[#242C24] bg-[#1A1F1A] hover:border-[#84CC16]/60 text-[10.5px] font-medium text-[#CBD5C8] inline-flex items-center gap-1.5 cursor-pointer"
            title="Hold to compare with original photo"
          >
            <Eye className="w-3 h-3 text-[#A3E635]" />
            Hold Original
          </button>
        </div>

        {/* Right Actions */}
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={handleUndo}
            disabled={undoCount === 0}
            className="h-7 w-7 rounded-md border border-[#242C24] bg-[#1A1F1A] hover:bg-[#242C24] disabled:opacity-35 flex items-center justify-center cursor-pointer"
            title="Undo (Ctrl+Z)"
          >
            <Undo2 className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={handleRedo}
            disabled={redoCount === 0}
            className="h-7 w-7 rounded-md border border-[#242C24] bg-[#1A1F1A] hover:bg-[#242C24] disabled:opacity-35 flex items-center justify-center cursor-pointer"
            title="Redo (Ctrl+Shift+Z)"
          >
            <Redo2 className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={onClose}
            className="h-7 px-2.5 rounded-md border border-[#242C24] bg-[#1A1F1A] hover:bg-[#242C24] text-[11px] font-medium text-[#CBD5C8] cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleApplyCutout}
            disabled={loading}
            className="h-7 px-3 rounded-md bg-[#84CC16] hover:bg-[#A3E635] disabled:opacity-50 text-[#0A0D07] text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer"
          >
            <Check className="w-3.5 h-3.5" />
            Apply Cutout
          </button>
          <button
            type="button"
            onClick={onClose}
            className="h-7 w-7 rounded-md hover:bg-[#1A1F1A] text-[#98A695] hover:text-[#F3F6F1] flex items-center justify-center cursor-pointer"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Main 3-Column Studio Body */}
      <div className="flex-1 min-h-0 flex">
        {/* Left Tools Rail */}
        <div className="w-[232px] shrink-0 border-r border-[#242C24] bg-[#131713] p-3 overflow-y-auto space-y-4 hidden sm:block">
          {/* One-Click Auto Remove */}
          <div className="rounded-lg bg-[#090B09] border border-[#242C24] p-2.5 space-y-2.5">
            <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[#F3F6F1]">
              <Sparkles className="w-3.5 h-3.5 text-[#A3E635]" />
              <span>Smart Auto-Remove</span>
            </div>
            <p className="text-[10px] text-[#98A695] leading-relaxed">
              Detects outer backdrop colors instantly on your device with no API key required.
            </p>
            <div className="space-y-1">
              <div className="flex items-center justify-between text-[10px]">
                <span className="text-[#98A695]">Sensitivity</span>
                <span className="font-mono tabular-nums text-[#F3F6F1]">{autoSensitivity}</span>
              </div>
              <input
                type="range"
                min={10}
                max={80}
                value={autoSensitivity}
                onChange={(e) => setAutoSensitivity(Number(e.target.value))}
                className="w-full h-1.5 bg-[#1A1F1A] rounded-lg appearance-none cursor-pointer accent-[#84CC16]"
              />
            </div>
            <button
              type="button"
              disabled={loading || Boolean(busyText)}
              onClick={handleAutoRemove}
              className="w-full h-8 rounded-md bg-[#84CC16] hover:bg-[#A3E635] disabled:opacity-50 text-[#0A0D07] text-[11px] font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
            >
              <Sparkles className="w-3.5 h-3.5" />
              {busyText || 'Auto-Remove BG'}
            </button>
          </div>

          {/* Tool Selector */}
          <div className="space-y-1.5">
            <div className="text-[10px] uppercase tracking-wider text-[#637061] font-medium px-0.5">
              Touch-Up Tools
            </div>
            <div className="grid grid-cols-1 gap-1.5">
              {(
                [
                  { id: 'wand', icon: Wand2, label: 'Magic Wand', hint: 'Click color to erase' },
                  { id: 'erase', icon: Eraser, label: 'Erase Brush', hint: 'Remove stray pixels' },
                  { id: 'restore', icon: Paintbrush, label: 'Restore Brush', hint: 'Paint original back' },
                ] as const
              ).map(({ id, icon: Icon, label, hint }) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setTool(id)}
                  className={`px-2.5 py-2 rounded-lg border text-left flex items-center gap-2.5 cursor-pointer transition-colors ${
                    tool === id
                      ? 'bg-[#84CC16]/15 border-[#84CC16] text-[#F3F6F1]'
                      : 'bg-[#090B09] border-[#242C24] text-[#CBD5C8] hover:border-[#313B31]'
                  }`}
                >
                  <Icon
                    className={`w-4 h-4 shrink-0 ${
                      tool === id ? 'text-[#A3E635]' : 'text-[#98A695]'
                    }`}
                  />
                  <div className="min-w-0">
                    <div className="text-[11px] font-medium leading-tight">{label}</div>
                    <div className="text-[9.5px] text-[#637061] truncate">{hint}</div>
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* Tool-Specific Controls */}
          {tool === 'wand' ? (
            <div className="rounded-lg bg-[#090B09] border border-[#242C24] p-2.5 space-y-2.5">
              <div className="space-y-1">
                <div className="flex items-center justify-between text-[10px]">
                  <span className="text-[#98A695]">Wand Tolerance</span>
                  <span className="font-mono tabular-nums text-[#F3F6F1]">{wandTolerance}</span>
                </div>
                <input
                  type="range"
                  min={5}
                  max={85}
                  value={wandTolerance}
                  onChange={(e) => setWandTolerance(Number(e.target.value))}
                  className="w-full h-1.5 bg-[#1A1F1A] rounded-lg appearance-none cursor-pointer accent-[#84CC16]"
                />
              </div>
              <label className="flex items-center justify-between text-[10.5px] text-[#CBD5C8] cursor-pointer">
                <span>Contiguous region</span>
                <input
                  type="checkbox"
                  checked={wandContiguous}
                  onChange={(e) => setWandContiguous(e.target.checked)}
                  className="w-3.5 h-3.5 accent-[#84CC16] cursor-pointer"
                />
              </label>
            </div>
          ) : (
            <div className="rounded-lg bg-[#090B09] border border-[#242C24] p-2.5 space-y-2.5">
              <div className="space-y-1">
                <div className="flex items-center justify-between text-[10px]">
                  <span className="text-[#98A695]">Brush Size</span>
                  <span className="font-mono tabular-nums text-[#F3F6F1]">{brushSize}px</span>
                </div>
                <input
                  type="range"
                  min={4}
                  max={180}
                  value={brushSize}
                  onChange={(e) => setBrushSize(Number(e.target.value))}
                  className="w-full h-1.5 bg-[#1A1F1A] rounded-lg appearance-none cursor-pointer accent-[#84CC16]"
                />
              </div>
              <div className="space-y-1">
                <div className="flex items-center justify-between text-[10px]">
                  <span className="text-[#98A695]">Hardness</span>
                  <span className="font-mono tabular-nums text-[#F3F6F1]">{brushHardness}%</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={brushHardness}
                  onChange={(e) => setBrushHardness(Number(e.target.value))}
                  className="w-full h-1.5 bg-[#1A1F1A] rounded-lg appearance-none cursor-pointer accent-[#84CC16]"
                />
              </div>
              <div className="text-[9.5px] text-[#637061]">
                Tip: Press <span className="font-mono text-[#CBD5C8]">[</span> / <span className="font-mono text-[#CBD5C8]">]</span> to resize brush
              </div>
            </div>
          )}
        </div>

        {/* Center Live Preview Viewport */}
        <div
          ref={viewportRef}
          className="flex-1 min-w-0 relative overflow-auto flex items-center justify-center p-6 bg-[#0B0E0B]"
        >
          {loading ? (
            <div className="text-xs text-[#98A695]">Loading photo...</div>
          ) : error ? (
            <div className="text-xs text-[#F87171]">{error}</div>
          ) : (
            <div
              className="relative shadow-[0_24px_80px_rgba(0,0,0,0.8)] border border-[#242C24] overflow-hidden shrink-0"
              style={{ ...backdropStyle, width: dispW, height: dispH }}
            >
              <canvas
                ref={displayCanvasRef}
                width={imgDims.w}
                height={imgDims.h}
                onPointerDown={handleCanvasPointerDown}
                onPointerMove={handleCanvasPointerMove}
                onPointerUp={handleCanvasPointerUp}
                onPointerCancel={handleCanvasPointerUp}
                onPointerLeave={() => setCursorPos(null)}
                style={{ width: dispW, height: dispH }}
                className={`block touch-none ${
                  tool === 'wand' ? 'cursor-crosshair' : 'cursor-none'
                }`}
              />

              {/* Live Brush Cursor Ring */}
              {(tool === 'erase' || tool === 'restore') && cursorPos && (
                <div
                  style={{
                    left: cursorPos.x,
                    top: cursorPos.y,
                    width: brushScreenDiameter,
                    height: brushScreenDiameter,
                    transform: 'translate(-50%, -50%)',
                  }}
                  className={`pointer-events-none absolute rounded-full border-2 ${
                    tool === 'erase'
                      ? 'border-[#F87171] bg-[#F87171]/10'
                      : 'border-[#A3E635] bg-[#A3E635]/10'
                  }`}
                />
              )}
            </div>
          )}

          {/* Bottom Zoom Bar */}
          <div className="fixed bottom-4 left-1/2 -translate-x-1/2 flex items-center gap-1 px-2 py-1 rounded-lg bg-[#131713]/95 border border-[#242C24] shadow-xl text-[10.5px]">
            <button
              type="button"
              onClick={() => setZoom((z) => Math.max(0.25, Math.round((z - 0.15) * 100) / 100))}
              className="w-6 h-6 rounded hover:bg-[#1E251E] flex items-center justify-center cursor-pointer"
              title="Zoom out"
            >
              <ZoomOut className="w-3.5 h-3.5" />
            </button>
            <span className="font-mono tabular-nums px-1.5 text-[#CBD5C8] min-w-[44px] text-center">
              {Math.round(zoom * 100)}%
            </span>
            <button
              type="button"
              onClick={() => setZoom((z) => Math.min(3, Math.round((z + 0.15) * 100) / 100))}
              className="w-6 h-6 rounded hover:bg-[#1E251E] flex items-center justify-center cursor-pointer"
              title="Zoom in"
            >
              <ZoomIn className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Right Edge Refinement Panel */}
        <div className="w-[232px] shrink-0 border-l border-[#242C24] bg-[#131713] p-3 overflow-y-auto space-y-4 hidden md:block">
          <div className="space-y-3">
            <div className="text-[10px] uppercase tracking-wider text-[#637061] font-medium px-0.5">
              Edge Refinement
            </div>

            <div className="rounded-lg bg-[#090B09] border border-[#242C24] p-2.5 space-y-3">
              <div className="space-y-1">
                <div className="flex items-center justify-between text-[10px]">
                  <span className="text-[#98A695]">Feather Edges</span>
                  <span className="font-mono tabular-nums text-[#F3F6F1]">
                    {feather.toFixed(1)}px
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={24}
                  step={0.5}
                  value={feather}
                  onChange={(e) => setFeather(Number(e.target.value))}
                  className="w-full h-1.5 bg-[#1A1F1A] rounded-lg appearance-none cursor-pointer accent-[#84CC16]"
                />
              </div>

              <div className="space-y-1">
                <div className="flex items-center justify-between text-[10px]">
                  <span className="text-[#98A695]">Edge Refine (Shift)</span>
                  <span className="font-mono tabular-nums text-[#F3F6F1]">
                    {edgeShift > 0 ? `+${edgeShift}` : edgeShift}px
                  </span>
                </div>
                <input
                  type="range"
                  min={-10}
                  max={10}
                  step={1}
                  value={edgeShift}
                  onChange={(e) => setEdgeShift(Number(e.target.value))}
                  className="w-full h-1.5 bg-[#1A1F1A] rounded-lg appearance-none cursor-pointer accent-[#84CC16]"
                />
                <div className="flex items-center justify-between text-[9px] text-[#637061]">
                  <span>Contract</span>
                  <span>Expand</span>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setInvert((v) => !v)}
                className={`w-full h-7 px-2.5 rounded-md border text-[10.5px] font-medium inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
                  invert
                    ? 'bg-[#84CC16]/15 border-[#84CC16] text-[#A3E635]'
                    : 'bg-[#131713] border-[#242C24] text-[#CBD5C8] hover:border-[#313B31]'
                }`}
              >
                <FlipHorizontal2 className="w-3 h-3" />
                {invert ? 'Mask Inverted' : 'Invert Mask'}
              </button>
            </div>
          </div>

          <div className="space-y-2 pt-2 border-t border-[#242C24]">
            <button
              type="button"
              onClick={handleResetMask}
              className="w-full h-8 rounded-md border border-[#242C24] bg-[#090B09] hover:border-[#313B31] text-[11px] font-medium text-[#CBD5C8] hover:text-[#F3F6F1] inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset to Original
            </button>

            {layer.cutoutMask && (
              <button
                type="button"
                onClick={() => {
                  onApply(layer.id, undefined);
                  onClose();
                }}
                className="w-full h-8 rounded-md border border-[#3B1E1E] bg-[#1A1111] hover:bg-[#2A1619] text-[11px] font-medium text-[#FCA5A5] cursor-pointer"
              >
                Remove Cutout Mask
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
