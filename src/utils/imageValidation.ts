import type { ErrorCode } from '../types';

export const MAX_FILE_SIZE_BYTES = 100 * 1024 * 1024; // 100 MB upload ceiling
export const MAX_MEGAPIXELS = 40; // 40 MP limit for mobile/browser memory safety
export const MODEL_INPUT_SIZE = 1024;

const ALLOWED_MIME_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/avif', 'image/gif', 'image/bmp']);
const ALLOWED_EXTENSIONS = new Set(['jpg', 'jpeg', 'png', 'webp', 'avif', 'gif', 'bmp']);

export interface ErrorDetails {
  title: string;
  nextStep: string;
  actionLabel: string;
}

export const ERROR_MESSAGES: Record<ErrorCode, ErrorDetails> = {
  type: {
    title: "This image format isn't supported by this browser. Try JPG, PNG, WebP, AVIF, GIF or BMP.",
    nextStep: 'Try exporting the image as JPG, PNG, WebP or AVIF, then select it again.',
    actionLabel: 'Try another image',
  },
  size: {
    title: 'This image is over 100 MB. Choose a smaller file.',
    nextStep: 'Resize or compress the photo below 100 MB before opening it.',
    actionLabel: 'Try another image',
  },
  decode: {
    title: "This image couldn't be opened. Try another image.",
    nextStep: 'The file may be damaged or incomplete. Export a fresh copy and try again.',
    actionLabel: 'Try another image',
  },
  model: {
    title: "The AI model didn't load. Check your connection and try again.",
    nextStep: 'Once downloaded, the model stays cached in your browser for offline use.',
    actionLabel: 'Try another image',
  },
  memory: {
    title: 'Your device ran out of memory. Try a smaller image.',
    nextStep: 'Close other heavy browser tabs or use a lower-resolution copy of the image.',
    actionLabel: 'Try another image',
  },
};

export function getFileExtension(filename: string): string {
  const trimmed = filename.trim().toLowerCase();
  const lastDot = trimmed.lastIndexOf('.');
  if (lastDot === -1 || lastDot === trimmed.length - 1) {
    return '';
  }
  return trimmed.slice(lastDot + 1);
}

export function validateImageFile(file: {
  name: string;
  type: string;
  size: number;
}): ErrorCode | null {
  const mime = file.type.trim().toLowerCase();
  const ext = getFileExtension(file.name);

  const mimeAllowed = ALLOWED_MIME_TYPES.has(mime);
  const extAllowed = ALLOWED_EXTENSIONS.has(ext);

  if (!mimeAllowed && !extAllowed) {
    return 'type';
  }

  // Reject non-image MIME types even when the filename has an image extension.
  if (mime !== '' && !mimeAllowed) {
    return 'type';
  }

  if (file.size <= 0) {
    return 'decode';
  }

  if (file.size > MAX_FILE_SIZE_BYTES) {
    return 'size';
  }

  return null;
}

export function validateImageDimensions(
  width: number,
  height: number
): ErrorCode | null {
  if (!Number.isFinite(width) || !Number.isFinite(height) || width <= 0 || height <= 0) {
    return 'decode';
  }
  const megapixels = (width * height) / 1_000_000;
  if (megapixels > MAX_MEGAPIXELS) {
    return 'memory';
  }
  return null;
}

export function formatFileSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) {
    return '0 KB';
  }
  if (bytes < 1024) {
    return `${Math.round(bytes)} B`;
  }
  if (bytes < 1024 * 1024) {
    return `${Math.round(bytes / 1024)} KB`;
  }
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function getOutputFilename(originalName: string): string {
  const trimmed = originalName.trim();
  const lastDot = trimmed.lastIndexOf('.');
  const base = lastDot > 0 ? trimmed.slice(0, lastDot) : trimmed || 'image';
  const safeBase = base.replace(/[^a-zA-Z0-9._-]+/g, '-').replace(/^-+|-+$/g, '') || 'image';
  return `${safeBase}-no-bg.png`;
}
