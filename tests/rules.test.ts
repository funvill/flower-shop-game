import { colourLevel, isRunDown, streetStage, isWorn, butterflyCount, catCount, strollerCount, grassSway, liveliness, ambientVolume } from '../src/state/rules';
const state = (day: number, pickedDays: (number | null)[]) => ({ version: 3 as const, town: 0, townsPlayed: 0, day, phase: 'morning' as const, basket: [], queue: [], served: 0,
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
  expect([1, 2, 3, 4, 5].map(d => [0, 1, 2, 3, 4, 5, 6, 7].filter(v => isWorn(v, d)).length)).toEqual([0, 0, 2, 5, 8]);
});
test('life drains', () => {
  expect([1, 2, 3, 4, 5].map(butterflyCount)).toEqual([6, 4, 2, 0, 0]);
  expect([1, 2, 3, 4, 5, 6].map(catCount)).toEqual([2, 1, 1, 0, 0, 0]);
  expect([1, 2, 3, 4, 5, 6].map(strollerCount)).toEqual([4, 4, 3, 2, 1, 0]);
  expect([1, 2, 3, 4, 5].map(grassSway)).toEqual([1, 1, 0.8, 0.5, 0]);
  expect(ambientVolume(5)).toBe(0); expect(liveliness(6, 3)).toBeCloseTo(0.8 * 0.3, 5); expect(liveliness(0, 3)).toBeCloseTo(0.8, 5);
});
