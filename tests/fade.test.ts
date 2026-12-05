import { fadedPixel } from '../src/render/fade';
test('white stays light but dimmed', () => { expect(fadedPixel(255, 255, 255)).toEqual([186, 186, 186]); });
test('mid grey is only dimmed', () => { expect(fadedPixel(128, 128, 128)).toEqual([102, 102, 102]); });
test('colour is removed', () => { const [r, g, b] = fadedPixel(234, 79, 58); expect(r).toBe(g); expect(g).toBe(b); });
test('never out of range', () => { for (const v of [0, 255]) for (const c of fadedPixel(v, v, v)) { expect(c).toBeGreaterThanOrEqual(0); expect(c).toBeLessThanOrEqual(255); } });
