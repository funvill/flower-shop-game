import { SELLER, SHELF, STREET_SPOTS, slot } from '../src/world/street';
import { LINES, NONE_LEFT, stageFor } from '../src/content/lines';
import { assetDef } from '../src/art/manifest';
test('street decay grows by stage', () => { expect([1, 2, 3].map(s => STREET_SPOTS.filter(x => x.stage === s).length)).toEqual([4, 6, 6]); });
test('queue places run rightwards off the screen', () => { expect(slot(0)).toBe(640); expect(slot(7)).toBeGreaterThan(1376); });
test('line stage by day', () => { expect([1, 2, 3, 4, 5].map(stageFor)).toEqual(['early', 'early', 'mid', 'mid', 'late']); });
test('there are lines for every stage', () => { for (const s of ['early', 'mid', 'late'] as const) { expect(LINES[s].length).toBeGreaterThanOrEqual(6); expect(NONE_LEFT[s].length).toBeGreaterThanOrEqual(2); } });

test('six shelf places on the cart, left to right', () => {
  expect(SHELF).toHaveLength(6);
  for (let i = 1; i < SHELF.length; i++) expect(SHELF[i].x).toBeGreaterThan(SHELF[i - 1].x);
});
// Drawn rectangles, standing on their feet. The brief's sizes, or the real art's where it is larger:
// the widest flower is 74 wide at 130 high, the seller's front sprite as wide as its manifest entry at 250 high.
const FLOWER = { w: 110, h: 130 }, HER = { w: Math.max(130, assetDef('seller-front').w), h: 250 };
const rect = (x: number, feet: number, s: { w: number; h: number }) => ({ x0: x - s.w / 2, x1: x + s.w / 2, y0: feet - s.h, y1: feet });
const meet = (a: ReturnType<typeof rect>, b: ReturnType<typeof rect>) => a.x0 < b.x1 && b.x0 < a.x1 && a.y0 < b.y1 && b.y0 < a.y1;
test('no flower on the shelf overlaps the seller', () => {
  const her = rect(SELLER.x, SELLER.y, HER);
  for (const p of SHELF) expect(meet(rect(p.x, p.y, FLOWER), her)).toBe(false);
});
