import type { CutoutMaskConfig } from '../types/editor';

export function isCutoutMaskActive(mask?: CutoutMaskConfig | null): mask is CutoutMaskConfig {
  return Boolean(mask && mask.enabled && mask.maskDataUrl);
}

export function loadImageElement(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Failed to load image.'));
    img.src = src;
  });
}

/**
 * Create a working canvas-sized opaque white mask (255 = keep everything).
 */
export function createWhiteMaskCanvas(width: number, height: number): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = width;
  c.height = height;
  const ctx = c.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, width, height);
  }
  return c;
}

/**
 * Color distance using weighted RGB perceptual approximation (fast & solid for backdrops).
 */
function colorDistSq(
  r1: number,
  g1: number,
  b1: number,
  r2: number,
  g2: number,
  b2: number
): number {
  const dr = r1 - r2;
  const dg = g1 - g2;
  const db = b1 - b2;
  return dr * dr * 0.299 + dg * dg * 0.587 + db * db * 0.114;
}

/**
 * Client-side Smart Auto-Remove Background (zero API cost, runs offline in browser):
 * Samples dominant edge/border color clusters, performs multi-seed flood fill from all
 * four perimeter edges so interior subject colors stay protected, and applies soft
 * anti-aliased edge feathering.
 */
export function autoRemoveBackgroundOnMask(
  srcImageData: ImageData,
  maskCanvas: HTMLCanvasElement,
  sensitivity = 36
): void {
  const { width, height, data } = srcImageData;
  const ctx = maskCanvas.getContext('2d');
  if (!ctx) return;

  // 1. Collect border samples along all 4 edges (stepped for speed)
  const samples: Array<[number, number, number]> = [];
  const stepX = Math.max(1, Math.floor(width / 48));
  const stepY = Math.max(1, Math.floor(height / 48));

  const pushPx = (x: number, y: number) => {
    const idx = (y * width + x) * 4;
    if (data[idx + 3] > 20) {
      samples.push([data[idx], data[idx + 1], data[idx + 2]]);
    }
  };
  for (let x = 0; x < width; x += stepX) {
    pushPx(x, 0);
    pushPx(x, Math.min(height - 1, 2));
    pushPx(x, height - 1);
    pushPx(x, Math.max(0, height - 3));
  }
  for (let y = 0; y < height; y += stepY) {
    pushPx(0, y);
    pushPx(Math.min(width - 1, 2), y);
    pushPx(width - 1, y);
    pushPx(Math.max(0, width - 3), y);
  }
  if (samples.length === 0) return;

  // 2. Quantize into dominant border palette clusters (up to 6 clusters)
  const clusters: Array<{ r: number; g: number; b: number; count: number }> = [];
  const clusterMergeSq = 28 * 28;
  for (const [r, g, b] of samples) {
    let matched = false;
    for (const c of clusters) {
      if (colorDistSq(r, g, b, c.r, c.g, c.b) <= clusterMergeSq) {
        c.r = (c.r * c.count + r) / (c.count + 1);
        c.g = (c.g * c.count + g) / (c.count + 1);
        c.b = (c.b * c.count + b) / (c.count + 1);
        c.count++;
        matched = true;
        break;
      }
    }
    if (!matched) clusters.push({ r, g, b, count: 1 });
  }
  clusters.sort((a, b) => b.count - a.count);
  const bgPalette = clusters.slice(0, 6);

  // 3. Flood-fill from all 4 edges using adaptive threshold + local gradient barrier
  const tolHard = sensitivity * 1.1;
  const tolHardSq = tolHard * tolHard;
  const tolSoft = sensitivity * 1.55;
  const tolSoftSq = tolSoft * tolSoft;
  const localStepSq = (sensitivity * 0.85) ** 2;

  const total = width * height;
  const visited = new Uint8Array(total);
  const alphaOut = new Uint8Array(total);
  alphaOut.fill(255);

  const queue = new Int32Array(total);
  let qHead = 0;
  let qTail = 0;

  const minBgDistSq = (idx: number): number => {
    const p = idx * 4;
    if (data[p + 3] < 24) return 0;
    const r = data[p];
    const g = data[p + 1];
    const b = data[p + 2];
    let best = Infinity;
    for (const c of bgPalette) {
      const d = colorDistSq(r, g, b, c.r, c.g, c.b);
      if (d < best) best = d;
    }
    return best;
  };

  const trySeed = (x: number, y: number) => {
    const idx = y * width + x;
    if (visited[idx]) return;
    const d = minBgDistSq(idx);
    if (d <= tolHardSq) {
      visited[idx] = 1;
      alphaOut[idx] = 0;
      queue[qTail++] = idx;
    }
  };

  for (let x = 0; x < width; x++) {
    trySeed(x, 0);
    trySeed(x, height - 1);
  }
  for (let y = 0; y < height; y++) {
    trySeed(0, y);
    trySeed(width - 1, y);
  }

  while (qHead < qTail) {
    const idx = queue[qHead++];
    const x = idx % width;
    const y = (idx - x) / width;
    const p = idx * 4;
    const r0 = data[p];
    const g0 = data[p + 1];
    const b0 = data[p + 2];

    const neighbors = [
      x > 0 ? idx - 1 : -1,
      x < width - 1 ? idx + 1 : -1,
      y > 0 ? idx - width : -1,
      y < height - 1 ? idx + width : -1,
    ];
    for (let k = 0; k < 4; k++) {
      const nIdx = neighbors[k];
      if (nIdx < 0 || visited[nIdx]) continue;
      const np = nIdx * 4;
      const nr = data[np];
      const ng = data[np + 1];
      const nb = data[np + 2];
      const dBg = minBgDistSq(nIdx);
      const dLoc = colorDistSq(r0, g0, b0, nr, ng, nb);

      if (dBg <= tolHardSq && dLoc <= localStepSq * 1.65) {
        visited[nIdx] = 1;
        alphaOut[nIdx] = 0;
        queue[qTail++] = nIdx;
      } else if (dBg <= tolSoftSq && dLoc <= localStepSq * 1.2) {
        // Soft anti-aliased transition fringe
        visited[nIdx] = 1;
        const t = (Math.sqrt(dBg) - tolHard) / Math.max(1, tolSoft - tolHard);
        alphaOut[nIdx] = Math.round(Math.max(0, Math.min(255, t * 255)));
      }
    }
  }

  // 4. Write mask grayscale RGB + full alpha (255 = white keep, 0 = black erase)
  const outImg = ctx.createImageData(width, height);
  const od = outImg.data;
  for (let i = 0; i < total; i++) {
    const v = alphaOut[i];
    const o = i * 4;
    od[o] = v;
    od[o + 1] = v;
    od[o + 2] = v;
    od[o + 3] = 255;
  }
  ctx.putImageData(outImg, 0, 0);
}

