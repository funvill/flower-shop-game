/**
 * Where the eight can stand as the grey spreads. People keep out of the solid
 * core of every patch (GREY_AVOID_RADIUS round each picked flower); someone
 * whose post is in the grey steps back towards their door, and once there is
 * no clear ground within reach on that way, goes indoors. Pure.
 */
import { GREY_AVOID_RADIUS, STAND_SEARCH } from '../config';
import type { GameState } from '../state/game';
import type { Post } from './meadow';
import type { TownMap } from './towns';
import { blocked } from './movement';

export type Core = { x: number; y: number; r: number };
type Point = { x: number; y: number };

const SEARCH_STEP = 4;   // px between the points tried along the line to the door

/** The ground people will not stand on: a circle round every picked flower, today's included. */
export function greyCores(s: Pick<GameState, 'flowers'>): Core[] {
  return s.flowers.filter(f => f.pickedDay !== null).map(f => ({ x: f.x, y: f.y, r: GREY_AVOID_RADIUS }));
}

/** Whether someone can stand at `p`: on ground their feet fit, outside every grey core. */
export const clear = (p: Point, cores: Core[], map: TownMap): boolean => !blocked(p.x, p.y, map) && cores.every(c => Math.hypot(p.x - c.x, p.y - c.y) >= c.r);

/**
 * Where the person at `post` stands: the post if it is clear; else the nearest clear,
 * standable point on the line from the post towards their door, no more than STAND_SEARCH
 * along it; else null (they go indoors).
 */
export function standFor(post: Post, cores: Core[], map: TownMap): Point | null {
  if (clear(post, cores, map)) return { x: post.x, y: post.y };
  const dx = post.door.x - post.x, dy = post.door.y - post.y, len = Math.hypot(dx, dy);
  const reach = Math.min(STAND_SEARCH, len);
  for (let d = SEARCH_STEP; d < reach + SEARCH_STEP; d += SEARCH_STEP) {
    const k = Math.min(d, reach) / (len || 1), p = { x: post.x + dx * k, y: post.y + dy * k };
    if (clear(p, cores, map)) return p;
  }
  return null;
}
