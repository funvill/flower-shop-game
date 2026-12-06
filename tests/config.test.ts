import * as c from '../src/config';
test('five days of six flowers uses every flower', () => { expect(c.TOTAL).toBe(30); });
test('always two more people than flowers', () => { expect(c.QUEUE - c.PER_DAY).toBe(2); });
test('per-day tables cover every day', () => {
  for (const t of [c.WORN_COUNT, c.STREET_STAGE, c.BUTTERFLIES, c.LIVELINESS, c.AMBIENT_VOLUME, c.LIT_WINDOWS]) expect(t).toHaveLength(c.DAYS);
});
test('fewer windows are lit each evening, down to one', () => {
  for (let i = 1; i < c.DAYS; i++) expect(c.LIT_WINDOWS[i]).toBeLessThan(c.LIT_WINDOWS[i - 1]);
  expect(c.LIT_WINDOWS[c.DAYS - 1]).toBe(1);
});
