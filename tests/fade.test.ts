import { fadedPixel, fadePixels, greyAt, keepAt, patchReach } from '../src/render/fade';
import { KEEP_FAR, KEEP_NEAR, PATCH_RADIUS } from '../src/config';
test('white stays light but dimmed', () => { expect(fadedPixel(255, 255, 255)).toEqual([186, 186, 186]); });
test('mid grey is only dimmed', () => { expect(fadedPixel(128, 128, 128)).toEqual([102, 102, 102]); });
test('colour is removed', () => { const [r, g, b] = fadedPixel(234, 79, 58); expect(r).toBe(g); expect(g).toBe(b); });
test('never out of range', () => { for (const v of [0, 255]) for (const c of fadedPixel(v, v, v)) { expect(c).toBeGreaterThanOrEqual(0); expect(c).toBeLessThanOrEqual(255); } });
test('a standing flower keeps all the grey off its foot, a little further out, none past its reach', () => {
  expect(keepAt(0)).toBe(KEEP_NEAR.strength);
  const mid = (KEEP_NEAR.radius + KEEP_FAR.radius) / 2;
  expect(keepAt(mid)).toBeGreaterThan(0); expect(keepAt(mid)).toBeLessThanOrEqual(KEEP_FAR.strength);
  expect(keepAt(KEEP_FAR.radius)).toBe(0);
});
test('the grey creeps out from where the flower was picked: nothing at first, then growing outward', () => {
  expect(patchReach(0).a).toBe(0);
  expect(patchReach(0.25).r).toBeLessThan(patchReach(0.75).r);
  expect(patchReach(1).r).toBe(PATCH_RADIUS);
  const at = (k: number, d: number) => greyAt(100 + d, 100, 0, [{ x: 100, y: 100, strength: k }]);
  expect(at(0.3, PATCH_RADIUS * 0.8)).toBe(0); expect(at(1, PATCH_RADIUS * 0.5)).toBe(1);
});
test('picking a flower never snaps the grey in: its own defence fades as its grey spreads', () => {
  const before = greyAt(100, 100, 0.4, [], [{ x: 100, y: 100 }]);
  const justPicked = greyAt(100, 100, 0.4, [{ x: 100, y: 100, strength: 0 }], [{ x: 100, y: 100, weight: 1 }]);
  expect(justPicked).toBeCloseTo(before);
});
test('standing flowers slow the grey but do not stop it, and keep it off their own feet', () => {
  const picked = { x: 100, y: 100, strength: 1 }, flower = { x: 100 + KEEP_NEAR.radius * 3, y: 100 };
  const between = 100 + KEEP_NEAR.radius * 1.5;
  expect(greyAt(between, 100, 0, [picked], [flower])).toBeGreaterThan(0.3);
  expect(greyAt(between, 100, 0, [picked], [flower])).toBeLessThan(greyAt(between, 100, 0, [picked]));
  expect(greyAt(flower.x, 100, 0, [picked], [flower])).toBe(0);
});
test('grey stays between none and all', () => { expect(greyAt(0, 0, 0.9, [{ x: 0, y: 0, strength: 1 }, { x: 5, y: 0, strength: 1 }])).toBe(1); expect(greyAt(0, 0, 0.1, [], [{ x: 0, y: 0 }, { x: 5, y: 0 }])).toBe(0); });

test('greying pixels in bulk matches greying them one by one, to within one level', () => {
  const px = new Uint8ClampedArray(4 * 512);
  for (let i = 0; i < px.length; i++) px[i] = (i * 97 + 13) % 256;
  const before = px.slice();
  fadePixels(px);
  for (let i = 0; i < px.length; i += 4) {
    const [v] = fadedPixel(before[i], before[i + 1], before[i + 2]);
    for (let c = 0; c < 3; c++) expect(Math.abs(px[i + c] - v)).toBeLessThanOrEqual(1);
    expect(px[i + 3]).toBe(before[i + 3]);
  }
});
