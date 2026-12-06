import { createStrollers } from '../src/life/strollers';
import { townMap } from '../src/world/towns';
import { blocked } from '../src/world/movement';
import { TOWNS, STROLLER_SEED } from '../src/config';

for (let t = 0; t < TOWNS; t++) describe(`town ${t}`, () => {
  const m = townMap(t);
  test('three or four routes, every waypoint standable and nothing solid crossed', () => {
    expect(m.strollRoutes.length).toBeGreaterThanOrEqual(3);
    expect(m.strollRoutes.length).toBeLessThanOrEqual(4);
    for (const route of m.strollRoutes) {
      expect(route.length).toBeGreaterThanOrEqual(2);
      for (const [x, y] of route) expect(blocked(x, y, m)).toBe(false);
      for (let i = 1; i < route.length; i++) {
        const [ax, ay] = route[i - 1], [bx, by] = route[i], n = Math.ceil(Math.hypot(bx - ax, by - ay) / 8);
        for (let k = 0; k <= n; k++) expect(blocked(ax + (bx - ax) * k / n, ay + (by - ay) * k / n, m)).toBe(false);
      }
    }
  });
  test('no route passes under the cart on its road in', () => {
    // The cart (150 x 135, base centre on the road) along its arrival, from below the edge; a stroller about 60 x 100.
    const road = [[m.arrivalPath[0][0], 768 + 155], ...m.arrivalPath], sweep: [number, number][] = [];
    for (let i = 1; i < road.length; i++) for (let k = 0; k <= 40; k++) sweep.push([road[i - 1][0] + (road[i][0] - road[i - 1][0]) * k / 40, road[i - 1][1] + (road[i][1] - road[i - 1][1]) * k / 40]);
    for (const route of m.strollRoutes) for (let i = 1; i < route.length; i++) {
      const [ax, ay] = route[i - 1], [bx, by] = route[i], n = Math.ceil(Math.hypot(bx - ax, by - ay) / 8);
      for (let k = 0; k <= n; k++) {
        const x = ax + (bx - ax) * k / n, y = ay + (by - ay) * k / n;
        expect(sweep.some(([cx, cy]) => x + 30 > cx - 75 && x - 30 < cx + 75 && y > cy - 135 && y - 100 < cy)).toBe(false);
      }
    }
  });
  test('two minutes of strolling never stands anyone on blocked ground', () => {
    for (let day = 1; day <= 5; day++) {
      const s = createStrollers(day, m, STROLLER_SEED + day);
      for (let i = 0; i < 1200; i++) { s.update(0.1); for (const p of s.list()) expect(blocked(p.x, p.y, m)).toBe(false); }
    }
  });
});

test('the same arguments give the same strolls', () => {
  const a = createStrollers(2, townMap(1), 77), b = createStrollers(2, townMap(1), 77);
  for (let i = 0; i < 300; i++) { a.update(0.1); b.update(0.1); }
  expect(a.list()).toEqual(b.list());
});

test('as many strollers as the day allows, different villagers, none on the last morning', () => {
  expect([1, 2, 3, 4, 5, 6].map(d => createStrollers(d, townMap(0), 9).list().length)).toEqual([4, 4, 3, 2, 1, 0]);
  const vs = createStrollers(1, townMap(0), 9).list().map(p => p.villager);
  expect(new Set(vs).size).toBe(vs.length);
});

test('someone is really walking', () => {
  const s = createStrollers(1, townMap(0), 9), before = s.list().map(p => [p.x, p.y]);
  for (let i = 0; i < 100; i++) s.update(0.1);
  expect(s.list().some((p, i) => Math.hypot(p.x - before[i][0], p.y - before[i][1]) > 20)).toBe(true);
});
