import { save, restore, reset, rehydrate } from '../src/state/save';
import { SAVE_KEY, DAYS, TOWNS, PER_DAY, QUEUE } from '../src/config';
import { newGame, arrive, pick, openShop, serveNext, closeShop, nextMorning, finish, leave, nextTown } from '../src/state/game';
import { queueFor } from '../src/story/story';
import { canPick } from '../src/state/rules';
import type { GameState } from '../src/state/game';
const mem = () => { const m = new Map<string, string>(); return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v), removeItem: (k: string) => void m.delete(k), m }; };
const flowers = () => Array.from({ length: 30 }, (_, i) => ({ id: i, x: i, y: i, type: i % 6, pickedDay: null, pickedSlot: null }));
/** The lowest-id pickable flower, one at a time, until the basket is full. */
const pickDay = (s: GameState) => { for (let i = 0; i < PER_DAY; i++) { const f = s.flowers.find(x => canPick(s, x.id)); if (f) s = pick(s, f.id); } return s; };
test('the save key is version 4', () => { expect(SAVE_KEY).toBe('flower-shop-save-v4'); });
test('round trip mid-morning keeps the picked flowers and the basket', () => {
  const st = mem(); let s = arrive(newGame(flowers())); s = pick(pick(s, 4), 9); save(s, st); expect(restore(st)).toEqual(s);
});
test('round trip mid-queue keeps who is still waiting', () => {
  const st = mem(); let s = arrive(newGame(flowers())); for (let i = 1; i <= 6; i++) s = pick(s, i);
  s = openShop(s); s = serveNext(serveNext(s).state).state; save(s, st);
  const r = restore(st)!; expect(r.served).toBe(2); expect(r.queue).toEqual(queueFor(1)); expect(r.basket).toHaveLength(4);
});
test('nothing saved gives null', () => { expect(restore(mem())).toBeNull(); });
test('corrupt or foreign data gives null', () => {
  for (const bad of ['{', '[]', '{"version":4}', '{"version":4,"town":0,"day":1,"phase":"morning","flowers":[]}', 'null']) { const st = mem(); st.m.set(SAVE_KEY, bad); expect(restore(st)).toBeNull(); }
});
test('a version-3 save (with towns played, or at the rest) gives null', () => {
  const s = arrive(newGame(flowers()));
  for (const old of [{ ...s, version: 3, townsPlayed: 0 }, { ...s, version: 3, townsPlayed: 3, phase: 'rest' }]) {
    const st = mem(); st.m.set(SAVE_KEY, JSON.stringify(old)); expect(restore(st)).toBeNull();
  }
});
test('a save carrying towns played, or in the phase rest, gives null', () => {
  const s = arrive(newGame(flowers()));
  for (const bad of [{ ...s, townsPlayed: 0 }, { ...s, townsPlayed: 2 }, { ...s, phase: 'rest' }]) {
    const st = mem(); st.m.set(SAVE_KEY, JSON.stringify(bad)); expect(restore(st)).toBeNull();
  }
});
test('a save in a town that does not exist gives null', () => {
  const st = mem(); st.m.set(SAVE_KEY, JSON.stringify({ ...arrive(newGame(flowers())), town: 7 })); expect(restore(st)).toBeNull();
});
test('a town-1 mid-morning state round-trips', () => {
  const st = mem(); let s = arrive(newGame(flowers(), 1)); s = pick(s, 2); save(s, st); expect(restore(st)).toEqual(s); expect(restore(st)!.town).toBe(1);
});
test('the leaving, and the first town after the last, round-trip', () => {
  let s = arrive(newGame(flowers(), TOWNS - 1));
  for (let d = 0; d < DAYS; d++) {
    s = pickDay(s);
    s = openShop(s); for (let i = 0; i < 8; i++) s = serveNext(s).state; s = nextMorning(closeShop(s));
  }
  const leaving = leave(finish(s));
  let st = mem(); save(leaving, st); expect(restore(st)).toEqual(leaving);
  const r = nextTown(leaving, flowers()); expect([r.town, r.day, r.phase]).toEqual([0, 1, 'arrival']);
  st = mem(); save(r, st); expect(restore(st)).toEqual(r);
});
test('no storage at all is survivable', () => { expect(() => save(arrive(newGame(flowers())), null)).not.toThrow(); expect(restore(null)).toBeNull(); });
test('a store that throws is survivable', () => {
  const st = { getItem() { throw new Error('denied'); }, setItem() { throw new Error('full'); }, removeItem() { throw new Error('denied'); } };
  expect(() => save(arrive(newGame(flowers())), st)).not.toThrow(); expect(restore(st)).toBeNull(); expect(() => reset(st)).not.toThrow();
});
test('reset clears the save', () => { const st = mem(); save(arrive(newGame(flowers())), st); reset(st); expect(restore(st)).toBeNull(); });

