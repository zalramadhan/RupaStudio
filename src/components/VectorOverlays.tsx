import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  MousePointer2,
  PenTool,
  Plus,
  Minus,
  Spline,
  Wand2,
  RotateCcw,
} from 'lucide-react';
import type { ShapeLayer } from '../types/editor';
import {
  autoSmoothAndSimplifyPath,
  bendSegmentAt,
  buildSvgPathData,
  computeCornerInfo,
  denormalizePathNodes,
  findClosestPointOnPath,
  hasHandle,
  insertNodeOnPath,
  normalizeCanvasPathNodes,
  roundSharpPathCorner,
  snapAngle45,
  type AbsPathNode,
  type CornerHandleInfo,
  type NormalizedPathResult,
} from '../lib/vectorPath';

// ---------------------------------------------------------------------------
// 1. Illustrator-Style Live Corner Radius Overlay (single selected rect)
// ---------------------------------------------------------------------------

interface LiveCornerOverlayProps {
  layer: ShapeLayer;
  zoom: number;
  onUpdateLive: (id: string, patch: Partial<ShapeLayer>) => void;
  onCommit: (id: string, patch: Partial<ShapeLayer>) => void;
}

const CORNER_NAMES = ['TL', 'TR', 'BR', 'BL'] as const;

export const LiveCornerOverlay: React.FC<LiveCornerOverlayProps> = ({
  layer,
  zoom,
  onUpdateLive,
  onCommit,
}) => {
  const [dragState, setDragState] = useState<{
    cornerIdx: 0 | 1 | 2 | 3;
    singleMode: boolean;
    value: number;
    pointerX: number;
    pointerY: number;
  } | null>(null);

  const dragRef = useRef<{
    cornerIdx: 0 | 1 | 2 | 3;
    startClientX: number;
    startClientY: number;
    startRadius: number;
    baseRadii: [number, number, number, number];
    rad: number;
    maxR: number;
    lastPatch: Partial<ShapeLayer> | null;
  } | null>(null);

  const maxR = Math.max(0, Math.min(layer.width, layer.height) / 2);
  const radii: [number, number, number, number] = layer.cornerRadii
    ? [
        Math.max(0, Math.min(layer.cornerRadii[0], maxR)),
        Math.max(0, Math.min(layer.cornerRadii[1], maxR)),
        Math.max(0, Math.min(layer.cornerRadii[2], maxR)),
        Math.max(0, Math.min(layer.cornerRadii[3], maxR)),
      ]
    : [
        Math.max(0, Math.min(layer.cornerRadius || 0, maxR)),
        Math.max(0, Math.min(layer.cornerRadius || 0, maxR)),
        Math.max(0, Math.min(layer.cornerRadius || 0, maxR)),
        Math.max(0, Math.min(layer.cornerRadius || 0, maxR)),
      ];

  const dispW = layer.width * zoom;
  const dispH = layer.height * zoom;
  // Hide widgets if rect is too tiny on screen to avoid cluttering resize handles
  if (dispW < 42 || dispH < 42) return null;

  const getCornerPos = (idx: 0 | 1 | 2 | 3) => {
    const r = radii[idx];
    // Inset smoothly along the 45-degree corner bisector (screen-space floor keeps dot grabbable)
    const minInsetPx = Math.min(16, Math.min(dispW, dispH) * 0.28);
    const insetPx = Math.max(minInsetPx, Math.min(r * zoom + 10, Math.min(dispW, dispH) * 0.44));
    const sx = idx === 0 || idx === 3 ? insetPx : dispW - insetPx;
    const sy = idx === 0 || idx === 1 ? insetPx : dispH - insetPx;
    return { x: sx, y: sy };
  };

  const handlePointerDown = (
    e: React.PointerEvent<HTMLButtonElement>,
    idx: 0 | 1 | 2 | 3
  ) => {
    e.stopPropagation();
    e.preventDefault();
    const target = e.currentTarget;
    target.setPointerCapture(e.pointerId);

    const startRadii: [number, number, number, number] = [...radii];
    dragRef.current = {
      cornerIdx: idx,
      startClientX: e.clientX,
      startClientY: e.clientY,
      startRadius: startRadii[idx],
      baseRadii: startRadii,
      rad: ((layer.rotation || 0) * Math.PI) / 180,
      maxR,
      lastPatch: null,
    };

    const singleMode = e.altKey || e.shiftKey;
    setDragState({
      cornerIdx: idx,
      singleMode,
      value: Math.round(startRadii[idx]),
      pointerX: getCornerPos(idx).x,
      pointerY: getCornerPos(idx).y,
    });
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    const d = dragRef.current;
    if (!d) return;
    e.stopPropagation();
    const dxScreen = (e.clientX - d.startClientX) / zoom;
    const dyScreen = (e.clientY - d.startClientY) / zoom;
    // Rotate screen delta into rectangle's local unrotated coordinates
    const cos = Math.cos(-d.rad);
    const sin = Math.sin(-d.rad);
    const dxLocal = dxScreen * cos - dyScreen * sin;
    const dyLocal = dxScreen * sin + dyScreen * cos;

    // Inward unit vector for each corner along 45-deg bisector
    const dirX = d.cornerIdx === 0 || d.cornerIdx === 3 ? Math.SQRT1_2 : -Math.SQRT1_2;
    const dirY = d.cornerIdx === 0 || d.cornerIdx === 1 ? Math.SQRT1_2 : -Math.SQRT1_2;
    const projDelta = dxLocal * dirX + dyLocal * dirY;
    const nextR = Math.round(Math.max(0, Math.min(d.maxR, d.startRadius + projDelta)));
    const singleMode = e.altKey || e.shiftKey;

    let patch: Partial<ShapeLayer>;
    if (singleMode) {
      const nextRadii: [number, number, number, number] = [...d.baseRadii];
      nextRadii[d.cornerIdx] = nextR;
      patch = { cornerRadii: nextRadii, cornerRadius: nextRadii[0] };
    } else {
      patch = { cornerRadius: nextR, cornerRadii: undefined };
    }
    d.lastPatch = patch;
    onUpdateLive(layer.id, patch);

    setDragState({
      cornerIdx: d.cornerIdx,
      singleMode,
      value: nextR,
      pointerX: getCornerPos(d.cornerIdx).x,
      pointerY: getCornerPos(d.cornerIdx).y,
    });
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLButtonElement>) => {
    const d = dragRef.current;
    if (!d) return;
    e.stopPropagation();
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // ignore if capture already released
    }
    if (d.lastPatch) {
      onCommit(layer.id, d.lastPatch);
    }
    dragRef.current = null;
    setDragState(null);
  };

  return (
    <div
      style={{
        left: layer.x * zoom,
        top: layer.y * zoom,
        width: dispW,
        height: dispH,
        transform: `rotate(${layer.rotation || 0}deg)`,
        transformOrigin: 'top left',
      }}
      className="pointer-events-none absolute z-25"
    >
      {([0, 1, 2, 3] as const).map((idx) => {
        const pos = getCornerPos(idx);
        const active = dragState?.cornerIdx === idx;
        return (
          <button
            key={idx}
            type="button"
            onPointerDown={(e) => handlePointerDown(e, idx)}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
            onMouseDown={(e) => e.stopPropagation()}
            style={{
              left: pos.x,
              top: pos.y,
              transform: 'translate(-50%, -50%)',
            }}
            title={`Drag to round corners · Hold Alt/Shift for ${CORNER_NAMES[idx]} only`}
            aria-label={`Adjust ${CORNER_NAMES[idx]} corner radius`}
            className={`pointer-events-auto absolute w-3.5 h-3.5 rounded-full border-2 flex items-center justify-center transition-transform cursor-grab active:cursor-grabbing shadow-[0_1px_4px_rgba(0,0,0,0.65)] ${
              active
                ? 'bg-[#84CC16] border-white scale-125'
                : 'bg-[#090B09]/90 border-[#A3E635] hover:scale-125 hover:bg-[#84CC16]/30'
            }`}
          >
            <span className={`w-1 h-1 rounded-full ${active ? 'bg-[#0A0D07]' : 'bg-[#A3E635]'}`} />
          </button>
        );
      })}

      {dragState && (
        <div
          style={{
            left: dragState.pointerX,
            top: dragState.pointerY - 26,
            transform: 'translate(-50%, -50%)',
          }}
          className="absolute px-1.5 py-0.5 rounded bg-[#090B09]/95 border border-[#84CC16]/70 text-[10px] font-mono tabular-nums text-[#A3E635] whitespace-nowrap shadow-xl"
        >
          {dragState.singleMode ? `${CORNER_NAMES[dragState.cornerIdx]} ` : ''}
          {dragState.value}px
        </div>
      )}
    </div>
  );
};

