import { TOWN_A } from '../src/world/meadow';
import { blocked } from '../src/world/movement';
const { decaySpots: DECAY_SPOTS, start: START, cartSpot: CART_SPOT, arrivalPath: ARRIVAL_PATH } = TOWN_A;
const count = (k: string) => DECAY_SPOTS.filter(s => s.kind === k).length;
test('forty decay spots of the agreed kinds', () => {
  expect(DECAY_SPOTS).toHaveLength(40);
  expect(['window', 'door', 'roof', 'fence', 'pond', 'path', 'grass'].map(count)).toEqual([8, 3, 3, 1, 1, 6, 18]);
  expect(new Set(DECAY_SPOTS.map(s => s.id)).size).toBe(40);
});
test('spots are on the map', () => { for (const s of DECAY_SPOTS) { expect(s.x).toBeGreaterThan(0); expect(s.x).toBeLessThan(1376); expect(s.y).toBeGreaterThan(0); expect(s.y).toBeLessThan(768); } });
test('only cottage spots have an anchor away from the feature', () => {
  for (const s of DECAY_SPOTS) if (!['window', 'door', 'roof'].includes(s.kind)) { expect(s.ax).toBe(s.x); expect(s.ay).toBe(s.y); }
});
test('she starts somewhere she can stand', () => { expect(blocked(START.x, START.y, TOWN_A)).toBe(false); });
test('the arrival path ends at the cart', () => { expect(ARRIVAL_PATH[ARRIVAL_PATH.length - 1]).toEqual([CART_SPOT.x, CART_SPOT.y]); expect(ARRIVAL_PATH[0][1]).toBeGreaterThan(768); });
