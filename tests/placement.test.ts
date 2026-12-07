import { placeFlowers } from '../src/world/placement';
import { TOWN_A } from '../src/world/meadow';
import { FLOWER_SEED, FLOWER_KINDS, LUCY_TYPE } from '../src/config';
import { FLOWER_NAMES, BOTANICAL_NAMES, FLOWER_COLOUR } from '../src/content/names';
const { plantBounds: PLANT_BOUNDS } = TOWN_A;
const f = placeFlowers(FLOWER_SEED, TOWN_A);
test("thirty flowers, no two alike: Lucy's own on her patch, the poppy on the grave, the cornflower in the box", () => {
  expect(f).toHaveLength(30);
  expect(new Set(f.map(x => x.type)).size).toBe(30);
  expect(f.slice(0, 3).map(x => x.type)).toEqual([LUCY_TYPE, 1, 2]);
  for (const x of f) { expect(x.type).toBeGreaterThanOrEqual(0); expect(x.type).toBeLessThan(FLOWER_KINDS); }
});
test('every kind has a name, a botanical name and a colour', () => {
  for (const list of [FLOWER_NAMES, BOTANICAL_NAMES, FLOWER_COLOUR]) expect(list).toHaveLength(FLOWER_KINDS);
});
test('deterministic', () => { expect(placeFlowers(FLOWER_SEED, TOWN_A)).toEqual(f); });
// Where the flowers stand in each town (blocked ground, the path, crowding, the cart, the decay spots, the owned three) is tested for every town in tests/towns.test.ts.
test('all inside the planting area, below the cottages', () => {
  const [x0, y0, x1, y1] = PLANT_BOUNDS;
  for (const x of f) { expect(x.x).toBeGreaterThan(x0); expect(x.x).toBeLessThan(x1); expect(x.y).toBeGreaterThan(y0); expect(x.y).toBeLessThanOrEqual(y1); }
});
