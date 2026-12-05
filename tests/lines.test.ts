import { APOLOGIES, LINES, NONE_LEFT, linesForDay, stageFor } from '../src/content/lines';
const all = [...Object.values(LINES).flat(), ...Object.values(NONE_LEFT).flat()];
const RED_FLAGS = ['because of you', 'you caused', 'if only you', 'this is wrong', 'you should', 'you failed', 'you saved'];
test('enough lines that none repeats in a session', () => {
  expect(LINES.early).toHaveLength(12); expect(LINES.mid).toHaveLength(12); expect(LINES.late).toHaveLength(12);
  expect([NONE_LEFT.early.length, NONE_LEFT.mid.length, NONE_LEFT.late.length]).toEqual([4, 4, 2]);
});
test('no line appears twice', () => { expect(new Set(all).size).toBe(all.length); });
test('no red-flag language', () => { for (const l of all) for (const f of RED_FLAGS) expect(l.toLowerCase()).not.toContain(f); });
test('lines are short', () => { for (const l of all) expect(l.length).toBeLessThanOrEqual(90); });

const DAYS_OF_GAME = [1, 2, 3, 4, 5];
test('each day has six thanks lines and two none-left lines', () => {
  for (const d of DAYS_OF_GAME) {
    const { thanks, noneLeft } = linesForDay(d);
    expect(thanks).toHaveLength(6); expect(noneLeft).toHaveLength(2);
  }
});
test('no line is said twice in a whole game', () => {
  const said = DAYS_OF_GAME.flatMap(d => { const l = linesForDay(d); return [...l.thanks, ...l.noneLeft]; });
  expect(said).toHaveLength(40); expect(new Set(said).size).toBe(40);
});
test('a day always gets the same lines', () => {
  for (const d of DAYS_OF_GAME) expect(linesForDay(d)).toEqual(linesForDay(d));
});
test("a day's lines come from its stage", () => {
  for (const d of DAYS_OF_GAME) {
    const s = stageFor(d), { thanks, noneLeft } = linesForDay(d);
    for (const l of thanks) expect(LINES[s]).toContain(l);
    for (const l of noneLeft) expect(NONE_LEFT[s]).toContain(l);
  }
});
test('a day outside the game is clamped into it', () => { expect(linesForDay(0)).toEqual(linesForDay(1)); expect(linesForDay(9)).toEqual(linesForDay(5)); });

const apologies = Object.values(APOLOGIES).flat();
test('enough apologies that none repeats in a game', () => { expect([APOLOGIES.early.length, APOLOGIES.mid.length, APOLOGIES.late.length]).toEqual([4, 4, 2]); });
test('no apology appears twice, or is long, or carries blame', () => {
  expect(new Set(apologies).size).toBe(apologies.length);
  for (const l of apologies) { expect(l.length).toBeLessThanOrEqual(90); for (const f of RED_FLAGS) expect(l.toLowerCase()).not.toContain(f); }
});
test('two apologies a day, ten in a game, none said twice', () => {
  const said = DAYS_OF_GAME.flatMap(d => { const { apologies } = linesForDay(d); expect(apologies).toHaveLength(2); return apologies; });
  expect(new Set(said).size).toBe(10);
});
test("a day's apologies come from its stage", () => {
  for (const d of DAYS_OF_GAME) for (const l of linesForDay(d).apologies) expect(APOLOGIES[stageFor(d)]).toContain(l);
});
