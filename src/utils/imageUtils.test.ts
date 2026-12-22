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
  applyCleanCutoutInPlace,
  clampSliderPercent,
  clampZoom,
  computeLetterboxRect,
  cropMaskRegion,
  normalizeMaskToAlpha,
  refineAlphaMaskInPlace,
  removeSmallIslandsInPlace,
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

test('refineAlphaMaskInPlace snaps haze to 0, solid subject to 255, and clears isolated specks', () => {
  // 3x3 mask with faint background haze, one isolated speck at center, and solid pixels
  const hazeAndSolid = new Uint8ClampedArray([
    10, 20, 32,
    25, 80, 0,
    224, 240, 255,
  ]);
  refineAlphaMaskInPlace(hazeAndSolid, 3, 3, { removeSpecks: false });
  assert.equal(hazeAndSolid[0], 0);
  assert.equal(hazeAndSolid[1], 0);
  assert.equal(hazeAndSolid[2], 0);
  assert.ok(hazeAndSolid[4] > 0 && hazeAndSolid[4] < 255);
  assert.equal(hazeAndSolid[6], 255);
  assert.equal(hazeAndSolid[7], 255);
  assert.equal(hazeAndSolid[8], 255);

  const speckMask = new Uint8ClampedArray([
    0, 0, 0,
    0, 80, 0,
    0, 0, 0,
  ]);
  refineAlphaMaskInPlace(speckMask, 3, 3);
  assert.equal(speckMask[4], 0);
});

test('applyCleanCutoutInPlace clears transparent RGB and decontaminates soft edges', () => {
  // 3x3 image: center soft-edge pixel with white halo next to solid red foreground pixels
  const rgba = new Uint8ClampedArray([
    200, 0, 0, 255,   200, 0, 0, 255,   200, 0, 0, 255,
    255, 255, 255, 255, 255, 255, 255, 255, 255, 255, 255, 255,
    123, 234, 45, 255,  123, 234, 45, 255,  123, 234, 45, 255,
  ]);
  const mask = new Uint8ClampedArray([
    255, 255, 255,
    0, 128, 0,
    0, 0, 0,
  ]);
  applyCleanCutoutInPlace(rgba, mask, 3, 3);

  // Fully transparent pixel RGB must be zeroed out
  assert.deepEqual(Array.from(rgba.slice(24, 28)), [0, 0, 0, 0]);
  // Soft-edge center pixel should pull closer to solid red neighbor (G and B drop below 255)
  const centerIdx = 4 * 4;
  assert.equal(rgba[centerIdx + 3], 128);
  assert.ok(rgba[centerIdx + 1] < 200);
  assert.ok(rgba[centerIdx + 2] < 200);
  assert.equal(rgba[centerIdx], 232);
});

test('computeLetterboxRect and cropMaskRegion preserve aspect ratio for non-square photos', () => {
  const wide = computeLetterboxRect(1920, 1080, 1024);
  assert.equal(wide.drawWidth, 1024);
  assert.equal(wide.drawHeight, 576);
  assert.equal(wide.dx, 0);
  assert.equal(wide.dy, 224);

  const tall = computeLetterboxRect(1080, 1920, 1024);
  assert.equal(tall.drawWidth, 576);
  assert.equal(tall.drawHeight, 1024);
  assert.equal(tall.dx, 224);
  assert.equal(tall.dy, 0);

  const src = new Uint8ClampedArray([
    0, 0, 0, 0,
    10, 20, 30, 40,
    50, 60, 70, 80,
    0, 0, 0, 0,
  ]);
  const cropped = cropMaskRegion(src, 4, 4, { dx: 0, dy: 1, drawWidth: 4, drawHeight: 2 });
  assert.deepEqual(Array.from(cropped), [10, 20, 30, 40, 50, 60, 70, 80]);
});

test('removeSmallIslandsInPlace removes detached dust blobs while keeping main subjects', () => {
  const w = 10;
  const h = 10;
  const mask = new Uint8ClampedArray(w * h);
  // Main subject: 5x5 solid square (area = 25)
  for (let y = 1; y <= 5; y++) {
    for (let x = 1; x <= 5; x++) mask[y * w + x] = 255;
  }
  // Tiny floating blob: 2 pixels (area = 2) -> should be removed with minAreaFloor=4
  mask[8 * w + 8] = 255;
  mask[8 * w + 9] = 255;

  removeSmallIslandsInPlace(mask, w, h, 0.05, 4);
  assert.equal(mask[3 * w + 3], 255);
  assert.equal(mask[8 * w + 8], 0);
  assert.equal(mask[8 * w + 9], 0);
});

test('normalizeMaskToAlpha ignores NaN and single-pixel outlier spikes on large masks', () => {
  const raw = new Float32Array(2048);
  // First half background ~0.0, second half foreground ~1.0, plus crazy outlier spikes
  for (let i = 0; i < 1024; i++) raw[i] = 0.02;
  for (let i = 1024; i < 2048; i++) raw[i] = 0.98;
  raw[0] = -100;
  raw[10] = Number.NaN;
  raw[2047] = 100;

  const alpha = normalizeMaskToAlpha(raw);
  assert.equal(alpha[10], 0); // NaN safe
  assert.ok(alpha[500] < 20); // background stays dark (0), not washed to gray
  assert.ok(alpha[1500] > 235); // foreground stays bright (255), not washed to gray
});


