import type { BlurMode, BlurStackItem, FieldBlurPin, ImageBlurConfig } from '../types/editor';

export function makeBlurPinId(): string {
  return `pin-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`;
}

export function createDefaultFieldPins(): FieldBlurPin[] {
  return [
    { id: 'pin-focus-center', nx: 0.5, ny: 0.48, blur: 0, falloff: 0.34 },
    { id: 'pin-blur-edge', nx: 0.18, ny: 0.82, blur: 18, falloff: 0.48 },
  ];
}

export const DEFAULT_BLUR_CONFIG: ImageBlurConfig = {
  mode: 'none',
  amount: 0,
  angle: 0,
  centerX: 0.5,
  centerY: 0.5,
  radialStyle: 'zoom',
  focusPos: 0.5,
  focusWidth: 0.28,
  feather: 0.24,
  pins: [],
};

export function normalizeBlurConfig(layer: {
  blur?: number;
  blurConfig?: ImageBlurConfig;
}): ImageBlurConfig {
  if (layer.blurConfig) {
    return {
      ...DEFAULT_BLUR_CONFIG,
      ...layer.blurConfig,
      pins: Array.isArray(layer.blurConfig.pins) ? layer.blurConfig.pins : [],
    };
  }
  if ((layer.blur ?? 0) > 0) {
    return {
      ...DEFAULT_BLUR_CONFIG,
      mode: 'gaussian',
      amount: layer.blur ?? 0,
    };
  }
  return { ...DEFAULT_BLUR_CONFIG, pins: [] };
}

