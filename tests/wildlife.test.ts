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

// The meadow's wandering cat: never on anything solid, and it really does move about.
import { createAmbient } from '../src/life/ambient';
import { townMap, TOWNS } from '../src/world/towns';
import { blocked } from '../src/world/movement';
test('the meadow cat wanders on ground it can stand on, in every town, and there is none when it is not about', () => {
  expect(createAmbient(1, townMap(0), false).catAt()).toBeNull();
  for (let t = 0; t < TOWNS; t++) {
    const m = townMap(t), a = createAmbient(5 + t, m, true), start = a.catAt()!;
    let far = 0;
    for (let i = 0; i < 3600; i++) {
      a.update(1 / 30, 1);
      const at = a.catAt()!;
      expect(blocked(at.x, at.y, m), `town ${t} at ${at.x},${at.y}`).toBe(false);
      far = Math.max(far, Math.hypot(at.x - start.x, at.y - start.y));
    }
    expect(far, `town ${t}`).toBeGreaterThan(60);
  }
});

test('the meadow cat keeps out of the grey, and gets up and leaves when the grey reaches it', () => {
  for (let t = 0; t < TOWNS; t++) {
    const m = townMap(t), circles: { x: number; y: number; r: number }[] = [];
    const a = createAmbient(9 + t, m, true, () => circles), start = a.catAt()!;
    circles.push({ x: start.x, y: start.y, r: 70 });                    // grey spreads over where it sits
    let out = -1;
    for (let i = 0; i < 3600; i++) {
      a.update(1 / 30, 1);
      const at = a.catAt()!, inside = Math.hypot(at.x - start.x, at.y - start.y) < 70;
      if (out < 0 && !inside) out = i;
      if (out >= 0) expect(inside, `town ${t} back in the grey at step ${i}`).toBe(false);
    }
    expect(out, `town ${t}: it left the grey`).toBeGreaterThanOrEqual(0);
    expect(out, `town ${t}: and soon`).toBeLessThan(30 * 6);
  }
});
