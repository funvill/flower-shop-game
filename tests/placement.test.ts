import { placeFlowers } from '../src/world/placement';
import { TOWN_A } from '../src/world/meadow';
import { blocked } from '../src/world/movement';
import { FLOWER_SEED } from '../src/config';
const { noPlant: NO_PLANT, decaySpots: DECAY_SPOTS, cartSolid: CART_SOLID, plantBounds: PLANT_BOUNDS } = TOWN_A;
const f = placeFlowers(FLOWER_SEED, TOWN_A);
test('thirty flowers, five of each type', () => { expect(f).toHaveLength(30); for (let t = 0; t < 6; t++) expect(f.filter(x => x.type === t)).toHaveLength(5); });
test('deterministic', () => { expect(placeFlowers(FLOWER_SEED, TOWN_A)).toEqual(f); });
test('the three owned flowers come first, on their points', () => { expect(f.slice(0, 3).map(x => [x.id, x.x, x.y])).toEqual(TOWN_A.owned.map((o, i) => [i, o.x, o.y])); });
// The owned three are placed by hand (the patch and the box stand on grass the coarse no-plant rectangles cover); they still never stand on blocked ground.
test('none on the path, in water or on blocked ground', () => { for (const x of f) { expect(blocked(x.x, x.y, TOWN_A)).toBe(false); if (x.id >= 3) expect(NO_PLANT.some(r => x.x > r[0] && x.x < r[2] && x.y > r[1] && x.y < r[3])).toBe(false); } });
test('none crowd each other', () => { for (const a of f) for (const b of f) if (a !== b) expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeGreaterThanOrEqual(78); });
test('none under the cart', () => { for (const x of f) expect(x.x > CART_SOLID[0] - 40 && x.x < CART_SOLID[2] + 40 && x.y > CART_SOLID[1] - 90 && x.y < CART_SOLID[3] + 40).toBe(false); });
test('every decay spot is within reach of a flower', () => { for (const s of DECAY_SPOTS) expect(f.some(x => Math.hypot(x.x - s.ax, x.y - s.ay) <= 200)).toBe(true); });
test('all inside the planting area, below the cottages', () => {
  const [x0, y0, x1, y1] = PLANT_BOUNDS;
  for (const x of f) { expect(x.x).toBeGreaterThan(x0); expect(x.x).toBeLessThan(x1); expect(x.y).toBeGreaterThan(y0); expect(x.y).toBeLessThanOrEqual(y1); }
});
