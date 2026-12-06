import { newGame, arrive, pick, openShop, serveNext, closeShop, nextMorning, finish, leave, nextTown, nextTownIndex, rest, GameState } from '../src/state/game';
import { canPick } from '../src/state/rules';
import { queueFor } from '../src/story/story';
import { DAYS, PER_DAY, TOWNS, LUCY_FLOWER } from '../src/config';
const flowers = () => Array.from({ length: 30 }, (_, i) => ({ id: i, x: i, y: i, type: i % 6, pickedDay: null, pickedSlot: null }));
/** The lowest-id flower that can be picked now, or undefined. */
const lowestPickable = (s: GameState) => s.flowers.find(f => canPick(s, f.id));
/** Picks the lowest-id pickable flower, one at a time, until the basket is full. */
const pickSix = (s: GameState) => { for (let i = 0; i < PER_DAY; i++) { const f = lowestPickable(s); if (f) s = pick(s, f.id); } return s; };
function playDay(s: GameState) { s = openShop(pickSix(s)); for (let i = 0; i < 8; i++) s = serveNext(s).state; return nextMorning(closeShop(s)); }
const playTown = (s: GameState) => { s = arrive(s); for (let d = 0; d < DAYS; d++) s = playDay(s); return finish(s); };

test('starts on day 1 in the arrival', () => { const s = newGame(flowers()); expect([s.day, s.phase]).toEqual([1, 'arrival']); });
test('a new game is version 3 with no towns played', () => { const s = newGame(flowers()); expect([s.version, s.townsPlayed]).toEqual([3, 0]); });
test('picking is ignored before the arrival ends', () => { const s = newGame(flowers()); expect(pick(s, 0)).toBe(s); });
test('the sixth pick ends the morning', () => {
  let s = arrive(newGame(flowers())); for (let i = 1; i <= 5; i++) s = pick(s, i);
  expect(s.phase).toBe('morning'); s = pick(s, 6); expect(s.phase).toBe('return'); expect(s.basket).toHaveLength(6);
});
test('a flower cannot be picked twice, and a seventh cannot be picked', () => {
  let s = pick(arrive(newGame(flowers())), 3); expect(pick(s, 3)).toBe(s);
  s = pickSix(arrive(newGame(flowers()))); expect(pick(s, 20)).toBe(s);
});
test('each flower remembers the order it was picked in that day', () => {
  let s = arrive(newGame(flowers()));
  for (const id of [12, 3, 27, 5, 8, 19]) s = pick(s, id);
  const slotOf = (id: number) => s.flowers.find(f => f.id === id)!.pickedSlot;
  expect([12, 3, 27, 5, 8, 19].map(slotOf)).toEqual([0, 1, 2, 3, 4, 5]);
  expect(s.flowers.filter(f => f.pickedDay === null).every(f => f.pickedSlot === null)).toBe(true);
  // The next day counts from 0 again.
  s = playDay({ ...s, phase: 'return' });
  s = pick(pick(s, 1), 2);
  expect([s.flowers[1].pickedSlot, s.flowers[2].pickedSlot, s.flowers[1].pickedDay]).toEqual([0, 1, 2]);
});
test('the shop opens with the script\'s queue for the day', () => {
  let s = openShop(pickSix(arrive(newGame(flowers()))));
  expect(s.queue).toEqual(queueFor(1));
  for (let i = 0; i < 8; i++) s = serveNext(s).state;
  s = openShop(pickSix(nextMorning(closeShop(s))));
  expect(s.queue).toEqual(queueFor(2));
});
test('six are served and two go without', () => {
  let s = openShop(pickSix(arrive(newGame(flowers())))); const got: (number | null)[] = [];
  for (let i = 0; i < 8; i++) { const r = serveNext(s); got.push(r.flowerType); s = r.state; }
  expect(got.filter(t => t !== null)).toHaveLength(6); expect(got.slice(6)).toEqual([null, null]);
  expect(serveNext(s).state).toBe(s);
});
test('the shop cannot close while people are waiting', () => {
  const s = serveNext(openShop(pickSix(arrive(newGame(flowers()))))).state; expect(closeShop(s)).toBe(s);
});
test('five days empties the world and leads to the last morning', () => {
  let s = arrive(newGame(flowers())); for (let d = 0; d < 5; d++) s = playDay(s);
  expect(s.flowers.every(f => f.pickedDay !== null)).toBe(true); expect([s.day, s.phase]).toEqual([6, 'lastMorning']);
  expect(finish(s).phase).toBe('ended'); expect(finish(finish(s)).phase).toBe('ended');
});
test('leave only from the ending', () => {
  const s = arrive(newGame(flowers())); expect(leave(s)).toBe(s);
  const e = playTown(newGame(flowers())); const l = leave(e);
  expect(l.phase).toBe('leaving'); expect(leave(l)).toBe(l);
});
test('next town only while leaving: town 0, 1, 2, then the rest', () => {
  let s = newGame(flowers());
  expect(nextTown(s, flowers())).toBe(s);
  const e = playTown(s); expect(nextTown(e, flowers())).toBe(e);
  s = nextTown(leave(e), flowers());
  expect([s.town, s.townsPlayed, s.day, s.phase]).toEqual([1, 1, 1, 'arrival']);
  s = nextTown(leave(playTown(s)), flowers());
  expect([s.town, s.townsPlayed, s.day, s.phase]).toEqual([2, 2, 1, 'arrival']);
  s = nextTown(leave(playTown(s)), flowers());
  expect([s.town, s.townsPlayed, s.day, s.phase]).toEqual([0, TOWNS, DAYS + 1, 'rest']);
  expect(s.flowers).toHaveLength(30);
  expect(s.flowers.every(f => f.pickedDay === DAYS && f.pickedSlot !== null)).toBe(true);
  expect(nextTown(s, flowers())).toBe(s);
});
test('the rest: every flower picked, slots 0 to 5, nothing in the basket or queue', () => {
  const r = rest(leave(playTown(newGame(flowers(), 2, 2))), flowers());
  expect([r.version, r.town, r.day, r.phase, r.townsPlayed]).toEqual([3, 0, DAYS + 1, 'rest', TOWNS]);
  expect(r.flowers.map(f => f.pickedSlot)).toEqual(flowers().map((_, i) => i % PER_DAY));
  expect([r.basket, r.queue, r.served]).toEqual([[], [], 0]);
});

