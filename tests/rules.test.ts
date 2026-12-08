import { colourLevel, isRunDown, streetStage, isWorn, butterflyCount, catCount, appleTreeStage, treeStage, grassSway, colourLeft, liveliness, ambientVolume, bloomed, canPick, frogOut } from '../src/state/rules';
import { DAYS, LUCY_FLOWER, LUCY_BLOOM_DAY, SAVE_VERSION } from '../src/config';
const state = (day: number, pickedDays: (number | null)[]) => ({ version: SAVE_VERSION as typeof SAVE_VERSION, town: 0, day, phase: 'morning' as const, basket: [], queue: [], served: 0,
  flowers: Array.from({ length: 30 }, (_, i) => ({ id: i, x: i * 40, y: 400, type: 0, pickedDay: pickedDays[i] ?? null, pickedSlot: null })) });
test('full colour on day 1, even after picking', () => { expect(colourLevel(state(1, [1, 1, 1]))).toBe(1); });
test('front-loaded fade', () => { expect(colourLevel(state(2, Array(6).fill(1)))).toBeCloseTo(1 - Math.pow(0.2, 0.7), 5); });
test('no colour on the last morning', () => { expect(colourLevel(state(6, Array(30).fill(1)))).toBe(0); });
test('disrepair appears the next day, near the pick', () => {
  const picks = [1]; // flower 0 at (0, 400)
  expect(isRunDown({ x: 100, y: 400 }, state(1, picks))).toBe(false);
  expect(isRunDown({ x: 100, y: 400 }, state(2, picks))).toBe(true);
  expect(isRunDown({ x: 900, y: 400 }, state(2, picks))).toBe(false);
});
test('street and villagers by day', () => {
  expect([1, 2, 3, 4, 5, 6].map(streetStage)).toEqual([0, 0, 1, 2, 3, 3]);
  // Nobody looks sad until they have given their treasured thing: Mary, Rose and Sally on day three, Anne, John and Tom on day four.
  expect([1, 2, 3, 4, 5].map(d => [0, 1, 2, 3, 4, 5, 6, 7].filter(v => isWorn(v, d)).length)).toEqual([0, 0, 0, 3, 6]);
});
test('life drains', () => {
  expect([1, 2, 3, 4, 5].map(butterflyCount)).toEqual([6, 4, 2, 0, 0]);
  expect([1, 2, 3, 4, 5, 6].map(catCount)).toEqual([2, 1, 1, 0, 0, 0]);
  expect([1, 2, 3, 4, 5, 6].map(appleTreeStage)).toEqual([0, 0, 1, 1, 2, 2]);   // in leaf, bare, dead: never back
  expect([1, 2, 3, 4, 5, 6].map(treeStage)).toEqual([0, 0, 1, 2, 2, 2]);
  expect([1, 2, 3, 4, 5].map(grassSway)).toEqual([1, 1, 0.8, 0.5, 0]);
  expect(ambientVolume(5)).toBe(0); expect(liveliness(6, 4)).toBeCloseTo(liveliness(0, 4) * 0.3, 5);   // Mary, her booties given, against Lucy
  expect(liveliness(0, 3)).toBeCloseTo(0.8, 5);
});
test('Lucy\'s flower is flower 0 and blooms on day 3', () => {
  expect([LUCY_FLOWER, LUCY_BLOOM_DAY]).toEqual([0, 3]);
  expect([1, 2, 3, 4, 5, 6].map(bloomed)).toEqual([false, false, true, true, true, true]);
});
describe('canPick', () => {
  const others = (n: number) => Array.from({ length: 30 }, (_, i) => (i !== LUCY_FLOWER && i <= n ? 1 : null));   // flowers 1 to n picked
  test('any other flower that is still standing can be picked', () => {
    const s = state(1, others(3));
    expect(canPick(s, 4)).toBe(true); expect(canPick(s, 29)).toBe(true);
  });
  test('a picked flower cannot be picked again', () => { expect(canPick(state(1, others(3)), 2)).toBe(false); });
  test("Lucy's flower never before the last day, and on the last day in any order", () => {
    for (let day = 1; day < DAYS; day++) for (const n of [0, 6, 23]) expect(canPick(state(day, others(n)), LUCY_FLOWER)).toBe(false);
    for (const n of [24, 26, 29]) expect(canPick(state(DAYS, others(n)), LUCY_FLOWER)).toBe(true);
    expect(canPick(state(1, others(29)), LUCY_FLOWER)).toBe(true);   // and whenever it is the only one left
  });
  test('Lucy\'s flower, once picked, cannot be picked again', () => {
    expect(canPick(state(5, others(29).map((d, i) => (i === LUCY_FLOWER ? 5 : d))), LUCY_FLOWER)).toBe(false);
  });
});
test("a colour is left while any flower of that colour stands", () => {
  // Types 0 to 5 are one of each colour.
  const typed = (picked: (number | null)[]) => { const s = state(2, picked); return { ...s, flowers: s.flowers.map(f => ({ ...f, type: f.id % 6 })) }; };
  expect([0, 1, 2, 3, 4, 5].map(c => colourLeft(typed([]), c))).toEqual([true, true, true, true, true, true]);
  const allOfTwo = Array.from({ length: 30 }, (_, i) => (i % 6 === 2 ? 1 : null));
  expect([0, 1, 2, 3, 4, 5].map(c => colourLeft(typed(allOfTwo), c))).toEqual([true, true, false, true, true, true]);
  const allButOneOfTwo = allOfTwo.map((d, i) => (i === 26 ? null : d));
  expect(colourLeft(typed(allButOneOfTwo), 2)).toBe(true);
});

test('the frog is on the pond on the first day only', () => {
  expect(frogOut(1)).toBe(true);
  for (const day of [0, 2, 3, 4, 5, 6]) expect(frogOut(day), `day ${day}`).toBe(false);
});

test('whoever has given their treasured thing away looks worn from the next day, and only then', () => {
  // Rose gives her paint set on day three, Tom his fiddle on day four (src/story/script.ts).
  expect(isWorn(1, 3)).toBe(false);
  expect(isWorn(1, 4)).toBe(true);
  expect(isWorn(2, 4)).toBe(false);
  expect(isWorn(2, 5)).toBe(true);
  expect(isWorn(5, 3)).toBe(false);   // John, old as he is, looks himself until he gives Sara's watch
  expect(isWorn(0, 5)).toBe(false);   // Lucy keeps her kite until the last afternoon
  expect(isWorn(0, 5, true)).toBe(true);   // and waves the cart out of town without it
});
