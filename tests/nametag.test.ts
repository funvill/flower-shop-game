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

import { hoverFlowerName } from '../src/content/names';
import { SCRIPT } from '../src/story/script';
import { LUCY_TYPE } from '../src/config';

test("Lucy's flower is shown with the name she gave it from the morning after she tells the seller", () => {
  const told = SCRIPT.findIndex(d => d.queue.some(t => t.person === 0 && t.more?.reply.startsWith('Sunny.'))) + 1;
  expect(told).toBe(4);
  for (let day = 1; day <= told; day++) expect(hoverFlowerName(LUCY_TYPE, day)).toBe("Lucy's sunflower");
  expect(hoverFlowerName(LUCY_TYPE, told + 1)).toBe('Lucy\'s sunflower "Sunny"');
  expect(hoverFlowerName(0, told + 1)).toBe('white daisy');
});
