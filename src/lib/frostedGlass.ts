import type Konva from 'konva';
import type {
  CanvasConfig,
  CanvasLayer,
  FrostedGlassConfig,
  ImageLayer,
  ShapeLayer,
} from '../types/editor';

export const DEFAULT_FROSTED_GLASS: FrostedGlassConfig = {
  enabled: false,
  blur: 16,
  tintOpacity: 22,
  borderGlow: 45,
};

export function normalizeFrostedGlass(
  cfg?: Partial<FrostedGlassConfig> | null
): FrostedGlassConfig {
  return {
    enabled: Boolean(cfg?.enabled),
    blur: Math.max(0, Math.min(40, Number(cfg?.blur ?? DEFAULT_FROSTED_GLASS.blur))),
    tintOpacity: Math.max(
      0,
      Math.min(100, Number(cfg?.tintOpacity ?? DEFAULT_FROSTED_GLASS.tintOpacity))
    ),
    borderGlow: Math.max(
      0,
      Math.min(100, Number(cfg?.borderGlow ?? DEFAULT_FROSTED_GLASS.borderGlow))
    ),
  };
}

export function isFrostedGlassActive(layer: ShapeLayer): boolean {
  return Boolean(
    layer.frostedGlass?.enabled && (layer.type === 'rect' || layer.type === 'circle')
  );
}

function getGradientPoints(w: number, h: number, angleDeg: number) {
  const rad = ((angleDeg || 135) * Math.PI) / 180;
  const cx = w / 2;
  const cy = h / 2;
  const dx = Math.cos(rad);
  const dy = Math.sin(rad);
  const halfSpan = (Math.abs(w * dx) + Math.abs(h * dy)) / 2;
  return {
    sx: cx - dx * halfSpan,
    sy: cy - dy * halfSpan,
    ex: cx + dx * halfSpan,
    ey: cy + dy * halfSpan,
  };
}

function traceShapePath(
  ctx: CanvasRenderingContext2D,
  type: 'rect' | 'circle',
  w: number,
  h: number,
  cornerRadius: number
) {
  ctx.beginPath();
  if (type === 'circle') {
    ctx.ellipse(w / 2, h / 2, Math.max(1, w / 2), Math.max(1, h / 2), 0, 0, Math.PI * 2);
  } else {
    const r = Math.max(0, Math.min(cornerRadius || 0, w / 2, h / 2));
    ctx.moveTo(r, 0);
    ctx.lineTo(w - r, 0);
    ctx.quadraticCurveTo(w, 0, w, r);
    ctx.lineTo(w, h - r);
    ctx.quadraticCurveTo(w, h, w - r, h);
    ctx.lineTo(r, h);
    ctx.quadraticCurveTo(0, h, 0, h - r);
    ctx.lineTo(0, r);
    ctx.quadraticCurveTo(0, 0, r, 0);
  }
  ctx.closePath();
}

function findDrawSourceFromNode(
  node: Konva.Node | undefined
): CanvasImageSource | null {
  if (!node) return null;
  const maybeImg = node as unknown as { image?: () => CanvasImageSource | undefined };
  if (typeof maybeImg.image === 'function') {
    const el = maybeImg.image();
    if (el) return el;
  }
  const maybeFind = node as unknown as { findOne?: (selector: string) => Konva.Node | undefined };
  if (typeof maybeFind.findOne === 'function') {
    const imgChild = maybeFind.findOne('Image') as unknown as { image?: () => CanvasImageSource | undefined } | undefined;
    if (imgChild && typeof imgChild.image === 'function') {
      const el = imgChild.image();
      if (el) return el;
    }
  }
  return null;
}

