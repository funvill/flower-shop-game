import { step, blocked } from '../src/world/movement';
import { SOLIDS, START, WALK_BOUNDS, OCCLUDERS } from '../src/world/meadow';
test('a huge frame cannot carry her through the pond', () => {
  const pond = SOLIDS[0]; const y = (pond[1] + pond[3]) / 2; let p = { x: pond[2] + 60, y };
  p = step(p, -1, 0, 5);  // five seconds in one frame, heading left into the pond
  expect(p.x).toBeGreaterThan(pond[2]);
});
test('she stays inside the walkable area', () => { const p = step({ x: START.x, y: START.y }, 0, 1, 60); expect(p.y).toBeLessThanOrEqual(WALK_BOUNDS[3]); });
test('she cannot stand inside any cottage', () => {
  // the middle of the red, blue and yellow cottages, and of the red side wing
  for (const [x, y] of [[330, 190], [717, 190], [1117, 190], [200, 180]]) expect(blocked(x, y)).toBe(true);
});
test('she can walk up between the cottages', () => {
  for (const [x, y] of [[470, 180], [920, 180]]) expect(blocked(x, y)).toBe(false);
});
test('she can stand behind a tree crown', () => {
  const trees = OCCLUDERS.slice(0, 6);   // the tree entries come before the cottages
  const behind = trees.some(o => {
    const xs = o.poly.map(p => p[0]), ys = o.poly.map(p => p[1]);
    const [x0, x1, y0] = [Math.min(...xs), Math.max(...xs), Math.min(...ys)];
    for (let y = Math.max(y0, WALK_BOUNDS[1]); y < o.baseY; y++) for (let x = x0; x <= x1; x++) if (!blocked(x, y)) return true;
    return false;
  });
  expect(behind).toBe(true);
});
