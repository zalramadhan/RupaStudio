import React, {
  forwardRef,
  useCallback,
  useEffect,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  Stage,
  Layer,
  Rect,
  Circle,
  Text,
  Image as KonvaImage,
  Transformer,
  Group,
  Star,
  Shape,
} from 'react-konva';
import Konva from 'konva';
import {
  Upload,
  Type,
  LayoutTemplate,
  ZoomIn,
  ZoomOut,
  Maximize,
  Grid3X3,
  Frame,
} from 'lucide-react';
import type {
  CanvasConfig,
  CanvasLayer,
  ImageLayer,
  ShapeLayer,
  TextLayer,
} from '../types/editor';
import { loadHtmlImage } from '../lib/imageUtils';
import { ensureFontsLoaded } from '../lib/googleFonts';
import {
  computeImageCropRect,
  computeSmartSnap,
  type GapIndicator,
  type SnapGuideLine,
} from '../lib/layoutUtils';

export interface ExportRenderOptions {
  format: 'png' | 'jpeg' | 'webp';
  quality: number;
  scale?: number;
  transparentBg?: boolean;
}

export interface CanvasStageHandle {
  exportToDataUrl: (options: ExportRenderOptions) => Promise<string>;
  exportToBlob: (options: ExportRenderOptions) => Promise<Blob>;
}

interface CanvasStageProps {
  canvas: CanvasConfig;
  layers: CanvasLayer[];
  selectedLayerIds: string[];
  zoom: number;
  showSafeZones: boolean;
  showGrid: boolean;
  showThirds: boolean;
  snapToGrid: boolean;
  gridSize: number;
  onSelectLayers: (ids: string[]) => void;
  onToggleSelectLayer: (id: string) => void;
  onUpdateLayerLocal: (id: string, patch: Partial<CanvasLayer>) => void;
  onCommitLayerUpdate: (
    id: string,
    patch: Partial<CanvasLayer>,
    prevSnapshot?: CanvasLayer[]
  ) => void;
  onCommitBatchUpdates: (
    updates: Array<{ id: string; patch: Partial<CanvasLayer> }>,
    prevSnapshot?: CanvasLayer[]
  ) => void;
  onDropFiles: (files: FileList) => void;
  onQuickAction: (action: 'upload' | 'text' | 'template') => void;
  onZoomChange: (nextZoom: number) => void;
  onFitZoom: () => void;
  onToggleGrid: () => void;
  onToggleSafeZones: () => void;
  onContextMenu?: (pos: { x: number; y: number; targetLayerId: string | null }) => void;
}

// ---------------------------------------------------------------------------
// Image Layer with Crop/Reframe Mask, Flip H/V & Konva Color Filters
// ---------------------------------------------------------------------------

interface ImageNodeProps {
  layer: ImageLayer;
  commonProps: Record<string, unknown>;
  onRegisterNode: (id: string, node: Konva.Node | null) => void;
}

// ---------------------------------------------------------------------------
// Gradient, Shadow & Frame Clip Helpers
// ---------------------------------------------------------------------------

function getBoxGradientPoints(width: number, height: number, angleDeg: number) {
  const angle = ((angleDeg || 135) * Math.PI) / 180;
  const cx = width / 2;
  const cy = height / 2;
  const len = Math.sqrt(width * width + height * height) / 2;
  return {
    start: { x: cx - Math.cos(angle) * len, y: cy - Math.sin(angle) * len },
    end: { x: cx + Math.cos(angle) * len, y: cy + Math.sin(angle) * len },
  };
}

function drawImageFramePath(
  ctx: Konva.Context,
  shape: ImageLayer['frameShape'],
  w: number,
  h: number,
  cornerRadius: number
) {
  const s = shape || 'none';
  ctx.beginPath();

  if (s === 'circle') {
    ctx.ellipse(w / 2, h / 2, w / 2, h / 2, 0, 0, Math.PI * 2);
  } else if (s === 'pill') {
    const r = Math.min(w, h) / 2;
    ctx.moveTo(r, 0);
    ctx.lineTo(w - r, 0);
    ctx.arc(w - r, r, r, -Math.PI / 2, Math.PI / 2);
    ctx.lineTo(r, h);
    ctx.arc(r, r, r, Math.PI / 2, (Math.PI * 3) / 2);
  } else if (s === 'arch') {
    const r = Math.min(w / 2, h);
    ctx.moveTo(0, h);
    ctx.lineTo(0, r);
    ctx.arc(w / 2, r, w / 2, Math.PI, 0);
    ctx.lineTo(w, h);
  } else if (s === 'diamond') {
    ctx.moveTo(w / 2, 0);
    ctx.lineTo(w, h / 2);
    ctx.lineTo(w / 2, h);
    ctx.lineTo(0, h / 2);
  } else if (s === 'hexagon') {
    ctx.moveTo(w * 0.5, 0);
    ctx.lineTo(w, h * 0.25);
    ctx.lineTo(w, h * 0.75);
    ctx.lineTo(w * 0.5, h);
    ctx.lineTo(0, h * 0.75);
    ctx.lineTo(0, h * 0.25);
  } else if (s === 'rounded' || cornerRadius > 0) {
    const r = Math.min(s === 'rounded' ? Math.max(cornerRadius, Math.min(w, h) * 0.12) : cornerRadius, w / 2, h / 2);
    ctx.moveTo(r, 0);
    ctx.lineTo(w - r, 0);
    ctx.quadraticCurveTo(w, 0, w, r);
    ctx.lineTo(w, h - r);
    ctx.quadraticCurveTo(w, h, w - r, h);
    ctx.lineTo(r, h);
    ctx.quadraticCurveTo(0, h, 0, h - r);
    ctx.lineTo(0, r);
    ctx.quadraticCurveTo(0, 0, r, 0);
  } else {
    ctx.rect(0, 0, w, h);
  }
  ctx.closePath();
}

const FilteredImageNode: React.FC<ImageNodeProps> = ({
  layer,
  commonProps,
  onRegisterNode,
}) => {
  const [img, setImg] = useState<HTMLImageElement | null>(null);
  const groupRef = useRef<Konva.Group | null>(null);
  const imageRef = useRef<Konva.Image | null>(null);

  useEffect(() => {
    let active = true;
    loadHtmlImage(layer.src)
      .then((loaded) => {
        if (active) setImg(loaded);
      })
      .catch(() => {
        if (active) setImg(null);
      });
    return () => {
      active = false;
    };
  }, [layer.src]);

  const hue = layer.hue ?? 0;

  const filters = useMemo(() => {
    const activeFilters: Array<typeof Konva.Filters.Brighten> = [];
    if (layer.brightness !== 0) activeFilters.push(Konva.Filters.Brighten);
    if (layer.contrast !== 0) activeFilters.push(Konva.Filters.Contrast);
    if (layer.saturation !== 0 || hue !== 0) activeFilters.push(Konva.Filters.HSL);
    if (layer.blur > 0) activeFilters.push(Konva.Filters.Blur);
    if (layer.grayscale) activeFilters.push(Konva.Filters.Grayscale);
    return activeFilters;
  }, [layer.brightness, layer.contrast, layer.saturation, hue, layer.blur, layer.grayscale]);

  const cropRect = useMemo(
    () => computeImageCropRect(layer),
    [
      layer.naturalWidth,
      layer.naturalHeight,
      layer.width,
      layer.height,
      layer.cropScale,
      layer.cropX,
      layer.cropY,
    ]
  );

  useEffect(() => {
    const node = imageRef.current;
    if (!node || !img) return;
    if (filters.length > 0) {
      node.cache({ pixelRatio: 1 });
    } else {
      node.clearCache();
    }
    node.getLayer()?.batchDraw();
  }, [
    img,
    filters,
    layer.width,
    layer.height,
    layer.cornerRadius,
    layer.frameShape,
    layer.brightness,
    layer.contrast,
    layer.saturation,
    hue,
    layer.blur,
    layer.grayscale,
    cropRect.x,
    cropRect.y,
    cropRect.width,
    cropRect.height,
  ]);

  useEffect(() => {
    onRegisterNode(layer.id, groupRef.current);
    return () => onRegisterNode(layer.id, null);
  }, [layer.id, onRegisterNode]);

  if (!img) return null;

  const flipX = Boolean(layer.flipX);
  const flipY = Boolean(layer.flipY);
  const useClip = Boolean(
    (layer.frameShape && layer.frameShape !== 'none') || layer.cornerRadius > 0
  );

  return (
    <Group
      ref={groupRef}
      {...commonProps}
      width={layer.width}
      height={layer.height}
      globalCompositeOperation={layer.blendMode || 'source-over'}
      shadowEnabled={Boolean(layer.shadowEnabled)}
      shadowColor={layer.shadowColor || '#000000'}
      shadowBlur={layer.shadowBlur ?? 20}
      shadowOffsetX={layer.shadowOffsetX ?? 0}
      shadowOffsetY={layer.shadowOffsetY ?? 10}
      shadowOpacity={layer.shadowEnabled ? (layer.shadowOpacity ?? 0.45) : 0}
    >
      <Group
        clipFunc={
          useClip
            ? (ctx) =>
                drawImageFramePath(
                  ctx,
                  layer.frameShape,
                  layer.width,
                  layer.height,
                  layer.cornerRadius
                )
            : undefined
        }
      >
        <KonvaImage
          ref={imageRef}
          x={flipX ? layer.width : 0}
          y={flipY ? layer.height : 0}
          scaleX={flipX ? -1 : 1}
          scaleY={flipY ? -1 : 1}
          image={img}
          width={layer.width}
          height={layer.height}
          crop={cropRect}
          filters={filters}
          brightness={layer.brightness}
          contrast={layer.contrast}
          saturation={layer.saturation}
          hue={hue}
          blurRadius={layer.blur}
        />
      </Group>
    </Group>
  );
};

