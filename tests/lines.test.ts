import { LINES, NONE_LEFT } from '../src/content/lines';
const all = [...Object.values(LINES).flat(), ...Object.values(NONE_LEFT).flat()];
const RED_FLAGS = ['because of you', 'you caused', 'if only you', 'this is wrong', 'you should', 'you failed', 'you saved'];
test('enough lines that none repeats in a session', () => {
  expect(LINES.early).toHaveLength(12); expect(LINES.mid).toHaveLength(12); expect(LINES.late).toHaveLength(12);
  expect([NONE_LEFT.early.length, NONE_LEFT.mid.length, NONE_LEFT.late.length]).toEqual([4, 4, 2]);
});
test('no line appears twice', () => { expect(new Set(all).size).toBe(all.length); });
test('no red-flag language', () => { for (const l of all) for (const f of RED_FLAGS) expect(l.toLowerCase()).not.toContain(f); });
test('lines are short', () => { for (const l of all) expect(l.length).toBeLessThanOrEqual(90); });
