import { expect, test } from 'vitest';
import { framesPerDraw } from '../src/render/loop';

test('the game is drawn on every frame of a screen up to about twice the cap, and evenly on faster ones', () => {
  expect([59.9, 60, 60.2, 75, 90, 100].map(hz => framesPerDraw(hz, 60))).toEqual([1, 1, 1, 1, 1, 1]);
  expect([119.8, 120, 144, 165].map(hz => framesPerDraw(hz, 60))).toEqual([2, 2, 2, 2]);
  expect(framesPerDraw(240, 60)).toBe(4);
});

test('no cap, or no rate known yet: every frame', () => {
  expect(framesPerDraw(144, 0)).toBe(1);
  expect(framesPerDraw(0, 60)).toBe(1);
  expect(framesPerDraw(NaN, 60)).toBe(1);
});
