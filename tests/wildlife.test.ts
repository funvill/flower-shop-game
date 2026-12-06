import { createButterflies, BUTTERFLY_TINTS } from '../src/life/wildlife';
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

test('when the last flower of a kind is picked its butterflies rise and leave; the others stay', () => {
  const area = { x0: 40, y0: 180, x1: 1336, y1: 720 };
  let gone = -1;
  const b = createButterflies(6, 3, area, () => [], { types: [0, 1, 2, 3, 4, 5], left: t => t !== gone });
  const byColour = () => {
    const seen: string[] = [];
    const ctx = { drawImage: (img: { colour: string }) => { seen.push(img.colour); } } as unknown as CanvasRenderingContext2D;
    const art = { get: () => ({ colour: 'none' }), tinted: (_id: string, colour: string) => ({ colour }) } as unknown as Art;
    b.draw(ctx, art);
    return seen;
  };
  for (let i = 0; i < 50; i++) b.update(0.1);
  expect(byColour().sort()).toEqual(BUTTERFLY_TINTS.slice().sort());
  gone = 2;
  for (let i = 0; i < 200; i++) b.update(0.1);             // 20 s
  expect(byColour().sort()).toEqual(BUTTERFLY_TINTS.filter((_, t) => t !== 2).sort());
});
