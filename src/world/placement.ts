import { TOTAL, FLOWER_KINDS, FLOWER_SPACING, PATCH_RADIUS, LUCY_TYPE } from '../config';
import { rng } from '../rng';
import type { Flower } from '../state/game';
import type { TownMap } from './towns';
import { blocked, FEET_HALF_WIDTH, FEET_DEPTH } from './movement';

const NO_PLANT_PAD = 28, START_CLEARANCE = 70;
/** No flower within this far of the cart's solid at the sides and below, or this far above it. */
export const CART_PAD_SIDES = 40, CART_PAD_TOP = 90;
// No flower beside her at the cart: its rectangle (base centre on the point) must stay clear of hers (base centre on the start), padded.
/** How tall a growing flower and she are drawn in the meadow, in game pixels. */
export const FLOWER_H = 56, SELLER_H = 108;
/** How big the cart is drawn in the meadow, its base centre on its point. */
export const CART_W = 150, CART_H = 135;
/** How wide she is in the meadow, for keeping things clear of her. */
export const SELLER_W = 70;
const FLOWER_W = 50, SELLER_PAD = 10;
const ANCHOR_SEARCH = 180, ANCHOR_TRIES = 200, FILL_TRIES = 20000;

/**
 * Places exactly TOTAL flowers, the same for the same seed and map: first the
 * town's owned three on their own points (flowers 0, 1, 2), then inside the
 * planting bounds near every decay spot's anchor, then anywhere.
 */
export function placeFlowers(seed: number, map: TownMap): Flower[] {
  const random = rng(seed);
  // The owned three are placed by hand, so the planting rules do not apply to them; only that she could stand on them.
  for (const o of map.owned) if (blocked(o.x, o.y, map)) throw new Error(`placeFlowers: the ${o.kind} at ${o.x}, ${o.y} is on blocked ground`);
  const points: { x: number; y: number }[] = map.owned.map(o => ({ x: o.x, y: o.y }));
  const [bx0, by0, bx1, by1] = map.plantBounds;
  const { cartSolid, start } = map;

  const besideHer = (x: number, y: number) =>
    x + FLOWER_W / 2 > start.x - SELLER_W / 2 - SELLER_PAD && x - FLOWER_W / 2 < start.x + SELLER_W / 2 + SELLER_PAD &&
    y > start.y - SELLER_H - SELLER_PAD && y - FLOWER_H < start.y + SELLER_PAD;

  const valid = (x: number, y: number) =>
    x - FEET_HALF_WIDTH >= bx0 && x + FEET_HALF_WIDTH <= bx1 && y - FEET_DEPTH >= by0 && y <= by1 &&
    !blocked(x, y, map) &&
    !map.noPlant.some(r => x > r[0] - NO_PLANT_PAD && x < r[2] + NO_PLANT_PAD && y > r[1] - NO_PLANT_PAD && y < r[3] + NO_PLANT_PAD) &&
    Math.hypot(x - start.x, y - start.y) >= START_CLEARANCE && !besideHer(x, y) &&
    !(x > cartSolid[0] - CART_PAD_SIDES && x < cartSolid[2] + CART_PAD_SIDES && y > cartSolid[1] - CART_PAD_TOP && y < cartSolid[3] + CART_PAD_SIDES) &&
    points.every(p => Math.hypot(p.x - x, p.y - y) >= FLOWER_SPACING);

  for (const s of map.decaySpots) {
    if (points.length >= TOTAL) break;
    if (points.some(p => Math.hypot(p.x - s.ax, p.y - s.ay) <= PATCH_RADIUS - 20)) continue;
    for (let i = 0; i < ANCHOR_TRIES; i++) {
      const angle = random() * Math.PI * 2, r = ANCHOR_SEARCH * Math.sqrt(random());
      const x = Math.round(s.ax + Math.cos(angle) * r), y = Math.round(s.ay + Math.sin(angle) * r);
      if (valid(x, y)) { points.push({ x, y }); break; }
    }
  }

  for (let i = 0; i < FILL_TRIES && points.length < TOTAL; i++) {
    const x = Math.round(bx0 + random() * (bx1 - bx0)), y = Math.round(by0 + random() * (by1 - by0));
    if (valid(x, y)) points.push({ x, y });
  }

  if (points.length < TOTAL) throw new Error(`placeFlowers: only ${points.length} of ${TOTAL} flowers fit`);
  const kinds = kindsFor(seed);
  return points.map((p, index) => ({ id: index, x: p.x, y: p.y, type: kinds[index], pickedDay: null, pickedSlot: null }));
}

/**
 * What grows at each of a town's places, no two alike: Lucy's sunflower in her patch, the red poppy on the grave and
 * the cornflower in the window box in every town, and the rest drawn by the town's seed from all the other kinds.
 */
function kindsFor(seed: number): number[] {
  const own = [LUCY_TYPE, 1, 2], random = rng(seed * 31 + 7);   // its own draw, so the places do not move
  const rest = Array.from({ length: FLOWER_KINDS }, (_, k) => k).filter(k => !own.includes(k));
  for (let i = rest.length - 1; i > 0; i--) { const j = Math.floor(random() * (i + 1)); [rest[i], rest[j]] = [rest[j], rest[i]]; }
  return [...own, ...rest].slice(0, TOTAL);
}
