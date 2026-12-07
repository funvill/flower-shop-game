/**
 * The three towns the game moves through. Each is a meadow picture and the map
 * that goes with it; the street is the same in every town.
 */
import { W } from '../config';
import { TOWN_A, type DecaySpot, type Occluder, type OwnedSpot, type Post, type Rect, type Tree } from './meadow';
import { TOWN_C } from './meadow-c';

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
  /** His other hives, beside it: the centre of each one's base. One of `solids` covers each. */
  hives: { x: number; y: number }[];
  /** Rose's easel and Mary's bench, each the centre of its base, just behind where she stands. One of `solids` covers each foot. */
  easel: { x: number; y: number };
  bench: { x: number; y: number };
  /** The middle of the frog's lily pad, on the pond's water. */
  frog: { x: number; y: number };
  /** The middle of the crown of the tree that bears apples: the one Sara planted, by the red cottage. */
  appleTree: { x: number; y: number };
  /** The painted tree there is covered and a tree that changes by the day stands in its place: `treeCover` is what is laid
   *  over with the ground just below it; `treeLight`, a corner of that above a cottage's shadow, is plain grass. */
  /** The other painted trees, which thin and stand bare as the town fades (`treeStage`), back to front. */
  trees: Tree[];
  treeCover: Rect;
  treeLight: Rect;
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
    occluders: m.occluders.map(o => ({ ...o, poly: o.poly.map(([x, y]): [number, number] => [flipX(x), y]) })),
    cartSpot: flipPoint(m.cartSpot),
    cartSolid: flipRect(m.cartSolid),
    start: flipPoint(m.start),
    arrivalPath: m.arrivalPath.map(([x, y]): [number, number] => [flipX(x), y]),
    pond: flipPoint(m.pond),
    hive: flipPoint(m.hive),
    hives: m.hives.map(flipPoint),
    easel: flipPoint(m.easel),
    bench: flipPoint(m.bench),
    frog: flipPoint(m.frog),
    appleTree: flipPoint(m.appleTree),
    trees: m.trees.map(t => ({ foot: flipPoint(t.foot), covers: t.covers.map(c => ({ rect: flipRect(c.rect), from: flipPoint(c.from) })) })),
    treeCover: flipRect(m.treeCover),
    treeLight: flipRect(m.treeLight),
    owned: m.owned.map(o => ({ ...o, x: flipX(o.x) })),
    posts: m.posts.map(p => ({ ...p, x: flipX(p.x), door: flipPoint(p.door) })),
  };
}

const TOWN_MAPS: TownMap[] = [
  TOWN_A,
  mirrorMap(TOWN_A, 'meadow-b'),
  TOWN_C,
];

/** How many towns there are; after the last comes the first again. */
export const TOWNS = TOWN_MAPS.length;

/** Town 0 is the meadow as painted, town 1 its mirror image, town 2 the third painting with its own map. */
export function townMap(town: number): TownMap {
  const m = TOWN_MAPS[town];
  if (!m) throw new Error(`no such town: ${town}`);
  return m;
}
