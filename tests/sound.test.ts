import { describe, expect, it } from 'vitest';
import { W, DAYS, FLOWER_SEED, TOTAL, BEES_NEAR, LUCY_FLOWER, QUEUE, CART_SOUND, AMBIENT_VOLUME, SINGING_DAYS, SOUND_REACH } from '../src/config';
import { playedUntil, afternoonOf } from '../src/state/dev';
import { leave, finish, type GameState } from '../src/state/game';
import { frogOut } from '../src/state/rules';
import { hasTreasure, outToday } from '../src/story/story';
import { CAST, type PersonId } from '../src/story/script';
import { placeFlowers } from '../src/world/placement';
import { townMap } from '../src/world/towns';
import { sourcesFor, gainAt, levelsFor, type LayerId, type Source } from '../src/story/sound';

const ALL: LayerId[] = ['birds', 'wind', 'fiddle', 'needles', 'singing', 'murmur', 'ticking', 'bees', 'water', 'frog', 'cat', 'bell'];
const DAY_ONE = ALL.filter(id => id !== 'frog' || frogOut(1));   // every layer alive on day one: the frog only if it is out then
const flowersOf = (town: number) => placeFlowers(FLOWER_SEED + town, townMap(town));
const morning = (day: number, town = 0) => playedUntil(flowersOf(town), day, town);
const ids = (s: GameState, town = s.town) => new Set(sourcesFor(s, townMap(town)).map(x => x.id));
const ownerOf = (treasure: string): PersonId => CAST.find(p => p.treasure === treasure)!.id;
const TOM = ownerOf('fiddle'), MARY = ownerOf('booties'), JOHN = ownerOf('watch'), PETER = ownerOf('honey');

/** Every morning and every point of every afternoon before the last day, with its day and how many are served. */
const beforeTheLastDay = (() => {
  const out: { s: GameState; day: number; served: number }[] = [];
  for (let day = 1; day < DAYS; day++) {
    const m = morning(day);
    out.push({ s: m, day, served: 0 });
    for (let served = 0; served <= QUEUE; served++) out.push({ s: afternoonOf(m, served), day, served });
  }
  return out;
})();

