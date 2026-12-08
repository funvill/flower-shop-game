import { GIFT_SPOTS, SELLER, SHELF, STREET_SPOTS, STREET_WINDOWS, slot } from '../src/world/street';
import { giftsGiven } from '../src/story/story';
import { DAYS, QUEUE, W, H } from '../src/config';
import { assetDef } from '../src/art/manifest';
test('street decay grows by stage', () => { expect([1, 2, 3].map(s => STREET_SPOTS.filter(x => x.stage === s).length)).toEqual([4, 6, 6]); });
test('queue places run rightwards off the screen', () => { expect(slot(0)).toBe(640); expect(slot(7)).toBeGreaterThan(1376); });

test('six shelf places on the cart, left to right', () => {
  expect(SHELF).toHaveLength(6);
  for (let i = 1; i < SHELF.length; i++) expect(SHELF[i].x).toBeGreaterThan(SHELF[i - 1].x);
});
// Drawn rectangles, standing on their feet. The brief's sizes, or the real art's where it is larger:
// the widest flower is 74 wide at 130 high, the seller's front sprite as wide as its manifest entry at 232 high.
const FLOWER = { w: 110, h: 130 }, HER = { w: Math.max(130, assetDef('seller-empty-front').w * 232 / assetDef('seller-empty-front').h), h: 232 };
const rect = (x: number, feet: number, s: { w: number; h: number }) => ({ x0: x - s.w / 2, x1: x + s.w / 2, y0: feet - s.h, y1: feet });
const meet = (a: ReturnType<typeof rect>, b: ReturnType<typeof rect>) => a.x0 < b.x1 && b.x0 < a.x1 && a.y0 < b.y1 && b.y0 < a.y1;
test('she stands in front of her cart, clear of the queue', () => {
  expect(SELLER.y).toBeGreaterThan(545);   // below the cart's base
  expect(SELLER.x + HER.w / 2).toBeLessThan(slot(0) - 20);
});
test('no flower on the shelf overlaps the seller', () => {
  const her = rect(SELLER.x, SELLER.y, HER);
  for (const p of SHELF) expect(meet(rect(p.x, p.y, FLOWER), her)).toBe(false);
});

// A gift on the cart is drawn about this big, centred on its spot.
const GIFT = { w: 44, h: 44 };
const giftRect = (p: { x: number; y: number }) => rect(p.x, p.y + GIFT.h / 2, GIFT);
test('there is a place on the cart for every gift a town gives', () => {
  expect(GIFT_SPOTS.length).toBeGreaterThanOrEqual(16);
  expect(GIFT_SPOTS.length).toBeGreaterThanOrEqual(giftsGiven(DAYS, QUEUE).length);
});
test('no gift place covers the seller or a shelf flower', () => {
  const her = rect(SELLER.x, SELLER.y, HER);
  for (const g of GIFT_SPOTS) {
    expect(meet(giftRect(g), her), `${g.x},${g.y} meets her`).toBe(false);
    for (const p of SHELF) expect(meet(giftRect(g), rect(p.x, p.y, FLOWER)), `${g.x},${g.y} meets a flower`).toBe(false);
  }
});
test('the gifts make one heap by the cart: no two in the same place, all close together, below the shelf', () => {
  for (let i = 0; i < GIFT_SPOTS.length; i++) for (let j = i + 1; j < GIFT_SPOTS.length; j++) {
    const a = GIFT_SPOTS[i], b = GIFT_SPOTS[j];
    expect(Math.hypot(a.x - b.x, a.y - b.y), `${i} and ${j}`).toBeGreaterThanOrEqual(24);
    expect(Math.hypot(a.x - b.x, a.y - b.y), `${i} and ${j}`).toBeLessThanOrEqual(200);
    expect(a.y - GIFT.h / 2).toBeGreaterThan(SHELF[0].y);
  }
});
test('gift places and the windows are on screen', () => {
  for (const g of GIFT_SPOTS) { expect(g.x).toBeGreaterThan(0); expect(g.x).toBeLessThan(W); expect(g.y).toBeGreaterThan(0); expect(g.y).toBeLessThan(H); }
  expect(STREET_WINDOWS.length).toBeGreaterThanOrEqual(5);
  for (const w of STREET_WINDOWS) { expect(w.x - w.w / 2).toBeGreaterThanOrEqual(0); expect(w.x + w.w / 2).toBeLessThanOrEqual(W); }
});
