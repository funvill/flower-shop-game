/**
 * Villagers out for a morning stroll in the meadow: each walks one of the
 * town's stroll routes back and forth, pausing a few seconds at either end
 * (a door, the pond, the fence). Worn villagers walk at half speed and pause
 * longer. They never block her and never react to her. Pure: the scene draws
 * them.
 */
import { rng, shuffle } from '../rng';
import { isWorn, strollerCount } from '../state/rules';
import { VILLAGERS } from '../content/names';
import type { TownMap } from '../world/towns';

export interface Stroller { villager: number; x: number; y: number; moving: boolean; }

const STROLL_SPEED = 48;                      // px a second, an easy amble
const WORN_SPEED = 0.5;                       // worn villagers walk at half speed
const PAUSE_MIN = 2.5, PAUSE_MAX = 5;         // seconds at each end of a route
const WORN_PAUSE = 1.8;                       // and worn ones linger longer

type Point = [number, number];

/** The point `s` px along a polyline whose segment lengths are `lengths`. */
function along(points: Point[], lengths: number[], s: number): Point {
  let left = s;
  for (let i = 1; i < points.length; i++) {
    const len = lengths[i - 1];
    if (left <= len || i === points.length - 1) {
      const u = len ? Math.min(1, Math.max(0, left / len)) : 1, [ax, ay] = points[i - 1], [bx, by] = points[i];
      return [ax + (bx - ax) * u, ay + (by - ay) * u];
    }
    left -= len;
  }
  return points[0];
}

/** `strollerCount(day)` villagers, chosen by `seed`, each on its own route of `map` (routes are shared only when there are more walkers than routes). */
export function createStrollers(day: number, map: TownMap, seed: number): { update(dt: number): void; list(): Stroller[] } {
  const random = rng(seed);
  const between = (a: number, b: number) => a + random() * (b - a);
  const routes = map.strollRoutes.filter(r => r.length >= 2);
  const count = routes.length ? strollerCount(day) : 0;
  const villagers = shuffle(VILLAGERS, random).slice(0, count);
  const order = shuffle(routes.map((_, i) => i), random);

  const walkers = villagers.map((villager, i) => {
    const points = routes[order[i % order.length]];
    const lengths = points.slice(1).map(([x, y], j) => Math.hypot(x - points[j][0], y - points[j][1]));
    const total = lengths.reduce((a, b) => a + b, 0);
    const worn = isWorn(villager, day);
    return {
      villager, points, lengths, total, worn,
      s: between(0, total), dir: random() < 0.5 ? 1 : -1,
      speed: STROLL_SPEED * (worn ? WORN_SPEED : 1),
      pause: random() < 0.3 ? between(0, PAUSE_MAX) : 0,   // some are already standing about when the morning opens
    };
  });

  const pauseFor = (worn: boolean) => between(PAUSE_MIN, PAUSE_MAX) * (worn ? WORN_PAUSE : 1);

  return {
    update(dt) {
      if (dt <= 0) return;
      for (const w of walkers) {
        if (w.pause > 0) { w.pause -= dt; continue; }
        w.s += w.dir * w.speed * dt;
        if (w.s >= w.total) { w.s = w.total; w.dir = -1; w.pause = pauseFor(w.worn); }
        else if (w.s <= 0) { w.s = 0; w.dir = 1; w.pause = pauseFor(w.worn); }
      }
    },
    list() {
      return walkers.map(w => {
        const [x, y] = along(w.points, w.lengths, w.s);
        return { villager: w.villager, x, y, moving: w.pause <= 0 };
      });
    },
  };
}
