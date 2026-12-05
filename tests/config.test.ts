import * as c from '../src/config';
test('five days of six flowers uses every flower', () => { expect(c.TOTAL).toBe(30); });
test('always two more people than flowers', () => { expect(c.QUEUE - c.PER_DAY).toBe(2); });
test('per-day tables cover every day', () => {
  for (const t of [c.WORN_COUNT, c.STREET_STAGE, c.BUTTERFLIES, c.LIVELINESS, c.AMBIENT_VOLUME]) expect(t).toHaveLength(c.DAYS);
});