describe("Lucy's flower", () => {
  test('picking it before every other flower is gone leaves the state unchanged', () => {
    let s = arrive(newGame(flowers()));
    expect(pick(s, LUCY_FLOWER)).toBe(s);
    for (let d = 0; d < DAYS - 1; d++) s = playDay(s);
    expect(s.day).toBe(DAYS);
    expect(pick(s, LUCY_FLOWER)).toBe(s);
    for (const id of [25, 26, 27, 28]) s = pick(s, id);
    expect(pick(s, LUCY_FLOWER)).toBe(s);                       // flower 29 still stands
  });
  test('with five picked on the last day and hers left, it is picked and the morning ends', () => {
    let s = arrive(newGame(flowers()));
    for (let d = 0; d < DAYS - 1; d++) s = playDay(s);
    for (const id of [25, 26, 27, 28, 29]) s = pick(s, id);
    expect(s.phase).toBe('morning');
    s = pick(s, LUCY_FLOWER);
    expect(s.phase).toBe('return');
    expect(s.flowers[LUCY_FLOWER]).toMatchObject({ pickedDay: DAYS, pickedSlot: 5 });
  });
  test('a five-day game always picking the lowest-id pickable flower picks all thirty, hers last', () => {
    let s = arrive(newGame(flowers()));
    for (let d = 0; d < DAYS; d++) s = playDay(s);
    expect(s.flowers.every(f => f.pickedDay !== null)).toBe(true);
    expect([s.day, s.phase]).toEqual([DAYS + 1, 'lastMorning']);
    expect(s.flowers[LUCY_FLOWER]).toMatchObject({ pickedDay: DAYS, pickedSlot: PER_DAY - 1 });
  });
});
test("the next town's index: the town after this one, or the first when the rest comes next", () => {
  expect(nextTownIndex(newGame(flowers(), 0, 0))).toBe(1);
  expect(nextTownIndex(newGame(flowers(), 1, 1))).toBe(2);
  expect(nextTownIndex(newGame(flowers(), TOWNS - 1, 0))).toBe(0);           // a later start wraps
  expect(nextTownIndex(newGame(flowers(), 2, TOWNS - 1))).toBe(0);           // the rest: the first town
  const e = leave(playTown(newGame(flowers(), 1, 1)));
  expect(nextTown(e, flowers()).town).toBe(nextTownIndex(e));
});
