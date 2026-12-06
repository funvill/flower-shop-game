/**
 * Where things stand on the street (the afternoon): the cart, the seller
 * behind it, the queue, and the disrepair that grows day by day. Positions
 * are authored against the interim background `stall.jpg`.
 */
import type { DecayKind } from './meadow';

/** The cart sprite's base centre: the left third, over the painted stall. */
export const CART = { x: 252, y: 545 };
/** Her feet, behind the right end of the cart's counter, clear of every flower on the shelf. */
export const SELLER = { x: 430, y: 470 };
/**
 * The six flower places on the counter, left to right: where each unsold flower's feet stand.
 * Packed close on the left of the counter so that, even drawn 110 wide, none reaches her
 * (her sprite is about 147 wide at the cart).
 */
export const SHELF: { x: number; y: number }[] = [0, 1, 2, 3, 4, 5].map(i => ({ x: 88 + i * 42, y: CART.y - 150 }));
/** Where the villagers' feet are while they queue. */
export const QUEUE_Y = 585;

/** x of queue place `i`; place 0 is at the cart, the line runs right and off the screen. */
export function slot(i: number): number {
  return 640 + i * 132;
}

export interface StreetSpot { id: number; kind: DecayKind; x: number; y: number; w: number; h: number; stage: 1 | 2 | 3; }

type Spec = [kind: DecayKind, x: number, y: number, w: number, h: number, stage: 1 | 2 | 3];

// x, y is the centre of the feature the overlay covers.
const SPECS: Spec[] = [
  // Stage 1: weeds at the road edge, one boarded window.
  ['grass', 560, 332, 70, 50, 1],
  ['grass', 1290, 326, 70, 50, 1],
  ['grass', 330, 598, 70, 50, 1],
  ['window', 660, 210, 50, 60, 1],
  // Stage 2: more windows, a door, long grass.
  ['window', 838, 210, 50, 60, 2],
  ['window', 1274, 210, 50, 60, 2],
  ['door', 745, 223, 96, 110, 2],
  ['grass', 960, 330, 70, 50, 2],
  ['grass', 90, 610, 70, 50, 2],
  ['grass', 520, 616, 70, 50, 2],
  // Stage 3: every remaining window and door, the roofs.
  ['window', 1094, 212, 50, 60, 3],
  ['window', 1185, 88, 50, 60, 3],
  ['door', 1181, 223, 96, 110, 3],
  ['roof', 830, 62, 150, 80, 3],
  ['roof', 1080, 38, 140, 64, 3],
  ['grass', 1180, 318, 70, 50, 3],
];

/** Shown when `streetStage(day) >= stage`. */
export const STREET_SPOTS: StreetSpot[] = SPECS.map(([kind, x, y, w, h, stage], id) => ({ id, kind, x, y, w, h, stage }));

/**
 * Where each gift she is given comes to rest, in the order they are given in a town: first on the
 * cart's counter under the shelf, then in front of the cart, then on the road to her right.
 * A gift is drawn about 44 px across, centred on its place; none covers her or a shelf flower.
 */
export const GIFT_SPOTS: { x: number; y: number }[] = [
  ...[0, 1, 2, 3, 4, 5].map(i => ({ x: 70 + i * 50, y: 422 })),
  ...[0, 1, 2, 3, 4].map(i => ({ x: 95 + i * 50, y: 472 })),
  ...[0, 1, 2, 3, 4, 5, 6, 7, 8].map(i => ({ x: 70 + i * 50, y: 522 })),
  ...[0, 1, 2, 3, 4, 5, 6, 7, 8].map(i => ({ x: 95 + i * 50, y: 572 })),
];

/** The base centre of the heap of the earlier towns' gifts: on the road behind her, right of the cart. */
export const HEAP = { x: 560, y: 470 };

/**
 * The cottage windows in the street picture (centres and sizes, picture pixels), in the order they
 * stay lit as the evenings darken: the last to be boarded up first. The same windows as STREET_SPOTS.
 */
export const STREET_WINDOWS: { x: number; y: number; w: number; h: number }[] = [
  { x: 1185, y: 86, w: 42, h: 46 },
  { x: 1094, y: 210, w: 40, h: 48 },
  { x: 1272, y: 208, w: 42, h: 48 },
  { x: 838, y: 208, w: 42, h: 48 },
  { x: 660, y: 208, w: 42, h: 48 },
];