/**
 * Magic Wand erase tool: removes either connected similar colors (contiguous flood-fill)
 * or all matching pixels globally across the image inside the mask canvas.
 */
export function applyMagicWandErase(
  srcImageData: ImageData,
  maskCanvas: HTMLCanvasElement,
  seedX: number,
  seedY: number,
  tolerance = 30,
  contiguous = true
): void {
  const { width, height, data } = srcImageData;
  const ctx = maskCanvas.getContext('2d');
  if (!ctx) return;
  const sx = Math.max(0, Math.min(width - 1, Math.round(seedX)));
  const sy = Math.max(0, Math.min(height - 1, Math.round(seedY)));
  const seedIdx = (sy * width + sx) * 4;
  const tr = data[seedIdx];
  const tg = data[seedIdx + 1];
  const tb = data[seedIdx + 2];

  const tolSq = (tolerance * 1.35) ** 2;
  const maskImg = ctx.getImageData(0, 0, width, height);
  const md = maskImg.data;

  if (!contiguous) {
    const total = width * height;
    for (let i = 0; i < total; i++) {
      const p = i * 4;
      const d = colorDistSq(data[p], data[p + 1], data[p + 2], tr, tg, tb);
      if (d <= tolSq) {
        md[p] = 0;
        md[p + 1] = 0;
        md[p + 2] = 0;
        md[p + 3] = 255;
      }
    }
    ctx.putImageData(maskImg, 0, 0);
    return;
  }

  const total = width * height;
  const visited = new Uint8Array(total);
  const queue = new Int32Array(total);
  let qHead = 0;
  let qTail = 0;
  const start = sy * width + sx;
  visited[start] = 1;
  queue[qTail++] = start;

  while (qHead < qTail) {
    const idx = queue[qHead++];
    const p = idx * 4;
    md[p] = 0;
    md[p + 1] = 0;
    md[p + 2] = 0;
    md[p + 3] = 255;

    const x = idx % width;
    const y = (idx - x) / width;
    const neighbors = [
      x > 0 ? idx - 1 : -1,
      x < width - 1 ? idx + 1 : -1,
      y > 0 ? idx - width : -1,
      y < height - 1 ? idx + width : -1,
    ];
    for (let k = 0; k < 4; k++) {
      const nIdx = neighbors[k];
      if (nIdx < 0 || visited[nIdx]) continue;
      const np = nIdx * 4;
      if (colorDistSq(data[np], data[np + 1], data[np + 2], tr, tg, tb) <= tolSq) {
        visited[nIdx] = 1;
        queue[qTail++] = nIdx;
      }
    }
  }
  ctx.putImageData(maskImg, 0, 0);
}

