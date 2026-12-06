import { save, restore, reset, rehydrate } from '../src/state/save';
import { SAVE_KEY } from '../src/config';
import { newGame, arrive, pick, openShop, serveNext } from '../src/state/game';
const mem = () => { const m = new Map<string, string>(); return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v), removeItem: (k: string) => void m.delete(k), m }; };
const flowers = () => Array.from({ length: 30 }, (_, i) => ({ id: i, x: i, y: i, type: i % 6, pickedDay: null }));
test('round trip mid-morning keeps the picked flowers and the basket', () => {
  const st = mem(); let s = arrive(newGame(flowers())); s = pick(pick(s, 4), 9); save(s, st); expect(restore(st)).toEqual(s);
});
test('round trip mid-queue keeps who is still waiting', () => {
  const st = mem(); let s = arrive(newGame(flowers())); for (let i = 0; i < 6; i++) s = pick(s, i);
  s = openShop(s, [3, 1, 4, 0, 5, 2, 7, 6]); s = serveNext(serveNext(s).state).state; save(s, st);
  const r = restore(st)!; expect(r.served).toBe(2); expect(r.queue).toEqual([3, 1, 4, 0, 5, 2, 7, 6]); expect(r.basket).toHaveLength(4);
});
test('nothing saved gives null', () => { expect(restore(mem())).toBeNull(); });
test('corrupt or foreign data gives null', () => {
  for (const bad of ['{', '[]', '{"version":2}', '{"version":2,"town":0,"day":1,"phase":"morning","flowers":[]}', 'null']) { const st = mem(); st.m.set('flower-shop-save-v2', bad); expect(restore(st)).toBeNull(); }
});
test('a version-1 save gives null', () => {
  const st = mem(); const old = { ...arrive(newGame(flowers())), version: 1 }; delete (old as { town?: number }).town;
  st.m.set('flower-shop-save-v2', JSON.stringify(old)); expect(restore(st)).toBeNull();
});
test('a save in a town that does not exist gives null', () => {
  const st = mem(); st.m.set('flower-shop-save-v2', JSON.stringify({ ...arrive(newGame(flowers())), town: 7 })); expect(restore(st)).toBeNull();
});
test('a town-1 mid-morning state round-trips', () => {
  const st = mem(); let s = arrive(newGame(flowers(), 1)); s = pick(s, 2); save(s, st); expect(restore(st)).toEqual(s); expect(restore(st)!.town).toBe(1);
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
  test('served outside 0 to the queue length', () => {
    const s = base();
    rejects({ ...s, served: 1 });                                   // nobody is queueing
    rejects({ ...s, served: -1 });
    rejects({ ...s, queue: [0, 1, 2, 3, 4, 5, 6, 7], served: 9 });
    rejects({ ...s, queue: [0, 1, 2, 3, 4, 5, 6, 7], served: 2.5 });
  });
  test('the wrong number of flowers', () => { const s = base(); rejects({ ...s, flowers: s.flowers.slice(1) }); });
  test('a full queue mid-afternoon is still accepted', () => {
    const st = mem(); let s = arrive(newGame(flowers())); for (let i = 0; i < 6; i++) s = pick(s, i);
    s = openShop(s, [0, 1, 2, 3, 4, 5, 6, 7]); for (let i = 0; i < 8; i++) s = serveNext(s).state; save(s, st); expect(restore(st)).toEqual(s);
  });
});

test('rehydrate takes the positions from the layout and keeps what was picked when', () => {
  let s = arrive(newGame(flowers())); s = pick(pick(s, 4), 9);
  const layout = Array.from({ length: 30 }, (_, i) => ({ id: i, x: 500 + i, y: 300 + i, type: (i + 1) % 6, pickedDay: null }));
  const r = rehydrate(s, layout);
  expect(r.flowers).toEqual(layout.map(f => ({ ...f, pickedDay: f.id === 4 || f.id === 9 ? 1 : null })));
  expect({ ...r, flowers: [] }).toEqual({ ...s, flowers: [] });
});
