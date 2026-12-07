import { assetDef } from '../src/art/manifest';
import { FLOWER_KINDS } from '../src/config';
import { ASSETS, resolve } from '../src/art/manifest';
import { townMap, TOWNS } from '../src/world/towns';
import { CAST, GIFTS, SCRIPT } from '../src/story/script';
test('ids are unique', () => { expect(new Set(ASSETS.map(a => a.id)).size).toBe(ASSETS.length); });
test('every interim points at a real asset', () => { const ids = new Set(ASSETS.map(a => a.id)); for (const a of ASSETS) if (a.interim) expect(ids.has(a.interim)).toBe(true); });
test('every mirror image is of a real asset', () => { const ids = new Set(ASSETS.map(a => a.id)); for (const a of ASSETS) if (a.mirrorOf) expect(ids.has(a.mirrorOf)).toBe(true); });
test('every town background is an asset', () => { const ids = new Set(ASSETS.map(a => a.id)); for (let t = 0; t < TOWNS; t++) expect(ids.has(townMap(t).background)).toBe(true); });
test('every interim chain ends', () => {
  for (const a of ASSETS) {
    let at: string | undefined = a.id, steps = 0;
    while (at && steps <= ASSETS.length) { at = ASSETS.find(d => d.id === at)!.interim; steps++; }
    expect(at, `${a.id} never reaches the end of its interims`).toBeUndefined();
  }
});
test('the art still to make has its interims', () => {
  const interim = (id: string) => ASSETS.find(a => a.id === id)?.interim;
  for (let i = 0; i < 6; i++) expect(interim(`plate-${i}`)).toBe(`flower-${i}`);
  expect(interim('meadow-c')).toBe('meadow');
  expect(interim('seller-concerned-front')).toBe('seller-empty-front');
});
test('existing art is used as is', () => { expect(resolve('meadow', new Set(['meadow']))).toEqual({ use: 'meadow', placeholder: false }); });
test('missing art falls back to its interim', () => { expect(resolve('seller-concerned-front', new Set(['seller-empty-front']))).toEqual({ use: 'seller-empty-front', placeholder: false }); });
test('an interim may itself fall back to its own interim', () => { expect(resolve('tree-apple-2', new Set(['tree-apple-0']))).toEqual({ use: 'tree-apple-0', placeholder: false }); });
test('missing art with no interim becomes a placeholder', () => { expect(resolve('cart-open', new Set(['meadow']))).toEqual({ use: 'cart-open', placeholder: true }); });
test('missing art whose interim is also missing becomes a placeholder', () => { expect(resolve('street', new Set())).toEqual({ use: 'street', placeholder: true }); });
test('an unknown id is a programming error', () => { expect(() => resolve('nope', new Set())).toThrow(); });
test('every gift in the script, and every treasured thing, has a picture', () => {
  const ids = new Set(ASSETS.map(a => a.id));
  const gifts = [...SCRIPT.flatMap(d => d.queue.map(t => t.gift)).filter((g): g is string => g !== null), ...GIFTS.map(g => g.id), ...CAST.map(p => p.treasure)];
  for (const g of gifts) expect(ids.has(`gift-${g}`), g).toBe(true);
  expect(ASSETS.filter(a => a.id.startsWith('gift-')).map(a => a.id).sort()).toEqual(GIFTS.map(g => `gift-${g.id}`).sort());
});

test("props: a grave stone, a window box, Lucy's patch seeded then bare (no sprout stage), the bee hive, the easel and the bench", () => {
  expect(ASSETS.filter(a => a.id.startsWith('prop-')).map(a => [a.id, a.label])).toEqual([
    ['prop-grave', 'grave'], ['prop-box', 'window box'], ['prop-patch-0', 'seeds'], ['prop-patch-1', 'patch'], ['prop-hive', 'bee hive'], ['prop-easel', 'easel'], ['prop-easel-blank', 'blank easel'], ['prop-bench', 'bench'],
  ]);
});

test('every kind of flower has its picture, growing and cut, and its plate', () => {
  for (let k = 0; k < FLOWER_KINDS; k++) for (const id of [`flower-${k}`, `flower-cut-${k}`, `plate-${k}`]) expect(assetDef(id).id).toBe(id);
});