// ---------------------------------------------------------------------------
// 2. Pen Tool (P) Live Vector Path Drawing Overlay
// ---------------------------------------------------------------------------

interface PenDrawOverlayProps {
  zoom: number;
  displayW: number;
  displayH: number;
  onFinishPath: (result: NormalizedPathResult) => void;
  onCancel: () => void;
}

export const PenDrawOverlay: React.FC<PenDrawOverlayProps> = ({
  zoom,
  displayW,
  displayH,
  onFinishPath,
  onCancel,
}) => {
  const [nodes, setNodes] = useState<AbsPathNode[]>([]);
  const [cursor, setCursor] = useState<{ x: number; y: number } | null>(null);
  const [hoverClose, setHoverClose] = useState(false);
  const draggingNewRef = useRef(false);
  const nodesRef = useRef<AbsPathNode[]>([]);
  nodesRef.current = nodes;

  const commitOpen = useCallback(() => {
    const cur = nodesRef.current;
    if (cur.length >= 2) {
      onFinishPath(normalizeCanvasPathNodes(cur, false));
      setNodes([]);
    } else {
      onCancel();
    }
  }, [onFinishPath, onCancel]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        commitOpen();
      } else if (e.key === 'Escape') {
        e.preventDefault();
        if (nodesRef.current.length >= 2) {
          commitOpen();
        } else {
          onCancel();
        }
      } else if (e.key === 'Backspace') {
        if (nodesRef.current.length > 0) {
          e.preventDefault();
          setNodes((prev) => prev.slice(0, -1));
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [commitOpen, onCancel]);

  const toCanvasPt = (e: React.PointerEvent<SVGSVGElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    return {
      x: (e.clientX - rect.left) / zoom,
      y: (e.clientY - rect.top) / zoom,
    };
  };

  const handlePointerDown = (e: React.PointerEvent<SVGSVGElement>) => {
    if (e.button !== 0) return;
    e.stopPropagation();
    e.preventDefault();
    const pt = toCanvasPt(e);

    // Close path if clicking first anchor with >= 2 existing points
    if (nodes.length >= 2) {
      const first = nodes[0];
      if (Math.hypot((first.x - pt.x) * zoom, (first.y - pt.y) * zoom) <= 13) {
        onFinishPath(normalizeCanvasPathNodes(nodes, true));
        setNodes([]);
        setHoverClose(false);
        return;
      }
    }

    e.currentTarget.setPointerCapture(e.pointerId);
    draggingNewRef.current = true;
    setNodes((prev) => [...prev, { x: pt.x, y: pt.y }]);
    setCursor(pt);
  };

  const handlePointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    const pt = toCanvasPt(e);
    setCursor(pt);

    if (draggingNewRef.current && nodesRef.current.length > 0) {
      const lastIdx = nodesRef.current.length - 1;
      const last = nodesRef.current[lastIdx];
      const dx = pt.x - last.x;
      const dy = pt.y - last.y;
      if (Math.hypot(dx * zoom, dy * zoom) > 4) {
        setNodes((prev) => {
          const next = prev.slice();
          const target = { ...next[next.length - 1] };
          target.outX = dx;
          target.outY = dy;
          target.inX = -dx;
          target.inY = -dy;
          target.smooth = true;
          next[next.length - 1] = target;
          return next;
        });
      }
      return;
    }

    if (nodes.length >= 2) {
      const first = nodes[0];
      setHoverClose(Math.hypot((first.x - pt.x) * zoom, (first.y - pt.y) * zoom) <= 13);
    } else {
      setHoverClose(false);
    }
  };

  const handlePointerUp = (e: React.PointerEvent<SVGSVGElement>) => {
    if (draggingNewRef.current) {
      draggingNewRef.current = false;
      try {
        e.currentTarget.releasePointerCapture(e.pointerId);
      } catch {
        // ignore
      }
    }
  };

  const handleDoubleClick = (e: React.MouseEvent<SVGSVGElement>) => {
    e.stopPropagation();
    commitOpen();
  };

  const pathD = useMemo(() => buildSvgPathData(nodes, false, zoom), [nodes, zoom]);

  const previewSegmentD = useMemo(() => {
    if (nodes.length === 0 || !cursor || draggingNewRef.current) return '';
    const last = nodes[nodes.length - 1];
    const target = hoverClose ? nodes[0] : cursor;
    const fx = (v: number) => (v * zoom).toFixed(2);
    if (hasHandle(last.outX, last.outY)) {
      return `M ${fx(last.x)} ${fx(last.y)} C ${fx(last.x + (last.outX ?? 0))} ${fx(last.y + (last.outY ?? 0))}, ${fx(target.x)} ${fx(target.y)}, ${fx(target.x)} ${fx(target.y)}`;
    }
    return `M ${fx(last.x)} ${fx(last.y)} L ${fx(target.x)} ${fx(target.y)}`;
  }, [nodes, cursor, hoverClose, zoom]);

  return (
    <div className="absolute inset-0 z-30">
      <svg
        width={displayW}
        height={displayH}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onDoubleClick={handleDoubleClick}
        onMouseDown={(e) => e.stopPropagation()}
        className="w-full h-full cursor-crosshair block touch-none"
      >
        {pathD && (
          <path
            d={pathD}
            fill="none"
            stroke="#A3E635"
            strokeWidth={2.2}
            strokeLinejoin="round"
            strokeLinecap="round"
          />
        )}
        {previewSegmentD && (
          <path
            d={previewSegmentD}
            fill="none"
            stroke={hoverClose ? '#84CC16' : 'rgba(163, 230, 53, 0.7)'}
            strokeWidth={1.6}
            strokeDasharray="5 4"
          />
        )}

        {/* Active Bézier handles on last anchor */}
        {nodes.map((n, idx) => {
          const showHandles = idx === nodes.length - 1 && (hasHandle(n.inX, n.inY) || hasHandle(n.outX, n.outY));
          if (!showHandles) return null;
          return (
            <g key={`h-${idx}`}>
              {hasHandle(n.inX, n.inY) && (
                <>
                  <line
                    x1={n.x * zoom}
                    y1={n.y * zoom}
                    x2={(n.x + (n.inX ?? 0)) * zoom}
                    y2={(n.y + (n.inY ?? 0)) * zoom}
                    stroke="#A3E635"
                    strokeWidth={1.2}
                  />
                  <circle
                    cx={(n.x + (n.inX ?? 0)) * zoom}
                    cy={(n.y + (n.inY ?? 0)) * zoom}
                    r={4}
                    fill="#090B09"
                    stroke="#A3E635"
                    strokeWidth={1.6}
                  />
                </>
              )}
              {hasHandle(n.outX, n.outY) && (
                <>
                  <line
                    x1={n.x * zoom}
                    y1={n.y * zoom}
                    x2={(n.x + (n.outX ?? 0)) * zoom}
                    y2={(n.y + (n.outY ?? 0)) * zoom}
                    stroke="#A3E635"
                    strokeWidth={1.2}
                  />
                  <circle
                    cx={(n.x + (n.outX ?? 0)) * zoom}
                    cy={(n.y + (n.outY ?? 0)) * zoom}
                    r={4}
                    fill="#84CC16"
                    stroke="#FFFFFF"
                    strokeWidth={1.4}
                  />
                </>
              )}
            </g>
          );
        })}

        {/* Anchors */}
        {nodes.map((n, idx) => {
          const isFirst = idx === 0;
          const isCloseHighlight = isFirst && hoverClose;
          const cx = n.x * zoom;
          const cy = n.y * zoom;
          if (isCloseHighlight) {
            return (
              <g key={`a-${idx}`}>
                <circle cx={cx} cy={cy} r={11} fill="rgba(132,204,22,0.22)" stroke="#A3E635" strokeWidth={1.8} />
                <circle cx={cx} cy={cy} r={5} fill="#84CC16" stroke="#FFFFFF" strokeWidth={1.6} />
              </g>
            );
          }
          return n.smooth ? (
            <circle
              key={`a-${idx}`}
              cx={cx}
              cy={cy}
              r={4.5}
              fill="#FFFFFF"
              stroke="#84CC16"
              strokeWidth={1.8}
            />
          ) : (
            <rect
              key={`a-${idx}`}
              x={cx - 4}
              y={cy - 4}
              width={8}
              height={8}
              fill="#FFFFFF"
              stroke="#84CC16"
              strokeWidth={1.8}
            />
          );
        })}
      </svg>

      {/* Compact Pen Status Bar */}
      <div className="pointer-events-auto absolute top-3 left-1/2 -translate-x-1/2 flex items-center gap-2 px-3 py-1.5 rounded-lg bg-[#131713]/95 backdrop-blur-md border border-[#242C24] shadow-xl text-[11px] text-[#CBD5C8]">
        <PenTool className="w-3.5 h-3.5 text-[#A3E635]" />
        <span className="font-medium text-[#F3F6F1] whitespace-nowrap">
          {nodes.length === 0
            ? 'Click to place point · Drag to curve'
            : `${nodes.length} pts · ${hoverClose ? 'Click to close shape' : 'Enter to finish'}`}
        </span>
        {nodes.length >= 2 && (
          <button
            type="button"
            onClick={commitOpen}
            className="h-5 px-2 rounded bg-[#84CC16] hover:bg-[#A3E635] text-[#0A0D07] text-[10px] font-semibold inline-flex items-center gap-1 cursor-pointer"
          >
            <Check className="w-3 h-3" />
            Done
          </button>
        )}
        <button
          type="button"
          onClick={onCancel}
          className="h-5 px-2 rounded bg-[#1A1F1A] hover:bg-[#242C24] text-[#98A695] hover:text-[#F3F6F1] text-[10px] font-medium cursor-pointer"
        >
          Cancel
        </button>
      </div>
    </div>
  );
};