/**
 * Fast separable erosion/dilation on a single-channel Uint8Array (edgeShift < 0 shrinks, > 0 expands).
 */
function morphShiftAlpha(
  alpha: Uint8Array<ArrayBuffer>,
  width: number,
  height: number,
  shift: number
): Uint8Array<ArrayBuffer> {
  const r = Math.min(10, Math.round(Math.abs(shift)));
  if (r <= 0) return alpha;
  const dilate = shift > 0;
  const tmp = new Uint8Array(new ArrayBuffer(width * height));
  const out = new Uint8Array(new ArrayBuffer(width * height));

  // Horizontal pass
  for (let y = 0; y < height; y++) {
    const row = y * width;
    for (let x = 0; x < width; x++) {
      let val = dilate ? 0 : 255;
      const x0 = Math.max(0, x - r);
      const x1 = Math.min(width - 1, x + r);
      for (let xx = x0; xx <= x1; xx++) {
        const v = alpha[row + xx];
        if (dilate ? v > val : v < val) val = v;
      }
      tmp[row + x] = val;
    }
  }
  // Vertical pass
  for (let y = 0; y < height; y++) {
    const y0 = Math.max(0, y - r);
    const y1 = Math.min(height - 1, y + r);
    for (let x = 0; x < width; x++) {
      let val = dilate ? 0 : 255;
      for (let yy = y0; yy <= y1; yy++) {
        const v = tmp[yy * width + x];
        if (dilate ? v > val : v < val) val = v;
      }
      out[y * width + x] = val;
    }
  }
  return out;
}

/**
 * Composites original image + refined mask canvas (applying edgeShift, feather, and invert)
 * onto an output canvas element.
 */
