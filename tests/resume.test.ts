import { resume, afterFailure } from '../src/state/resume';
import { newGame, arrive, finish, leave, type GameState, type Phase } from '../src/state/game';
import { playedUntil, afternoonOf } from '../src/state/dev';
import { placeFlowers } from '../src/world/placement';
import { townMap, TOWNS } from '../src/world/towns';
import { FLOWER_SEED, DAYS, QUEUE } from '../src/config';

const flowersFor = (town: number) => placeFlowers(FLOWER_SEED + town, townMap(town));
const flowers = flowersFor(0);
const at = (phase: Phase, day = 2): GameState => ({ ...playedUntil(flowers, day, 0), phase });

test('a fresh game waits on the welcome over the still meadow, locked', () => {
  const s = newGame(flowers);
  expect(resume(s, true)).toEqual({ state: s, scene: 'meadow', sequence: 'welcome', locked: true });
  expect(resume(s, true).state).toBe(s);
});

test('a saved arrival counts as seen: the morning, free to play', () => {
  const s = newGame(flowers);
  expect(resume(s, false)).toEqual({ state: arrive(s), scene: 'meadow', sequence: null, locked: false });
});

test('a morning, or her walk back to the cart, resumes in the meadow, free to play, unchanged', () => {
  for (const phase of ['morning', 'return'] as const) {
    const s = at(phase);
    expect(resume(s, false)).toEqual({ state: s, scene: 'meadow', sequence: null, locked: false });
    expect(resume(s, false).state).toBe(s);
  }
});

test('an afternoon resumes at the cart, unchanged', () => {
  const s = afternoonOf(playedUntil(flowers, 2, 0), 3);
  expect(resume(s, false)).toEqual({ state: s, scene: 'street', sequence: null, locked: false });
});

test('an evening left before the dark goes on to the next morning', () => {
  const s = { ...afternoonOf(playedUntil(flowers, 2, 0), QUEUE), phase: 'evening' as const };
  const plan = resume(s, false);
  expect([plan.state.day, plan.state.phase, plan.scene, plan.sequence, plan.locked]).toEqual([3, 'morning', 'meadow', null, false]);
});

test('the last evening goes on to the held last morning, locked', () => {
  const s = { ...afternoonOf(playedUntil(flowers, DAYS, 0), QUEUE), phase: 'evening' as const };
  const plan = resume(s, false);
  expect([plan.state.day, plan.state.phase, plan.scene, plan.sequence, plan.locked]).toEqual([DAYS + 1, 'lastMorning', 'meadow', 'lastMorning', true]);
});

test('the last morning, the book and the leaving shot replay, locked', () => {
  const last = playedUntil(flowers, DAYS + 1, 0);
  expect(resume(last, false)).toEqual({ state: last, scene: 'meadow', sequence: 'lastMorning', locked: true });
  const ended = finish(last);
  expect(resume(ended, false)).toEqual({ state: ended, scene: 'dark', sequence: 'ending', locked: true });
  const leaving = leave(ended);
  expect(resume(leaving, false)).toEqual({ state: leaving, scene: 'leaving', sequence: 'leaving', locked: true });
});

test('after a failed stretch in the ending or the leaving shot she is in the next town\'s morning, not replaying it', () => {
  const last = playedUntil(flowers, DAYS + 1, 0);
  for (const s of [finish(last), leave(finish(last))]) {
    const next = afterFailure(s, flowersFor);
    expect([next.town, next.day, next.phase]).toEqual([1 % TOWNS, 1, 'morning']);
    expect(next.flowers).toEqual(flowersFor(1 % TOWNS));
    expect(next.flowers.every(f => f.pickedDay === null)).toBe(true);
  }
});

test('after a failed arrival the morning goes on; any other phase is left as it is', () => {
  const s = newGame(flowers);
  expect(afterFailure(s, flowersFor)).toEqual(arrive(s));
  for (const phase of ['morning', 'return', 'afternoon', 'evening', 'lastMorning'] as const) {
    const t = at(phase);
    expect(afterFailure(t, flowersFor)).toBe(t);
  }
});
