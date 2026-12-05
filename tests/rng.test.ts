import { rng, shuffle } from '../src/rng';
test('same seed, same sequence', () => { const a = rng(5), b = rng(5); expect([a(), a(), a()]).toEqual([b(), b(), b()]); });
test('shuffle keeps every item and does not mutate', () => {
  const src = [1, 2, 3, 4, 5, 6, 7, 8], out = shuffle(src, rng(1));
  expect(src).toEqual([1, 2, 3, 4, 5, 6, 7, 8]); expect([...out].sort()).toEqual(src);
});
