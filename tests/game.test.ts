import { newGame, arrive, pick, openShop, serveNext, closeShop, nextMorning, finish, GameState } from '../src/state/game';
const flowers = () => Array.from({ length: 30 }, (_, i) => ({ id: i, x: i, y: i, type: i % 6, pickedDay: null }));
const order = [0, 1, 2, 3, 4, 5, 6, 7];
const pickSix = (s: GameState) => s.flowers.filter(f => f.pickedDay === null).slice(0, 6).reduce((st, f) => pick(st, f.id), s);
function playDay(s: GameState) { s = openShop(pickSix(s), order); for (let i = 0; i < 8; i++) s = serveNext(s).state; return nextMorning(closeShop(s)); }

test('starts on day 1 in the arrival', () => { const s = newGame(flowers()); expect([s.day, s.phase]).toEqual([1, 'arrival']); });
test('picking is ignored before the arrival ends', () => { const s = newGame(flowers()); expect(pick(s, 0)).toBe(s); });
test('the sixth pick ends the morning', () => {
  let s = arrive(newGame(flowers())); for (let i = 0; i < 5; i++) s = pick(s, i);
  expect(s.phase).toBe('morning'); s = pick(s, 5); expect(s.phase).toBe('return'); expect(s.basket).toHaveLength(6);
});
test('a flower cannot be picked twice, and a seventh cannot be picked', () => {
  let s = pick(arrive(newGame(flowers())), 3); expect(pick(s, 3)).toBe(s);
  s = pickSix(arrive(newGame(flowers()))); expect(pick(s, 20)).toBe(s);
});
test('six are served and two go without', () => {
  let s = openShop(pickSix(arrive(newGame(flowers()))), order); const got: (number | null)[] = [];
  for (let i = 0; i < 8; i++) { const r = serveNext(s); got.push(r.flowerType); s = r.state; }
  expect(got.filter(t => t !== null)).toHaveLength(6); expect(got.slice(6)).toEqual([null, null]);
  expect(serveNext(s).state).toBe(s);
});
test('the shop cannot close while people are waiting', () => {
  const s = serveNext(openShop(pickSix(arrive(newGame(flowers()))), order)).state; expect(closeShop(s)).toBe(s);
});
test('five days empties the world and leads to the last morning', () => {
  let s = arrive(newGame(flowers())); for (let d = 0; d < 5; d++) s = playDay(s);
  expect(s.flowers.every(f => f.pickedDay !== null)).toBe(true); expect([s.day, s.phase]).toEqual([6, 'lastMorning']);
  expect(finish(s).phase).toBe('ended'); expect(finish(finish(s)).phase).toBe('ended');
});
