import { applyAlphaMaskInPlace, resizeMaskBilinear } from './imageMath';

/**
 * Scale the predicted alpha mask back to the original image dimensions,
 * apply it as the alpha channel, and export a transparent PNG Blob.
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

  const scaledMask =
    maskWidth === width && maskHeight === height
      ? mask
      : resizeMaskBilinear(mask, maskWidth, maskHeight, width, height);

  applyAlphaMaskInPlace(imageData.data, scaledMask);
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
