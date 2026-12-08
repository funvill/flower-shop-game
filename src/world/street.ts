/**
 * Where things stand on the street (the afternoon): the cart, the seller
 * behind it, the queue, and the disrepair that grows day by day. Positions
 * were authored against the first background `stall.jpg`; `street` is cut to line up with it (scripts/cut-sprites.mjs).
 */
import type { DecayKind } from './meadow';
import type { RoofKind } from '../art/manifest';

/** The cart sprite's base centre: the left third, over the painted stall. */
export const CART = { x: 252, y: 545 };
/** Her feet: in front of her cart, by the ends of its shafts, between it and the head of the queue. */
export const SELLER = { x: 515, y: 585 };   // her feet on the queue's line (QUEUE_Y)
/**
 * The six flower places on the counter, left to right: where each unsold flower's feet stand.
 * Packed close on the left of the counter so that, even drawn 110 wide, none reaches her
 * (her sprite is about 147 wide at the cart).
 */
export const SHELF: { x: number; y: number }[] = [0, 1, 2, 3, 4, 5].map(i => ({ x: 88 + i * 42, y: CART.y - 150 }));
/** How tall a flower stands on the shelf: three quarters of the 130 its picture was sized for, to suit the cart. */
export const SHELF_FLOWER_H = 98;
/** Where the villagers' feet are while they queue. */
export const QUEUE_Y = 585;

/** x of queue place `i`; place 0 is at the cart, the line runs right and off the screen. */
export function slot(i: number): number {
  return 640 + i * 132;
}

/** `roof`: as DecaySpot's. */
export interface StreetSpot { id: number; kind: DecayKind; x: number; y: number; w: number; h: number; stage: 1 | 2 | 3; roof?: RoofKind; }

type Spec = [kind: DecayKind, x: number, y: number, w: number, h: number, stage: 1 | 2 | 3];

// x, y is the centre of the feature the overlay covers.
const SPECS: Spec[] = [
  // Stage 1: weeds at the road edge, one boarded window.
  ['grass', 560, 332, 70, 50, 1],
  ['grass', 1290, 326, 70, 50, 1],
  ['grass', 1190, 612, 70, 50, 1],   // by the hedge behind the queue's tail, clear of the gift heap
  ['window', 660, 210, 50, 60, 1],
  // Stage 2: more windows, a door, long grass.
  ['window', 838, 210, 50, 60, 2],
  ['window', 1274, 210, 50, 60, 2],
  ['door', 745, 223, 96, 110, 2],
  ['grass', 960, 330, 70, 50, 2],
  ['grass', 90, 610, 70, 50, 2],
  ['grass', 1300, 618, 70, 50, 2],
  // Stage 3: every remaining window and door, the roofs.
  ['window', 1094, 212, 50, 60, 3],
  ['window', 1185, 88, 50, 60, 3],
  ['door', 1181, 223, 96, 110, 3],
  ['roof', 852, 60, 120, 64, 3],
  ['roof', 1108, 38, 110, 56, 3],
  ['grass', 1180, 318, 70, 50, 3],
];

/** What each cottage's roof is made of, by its roof spot's x: red tile on the left, slate on the right. */
const ROOF_OF: Record<number, RoofKind> = { 852: 'street-red', 1108: 'street-slate' };
/** Shown when `streetStage(day) >= stage`. */
export const STREET_SPOTS: StreetSpot[] = SPECS.map(([kind, x, y, w, h, stage], id) => ({ id, kind, x, y, w, h, stage, ...(kind === 'roof' ? { roof: ROOF_OF[x] } : {}) }));

/**
 * Where each gift she is given comes to rest, in the order they are given in a town: one heap on the road in front
 * of the cart, against its wheels, beside where she stands, all of it on the road above the grass. The first six lie along the ground and each row after is
 * shorter and rests on the one below, so the heap grows upwards. A town gives sixteen. A gift is drawn about 44 px
 * across (its GIFT_SIZE times that), centred on its place; the heap stays clear of her and of the shelf.
 */
const PILE = { x: 236, y: 544, dx: 30, dy: 20, rows: [7, 6, 3] };   // low and wide, so it stays below the wheel's hub
export const GIFT_SPOTS: { x: number; y: number }[] = PILE.rows.flatMap((n, r) =>
  Array.from({ length: n }, (_, i) => ({ x: PILE.x + (i - (n - 1) / 2) * PILE.dx, y: PILE.y - r * PILE.dy })));

/**
 * The cottage windows in the street picture: STREET_SPOTS' windows (the size of their boards, a little
 * larger than the glass), in the order they stay lit as the evenings darken: the last to be boarded first.
 */
export const STREET_WINDOWS: StreetSpot[] = STREET_SPOTS
  .filter(s => s.kind === 'window')
  .sort((a, b) => b.stage - a.stage || b.id - a.id);

/** Where each of the street's three trees has its roots (the middle of its foot). */
export const STREET_TREES = [{ x: 558, y: 308 }, { x: 1023, y: 308 }, { x: 1364, y: 308 }];
