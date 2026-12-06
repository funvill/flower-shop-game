import { findPath, segmentClear, openCells, reachableCells, besideFlower } from '../src/world/path';
import { townMap } from '../src/world/towns';
import { placeFlowers } from '../src/world/placement';
import { FLOWER_SEED, PICK_RADIUS } from '../src/config';

// Every town can be finished: from where she stands at the cart, a click on any flower walks her to it.
for (const t of [0, 1, 2]) describe(`town ${t}`, () => {
  const m = townMap(t), flowers = placeFlowers(FLOWER_SEED + t, m);
  // A spot beside a flower may touch something solid; the route then ends on the nearest open ground, still within reach.
  test('a click on any flower walks her, leg by clear leg, to within picking reach of it', () => {
    for (const f of flowers) {
      const goal = besideFlower(f), path = findPath(m.start, goal, m), end = path[path.length - 1];
      expect(Math.hypot(end.x - f.x, end.y - f.y)).toBeLessThanOrEqual(PICK_RADIUS);
      [m.start, ...path].slice(1).forEach((p, i, legs) => expect(segmentClear(i ? legs[i - 1] : m.start, p, m)).toBe(true));
    }
  });
  test('the owned three are among them, and each can be stood beside', () => {
    for (const [i, o] of m.owned.entries()) {
      const f = flowers[i];
      expect([f.id, f.x, f.y]).toEqual([i, o.x, o.y]);
      const path = findPath(m.start, besideFlower(f), m), end = path[path.length - 1];
      expect(Math.hypot(end.x - f.x, end.y - f.y)).toBeLessThanOrEqual(PICK_RADIUS);
    }
  });
  test('every open cell is reachable from the start', () => {
    const open = openCells(m), reached = reachableCells(m.start, m);
    const stranded = [...open.keys()].filter(i => open[i] && !reached[i]);
    expect(stranded).toEqual([]);
  });
});
