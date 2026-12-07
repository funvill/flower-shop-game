import { townMap, mirrorMap, TOWNS } from '../src/world/towns';
import { placeFlowers, FLOWER_H, SELLER_H, CART_PAD_SIDES, CART_PAD_TOP } from '../src/world/placement';
import { blocked, step } from '../src/world/movement';
import { newGame, nextTown, finish, leave } from '../src/state/game';
import { W, BEES_NEAR, FLOWER_TYPES, LUCY_TYPE, FLOWER_SEED, FLOWER_SPACING, LUCY_FLOWER, PATCH_RADIUS } from '../src/config';
import { CAST } from '../src/story/script';
for (let t = 0; t < TOWNS; t++) describe(`town ${t}`, () => {
  const m = townMap(t), f = placeFlowers(FLOWER_SEED + t, m);
  // The owned three are placed by hand on their own points, which may lie on the coarse no-plant ground; never on blocked ground.
  test('thirty flowers, none blocked, none but the owned three on no-plant ground', () => { expect(f).toHaveLength(30); for (const x of f) { expect(blocked(x.x, x.y, m)).toBe(false); if (x.id >= 3) expect(m.noPlant.some(r => x.x > r[0] && x.x < r[2] && x.y > r[1] && x.y < r[3])).toBe(false); } });
  test('three owned places: Lucy\'s patch, John\'s grave for Margaret, Peter\'s window box', () => {
    expect(m.owned.map(o => [o.kind, o.person])).toEqual([['patch', 0], ['grave', 5], ['box', 6]]);
  });
  test('the owned three are flowers 0, 1 and 2, on their points', () => { expect(f.slice(0, 3).map(x => [x.id, x.x, x.y])).toEqual(m.owned.map((o, i) => [i, o.x, o.y])); });
  test("types cycle by id, but Lucy's flower is its own kind", () => { for (const x of f) expect(x.type).toBe(x.id === LUCY_FLOWER ? LUCY_TYPE : x.id % FLOWER_TYPES); });
  test('none crowd each other, the owned three included', () => { for (const a of f) for (const b of f) if (a !== b) expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeGreaterThanOrEqual(FLOWER_SPACING); });
  test('none under the cart', () => { const c = m.cartSolid; for (const x of f) expect(x.x > c[0] - CART_PAD_SIDES && x.x < c[2] + CART_PAD_SIDES && x.y > c[1] - CART_PAD_TOP && x.y < c[3] + CART_PAD_SIDES).toBe(false); });
  test('every decay spot anchor is within reach of a flower', () => { for (const s of m.decaySpots) expect(f.some(x => Math.hypot(x.x - s.ax, x.y - s.ay) <= PATCH_RADIUS)).toBe(true); });
  // Lucy's flower is picked on the last day, so every spot also needs another flower near enough to wear it.
  test('every decay spot anchor is within reach of a flower other than Lucy\'s', () => { for (const s of m.decaySpots) expect(f.some(x => x.id !== LUCY_FLOWER && Math.hypot(x.x - s.ax, x.y - s.ay) <= PATCH_RADIUS)).toBe(true); });
  test('every owned point lies outside every solid and every occluder box', () => {
    const inside = (x: number, y: number, r: number[]) => x >= r[0] && x <= r[2] && y >= r[1] && y <= r[3];
    for (const o of m.owned) {
      for (const r of m.solids) expect(inside(o.x, o.y, r)).toBe(false);
      for (const oc of m.occluders) { const xs = oc.poly.map(p => p[0]), ys = oc.poly.map(p => p[1]); expect(inside(o.x, o.y, [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)])).toBe(false); }
    }
  });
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
  expect(b.owned).toEqual(a.owned.map(o => ({ ...o, x: W - o.x })));
  expect(b.posts).toEqual(a.posts.map(p => ({ ...p, x: W - p.x, door: { x: W - p.door.x, y: p.door.y } })));
  expect(b.pond).toEqual({ x: W - a.pond.x, y: a.pond.y });
});
test('the third town has its own picture, and its owned places are the same three for the same people', () => {
  expect(townMap(2).background).toBe('meadow-c');
  expect(townMap(2).owned.map(o => [o.kind, o.person])).toEqual(townMap(0).owned.map(o => [o.kind, o.person]));
  expect(townMap(2).owned).not.toEqual(townMap(0).owned);
});
const fl = () => Array.from({ length: 30 }, (_, i) => ({ id: i, x: i, y: i, type: i % 6, pickedDay: null, pickedSlot: null }));
test('next town only while leaving, and after the last town comes the first again, fresh', () => {
  const s = newGame(fl()); expect(nextTown(s, fl())).toBe(s);
  const e = finish({ ...newGame(fl(), 0), phase: 'lastMorning' as const, day: 6 });
  expect(nextTown(e, fl())).toBe(e);
  const n = nextTown(leave(e), fl()); expect([n.town, n.day, n.phase]).toEqual([1, 1, 'arrival']); expect(nextTown(n, fl())).toBe(n);
  const last = finish({ ...newGame(fl(), TOWNS - 1), phase: 'lastMorning' as const, day: 6 });
  expect(nextTown(leave(last), fl())).toEqual(newGame(fl(), 0));
});

