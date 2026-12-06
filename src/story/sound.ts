/**
 * The town's sound as layers that live at places in the meadow, and which of
 * them are still alive. Each goes quiet with the life it belongs to: the
 * fiddle once Tom has given it away, the bees once no flower stands near
 * Peter's hives, the frog's croak with the frog. Pure: src/audio/layers.ts plays what this says.
 */
import { DAYS, TOTAL, BEES_NEAR, BELL_DAYS, CAT_BEHIND, CART_SOUND, LUCY_FLOWER, SINGING_DAYS, SOUND_REACH } from '../config';
import type { Flower, GameState } from '../state/game';
import { ambientVolume, catCount, frogOut } from '../state/rules';
import type { TownMap } from '../world/towns';
import { bubblesFor, hasTreasure, hush, outToday } from './story';
import { CAST, type PersonId } from './script';

export type LayerId = 'birds' | 'wind' | 'fiddle' | 'needles' | 'singing' | 'murmur' | 'ticking' | 'bees' | 'water' | 'frog' | 'cat' | 'bell';

/** A layer and where it lives: `x` and `y` null means everywhere. */
export interface Source { id: LayerId; x: number | null; y: number | null /* null = everywhere */; reach: number }

type Point = { x: number; y: number };

/** Whose sound is whose, found by the treasured thing that makes it, so the cast's order does not matter. */
const ownerOf = (treasure: string): PersonId => {
  const p = CAST.find(c => c.treasure === treasure);
  if (!p) throw new Error(`nobody's treasure is ${treasure}`);
  return p.id;
};
const TOM = ownerOf('fiddle'), JOHN = ownerOf('watch'), MARY = ownerOf('booties'), PETER = ownerOf('honey');

const everywhere = (id: LayerId): Source => ({ id, x: null, y: null, reach: 0 });
const at = (id: Exclude<LayerId, 'birds' | 'wind' | 'bell'>, p: Point): Source => ({ id, x: p.x, y: p.y, reach: SOUND_REACH[id] });

/** Phases in which the town has nothing left but the wind: the last morning, the dark and the leaving shot (and all of the last day, by its number). */
const STILL = new Set<GameState['phase']>(['lastMorning', 'ended', 'leaving']);

/**
 * Which layers are alive and where, for the town `s` is in. On the last day,
 * and with the last flower standing alone, and from then on, only the wind. People's sounds sit
 * at their posts while they are out that day, even once they have stepped back;
 * John's watch is heard from his post until he gives it, out or not.
 */
export function sourcesFor(s: GameState, map: TownMap): Source[] {
  const picked = s.flowers.filter(f => f.pickedDay !== null).length;
  if (hush(s) || picked >= TOTAL - 1 || STILL.has(s.phase) || s.day < 1 || s.day >= DAYS) return [everywhere('wind')];

  const out: Source[] = [everywhere('wind')];
  if (ambientVolume(s.day) > 0) out.push(everywhere('birds'));

  const today = outToday(s.day);
  const post = (person: PersonId) => (today.includes(person) ? map.posts.find(p => p.person === person) ?? null : null);
  const keeps = (person: PersonId) => hasTreasure(person, s.day, s.served);

  const tom = post(TOM), mary = post(MARY), john = map.posts.find(p => p.person === JOHN);
  if (tom && keeps(TOM)) out.push(at('fiddle', tom));
  if (mary && keeps(MARY)) out.push(at('needles', mary));
  if (john && keeps(JOHN)) out.push(at('ticking', john));

  const patch = map.owned.find(o => o.kind === 'patch');
  if (patch && s.day <= SINGING_DAYS && today.includes(patch.person)) out.push(at('singing', patch));

  // The day's talking pairs, both out: a murmur between them.
  const pairs = new Set<string>();
  for (const b of bubblesFor(s.day)) {
    if (b.to === null) continue;
    const a = post(b.person), c = post(b.to), key = [b.person, b.to].sort().join('-');
    if (!a || !c || pairs.has(key)) continue;
    pairs.add(key);
    out.push(at('murmur', { x: (a.x + c.x) / 2, y: (a.y + c.y) / 2 }));
  }

  const nearHives = beeFlowers(s, map);
  if (nearHives.length) {
    out.push(at('bees', { x: nearHives.reduce((t, f) => t + f.x, 0) / nearHives.length, y: nearHives.reduce((t, f) => t + f.y, 0) / nearHives.length }));
  }

  out.push(at('water', map.pond));
  if (frogOut(s.day)) out.push(at('frog', map.frog));

  const red = map.posts.find(p => CAST[p.person].home === 'red');
  if (red && catCount(s.day) > 0) out.push(at('cat', { x: red.door.x, y: red.door.y - CAT_BEHIND }));

  if (s.day <= BELL_DAYS) out.push(everywhere('bell'));
  return out;
}

/**
 * The flowers Peter's bees still work: every one but Lucy's standing within BEES_NEAR of where he stands, on a day
 * there are flowers. With none, the bees are gone: no hum, and none drawn round the hive.
 */
export function beeFlowers(s: GameState, map: TownMap): Flower[] {
  const peter = map.posts.find(p => p.person === PETER);
  if (!peter || s.day < 1 || s.day >= DAYS || hush(s)) return [];
  return s.flowers.filter(f => f.id !== LUCY_FLOWER && f.pickedDay === null && Math.hypot(f.x - peter.x, f.y - peter.y) <= BEES_NEAR);
}

/** How loud `source` is for someone at `listener`: 1 within a quarter of its reach, falling evenly to 0 at its reach; 1 everywhere for a source with no place. */
export function gainAt(source: Source, listener: Point): number {
  if (source.x === null || source.y === null) return 1;
  const d = Math.hypot(listener.x - source.x, listener.y - source.y), full = source.reach / 4;
  if (d <= full) return 1;
  if (d >= source.reach) return 0;
  return (source.reach - d) / (source.reach - full);
}

/**
 * The level of every alive layer, for `setLayers`: heard from `listener` in
 * the meadow, or with no place (`null`, as at the cart) each at CART_SOUND.
 * The birds also carry the day's volume. Where one layer lives in several
 * places (two talking pairs) the nearest counts. Layers left out are silent.
 */
export function levelsFor(s: GameState, map: TownMap, listener: Point | null): Partial<Record<LayerId, number>> {
  const levels: Partial<Record<LayerId, number>> = {};
  for (const source of sourcesFor(s, map)) {
    let level = listener ? gainAt(source, listener) : CART_SOUND;
    if (source.id === 'birds') level *= ambientVolume(s.day);
    levels[source.id] = Math.max(levels[source.id] ?? 0, level);
  }
  return levels;
}
