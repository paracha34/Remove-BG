import { MODEL_INPUT_SIZE, validateImageDimensions } from './imageValidation';
import { computeLetterboxRect, rgbaToNormalizedCHW } from './imageMath';
import type { ErrorCode } from '../types';

export interface DecodedImage {
  bitmap: ImageBitmap;
  width: number;
  height: number;
}

/**
 * Decode a user image File respecting EXIF orientation, and verify dimensions
 * against the 40 MP memory ceiling.
 */
export async function decodeImageFile(
  file: File
): Promise<{ data?: DecodedImage; error?: ErrorCode }> {
  try {
    let bitmap: ImageBitmap;
    try {
      bitmap = await createImageBitmap(file, {
        imageOrientation: 'from-image',
      });
    } catch {
      bitmap = await createImageBitmap(file);
    }

    const dimError = validateImageDimensions(bitmap.width, bitmap.height);
    if (dimError) {
      bitmap.close();
      return { error: dimError };
    }

    return {
      data: {
        bitmap,
        width: bitmap.width,
        height: bitmap.height,
      },
    };
  } catch (err) {
    const message = err instanceof Error ? err.message.toLowerCase() : '';
    if (message.includes('memory') || message.includes('allocation')) {
      return { error: 'memory' };
    }
    return { error: 'decode' };
  }
}

/**
 * Draw an ImageBitmap into a 1024x1024 canvas preserving natural aspect ratio
 * (letterboxed on neutral white so transparent PNGs never turn pure black) and
 * pack normalized RGB CHW float32 data for ONNX model inference.
 */
export function prepareModelInput(
  bitmap: ImageBitmap,
  size: number = MODEL_INPUT_SIZE
): Float32Array {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) {
    throw new Error('Canvas 2D context unavailable');
  }

  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, size, size);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'medium';

  const rect = computeLetterboxRect(bitmap.width, bitmap.height, size);
  ctx.drawImage(bitmap, rect.dx, rect.dy, rect.drawWidth, rect.drawHeight);

  const imageData = ctx.getImageData(0, 0, size, size);
  const chw = rgbaToNormalizedCHW(imageData.data, size);
  // Release temporary canvas backing buffer
  canvas.width = 0;
  canvas.height = 0;
  return chw;
}
