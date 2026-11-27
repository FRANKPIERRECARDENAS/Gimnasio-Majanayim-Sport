import test from 'node:test';
import assert from 'node:assert/strict';
import {
  clampCropOffset,
  computeSourceCropRect,
  computeSquareCropBounds,
} from './imageCrop';

test('computeSquareCropBounds covers frame for landscape image', () => {
  const bounds = computeSquareCropBounds(1200, 600, 280, 1);
  assert.equal(bounds.dispH, 280);
  assert.equal(bounds.dispW, 560);
  assert.equal(bounds.maxOffsetY, 0);
  assert.equal(bounds.maxOffsetX, 140);
});

test('clampCropOffset keeps pan inside image edges', () => {
  const bounds = computeSquareCropBounds(1200, 600, 280, 1);
  const clamped = clampCropOffset(500, -50, bounds);
  assert.deepEqual(clamped, { x: 140, y: 0 });
});

test('computeSourceCropRect produces centered 1:1 square on landscape photo', () => {
  const rect = computeSourceCropRect(1200, 600, 280, 1, 0, 0);
  assert.equal(Math.round(rect.sx), 300);
  assert.equal(Math.round(rect.sy), 0);
  assert.equal(Math.round(rect.sw), 600);
  assert.equal(Math.round(rect.sh), 600);
});

test('computeSourceCropRect responds to zoom and offset on portrait photo', () => {
  const rect = computeSourceCropRect(600, 1200, 280, 2, 0, 0);
  assert.equal(Math.round(rect.sw), 300);
  assert.equal(Math.round(rect.sh), 300);
  assert.equal(Math.round(rect.sx), 150);
  assert.equal(Math.round(rect.sy), 450);
});