// ---------------------------------------------------------------------------
// Text Layer
// ---------------------------------------------------------------------------

interface TextNodeProps {
  layer: TextLayer;
  isEditing: boolean;
  commonProps: Record<string, unknown>;
  onDblClick: () => void;
  onRegisterNode: (id: string, node: Konva.Node | null) => void;
}

const StyledTextNode: React.FC<TextNodeProps> = ({
  layer,
  isEditing,
  commonProps,
  onDblClick,
  onRegisterNode,
}) => {
  const groupRef = useRef<Konva.Group | null>(null);
  const textRef = useRef<Konva.Text | null>(null);
  const [measuredHeight, setMeasuredHeight] = useState(layer.height);

  const displayedText = useMemo(() => {
    if (layer.textTransform === 'uppercase') return layer.text.toUpperCase();
    if (layer.textTransform === 'lowercase') return layer.text.toLowerCase();
    return layer.text;
  }, [layer.text, layer.textTransform]);

  const konvaFontStyle = `${layer.fontStyle === 'italic' ? 'italic ' : ''}${layer.fontWeight}`;

  useEffect(() => {
    if (textRef.current) {
      const h = textRef.current.height();
      if (Number.isFinite(h) && h > 0) {
        setMeasuredHeight(h);
      }
    }
  }, [
    displayedText,
    layer.width,
    layer.fontSize,
    layer.fontFamily,
    layer.fontWeight,
    layer.fontStyle,
    layer.lineHeight,
    layer.letterSpacing,
  ]);

  useEffect(() => {
    onRegisterNode(layer.id, groupRef.current);
    return () => onRegisterNode(layer.id, null);
  }, [layer.id, onRegisterNode]);

  const hasBg = layer.backgroundOpacity > 0;
  const pad = layer.backgroundPadding || 0;
  const hasGradient = Boolean(layer.fillGradient?.enabled);
  const curveAngle = layer.curveAngle ?? 0;
  const isCurved = Math.abs(curveAngle) >= 2;
  const textH = Math.max(layer.height, measuredHeight);
  const gradPts = hasGradient
    ? getBoxGradientPoints(layer.width, textH, layer.fillGradient?.angle ?? 90)
    : null;

  const curvedTextGeometry = useMemo(() => {
    if (!isCurved) return null;
    const raw = displayedText.replace(/\r?\n/g, ' ').trim() || ' ';
    const chars = Array.from(raw);
    const fontStr = `${layer.fontStyle === 'italic' ? 'italic ' : ''}${layer.fontWeight} ${layer.fontSize}px "${layer.fontFamily}", sans-serif`;
    const measureCanvas = document.createElement('canvas');
    const ctx = measureCanvas.getContext('2d');
    if (ctx) ctx.font = fontStr;
    const spacing = layer.letterSpacing || 0;
    const widths = chars.map((ch) => (ctx ? ctx.measureText(ch).width : layer.fontSize * 0.6));
    const totalLen =
      widths.reduce((acc, w) => acc + w, 0) + spacing * Math.max(0, chars.length - 1);
    const clampedDeg = Math.max(-360, Math.min(360, curveAngle));
    const arcRad = (Math.abs(clampedDeg) * Math.PI) / 180;
    // Keep radius roomy enough so 360° closes neatly without letters overlapping
    const minFullCircleR = (totalLen + spacing + layer.fontSize * 0.45) / (Math.PI * 2);
    const rawR = totalLen / Math.max(0.05, arcRad);
    const radius =
      Math.abs(clampedDeg) >= 340
        ? Math.max(layer.fontSize * 1.1, minFullCircleR)
        : Math.max(layer.fontSize * 0.9, rawR);
    const effectiveArcRad =
      Math.abs(clampedDeg) >= 340
        ? (totalLen / Math.max(1, radius)) * (Math.abs(clampedDeg) / 360)
        : arcRad;

    const cx = layer.width / 2;
    const cy = radius + layer.fontSize * 0.7;
    const boxSize = Math.ceil((radius + layer.fontSize * 0.9) * 2);
    return {
      chars,
      widths,
      spacing,
      fontStr,
      totalLen,
      radius,
      effectiveArcRad,
      positive: clampedDeg > 0,
      cx,
      cy: clampedDeg > 0 ? cy : Math.max(layer.fontSize * 0.9, textH / 2) - radius + layer.fontSize * 0.45,
      hitWidth: Math.max(layer.width, boxSize),
      hitHeight: Math.max(textH, Math.abs(clampedDeg) >= 200 ? boxSize : layer.fontSize * 1.8 + radius * (1 - Math.cos(Math.min(Math.PI, effectiveArcRad / 2)))),
    };
  }, [
    isCurved,
    displayedText,
    layer.fontStyle,
    layer.fontWeight,
    layer.fontSize,
    layer.fontFamily,
    layer.letterSpacing,
    layer.width,
    textH,
    curveAngle,
  ]);

  return (
    <Group
      ref={groupRef}
      {...commonProps}
      width={layer.width}
      height={textH}
      opacity={isEditing ? 0 : layer.opacity}
      globalCompositeOperation={layer.blendMode || 'source-over'}
      onDblClick={onDblClick}
      onDblTap={onDblClick}
    >
      {hasBg && !isCurved && (
        <Rect
          x={-pad}
          y={-pad / 2}
          width={layer.width + pad * 2}
          height={Math.max(layer.fontSize * layer.lineHeight, measuredHeight) + pad}
          fill={layer.backgroundColor}
          opacity={layer.backgroundOpacity}
          cornerRadius={layer.backgroundRadius}
          listening={true}
        />
      )}

      {isCurved && curvedTextGeometry ? (
        <>
          <Rect
            x={(layer.width - curvedTextGeometry.hitWidth) / 2}
            y={
              curvedTextGeometry.positive
                ? -layer.fontSize * 0.25
                : curvedTextGeometry.cy + curvedTextGeometry.radius - curvedTextGeometry.hitHeight
            }
            width={curvedTextGeometry.hitWidth}
            height={curvedTextGeometry.hitHeight}
            fill="rgba(0,0,0,0.001)"
            listening={true}
          />
          <Shape
            listening={false}
            sceneFunc={(context) => {
              const rawCtx = context._context;
              const { chars, widths, spacing, fontStr, radius, effectiveArcRad, positive, cx, cy } =
                curvedTextGeometry;
              rawCtx.save();
              rawCtx.font = fontStr;
              rawCtx.textAlign = 'center';
              rawCtx.textBaseline = 'middle';
              rawCtx.lineJoin = 'round';

              if (layer.shadowEnabled) {
                rawCtx.shadowColor = layer.shadowColor || '#000000';
                rawCtx.shadowBlur = layer.shadowBlur ?? 16;
                rawCtx.shadowOffsetX = layer.shadowOffsetX ?? 0;
                rawCtx.shadowOffsetY = layer.shadowOffsetY ?? 6;
              } else {
                rawCtx.shadowColor = 'transparent';
                rawCtx.shadowBlur = 0;
              }

              let fillStyle: string | CanvasGradient = layer.fill;
              if (hasGradient && layer.fillGradient) {
                const span = radius + layer.fontSize;
                const angleRad = ((layer.fillGradient.angle ?? 90) * Math.PI) / 180;
                const gx1 = cx - Math.cos(angleRad) * span;
                const gy1 = cy - Math.sin(angleRad) * span;
                const gx2 = cx + Math.cos(angleRad) * span;
                const gy2 = cy + Math.sin(angleRad) * span;
                const grad = rawCtx.createLinearGradient(gx1, gy1, gx2, gy2);
                grad.addColorStop(0, layer.fillGradient.from);
                grad.addColorStop(1, layer.fillGradient.to);
                fillStyle = grad;
              }

              rawCtx.fillStyle = fillStyle;
              if (layer.strokeWidth > 0) {
                rawCtx.strokeStyle = layer.stroke || '#000000';
                rawCtx.lineWidth = layer.strokeWidth;
              }

              let dist = 0;
              for (let i = 0; i < chars.length; i++) {
                const ch = chars[i];
                const w = widths[i];
                const charCenter = dist + w / 2;
                const ratio =
                  curvedTextGeometry.totalLen > 0
                    ? charCenter / curvedTextGeometry.totalLen
                    : 0.5;

                const theta = positive
                  ? -Math.PI / 2 - effectiveArcRad / 2 + ratio * effectiveArcRad
                  : Math.PI / 2 + effectiveArcRad / 2 - ratio * effectiveArcRad;

                const px = cx + Math.cos(theta) * radius;
                const py = cy + Math.sin(theta) * radius;
                const rot = positive ? theta + Math.PI / 2 : theta - Math.PI / 2;

                rawCtx.save();
                rawCtx.translate(px, py);
                rawCtx.rotate(rot);
                if (layer.strokeWidth > 0) {
                  rawCtx.strokeText(ch, 0, 0);
                }
                rawCtx.fillText(ch, 0, 0);
                rawCtx.restore();

                dist += w + spacing;
              }
              rawCtx.restore();
            }}
          />
        </>
      ) : (
        <Text
          ref={textRef}
          x={0}
          y={0}
          width={layer.width}
          text={displayedText}
          fontFamily={`"${layer.fontFamily}", sans-serif`}
          fontSize={layer.fontSize}
          fontStyle={konvaFontStyle}
          align={layer.textAlign}
          lineHeight={layer.lineHeight}
          letterSpacing={layer.letterSpacing}
          fill={hasGradient ? undefined : layer.fill}
          fillLinearGradientStartPoint={gradPts?.start}
          fillLinearGradientEndPoint={gradPts?.end}
          fillLinearGradientColorStops={
            hasGradient && layer.fillGradient
              ? [0, layer.fillGradient.from, 1, layer.fillGradient.to]
              : undefined
          }
          stroke={layer.strokeWidth > 0 ? layer.stroke : undefined}
          strokeWidth={layer.strokeWidth > 0 ? layer.strokeWidth : 0}
          fillAfterStrokeEnabled={layer.strokeWidth > 0}
          lineJoin="round"
          shadowEnabled={layer.shadowEnabled}
          shadowColor={layer.shadowColor}
          shadowBlur={layer.shadowBlur}
          shadowOffsetX={layer.shadowOffsetX ?? 0}
          shadowOffsetY={layer.shadowOffsetY}
          shadowOpacity={layer.shadowEnabled ? (layer.shadowOpacity ?? 0.65) : 0}
          wrap="word"
        />
      )}
    </Group>
  );
};

