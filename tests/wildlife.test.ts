import { createButterflies } from '../src/life/wildlife';
import type { Art } from '../src/art/loader';

// Counts the butterflies drawn: a butterfly that has left for good is not drawn.
const drawn = (w: ReturnType<typeof createButterflies>) => {
  let n = 0;
  const ctx = { drawImage: () => { n++; } } as unknown as CanvasRenderingContext2D;
  const art = { get: () => ({}) } as unknown as Art;
  w.draw(ctx, art);
  return n;
};

test('a meadow butterfly stays while any colour is left, however small the patch', () => {
  // One grey circle over everything but a sliver in the far corner, too small for random tries to find.
  const area = { x0: 0, y0: 0, x1: 1000, y1: 1000 };
  const b = createButterflies(1, 7, area, () => [{ x: 0, y: 0, r: 1380 }]);
  expect(drawn(b)).toBe(1);
  for (let i = 0; i < 600; i++) b.update(0.1);
  expect(drawn(b)).toBe(1);
});

test('a meadow butterfly leaves when there is no colour at all', () => {
  const area = { x0: 0, y0: 0, x1: 1000, y1: 1000 };
  const b = createButterflies(1, 7, area, () => [{ x: 500, y: 500, r: 2000 }]);
  expect(drawn(b)).toBe(0);
});