// ---------------------------------------------------------------------------
// 3. Adobe Illustrator-Style On-Canvas Path Node & Curve Editor
// ---------------------------------------------------------------------------

interface PathNodeEditOverlayProps {
  layer: ShapeLayer;
  zoom: number;
  displayW: number;
  displayH: number;
  canvasWidth?: number;
  canvasHeight?: number;
  onUpdateLive: (id: string, patch: Partial<ShapeLayer>) => void;
  onCommitAndExit: (id: string, patch: Partial<ShapeLayer> | null) => void;
  onToggleClosed?: (id: string) => void;
}

type PathSubTool = 'select' | 'add' | 'delete' | 'convert';

interface SnapGuide {
  axis: 'x' | 'y';
  pos: number;
}

interface MarqueeBox {
  startX: number;
  startY: number;
  curX: number;
  curY: number;
  additive: boolean;
  baseSelected: number[];
}

type DragState =
  | {
      kind: 'anchors';
      indices: number[];
      primaryIndex: number;
      startPt: { x: number; y: number };
      baseNodes: AbsPathNode[];
      moved: boolean;
    }
  | {
      kind: 'in' | 'out';
      index: number;
      baseNodes: AbsPathNode[];
      breakCusp: boolean;
    }
  | {
      kind: 'segment';
      segIndex: number;
      t: number;
      startPt: { x: number; y: number };
      baseNodes: AbsPathNode[];
    }
  | {
      kind: 'convertAnchor';
      index: number;
      startPt: { x: number; y: number };
      baseNodes: AbsPathNode[];
      pulled: boolean;
    }
  | {
      kind: 'corner';
      index: number;
      info: CornerHandleInfo;
      baseNodes: AbsPathNode[];
      lastRadius: number;
    }
  | {
      kind: 'marquee';
      box: MarqueeBox;
      moved: boolean;
    };

