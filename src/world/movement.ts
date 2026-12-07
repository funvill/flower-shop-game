import { PLAYER_SPEED } from '../config';
import type { TownMap } from './towns';

export const FEET_HALF_WIDTH = 16, FEET_DEPTH = 12;
const MAX_SUBSTEP = 8;

/** True when her feet box (32 wide, 12 deep, bottom centre at x, y) leaves the town's walk bounds or touches a solid. */
export function blocked(x: number, y: number, map: TownMap): boolean {
  const x0 = x - FEET_HALF_WIDTH, x1 = x + FEET_HALF_WIDTH, y0 = y - FEET_DEPTH, y1 = y;
  const [bx0, by0, bx1, by1] = map.walkBounds;
  if (x0 < bx0 || x1 > bx1 || y0 < by0 || y1 > by1) return true;
  return map.solids.some(r => x0 <= r[2] && x1 >= r[0] && y0 <= r[3] && y1 >= r[1]);
}

/** Moves her (or anyone with the same feet) `speed` * dt along (dx, dy), in sub-steps of at most 8 px, sliding along edges. */
export function step(pos: { x: number; y: number }, dx: number, dy: number, dt: number, map: TownMap, speed = PLAYER_SPEED): { x: number; y: number } {
  const len = Math.hypot(dx, dy);
  if (len === 0 || dt <= 0) return { x: pos.x, y: pos.y };
  const ux = dx / len, uy = dy / len, distance = speed * dt;
  const steps = Math.ceil(distance / MAX_SUBSTEP), d = distance / steps;
  let { x, y } = pos;
  for (let i = 0; i < steps; i++) {
    if (!blocked(x + ux * d, y, map)) x += ux * d;
    if (!blocked(x, y + uy * d, map)) y += uy * d;
  }
  return { x, y };
}
