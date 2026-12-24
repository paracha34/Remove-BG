export const MIN_ZOOM = 1;
export const MAX_ZOOM = 3;
export const ZOOM_STEP = 0.25;

export function clampSliderPercent(value: number): number {
  if (!Number.isFinite(value)) return 50;
  return Math.max(0, Math.min(100, Math.round(value)));
}

export function clampZoom(value: number): number {
  if (!Number.isFinite(value)) return MIN_ZOOM;
  const clamped = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, value));
  return Math.round(clamped * 100) / 100;
}

export function stepZoom(current: number, direction: 'in' | 'out' | 'fit'): number {
  if (direction === 'fit') return MIN_ZOOM;
  const delta = direction === 'in' ? ZOOM_STEP : -ZOOM_STEP;
  return clampZoom(current + delta);
}

export interface LetterboxRect {
  dx: number;
  dy: number;
  drawWidth: number;
  drawHeight: number;
}

/**
 * Compute an aspect-preserving destination rect inside a square canvas of `targetSize`.
 * Keeps wide/tall photos unstretched for accurate AI segmentation.
 */
export function computeLetterboxRect(
  srcWidth: number,
  srcHeight: number,
  targetSize: number
): LetterboxRect {
  if (srcWidth <= 0 || srcHeight <= 0 || targetSize <= 0) {
    return { dx: 0, dy: 0, drawWidth: targetSize, drawHeight: targetSize };
  }
  const scale = Math.min(targetSize / srcWidth, targetSize / srcHeight);
  const drawWidth = Math.max(1, Math.round(srcWidth * scale));
  const drawHeight = Math.max(1, Math.round(srcHeight * scale));
  const dx = Math.floor((targetSize - drawWidth) / 2);
  const dy = Math.floor((targetSize - drawHeight) / 2);
  return { dx, dy, drawWidth, drawHeight };
}

/**
 * Crop a rectangular region out of a single-channel mask (srcW x srcH).
 */
export function cropMaskRegion(
  mask: Uint8ClampedArray,
  srcWidth: number,
  srcHeight: number,
  rect: LetterboxRect
): Uint8ClampedArray {
  const x0 = Math.max(0, Math.min(srcWidth - 1, Math.floor(rect.dx)));
  const y0 = Math.max(0, Math.min(srcHeight - 1, Math.floor(rect.dy)));
  const w = Math.max(1, Math.min(srcWidth - x0, Math.round(rect.drawWidth)));
  const h = Math.max(1, Math.min(srcHeight - y0, Math.round(rect.drawHeight)));

  if (x0 === 0 && y0 === 0 && w === srcWidth && h === srcHeight) {
    return new Uint8ClampedArray(mask);
  }

  const out = new Uint8ClampedArray(w * h);
  for (let y = 0; y < h; y++) {
    const srcStart = (y0 + y) * srcWidth + x0;
    out.set(mask.subarray(srcStart, srcStart + w), y * w);
  }
  return out;
}

/**
 * Convert raw model output logits/probabilities into a normalized 0..255 alpha mask.
 * Guards against non-finite values and single-pixel outlier spikes on full-size masks.
 */
export function normalizeMaskToAlpha(raw: Float32Array): Uint8ClampedArray {
  const out = new Uint8ClampedArray(raw.length);
  if (raw.length === 0) return out;

  let min = Infinity;
  let max = -Infinity;
  let validCount = 0;
  for (let i = 0; i < raw.length; i++) {
    const v = raw[i];
    if (!Number.isFinite(v)) continue;
    validCount += 1;
    if (v < min) min = v;
    if (v > max) max = v;
  }

  if (validCount === 0) return out;

  const fullRange = max - min;
  if (!Number.isFinite(fullRange) || fullRange < 1e-6) {
    const fallback = max > 0.5 ? 255 : 0;
    out.fill(fallback);
    return out;
  }

  // On large inference masks, use exact strided 0.2% / 99.8% quantiles so extreme
  // quantized outlier spikes cannot compress the dynamic range into gray haze.
  let lowBound = min;
  let highBound = max;
  if (raw.length >= 1024 && fullRange > 1e-4) {
    const sampleTarget = Math.min(validCount, 4096);
    const step = Math.max(1, Math.floor(raw.length / sampleTarget));
    const samples: number[] = [];
    for (let i = 0; i < raw.length; i += step) {
      const v = raw[i];
      if (Number.isFinite(v)) samples.push(v);
    }
    if (samples.length >= 32) {
      samples.sort((a, b) => a - b);
      const qLow = samples[Math.floor((samples.length - 1) * 0.002)];
      const qHigh = samples[Math.ceil((samples.length - 1) * 0.998)];
      if (Number.isFinite(qLow) && Number.isFinite(qHigh) && qHigh - qLow > 1e-4) {
        lowBound = qLow;
        highBound = qHigh;
      }
    }
  }

  const range = Math.max(1e-6, highBound - lowBound);
  for (let i = 0; i < raw.length; i++) {
    const v = raw[i];
    if (!Number.isFinite(v)) {
      out[i] = 0;
      continue;
    }
    const normalized = (v - lowBound) / range;
    out[i] = Math.round(Math.max(0, Math.min(1, normalized)) * 255);
  }
  return out;
}