describe('which layers are alive', () => {
  it('has every layer on day one in town 0', () => {
    expect([...ids(morning(1))].sort()).toEqual([...DAY_ONE].sort());
  });

  it('has the fiddle while Tom is out and still has it', () => {
    for (const { s, day, served } of beforeTheLastDay) {
      expect(ids(s).has('fiddle'), `day ${day}, ${served} served`).toBe(outToday(day).includes(TOM) && hasTreasure(TOM, day, served));
    }
    expect(beforeTheLastDay.some(({ s }) => ids(s).has('fiddle'))).toBe(true);
    expect(beforeTheLastDay.some(({ s }) => !ids(s).has('fiddle'))).toBe(true);
  });

  it('has the needles while Mary is out and still has her knitting', () => {
    for (const { s, day, served } of beforeTheLastDay) {
      expect(ids(s).has('needles'), `day ${day}, ${served} served`).toBe(outToday(day).includes(MARY) && hasTreasure(MARY, day, served));
    }
    expect(beforeTheLastDay.some(({ s }) => ids(s).has('needles'))).toBe(true);
  });

  it("ticks at John's post while he has the watch, out or not, and never again once he has given it", () => {
    for (const { s, day, served } of beforeTheLastDay) {
      expect(ids(s).has('ticking'), `day ${day}, ${served} served`).toBe(hasTreasure(JOHN, day, served));
    }
    expect(beforeTheLastDay.some(({ s, day }) => ids(s).has('ticking') && !outToday(day).includes(JOHN))).toBe(true);
    expect(beforeTheLastDay.some(({ s }) => !ids(s).has('ticking'))).toBe(true);
    const tick = sourcesFor(morning(1), townMap(0)).find(x => x.id === 'ticking')!, post = townMap(0).posts.find(p => p.person === JOHN)!;
    expect([tick.x, tick.y, tick.reach]).toEqual([post.x, post.y, SOUND_REACH.ticking]);
  });

  it('has the singing at her patch on the singing days while she is out', () => {
    const patch = townMap(0).owned.find(o => o.kind === 'patch')!;
    for (let day = 1; day < DAYS; day++) {
      expect(ids(morning(day)).has('singing'), `day ${day}`).toBe(day <= SINGING_DAYS && outToday(day).includes(patch.person));
    }
  });

  it("stops the bees once no flower but Lucy's stands within reach of Peter's post, while hers still stands", () => {
    const s = morning(1), post = townMap(0).posts.find(p => p.person === PETER)!;
    const near = (f: { id: number; x: number; y: number }) => f.id !== LUCY_FLOWER && Math.hypot(f.x - post.x, f.y - post.y) <= BEES_NEAR;
    const lucy = s.flowers.find(f => f.id === LUCY_FLOWER)!;
    expect(Math.hypot(lucy.x - post.x, lucy.y - post.y)).toBeLessThanOrEqual(BEES_NEAR);   // hers is near the hives, and does not count
    expect(s.flowers.some(near)).toBe(true);
    const bare: GameState = { ...s, flowers: s.flowers.map((f, i) => (near(f) ? { ...f, pickedDay: 1, pickedSlot: i % 6 } : f)) };
    expect(bare.flowers.find(f => f.id === LUCY_FLOWER)!.pickedDay).toBeNull();
    expect(bare.flowers.filter(f => f.pickedDay !== null).length).toBeLessThan(TOTAL - 1);
    expect(ids(bare).has('bees')).toBe(false);
    expect(ids(bare).has('water')).toBe(true);
    const one = bare.flowers.findIndex(f => near(f));
    const left: GameState = { ...bare, flowers: bare.flowers.map((f, i) => (i === one ? { ...f, pickedDay: null, pickedSlot: null } : f)) };
    expect(ids(left).has('bees')).toBe(true);   // one other flower near the hives keeps them
  });

  it('hears the water at the map\'s pond', () => {
    for (const town of [0, 1, 2]) {
      const water = sourcesFor(morning(1, town), townMap(town)).find(x => x.id === 'water')!;
      expect([water.x, water.y]).toEqual([townMap(town).pond.x, townMap(town).pond.y]);
    }
  });

  it('croaks at the pond on the days the frog is out, and never on the others', () => {
    for (const { s, day, served } of beforeTheLastDay) {
      expect(ids(s).has('frog'), `day ${day}, ${served} served`).toBe(frogOut(day));
    }
    expect(beforeTheLastDay.some(({ s }) => ids(s).has('frog'))).toBe(beforeTheLastDay.some(({ day }) => frogOut(day)));
    expect(beforeTheLastDay.some(({ s }) => !ids(s).has('frog'))).toBe(true);
    for (const town of [0, 1, 2]) {
      const day = [...Array(DAYS).keys()].map(d => d + 1).find(frogOut);
      if (day === undefined) continue;
      const frog = sourcesFor(morning(day, town), townMap(town)).find(x => x.id === 'frog')!;
      expect([frog.x, frog.y, frog.reach]).toEqual([townMap(town).pond.x, townMap(town).pond.y, SOUND_REACH.frog]);
    }
  });

  it('hushes the frog with the rest, even on a day it is out: one flower left, or a still phase', () => {
    const day = [...Array(DAYS).keys()].map(d => d + 1).find(frogOut);
    if (day === undefined) return;
    const s = morning(day);
    expect(ids(s).has('frog')).toBe(true);
    let picked = 0;
    const hushed: GameState = { ...s, flowers: s.flowers.map(f => (f.pickedDay === null && f.id !== LUCY_FLOWER ? { ...f, pickedDay: day, pickedSlot: picked++ % 6 } : f)) };
    expect([...ids(hushed)]).toEqual(['wind']);
    for (const phase of ['lastMorning', 'ended', 'leaving'] as const) expect([...ids({ ...s, phase })]).toEqual(['wind']);
  });

  it('keeps only the wind on the last day, morning and afternoon', () => {
    const last = morning(DAYS);
    expect([...ids(last)]).toEqual(['wind']);
    for (let served = 0; served <= QUEUE; served++) expect([...ids(afternoonOf(last, served))]).toEqual(['wind']);
  });

  it('keeps only the wind with one flower left, and after', () => {
    const s = morning(DAYS);
    let picked = 0;
    const hushed: GameState = { ...s, flowers: s.flowers.map(f => (f.pickedDay === null && f.id !== LUCY_FLOWER ? { ...f, pickedDay: DAYS, pickedSlot: picked++ % 6 } : f)) };
    expect(hushed.flowers.filter(f => f.pickedDay !== null).length).toBe(TOTAL - 1);
    expect([...ids(hushed)]).toEqual(['wind']);
    expect([...ids({ ...hushed, phase: 'return' })]).toEqual(['wind']);   // nothing comes back once she has walked on
  });

  it('keeps only the wind on the last morning, in the dark and the leaving shot (the morning after the last day never throws)', () => {
    const last = morning(DAYS + 1);
    expect(last.phase).toBe('lastMorning');
    const ended = finish(last), leaving = leave(ended);
    for (const s of [last, ended, leaving]) {
      expect([...ids(s)]).toEqual(['wind']);
      expect(levelsFor(s, townMap(s.town), null)).toEqual({ wind: CART_SOUND });
      expect(levelsFor(s, townMap(s.town), townMap(s.town).cartSpot)).toEqual({ wind: 1 });
    }
  });

  it('follows the mirrored map in town 1: every placed layer but the bees is where town 0 has it, reflected', () => {
    const mirrored = sourcesFor(morning(1, 1), townMap(1)).filter(x => x.x !== null && x.id !== 'bees');
    const first = sourcesFor(morning(1, 0), townMap(0)).filter(x => x.x !== null && x.id !== 'bees');
    expect(mirrored.length).toBeGreaterThan(0);
    expect(mirrored).toEqual(first.map(x => ({ ...x, x: W - x.x! })));
    const fiddle = mirrored.find(x => x.id === 'fiddle')!, post = townMap(1).posts.find(p => p.person === TOM)!;
    expect([fiddle.x, fiddle.y]).toEqual([post.x, post.y]);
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

  it('gives the birds the day volume and the cart its share of every alive layer', () => {
    const one = levelsFor(morning(1), townMap(0), null), two = levelsFor(morning(2), townMap(0), null);
    expect(one.birds).toBe(CART_SOUND * AMBIENT_VOLUME[0]);
    expect(two.birds).toBe(CART_SOUND * AMBIENT_VOLUME[1]);
    expect(one.fiddle).toBe(CART_SOUND);
    expect(Object.keys(one).sort()).toEqual([...DAY_ONE].sort());
  });
});