export function compositeCutoutToCanvas(
  outCanvas: HTMLCanvasElement,
  srcDrawable: CanvasImageSource,
  maskCanvas: HTMLCanvasElement,
  options: { feather: number; edgeShift: number; invert: boolean }
): void {
  const w = outCanvas.width;
  const h = outCanvas.height;
  const outCtx = outCanvas.getContext('2d');
  if (!outCtx) return;

  // Prepare refined alpha mask canvas at working resolution
  const mw = maskCanvas.width;
  const mh = maskCanvas.height;
  const workMask = document.createElement('canvas');
  workMask.width = mw;
  workMask.height = mh;
  const mCtx = workMask.getContext('2d');
  if (!mCtx) return;
  mCtx.drawImage(maskCanvas, 0, 0);

  const imgData = mCtx.getImageData(0, 0, mw, mh);
  const d = imgData.data;
  const total = mw * mh;
  let alpha: Uint8Array<ArrayBuffer> = new Uint8Array(new ArrayBuffer(total));
  for (let i = 0; i < total; i++) {
    // Use luminance / red channel of grayscale mask
    const v = d[i * 4];
    alpha[i] = options.invert ? 255 - v : v;
  }

  if (Math.abs(options.edgeShift) >= 0.5) {
    alpha = morphShiftAlpha(alpha, mw, mh, options.edgeShift);
  }

  for (let i = 0; i < total; i++) {
    const o = i * 4;
    d[o] = 255;
    d[o + 1] = 255;
    d[o + 2] = 255;
    d[o + 3] = alpha[i];
  }
  mCtx.putImageData(imgData, 0, 0);

  // Optional feather pass via native CanvasRenderingContext2D filter blur
  const finalMask = document.createElement('canvas');
  finalMask.width = w;
  finalMask.height = h;
  const fCtx = finalMask.getContext('2d');
  if (!fCtx) return;
  if (options.feather > 0.25) {
    fCtx.filter = `blur(${options.feather.toFixed(1)}px)`;
  }
  fCtx.drawImage(workMask, 0, 0, w, h);
  fCtx.filter = 'none';

  // Composite source image masked via destination-in
  outCtx.clearRect(0, 0, w, h);
  outCtx.globalCompositeOperation = 'source-over';
  outCtx.drawImage(srcDrawable, 0, 0, w, h);
  outCtx.globalCompositeOperation = 'destination-in';
  outCtx.drawImage(finalMask, 0, 0, w, h);
  outCtx.globalCompositeOperation = 'source-over';
}

/**
 * Generates a refined cutout data URL (or Canvas) cached per (src + maskConfig) for Konva rendering.
 */
const cutoutCache = new Map<string, HTMLCanvasElement>();

export function buildCutoutCacheKey(src: string, mask: CutoutMaskConfig): string {
  const mHash = mask.maskDataUrl.slice(-32) + ':' + mask.maskDataUrl.length;
  return `${src.slice(-24)}|${src.length}|${mHash}|${mask.feather}|${mask.edgeShift}|${mask.invert ? 1 : 0}`;
}

export async function renderRefinedCutoutCanvas(
  src: string,
  mask: CutoutMaskConfig
): Promise<HTMLCanvasElement> {
  const key = buildCutoutCacheKey(src, mask);
  const hit = cutoutCache.get(key);
  if (hit) return hit;

  const [srcImg, maskImg] = await Promise.all([
    loadImageElement(src),
    loadImageElement(mask.maskDataUrl),
  ]);

  const maxDim = 1600;
  const scale = Math.min(1, maxDim / Math.max(srcImg.naturalWidth, srcImg.naturalHeight, 1));
  const w = Math.max(1, Math.round(srcImg.naturalWidth * scale));
  const h = Math.max(1, Math.round(srcImg.naturalHeight * scale));

  const mCanvas = document.createElement('canvas');
  mCanvas.width = w;
  mCanvas.height = h;
  const mCtx = mCanvas.getContext('2d');
  if (mCtx) {
    mCtx.drawImage(maskImg, 0, 0, w, h);
  }

  const outCanvas = document.createElement('canvas');
  outCanvas.width = w;
  outCanvas.height = h;
  compositeCutoutToCanvas(outCanvas, srcImg, mCanvas, {
    feather: mask.feather,
    edgeShift: mask.edgeShift,
    invert: mask.invert,
  });

  if (cutoutCache.size > 16) {
    const firstKey = cutoutCache.keys().next().value;
    if (firstKey) cutoutCache.delete(firstKey);
  }
  cutoutCache.set(key, outCanvas);
  return outCanvas;
}