/**
 * Remove tiny disconnected background islands (floating pebbles, dust blobs, stray
 * slivers) using iterative 4-connected BFS flood fill. Keeps all real foreground
 * subjects (including multi-object scenes like bottles + lemons).
 */
export function removeSmallIslandsInPlace(
  mask: Uint8ClampedArray,
  width: number,
  height: number,
  minAreaFraction: number = 0.004,
  minAreaFloor: number = 18
): Uint8ClampedArray {
  const total = width * height;
  if (width < 3 || height < 3 || mask.length < total) return mask;

  // Label array stores component id (1-based) so we never allocate per-component index arrays
  const labels = new Int32Array(total);
  const queue = new Int32Array(total);
  const areas: number[] = [0]; // index 0 unused
  let nextLabel = 1;
  let maxArea = 0;

  for (let y0 = 0; y0 < height; y0++) {
    const rowOffset = y0 * width;
    for (let x0 = 0; x0 < width; x0++) {
      const start = rowOffset + x0;
      if (labels[start] !== 0 || mask[start] < 100) continue;

      const label = nextLabel++;
      let head = 0;
      let tail = 0;
      queue[tail++] = start;
      labels[start] = label;

      while (head < tail) {
        const curr = queue[head++];
        const x = curr % width;
        const y = (curr - x) / width;

        if (x > 0) {
          const n = curr - 1;
          if (labels[n] === 0 && mask[n] >= 100) {
            labels[n] = label;
            queue[tail++] = n;
          }
        }
        if (x + 1 < width) {
          const n = curr + 1;
          if (labels[n] === 0 && mask[n] >= 100) {
            labels[n] = label;
            queue[tail++] = n;
          }
        }
        if (y > 0) {
          const n = curr - width;
          if (labels[n] === 0 && mask[n] >= 100) {
            labels[n] = label;
            queue[tail++] = n;
          }
        }
        if (y + 1 < height) {
          const n = curr + width;
          if (labels[n] === 0 && mask[n] >= 100) {
            labels[n] = label;
            queue[tail++] = n;
          }
        }
      }

      areas.push(tail);
      if (tail > maxArea) maxArea = tail;
    }
  }

  if (nextLabel <= 2) return mask;

  const threshold = Math.max(minAreaFloor, Math.round(maxArea * minAreaFraction));
  const drop = new Uint8Array(nextLabel);
  let hasDrop = false;
  for (let label = 1; label < nextLabel; label++) {
    if (areas[label] < threshold) {
      drop[label] = 1;
      hasDrop = true;
    }
  }
  if (!hasDrop) return mask;

  for (let i = 0; i < total; i++) {
    const label = labels[i];
    if (label !== 0 && drop[label]) {
      mask[i] = 0;
    }
  }
  return mask;
}

/**
 * Bilinearly resize a single-channel alpha mask (Uint8ClampedArray) from
 * (srcW x srcH) to (dstW x dstH) using precomputed column lookup tables.
 */
