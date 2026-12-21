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

/**
 * Convert raw model output logits/probabilities into a normalized 0..255 alpha mask.
 */
export function normalizeMaskToAlpha(raw: Float32Array): Uint8ClampedArray {
  const out = new Uint8ClampedArray(raw.length);
  if (raw.length === 0) return out;

  let min = Infinity;
  let max = -Infinity;
  for (let i = 0; i < raw.length; i++) {
    const v = raw[i];
    if (v < min) min = v;
    if (v > max) max = v;
  }

  const range = max - min;
  if (!Number.isFinite(range) || range < 1e-6) {
    const fallback = max > 0.5 ? 255 : 0;
    out.fill(fallback);
    return out;
  }

  for (let i = 0; i < raw.length; i++) {
    const normalized = (raw[i] - min) / range;
    out[i] = Math.round(Math.max(0, Math.min(1, normalized)) * 255);
  }
  return out;
}

/**
 * Bilinearly resize a single-channel alpha mask (Uint8ClampedArray) from
 * (srcW x srcH) to (dstW x dstH).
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

  for (let y = 0; y < dstH; y++) {
    const sy = y * scaleY;
    const y0 = Math.floor(sy);
    const y1 = Math.min(srcH - 1, y0 + 1);
    const dy = sy - y0;
    const row0 = y0 * srcW;
    const row1 = y1 * srcW;
    const dstRow = y * dstW;

    for (let x = 0; x < dstW; x++) {
      const sx = x * scaleX;
      const x0 = Math.floor(sx);
      const x1 = Math.min(srcW - 1, x0 + 1);
      const dx = sx - x0;

      const top = src[row0 + x0] * (1 - dx) + src[row0 + x1] * dx;
      const bottom = src[row1 + x0] * (1 - dx) + src[row1 + x1] * dx;
      dst[dstRow + x] = Math.round(top * (1 - dy) + bottom * dy);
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
  for (let i = 0; i < planeSize; i++) {
    const base = i * 4;
    chw[i] = rgba[base] / 255 - 0.5;
    chw[planeSize + i] = rgba[base + 1] / 255 - 0.5;
    chw[2 * planeSize + i] = rgba[base + 2] / 255 - 0.5;
  }
  return chw;
}
