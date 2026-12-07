import cutter from '../scripts/cut-sprites.mjs?raw';
import { GIFTS } from '../src/story/script';

/** Every gift-* art id the cutter names: written out whole, or as a list of gift ids mapped to `gift-${g}`. */
function cutterGiftIds(source: string): string[] {
  const ids = [...source.matchAll(/'gift-([a-z-]+)'/g)].map(m => m[1]);
  for (const m of source.matchAll(/\[([^[\]]*)\]\s*\.map\(\s*g\s*=>\s*`gift-\$\{g\}`\s*\)/g)) {
    ids.push(...[...m[1].matchAll(/'([^']+)'/g)].map(x => x[1]));
  }
  return ids.map(id => `gift-${id}`);
}

test('the sprite cutter names every gift in GIFTS, and no other', () => {
  const named = cutterGiftIds(cutter);
  const again = ['gift-seeds'];   // a later sheet of its own replaces the torn twist in gifts-2
  expect(new Set(named).size).toBe(named.length - again.length);
  expect([...new Set(named)].sort()).toEqual(GIFTS.map(g => `gift-${g.id}`).sort());
});
