import { TOTAL, FLOWER_TYPES, FLOWER_SPACING, PATCH_RADIUS } from '../config';
import { rng } from '../rng';
import type { Flower } from '../state/game';
import { CART_SOLID, DECAY_SPOTS, NO_PLANT, PLANT_BOUNDS, START } from './meadow';
import { blocked, FEET_HALF_WIDTH, FEET_DEPTH } from './movement';

const NO_PLANT_PAD = 28, START_CLEARANCE = 70;
const CART_PAD_SIDES = 40, CART_PAD_TOP = 90;
const ANCHOR_SEARCH = 180, ANCHOR_TRIES = 200, FILL_TRIES = 20000;

/** Places exactly TOTAL flowers inside PLANT_BOUNDS, the same for the same seed; first near every decay spot's anchor, then anywhere. */
export function placeFlowers(seed: number): Flower[] {
  const random = rng(seed);
  const points: { x: number; y: number }[] = [];
  const [bx0, by0, bx1, by1] = PLANT_BOUNDS;

  const valid = (x: number, y: number) =>
    x - FEET_HALF_WIDTH >= bx0 && x + FEET_HALF_WIDTH <= bx1 && y - FEET_DEPTH >= by0 && y <= by1 &&
    !blocked(x, y) &&
    !NO_PLANT.some(r => x > r[0] - NO_PLANT_PAD && x < r[2] + NO_PLANT_PAD && y > r[1] - NO_PLANT_PAD && y < r[3] + NO_PLANT_PAD) &&
    Math.hypot(x - START.x, y - START.y) >= START_CLEARANCE &&
    !(x > CART_SOLID[0] - CART_PAD_SIDES && x < CART_SOLID[2] + CART_PAD_SIDES && y > CART_SOLID[1] - CART_PAD_TOP && y < CART_SOLID[3] + CART_PAD_SIDES) &&
    points.every(p => Math.hypot(p.x - x, p.y - y) >= FLOWER_SPACING);

  for (const s of DECAY_SPOTS) {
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
  return points.map((p, index) => ({ id: index, x: p.x, y: p.y, type: index % FLOWER_TYPES, pickedDay: null }));
}