function drawImageLayerIntoCtx(
  ctx: CanvasRenderingContext2D,
  imgLayer: ImageLayer,
  src: CanvasImageSource
) {
  const natW = (src as HTMLImageElement).naturalWidth || (src as HTMLCanvasElement).width || imgLayer.naturalWidth || imgLayer.width;
  const natH = (src as HTMLImageElement).naturalHeight || (src as HTMLCanvasElement).height || imgLayer.naturalHeight || imgLayer.height;
  if (!natW || !natH) return;

  const w = Math.max(1, imgLayer.width);
  const h = Math.max(1, imgLayer.height);
  const cropScale = Math.max(1, Math.min(3, imgLayer.cropScale ?? 1));
  const coverScale = Math.max(w / natW, h / natH) * cropScale;
  const drawW = natW * coverScale;
  const drawH = natH * coverScale;
  const maxPanX = Math.max(0, (drawW - w) / 2);
  const maxPanY = Math.max(0, (drawH - h) / 2);
  const panX = Math.max(-0.5, Math.min(0.5, imgLayer.cropX ?? 0)) * 2 * maxPanX;
  const panY = Math.max(-0.5, Math.min(0.5, imgLayer.cropY ?? 0)) * 2 * maxPanY;

  ctx.save();
  ctx.translate(imgLayer.x, imgLayer.y);
  if (imgLayer.rotation) {
    ctx.rotate((imgLayer.rotation * Math.PI) / 180);
  }
  ctx.globalAlpha *= imgLayer.opacity ?? 1;
  ctx.beginPath();
  ctx.rect(0, 0, w, h);
  ctx.clip();

  const flipX = imgLayer.flipX ? -1 : 1;
  const flipY = imgLayer.flipY ? -1 : 1;
  ctx.translate(w / 2, h / 2);
  ctx.scale(flipX, flipY);
  ctx.drawImage(src, -drawW / 2 - panX, -drawH / 2 - panY, drawW, drawH);
  ctx.restore();
}

export interface FrostedGlassRenderResult {
  canvas: HTMLCanvasElement;
  pad: number;
  logicalW: number;
  logicalH: number;
}

/**
 * Composites a real, exportable frosted-glass card onto an offscreen canvas by:
 * 1) Snapshotting the canvas background + visible layers strictly below the card
 *    with expanded margins so blurred edges stay clean and never fade out.
 * 2) Drawing the blurred backdrop inside the card's exact silhouette (rect/circle).
 * 3) Layering translucent tint fill, subtle specular sheen, and border glow.
 */