// ---------------------------------------------------------------------------
// Shape Layer
// ---------------------------------------------------------------------------

interface ShapeNodeProps {
  layer: ShapeLayer;
  commonProps: Record<string, unknown>;
  onRegisterNode: (id: string, node: Konva.Node | null) => void;
}

const ShapeNode: React.FC<ShapeNodeProps> = ({ layer, commonProps, onRegisterNode }) => {
  const ref = useRef<Konva.Node | null>(null);

  useEffect(() => {
    onRegisterNode(layer.id, ref.current);
    return () => onRegisterNode(layer.id, null);
  }, [layer.id, onRegisterNode]);

  const hasGradient = Boolean(layer.fillGradient?.enabled);
  const gradPts = hasGradient
    ? getBoxGradientPoints(layer.width, layer.height, layer.fillGradient?.angle ?? 135)
    : null;

  const fillProps = hasGradient && layer.fillGradient && gradPts
    ? {
        fillLinearGradientStartPoint: gradPts.start,
        fillLinearGradientEndPoint: gradPts.end,
        fillLinearGradientColorStops: [0, layer.fillGradient.from, 1, layer.fillGradient.to],
      }
    : { fill: layer.fill };

  const fxProps = {
    globalCompositeOperation: layer.blendMode || 'source-over',
    shadowEnabled: Boolean(layer.shadowEnabled),
    shadowColor: layer.shadowColor || '#000000',
    shadowBlur: layer.shadowBlur ?? 18,
    shadowOffsetX: layer.shadowOffsetX ?? 0,
    shadowOffsetY: layer.shadowOffsetY ?? 8,
    shadowOpacity: layer.shadowEnabled ? (layer.shadowOpacity ?? 0.45) : 0,
  };

  if (layer.type === 'circle') {
    const r = Math.min(layer.width, layer.height) / 2;
    const cGradPts = hasGradient
      ? getBoxGradientPoints(r * 2, r * 2, layer.fillGradient?.angle ?? 135)
      : null;
    return (
      <Circle
        ref={(n) => {
          ref.current = n;
        }}
        {...commonProps}
        {...fxProps}
        x={layer.x + layer.width / 2}
        y={layer.y + layer.height / 2}
        radius={r}
        scaleX={r > 0 ? layer.width / (r * 2) : 1}
        scaleY={r > 0 ? layer.height / (r * 2) : 1}
        {...(hasGradient && layer.fillGradient && cGradPts
          ? {
              fillLinearGradientStartPoint: { x: cGradPts.start.x - r, y: cGradPts.start.y - r },
              fillLinearGradientEndPoint: { x: cGradPts.end.x - r, y: cGradPts.end.y - r },
              fillLinearGradientColorStops: [0, layer.fillGradient.from, 1, layer.fillGradient.to],
            }
          : { fill: layer.fill })}
        stroke={layer.strokeWidth > 0 ? layer.stroke : undefined}
        strokeWidth={layer.strokeWidth}
      />
    );
  }

  if (layer.type === 'line') {
    return (
      <Rect
        ref={(n) => {
          ref.current = n;
        }}
        {...commonProps}
        {...fxProps}
        width={layer.width}
        height={Math.max(2, layer.height)}
        {...fillProps}
        cornerRadius={layer.cornerRadius}
      />
    );
  }

  if (layer.type === 'arrow') {
    return (
      <Group
        ref={(n) => {
          ref.current = n;
        }}
        {...commonProps}
        {...fxProps}
        width={layer.width}
        height={layer.height}
      >
        <Shape
          width={layer.width}
          height={layer.height}
          {...fillProps}
          stroke={layer.strokeWidth > 0 ? layer.stroke : undefined}
          strokeWidth={layer.strokeWidth}
          lineJoin="round"
          sceneFunc={(ctx, shape) => {
            const w = layer.width;
            const h = layer.height;
            const shaftTop = h * 0.3;
            const shaftBottom = h * 0.7;
            const headStart = w * 0.62;
            ctx.beginPath();
            ctx.moveTo(0, shaftTop);
            ctx.lineTo(headStart, shaftTop);
            ctx.lineTo(headStart, 0);
            ctx.lineTo(w, h / 2);
            ctx.lineTo(headStart, h);
            ctx.lineTo(headStart, shaftBottom);
            ctx.lineTo(0, shaftBottom);
            ctx.closePath();
            ctx.fillStrokeShape(shape);
          }}
        />
      </Group>
    );
  }

  if (layer.type === 'star') {
    const outerR = Math.min(layer.width, layer.height) / 2;
    const innerR = outerR * 0.44;
    return (
      <Group
        ref={(n) => {
          ref.current = n;
        }}
        {...commonProps}
        {...fxProps}
        width={layer.width}
        height={layer.height}
      >
        <Star
          x={layer.width / 2}
          y={layer.height / 2}
          numPoints={5}
          outerRadius={outerR}
          innerRadius={innerR}
          scaleX={outerR > 0 ? layer.width / (outerR * 2) : 1}
          scaleY={outerR > 0 ? layer.height / (outerR * 2) : 1}
          {...(hasGradient && layer.fillGradient
            ? {
                fillLinearGradientStartPoint: { x: -outerR, y: -outerR },
                fillLinearGradientEndPoint: { x: outerR, y: outerR },
                fillLinearGradientColorStops: [0, layer.fillGradient.from, 1, layer.fillGradient.to],
              }
            : { fill: layer.fill })}
          stroke={layer.strokeWidth > 0 ? layer.stroke : undefined}
          strokeWidth={layer.strokeWidth}
          lineJoin="round"
        />
      </Group>
    );
  }

  if (layer.type === 'badge') {
    return (
      <Group
        ref={(n) => {
          ref.current = n;
        }}
        {...commonProps}
        {...fxProps}
        width={layer.width}
        height={layer.height}
      >
        <Shape
          width={layer.width}
          height={layer.height}
          {...fillProps}
          stroke={layer.strokeWidth > 0 ? layer.stroke : undefined}
          strokeWidth={layer.strokeWidth}
          lineJoin="round"
          sceneFunc={(ctx, shape) => {
            const cx = layer.width / 2;
            const cy = layer.height / 2;
            const rxOuter = layer.width / 2;
            const ryOuter = layer.height / 2;
            const rxInner = rxOuter * 0.82;
            const ryInner = ryOuter * 0.82;
            const points = 16;
            ctx.beginPath();
            for (let i = 0; i < points * 2; i++) {
              const angle = (i * Math.PI) / points - Math.PI / 2;
              const rx = i % 2 === 0 ? rxOuter : rxInner;
              const ry = i % 2 === 0 ? ryOuter : ryInner;
              const px = cx + Math.cos(angle) * rx;
              const py = cy + Math.sin(angle) * ry;
              if (i === 0) ctx.moveTo(px, py);
              else ctx.lineTo(px, py);
            }
            ctx.closePath();
            ctx.fillStrokeShape(shape);
          }}
        />
      </Group>
    );
  }

  return (
    <Rect
      ref={(n) => {
        ref.current = n;
      }}
      {...commonProps}
      {...fxProps}
      width={layer.width}
      height={layer.height}
      {...fillProps}
      stroke={layer.strokeWidth > 0 ? layer.stroke : undefined}
      strokeWidth={layer.strokeWidth}
      cornerRadius={layer.cornerRadius}
    />
  );
};