export function resizeMaskBilinear(
  src: Uint8ClampedArray,
  srcW: number,
  srcH: number,
  dstW: number,
  dstH: number
): Uint8ClampedArray {
  const dst = new Uint8ClampedArray(dstW * dstH);
  if (srcW <= 0 || srcH <= 0 || dstW <= 0 || dstH <= 0) return dst;

  const scaleX = srcW > 1 && dstW > 1 ? (srcW - 1) / (dstW - 1) : 0;
  const scaleY = srcH > 1 && dstH > 1 ? (srcH - 1) / (dstH - 1) : 0;

  // Precompute horizontal interpolation tables once instead of per pixel
  const x0Table = new Int32Array(dstW);
  const x1Table = new Int32Array(dstW);
  const dxTable = new Float32Array(dstW);
  for (let x = 0; x < dstW; x++) {
    const sx = x * scaleX;
    const x0 = sx | 0;
    x0Table[x] = x0;
    x1Table[x] = x0 + 1 < srcW ? x0 + 1 : srcW - 1;
    dxTable[x] = sx - x0;
  }

  for (let y = 0; y < dstH; y++) {
    const sy = y * scaleY;
    const y0 = sy | 0;
    const y1 = y0 + 1 < srcH ? y0 + 1 : srcH - 1;
    const dy = sy - y0;
    const invDy = 1 - dy;
    const row0 = y0 * srcW;
    const row1 = y1 * srcW;
    const dstRow = y * dstW;

    for (let x = 0; x < dstW; x++) {
      const x0 = x0Table[x];
      const x1 = x1Table[x];
      const dx = dxTable[x];
      const invDx = 1 - dx;

      const top = src[row0 + x0] * invDx + src[row0 + x1] * dx;
      const bottom = src[row1 + x0] * invDx + src[row1 + x1] * dx;
      dst[dstRow + x] = (top * invDy + bottom * dy + 0.5) | 0;
    }
  }

  return dst;
}

/**
 * Apply an alpha mask (matching width x height) to RGBA image pixel data in place.
 * Preserves existing transparency by multiplying existing alpha by mask alpha.
 */
export function applyAlphaMaskInPlace(
  rgba: Uint8ClampedArray,
  mask: Uint8ClampedArray
): Uint8ClampedArray {
  const pixelCount = Math.min(mask.length, Math.floor(rgba.length / 4));
  for (let i = 0; i < pixelCount; i++) {
    const alphaIndex = i * 4 + 3;
    const combined = (rgba[alphaIndex] * mask[i]) / 255;
    rgba[alphaIndex] = Math.round(combined);
  }
  return rgba;
}

export interface RefineMaskOptions {
  lowCutoff?: number;
  highCutoff?: number;
  removeSpecks?: boolean;
}

/**
 * Refine a 0..255 alpha mask to eliminate faint residual background haze,
 * solidify interior subject pixels, remove isolated low-alpha dust specks,
 * and keep smooth anti-aliased edges along hair, fur, and curves.
 */
export function refineAlphaMaskInPlace(
  mask: Uint8ClampedArray,
  width: number,
  height: number,
  options: RefineMaskOptions = {}
): Uint8ClampedArray {
  const low = options.lowCutoff ?? 36;
  const high = options.highCutoff ?? 220;
  const removeSpecks = options.removeSpecks ?? true;
  const span = Math.max(1, high - low);

  // Precompute 256-entry smoothstep LUT for instant mapping
  const lut = new Uint8Array(256);
  for (let v = 0; v < 256; v++) {
    if (v <= low) {
      lut[v] = 0;
    } else if (v >= high) {
      lut[v] = 255;
    } else {
      const t = (v - low) / span;
      lut[v] = Math.round(t * t * (3 - 2 * t) * 255);
    }
  }

  for (let i = 0; i < mask.length; i++) {
    mask[i] = lut[mask[i]];
  }

  if (removeSpecks && width >= 3 && height >= 3) {
    const copy = new Uint8ClampedArray(mask);
    for (let y = 1; y < height - 1; y++) {
      const row = y * width;
      for (let x = 1; x < width - 1; x++) {
        const idx = row + x;
        const a = copy[idx];
        if (a === 0 || a >= 180) continue;

        let strongNeighbors = 0;
        const top = idx - width;
        const bot = idx + width;
        if (copy[top - 1] >= 60) strongNeighbors += 1;
        if (copy[top] >= 60) strongNeighbors += 1;
        if (strongNeighbors < 2 && copy[top + 1] >= 60) strongNeighbors += 1;
        if (strongNeighbors < 2 && copy[idx - 1] >= 60) strongNeighbors += 1;
        if (strongNeighbors < 2 && copy[idx + 1] >= 60) strongNeighbors += 1;
        if (strongNeighbors < 2 && copy[bot - 1] >= 60) strongNeighbors += 1;
        if (strongNeighbors < 2 && copy[bot] >= 60) strongNeighbors += 1;
        if (strongNeighbors < 2 && copy[bot + 1] >= 60) strongNeighbors += 1;

        if (strongNeighbors < 2) {
          mask[idx] = 0;
        }
      }
    }
  }

  return mask;
}

