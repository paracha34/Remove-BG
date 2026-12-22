import {
  applyCleanCutoutInPlace,
  computeLetterboxRect,
  cropMaskRegion,
  refineAlphaMaskInPlace,
  removeSmallIslandsInPlace,
  resizeMaskBilinear,
} from './imageMath';

/**
 * Scale the predicted alpha mask back to the original image dimensions (un-letterboxing
 * non-square images), remove floating background islands/haze/halos, and export a
 * crisp transparent PNG Blob.
 */
export async function exportTransparentPng(
  bitmap: ImageBitmap,
  mask: Uint8ClampedArray,
  maskWidth: number,
  maskHeight: number
): Promise<Blob> {
  const width = bitmap.width;
  const height = bitmap.height;

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) {
    throw new Error('Canvas 2D context unavailable');
  }

  ctx.drawImage(bitmap, 0, 0, width, height);
  const imageData = ctx.getImageData(0, 0, width, height);

  // Clean up haze and floating disconnected islands on the unpadded mask first
  // so BFS stays ultra-fast even on 4K photos.
  let workingMask: Uint8ClampedArray;
  let workingW: number;
  let workingH: number;

  if (maskWidth === maskHeight && width !== height) {
    const rect = computeLetterboxRect(width, height, maskWidth);
    workingMask = cropMaskRegion(mask, maskWidth, maskHeight, rect);
    workingW = Math.max(1, Math.min(maskWidth, Math.round(rect.drawWidth)));
    workingH = Math.max(1, Math.min(maskHeight, Math.round(rect.drawHeight)));
  } else {
    workingMask = new Uint8ClampedArray(mask);
    workingW = maskWidth;
    workingH = maskHeight;
  }

  refineAlphaMaskInPlace(workingMask, workingW, workingH);
  removeSmallIslandsInPlace(workingMask, workingW, workingH);

  const scaledMask =
    workingW === width && workingH === height
      ? workingMask
      : resizeMaskBilinear(workingMask, workingW, workingH, width, height);

  applyCleanCutoutInPlace(imageData.data, scaledMask, width, height);
  ctx.putImageData(imageData, 0, 0);

  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (result) => {
        if (result) {
          resolve(result);
        } else {
          reject(new Error('Failed to encode PNG'));
        }
      },
      'image/png'
    );
  });

  // Free backing buffer immediately
  canvas.width = 0;
  canvas.height = 0;

  return blob;
}
