import { assetDef } from '../src/art/manifest';
import { FLOWER_KINDS } from '../src/config';
import { ASSETS, resolve, WORN_AT_CART, WORN_RECEIVING, WORN_WALKS, PHOTO_WAVE } from '../src/art/manifest';
import available from '../public/available.json';
import { DAYS, PER_DAY } from '../src/config';
import { isWorn } from '../src/state/rules';
import { outToday, passesTo, queueFor, turnFor } from '../src/story/story';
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

// Which pictures of the eight the game can ever show, worked out from the script, so the manifest holds those and no more.
describe('the worn pictures are those the script can show', () => {
  const days = Array.from({ length: DAYS }, (_, i) => i + 1);
  const sorted = (xs: Iterable<number>) => [...new Set(xs)].sort((a, b) => a - b);
  test('nobody is out in the meadow worn, so the meadow needs no worn walk, fiddle, knitting or sitting', () => {
    for (const d of days) for (const v of outToday(d)) expect(isWorn(v, d), `day ${d}, villager ${v}`).toBe(false);
  });
  test('nobody brings anything to the cart worn, so nobody holds or carries a gift worn', () => {
    for (const d of days) for (let place = 0; place < PER_DAY; place++) {
      const v = queueFor(d)[place];
      if (turnFor(d, place).gift !== null) expect(isWorn(v, d), `day ${d}, villager ${v}`).toBe(false);
    }
  });
  test('worn at the cart: everyone in the queue on a day after their treasured thing is given', () => {
    expect(sorted(days.flatMap(d => queueFor(d).filter(v => isWorn(v, d))))).toEqual(WORN_AT_CART);
  });
  test('handed a flower worn: served, or passed one, on such a day', () => {
    const got = days.flatMap(d => [
      ...queueFor(d).slice(0, PER_DAY),
      ...Array.from({ length: PER_DAY }, (_, place) => passesTo(d, place)).filter((v): v is NonNullable<typeof v> => v !== null),
    ].filter(v => isWorn(v, d)));
    expect(sorted(got)).toEqual(WORN_RECEIVING);
  });
  test('walking worn: left out of the queue, and right only to pass a flower to someone further back', () => {
    const walks = new Map<number, Set<string>>();
    const add = (v: number, dir: string) => walks.set(v, (walks.get(v) ?? new Set()).add(dir));
    for (const d of days) {
      queueFor(d).forEach(v => { if (isWorn(v, d)) add(v, 'left'); });
      for (let place = 0; place < PER_DAY; place++) {
        const v = queueFor(d)[place];
        if (passesTo(d, place) !== null && isWorn(v, d)) add(v, 'right');
      }
    }
    expect(Object.fromEntries([...walks].map(([v, s]) => [v, [...s].sort()]))).toEqual(Object.fromEntries(Object.entries(WORN_WALKS).map(([v, s]) => [v, [...s].sort()])));
  });
  test('everyone waves her out of town worn; the healthy wave is only the photo\'s', () => {
    for (let v = 0; v < 8; v++) expect(isWorn(v, DAYS, true)).toBe(true);
    expect(PHOTO_WAVE).toEqual([0, 1, 3]);
  });
});

test('every picture in public/art is one the manifest lists (available.json: what npm run cut found there)', () => {
  const ids = new Set(ASSETS.map(a => a.id));
  const stray = available.art.filter(id => !ids.has(id));
  expect(stray).toEqual([]);
});