/**
 * Apply a refined alpha mask to RGBA data, clear RGB values of fully transparent
 * pixels so no background ghosting bleeds through, and gently decontaminate
 * semi-transparent border pixels toward nearby solid foreground colors to
 * suppress light/dark edge halos.
 *
 * Pass 2 only mutates pixels with (0 < a < 235) and only reads solid pixels
 * (a >= 235), so no full-frame RGBA clone is required.
 */
export function applyCleanCutoutInPlace(
  rgba: Uint8ClampedArray,
  mask: Uint8ClampedArray,
  width: number,
  height: number
): Uint8ClampedArray {
  const pixelCount = Math.min(mask.length, Math.floor(rgba.length / 4));
  const inv255 = 1 / 255;
  for (let i = 0; i < pixelCount; i++) {
    const base = i * 4;
    const combined = (rgba[base + 3] * mask[i] * inv255 + 0.5) | 0;
    rgba[base + 3] = combined;
    if (combined === 0) {
      rgba[base] = 0;
      rgba[base + 1] = 0;
      rgba[base + 2] = 0;
    }
  }

  if (width >= 3 && height >= 3) {
    const rowStride = width * 4;
    for (let y = 1; y < height - 1; y++) {
      const row = y * rowStride;
      for (let x = 1; x < width - 1; x++) {
        const base = row + x * 4;
        const a = rgba[base + 3];
        if (a === 0 || a >= 235) continue;

        let rSum = 0;
        let gSum = 0;
        let bSum = 0;
        let count = 0;

        for (let dy = -1; dy <= 1; dy++) {
          const nRow = base + dy * rowStride;
          for (let dx = -1; dx <= 1; dx++) {
            if (dx === 0 && dy === 0) continue;
            const nBase = nRow + dx * 4;
            if (rgba[nBase + 3] >= 235) {
              rSum += rgba[nBase];
              gSum += rgba[nBase + 1];
              bSum += rgba[nBase + 2];
              count += 1;
            }
          }
        }

        if (count > 0) {
          const blend = 1 - a * inv255;
          const weight = Math.min(0.7, blend * 0.85);
          const invWeight = 1 - weight;
          const invCount = weight / count;
          rgba[base] = (rgba[base] * invWeight + rSum * invCount + 0.5) | 0;
          rgba[base + 1] = (rgba[base + 1] * invWeight + gSum * invCount + 0.5) | 0;
          rgba[base + 2] = (rgba[base + 2] * invWeight + bSum * invCount + 0.5) | 0;
        }
      }
    }
  }

  return rgba;
}

/**
 * Pack RGBA Uint8ClampedArray (size x size) into a CHW normalized Float32Array
 * matching RMBG-1.4 preprocessing: (pixel / 255) - 0.5.
 */
export function rgbaToNormalizedCHW(
  rgba: Uint8ClampedArray,
  size: number
): Float32Array {
  const planeSize = size * size;
  const chw = new Float32Array(3 * planeSize);
  const plane1 = planeSize;
  const plane2 = planeSize * 2;
  const inv255 = 1 / 255;
  for (let i = 0; i < planeSize; i++) {
    const base = i * 4;
    chw[i] = rgba[base] * inv255 - 0.5;
    chw[plane1 + i] = rgba[base + 1] * inv255 - 0.5;
    chw[plane2 + i] = rgba[base + 2] * inv255 - 0.5;
  }
  return chw;
}
