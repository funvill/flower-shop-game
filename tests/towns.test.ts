import { townMap, mirrorMap } from '../src/world/towns';
import { placeFlowers, FLOWER_H, SELLER_H } from '../src/world/placement';
import { blocked, step } from '../src/world/movement';
import { newGame, nextTown, finish, leave } from '../src/state/game';
import { W, TOWNS, FLOWER_SEED } from '../src/config';
for (let t = 0; t < TOWNS; t++) describe(`town ${t}`, () => {
  const m = townMap(t), f = placeFlowers(FLOWER_SEED + t, m);
  test('thirty flowers, none blocked, none on no-plant ground', () => { expect(f).toHaveLength(30); for (const x of f) { expect(blocked(x.x, x.y, m)).toBe(false); expect(m.noPlant.some(r => x.x > r[0] && x.x < r[2] && x.y > r[1] && x.y < r[3])).toBe(false); } });
  test('every decay spot anchor is within reach of a flower', () => { for (const s of m.decaySpots) expect(f.some(x => Math.hypot(x.x - s.ax, x.y - s.ay) <= 200)).toBe(true); });
  test('no flower stands beside her at the cart', () => {
    // Her standing rectangle (70 x 108, base centre on the start) padded by 10, against each flower's (50 x 56, base centre on the flower).
    const sx0 = m.start.x - 35 - 10, sx1 = m.start.x + 35 + 10, sy0 = m.start.y - SELLER_H - 10, sy1 = m.start.y + 10;
    for (const x of f) expect(x.x + 25 > sx0 && x.x - 25 < sx1 && x.y > sy0 && x.y - FLOWER_H < sy1).toBe(false);
  });
  test('she starts where she can stand, and the arrival ends at the cart', () => { expect(blocked(m.start.x, m.start.y, m)).toBe(false); expect(m.arrivalPath[m.arrivalPath.length - 1]).toEqual([m.cartSpot.x, m.cartSpot.y]); });
  test('a huge frame cannot carry her through the pond', () => {
    // Approach from the pond's open side: from the right heading left if she can stand there, else from the left heading right.
    const p = m.solids[0], y = (p[1] + p[3]) / 2, fromRight = !blocked(p[2] + 60, y, m);
    const start = { x: fromRight ? p[2] + 60 : p[0] - 60, y };
    expect(blocked(start.x, start.y, m)).toBe(false);
    const end = step(start, fromRight ? -1 : 1, 0, 5, m);   // five seconds in one frame, towards the pond
    expect(end.x).not.toBe(start.x);                          // she really walked
    if (fromRight) expect(end.x).toBeGreaterThan(p[2]); else expect(end.x).toBeLessThan(p[0]);
  });
});
test('mirroring twice gives the original back', () => { const a = townMap(0); expect(mirrorMap(mirrorMap(a, 'x'), a.background)).toEqual(a); });
test('the mirrored town really is mirrored', () => { expect(townMap(1).cartSpot.x).toBe(W - townMap(0).cartSpot.x); expect(townMap(1).solids.every(r => r[0] < r[2])).toBe(true); });
test('each field is reflected', () => {
  const a = townMap(0), b = townMap(1), [x0, y0, x1, y1] = a.solids[0];
  expect(b.solids[0]).toEqual([W - x1, y0, W - x0, y1]);
  const i = a.decaySpots.findIndex(s => s.kind === 'window' && s.ax !== s.x);
  expect([b.decaySpots[i].x, b.decaySpots[i].ax, b.decaySpots[i].ay]).toEqual([W - a.decaySpots[i].x, W - a.decaySpots[i].ax, a.decaySpots[i].ay]);
});
const fl = () => Array.from({ length: 30 }, (_, i) => ({ id: i, x: i, y: i, type: i % 6, pickedDay: null, pickedSlot: null }));
test('next town only while leaving, and after the last town comes the rest', () => {
  const s = newGame(fl()); expect(nextTown(s, fl())).toBe(s);
  const e = finish({ ...newGame(fl(), 0), phase: 'lastMorning' as const, day: 6 });
  expect(nextTown(e, fl())).toBe(e);
  const n = nextTown(leave(e), fl()); expect([n.town, n.townsPlayed, n.day, n.phase]).toEqual([1, 1, 1, 'arrival']); expect(nextTown(n, fl())).toBe(n);
  const last = finish({ ...newGame(fl(), 2, TOWNS - 1), phase: 'lastMorning' as const, day: 6 });
  const r = nextTown(leave(last), fl()); expect([r.town, r.townsPlayed, r.phase]).toEqual([0, TOWNS, 'rest']);
});
test('a town never goes past the last, even from a later start', () => {
  const e = finish({ ...newGame(fl(), TOWNS - 1, 0), phase: 'lastMorning' as const, day: 6 });
  const n = nextTown(leave(e), fl()); expect([n.town, n.townsPlayed, n.phase]).toEqual([0, 1, 'arrival']);
});

// Town 0's thirty flowers exactly as placed (FLOWER_SEED), since no flower may stand beside her at the cart (Task 18).
const TOWN_0_LAYOUT = [
  [209, 261], [567, 334], [1158, 409], [1051, 384], [230, 349], [362, 680], [405, 345], [144, 705], [597, 646], [694, 562],
  [794, 630], [1110, 508], [1206, 578], [1008, 599], [1269, 737], [1308, 434], [617, 727], [864, 517], [222, 609], [63, 585],
  [952, 700], [1192, 322], [931, 566], [1050, 740], [822, 722], [455, 464], [1308, 321], [617, 426], [328, 577], [1153, 639],
];
test('town 0 keeps its pinned flower layout', () => {
  expect(placeFlowers(FLOWER_SEED, townMap(0))).toEqual(TOWN_0_LAYOUT.map(([x, y], id) => ({ id, x, y, type: id % 6, pickedDay: null, pickedSlot: null })));
});