// ---------------------------------------------------------------------------
// Screen-Space Grid Lines & Rule-of-Thirds Overlay (non-exporting)
// ---------------------------------------------------------------------------

const GridOverlay: React.FC<{
  canvas: CanvasConfig;
  zoom: number;
  showGrid: boolean;
  showThirds: boolean;
  gridSize: number;
}> = ({ canvas, zoom, showGrid, showThirds, gridSize }) => {
  if (!showGrid && !showThirds) return null;
  const scaledStep = Math.max(8, gridSize * zoom);
  const majorStep = scaledStep * 4;

  return (
    <div className="pointer-events-none absolute inset-0 z-10 overflow-hidden">
      {showGrid && (
        <div
          className="absolute inset-0"
          style={{
            backgroundImage: `
              linear-gradient(to right, rgba(132, 204, 22, 0.25) 1px, transparent 1px),
              linear-gradient(to bottom, rgba(132, 204, 22, 0.25) 1px, transparent 1px),
              linear-gradient(to right, rgba(152, 166, 149, 0.14) 1px, transparent 1px),
              linear-gradient(to bottom, rgba(152, 166, 149, 0.14) 1px, transparent 1px)
            `,
            backgroundSize: `${majorStep}px ${majorStep}px, ${majorStep}px ${majorStep}px, ${scaledStep}px ${scaledStep}px, ${scaledStep}px ${scaledStep}px`,
          }}
        />
      )}

      {showThirds && (
        <>
          <div className="absolute inset-y-0 left-1/3 w-px bg-lime-400/55" />
          <div className="absolute inset-y-0 left-2/3 w-px bg-lime-400/55" />
          <div className="absolute inset-x-0 top-1/3 h-px bg-lime-400/55" />
          <div className="absolute inset-x-0 top-2/3 h-px bg-lime-400/55" />
        </>
      )}

      {/* Subtle Center Crosshair Marks when grid is visible */}
      {showGrid && (
        <>
          <div
            className="absolute inset-y-0 left-1/2 w-px border-l border-dashed border-[#84CC16]/50"
            aria-hidden="true"
          />
          <div
            className="absolute inset-x-0 top-1/2 h-px border-t border-dashed border-[#84CC16]/50"
            aria-hidden="true"
          />
        </>
      )}

      {showGrid && canvas.width > 0 && (
        <span className="absolute top-1.5 right-1.5 text-[9px] font-mono tabular-nums text-[#BEF264] bg-[#090B09]/80 px-1.5 py-0.5 rounded-sm">
          Grid {gridSize}px
        </span>
      )}
    </div>
  );
};

// ---------------------------------------------------------------------------
// Social Media Safe-Zone Overlay (non-exporting)
// ---------------------------------------------------------------------------

const SafeZoneOverlay: React.FC<{ canvas: CanvasConfig }> = ({ canvas }) => {
  const ratio = canvas.height / Math.max(1, canvas.width);
  const isVerticalReel = canvas.presetId === 'ig-story' || ratio >= 1.55;
  const isYoutube = canvas.presetId === 'yt-thumb';
  const isFbCover = canvas.presetId === 'fb-cover';

  if (isVerticalReel) {
    return (
      <div className="pointer-events-none absolute inset-0 z-20">
        <div
          className="absolute inset-x-0 top-0 bg-amber-400/12 border-b border-dashed border-amber-400/70 flex items-end justify-center pb-1"
          style={{ height: '14%' }}
        >
          <span className="text-[10px] font-mono text-amber-200 bg-black/55 px-1.5 py-0.5 rounded-sm">
            Header / Profil (14%)
          </span>
        </div>
        <div
          className="absolute right-0 bg-amber-400/12 border-l border-dashed border-amber-400/70 flex items-center justify-center"
          style={{ top: '42%', height: '38%', width: '15%' }}
        >
          <span className="text-[9px] font-mono text-amber-200 bg-black/55 px-1 py-0.5 rounded-sm -rotate-90 whitespace-nowrap">
            Ikon
          </span>
        </div>
        <div
          className="absolute inset-x-0 bottom-0 bg-amber-400/12 border-t border-dashed border-amber-400/70 flex items-start justify-center pt-1"
          style={{ height: '20%' }}
        >
          <span className="text-[10px] font-mono text-amber-200 bg-black/55 px-1.5 py-0.5 rounded-sm">
            Caption / Audio (20%)
          </span>
        </div>
        <div
          className="absolute border border-emerald-400/40"
          style={{ top: '14%', bottom: '20%', left: '6%', right: '15%' }}
        />
      </div>
    );
  }

  if (isYoutube) {
    return (
      <div className="pointer-events-none absolute inset-0 z-20">
        <div
          className="absolute border border-dashed border-emerald-400/60"
          style={{ inset: '5%' }}
        />
        <div
          className="absolute bg-amber-400/18 border border-dashed border-amber-400/80 flex items-center justify-center"
          style={{ right: '2%', bottom: '4%', width: '16%', height: '14%' }}
        >
          <span className="text-[10px] font-mono text-amber-100 bg-black/60 px-1 py-0.5 rounded-sm">
            Durasi
          </span>
        </div>
      </div>
    );
  }

  if (isFbCover) {
    return (
      <div className="pointer-events-none absolute inset-0 z-20">
        <div
          className="absolute inset-y-0 border-x border-dashed border-emerald-400/70 bg-emerald-400/5 flex items-start justify-center pt-1"
          style={{ left: '11%', right: '11%' }}
        >
          <span className="text-[10px] font-mono text-emerald-200 bg-black/55 px-1.5 py-0.5 rounded-sm">
            Area Aman Mobile
          </span>
        </div>
      </div>
    );
  }

  return (
    <div className="pointer-events-none absolute inset-0 z-20">
      <div
        className="absolute border border-dashed border-emerald-400/55"
        style={{ inset: '6%' }}
      >
        <span className="absolute -top-4 left-0 text-[9px] font-mono text-emerald-300 bg-black/55 px-1 py-0.5 rounded-sm">
          Margin Aman 6%
        </span>
      </div>
      <div className="absolute inset-y-0 left-1/2 w-px border-l border-dashed border-white/20" />
      <div className="absolute inset-x-0 top-1/2 h-px border-t border-dashed border-white/20" />
    </div>
  );
};