export function makeBlurStackItemId(): string {
  return `blur-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

export function createBlurStackItem(
  mode: Exclude<BlurMode, 'none'>,
  partial?: Partial<BlurStackItem>
): BlurStackItem {
  const defaultAmount = mode === 'field' ? 0 : mode === 'gaussian' ? 10 : 14;
  return {
    id: partial?.id || makeBlurStackItemId(),
    enabled: partial?.enabled ?? true,
    mode,
    amount: partial?.amount ?? defaultAmount,
    angle: partial?.angle ?? 0,
    centerX: partial?.centerX ?? 0.5,
    centerY: partial?.centerY ?? 0.5,
    radialStyle: partial?.radialStyle ?? 'zoom',
    focusPos: partial?.focusPos ?? 0.5,
    focusWidth: partial?.focusWidth ?? 0.28,
    feather: partial?.feather ?? 0.24,
    pins:
      Array.isArray(partial?.pins) && partial.pins.length > 0
        ? partial.pins
        : mode === 'field'
          ? createDefaultFieldPins()
          : [],
  };
}

export function isBlurItemActive(item: BlurStackItem): boolean {
  if (!item.enabled) return false;
  if (item.mode === 'field') return item.pins.some((p) => p.blur > 0.2);
  return item.amount > 0.2;
}

export function getBlurStack(cfg: ImageBlurConfig): BlurStackItem[] {
  if (Array.isArray(cfg.stack)) {
    return cfg.stack.map((item) => ({
      ...item,
      pins: Array.isArray(item.pins) ? item.pins : [],
    }));
  }
  if (cfg.mode !== 'none') {
    const legacyActive =
      cfg.mode === 'field' ? cfg.pins.some((p) => p.blur > 0.2) : cfg.amount > 0.2;
    if (legacyActive || cfg.mode === 'field') {
      return [
        {
          id: 'blur-legacy-0',
          enabled: true,
          mode: cfg.mode,
          amount: cfg.amount,
          angle: cfg.angle,
          centerX: cfg.centerX,
          centerY: cfg.centerY,
          radialStyle: cfg.radialStyle,
          focusPos: cfg.focusPos,
          focusWidth: cfg.focusWidth,
          feather: cfg.feather,
          pins: Array.isArray(cfg.pins) ? cfg.pins : [],
        },
      ];
    }
  }
  return [];
}

export function getActiveBlurStack(cfg: ImageBlurConfig): BlurStackItem[] {
  return getBlurStack(cfg).filter(isBlurItemActive);
}

export function syncBlurConfigFromStack(stack: BlurStackItem[]): ImageBlurConfig {
  const cleanStack = stack.map((item) => ({
    ...item,
    pins: Array.isArray(item.pins) ? item.pins : [],
  }));
  const primary = cleanStack.find((item) => item.enabled) || cleanStack[0];
  if (!primary) {
    return { ...DEFAULT_BLUR_CONFIG, pins: [], stack: [] };
  }
  return {
    mode: primary.enabled ? primary.mode : 'none',
    amount: primary.enabled ? primary.amount : 0,
    angle: primary.angle,
    centerX: primary.centerX,
    centerY: primary.centerY,
    radialStyle: primary.radialStyle,
    focusPos: primary.focusPos,
    focusWidth: primary.focusWidth,
    feather: primary.feather,
    pins: primary.pins,
    stack: cleanStack,
  };
}

export function getMaxBlurPaddingRadius(cfg: ImageBlurConfig): number {
  const active = getActiveBlurStack(cfg);
  if (active.length === 0) return 0;
  let total = 0;
  for (const item of active) {
    const r =
      item.mode === 'field' ? Math.max(...item.pins.map((p) => p.blur), 0) : item.amount;
    const mult = item.mode === 'motion' ? 1.85 : item.mode === 'radial' ? 1.45 : 2.0;
    total += r * mult;
  }
  return Math.min(200, Math.ceil(total));
}

export function isBlurConfigActive(cfg: ImageBlurConfig): boolean {
  return getActiveBlurStack(cfg).length > 0;
}

function makeCanvas(w: number, h: number): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(w));
  c.height = Math.max(1, Math.round(h));
  return c;
}

function drawCroppedBase(
  img: HTMLImageElement | HTMLCanvasElement,
  cropRect: { x: number; y: number; width: number; height: number },
  w: number,
  h: number,
  flipX: boolean,
  flipY: boolean
): HTMLCanvasElement {
  const c = makeCanvas(w, h);
  const ctx = c.getContext('2d');
  if (!ctx) return c;
  ctx.save();
  if (flipX || flipY) {
    ctx.translate(flipX ? w : 0, flipY ? h : 0);
    ctx.scale(flipX ? -1 : 1, flipY ? -1 : 1);
  }
  ctx.drawImage(img, cropRect.x, cropRect.y, cropRect.width, cropRect.height, 0, 0, w, h);
  ctx.restore();
  return c;
}

/**
 * Draws a Gaussian-blurred version of `source`.
 * For opaque photos, clamps borders so edges stay solid; for transparent text layers (`preserveAlpha`),
 * blurs directly into transparency so no dark/opaque halo appears.
 */
function makeGaussianCanvas(
  source: HTMLCanvasElement,
  radius: number,
  preserveAlpha = false
): HTMLCanvasElement {
  const w = source.width;
  const h = source.height;
  const out = makeCanvas(w, h);
  const ctx = out.getContext('2d');
  if (!ctx) return out;
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  if (radius <= 0.15) {
    ctx.drawImage(source, 0, 0);
    return out;
  }

  const supportsFilter = typeof (ctx as Partial<CanvasRenderingContext2D>).filter === 'string';
  if (preserveAlpha) {
    if (supportsFilter) {
      ctx.save();
      ctx.filter = `blur(${radius.toFixed(2)}px)`;
      ctx.drawImage(source, 0, 0);
      ctx.restore();
      return out;
    }
    // Smooth iterative tent/box approximation fallback for engines without ctx.filter
    const passes = Math.max(3, Math.min(6, Math.ceil(radius / 4)));
    let cur: HTMLCanvasElement = source;
    for (let i = 0; i < passes; i++) {
      const stepFactor = Math.max(0.28, 1 / (1 + (radius / passes) * 0.24));
      const down = makeCanvas(Math.max(8, w * stepFactor), Math.max(8, h * stepFactor));
      const dCtx = down.getContext('2d');
      if (dCtx) {
        dCtx.imageSmoothingEnabled = true;
        dCtx.imageSmoothingQuality = 'high';
        dCtx.drawImage(cur, 0, 0, down.width, down.height);
      }
      const up = makeCanvas(w, h);
      const uCtx = up.getContext('2d');
      if (uCtx) {
        uCtx.imageSmoothingEnabled = true;
        uCtx.imageSmoothingQuality = 'high';
        uCtx.drawImage(down, 0, 0, w, h);
      }
      cur = up;
    }
    ctx.drawImage(cur, 0, 0);
    return out;
  }

  const pad = Math.ceil(radius * 2.2);
  const padded = makeCanvas(w + pad * 2, h + pad * 2);
  const pCtx = padded.getContext('2d');
  if (!pCtx) {
    ctx.drawImage(source, 0, 0);
    return out;
  }
  pCtx.imageSmoothingEnabled = true;
  pCtx.imageSmoothingQuality = 'high';

  // Fill corners/edges by clamping source border pixels
  pCtx.drawImage(source, pad, pad);
  pCtx.drawImage(source, 0, 0, w, 1, pad, 0, w, pad); // top
  pCtx.drawImage(source, 0, h - 1, w, 1, pad, pad + h, w, pad); // bottom
  pCtx.drawImage(source, 0, 0, 1, h, 0, pad, pad, h); // left
  pCtx.drawImage(source, w - 1, 0, 1, h, pad + w, pad, pad, h); // right
  // corners
  pCtx.drawImage(source, 0, 0, 1, 1, 0, 0, pad, pad);
  pCtx.drawImage(source, w - 1, 0, 1, 1, pad + w, 0, pad, pad);
  pCtx.drawImage(source, 0, h - 1, 1, 1, 0, pad + h, pad, pad);
  pCtx.drawImage(source, w - 1, h - 1, 1, 1, pad + w, pad + h, pad, pad);

  if (supportsFilter) {
    ctx.save();
    ctx.filter = `blur(${radius.toFixed(2)}px)`;
    ctx.drawImage(padded, -pad, -pad);
    ctx.restore();
    return out;
  }

  // Smooth iterative fallback for rare engines without ctx.filter
  const passes = Math.max(3, Math.min(6, Math.ceil(radius / 4)));
  let cur: HTMLCanvasElement = source;
  for (let i = 0; i < passes; i++) {
    const stepFactor = Math.max(0.28, 1 / (1 + (radius / passes) * 0.24));
    const down = makeCanvas(Math.max(8, w * stepFactor), Math.max(8, h * stepFactor));
    const dCtx = down.getContext('2d');
    if (dCtx) {
      dCtx.imageSmoothingEnabled = true;
      dCtx.imageSmoothingQuality = 'high';
      dCtx.drawImage(cur, 0, 0, down.width, down.height);
    }
    const up = makeCanvas(w, h);
    const uCtx = up.getContext('2d');
    if (uCtx) {
      uCtx.imageSmoothingEnabled = true;
      uCtx.imageSmoothingQuality = 'high';
      uCtx.drawImage(down, 0, 0, w, h);
    }
    cur = up;
  }
  ctx.drawImage(cur, 0, 0);
  return out;
}

/**
 * Computes Photoshop-style Field Blur using inverse-distance weighted pin interpolation
 * blended across pre-blurred depth levels for silky, accurate transitions.
 */
function renderFieldBlur(
  base: HTMLCanvasElement,
  pins: FieldBlurPin[],
  scaleRatio: number,
  preserveAlpha = false,
  bounds?: { x: number; y: number; width: number; height: number }
): HTMLCanvasElement {
  if (pins.length === 0) return base;
  const origW = base.width;
  const origH = base.height;
  // Higher working grid for transparent text layers keeps sharp in-focus glyphs crisp while blurring smoothly
  const workMaxSide = preserveAlpha ? 920 : 680;
  const workScale = Math.min(1, workMaxSide / Math.max(1, origW, origH));
  const w = Math.max(1, Math.round(origW * workScale));
  const h = Math.max(1, Math.round(origH * workScale));

  let workBase = base;
  if (workScale < 0.999) {
    workBase = makeCanvas(w, h);
    const wCtx = workBase.getContext('2d');
    if (!wCtx) return base;
    wCtx.imageSmoothingEnabled = true;
    wCtx.imageSmoothingQuality = 'high';
    wCtx.drawImage(base, 0, 0, w, h);
  }

  const effScale = scaleRatio * workScale;
  const bx = (bounds ? bounds.x : 0) * workScale;
  const by = (bounds ? bounds.y : 0) * workScale;
  const bw = (bounds ? bounds.width : origW) * workScale;
  const bh = (bounds ? bounds.height : origH) * workScale;
  const minDim = Math.min(bw, bh);
  const maxBlur = Math.max(...pins.map((p) => p.blur * effScale), 0);
  if (maxBlur <= 0.25) return base;

  // Higher progressive depth stack with quadratic distribution for silky transitions near focus
  const levelCount = maxBlur > 28 ? 6 : maxBlur > 14 ? 5 : maxBlur > 6 ? 4 : 3;
  const levelRadii: number[] = [0];
  for (let i = 1; i <= levelCount; i++) {
    const f = i / levelCount;
    // Slight ease-in allocates finer steps near low blur (eliminates visible ring banding)
    levelRadii.push(maxBlur * (0.35 * f + 0.65 * f * f));
  }
  const levelCanvases = levelRadii.map((r) =>
    r <= 0.2 ? workBase : makeGaussianCanvas(workBase, r, preserveAlpha)
  );
  const levelData = levelCanvases.map(
    (c) => c.getContext('2d')?.getImageData(0, 0, w, h).data || null
  );

  const workOut = makeCanvas(w, h);
  const workOutCtx = workOut.getContext('2d');
  if (!workOutCtx) return base;
  const outImg = workOutCtx.createImageData(w, h);
  const outPx = outImg.data;

  const pxPins = pins.map((p) => ({
    x: bx + p.nx * bw,
    y: by + p.ny * bh,
    blur: Math.max(0, p.blur * effScale),
    falloff: Math.max(18, (p.falloff || 0.35) * minDim),
  }));

  const maxLevelIdx = levelRadii.length - 1;
  const baseData = levelData[0];
  if (!baseData) return base;

  const isSinglePin = pxPins.length === 1;

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      let targetBlur = 0;
      if (isSinglePin) {
        targetBlur = pxPins[0].blur;
      } else {
        let sumW = 0;
        let sumBlur = 0;
        for (let k = 0; k < pxPins.length; k++) {
          const pin = pxPins[k];
          const dx = x - pin.x;
          const dy = y - pin.y;
          const dNorm = Math.sqrt(dx * dx + dy * dy) / pin.falloff;
          const weight = 1 / (Math.pow(dNorm, 2.2) + 0.025);
          sumW += weight;
          sumBlur += weight * pin.blur;
        }
        targetBlur = sumW > 0 ? sumBlur / sumW : 0;
      }

      // Locate enclosing radius bucket (matches non-linear ease-in radii)
      let idx0 = 0;
      while (idx0 < maxLevelIdx - 1 && levelRadii[idx0 + 1] < targetBlur) {
        idx0++;
      }
      const idx1 = Math.min(maxLevelIdx, idx0 + 1);
      const r0 = levelRadii[idx0];
      const r1 = levelRadii[idx1];
      const rawT = r1 > r0 ? Math.max(0, Math.min(1, (targetBlur - r0) / (r1 - r0))) : 0;
      // Smoothstep curve softens transitions between blur depth layers
      const t = rawT * rawT * (3 - 2 * rawT);

      const d0 = levelData[idx0] || baseData;
      const d1 = levelData[idx1] || d0;

      const offset = (y * w + x) * 4;
      const invT = 1 - t;
      const a0 = d0[offset + 3];
      const a1 = d1[offset + 3];
      const outA = a0 * invT + a1 * t;
      if (outA <= 0.001) {
        outPx[offset] = 0;
        outPx[offset + 1] = 0;
        outPx[offset + 2] = 0;
        outPx[offset + 3] = 0;
      } else {
        const w0 = (a0 * invT) / outA;
        const w1 = (a1 * t) / outA;
        outPx[offset] = d0[offset] * w0 + d1[offset] * w1;
        outPx[offset + 1] = d0[offset + 1] * w0 + d1[offset + 1] * w1;
        outPx[offset + 2] = d0[offset + 2] * w0 + d1[offset + 2] * w1;
        outPx[offset + 3] = outA;
      }
    }
  }

  workOutCtx.putImageData(outImg, 0, 0);
  if (workScale >= 0.999) return workOut;

  const fullOut = makeCanvas(origW, origH);
  const fullCtx = fullOut.getContext('2d');
  if (!fullCtx) return workOut;
  fullCtx.imageSmoothingEnabled = true;
  fullCtx.imageSmoothingQuality = 'high';
  fullCtx.drawImage(workOut, 0, 0, origW, origH);
  return fullOut;
}

/**
 * Smooth directional Motion Blur using progressive log-stepped convolution passes
 * (each pass doubles streak density → 3³..5⁴ effective samples with zero ghost stepping on crisp text).
 */
function renderMotionBlur(
  base: HTMLCanvasElement,
  distance: number,
  angleDeg: number,
  preserveAlpha = false
): HTMLCanvasElement {
  const w = base.width;
  const h = base.height;
  if (distance <= 0.3) return base;

  const rad = (angleDeg * Math.PI) / 180;
  const ux = Math.cos(rad);
  const uy = Math.sin(rad);

  // Decompose into 3–4 progressive passes whose offsets geometrically cover `distance`
  // For example: 3 passes of 3 taps each = 27 smooth continuous taps; 4 passes = 81 taps!
  const passes = distance > 30 ? 4 : 3;
  const baseHalf = distance * 0.5;
  const stepWeights =
    passes === 4
      ? [0.0625, 0.125, 0.25, 0.5625]
      : [0.14, 0.29, 0.57];

  let cur: HTMLCanvasElement = base;
  for (let p = 0; p < passes; p++) {
    const next = makeCanvas(w, h);
    const nCtx = next.getContext('2d');
    if (!nCtx) return cur;
    nCtx.imageSmoothingEnabled = true;
    nCtx.imageSmoothingQuality = 'high';

    const span = baseHalf * stepWeights[p] * 1.15;
    const dx = ux * span;
    const dy = uy * span;

    // 3-tap symmetric kernel with soft tent weights (0.25, 0.50, 0.25) -> converges to Gaussian streak
    const taps: Array<{ t: number; alpha: number }> = [
      { t: -1, alpha: 0.28 },
      { t: 0, alpha: 0.44 },
      { t: 1, alpha: 0.28 },
    ];
    if (preserveAlpha) {
      // Accumulate offscreen via additive weighted premultiplied-safe composite
      for (const tap of taps) {
        nCtx.save();
        nCtx.globalAlpha = tap.alpha;
        nCtx.globalCompositeOperation = 'lighter';
        nCtx.drawImage(cur, tap.t * dx, tap.t * dy);
        nCtx.restore();
      }
    } else {
      // Exact symmetric opaque 0.25 / 0.50 / 0.25 kernel via sequential source-over
      nCtx.drawImage(cur, 0, 0);
      nCtx.globalAlpha = 1 / 3;
      nCtx.drawImage(cur, -dx, -dy);
      nCtx.globalAlpha = 0.25;
      nCtx.drawImage(cur, dx, dy);
      nCtx.globalAlpha = 1;
    }
    cur = next;
  }

  // Final micro-Gaussian polish prevents any sub-pixel stair-stepping at steep angles on text
  if (preserveAlpha && distance > 4) {
    return makeGaussianCanvas(cur, Math.min(2.2, distance * 0.045), true);
  }
  return cur;
}

/**
 * Smooth Radial Blur (Zoom / Spin) using progressive multi-pass doubling
 * so sharp vector text blurs smoothly without visible discrete ghost copies.
 */
function renderRadialBlur(
  base: HTMLCanvasElement,
  amount: number,
  centerX: number,
  centerY: number,
  style: 'zoom' | 'spin',
  preserveAlpha = false,
  bounds?: { x: number; y: number; width: number; height: number }
): HTMLCanvasElement {
  const w = base.width;
  const h = base.height;
  if (amount <= 0.3) return base;

  const cx = bounds ? bounds.x + centerX * bounds.width : centerX * w;
  const cy = bounds ? bounds.y + centerY * bounds.height : centerY * h;

  const passes = amount > 24 ? 4 : 3;
  const weights = passes === 4 ? [0.06, 0.12, 0.26, 0.56] : [0.14, 0.29, 0.57];

  let cur: HTMLCanvasElement = base;
  if (style === 'zoom') {
    const maxScaleDelta = Math.min(0.45, amount * 0.0085);
    for (let p = 0; p < passes; p++) {
      const next = makeCanvas(w, h);
      const nCtx = next.getContext('2d');
      if (!nCtx) return cur;
      nCtx.imageSmoothingEnabled = true;
      nCtx.imageSmoothingQuality = 'high';

      const stepDelta = maxScaleDelta * weights[p] * 1.1;
      if (preserveAlpha) {
        const taps = [
          { s: 1 - stepDelta * 0.45, alpha: 0.28 },
          { s: 1, alpha: 0.44 },
          { s: 1 + stepDelta * 0.55, alpha: 0.28 },
        ];
        for (const tap of taps) {
          nCtx.save();
          nCtx.globalAlpha = tap.alpha;
          nCtx.globalCompositeOperation = 'lighter';
          nCtx.translate(cx, cy);
          nCtx.scale(Math.max(0.5, tap.s), Math.max(0.5, tap.s));
          nCtx.translate(-cx, -cy);
          nCtx.drawImage(cur, 0, 0);
          nCtx.restore();
        }
      } else {
        const taps = [
          { s: 1, alpha: 1 },
          { s: 1 - stepDelta * 0.45, alpha: 1 / 3 },
          { s: 1 + stepDelta * 0.55, alpha: 0.25 },
        ];
        for (const tap of taps) {
          nCtx.save();
          nCtx.globalAlpha = tap.alpha;
          nCtx.translate(cx, cy);
          nCtx.scale(Math.max(0.5, tap.s), Math.max(0.5, tap.s));
          nCtx.translate(-cx, -cy);
          nCtx.drawImage(cur, 0, 0);
          nCtx.restore();
        }
      }
      cur = next;
    }
  } else {
    const maxAngle = (Math.min(30, amount * 0.7) * Math.PI) / 180;
    for (let p = 0; p < passes; p++) {
      const next = makeCanvas(w, h);
      const nCtx = next.getContext('2d');
      if (!nCtx) return cur;
      nCtx.imageSmoothingEnabled = true;
      nCtx.imageSmoothingQuality = 'high';

      const stepAngle = maxAngle * weights[p] * 1.05;
      if (preserveAlpha) {
        const taps = [
          { a: -stepAngle, alpha: 0.28 },
          { a: 0, alpha: 0.44 },
          { a: stepAngle, alpha: 0.28 },
        ];
        for (const tap of taps) {
          nCtx.save();
          nCtx.globalAlpha = tap.alpha;
          nCtx.globalCompositeOperation = 'lighter';
          nCtx.translate(cx, cy);
          nCtx.rotate(tap.a);
          nCtx.translate(-cx, -cy);
          nCtx.drawImage(cur, 0, 0);
          nCtx.restore();
        }
      } else {
        const taps = [
          { a: 0, alpha: 1 },
          { a: -stepAngle, alpha: 1 / 3 },
          { a: stepAngle, alpha: 0.25 },
        ];
        for (const tap of taps) {
          nCtx.save();
          nCtx.globalAlpha = tap.alpha;
          nCtx.translate(cx, cy);
          nCtx.rotate(tap.a);
          nCtx.translate(-cx, -cy);
          nCtx.drawImage(cur, 0, 0);
          nCtx.restore();
        }
      }
      cur = next;
    }
  }

  // Final delicate Gaussian anti-alias pass merges any remaining sharp edge steps on high sliders
  if (preserveAlpha && amount > 4) {
    return makeGaussianCanvas(cur, Math.min(2.0, amount * 0.04), true);
  }
  return cur;
}

function renderTiltShiftBlur(
  base: HTMLCanvasElement,
  cfg: ImageBlurConfig,
  scaleRatio: number,
  preserveAlpha = false,
  bounds?: { x: number; y: number; width: number; height: number }
): HTMLCanvasElement {
  const w = base.width;
  const h = base.height;
  const radius = Math.max(0, cfg.amount * scaleRatio);
  if (radius <= 0.3) return base;

  const blurred = makeGaussianCanvas(base, radius, preserveAlpha);
  const bw = bounds ? bounds.width : w;
  const bh = bounds ? bounds.height : h;
  const cx = bounds ? bounds.x + bw / 2 : w / 2;
  const cy = bounds ? bounds.y + bh / 2 : h / 2;

  const sharpMask = makeCanvas(w, h);
  const mCtx = sharpMask.getContext('2d');
  if (!mCtx) return blurred;

  const rad = ((cfg.angle || 0) * Math.PI) / 180;
  const span = Math.sqrt(w * w + h * h);
  const focusCenter = (cfg.focusPos - 0.5) * Math.max(bw, bh) * 0.9;
  const halfBand = Math.max(0.03, cfg.focusWidth / 2) * bh;
  const featherPx = Math.max(8, cfg.feather * bh);

  // Draw sharp image masked with soft band gradient
  mCtx.save();
  mCtx.translate(cx, cy);
  mCtx.rotate(rad);
  mCtx.translate(-cx, -cy);
  mCtx.drawImage(base, 0, 0);
  mCtx.restore();

  // Build crisp sharp canvas with un-rotated base + rotated gradient mask
  const masked = makeCanvas(w, h);
  const mkCtx = masked.getContext('2d');
  if (!mkCtx) return blurred;
  mkCtx.drawImage(base, 0, 0);
  mkCtx.globalCompositeOperation = 'destination-in';
  mkCtx.save();
  mkCtx.translate(cx, cy);
  mkCtx.rotate(rad);
  const gradY0 = focusCenter - halfBand - featherPx;
  const gradY1 = focusCenter + halfBand + featherPx;
  const grad = mkCtx.createLinearGradient(0, gradY0, 0, gradY1);
  const totalLen = Math.max(1, gradY1 - gradY0);
  const innerStart = Math.max(0, Math.min(0.49, featherPx / totalLen));
  const innerEnd = Math.max(0.51, Math.min(1, 1 - featherPx / totalLen));
  grad.addColorStop(0, 'rgba(0,0,0,0)');
  grad.addColorStop(innerStart, 'rgba(0,0,0,1)');
  grad.addColorStop(innerEnd, 'rgba(0,0,0,1)');
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  mkCtx.fillStyle = grad;
  mkCtx.fillRect(-span, -span, span * 2, span * 2);
  mkCtx.restore();

  const out = makeCanvas(w, h);
  const outCtx = out.getContext('2d');
  if (!outCtx) return blurred;
  outCtx.drawImage(blurred, 0, 0);
  outCtx.drawImage(masked, 0, 0);
  return out;
}

/**
 * Generates an offscreen canvas with the selected Photoshop-style blur effect applied.
 * Working dimensions are capped for silky interactive performance while remaining sharp for export.
 */
export function renderBlurStudioCanvas(
  img: HTMLImageElement | HTMLCanvasElement,
  cropRect: { x: number; y: number; width: number; height: number },
  targetW: number,
  targetH: number,
  config: ImageBlurConfig,
  flipX: boolean,
  flipY: boolean,
  highQuality = false
): HTMLCanvasElement {
  const activeStack = getActiveBlurStack(config);
  const hasField = activeStack.some((i) => i.mode === 'field');
  const maxSide = highQuality ? 1800 : hasField ? 680 : 1024;
  const ratio = Math.min(1, maxSide / Math.max(1, targetW, targetH));
  const workW = Math.max(24, Math.round(targetW * ratio));
  const workH = Math.max(24, Math.round(targetH * ratio));
  const scaleRatio = Math.max(0.25, workW / Math.max(1, targetW));

  let cur = drawCroppedBase(img, cropRect, workW, workH, flipX, flipY);
  for (const item of activeStack) {
    cur = applySingleBlurPass(cur, item, scaleRatio, false);
  }
  return cur;
}

function applySingleBlurPass(
  source: HTMLCanvasElement,
  item: BlurStackItem,
  scaleRatio: number,
  preserveAlpha: boolean,
  bounds?: { x: number; y: number; width: number; height: number }
): HTMLCanvasElement {
  switch (item.mode) {
    case 'gaussian':
      return makeGaussianCanvas(source, item.amount * scaleRatio, preserveAlpha);
    case 'field':
      return renderFieldBlur(source, item.pins, scaleRatio, preserveAlpha, bounds);
    case 'motion':
      return renderMotionBlur(
        source,
        item.amount * scaleRatio * 1.6,
        item.angle,
        preserveAlpha
      );
    case 'radial':
      return renderRadialBlur(
        source,
        item.amount,
        item.centerX,
        item.centerY,
        item.radialStyle,
        preserveAlpha,
        bounds
      );
    case 'tilt-shift':
      return renderTiltShiftBlur(
        source,
        {
          mode: 'tilt-shift',
          amount: item.amount,
          angle: item.angle,
          centerX: item.centerX,
          centerY: item.centerY,
          radialStyle: item.radialStyle,
          focusPos: item.focusPos,
          focusWidth: item.focusWidth,
          feather: item.feather,
          pins: item.pins,
        },
        scaleRatio,
        preserveAlpha,
        bounds
      );
    default:
      return source;
  }
}

/**
 * Applies Blur Studio (Gaussian, Field, Motion, Radial, Tilt-Shift — single or stacked passes)
 * directly to any offscreen canvas with optional `bounds` matching the logical text box inside
 * a padded offscreen buffer so on-canvas pins/guides align identically.
 */
export function renderBlurStudioFromCanvas(
  source: HTMLCanvasElement,
  config: ImageBlurConfig,
  opts?: {
    preserveAlpha?: boolean;
    scaleRatio?: number;
    bounds?: { x: number; y: number; width: number; height: number };
  }
): HTMLCanvasElement {
  const preserveAlpha = opts?.preserveAlpha ?? true;
  const scaleRatio = opts?.scaleRatio ?? 1;
  const bounds = opts?.bounds;

  const activeStack = getActiveBlurStack(config);
  if (activeStack.length === 0) return source;

  let cur = source;
  for (const item of activeStack) {
    cur = applySingleBlurPass(cur, item, scaleRatio, preserveAlpha, bounds);
  }
  return cur;
}
