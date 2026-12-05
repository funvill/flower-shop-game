import { townMap, mirrorMap } from '../src/world/towns';
import { placeFlowers } from '../src/world/placement';
import { blocked, step } from '../src/world/movement';
import { newGame, nextTown, finish } from '../src/state/game';
import { W, TOWNS } from '../src/config';
for (let t = 0; t < TOWNS; t++) describe(`town ${t}`, () => {
  const m = townMap(t), f = placeFlowers(5 + t, m);
  test('thirty flowers, none blocked, none on no-plant ground', () => { expect(f).toHaveLength(30); for (const x of f) { expect(blocked(x.x, x.y, m)).toBe(false); expect(m.noPlant.some(r => x.x > r[0] && x.x < r[2] && x.y > r[1] && x.y < r[3])).toBe(false); } });
  test('every decay spot anchor is within reach of a flower', () => { for (const s of m.decaySpots) expect(f.some(x => Math.hypot(x.x - s.ax, x.y - s.ay) <= 200)).toBe(true); });
  test('she starts where she can stand, and the arrival ends at the cart', () => { expect(blocked(m.start.x, m.start.y, m)).toBe(false); expect(m.arrivalPath[m.arrivalPath.length - 1]).toEqual([m.cartSpot.x, m.cartSpot.y]); });
  test('a huge frame cannot carry her through the pond', () => { const p = m.solids[0]; const y = (p[1] + p[3]) / 2; expect(step({ x: p[2] + 60, y }, -1, 0, 5, m).x).toBeGreaterThan(p[2]); });
});
test('mirroring twice gives the original back', () => { const a = townMap(0); expect(mirrorMap(mirrorMap(a, 'x'), a.background)).toEqual(a); });
test('the mirrored town really is mirrored', () => { expect(townMap(1).cartSpot.x).toBe(W - townMap(0).cartSpot.x); expect(townMap(1).solids.every(r => r[0] < r[2])).toBe(true); });
const fl = () => Array.from({ length: 30 }, (_, i) => ({ id: i, x: i, y: i, type: i % 6, pickedDay: null }));
test('next town only after the ending, and it wraps', () => {
  const s = newGame(fl()); expect(nextTown(s, fl())).toBe(s);
  const e = finish({ ...newGame(fl(), 2), phase: 'lastMorning' as const, day: 6 });
  const n = nextTown(e, fl()); expect([n.town, n.day, n.phase]).toEqual([0, 1, 'arrival']); expect(nextTown(n, fl())).toBe(n);
});

// Town 0's thirty flowers exactly as they were placed before towns existed (seed 5).
const TOWN_0_LAYOUT = [
  [209, 261], [567, 334], [955, 339], [1198, 349], [136, 319], [651, 655], [356, 602], [59, 518], [126, 663], [737, 593],
  [1070, 643], [1223, 612], [412, 454], [731, 730], [1144, 689], [817, 748], [308, 748], [300, 340], [785, 505], [1233, 734],
  [1049, 473], [587, 605], [1073, 746], [881, 658], [1014, 552], [1308, 434], [617, 727], [864, 517], [222, 609], [1088, 392],
];
test('town 0 keeps the flower layout it had before towns', () => {
  expect(placeFlowers(5, townMap(0))).toEqual(TOWN_0_LAYOUT.map(([x, y], id) => ({ id, x, y, type: id % 6, pickedDay: null })));
});