// ---------------------------------------------------------------------------
// Screen-Space Smart Snapping Guides, Equal-Gap Badges & Drag Readout
// ---------------------------------------------------------------------------

const SmartGuidesOverlay: React.FC<{
  guides: SnapGuideLine[];
  gaps: GapIndicator[];
  dragReadout: { x: number; y: number; boxX: number; boxY: number; boxW: number } | null;
  zoom: number;
}> = ({ guides, gaps, dragReadout, zoom }) => {
  if (guides.length === 0 && gaps.length === 0 && !dragReadout) return null;

  const getGuideColor = (kind: SnapGuideLine['kind']) => {
    if (kind === 'layer') return '#A3E635';
    if (kind === 'thirds') return '#22C55E';
    if (kind === 'grid') return '#4ADE80';
    return '#84CC16';
  };

  return (
    <div className="pointer-events-none absolute inset-0 z-30">
      {/* Guide Segments */}
      {guides.map((g, idx) => {
        const color = getGuideColor(g.kind);
        if (g.orientation === 'v') {
          const top = g.start * zoom;
          const height = Math.max(1, (g.end - g.start) * zoom);
          return (
            <div key={`g-v-${idx}`} className="absolute" style={{ left: g.position * zoom, top, height }}>
              <div
                className="w-px h-full"
                style={{
                  backgroundColor: g.kind === 'layer' ? color : undefined,
                  borderLeft: g.kind === 'layer' ? undefined : `1px dashed ${color}`,
                }}
              />
              {g.kind === 'layer' && (
                <>
                  <span
                    className="absolute -top-[3px] -left-[3px] w-[7px] h-[7px] rounded-full"
                    style={{ backgroundColor: color }}
                  />
                  <span
                    className="absolute -bottom-[3px] -left-[3px] w-[7px] h-[7px] rounded-full"
                    style={{ backgroundColor: color }}
                  />
                </>
              )}
            </div>
          );
        }
        const left = g.start * zoom;
        const width = Math.max(1, (g.end - g.start) * zoom);
        return (
          <div key={`g-h-${idx}`} className="absolute" style={{ top: g.position * zoom, left, width }}>
            <div
              className="h-px w-full"
              style={{
                backgroundColor: g.kind === 'layer' ? color : undefined,
                borderTop: g.kind === 'layer' ? undefined : `1px dashed ${color}`,
              }}
            />
            {g.kind === 'layer' && (
              <>
                <span
                  className="absolute -left-[3px] -top-[3px] w-[7px] h-[7px] rounded-full"
                  style={{ backgroundColor: color }}
                />
                <span
                  className="absolute -right-[3px] -top-[3px] w-[7px] h-[7px] rounded-full"
                  style={{ backgroundColor: color }}
                />
              </>
            )}
          </div>
        );
      })}

      {/* Distance Gap Badges */}
      {gaps.map((gap, idx) => {
        if (gap.orientation === 'h') {
          const left = gap.from * zoom;
          const width = Math.max(1, (gap.to - gap.from) * zoom);
          const top = gap.cross * zoom;
          return (
            <div
              key={`gap-h-${idx}`}
              className="absolute flex items-center justify-center"
              style={{ left, top: top - 10, width, height: 20 }}
            >
              <div className="absolute inset-x-0 top-1/2 h-px bg-[#84CC16]" />
              <div className="absolute left-0 top-1/2 -translate-y-1/2 w-px h-2.5 bg-[#84CC16]" />
              <div className="absolute right-0 top-1/2 -translate-y-1/2 w-px h-2.5 bg-[#84CC16]" />
              <span className="relative px-1 py-0.2 bg-[#84CC16] text-[#0A0D07] font-semibold text-[9px] font-mono tabular-nums rounded-sm shadow">
                {gap.distance}px
              </span>
            </div>
          );
        }
        const top = gap.from * zoom;
        const height = Math.max(1, (gap.to - gap.from) * zoom);
        const left = gap.cross * zoom;
        return (
          <div
            key={`gap-v-${idx}`}
            className="absolute flex items-center justify-center"
            style={{ top, left: left - 18, height, width: 36 }}
          >
            <div className="absolute inset-y-0 left-1/2 w-px bg-[#84CC16]" />
            <div className="absolute top-0 left-1/2 -translate-x-1/2 h-px w-2.5 bg-[#84CC16]" />
            <div className="absolute bottom-0 left-1/2 -translate-x-1/2 h-px w-2.5 bg-[#84CC16]" />
            <span className="relative px-1 py-0.2 bg-[#84CC16] text-[#0A0D07] font-semibold text-[9px] font-mono tabular-nums rounded-sm shadow">
              {gap.distance}px
            </span>
          </div>
        );
      })}

      {/* Live Drag Coordinates */}
      {dragReadout && (
        <div
          className="absolute px-1.5 py-0.5 rounded bg-[#090B09]/92 border border-[#84CC16]/60 text-[10px] font-mono tabular-nums text-[#F3F6F1] shadow-lg whitespace-nowrap"
          style={{
            left: Math.max(4, (dragReadout.boxX + dragReadout.boxW / 2) * zoom - 44),
            top: Math.max(4, dragReadout.boxY * zoom - 26),
          }}
        >
          X {dragReadout.x} · Y {dragReadout.y}
        </div>
      )}
    </div>
  );
};

// ---------------------------------------------------------------------------
// Main CanvasStage Component
// ---------------------------------------------------------------------------

