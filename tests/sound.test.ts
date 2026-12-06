import { describe, expect, it } from 'vitest';
import { DAYS, FLOWER_SEED, TOTAL, BEES_NEAR } from '../src/config';
import { playedUntil, afternoonOf } from '../src/state/dev';
import { leave, finish, rest, type GameState } from '../src/state/game';
import { placeFlowers } from '../src/world/placement';
import { townMap } from '../src/world/towns';
import { sourcesFor, gainAt, levelsFor, type LayerId, type Source } from '../src/story/sound';

const ALL: LayerId[] = ['birds', 'wind', 'fiddle', 'needles', 'singing', 'murmur', 'ticking', 'bees', 'water', 'cat', 'bell'];
const flowersOf = (town: number) => placeFlowers(FLOWER_SEED + town, townMap(town));
const morning = (day: number, town = 0) => playedUntil(flowersOf(town), day, town);
const ids = (s: GameState, town = s.town) => new Set(sourcesFor(s, townMap(town)).map(x => x.id));

describe('which layers are alive', () => {
  it('has every layer on day one in town 0', () => {
    expect([...ids(morning(1))].sort()).toEqual([...ALL].sort());
  });

  it("drops the fiddle once Tom has given it: from day three's afternoon on, and on day four's morning", () => {
    expect(ids(morning(3)).has('fiddle')).toBe(true);
    expect(ids(afternoonOf(morning(3), 0)).has('fiddle')).toBe(true);    // Tom's turn is first
    expect(ids(afternoonOf(morning(3), 1)).has('fiddle')).toBe(false);
    expect(ids(afternoonOf(morning(3), 8)).has('fiddle')).toBe(false);
    expect(ids(morning(4)).has('fiddle')).toBe(false);
  });

  it("drops the needles after Mary's turn, and she is not out on day three", () => {
    expect(ids(morning(2)).has('needles')).toBe(true);
    expect(ids(afternoonOf(morning(3), 2)).has('needles')).toBe(false);
    expect(ids(morning(4)).has('needles')).toBe(false);
  });

  it('stops the singing after day three', () => {
    expect(ids(morning(3)).has('singing')).toBe(true);
    expect(ids(morning(4)).has('singing')).toBe(false);
  });

  it("stops the bees once no flower stands within reach of Peter's post", () => {
    const s = morning(1), post = townMap(0).posts.find(p => p.person === 3)!;
    const near = (f: { x: number; y: number }) => Math.hypot(f.x - post.x, f.y - post.y) <= BEES_NEAR;
    expect(s.flowers.some(near)).toBe(true);
    const bare: GameState = { ...s, flowers: s.flowers.map((f, i) => (near(f) ? { ...f, pickedDay: 1, pickedSlot: i % 6 } : f)) };
    expect(bare.flowers.filter(f => f.pickedDay !== null).length).toBeLessThan(TOTAL - 1);
    expect(ids(bare).has('bees')).toBe(false);
    expect(ids(bare).has('water')).toBe(true);
  });

  it("has no murmur, cat or bell on day five's morning", () => {
    const five = ids(morning(5));
    for (const id of ['murmur', 'cat', 'bell'] as LayerId[]) expect(five.has(id)).toBe(false);
    expect(five.has('wind')).toBe(true);
  });

  it('keeps only the wind with 29 picked, and after', () => {
    const s = morning(5);
    let picked = 0;
    const hushed: GameState = { ...s, flowers: s.flowers.map(f => (f.pickedDay === null && f.id !== 0 ? { ...f, pickedDay: 5, pickedSlot: picked++ % 6 } : f)) };
    expect(hushed.flowers.filter(f => f.pickedDay !== null).length).toBe(TOTAL - 1);
    expect([...ids(hushed)]).toEqual(['wind']);
    expect([...ids({ ...hushed, phase: 'return' })]).toEqual(['wind']);   // nothing comes back once she has walked on
  });

  it('keeps only the wind on the last morning, in the dark, the leaving shot and the rest (day six never throws)', () => {
    const last = morning(DAYS + 1);
    expect(last.phase).toBe('lastMorning');
    const ended = finish(last), leaving = leave(ended), atRest = rest(leaving, flowersOf(0));
    for (const s of [last, ended, leaving, atRest]) {
      expect([...ids(s)]).toEqual(['wind']);
      expect(levelsFor(s, townMap(s.town), null)).toEqual({ wind: 0.5 });
      expect(levelsFor(s, townMap(s.town), townMap(s.town).cartSpot)).toEqual({ wind: 1 });
    }
  });

  it("follows the mirrored map in town 1: the fiddle is at Tom's post there", () => {
    const fiddle = sourcesFor(morning(1, 1), townMap(1)).find(x => x.id === 'fiddle')!;
    const post = townMap(1).posts.find(p => p.person === 2)!;
    expect([fiddle.x, fiddle.y]).toEqual([post.x, post.y]);
    const placed = sourcesFor(morning(1, 1), townMap(1)).filter(x => x.x !== null);
    for (const x of placed) expect(x.x).toBeGreaterThanOrEqual(0);
  });
});

describe('how loud a layer is where she stands', () => {
  const at: Source = { id: 'fiddle', x: 400, y: 300, reach: 200 };

  it('is 1 at the source and 0 at its reach, never rising as she walks away', () => {
    expect(gainAt(at, { x: 400, y: 300 })).toBe(1);
    expect(gainAt(at, { x: 600, y: 300 })).toBe(0);
    expect(gainAt(at, { x: 400, y: 900 })).toBe(0);
    let last = Infinity;
    for (let d = 0; d <= 220; d += 5) {
      const g = gainAt(at, { x: 400 + d, y: 300 });
      expect(g).toBeLessThanOrEqual(last);
      expect(g).toBeGreaterThanOrEqual(0);
      last = g;
    }
    expect(gainAt(at, { x: 400 + 50, y: 300 })).toBe(1);   // full inside a quarter of the reach
  });

  it('is 1 everywhere for a source with no place', () => {
    expect(gainAt({ id: 'wind', x: null, y: null, reach: 0 }, { x: 9999, y: -50 })).toBe(1);
  });

  it('gives the birds the day volume and the cart half of every alive layer', () => {
    const one = levelsFor(morning(1), townMap(0), null), two = levelsFor(morning(2), townMap(0), null);
    expect(one.birds).toBe(0.5);
    expect(two.birds).toBe(0.5 * 0.75);
    expect(one.fiddle).toBe(0.5);
    expect(Object.keys(one).sort()).toEqual([...ALL].sort());
  });
});
