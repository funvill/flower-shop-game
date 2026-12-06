/**
 * The gifts on her cart, drawn the same wherever the cart is: on the street at
 * full size, and in the meadow small. Places are the street's (GIFT_SPOTS,
 * round CART); another cart is drawn `scale` times as big with its base
 * centre at `at`, and its gifts follow it.
 */
import { CART, GIFT_SPOTS } from '../world/street';
import type { Art } from '../art/loader';

type Point = { x: number; y: number };

/** How wide a gift is drawn on the street's cart, and in a hand. */
export const GIFT_PX = 44;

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

