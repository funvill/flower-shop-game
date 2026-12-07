/**
 * The gifts on her cart, drawn the same wherever the cart is: on the street at
 * full size, and in the meadow small. Places are the street's (GIFT_SPOTS,
 * round CART); another cart is drawn `scale` times as big with its base
 * centre at `at`, and its gifts follow it.
 */
import { CART, GIFT_SPOTS } from '../world/street';
import { imageSize, type Art } from '../art/loader';
import { GIFT_SIZE } from '../config';

type Point = { x: number; y: number };

/** The square an apple is drawn inside on the street's cart, and in a hand: as large as fits, its own shape kept. */
export const GIFT_PX = 44;

/** The square this gift is drawn inside on the street's cart and in a hand: GIFT_PX times its GIFT_SIZE. */
export const giftPx = (gift: string): number => GIFT_PX * (GIFT_SIZE[gift] ?? 1);

export function drawGift(ctx: CanvasRenderingContext2D, art: Art, gift: string, x: number, y: number, px = giftPx(gift)): void {
  const img = art.get(`gift-${gift}`), s = imageSize(img), k = px / Math.max(s.w, s.h, 1), w = s.w * k, h = s.h * k;
  ctx.drawImage(img, x - w / 2, y - h / 2, w, h);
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
    drawGift(ctx, art, gift, p.x, p.y, giftPx(gift) * scale);
  });
}