describe('a saved game that does not fit the rules gives null', () => {
  const base = () => { let s = arrive(newGame(flowers())); s = pick(pick(s, 4), 9); return s; };
  const rejects = (s: unknown) => { const st = mem(); st.m.set(SAVE_KEY, JSON.stringify(s)); expect(restore(st)).toBeNull(); };
  test('a flower picked on a later day than today', () => { const s = base(); rejects({ ...s, flowers: s.flowers.map(f => (f.id === 4 ? { ...f, pickedDay: 2 } : f)) }); });
  test('a flower picked on day 0 or a fractional day', () => {
    const s = base();
    rejects({ ...s, flowers: s.flowers.map(f => (f.id === 4 ? { ...f, pickedDay: 0 } : f)) });
    rejects({ ...s, flowers: s.flowers.map(f => (f.id === 4 ? { ...f, pickedDay: 0.5 } : f)) });
    rejects({ ...s, flowers: s.flowers.map(f => (f.id === 4 ? { ...f, pickedDay: '1' } : f)) });
  });
  test('a picking order without a picking day, or a picking day without an order', () => {
    const s = base();
    rejects({ ...s, flowers: s.flowers.map(f => (f.id === 0 ? { ...f, pickedSlot: 2 } : f)) });
    rejects({ ...s, flowers: s.flowers.map(f => (f.id === 4 ? { ...f, pickedSlot: null } : f)) });
  });
  test('a picking order outside 0 to 5', () => {
    const s = base();
    rejects({ ...s, flowers: s.flowers.map(f => (f.id === 4 ? { ...f, pickedSlot: 6 } : f)) });
    rejects({ ...s, flowers: s.flowers.map(f => (f.id === 4 ? { ...f, pickedSlot: -1 } : f)) });
    rejects({ ...s, flowers: s.flowers.map(f => (f.id === 4 ? { ...f, pickedSlot: 1.5 } : f)) });
    rejects({ ...s, flowers: s.flowers.map(f => { const { pickedSlot: _, ...rest } = f; return rest; }) });
  });
  test('a basket of more than six, or of flower types that do not exist', () => {
    const s = base();
    rejects({ ...s, basket: [0, 1, 2, 3, 4, 5, 0] });
    rejects({ ...s, basket: [0, 6] });
    rejects({ ...s, basket: [0, -1] });
    rejects({ ...s, basket: [0, 1.5] });
    rejects({ ...s, basket: ['0'] });
  });
  test('a queue that is not empty or eight distinct villagers', () => {
    const s = base();
    rejects({ ...s, queue: [0, 1, 2] });
    rejects({ ...s, queue: [0, 1, 2, 3, 4, 5, 6, 6] });
    rejects({ ...s, queue: [0, 1, 2, 3, 4, 5, 6, 8] });
    rejects({ ...s, queue: [0, 1, 2, 3, 4, 5, 6, 7, 0] });
  });
  test('a queue of all eight that is not the script\'s order for the day', () => {
    const s = base();
    const script = queueFor(1);
    rejects({ ...s, queue: [...script.slice(1), script[0]] });
    rejects({ ...s, queue: queueFor(2) });
    rejects({ ...s, day: DAYS + 1, phase: 'lastMorning', queue: script });
  });
  test('served outside 0 to the queue length', () => {
    const s = base();
    rejects({ ...s, served: 1 });                                   // nobody is queueing
    rejects({ ...s, served: -1 });
    rejects({ ...s, queue: queueFor(1), served: 9 });
    rejects({ ...s, queue: queueFor(1), served: 2.5 });
  });
  test('the wrong number of flowers', () => { const s = base(); rejects({ ...s, flowers: s.flowers.slice(1) }); });
  test('a full queue mid-afternoon is still accepted', () => {
    const st = mem(); let s = arrive(newGame(flowers())); for (let i = 1; i <= 6; i++) s = pick(s, i);
    s = openShop(s); for (let i = 0; i < 8; i++) s = serveNext(s).state; save(s, st); expect(restore(st)).toEqual(s);
  });
});

test('rehydrate takes the positions from the layout and keeps what was picked when and in what order', () => {
  let s = arrive(newGame(flowers())); s = pick(pick(s, 4), 9);
  const layout = Array.from({ length: 30 }, (_, i) => ({ id: i, x: 500 + i, y: 300 + i, type: (i + 1) % 6, pickedDay: null, pickedSlot: null }));
  const r = rehydrate(s, layout);
  expect(r.flowers).toEqual(layout.map(f => ({ ...f, pickedDay: f.id === 4 || f.id === 9 ? 1 : null, pickedSlot: f.id === 4 ? 0 : f.id === 9 ? 1 : null })));
  expect({ ...r, flowers: [] }).toEqual({ ...s, flowers: [] });
});

test('a whole town round-trips after every step', () => {
  const steps: GameState[] = [];
  let s = newGame(flowers()); steps.push(s);
  s = arrive(s); steps.push(s);
  for (let d = 0; d < DAYS; d++) {
    for (let i = 0; i < PER_DAY; i++) { const f = s.flowers.find(x => canPick(s, x.id))!; s = pick(s, f.id); steps.push(s); }
    expect(s.phase).toBe('return');
    s = openShop(s); steps.push(s);
    for (let i = 0; i < QUEUE; i++) { s = serveNext(s).state; steps.push(s); }
    s = closeShop(s); expect(s.phase).toBe('evening'); steps.push(s);
    s = nextMorning(s); steps.push(s);
  }
  expect(s.phase).toBe('lastMorning');
  s = finish(s); expect(s.phase).toBe('ended'); steps.push(s);
  s = leave(s); expect(s.phase).toBe('leaving'); steps.push(s);
  for (const step of steps) { const st = mem(); save(step, st); expect(restore(st)).toEqual(step); }
  expect(new Set(steps.map(x => x.phase))).toEqual(new Set(['arrival', 'morning', 'return', 'afternoon', 'evening', 'lastMorning', 'ended', 'leaving']));
});