export const PathNodeEditOverlay: React.FC<PathNodeEditOverlayProps> = ({
  layer,
  zoom,
  displayW,
  displayH,
  canvasWidth,
  canvasHeight,
  onUpdateLive,
  onCommitAndExit,
  onToggleClosed,
}) => {
  const closed = Boolean(layer.pathClosed);
  const [nodes, setNodes] = useState<AbsPathNode[]>(() => denormalizePathNodes(layer));
  const [selectedIndices, setSelectedIndices] = useState<number[]>(() =>
    layer.pathNodes && layer.pathNodes.length > 0 ? [0] : []
  );
  const [subTool, setSubTool] = useState<PathSubTool>('select');
  const [hoverAdd, setHoverAdd] = useState<{
    segIndex: number;
    t: number;
    point: { x: number; y: number };
  } | null>(null);
  const [hoverDeleteIdx, setHoverDeleteIdx] = useState<number | null>(null);
  const [guides, setGuides] = useState<SnapGuide[]>([]);
  const [marquee, setMarquee] = useState<MarqueeBox | null>(null);
  const [hudText, setHudText] = useState<string | null>(null);
  const [dirty, setDirty] = useState(false);

  // Non-destructive Smooth & Simplify popover state
  const [simplifyOpen, setSimplifyOpen] = useState(false);
  const [simplifyTolerance, setSimplifyTolerance] = useState(4);
  const [smoothStrength, setSmoothStrength] = useState(45);
  const [preserveCorners, setPreserveCorners] = useState(true);
  const [simplifyStats, setSimplifyStats] = useState<{ before: number; after: number } | null>(null);
  const simplifyBaseRef = useRef<AbsPathNode[] | null>(null);

  const nodesRef = useRef(nodes);
  nodesRef.current = nodes;
  const selectedRef = useRef(selectedIndices);
  selectedRef.current = selectedIndices;
  const dirtyRef = useRef(dirty);
  dirtyRef.current = dirty;
  const closedRef = useRef(closed);
  closedRef.current = closed;
  const subToolRef = useRef(subTool);
  subToolRef.current = subTool;
  const dragRef = useRef<DragState | null>(null);

  const docW = canvasWidth ?? displayW / Math.max(0.01, zoom);
  const docH = canvasHeight ?? displayH / Math.max(0.01, zoom);

  const pushLive = useCallback(
    (nextNodes: AbsPathNode[]) => {
      const normalized = normalizeCanvasPathNodes(nextNodes, closedRef.current);
      onUpdateLive(layer.id, normalized);
    },
    [layer.id, onUpdateLive]
  );

  const exitAndCommit = useCallback(() => {
    if (dirtyRef.current && nodesRef.current.length >= 2) {
      const normalized = normalizeCanvasPathNodes(nodesRef.current, closedRef.current);
      onCommitAndExit(layer.id, normalized);
    } else {
      onCommitAndExit(layer.id, null);
    }
  }, [layer.id, onCommitAndExit]);

  const applyNextNodes = useCallback(
    (next: AbsPathNode[], nextSelected?: number[]) => {
      nodesRef.current = next;
      setNodes(next);
      setDirty(true);
      if (nextSelected) {
        selectedRef.current = nextSelected;
        setSelectedIndices(nextSelected);
      }
      pushLive(next);
    },
    [pushLive]
  );

  const deleteSelectedAnchors = useCallback(() => {
    const cur = nodesRef.current;
    const sel = selectedRef.current;
    if (sel.length === 0) return;
    const remaining = cur.filter((_, idx) => !sel.includes(idx));
    if (remaining.length < 2) {
      setHudText('Min 2 points required');
      window.setTimeout(() => setHudText(null), 1200);
      return;
    }
    const fallbackIdx = Math.max(0, Math.min(remaining.length - 1, sel[0] - 1));
    applyNextNodes(remaining, [fallbackIdx]);
  }, [applyNextNodes]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.isContentEditable)
      ) {
        return;
      }

      if (e.key === 'Escape' || e.key === 'Enter') {
        e.preventDefault();
        exitAndCommit();
        return;
      }

      if (e.key === 'Backspace' || e.key === 'Delete') {
        if (selectedRef.current.length > 0) {
          e.preventDefault();
          deleteSelectedAnchors();
        }
        return;
      }

      if (
        ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.key) &&
        selectedRef.current.length > 0
      ) {
        e.preventDefault();
        e.stopPropagation();
        const step = e.shiftKey ? 10 : 1;
        const dx = e.key === 'ArrowLeft' ? -step : e.key === 'ArrowRight' ? step : 0;
        const dy = e.key === 'ArrowUp' ? -step : e.key === 'ArrowDown' ? step : 0;
        const selSet = new Set(selectedRef.current);
        const next = nodesRef.current.map((n, idx) =>
          selSet.has(idx) ? { ...n, x: n.x + dx, y: n.y + dy } : { ...n }
        );
        applyNextNodes(next);
        return;
      }

      const mod = e.metaKey || e.ctrlKey;
      if (!mod && !e.altKey) {
        if (e.shiftKey && e.key.toLowerCase() === 'c') {
          e.preventDefault();
          setSubTool('convert');
          setHoverAdd(null);
          setHoverDeleteIdx(null);
          return;
        }
        if (e.key.toLowerCase() === 'a' && !e.shiftKey) {
          e.preventDefault();
          setSubTool('select');
          setHoverAdd(null);
          setHoverDeleteIdx(null);
          return;
        }
        if (e.key === '+' || e.key === '=') {
          e.preventDefault();
          setSubTool('add');
          setHoverDeleteIdx(null);
          return;
        }
        if (e.key === '-' || e.key === '_') {
          e.preventDefault();
          setSubTool('delete');
          setHoverAdd(null);
          return;
        }
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [applyNextNodes, deleteSelectedAnchors, exitAndCommit]);

  const toCanvasPt = (e: React.PointerEvent<SVGSVGElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    return {
      x: (e.clientX - rect.left) / zoom,
      y: (e.clientY - rect.top) / zoom,
    };
  };

  const computeAnchorSnap = useCallback(
    (
      rawX: number,
      rawY: number,
      movingSet: Set<number>,
      baseNodes: AbsPathNode[]
    ): { x: number; y: number; guides: SnapGuide[] } => {
      const thresh = 6 / Math.max(0.15, zoom);
      const xTargets: number[] = [0, docW / 2, docW];
      const yTargets: number[] = [0, docH / 2, docH];
      baseNodes.forEach((n, idx) => {
        if (!movingSet.has(idx)) {
          xTargets.push(n.x);
          yTargets.push(n.y);
        }
      });

      let bestX = rawX;
      let bestDX = thresh;
      let snapXPos: number | null = null;
      for (const tx of xTargets) {
        const d = Math.abs(tx - rawX);
        if (d < bestDX) {
          bestDX = d;
          bestX = tx;
          snapXPos = tx;
        }
      }

      let bestY = rawY;
      let bestDY = thresh;
      let snapYPos: number | null = null;
      for (const ty of yTargets) {
        const d = Math.abs(ty - rawY);
        if (d < bestDY) {
          bestDY = d;
          bestY = ty;
          snapYPos = ty;
        }
      }

      const activeGuides: SnapGuide[] = [];
      if (snapXPos !== null) activeGuides.push({ axis: 'x', pos: snapXPos });
      if (snapYPos !== null) activeGuides.push({ axis: 'y', pos: snapYPos });
      return { x: bestX, y: bestY, guides: activeGuides };
    },
    [docH, docW, zoom]
  );

  // Determine which anchors should reveal Bezier handles (selected + adjacent connected anchors)
  const visibleHandleIndices = useMemo(() => {
    const set = new Set<number>();
    const n = nodes.length;
    if (n === 0) return set;
    for (const idx of selectedIndices) {
      if (idx < 0 || idx >= n) continue;
      set.add(idx);
      if (closed) {
        set.add((idx - 1 + n) % n);
        set.add((idx + 1) % n);
      } else {
        if (idx - 1 >= 0) set.add(idx - 1);
        if (idx + 1 < n) set.add(idx + 1);
      }
    }
    return set;
  }, [closed, nodes.length, selectedIndices]);

  // Precompute eligible sharp corners for live rounding dots
  const cornerInfos = useMemo(() => {
    if (subTool !== 'select') return [];
    const list: CornerHandleInfo[] = [];
    for (let i = 0; i < nodes.length; i++) {
      const info = computeCornerInfo(nodes, closed, i);
      if (info) list.push(info);
    }
    return list;
  }, [closed, nodes, subTool]);

  const handleSvgPointerDown = (e: React.PointerEvent<SVGSVGElement>) => {
    if (e.button !== 0) return;
    e.stopPropagation();
    const pt = toCanvasPt(e);

    if (subTool === 'add') {
      const hit = findClosestPointOnPath(nodesRef.current, closed, pt.x, pt.y, 12 / zoom);
      if (hit) {
        const { nodes: next, insertedIndex } = insertNodeOnPath(
          nodesRef.current,
          closed,
          hit.segIndex,
          hit.t
        );
        applyNextNodes(next, [insertedIndex]);
        setHoverAdd(null);
      }
      return;
    }

    if (subTool === 'delete') {
      // Clicking empty canvas in delete mode does nothing (user hits Done/Esc or switches tool)
      return;
    }

    if (subTool === 'convert') {
      return;
    }

    // Direct Select (A): check if clicking directly on a curve/line segment to bend it
    const hit = findClosestPointOnPath(nodesRef.current, closed, pt.x, pt.y, 10 / zoom);
    if (hit) {
      e.currentTarget.setPointerCapture(e.pointerId);
      dragRef.current = {
        kind: 'segment',
        segIndex: hit.segIndex,
        t: hit.t,
        startPt: pt,
        baseNodes: nodesRef.current.map((n) => ({ ...n })),
      };
      return;
    }

    // Start marquee selection (if released without moving, commits & exits)
    e.currentTarget.setPointerCapture(e.pointerId);
    const box: MarqueeBox = {
      startX: pt.x,
      startY: pt.y,
      curX: pt.x,
      curY: pt.y,
      additive: e.shiftKey,
      baseSelected: selectedRef.current.slice(),
    };
    dragRef.current = { kind: 'marquee', box, moved: false };
  };

  const handleSvgPointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    const pt = toCanvasPt(e);
    const drag = dragRef.current;

    if (!drag) {
      if (subToolRef.current === 'add') {
        const hit = findClosestPointOnPath(nodesRef.current, closed, pt.x, pt.y, 12 / zoom);
        setHoverAdd(hit);
      } else if (hoverAdd) {
        setHoverAdd(null);
      }
      return;
    }

    e.stopPropagation();

    if (drag.kind === 'marquee') {
      const moved =
        drag.moved ||
        Math.hypot((pt.x - drag.box.startX) * zoom, (pt.y - drag.box.startY) * zoom) > 4;
      const nextBox: MarqueeBox = { ...drag.box, curX: pt.x, curY: pt.y };
      drag.box = nextBox;
      drag.moved = moved;
      if (moved) {
        setMarquee(nextBox);
        const minX = Math.min(nextBox.startX, nextBox.curX);
        const maxX = Math.max(nextBox.startX, nextBox.curX);
        const minY = Math.min(nextBox.startY, nextBox.curY);
        const maxY = Math.max(nextBox.startY, nextBox.curY);
        const inside: number[] = [];
        nodesRef.current.forEach((n, idx) => {
          if (n.x >= minX && n.x <= maxX && n.y >= minY && n.y <= maxY) {
            inside.push(idx);
          }
        });
        const nextSel = nextBox.additive
          ? Array.from(new Set([...nextBox.baseSelected, ...inside]))
          : inside;
        selectedRef.current = nextSel;
        setSelectedIndices(nextSel);
      }
      return;
    }

    if (drag.kind === 'anchors') {
      const moved =
        drag.moved ||
        Math.hypot((pt.x - drag.startPt.x) * zoom, (pt.y - drag.startPt.y) * zoom) > 1.5;
      drag.moved = moved;

      let targetPt = pt;
      if (e.shiftKey) {
        targetPt = snapAngle45(drag.startPt, pt);
      }

      const rawDx = targetPt.x - drag.startPt.x;
      const rawDy = targetPt.y - drag.startPt.y;
      const movingSet = new Set(drag.indices);
      const primaryBase = drag.baseNodes[drag.primaryIndex];
      let finalDx = rawDx;
      let finalDy = rawDy;

      if (primaryBase && !e.altKey) {
        const snapped = computeAnchorSnap(
          primaryBase.x + rawDx,
          primaryBase.y + rawDy,
          movingSet,
          drag.baseNodes
        );
        finalDx = snapped.x - primaryBase.x;
        finalDy = snapped.y - primaryBase.y;
        setGuides(snapped.guides);
      } else {
        setGuides([]);
      }

      const next = drag.baseNodes.map((n, idx) =>
        movingSet.has(idx) ? { ...n, x: n.x + finalDx, y: n.y + finalDy } : { ...n }
      );
      setHudText(
        e.shiftKey
          ? '45° lock'
          : drag.indices.length > 1
            ? `${drag.indices.length} pts moved`
            : `${Math.round((primaryBase?.x ?? 0) + finalDx)}, ${Math.round((primaryBase?.y ?? 0) + finalDy)}`
      );
      applyNextNodes(next);
      return;
    }

    if (drag.kind === 'in' || drag.kind === 'out') {
      const base = drag.baseNodes[drag.index];
      if (!base) return;
      const targetPt = e.shiftKey ? snapAngle45({ x: base.x, y: base.y }, pt) : pt;
      const dx = targetPt.x - base.x;
      const dy = targetPt.y - base.y;
      const next = drag.baseNodes.map((n) => ({ ...n }));
      const node = next[drag.index];
      const breakSymmetry = drag.breakCusp || e.altKey;

      if (drag.kind === 'in') {
        node.inX = dx;
        node.inY = dy;
        if (breakSymmetry) {
          node.smooth = false;
        } else if (node.smooth) {
          const outLen = Math.hypot(base.outX ?? 0, base.outY ?? 0);
          const inLen = Math.hypot(dx, dy);
          if (inLen > 0.5) {
            const scale = outLen > 0.5 ? outLen / inLen : 1;
            node.outX = -dx * scale;
            node.outY = -dy * scale;
          }
        }
      } else {
        node.outX = dx;
        node.outY = dy;
        if (breakSymmetry) {
          node.smooth = false;
        } else if (node.smooth) {
          const inLen = Math.hypot(base.inX ?? 0, base.inY ?? 0);
          const outLen = Math.hypot(dx, dy);
          if (outLen > 0.5) {
            const scale = inLen > 0.5 ? inLen / outLen : 1;
            node.inX = -dx * scale;
            node.inY = -dy * scale;
          }
        }
      }

      setHudText(e.shiftKey ? '45° handle' : breakSymmetry ? 'Cusp handle' : null);
      applyNextNodes(next);
      return;
    }

    if (drag.kind === 'segment') {
      const dx = pt.x - drag.startPt.x;
      const dy = pt.y - drag.startPt.y;
      const next = bendSegmentAt(drag.baseNodes, closed, drag.segIndex, drag.t, dx, dy);
      setHudText('Bending segment');
      applyNextNodes(next);
      return;
    }

    if (drag.kind === 'convertAnchor') {
      const base = drag.baseNodes[drag.index];
      if (!base) return;
      const targetPt = e.shiftKey ? snapAngle45({ x: base.x, y: base.y }, pt) : pt;
      const dx = targetPt.x - base.x;
      const dy = targetPt.y - base.y;
      if (Math.hypot(dx * zoom, dy * zoom) > 4) {
        drag.pulled = true;
        const next = drag.baseNodes.map((n) => ({ ...n }));
        const node = next[drag.index];
        node.outX = dx;
        node.outY = dy;
        node.inX = -dx;
        node.inY = -dy;
        node.smooth = true;
        setHudText(e.shiftKey ? 'Smooth · 45° lock' : 'Smooth curve');
        applyNextNodes(next, [drag.index]);
      }
      return;
    }

    if (drag.kind === 'corner') {
      const base = drag.baseNodes[drag.index];
      if (!base) return;
      const dx = pt.x - base.x;
      const dy = pt.y - base.y;
      const proj = dx * drag.info.bisectorX + dy * drag.info.bisectorY;
      const radius = Math.max(0, Math.min(drag.info.maxRadius, proj));
      drag.lastRadius = radius;
      const roundedRadius = Math.round(radius);
      setHudText(`R ${roundedRadius}px`);
      if (radius < 1) {
        applyNextNodes(drag.baseNodes.map((n) => ({ ...n })), [drag.index]);
      } else {
        const next = roundSharpPathCorner(drag.baseNodes, closed, drag.index, radius);
        applyNextNodes(next, [drag.index, drag.index + 1]);
      }
    }
  };

  const handleSvgPointerUp = (e: React.PointerEvent<SVGSVGElement>) => {
    const drag = dragRef.current;
    if (!drag) return;
    dragRef.current = null;
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // ignore if capture already released
    }

    setGuides([]);
    setMarquee(null);
    setHudText(null);

    if (drag.kind === 'marquee' && !drag.moved) {
      // Plain click on empty canvas exits edit mode & commits changes
      exitAndCommit();
      return;
    }

    if (drag.kind === 'convertAnchor' && !drag.pulled) {
      // Click without drag in Convert mode collapses handles → sharp corner
      const next = drag.baseNodes.map((n) => ({ ...n }));
      const node = next[drag.index];
      if (node) {
        node.smooth = false;
        delete node.inX;
        delete node.inY;
        delete node.outX;
        delete node.outY;
        applyNextNodes(next, [drag.index]);
      }
    }
  };

  const handleAnchorPointerDown = (e: React.PointerEvent, idx: number) => {
    if (e.button !== 0) return;
    e.stopPropagation();
    e.preventDefault();
    const svg = e.currentTarget.closest('svg');

    if (subTool === 'delete') {
      if (nodesRef.current.length <= 2) {
        setHudText('Min 2 points required');
        window.setTimeout(() => setHudText(null), 1200);
        return;
      }
      const next = nodesRef.current.filter((_, i) => i !== idx);
      const nextSel = [Math.max(0, Math.min(next.length - 1, idx - 1))];
      applyNextNodes(next, nextSel);
      setHoverDeleteIdx(null);
      return;
    }

    if (subTool === 'convert') {
      if (svg) svg.setPointerCapture(e.pointerId);
      const rect = svg?.getBoundingClientRect();
      const pt = rect
        ? { x: (e.clientX - rect.left) / zoom, y: (e.clientY - rect.top) / zoom }
        : { x: nodesRef.current[idx].x, y: nodesRef.current[idx].y };
      selectedRef.current = [idx];
      setSelectedIndices([idx]);
      dragRef.current = {
        kind: 'convertAnchor',
        index: idx,
        startPt: pt,
        baseNodes: nodesRef.current.map((n) => ({ ...n })),
        pulled: false,
      };
      return;
    }

    if (subTool === 'add') {
      return;
    }

    // Direct Select (A): multi-select with Shift, then group drag
    let nextSelected: number[];
    if (e.shiftKey) {
      nextSelected = selectedRef.current.includes(idx)
        ? selectedRef.current.filter((i) => i !== idx)
        : [...selectedRef.current, idx];
      if (nextSelected.length === 0) nextSelected = [idx];
    } else if (selectedRef.current.includes(idx)) {
      nextSelected = selectedRef.current.slice();
    } else {
      nextSelected = [idx];
    }
    selectedRef.current = nextSelected;
    setSelectedIndices(nextSelected);

    if (svg) svg.setPointerCapture(e.pointerId);
    const rect = svg?.getBoundingClientRect();
    const pt = rect
      ? { x: (e.clientX - rect.left) / zoom, y: (e.clientY - rect.top) / zoom }
      : { x: nodesRef.current[idx].x, y: nodesRef.current[idx].y };

    dragRef.current = {
      kind: 'anchors',
      indices: nextSelected,
      primaryIndex: idx,
      startPt: pt,
      baseNodes: nodesRef.current.map((n) => ({ ...n })),
      moved: false,
    };
  };

  const handleHandlePointerDown = (
    e: React.PointerEvent,
    kind: 'in' | 'out',
    index: number
  ) => {
    if (e.button !== 0) return;
    e.stopPropagation();
    e.preventDefault();
    const svg = e.currentTarget.closest('svg');
    if (svg) svg.setPointerCapture(e.pointerId);
    dragRef.current = {
      kind,
      index,
      baseNodes: nodesRef.current.map((n) => ({ ...n })),
      breakCusp: subTool === 'convert',
    };
  };

  const handleCornerPointerDown = (
    e: React.PointerEvent,
    info: CornerHandleInfo
  ) => {
    if (e.button !== 0) return;
    e.stopPropagation();
    e.preventDefault();
    const svg = e.currentTarget.closest('svg');
    if (svg) svg.setPointerCapture(e.pointerId);
    dragRef.current = {
      kind: 'corner',
      index: info.index,
      info,
      baseNodes: nodesRef.current.map((n) => ({ ...n })),
      lastRadius: 0,
    };
  };

  const toggleNodeSmooth = (idx: number, e: React.MouseEvent) => {
    if (subTool !== 'select' && subTool !== 'convert') return;
    e.stopPropagation();
    const next = nodesRef.current.map((n) => ({ ...n }));
    const node = next[idx];
    if (!node) return;
    if (node.smooth || hasHandle(node.inX, node.inY) || hasHandle(node.outX, node.outY)) {
      node.smooth = false;
      delete node.inX;
      delete node.inY;
      delete node.outX;
      delete node.outY;
    } else {
      const prev = next[(idx - 1 + next.length) % next.length];
      const nextN = next[(idx + 1) % next.length];
      const vx = (nextN?.x ?? node.x + 20) - (prev?.x ?? node.x - 20);
      const vy = (nextN?.y ?? node.y) - (prev?.y ?? node.y);
      const len = Math.max(1, Math.hypot(vx, vy));
      const hLen = Math.min(48, Math.max(18, len * 0.18));
      node.outX = (vx / len) * hLen;
      node.outY = (vy / len) * hLen;
      node.inX = -node.outX;
      node.inY = -node.outY;
      node.smooth = true;
    }
    applyNextNodes(next, [idx]);
  };

  const pathD = useMemo(() => buildSvgPathData(nodes, closed, zoom), [nodes, closed, zoom]);

  const svgCursor =
    subTool === 'add'
      ? 'cursor-crosshair'
      : subTool === 'delete'
        ? 'cursor-not-allowed'
        : subTool === 'convert'
          ? 'cursor-cell'
          : 'cursor-default';

  const statusSummary = hudText
    ? hudText
    : subTool === 'add'
      ? 'Click segment to add anchor'
      : subTool === 'delete'
        ? 'Click anchor to delete'
        : subTool === 'convert'
          ? 'Click to corner · Drag to smooth'
          : selectedIndices.length > 1
            ? `${selectedIndices.length} of ${nodes.length} pts selected`
            : `${nodes.length} pts · Drag segment to bend`;

  return (
    <div className="absolute inset-0 z-30">
      <svg
        width={displayW}
        height={displayH}
        onPointerDown={handleSvgPointerDown}
        onPointerMove={handleSvgPointerMove}
        onPointerUp={handleSvgPointerUp}
        onPointerCancel={handleSvgPointerUp}
        onMouseDown={(e) => e.stopPropagation()}
        className={`w-full h-full block touch-none ${svgCursor}`}
      >
        {/* Smart alignment snap guides */}
        {guides.map((g, idx) =>
          g.axis === 'x' ? (
            <line
              key={`gx-${idx}`}
              x1={g.pos * zoom}
              y1={0}
              x2={g.pos * zoom}
              y2={displayH}
              stroke="#A3E635"
              strokeWidth={1}
              strokeDasharray="4 3"
              opacity={0.85}
            />
          ) : (
            <line
              key={`gy-${idx}`}
              x1={0}
              y1={g.pos * zoom}
              x2={displayW}
              y2={g.pos * zoom}
              stroke="#A3E635"
              strokeWidth={1}
              strokeDasharray="4 3"
              opacity={0.85}
            />
          )
        )}

        {/* Active Path Outline */}
        {pathD && (
          <>
            {/* Wide invisible hit target for easy segment bending / adding */}
            <path
              d={pathD}
              fill="none"
              stroke="transparent"
              strokeWidth={16}
              className={
                subTool === 'select'
                  ? 'cursor-grab active:cursor-grabbing'
                  : subTool === 'add'
                    ? 'cursor-crosshair'
                    : ''
              }
            />
            <path
              d={pathD}
              fill="none"
              stroke="#A3E635"
              strokeWidth={1.7}
              pointerEvents="none"
            />
          </>
        )}

        {/* Marquee selection rectangle */}
        {marquee && (
          <rect
            x={Math.min(marquee.startX, marquee.curX) * zoom}
            y={Math.min(marquee.startY, marquee.curY) * zoom}
            width={Math.abs(marquee.curX - marquee.startX) * zoom}
            height={Math.abs(marquee.curY - marquee.startY) * zoom}
            fill="rgba(132, 204, 22, 0.14)"
            stroke="#A3E635"
            strokeWidth={1}
            strokeDasharray="4 2"
            pointerEvents="none"
          />
        )}

        {/* Add Anchor hover preview dot */}
        {subTool === 'add' && hoverAdd && (
          <g pointerEvents="none">
            <circle
              cx={hoverAdd.point.x * zoom}
              cy={hoverAdd.point.y * zoom}
              r={8}
              fill="rgba(132, 204, 22, 0.2)"
              stroke="#A3E635"
              strokeWidth={1.4}
            />
            <circle
              cx={hoverAdd.point.x * zoom}
              cy={hoverAdd.point.y * zoom}
              r={3.5}
              fill="#84CC16"
              stroke="#FFFFFF"
              strokeWidth={1.2}
            />
          </g>
        )}

        {/* Bezier handles for selected AND adjacent connected anchors */}
        {nodes.map((n, idx) => {
          if (!visibleHandleIndices.has(idx)) return null;
          const isPrimary = selectedIndices.includes(idx);
          const showIn = hasHandle(n.inX, n.inY);
          const showOut = hasHandle(n.outX, n.outY);
          if (!showIn && !showOut) return null;
          const opacity = isPrimary ? 1 : 0.65;
          return (
            <g key={`h-${idx}`} opacity={opacity}>
              {showIn && (
                <>
                  <line
                    x1={n.x * zoom}
                    y1={n.y * zoom}
                    x2={(n.x + (n.inX ?? 0)) * zoom}
                    y2={(n.y + (n.inY ?? 0)) * zoom}
                    stroke="#A3E635"
                    strokeWidth={1.15}
                  />
                  <circle
                    cx={(n.x + (n.inX ?? 0)) * zoom}
                    cy={(n.y + (n.inY ?? 0)) * zoom}
                    r={isPrimary ? 5 : 4}
                    fill="#090B09"
                    stroke="#A3E635"
                    strokeWidth={1.7}
                    className="cursor-grab active:cursor-grabbing"
                    onPointerDown={(e) => handleHandlePointerDown(e, 'in', idx)}
                  />
                </>
              )}
              {showOut && (
                <>
                  <line
                    x1={n.x * zoom}
                    y1={n.y * zoom}
                    x2={(n.x + (n.outX ?? 0)) * zoom}
                    y2={(n.y + (n.outY ?? 0)) * zoom}
                    stroke="#A3E635"
                    strokeWidth={1.15}
                  />
                  <circle
                    cx={(n.x + (n.outX ?? 0)) * zoom}
                    cy={(n.y + (n.outY ?? 0)) * zoom}
                    r={isPrimary ? 5 : 4}
                    fill="#84CC16"
                    stroke="#FFFFFF"
                    strokeWidth={1.4}
                    className="cursor-grab active:cursor-grabbing"
                    onPointerDown={(e) => handleHandlePointerDown(e, 'out', idx)}
                  />
                </>
              )}
            </g>
          );
        })}

        {/* Per-corner live rounding dots (Illustrator Live Corners on sharp path corners) */}
        {subTool === 'select' &&
          cornerInfos.map((info) => {
            const curr = nodes[info.index];
            if (!curr) return null;
            const insetScreen = Math.min(18, Math.max(12, info.maxRadius * zoom * 0.42));
            const cx = curr.x * zoom + info.bisectorX * insetScreen;
            const cy = curr.y * zoom + info.bisectorY * insetScreen;
            return (
              <g
                key={`c-${info.index}`}
                className="cursor-grab active:cursor-grabbing"
                onPointerDown={(e) => handleCornerPointerDown(e, info)}
              >
                <circle cx={cx} cy={cy} r={8} fill="transparent" />
                <circle
                  cx={cx}
                  cy={cy}
                  r={4.2}
                  fill="#090B09"
                  stroke="#A3E635"
                  strokeWidth={1.5}
                />
                <circle cx={cx} cy={cy} r={1.4} fill="#A3E635" pointerEvents="none" />
              </g>
            );
          })}

        {/* Anchor points */}
        {nodes.map((n, idx) => {
          const isSel = selectedIndices.includes(idx);
          const isDelHover = subTool === 'delete' && hoverDeleteIdx === idx;
          const cx = n.x * zoom;
          const cy = n.y * zoom;
          const stroke = isDelHover ? '#F87171' : isSel ? '#FFFFFF' : '#84CC16';
          const fill = isDelHover ? '#7F1D1D' : isSel ? '#84CC16' : '#FFFFFF';
          const cursorClass =
            subTool === 'delete'
              ? 'cursor-not-allowed'
              : subTool === 'convert'
                ? 'cursor-cell'
                : 'cursor-move';

          return n.smooth ? (
            <circle
              key={`a-${idx}`}
              cx={cx}
              cy={cy}
              r={isSel || isDelHover ? 6 : 4.8}
              fill={fill}
              stroke={stroke}
              strokeWidth={1.8}
              className={cursorClass}
              onPointerEnter={() => {
                if (subTool === 'delete') setHoverDeleteIdx(idx);
              }}
              onPointerLeave={() => {
                if (subTool === 'delete') setHoverDeleteIdx(null);
              }}
              onPointerDown={(e) => handleAnchorPointerDown(e, idx)}
              onDoubleClick={(e) => toggleNodeSmooth(idx, e)}
            />
          ) : (
            <rect
              key={`a-${idx}`}
              x={cx - (isSel || isDelHover ? 5.5 : 4.5)}
              y={cy - (isSel || isDelHover ? 5.5 : 4.5)}
              width={isSel || isDelHover ? 11 : 9}
              height={isSel || isDelHover ? 11 : 9}
              fill={fill}
              stroke={stroke}
              strokeWidth={1.8}
              className={cursorClass}
              onPointerEnter={() => {
                if (subTool === 'delete') setHoverDeleteIdx(idx);
              }}
              onPointerLeave={() => {
                if (subTool === 'delete') setHoverDeleteIdx(null);
              }}
              onPointerDown={(e) => handleAnchorPointerDown(e, idx)}
              onDoubleClick={(e) => toggleNodeSmooth(idx, e)}
            />
          );
        })}
      </svg>

      {/* Illustrator Floating Path Sub-Toolbar */}
      <div
        onMouseDown={(e) => e.stopPropagation()}
        className="pointer-events-auto absolute top-3 left-1/2 -translate-x-1/2 flex items-center gap-1.5 px-2 py-1.5 rounded-lg bg-[#131713]/95 backdrop-blur-md border border-[#84CC16]/50 shadow-[0_12px_32px_rgba(0,0,0,0.7)] text-[11px] text-[#CBD5C8]"
      >
        <div className="flex items-center gap-0.5 pr-1.5 border-r border-[#242C24]">
          <button
            type="button"
            onClick={() => {
              setSubTool('select');
              setHoverAdd(null);
              setHoverDeleteIdx(null);
            }}
            title="Direct Select (A) — Multi-select, drag segments, round corners"
            className={`h-6 px-1.5 rounded inline-flex items-center gap-1 text-[10px] font-medium cursor-pointer transition-colors ${
              subTool === 'select'
                ? 'bg-[#84CC16] text-[#0A0D07]'
                : 'hover:bg-[#1E251E] text-[#CBD5C8]'
            }`}
          >
            <MousePointer2 className="w-3 h-3" />
            <span className="font-mono">A</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setSubTool('add');
              setHoverDeleteIdx(null);
            }}
            title="Add Anchor Point (+)"
            className={`h-6 px-1.5 rounded inline-flex items-center gap-1 text-[10px] font-medium cursor-pointer transition-colors ${
              subTool === 'add'
                ? 'bg-[#84CC16] text-[#0A0D07]'
                : 'hover:bg-[#1E251E] text-[#CBD5C8]'
            }`}
          >
            <Plus className="w-3 h-3" />
            <span className="font-mono">+</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setSubTool('delete');
              setHoverAdd(null);
            }}
            title="Delete Anchor Point (-)"
            className={`h-6 px-1.5 rounded inline-flex items-center gap-1 text-[10px] font-medium cursor-pointer transition-colors ${
              subTool === 'delete'
                ? 'bg-[#84CC16] text-[#0A0D07]'
                : 'hover:bg-[#1E251E] text-[#CBD5C8]'
            }`}
          >
            <Minus className="w-3 h-3" />
            <span className="font-mono">-</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setSubTool('convert');
              setHoverAdd(null);
              setHoverDeleteIdx(null);
            }}
            title="Anchor Point / Convert (Shift+C)"
            className={`h-6 px-1.5 rounded inline-flex items-center gap-1 text-[10px] font-medium cursor-pointer transition-colors ${
              subTool === 'convert'
                ? 'bg-[#84CC16] text-[#0A0D07]'
                : 'hover:bg-[#1E251E] text-[#CBD5C8]'
            }`}
          >
            <Spline className="w-3 h-3" />
            <span className="font-mono hidden sm:inline">Shift+C</span>
          </button>
        </div>

        {onToggleClosed && (
          <button
            type="button"
            onClick={() => {
              closedRef.current = !closedRef.current;
              setDirty(true);
              onToggleClosed(layer.id);
            }}
            className="h-6 px-2 rounded border border-[#242C24] bg-[#1A1F1A] hover:border-[#313B31] text-[10px] font-medium text-[#CBD5C8] hover:text-[#F3F6F1] cursor-pointer whitespace-nowrap"
          >
            {closed ? 'Open Path' : 'Close Path'}
          </button>
        )}

        <button
          type="button"
          onClick={() => {
            if (simplifyOpen) {
              // Closing without Apply restores original snapshot
              if (simplifyBaseRef.current) {
                const base = simplifyBaseRef.current;
                simplifyBaseRef.current = null;
                applyNextNodes(base, base.length > 0 ? [0] : []);
              }
              setSimplifyOpen(false);
              setSimplifyStats(null);
            } else {
              const snapshot = nodesRef.current.map((n) => ({ ...n }));
              simplifyBaseRef.current = snapshot;
              const initTol = 4;
              const initSmooth = 45;
              setSimplifyTolerance(initTol);
              setSmoothStrength(initSmooth);
              const { nodes: preview, beforeCount, afterCount } = autoSmoothAndSimplifyPath(
                snapshot,
                closedRef.current,
                {
                  simplifyTolerance: initTol,
                  smoothStrength: initSmooth / 100,
                  preserveCorners,
                }
              );
              setSimplifyStats({ before: beforeCount, after: afterCount });
              applyNextNodes(preview, preview.length > 0 ? [0] : []);
              setSimplifyOpen(true);
            }
          }}
          title="Auto-Smooth & Simplify path"
          className={`h-6 px-2 rounded border inline-flex items-center gap-1 text-[10px] font-medium cursor-pointer whitespace-nowrap transition-colors ${
            simplifyOpen
              ? 'bg-[#84CC16]/20 border-[#84CC16] text-[#A3E635]'
              : 'border-[#242C24] bg-[#1A1F1A] hover:border-[#84CC16]/60 text-[#CBD5C8] hover:text-[#F3F6F1]'
          }`}
        >
          <Wand2 className="w-3 h-3" />
          Smooth
        </button>

        <span className="hidden md:inline font-mono tabular-nums text-[10px] text-[#98A695] px-1 whitespace-nowrap">
          {statusSummary}
        </span>

        <button
          type="button"
          onClick={() => {
            if (simplifyOpen) {
              simplifyBaseRef.current = null;
              setSimplifyOpen(false);
              setSimplifyStats(null);
            }
            exitAndCommit();
          }}
          className="h-6 px-2.5 rounded bg-[#84CC16] hover:bg-[#A3E635] text-[#0A0D07] text-[10px] font-semibold inline-flex items-center gap-1 cursor-pointer shrink-0"
        >
          <Check className="w-3 h-3" />
          Done
        </button>
      </div>

      {/* Live Non-Destructive Smooth & Simplify Popover */}
      {simplifyOpen && (
        <div
          onMouseDown={(e) => e.stopPropagation()}
          onPointerDown={(e) => e.stopPropagation()}
          className="pointer-events-auto absolute top-14 left-1/2 -translate-x-1/2 w-[272px] rounded-xl bg-[#131713]/96 backdrop-blur-md border border-[#242C24] shadow-[0_18px_48px_rgba(0,0,0,0.78)] p-3 space-y-2.5 text-[11px] text-[#CBD5C8]"
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 font-medium text-[#F3F6F1]">
              <Wand2 className="w-3.5 h-3.5 text-[#A3E635]" />
              <span>Smooth &amp; Simplify</span>
            </div>
            {simplifyStats && (
              <span className="font-mono tabular-nums text-[10px] text-[#A3E635]">
                {simplifyStats.before} → {simplifyStats.after} pts
              </span>
            )}
          </div>

          {/* Quick presets */}
          <div className="grid grid-cols-3 gap-1">
            {[
              { label: 'Gentle', tol: 1.5, smooth: 30 },
              { label: 'Balanced', tol: 4, smooth: 50 },
              { label: 'Clean', tol: 10, smooth: 75 },
            ].map((p) => {
              const active =
                Math.abs(simplifyTolerance - p.tol) < 0.25 &&
                Math.abs(smoothStrength - p.smooth) < 2;
              return (
                <button
                  key={p.label}
                  type="button"
                  onClick={() => {
                    setSimplifyTolerance(p.tol);
                    setSmoothStrength(p.smooth);
                    const base = simplifyBaseRef.current;
                    if (!base) return;
                    const { nodes: preview, beforeCount, afterCount } = autoSmoothAndSimplifyPath(
                      base,
                      closedRef.current,
                      {
                        simplifyTolerance: p.tol,
                        smoothStrength: p.smooth / 100,
                        preserveCorners,
                      }
                    );
                    setSimplifyStats({ before: beforeCount, after: afterCount });
                    applyNextNodes(preview, preview.length > 0 ? [0] : []);
                  }}
                  className={`h-6 rounded border text-[10px] font-medium cursor-pointer transition-colors ${
                    active
                      ? 'bg-[#84CC16] border-[#84CC16] text-[#0A0D07]'
                      : 'bg-[#090B09] border-[#242C24] text-[#CBD5C8] hover:border-[#84CC16]/60'
                  }`}
                >
                  {p.label}
                </button>
              );
            })}
          </div>

          {/* Simplify Tolerance Slider */}
          <div className="space-y-1">
            <div className="flex items-center justify-between text-[10px]">
              <span className="text-[#98A695]">Simplify Tolerance</span>
              <span className="font-mono tabular-nums text-[#F3F6F1]">
                {simplifyTolerance.toFixed(1)} px
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={32}
              step={0.5}
              value={simplifyTolerance}
              onChange={(e) => {
                const nextTol = Number(e.target.value);
                setSimplifyTolerance(nextTol);
                const base = simplifyBaseRef.current;
                if (!base) return;
                const { nodes: preview, beforeCount, afterCount } = autoSmoothAndSimplifyPath(
                  base,
                  closedRef.current,
                  {
                    simplifyTolerance: nextTol,
                    smoothStrength: smoothStrength / 100,
                    preserveCorners,
                  }
                );
                setSimplifyStats({ before: beforeCount, after: afterCount });
                applyNextNodes(preview, preview.length > 0 ? [0] : []);
              }}
              className="w-full h-1.5 bg-[#090B09] rounded-lg appearance-none cursor-pointer accent-[#84CC16]"
            />
          </div>

          {/* Smooth Strength Slider */}
          <div className="space-y-1">
            <div className="flex items-center justify-between text-[10px]">
              <span className="text-[#98A695]">Curve Smoothing</span>
              <span className="font-mono tabular-nums text-[#F3F6F1]">{smoothStrength}%</span>
            </div>
            <input
              type="range"
              min={0}
              max={100}
              step={1}
              value={smoothStrength}
              onChange={(e) => {
                const nextSmooth = Number(e.target.value);
                setSmoothStrength(nextSmooth);
                const base = simplifyBaseRef.current;
                if (!base) return;
                const { nodes: preview, beforeCount, afterCount } = autoSmoothAndSimplifyPath(
                  base,
                  closedRef.current,
                  {
                    simplifyTolerance,
                    smoothStrength: nextSmooth / 100,
                    preserveCorners,
                  }
                );
                setSimplifyStats({ before: beforeCount, after: afterCount });
                applyNextNodes(preview, preview.length > 0 ? [0] : []);
              }}
              className="w-full h-1.5 bg-[#090B09] rounded-lg appearance-none cursor-pointer accent-[#84CC16]"
            />
          </div>

          {/* Preserve sharp corners checkbox */}
          <label className="flex items-center justify-between gap-2 text-[10.5px] text-[#CBD5C8] cursor-pointer select-none pt-0.5">
            <span>Preserve sharp corners</span>
            <input
              type="checkbox"
              checked={preserveCorners}
              onChange={(e) => {
                const nextKeep = e.target.checked;
                setPreserveCorners(nextKeep);
                const base = simplifyBaseRef.current;
                if (!base) return;
                const { nodes: preview, beforeCount, afterCount } = autoSmoothAndSimplifyPath(
                  base,
                  closedRef.current,
                  {
                    simplifyTolerance,
                    smoothStrength: smoothStrength / 100,
                    preserveCorners: nextKeep,
                  }
                );
                setSimplifyStats({ before: beforeCount, after: afterCount });
                applyNextNodes(preview, preview.length > 0 ? [0] : []);
              }}
              className="w-3.5 h-3.5 rounded accent-[#84CC16] cursor-pointer"
            />
          </label>

          {/* Actions */}
          <div className="flex items-center gap-1.5 pt-1 border-t border-[#242C24]">
            <button
              type="button"
              onClick={() => {
                const base = simplifyBaseRef.current;
                if (base) {
                  simplifyBaseRef.current = null;
                  applyNextNodes(base, base.length > 0 ? [0] : []);
                }
                setSimplifyOpen(false);
                setSimplifyStats(null);
              }}
              className="h-7 px-2.5 rounded-md border border-[#242C24] bg-[#090B09] hover:border-[#313B31] text-[10.5px] font-medium text-[#98A695] hover:text-[#F3F6F1] inline-flex items-center gap-1 cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" />
              Cancel
            </button>
            <button
              type="button"
              onClick={() => {
                simplifyBaseRef.current = null;
                setSimplifyOpen(false);
                setSimplifyStats(null);
                setHudText('Path smoothed');
                window.setTimeout(() => setHudText(null), 1200);
              }}
              className="flex-1 h-7 px-2.5 rounded-md bg-[#84CC16] hover:bg-[#A3E635] text-[#0A0D07] text-[10.5px] font-semibold inline-flex items-center justify-center gap-1 cursor-pointer"
            >
              <Check className="w-3 h-3" />
              Apply
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
