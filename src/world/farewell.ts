/**
 * The cart's road through a town, and where the eight stand to wave her off:
 * along the edges of that road, on ground anyone
 * could stand on, never under the cart or in the way of her walking beside it.
 * Pure.
 */
import { H, WAVE_APART_X, WAVE_APART_Y, WAVE_FIRST, WAVE_STEP, WAVE_GAP, WAVE_SIDE_MIN, WAVE_SIDE_MAX, WAVE_SIDE_STEP, CART_WHEEL_PX } from '../config';
import type { TownMap } from './towns';
import { blocked } from './movement';
import { CART_W, CART_H, SELLER_H, SELLER_W } from './placement';
import { CAST } from '../story/script';

type Point = { x: number; y: number };

const PERSON_HALF_W = 30, PERSON_H = 100;    // one of the eight in the meadow, roughly
const CLEAR_PAD = 6;                         // px more than touching
const SAMPLE = 4;                            // px between the points of the road tested

/** The cart's road in, from wholly below the bottom edge to its spot; out is the same road backwards. */
export function cartRoad(m: TownMap): Point[] {
  const pts = m.arrivalPath.map(([x, y]) => ({ x, y }));
  return [{ x: pts[0].x, y: H + CART_H + 20 }, ...pts];
}

/**
 * The cart's picture as it rolls the way (dx, dy): always the one with its handles behind it, where she walks pushing
 * it. Going up the road its handles face us ('down'); going down they point away ('up'); going across, side on with
 * them on the side it has come from. Its wheels turn with the road gone by.
 */
export function cartRolling(dx: number, dy: number, rolled: number): string {
  const way = Math.abs(dy) > Math.abs(dx) ? (dy < 0 ? 'down' : 'up') : dx < 0 ? 'right' : 'left';
  return `cart-roll-${way}-${Math.floor(rolled / CART_WHEEL_PX) % 2}`;
}

// How far back along the road her feet are from the cart's base centre as she pushes it, so her hands are on its handles:
// going across they stick out behind it; going up she stands below them; going down, behind it and above.
const PUSH_ACROSS = 82, PUSH_UP = 46, PUSH_DOWN = 56;
const PUSH_CHORD = 60;   // px of road over which the way it is going is judged, so she does not jump where the road bends

/** The point `s` px along a road (a line through `points`), carried on straight past either end. */
export function roadPoint(points: Point[], s: number): Point {
  let left = s;
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1], b = points[i], len = Math.hypot(b.x - a.x, b.y - a.y) || 1;
    if (left <= len || i === points.length - 1) return { x: a.x + (b.x - a.x) * left / len, y: a.y + (b.y - a.y) * left / len };
    left -= len;
  }
  return { ...points[0] };
}

/** Where her feet are as she pushes the cart whose base is `s` px along `road`, going along it (`sign` 1) or back (-1). */
export function pusherAt(road: Point[], s: number, sign: 1 | -1): Point {
  const a = roadPoint(road, s - sign * PUSH_CHORD), b = roadPoint(road, s);
  const tx = b.x - a.x, ty = b.y - a.y, len2 = tx * tx + ty * ty || 1;
  const back = (PUSH_ACROSS * tx * tx + (ty < 0 ? PUSH_UP : PUSH_DOWN) * ty * ty) / len2;
  return roadPoint(road, s - sign * back);
}

/** The length of a road. */
export const roadLength = (points: Point[]): number => points.slice(1).reduce((sum, p, i) => sum + Math.hypot(p.x - points[i].x, p.y - points[i].y), 0);

/** Whether a person with feet at `p` stands clear of the cart, and of her pushing it either way, wherever they are on the road. */
function offRoad(p: Point, road: Point[]): boolean {
  const overlaps = (c: Point, w: number, h: number) =>
    p.x + PERSON_HALF_W + CLEAR_PAD > c.x - w / 2 && p.x - PERSON_HALF_W - CLEAR_PAD < c.x + w / 2 &&
    p.y + CLEAR_PAD > c.y - h && p.y - PERSON_H - CLEAR_PAD < c.y;
  const length = roadLength(road);
  for (let s = 0; s <= length + SAMPLE; s += SAMPLE) {
    const at = Math.min(s, length);
    if (overlaps(roadPoint(road, at), CART_W, CART_H)) return false;
    if (overlaps(pusherAt(road, at, 1), SELLER_W, SELLER_H) || overlaps(pusherAt(road, at, -1), SELLER_W, SELLER_H)) return false;
  }
  return true;
}

const EVERYONE = CAST.length;

/**
 * Eight places, one per person (index = person id), along both edges of the
 * cart's road: back from the cart's spot every WAVE_STEP px, on each side the
 * nearest standable ground clear of the road, no two within WAVE_GAP or close
 * enough that one hides the other. Each
 * person is given the free place nearest their own door.
 */
export function wavingPlaces(m: TownMap): Point[] {
  const road = cartRoad(m);
  const places: Point[] = [];
  // Apart enough that neither hides the other: a body's width across, or most of a height up or down the meadow.
  const apart = (p: Point, q: Point) => Math.abs(p.x - q.x) >= WAVE_APART_X || Math.abs(p.y - q.y) >= WAVE_APART_Y;
  const free = (p: Point) => !blocked(p.x, p.y, m) && places.every(q => Math.hypot(p.x - q.x, p.y - q.y) >= WAVE_GAP && apart(p, q)) && offRoad(p, road);
  let back = WAVE_FIRST;
  for (let i = road.length - 1; i > 0 && places.length < EVERYONE; i--) {
    const a = road[i], b = road[i - 1], len = Math.hypot(b.x - a.x, b.y - a.y);
    if (!len) continue;
    const ux = (b.x - a.x) / len, uy = (b.y - a.y) / len;
    for (; back <= len && places.length < EVERYONE; back += WAVE_STEP) {
      const at = { x: a.x + ux * back, y: a.y + uy * back };
      if (at.y > H) break;                     // the road below the bottom edge
      for (const side of [1, -1]) {
        for (let out = WAVE_SIDE_MIN; out <= WAVE_SIDE_MAX; out += WAVE_SIDE_STEP) {
          const p = { x: Math.round(at.x - uy * out * side), y: Math.round(at.y + ux * out * side) };
          if (free(p)) { if (places.length < EVERYONE) places.push(p); break; }
        }
      }
    }
    back -= len;
  }
  if (places.length < EVERYONE) throw new Error(`wavingPlaces: only ${places.length} of ${EVERYONE} places fit beside the road`);
  // Each person, nearest pair first, to the free place closest to their door.
  const byPerson: Point[] = new Array(EVERYONE);
  const pairs = m.posts.flatMap(post => places.map((p, k) => ({ person: post.person, k, d: Math.hypot(p.x - post.door.x, p.y - post.door.y) })))
    .sort((a, b) => a.d - b.d || a.person - b.person || a.k - b.k);
  const used = new Set<number>();
  for (const { person, k } of pairs) {
    if (byPerson[person] || used.has(k)) continue;
    byPerson[person] = places[k]; used.add(k);
  }
  return byPerson;
}
