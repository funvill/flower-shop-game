import { placeFlowers } from '../src/world/placement';
import { TOWN_A } from '../src/world/meadow';
import { FLOWER_SEED, FLOWER_TYPES, LUCY_FLOWER, LUCY_TYPE } from '../src/config';
const { plantBounds: PLANT_BOUNDS } = TOWN_A;
const f = placeFlowers(FLOWER_SEED, TOWN_A);
test("thirty flowers: Lucy's own kind once, and five of each wild kind but the one hers takes the place of", () => {
  expect(f).toHaveLength(30);
  expect(f.filter(x => x.type === LUCY_TYPE).map(x => x.id)).toEqual([LUCY_FLOWER]);
  for (let t = 0; t < FLOWER_TYPES; t++) expect(f.filter(x => x.type === t)).toHaveLength(t === LUCY_FLOWER % FLOWER_TYPES ? 4 : 5);
});
test('deterministic', () => { expect(placeFlowers(FLOWER_SEED, TOWN_A)).toEqual(f); });
// Where the flowers stand in each town (blocked ground, the path, crowding, the cart, the decay spots, the owned three) is tested for every town in tests/towns.test.ts.
test('all inside the planting area, below the cottages', () => {
  const [x0, y0, x1, y1] = PLANT_BOUNDS;
  for (const x of f) { expect(x.x).toBeGreaterThan(x0); expect(x.x).toBeLessThan(x1); expect(x.y).toBeGreaterThan(y0); expect(x.y).toBeLessThanOrEqual(y1); }
});