// Town 0's thirty flowers exactly as placed (FLOWER_SEED): the owned three first (patch, grave, box), then the rest (Revision 5, Task 3).
const TOWN_0_LAYOUT = [
  [1182, 250], [330, 660], [788, 236], [209, 261], [485, 461], [63, 568], [357, 408], [597, 600], [916, 516], [1191, 656],
  [1058, 658], [732, 681], [1144, 535], [1289, 600], [417, 509], [234, 364], [412, 733], [844, 576], [55, 308], [875, 729],
  [1048, 381], [1307, 328], [906, 656], [723, 578], [1324, 438], [170, 588], [599, 715], [612, 399], [1153, 744], [136, 289],
];
test('town 0 keeps its pinned flower layout', () => {
  expect(placeFlowers(FLOWER_SEED, townMap(0))).toEqual(TOWN_0_LAYOUT.map(([x, y], id) => ({ id, x, y, type: id === LUCY_FLOWER ? LUCY_TYPE : id % FLOWER_TYPES, pickedDay: null, pickedSlot: null })));
});

for (let t = 0; t < TOWNS; t++) test(`town ${t}: Peter's hive stands on solid ground beside him, on no flower`, () => {
  const m = townMap(t), peter = m.posts.find(p => p.person === CAST.find(c => c.treasure === 'honey')!.id)!;
  const foot = m.solids.find(r => m.hive.x > r[0] && m.hive.x < r[2] && m.hive.y >= r[1] && m.hive.y <= r[3]);
  expect(foot).toBeDefined();
  expect(Math.hypot(m.hive.x - peter.x, m.hive.y - peter.y)).toBeLessThanOrEqual(BEES_NEAR / 2);
  expect(blocked(peter.x, peter.y, m)).toBe(false);
  // No flower stands in the hive or just in front of it (the hive is 44 wide and 50 high, on its base).
  for (const f of placeFlowers(FLOWER_SEED + t, m)) {
    expect(Math.abs(f.x - m.hive.x) < 40 && f.y > m.hive.y - 40 && f.y < m.hive.y + 30, `flower ${f.id}`).toBe(false);
  }
});

test('in every town the frog sits on the pond, the apples hang in a tree crown, and the washing line keeps the old fence\'s foot', () => {
  for (let t = 0; t < TOWNS; t++) {
    const m = townMap(t), [x0, y0, x1, y1] = m.solids[0];
    expect(m.frog.x).toBeGreaterThan(x0 + 30); expect(m.frog.x).toBeLessThan(x1 - 30);
    expect(m.frog.y).toBeGreaterThan(y0 + 30); expect(m.frog.y).toBeLessThan(y1 - 30);
    const crown = m.occluders.some(o => { const xs = o.poly.map(p => p[0]), ys = o.poly.map(p => p[1]); return m.appleTree.x > Math.min(...xs) + 40 && m.appleTree.x < Math.max(...xs) - 40 && m.appleTree.y > Math.min(...ys) && m.appleTree.y < Math.max(...ys); });
    expect(crown, `town ${t}`).toBe(true);
    const line = m.decaySpots.filter(s => s.kind === 'fence');
    expect(line.length).toBe(1);
    // The fence is only covered now: anyone may walk across where it stood.
    expect(blocked(line[0].x, line[0].y + line[0].h / 2, m)).toBe(false);
  }
});

for (let t = 0; t < TOWNS; t++) test(`town ${t}: Rose's easel and Mary's bench stand on solid ground beside them, neither blocks her post, and the easel is out of the pond`, () => {
  const m = townMap(t), rose = m.posts.find(p => p.person === CAST.find(c => c.treasure === 'paintbox')!.id)!, mary = m.posts.find(p => p.person === CAST.find(c => c.treasure === 'booties')!.id)!;
  for (const [thing, post] of [[m.easel, rose], [m.bench, mary]] as const) {
    expect(m.solids.some(r => thing.x > r[0] && thing.x < r[2] && thing.y >= r[1] && thing.y <= r[3])).toBe(true);
    expect(Math.hypot(thing.x - post.x, thing.y - post.y)).toBeLessThanOrEqual(60);
    expect(blocked(post.x, post.y, m)).toBe(false);
  }
  const [px0, py0, px1, py1] = m.solids[0];                                  // the pond, with its bank
  expect(m.easel.x + 23 < px0 || m.easel.x - 23 > px1 || m.easel.y < py0 || m.easel.y - 12 > py1).toBe(true);
});
