/**
 * The gifts on her cart, drawn the same wherever the cart is: on the street at
 * full size, and in the meadow small. Places are the street's (GIFT_SPOTS,
 * HEAP, round CART); another cart is drawn `scale` times as big with its base
 * centre at `at`, and its gifts follow it.
 */
import { CART, GIFT_SPOTS, HEAP } from '../world/street';
import { assetDef } from '../art/manifest';
import type { Art } from '../art/loader';

type Point = { x: number; y: number };

/** How wide a gift is drawn on the street's cart, and in a hand. */
export const GIFT_PX = 44;
const HEAP_SCALE = [1, 1, 1.25, 1.25];   // by towns played; none is drawn for none

export function drawGift(ctx: CanvasRenderingContext2D, art: Art, gift: string, x: number, y: number, px = GIFT_PX): void {
  ctx.drawImage(art.get(`gift-${gift}`), x - px / 2, y - px / 2, px, px);
}

const placed = (p: Point, at: Point, scale: number): Point => ({ x: at.x + (p.x - CART.x) * scale, y: at.y + (p.y - CART.y) * scale });

/** Where the `k`-th gift of a town rests on a cart at `at`, `scale` times the street's. */
export function giftPlace(k: number, at: Point = CART, scale = 1): Point {
  return placed(GIFT_SPOTS[k % GIFT_SPOTS.length], at, scale);
}

/** This town's gifts, each in its place; `skip` is a place left empty (a gift still in a hand or in the air). */
export function drawCartGifts(ctx: CanvasRenderingContext2D, art: Art, gifts: string[], at: Point = CART, scale = 1, skip = -1): void {
  gifts.forEach((gift, k) => {
    if (k === skip) return;
    const p = giftPlace(k, at, scale);
    drawGift(ctx, art, gift, p.x, p.y, GIFT_PX * scale);
  });
}

/** The covered heap of the gifts from the towns already left, a little bigger after two. */
export function drawHeap(ctx: CanvasRenderingContext2D, art: Art, townsPlayed: number, at: Point = CART, scale = 1): void {
  if (townsPlayed <= 0) return;
  const def = assetDef('gift-heap'), k = HEAP_SCALE[Math.min(townsPlayed, HEAP_SCALE.length - 1)] * scale, p = placed(HEAP, at, scale);
  ctx.drawImage(art.get('gift-heap'), p.x - def.w * k / 2, p.y - def.h * k, def.w * k, def.h * k);
}
