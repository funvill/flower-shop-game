import { step } from '../src/world/movement';
import { SOLIDS, START, WALK_BOUNDS } from '../src/world/meadow';
test('a huge frame cannot carry her through the pond', () => {
  const pond = SOLIDS[0]; const y = (pond[1] + pond[3]) / 2; let p = { x: pond[2] + 60, y };
  p = step(p, -1, 0, 5);  // five seconds in one frame, heading left into the pond
  expect(p.x).toBeGreaterThan(pond[2]);
});
test('she stays inside the walkable area', () => { const p = step({ x: START.x, y: START.y }, 0, 1, 60); expect(p.y).toBeLessThanOrEqual(WALK_BOUNDS[3]); });
