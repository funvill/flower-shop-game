/**
 * The cart's road through a town, and where the eight stand to wave her off
 * (and, at the very end, in): along the edges of that road, on ground anyone
 * could stand on, never under the cart or in the way of her walking beside it.
 * Pure.
 */
import { H, WAVE_FIRST, WAVE_STEP, WAVE_GAP } from '../config';
import type { TownMap } from './towns';
import { blocked } from './movement';
import { CART_W, CART_H, SELLER_H } from './placement';

type Point = { x: number; y: number };

const SELLER_W = 70;                         // her width in the meadow, as placement.ts keeps flowers clear of it
const PERSON_HALF_W = 30, PERSON_H = 100;    // one of the eight in the meadow, roughly
const CLEAR_PAD = 6;                         // px more than touching
const SAMPLE = 4;                            // px between the points of the road tested
const SIDE_MIN = 20, SIDE_MAX = 240, SIDE_STEP = 8;   // px out from the road's middle tried for a place

/** The cart's road in, from wholly below the bottom edge to its spot; out is the same road backwards. */
export function cartRoad(m: TownMap): Point[] {
  const pts = m.arrivalPath.map(([x, y]) => ({ x, y }));
  return [{ x: pts[0].x, y: H + CART_H + 20 }, ...pts];
}

/** Where she walks beside the cart on the road: offset from the cart's base centre. She ends on the town's start. */
export function besideCart(m: TownMap): { dx: number; dy: number } {
  return { dx: m.start.x - m.cartSpot.x, dy: m.start.y - m.cartSpot.y };
}

/** Whether a person with feet at `p` stands clear of the cart and of her wherever they are on the road. */
function offRoad(p: Point, road: Point[], beside: { dx: number; dy: number }): boolean {
  const overlaps = (cx: number, cy: number, w: number, h: number) =>
    p.x + PERSON_HALF_W + CLEAR_PAD > cx - w / 2 && p.x - PERSON_HALF_W - CLEAR_PAD < cx + w / 2 &&
    p.y + CLEAR_PAD > cy - h && p.y - PERSON_H - CLEAR_PAD < cy;
  for (let i = 1; i < road.length; i++) {
    const a = road[i - 1], b = road[i], n = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / SAMPLE));
    for (let k = 0; k <= n; k++) {
      const cx = a.x + (b.x - a.x) * k / n, cy = a.y + (b.y - a.y) * k / n;
      if (overlaps(cx, cy, CART_W, CART_H) || overlaps(cx + beside.dx, cy + beside.dy, SELLER_W, SELLER_H)) return false;
    }
  }
  return true;
}

/**
 * Eight places, one per person (index = person id), along both edges of the
 * cart's road: back from the cart's spot every WAVE_STEP px, on each side the
 * nearest standable ground clear of the road, no two within WAVE_GAP. Each
 * person is given the free place nearest their own door.
 */
export function wavingPlaces(m: TownMap): Point[] {
  const road = cartRoad(m), beside = besideCart(m);
  const places: Point[] = [];
  const free = (p: Point) => !blocked(p.x, p.y, m) && places.every(q => Math.hypot(p.x - q.x, p.y - q.y) >= WAVE_GAP) && offRoad(p, road, beside);
  let back = WAVE_FIRST;
  for (let i = road.length - 1; i > 0 && places.length < 8; i--) {
    const a = road[i], b = road[i - 1], len = Math.hypot(b.x - a.x, b.y - a.y);
    if (!len) continue;
    const ux = (b.x - a.x) / len, uy = (b.y - a.y) / len;
    for (; back <= len && places.length < 8; back += WAVE_STEP) {
      const at = { x: a.x + ux * back, y: a.y + uy * back };
      if (at.y > H) break;                     // the road below the bottom edge
      for (const side of [1, -1]) {
        for (let out = SIDE_MIN; out <= SIDE_MAX; out += SIDE_STEP) {
          const p = { x: Math.round(at.x - uy * out * side), y: Math.round(at.y + ux * out * side) };
          if (free(p)) { if (places.length < 8) places.push(p); break; }
        }
      }
    }
    back -= len;
  }
  if (places.length < 8) throw new Error(`wavingPlaces: only ${places.length} of 8 places fit beside the road`);
  // Each person, nearest pair first, to the free place closest to their door.
  const byPerson: Point[] = new Array(8);
  const pairs = m.posts.flatMap(post => places.map((p, k) => ({ person: post.person, k, d: Math.hypot(p.x - post.door.x, p.y - post.door.y) })))
    .sort((a, b) => a.d - b.d || a.person - b.person || a.k - b.k);
  const used = new Set<number>();
  for (const { person, k } of pairs) {
    if (byPerson[person] || used.has(k)) continue;
    byPerson[person] = places[k]; used.add(k);
  }
  return byPerson;
}
