import test from 'node:test';
import assert from 'node:assert/strict';
import {
  MAX_FILE_SIZE_BYTES,
  formatFileSize,
  getFileExtension,
  getOutputFilename,
  validateImageDimensions,
  validateImageFile,
} from './imageValidation';
import {
  MAX_ZOOM,
  MIN_ZOOM,
  applyAlphaMaskInPlace,
  clampSliderPercent,
  clampZoom,
  normalizeMaskToAlpha,
  resizeMaskBilinear,
  rgbaToNormalizedCHW,
  stepZoom,
} from './imageMath';

test('validateImageFile accepts supported image types and sizes', () => {
  assert.equal(
    validateImageFile({ name: 'photo.jpg', type: 'image/jpeg', size: 1024 }),
    null
  );
  assert.equal(
    validateImageFile({ name: 'photo.JPEG', type: 'image/jpeg', size: 500_000 }),
    null
  );
  assert.equal(
    validateImageFile({ name: 'cutout.png', type: 'image/png', size: MAX_FILE_SIZE_BYTES }),
    null
  );
  assert.equal(
    validateImageFile({ name: 'modern.webp', type: 'image/webp', size: 2048 }),
    null
  );
  assert.equal(
    validateImageFile({ name: 'no-mime.png', type: '', size: 2048 }),
    null
  );
});

test('validateImageFile rejects unsupported types, mislabelled files, empty files, and >20 MB', () => {
  assert.equal(
    validateImageFile({ name: 'notes.txt', type: 'text/plain', size: 100 }),
    'type'
  );
  assert.equal(
    validateImageFile({ name: 'vector.svg', type: 'image/svg+xml', size: 500 }),
    'type'
  );
  assert.equal(
    validateImageFile({ name: 'fake.png', type: 'text/plain', size: 500 }),
    'type'
  );
  assert.equal(
    validateImageFile({ name: 'empty.jpg', type: 'image/jpeg', size: 0 }),
    'decode'
  );
  assert.equal(
    validateImageFile({
      name: 'huge.png',
      type: 'image/png',
      size: MAX_FILE_SIZE_BYTES + 1,
    }),
    'size'
  );
});

test('validateImageDimensions enforces positive size and 40 MP ceiling', () => {
  assert.equal(validateImageDimensions(1920, 1080), null);
  assert.equal(validateImageDimensions(8000, 5000), null); // exactly 40 MP
  assert.equal(validateImageDimensions(8001, 5000), 'memory');
  assert.equal(validateImageDimensions(0, 100), 'decode');
  assert.equal(validateImageDimensions(Number.NaN, 100), 'decode');
});

test('formatFileSize and getFileExtension and getOutputFilename handle edge cases', () => {
  assert.equal(formatFileSize(0), '0 KB');
  assert.equal(formatFileSize(512), '512 B');
  assert.equal(formatFileSize(1536), '2 KB');
  assert.equal(formatFileSize(2.4 * 1024 * 1024), '2.4 MB');
  assert.equal(getFileExtension('studio.photo.WEBP'), 'webp');
  assert.equal(getFileExtension('README'), '');
  assert.equal(getOutputFilename('studio-headphones.jpg'), 'studio-headphones-no-bg.png');
  assert.equal(getOutputFilename('my photo (1).png'), 'my-photo-1-no-bg.png');
});

test('slider and zoom clamping behave predictably', () => {
  assert.equal(clampSliderPercent(-10), 0);
  assert.equal(clampSliderPercent(120), 100);
  assert.equal(clampSliderPercent(49.6), 50);
  assert.equal(clampSliderPercent(Number.NaN), 50);

  assert.equal(clampZoom(0.2), MIN_ZOOM);
  assert.equal(clampZoom(10), MAX_ZOOM);
  assert.equal(stepZoom(1, 'in'), 1.25);
  assert.equal(stepZoom(1.25, 'out'), 1);
  assert.equal(stepZoom(2.5, 'fit'), MIN_ZOOM);
});

test('normalizeMaskToAlpha scales raw floats into 0..255', () => {
  const normalized = normalizeMaskToAlpha(new Float32Array([-2, 0, 2]));
  assert.deepEqual(Array.from(normalized), [0, 128, 255]);

  const flatHigh = normalizeMaskToAlpha(new Float32Array([1, 1, 1]));
  assert.deepEqual(Array.from(flatHigh), [255, 255, 255]);

  const flatLow = normalizeMaskToAlpha(new Float32Array([0, 0, 0]));
  assert.deepEqual(Array.from(flatLow), [0, 0, 0]);
});

test('resizeMaskBilinear preserves corners and interpolates smoothly', () => {
  const src = new Uint8ClampedArray([0, 255, 0, 255]); // 2x2 horizontal gradient
  const dst = resizeMaskBilinear(src, 2, 2, 3, 2);
  assert.deepEqual(Array.from(dst), [0, 128, 255, 0, 128, 255]);
});

test('applyAlphaMaskInPlace multiplies alpha without altering RGB', () => {
  const rgba = new Uint8ClampedArray([100, 150, 200, 255, 50, 60, 70, 128]);
  const mask = new Uint8ClampedArray([0, 255]);
  applyAlphaMaskInPlace(rgba, mask);
  assert.deepEqual(Array.from(rgba), [100, 150, 200, 0, 50, 60, 70, 128]);
});

test('rgbaToNormalizedCHW packs planes in [-0.5, 0.5]', () => {
  const rgba = new Uint8ClampedArray([
    0, 255, 127.5, 255, // pixel 0
    255, 0, 127.5, 255, // pixel 1
    255, 255, 0, 255, // pixel 2
    0, 0, 255, 255, // pixel 3
  ]);
  const chw = rgbaToNormalizedCHW(rgba, 2);
  assert.equal(chw.length, 12);
  assert.ok(Math.abs(chw[0] - -0.5) < 1e-6); // R pixel 0
  assert.ok(Math.abs(chw[1] - 0.5) < 1e-6); // R pixel 1
  assert.ok(Math.abs(chw[4] - 0.5) < 1e-6); // G pixel 0
  assert.ok(Math.abs(chw[11] - 0.5) < 1e-6); // B pixel 3
});
