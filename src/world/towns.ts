/**
 * The three towns the game moves through. Each is a meadow picture and the map
 * that goes with it; the street is the same in every town.
 */
import { W } from '../config';
import { TOWN_A, type DecaySpot, type Occluder, type OwnedSpot, type Post, type Rect } from './meadow';

export interface TownMap {
  background: string;                 // asset id
  walkBounds: Rect; plantBounds: Rect; solids: Rect[]; noPlant: Rect[];
  decaySpots: DecaySpot[]; occluders: Occluder[];
  cartSpot: { x: number; y: number }; cartSolid: Rect; start: { x: number; y: number };
  arrivalPath: [number, number][];
  /** Where the pond's water is heard from: standable ground at its edge. */
  pond: { x: number; y: number };
  /** Peter's bee hive: the centre of its base. One of `solids` covers its foot. */
  hive: { x: number; y: number };
  /** The middle of the frog's lily pad, on the pond's water. */
  frog: { x: number; y: number };
  /** The middle of the crown of the tree that bears apples: the one Sara planted, by the red cottage. */
  appleTree: { x: number; y: number };
  /** Exactly three, in the order patch, grave, box: flowers 0, 1 and 2 stand on these points. */
  owned: OwnedSpot[];
  /** Eight, one per person: where they stand in the morning and the door they go in by. */
  posts: Post[];
}

const flipX = (x: number) => W - x;
const flipRect = (r: Rect): Rect => [flipX(r[2]), r[1], flipX(r[0]), r[3]];   // keeps x0 < x1
const flipPoint = (p: { x: number; y: number }) => ({ x: flipX(p.x), y: p.y });

/** `m` reflected left to right about W / 2, shown over `background`. Order is kept: the pond's solid stays first, the cart solid last. */
export function mirrorMap(m: TownMap, background: string): TownMap {
  return {
    background,
    walkBounds: flipRect(m.walkBounds),
    plantBounds: flipRect(m.plantBounds),
    solids: m.solids.map(flipRect),
    noPlant: m.noPlant.map(flipRect),
    decaySpots: m.decaySpots.map(s => ({ ...s, x: flipX(s.x), ax: flipX(s.ax) })),
    occluders: m.occluders.map(o => ({ poly: o.poly.map(([x, y]): [number, number] => [flipX(x), y]), baseY: o.baseY })),
    cartSpot: flipPoint(m.cartSpot),
    cartSolid: flipRect(m.cartSolid),
    start: flipPoint(m.start),
    arrivalPath: m.arrivalPath.map(([x, y]): [number, number] => [flipX(x), y]),
    pond: flipPoint(m.pond),
    hive: flipPoint(m.hive),
    frog: flipPoint(m.frog),
    appleTree: flipPoint(m.appleTree),
    owned: m.owned.map(o => ({ ...o, x: flipX(o.x) })),
    posts: m.posts.map(p => ({ ...p, x: flipX(p.x), door: flipPoint(p.door) })),
  };
}

const TOWN_MAPS: TownMap[] = [
  TOWN_A,
  mirrorMap(TOWN_A, 'meadow-b'),
  // Interim: the first town's map under its own background id; authored afresh when its picture is painted.
  { ...TOWN_A, background: 'meadow-c' },
];

/** How many towns there are; after the last comes the first again. */
export const TOWNS = TOWN_MAPS.length;

/** Town 0 is the meadow as painted, town 1 its mirror image, town 2 the first town again until it has its own picture. */
export function townMap(town: number): TownMap {
  const m = TOWN_MAPS[town];
  if (!m) throw new Error(`no such town: ${town}`);
  return m;
}