export function renderFrostedGlassCanvas(
  card: ShapeLayer,
  canvasConfig: CanvasConfig,
  lowerLayers: CanvasLayer[],
  nodeMap: Map<string, Konva.Node>
): FrostedGlassRenderResult | null {
  if (typeof document === 'undefined' || !isFrostedGlassActive(card)) return null;

  const glass = normalizeFrostedGlass(card.frostedGlass);
  const w = Math.max(4, card.width);
  const h = Math.max(4, card.height);
  const rotRad = ((card.rotation || 0) * Math.PI) / 180;
  const pad = Math.ceil(Math.max(4, (card.strokeWidth || 0) + (glass.borderGlow > 0 ? 12 : 4)));
  const logicalW = w + pad * 2;
  const logicalH = h + pad * 2;

  const maxOutSide = 900;
  const outScale = Math.min(1, maxOutSide / Math.max(1, logicalW, logicalH));
  const outW = Math.max(16, Math.round(logicalW * outScale));
  const outH = Math.max(16, Math.round(logicalH * outScale));

  const outCanvas = document.createElement('canvas');
  outCanvas.width = outW;
  outCanvas.height = outH;
  const outCtx = outCanvas.getContext('2d');
  if (!outCtx) return null;

  // Compute world-space axis-aligned bounding box of the rotated card + blur margin
  const cos = Math.cos(rotRad);
  const sin = Math.sin(rotRad);
  const corners = [
    { x: card.x, y: card.y },
    { x: card.x + w * cos, y: card.y + w * sin },
    { x: card.x - h * sin, y: card.y + h * cos },
    { x: card.x + w * cos - h * sin, y: card.y + w * sin + h * cos },
  ];
  const minX = Math.min(...corners.map((p) => p.x));
  const maxX = Math.max(...corners.map((p) => p.x));
  const minY = Math.min(...corners.map((p) => p.y));
  const maxY = Math.max(...corners.map((p) => p.y));

  const blurPx = glass.blur;
  const blurMargin = Math.ceil(blurPx * 2.2) + 8;
  const snapX = minX - blurMargin;
  const snapY = minY - blurMargin;
  const snapW = Math.max(8, maxX - minX + blurMargin * 2);
  const snapH = Math.max(8, maxY - minY + blurMargin * 2);

  // Snapshot scale capped for snappy dragging performance while staying crisp
  const snapScale = Math.min(1, 760 / Math.max(1, snapW, snapH));
  const snapCanvas = document.createElement('canvas');
  snapCanvas.width = Math.max(16, Math.round(snapW * snapScale));
  snapCanvas.height = Math.max(16, Math.round(snapH * snapScale));
  const snapCtx = snapCanvas.getContext('2d');

  if (snapCtx) {
    snapCtx.save();
    snapCtx.scale(snapScale, snapScale);
    snapCtx.translate(-snapX, -snapY);

    // 1. Canvas Background (solid or gradient)
    if (canvasConfig.backgroundGradient.enabled) {
      const pts = getGradientPoints(
        canvasConfig.width,
        canvasConfig.height,
        canvasConfig.backgroundGradient.angle
      );
      const grad = snapCtx.createLinearGradient(pts.sx, pts.sy, pts.ex, pts.ey);
      grad.addColorStop(0, canvasConfig.backgroundGradient.from);
      grad.addColorStop(1, canvasConfig.backgroundGradient.to);
      snapCtx.fillStyle = grad;
    } else {
      snapCtx.fillStyle = canvasConfig.backgroundColor;
    }
    snapCtx.fillRect(0, 0, canvasConfig.width, canvasConfig.height);

    // 2. Visible layers strictly below this frosted card
    for (const lower of lowerLayers) {
      if (!lower.visible) continue;
      // Quick world-bounds cull (conservative margin for rotated/3D/shadow layers)
      const cullPad = 140;
      if (
        lower.x + lower.width + cullPad < snapX ||
        lower.x - cullPad > snapX + snapW ||
        lower.y + lower.height + cullPad < snapY ||
        lower.y - cullPad > snapY + snapH
      ) {
        continue;
      }

      try {
        if (lower.type === 'image') {
          const node = nodeMap.get(lower.id);
          const imgSrc = findDrawSourceFromNode(node);
          if (imgSrc) {
            drawImageLayerIntoCtx(snapCtx, lower, imgSrc);
          } else if (node && typeof node.toCanvas === 'function') {
            const box = node.getClientRect({ skipTransform: false });
            const c = node.toCanvas({ pixelRatio: snapScale });
            snapCtx.drawImage(c, box.x, box.y, box.width, box.height);
          }
        } else if (lower.type === 'rect' || lower.type === 'circle') {
          snapCtx.save();
          snapCtx.globalAlpha *= lower.opacity ?? 1;
          snapCtx.translate(lower.x, lower.y);
          if (lower.rotation) snapCtx.rotate((lower.rotation * Math.PI) / 180);
          traceShapePath(snapCtx, lower.type, lower.width, lower.height, lower.cornerRadius);
          if (lower.fillGradient?.enabled) {
            const pts = getGradientPoints(lower.width, lower.height, lower.fillGradient.angle);
            const grad = snapCtx.createLinearGradient(pts.sx, pts.sy, pts.ex, pts.ey);
            grad.addColorStop(0, lower.fillGradient.from);
            grad.addColorStop(1, lower.fillGradient.to);
            snapCtx.fillStyle = grad;
          } else {
            snapCtx.fillStyle = lower.fill;
          }
          snapCtx.fill();
          snapCtx.restore();
        } else {
          // For text, arrows, stars, badges, icons — rasterize via Konva node snapshot
          const node = nodeMap.get(lower.id);
          if (node && typeof node.toCanvas === 'function') {
            const stage = node.getStage();
            const stageScale = stage ? stage.scaleX() || 1 : 1;
            const rect = node.getClientRect({ relativeTo: node.getParent() ?? undefined });
            if (rect.width > 0 && rect.height > 0) {
              const c = node.toCanvas({
                pixelRatio: Math.max(0.5, snapScale / stageScale),
              });
              snapCtx.save();
              snapCtx.drawImage(c, rect.x, rect.y, rect.width, rect.height);
              snapCtx.restore();
            }
          }
        }
      } catch {
        // Safely ignore individual tainted or unloaded nodes so the glass card still renders
      }
    }
    snapCtx.restore();
  }

  // Composite final glass card in local unrotated space
  outCtx.save();
  outCtx.scale(outScale, outScale);
  outCtx.translate(pad, pad);

  // Clip to shape silhouette and paint blurred backdrop
  outCtx.save();
  traceShapePath(outCtx, card.type === 'circle' ? 'circle' : 'rect', w, h, card.cornerRadius);
  outCtx.clip();

  if (snapCtx) {
    outCtx.save();
    // Map world snapCanvas back into card's local unrotated coordinates
    outCtx.rotate(-rotRad);
    outCtx.translate(-card.x, -card.y);
    if (blurPx > 0) {
      outCtx.filter = `blur(${(blurPx * outScale).toFixed(2)}px)`;
    }
    outCtx.drawImage(snapCanvas, snapX, snapY, snapW, snapH);
    outCtx.filter = 'none';
    outCtx.restore();
  }

  // Translucent tint overlay using the shape's fill or fillGradient
  if (glass.tintOpacity > 0) {
    outCtx.save();
    outCtx.globalAlpha = glass.tintOpacity / 100;
    if (card.fillGradient?.enabled) {
      const pts = getGradientPoints(w, h, card.fillGradient.angle ?? 135);
      const grad = outCtx.createLinearGradient(pts.sx, pts.sy, pts.ex, pts.ey);
      grad.addColorStop(0, card.fillGradient.from);
      grad.addColorStop(1, card.fillGradient.to);
      outCtx.fillStyle = grad;
    } else {
      outCtx.fillStyle = card.fill || '#FFFFFF';
    }
    outCtx.fillRect(0, 0, w, h);
    outCtx.restore();
  }

  // Subtle diagonal glass specular sheen driven by borderGlow
  if (glass.borderGlow > 0) {
    const sheenAlpha = (glass.borderGlow / 100) * 0.2;
    const sheen = outCtx.createLinearGradient(0, 0, w, h);
    sheen.addColorStop(0, `rgba(255, 255, 255, ${sheenAlpha.toFixed(3)})`);
    sheen.addColorStop(0.45, 'rgba(255, 255, 255, 0.0)');
    sheen.addColorStop(1, `rgba(255, 255, 255, ${(sheenAlpha * 0.35).toFixed(3)})`);
    outCtx.fillStyle = sheen;
    outCtx.fillRect(0, 0, w, h);
  }

  outCtx.restore();

  // Luminous glass border glow stroke + inner highlight
  if (glass.borderGlow > 0) {
    const g = glass.borderGlow / 100;
    outCtx.save();
    traceShapePath(outCtx, card.type === 'circle' ? 'circle' : 'rect', w, h, card.cornerRadius);
    outCtx.shadowColor = `rgba(255, 255, 255, ${(g * 0.65).toFixed(3)})`;
    outCtx.shadowBlur = Math.round(4 + g * 10);
    const borderGrad = outCtx.createLinearGradient(0, 0, w, h);
    borderGrad.addColorStop(0, `rgba(255, 255, 255, ${(0.25 + g * 0.65).toFixed(3)})`);
    borderGrad.addColorStop(0.5, `rgba(255, 255, 255, ${(0.1 + g * 0.25).toFixed(3)})`);
    borderGrad.addColorStop(1, `rgba(255, 255, 255, ${(0.18 + g * 0.45).toFixed(3)})`);
    outCtx.strokeStyle = borderGrad;
    outCtx.lineWidth = Math.max(1, 1 + g * 1.6);
    outCtx.stroke();
    outCtx.restore();
  }

  // Optional user-configured solid border on top
  if (card.strokeWidth > 0 && card.stroke && card.stroke !== 'transparent') {
    outCtx.save();
    traceShapePath(outCtx, card.type === 'circle' ? 'circle' : 'rect', w, h, card.cornerRadius);
    outCtx.strokeStyle = card.stroke;
    outCtx.lineWidth = card.strokeWidth;
    outCtx.stroke();
    outCtx.restore();
  }

  outCtx.restore();

  return {
    canvas: outCanvas,
    pad,
    logicalW,
    logicalH,
  };
}