export const CanvasStage = forwardRef<CanvasStageHandle, CanvasStageProps>(
  (
    {
      canvas,
      layers,
      selectedLayerIds,
      zoom,
      showSafeZones,
      showGrid,
      showThirds,
      snapToGrid,
      gridSize,
      onSelectLayers,
      onToggleSelectLayer,
      onUpdateLayerLocal,
      onCommitLayerUpdate,
      onCommitBatchUpdates,
      onDropFiles,
      onQuickAction,
      onZoomChange,
      onFitZoom,
      onToggleGrid,
      onToggleSafeZones,
      onContextMenu,
    },
    ref
  ) => {
    const stageRef = useRef<Konva.Stage | null>(null);
    const transformerRef = useRef<Konva.Transformer | null>(null);
    const nodeMapRef = useRef<Map<string, Konva.Node>>(new Map());
    const dragStartSnapshotRef = useRef<CanvasLayer[] | null>(null);
    const multiDragStartPosRef = useRef<Map<string, { x: number; y: number }>>(new Map());

    const [editingTextId, setEditingTextId] = useState<string | null>(null);
    const [editingDraft, setEditingDraft] = useState('');
    const [snapGuides, setSnapGuides] = useState<SnapGuideLine[]>([]);
    const [snapGaps, setSnapGaps] = useState<GapIndicator[]>([]);
    const [dragReadout, setDragReadout] = useState<{
      x: number;
      y: number;
      boxX: number;
      boxY: number;
      boxW: number;
    } | null>(null);
    const [isFileDraggingOver, setIsFileDraggingOver] = useState(false);

    const [marquee, setMarquee] = useState<{
      active: boolean;
      startX: number;
      startY: number;
      curX: number;
      curY: number;
    } | null>(null);

    const registerNode = useCallback((id: string, node: Konva.Node | null) => {
      if (node) {
        nodeMapRef.current.set(id, node);
      } else {
        nodeMapRef.current.delete(id);
      }
    }, []);

    useEffect(() => {
      const tr = transformerRef.current;
      if (!tr) return;
      if (
        selectedLayerIds.length === 0 ||
        (editingTextId && selectedLayerIds.includes(editingTextId))
      ) {
        tr.nodes([]);
        tr.getLayer()?.batchDraw();
        return;
      }

      const nodes: Konva.Node[] = [];
      for (const id of selectedLayerIds) {
        const layer = layers.find((l) => l.id === id);
        if (!layer || !layer.visible || layer.locked) continue;
        const node = nodeMapRef.current.get(id);
        if (node) nodes.push(node);
      }
      tr.nodes(nodes);
      tr.getLayer()?.batchDraw();
    }, [selectedLayerIds, layers, editingTextId]);

    const gradientPoints = useMemo(() => {
      const angle = ((canvas.backgroundGradient.angle || 135) * Math.PI) / 180;
      const cx = canvas.width / 2;
      const cy = canvas.height / 2;
      const len = Math.sqrt(canvas.width ** 2 + canvas.height ** 2) / 2;
      return {
        start: { x: cx - Math.cos(angle) * len, y: cy - Math.sin(angle) * len },
        end: { x: cx + Math.cos(angle) * len, y: cy + Math.sin(angle) * len },
      };
    }, [canvas.width, canvas.height, canvas.backgroundGradient.angle]);

    const renderStageDataUrl = useCallback(
      async ({ format, quality, scale = 1, transparentBg = false }: ExportRenderOptions) => {
        const stage = stageRef.current;
        if (!stage) throw new Error('Kanvas belum siap untuk export.');

        const fontFamilies = layers
          .filter((l): l is TextLayer => l.type === 'text' && l.visible)
          .map((l) => l.fontFamily);
        await ensureFontsLoaded(fontFamilies);

        const tr = transformerRef.current;
        const prevTrVisible = tr ? tr.visible() : false;
        if (tr) tr.visible(false);

        const bgNode = stage.findOne('.canvas-bg');
        const hideBg = Boolean(transparentBg && format !== 'jpeg');
        const prevBgVisible = bgNode ? bgNode.visible() : true;
        if (bgNode && hideBg) bgNode.visible(false);

        setSnapGuides([]);
        setSnapGaps([]);
        setDragReadout(null);
        setEditingTextId(null);

        await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
        stage.batchDraw();

        const mimeType =
          format === 'jpeg'
            ? 'image/jpeg'
            : format === 'webp'
              ? 'image/webp'
              : 'image/png';

        const dataUrl = stage.toDataURL({
          x: 0,
          y: 0,
          width: canvas.width * zoom,
          height: canvas.height * zoom,
          pixelRatio: (scale || 1) / zoom,
          mimeType,
          quality: format === 'png' ? undefined : Math.max(0.1, Math.min(1, quality)),
        });

        if (bgNode && hideBg) bgNode.visible(prevBgVisible);
        if (tr) tr.visible(prevTrVisible);
        stage.batchDraw();
        return dataUrl;
      },
      [canvas.width, canvas.height, layers, zoom]
    );

    useImperativeHandle(
      ref,
      () => ({
        exportToDataUrl: renderStageDataUrl,
        exportToBlob: async (opts) => {
          const dataUrl = await renderStageDataUrl(opts);
          const res = await fetch(dataUrl);
          return await res.blob();
        },
      }),
      [renderStageDataUrl]
    );

    const editingLayer = useMemo(
      () =>
        editingTextId
          ? (layers.find((l) => l.id === editingTextId && l.type === 'text') as
              | TextLayer
              | undefined)
          : undefined,
      [editingTextId, layers]
    );

    const commitTextEdit = useCallback(() => {
      if (!editingLayer) {
        setEditingTextId(null);
        return;
      }
      const nextText = editingDraft.length > 0 ? editingDraft : 'Teks';
      if (nextText !== editingLayer.text) {
        onCommitLayerUpdate(editingLayer.id, { text: nextText });
      }
      setEditingTextId(null);
    }, [editingLayer, editingDraft, onCommitLayerUpdate]);

    const handleWheel = useCallback(
      (e: React.WheelEvent<HTMLDivElement>) => {
        if (e.ctrlKey || e.metaKey) {
          e.preventDefault();
          const delta = e.deltaY < 0 ? 0.08 : -0.08;
          const next = Math.max(0.15, Math.min(2.5, Math.round((zoom + delta) * 100) / 100));
          onZoomChange(next);
        }
      },
      [zoom, onZoomChange]
    );

    const singleSelectedLayer = useMemo(() => {
      if (selectedLayerIds.length !== 1) return undefined;
      return layers.find((l) => l.id === selectedLayerIds[0]);
    }, [layers, selectedLayerIds]);

    const enabledAnchors = useMemo(() => {
      if (selectedLayerIds.length > 1) {
        return ['top-left', 'top-right', 'bottom-left', 'bottom-right'];
      }
      if (!singleSelectedLayer) return undefined;
      if (singleSelectedLayer.type === 'text') {
        return [
          'top-left',
          'top-right',
          'bottom-left',
          'bottom-right',
          'middle-left',
          'middle-right',
        ];
      }
      if (singleSelectedLayer.type === 'line') {
        return ['middle-left', 'middle-right'];
      }
      return undefined;
    }, [selectedLayerIds.length, singleSelectedLayer]);

    const displayW = Math.round(canvas.width * zoom);
    const displayH = Math.round(canvas.height * zoom);

    return (
      <div
        onWheel={handleWheel}
        onDragOver={(e) => {
          if (e.dataTransfer.types.includes('Files')) {
            e.preventDefault();
            setIsFileDraggingOver(true);
          }
        }}
        onDragLeave={() => setIsFileDraggingOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setIsFileDraggingOver(false);
          if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
            onDropFiles(e.dataTransfer.files);
          }
        }}
        className="relative flex-1 overflow-auto stage-grid-bg studio-scroll no-scrollbar-x flex items-center justify-center p-4 sm:p-8 lg:p-10 pb-24 lg:pb-12 select-none touch-manipulation"
        onMouseDown={(e) => {
          if (e.target === e.currentTarget) {
            onSelectLayers([]);
            setEditingTextId(null);
          }
        }}
      >
        {isFileDraggingOver && (
          <div className="pointer-events-none absolute inset-4 z-40 rounded-xl border-2 border-dashed border-[#84CC16] bg-[#84CC16]/10 flex flex-col items-center justify-center gap-2 backdrop-blur-[2px]">
            <Upload className="w-8 h-8 text-[#A3E635]" />
            <p className="text-sm font-medium text-white">
              Lepaskan foto untuk menambahkannya ke kanvas
            </p>
          </div>
        )}

        <div
          className="relative shrink-0 shadow-[0_24px_80px_rgba(0,0,0,0.65)] ring-1 ring-white/10 transition-[box-shadow] duration-150"
          style={{ width: displayW, height: displayH }}
        >
          <Stage
            ref={stageRef}
            width={displayW}
            height={displayH}
            scaleX={zoom}
            scaleY={zoom}
            onContextMenu={(e) => {
              e.evt.preventDefault();
              const clickedEmpty =
                e.target === e.target.getStage() || e.target.name() === 'canvas-bg';
              if (clickedEmpty) {
                onContextMenu?.({
                  x: e.evt.clientX,
                  y: e.evt.clientY,
                  targetLayerId: null,
                });
              }
            }}
            onMouseDown={(e) => {
              const clickedEmpty =
                e.target === e.target.getStage() || e.target.name() === 'canvas-bg';
              if (clickedEmpty) {
                setEditingTextId(null);
                const pos = e.target.getStage()?.getPointerPosition();
                if (pos) {
                  setMarquee({
                    active: true,
                    startX: pos.x / zoom,
                    startY: pos.y / zoom,
                    curX: pos.x / zoom,
                    curY: pos.y / zoom,
                  });
                }
                if (!e.evt.shiftKey) {
                  onSelectLayers([]);
                }
              }
            }}
            onTouchStart={(e) => {
              const clickedEmpty =
                e.target === e.target.getStage() || e.target.name() === 'canvas-bg';
              if (clickedEmpty) {
                setEditingTextId(null);
                onSelectLayers([]);
              }
            }}
            onMouseMove={(e) => {
              if (!marquee?.active) return;
              const pos = e.target.getStage()?.getPointerPosition();
              if (!pos) return;
              setMarquee((prev) =>
                prev ? { ...prev, curX: pos.x / zoom, curY: pos.y / zoom } : null
              );
            }}
            onMouseUp={() => {
              if (!marquee?.active) return;
              const x1 = Math.min(marquee.startX, marquee.curX);
              const y1 = Math.min(marquee.startY, marquee.curY);
              const x2 = Math.max(marquee.startX, marquee.curX);
              const y2 = Math.max(marquee.startY, marquee.curY);
              setMarquee(null);
              if (x2 - x1 > 6 || y2 - y1 > 6) {
                const hits = layers
                  .filter((l) => {
                    if (!l.visible || l.locked) return false;
                    return l.x < x2 && l.x + l.width > x1 && l.y < y2 && l.y + l.height > y1;
                  })
                  .map((l) => l.id);
                onSelectLayers(hits);
              }
            }}
          >
            <Layer>
              {canvas.backgroundGradient.enabled ? (
                <Rect
                  name="canvas-bg"
                  x={0}
                  y={0}
                  width={canvas.width}
                  height={canvas.height}
                  fillLinearGradientStartPoint={gradientPoints.start}
                  fillLinearGradientEndPoint={gradientPoints.end}
                  fillLinearGradientColorStops={[
                    0,
                    canvas.backgroundGradient.from,
                    1,
                    canvas.backgroundGradient.to,
                  ]}
                />
              ) : (
                <Rect
                  name="canvas-bg"
                  x={0}
                  y={0}
                  width={canvas.width}
                  height={canvas.height}
                  fill={canvas.backgroundColor}
                />
              )}

              {layers.map((layer) => {
                if (!layer.visible) return null;

                const expandGroupIds = (id: string): string[] => {
                  if (!layer.groupId) return [id];
                  return layers
                    .filter((l) => l.groupId === layer.groupId && l.visible)
                    .map((l) => l.id);
                };

                const commonProps = {
                  id: layer.id,
                  x: layer.x,
                  y: layer.y,
                  rotation: layer.rotation,
                  opacity: layer.opacity,
                  draggable: !layer.locked && editingTextId !== layer.id,
                  onClick: (e: Konva.KonvaEventObject<MouseEvent>) => {
                    e.cancelBubble = true;
                    if (e.evt.shiftKey) {
                      onToggleSelectLayer(layer.id);
                    } else if (!selectedLayerIds.includes(layer.id)) {
                      onSelectLayers(expandGroupIds(layer.id));
                    }
                  },
                  onTap: (e: Konva.KonvaEventObject<Event>) => {
                    e.cancelBubble = true;
                    onSelectLayers(expandGroupIds(layer.id));
                  },
                  onContextMenu: (e: Konva.KonvaEventObject<PointerEvent>) => {
                    e.evt.preventDefault();
                    e.cancelBubble = true;
                    if (!selectedLayerIds.includes(layer.id)) {
                      onSelectLayers(expandGroupIds(layer.id));
                    }
                    onContextMenu?.({
                      x: e.evt.clientX,
                      y: e.evt.clientY,
                      targetLayerId: layer.id,
                    });
                  },
                  onDragStart: () => {
                    dragStartSnapshotRef.current = layers.map((l) => ({ ...l }));
                    const startPositions = new Map<string, { x: number; y: number }>();
                    const activeIds = selectedLayerIds.includes(layer.id)
                      ? selectedLayerIds
                      : expandGroupIds(layer.id);
                    for (const id of activeIds) {
                      const found = layers.find((l) => l.id === id);
                      if (found) startPositions.set(id, { x: found.x, y: found.y });
                    }
                    multiDragStartPosRef.current = startPositions;
                  },
                  onDragMove: (e: Konva.KonvaEventObject<DragEvent>) => {
                    const node = e.target;
                    const rawX =
                      layer.type === 'circle' ? node.x() - layer.width / 2 : node.x();
                    const rawY =
                      layer.type === 'circle' ? node.y() - layer.height / 2 : node.y();

                    const activeIds = selectedLayerIds.includes(layer.id)
                      ? selectedLayerIds
                      : expandGroupIds(layer.id);

                    const bypassSnap = Boolean(e.evt && 'altKey' in e.evt && e.evt.altKey);

                    let finalX = rawX;
                    let finalY = rawY;
                    let nextGuides: SnapGuideLine[] = [];
                    let nextGaps: GapIndicator[] = [];

                    if (!bypassSnap) {
                      const others = layers.filter((l) => !activeIds.includes(l.id));
                      const snapped = computeSmartSnap(
                        { x: rawX, y: rawY, width: layer.width, height: layer.height },
                        others,
                        canvas.width,
                        canvas.height,
                        9 / zoom,
                        { snapToGrid, gridSize, showThirds }
                      );
                      finalX = snapped.x;
                      finalY = snapped.y;
                      nextGuides = snapped.guides;
                      nextGaps = snapped.gaps;
                    }

                    const nodeX =
                      layer.type === 'circle' ? finalX + layer.width / 2 : finalX;
                    const nodeY =
                      layer.type === 'circle' ? finalY + layer.height / 2 : finalY;
                    node.x(nodeX);
                    node.y(nodeY);

                    setSnapGuides(nextGuides);
                    setSnapGaps(nextGaps);
                    setDragReadout({
                      x: Math.round(finalX),
                      y: Math.round(finalY),
                      boxX: finalX,
                      boxY: finalY,
                      boxW: layer.width,
                    });

                    const origin = multiDragStartPosRef.current.get(layer.id);
                    const dx = origin ? finalX - origin.x : 0;
                    const dy = origin ? finalY - origin.y : 0;

                    if (activeIds.length > 1 && origin) {
                      for (const sid of activeIds) {
                        if (sid === layer.id) continue;
                        const sOrigin = multiDragStartPosRef.current.get(sid);
                        const sLayer = layers.find((l) => l.id === sid);
                        const sNode = nodeMapRef.current.get(sid);
                        if (!sOrigin || !sLayer || !sNode) continue;
                        const sx = sOrigin.x + dx;
                        const sy = sOrigin.y + dy;
                        sNode.x(sLayer.type === 'circle' ? sx + sLayer.width / 2 : sx);
                        sNode.y(sLayer.type === 'circle' ? sy + sLayer.height / 2 : sy);
                      }
                    }
                  },
                  onDragEnd: (e: Konva.KonvaEventObject<DragEvent>) => {
                    setSnapGuides([]);
                    setSnapGaps([]);
                    setDragReadout(null);

                    const node = e.target;
                    const finalX =
                      layer.type === 'circle'
                        ? Math.round(node.x() - layer.width / 2)
                        : Math.round(node.x());
                    const finalY =
                      layer.type === 'circle'
                        ? Math.round(node.y() - layer.height / 2)
                        : Math.round(node.y());

                    const activeIds = selectedLayerIds.includes(layer.id)
                      ? selectedLayerIds
                      : expandGroupIds(layer.id);
                    const origin = multiDragStartPosRef.current.get(layer.id);

                    if (activeIds.length > 1 && origin) {
                      const dx = finalX - origin.x;
                      const dy = finalY - origin.y;
                      const updates: Array<{ id: string; patch: Partial<CanvasLayer> }> = [];
                      for (const sid of activeIds) {
                        const sOrigin = multiDragStartPosRef.current.get(sid);
                        if (!sOrigin) continue;
                        updates.push({
                          id: sid,
                          patch: { x: Math.round(sOrigin.x + dx), y: Math.round(sOrigin.y + dy) },
                        });
                      }
                      onCommitBatchUpdates(updates, dragStartSnapshotRef.current || undefined);
                    } else {
                      onCommitLayerUpdate(
                        layer.id,
                        { x: finalX, y: finalY },
                        dragStartSnapshotRef.current || undefined
                      );
                    }

                    dragStartSnapshotRef.current = null;
                    multiDragStartPosRef.current.clear();
                  },
                  onTransformEnd: (e: Konva.KonvaEventObject<Event>) => {
                    const node = e.target;
                    const scaleX = node.scaleX();
                    const scaleY = node.scaleY();
                    const rotation = Math.round(node.rotation() * 10) / 10;

                    node.scaleX(1);
                    node.scaleY(1);

                    if (layer.type === 'text') {
                      const uniformScale = Math.abs(scaleY - 1) > 0.01;
                      const nextWidth = Math.max(40, Math.round(layer.width * scaleX));
                      const nextFontSize = uniformScale
                        ? Math.max(10, Math.round(layer.fontSize * Math.abs(scaleY)))
                        : layer.fontSize;
                      const nextHeight = Math.max(
                        16,
                        Math.round(layer.height * Math.abs(scaleY))
                      );
                      onCommitLayerUpdate(layer.id, {
                        x: Math.round(node.x()),
                        y: Math.round(node.y()),
                        width: nextWidth,
                        height: nextHeight,
                        fontSize: nextFontSize,
                        rotation,
                      });
                    } else if (layer.type === 'circle') {
                      const nextW = Math.max(12, Math.round(layer.width * scaleX));
                      const nextH = Math.max(12, Math.round(layer.height * scaleY));
                      onCommitLayerUpdate(layer.id, {
                        x: Math.round(node.x() - nextW / 2),
                        y: Math.round(node.y() - nextH / 2),
                        width: nextW,
                        height: nextH,
                        rotation,
                      });
                    } else if (layer.type === 'line') {
                      const nextW = Math.max(20, Math.round(layer.width * scaleX));
                      onCommitLayerUpdate(layer.id, {
                        x: Math.round(node.x()),
                        y: Math.round(node.y()),
                        width: nextW,
                        rotation,
                      });
                    } else {
                      const nextW = Math.max(16, Math.round(layer.width * scaleX));
                      const nextH = Math.max(16, Math.round(layer.height * scaleY));
                      onCommitLayerUpdate(layer.id, {
                        x: Math.round(node.x()),
                        y: Math.round(node.y()),
                        width: nextW,
                        height: nextH,
                        rotation,
                      });
                    }
                  },
                };

                if (layer.type === 'image') {
                  return (
                    <FilteredImageNode
                      key={layer.id}
                      layer={layer}
                      commonProps={commonProps}
                      onRegisterNode={registerNode}
                    />
                  );
                }
                if (layer.type === 'text') {
                  return (
                    <StyledTextNode
                      key={layer.id}
                      layer={layer}
                      isEditing={editingTextId === layer.id}
                      commonProps={commonProps}
                      onRegisterNode={registerNode}
                      onDblClick={() => {
                        if (layer.locked) return;
                        onSelectLayers([layer.id]);
                        setEditingDraft(layer.text);
                        setEditingTextId(layer.id);
                      }}
                    />
                  );
                }
                return (
                  <ShapeNode
                    key={layer.id}
                    layer={layer}
                    commonProps={commonProps}
                    onRegisterNode={registerNode}
                  />
                );
              })}

              {/* Marquee Selection Box */}
              {marquee?.active && (
                <Rect
                  x={Math.min(marquee.startX, marquee.curX)}
                  y={Math.min(marquee.startY, marquee.curY)}
                  width={Math.abs(marquee.curX - marquee.startX)}
                  height={Math.abs(marquee.curY - marquee.startY)}
                  fill="rgba(132, 204, 22, 0.14)"
                  stroke="#84CC16"
                  strokeWidth={1.2 / zoom}
                  listening={false}
                />
              )}

              <Transformer
                ref={transformerRef}
                enabledAnchors={enabledAnchors}
                borderStroke="#84CC16"
                borderStrokeWidth={1.5}
                anchorFill="#0A0D07"
                anchorStroke="#A3E635"
                anchorStrokeWidth={1.5}
                anchorSize={10}
                anchorCornerRadius={2}
                rotateAnchorOffset={24}
                boundBoxFunc={(oldBox, newBox) => {
                  if (newBox.width < 12 || newBox.height < 2) return oldBox;
                  return newBox;
                }}
              />
            </Layer>
          </Stage>

          {/* Non-Exporting Grid Lines & Thirds Overlay */}
          <GridOverlay
            canvas={canvas}
            zoom={zoom}
            showGrid={showGrid}
            showThirds={showThirds}
            gridSize={gridSize}
          />

          {/* Non-Exporting Social Media Safe-Zone Overlay */}
          {showSafeZones && <SafeZoneOverlay canvas={canvas} />}

          {/* Crisp Screen-Space Smart Guides, Spacing Badges & Live Drag Coordinates */}
          <SmartGuidesOverlay
            guides={snapGuides}
            gaps={snapGaps}
            dragReadout={dragReadout}
            zoom={zoom}
          />

          {/* Inline Textarea Editor on Double-Click */}
          {editingLayer && (
            <textarea
              autoFocus
              value={editingDraft}
              onChange={(e) => setEditingDraft(e.target.value)}
              onBlur={commitTextEdit}
              onKeyDown={(e) => {
                if (e.key === 'Escape') {
                  setEditingTextId(null);
                }
              }}
              className="absolute z-40 resize-none overflow-hidden bg-transparent outline-2 outline-[#84CC16] outline-dashed p-0 m-0"
              style={{
                left: editingLayer.x * zoom,
                top: editingLayer.y * zoom,
                width: Math.max(80, editingLayer.width * zoom),
                minHeight: Math.max(36, editingLayer.height * zoom),
                fontFamily: `"${editingLayer.fontFamily}", sans-serif`,
                fontSize: editingLayer.fontSize * zoom,
                fontWeight: editingLayer.fontWeight,
                fontStyle: editingLayer.fontStyle,
                textAlign: editingLayer.textAlign,
                lineHeight: editingLayer.lineHeight,
                letterSpacing: editingLayer.letterSpacing * zoom,
                color: editingLayer.fill,
                textTransform: editingLayer.textTransform,
                transform: editingLayer.rotation
                  ? `rotate(${editingLayer.rotation}deg)`
                  : undefined,
                transformOrigin: 'top left',
              }}
            />
          )}

          {/* Empty Canvas Quick Onboarding */}
          {layers.length === 0 && (
            <div className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center p-4">
              <div className="pointer-events-auto max-w-[290px] sm:max-w-sm rounded-xl bg-[#131713]/92 backdrop-blur-md border border-[#242C24] p-5 text-center shadow-2xl">
                <h2
                  className="text-sm sm:text-base font-semibold text-[#F3F6F1]"
                  style={{ fontFamily: '"Plus Jakarta Sans", sans-serif' }}
                >
                  Mulai desain baru
                </h2>
                <p className="mt-1 text-xs text-[#98A695] leading-relaxed">
                  Pilih foto, tambah teks Google Fonts, atau terapkan template siap pakai.
                </p>
                <div className="mt-3.5 flex flex-wrap items-center justify-center gap-2">
                  <button
                    type="button"
                    onClick={() => onQuickAction('upload')}
                    className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-[#0A0D07] bg-[#84CC16] hover:bg-[#A3E635] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    Foto
                  </button>
                  <button
                    type="button"
                    onClick={() => onQuickAction('template')}
                    className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-[#F3F6F1] bg-[#1E251E] hover:bg-[#273027] border border-[#2A332A] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <LayoutTemplate className="w-3.5 h-3.5" />
                    Template
                  </button>
                  <button
                    type="button"
                    onClick={() => onQuickAction('text')}
                    className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-[#F3F6F1] bg-[#1E251E] hover:bg-[#273027] border border-[#2A332A] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Type className="w-3.5 h-3.5" />
                    Teks
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Floating Viewport Quick Bar (compact on mobile, helpful everywhere) */}
        <div className="fixed lg:absolute bottom-[128px] lg:bottom-4 right-3 lg:right-4 z-20 flex items-center gap-1 p-1 rounded-xl bg-[#131713]/92 backdrop-blur-md border border-[#242C24] shadow-xl">
          <button
            type="button"
            onClick={onToggleGrid}
            className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
              showGrid
                ? 'bg-[#84CC16]/20 text-[#A3E635]'
                : 'text-[#98A695] hover:text-[#F3F6F1] hover:bg-[#1E251E]'
            }`}
            title="Tampilkan garis grid"
            aria-label="Toggle grid"
          >
            <Grid3X3 className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={onToggleSafeZones}
            className={`p-1.5 rounded-lg transition-colors cursor-pointer lg:hidden ${
              showSafeZones
                ? 'bg-[#84CC16]/20 text-[#A3E635]'
                : 'text-[#98A695] hover:text-[#F3F6F1] hover:bg-[#1E251E]'
            }`}
            title="Area aman sosial media"
            aria-label="Toggle safe zone"
          >
            <Frame className="w-3.5 h-3.5" />
          </button>
          <span className="w-px h-4 bg-[#242C24] mx-0.5" aria-hidden="true" />
          <button
            type="button"
            onClick={() => onZoomChange(Math.max(0.14, Math.round((zoom - 0.1) * 100) / 100))}
            className="p-1.5 rounded-lg text-[#98A695] hover:text-[#F3F6F1] hover:bg-[#1E251E] cursor-pointer"
            title="Perkecil"
            aria-label="Perkecil zoom"
          >
            <ZoomOut className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={onFitZoom}
            className="px-1.5 py-1 rounded-md text-[11px] font-mono tabular-nums text-[#E4EBE1] hover:bg-[#1E251E] cursor-pointer"
            title="Pas di layar"
          >
            {Math.round(zoom * 100)}%
          </button>
          <button
            type="button"
            onClick={() => onZoomChange(Math.min(2.5, Math.round((zoom + 0.1) * 100) / 100))}
            className="p-1.5 rounded-lg text-[#98A695] hover:text-[#F3F6F1] hover:bg-[#1E251E] cursor-pointer"
            title="Perbesar"
            aria-label="Perbesar zoom"
          >
            <ZoomIn className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={onFitZoom}
            className="hidden sm:inline-flex p-1.5 rounded-lg text-[#98A695] hover:text-[#F3F6F1] hover:bg-[#1E251E] cursor-pointer"
            title="Pas di layar"
            aria-label="Fit zoom"
          >
            <Maximize className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    );
  }
);

CanvasStage.displayName = 'CanvasStage';
