/**
 * Where the eight can stand as the grey spreads. People keep out of the solid
 * core of every patch (GREY_AVOID_RADIUS round each picked flower); someone
 * whose post is in the grey steps back towards their door, and once there is
 * no clear ground within reach on that way, goes indoors. Pure.
 */
import { GREY_AVOID_RADIUS, STAND_APART_X, STAND_APART_Y, STAND_SEARCH } from '../config';
import type { GameState } from '../state/game';
import type { Post } from './meadow';
import type { TownMap } from './towns';
import { blocked } from './movement';

export type Core = { x: number; y: number; r: number };
type Point = { x: number; y: number };
/** Where someone stands, and whether that is their own post. */
export type Stand = Point & { atPost: boolean };

const SEARCH_STEP = 4;   // px between the points tried along the line to the door

/** The ground people will not stand on: a circle round every picked flower, today's included. */
export function greyCores(s: Pick<GameState, 'flowers'>): Core[] {
  return s.flowers.filter(f => f.pickedDay !== null).map(f => ({ x: f.x, y: f.y, r: GREY_AVOID_RADIUS }));
}

/** Whether two people standing at `p` and `q` are drawn clear of each other (outside the STAND_APART ellipse). */
export const apart = (p: Point, q: Point): boolean => ((p.x - q.x) / STAND_APART_X) ** 2 + ((p.y - q.y) / STAND_APART_Y) ** 2 >= 1;

/** Whether someone can stand at `p`: on ground their feet fit, outside every grey core. */
export const clear = (p: Point, cores: Core[], map: TownMap): boolean => !blocked(p.x, p.y, map) && cores.every(c => Math.hypot(p.x - c.x, p.y - c.y) >= c.r);

/**
 * Where the person at `post` stands: the post if it is clear; else the nearest clear,
 * standable point on the line from the post towards their door, no more than STAND_SEARCH
 * along it; else null (they go indoors). `taken` are where others already stand: someone who
 * has stepped back keeps `apart` from all of them, and from them anyone keeps apart, but two
 * at their own posts may stand as near as the posts were placed (a pair placed to talk).
 */
/** A hive this tall (and this wide either side of its middle) hides the body of anyone standing just behind it. */
const HIVE_HIDES = { up: 70, side: 34 };
/** Whether someone at `p` would stand just behind one of the hives, their head showing over its roof. */
export const behindHive = (p: Point, map: TownMap): boolean =>
  [map.hive, ...map.hives].some(h => Math.abs(p.x - h.x) < HIVE_HIDES.side && p.y < h.y && p.y > h.y - HIVE_HIDES.up);

export function standFor(post: Post, cores: Core[], map: TownMap, taken: readonly Stand[] = []): Point | null {
  const free = (p: Point, atPost: boolean) => clear(p, cores, map) && (atPost || !behindHive(p, map)) && taken.every(q => (atPost && q.atPost) || apart(p, q));
  if (free(post, true)) return { x: post.x, y: post.y };
  const dx = post.door.x - post.x, dy = post.door.y - post.y, len = Math.hypot(dx, dy);
  const reach = Math.min(STAND_SEARCH, len);
  for (let d = SEARCH_STEP; d < reach + SEARCH_STEP; d += SEARCH_STEP) {
    const k = Math.min(d, reach) / (len || 1), p = { x: post.x + dx * k, y: post.y + dy * k };
    if (free(p, false)) return p;
  }
  return null;
}

/** Where each of `posts` stands (null: indoors), in the posts' order, each keeping clear of those placed before. */
export function standAll(posts: readonly Post[], cores: Core[], map: TownMap): (Point | null)[] {
  const taken: Stand[] = [];
  return posts.map(post => {
    const at = standFor(post, cores, map, taken);
    if (at) taken.push({ ...at, atPost: at.x === post.x && at.y === post.y });
    return at;
  });
}
