import { tagPlace, tagText } from '../src/ui/nametag';
import { W } from '../src/config';
import { FLOWER_NAMES } from '../src/content/names';
import { CAST } from '../src/story/script';

test('a name tag sits above the pointer, centred, and stays on screen', () => {
  const mid = tagPlace(80, 600, 300);
  expect(mid.x + 40).toBe(600);
  expect(mid.y).toBeLessThan(300);
  for (const x of [0, 5, 700, W - 3, W]) for (const y of [0, 10, 400, 760]) {
    const p = tagPlace(120, x, y);
    expect(p.x).toBeGreaterThanOrEqual(0); expect(p.x + 120).toBeLessThanOrEqual(W); expect(p.y).toBeGreaterThanOrEqual(0);
  }
  expect(tagPlace(80, 600, 4).y).toBeGreaterThan(4);   // no room above: below the pointer
});

test('names are shown with a capital, and carry no number', () => {
  expect(tagText('white daisy')).toBe('White daisy');
  for (const n of [...FLOWER_NAMES, ...CAST.map(p => p.name)]) { expect(tagText(n)).toMatch(/^[A-Z]/); expect(n).not.toMatch(/\d/); }
});
