import { expect, it } from 'vitest';
import { previewInsets } from '../src/theme/previewInsets';

it.each([
  [320, 568],
  [390, 844],
  [420, 870],
  [480, 932],
])('reserves both overlays in a %i by %i embedded phone', (width, height) => {
  expect(previewInsets(true, width, height)).toEqual({ top: 59, bottom: 84 });
});

it.each([
  [390, 797],
  [393, 793],
  [430, 873],
  [440, 894],
])('avoids double spacing in a %i by %i app-only preview', (width, height) => {
  expect(previewInsets(true, width, height)).toEqual({ top: 0, bottom: 20 });
  expect(previewInsets(false, width, height)).toBeUndefined();
});

it('leaves standalone browsers, wide frames and landscape alone', () => {
  expect(previewInsets(false, 390, 844)).toBeUndefined();
  expect(previewInsets(true, 768, 1024)).toBeUndefined();
  expect(previewInsets(true, 460, 320)).toBeUndefined();
});
