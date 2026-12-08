// Hand-authored map data for assets/generated/meadow-c.png (cut to 1376x768), in picture pixels: the third town.
// The yellow cottage is on the left, the red on the right, the pond on the right, and the path runs straight down.
import { W, H } from '../config';
import type { TownMap } from './towns';
import type { RoofKind } from '../art/manifest';
import type { DecayKind, DecaySpot, Occluder, OwnedSpot, Post, Rect, Tree } from './meadow';

const WALK_BOUNDS: Rect = [30, 160, 1346, 756];
const PLANT_BOUNDS: Rect = [30, 232, 1346, 756];

/** Right of the path's stem, as in the first town. */
const CART_SPOT = { x: 860, y: 450 };
const CART_SOLID: Rect = [795, 420, 925, 456];
const START = { x: 970, y: 456 };

/** Peter's bee hive (base centre), left of where he stands, in the open grass on the left. */
const HIVE = { x: 54, y: 372 };
const HIVE_SOLID: Rect = [36, 356, 72, 372];
/** His other two hives, in a row with the first: he stands among them. */
const MORE_HIVES = [{ x: 164, y: 370 }, { x: 220, y: 370 }];
const MORE_HIVE_SOLIDS: Rect[] = MORE_HIVES.map(h => [h.x - 18, h.y - 16, h.x + 18, h.y]);

/** Rose's easel and Mary's bench (base centres), each just behind where she stands; the easel 46 by 65, the bench 70 by 48. */
const EASEL = { x: 1110, y: 330 }, BENCH = { x: 858, y: 240 };
const EASEL_SOLID: Rect = [1092, 320, 1128, 330], BENCH_SOLID: Rect = [825, 232, 891, 240];
/** No flower grows where either would hide it: at the easel's legs (its canvas stands clear above a flower behind it) and all of the bench. */
const FURNITURE: Rect[] = [[1087, 300, 1133, 330], [893, 192, 963, 240]];

/** Where a fence stood in the first painting, and later a washing line: open grass now, that anyone may cross, but still no flower's ground (so the flowers stand where they always did). */
const OLD_FENCE: Rect = [346, 397, 514, 444];

const SOLIDS: Rect[] = [
  [1062, 395, 1285, 545],  // pond (must stay first)
  [1015, 420, 1052, 446],  // stones left of the pond
  [1296, 424, 1328, 448],  // stone right of the pond
  [1060, 358, 1088, 378],  // stone above the pond
  [203, 362, 244, 390],    // rock, left
  [78, 490, 160, 548],     // big rock, left
  [948, 618, 993, 650],    // rock below the pond
  [350, 675, 414, 722],    // rock, bottom left
  [180, 140, 400, 218],    // yellow cottage footprint, down to the wall base
  [580, 140, 815, 215],    // blue cottage footprint
  [985, 140, 1232, 218],   // red cottage footprint, wing and main house
  [68, 125, 118, 165],     // trunk, tree far left
  [465, 135, 515, 180],    // trunk, tree between yellow and blue
  [880, 135, 928, 178],    // trunk, tree between blue and red
  [1283, 140, 1328, 182],  // trunk, tree far right
  HIVE_SOLID,              // Peter's bee hive
  ...MORE_HIVE_SOLIDS,
  EASEL_SOLID, BENCH_SOLID,
  CART_SOLID,              // the parked cart (must stay last)
];

const OCCLUDERS: Occluder[] = [
  // trees: crown and trunk; baseY is the trunk base
  { poly: [[20, 0], [160, 0], [160, 100], [125, 120], [118, 165], [68, 165], [62, 120], [20, 100]], baseY: 165, tree: 'other' },
  { poly: [[418, 5], [555, 5], [555, 105], [520, 128], [515, 180], [465, 180], [460, 128], [418, 105]], baseY: 180, tree: 'other' },
  { poly: [[835, 0], [970, 0], [970, 115], [932, 140], [928, 178], [880, 178], [876, 140], [835, 115]], baseY: 178, tree: 'apple' },
  { poly: [[1245, 5], [1372, 5], [1372, 125], [1332, 150], [1328, 182], [1283, 182], [1280, 150], [1245, 125]], baseY: 182, tree: 'other' },
  // cottages: roof and front wall; baseY is the wall base. The red cottage's side wing is set back.
  { poly: [[167, 0], [412, 0], [412, 150], [400, 152], [400, 218], [180, 218], [180, 152], [167, 150]], baseY: 218 },
  { poly: [[566, 0], [826, 0], [826, 145], [815, 148], [815, 215], [580, 215], [580, 148], [566, 145]], baseY: 215 },
  { poly: [[970, 20], [1065, 20], [1065, 200], [985, 200], [985, 150], [970, 150]], baseY: 200 },
  { poly: [[1050, 0], [1245, 0], [1245, 150], [1232, 152], [1232, 218], [1062, 218], [1062, 150], [1050, 148]], baseY: 218 },
];

const PATH: Rect[] = [
  [262, 218, 1172, 312],  // along the cottage fronts, with a stub to each door
  [655, 300, 735, 768],   // the stem, straight down from the blue door
];

const bbox = (poly: [number, number][]): Rect => {
  const xs = poly.map(p => p[0]), ys = poly.map(p => p[1]);
  return [Math.max(0, Math.min(...xs)), Math.max(0, Math.min(...ys)), Math.min(W, Math.max(...xs)), Math.min(H, Math.max(...ys))];
};

/** Where flowers never grow: the path, everything solid, and under every tree crown and roof. */
const NO_PLANT: Rect[] = [...PATH, ...SOLIDS, OLD_FENCE, ...FURNITURE, ...OCCLUDERS.map(o => bbox(o.poly))];

type Spec = [kind: DecayKind, x: number, y: number, w: number, h: number, ax?: number, ay?: number];
const SPECS: Spec[] = [
  // windows (anchor: foot of the front wall below)
  ['window', 290, 98, 40, 36, 290, 232],    // yellow, gable
  ['window', 221, 172, 40, 36, 221, 232],   // yellow, left
  ['window', 355, 172, 40, 36, 355, 232],   // yellow, right
  ['window', 696, 90, 40, 36, 696, 232],    // blue, gable
  ['window', 622, 170, 40, 36, 622, 232],   // blue, left
  ['window', 767, 170, 40, 36, 767, 232],   // blue, right
  ['window', 1026, 158, 40, 36, 1026, 232], // red, side wing
  ['window', 1147, 104, 40, 36, 1147, 232], // red, gable
  // doors, in the first town's order: red, blue, yellow
  ['door', 1148, 188, 50, 60, 1148, 232],
  ['door', 690, 186, 50, 60, 690, 232],
  ['door', 286, 188, 50, 60, 286, 232],
  // roofs
  ['roof', 256, 52, 80, 50, 222, 232],      // yellow, left slope (well inside it)
  ['roof', 660, 48, 80, 50, 628, 232],      // blue, left slope (well inside it)
  ['roof', 1030, 92, 90, 60, 1030, 232],    // red, side wing
  // the washing line, pond
  ['fence', 430, 420, 170, 50],
  ['pond', 1172, 468, 272, 192],
  // path
  ['path', 420, 272, 80, 50],
  ['path', 900, 272, 80, 50],
  ['path', 695, 390, 80, 50],
  ['path', 695, 520, 80, 50],
  ['path', 695, 630, 80, 50],
  ['path', 695, 730, 80, 50],
  // grass, spread over open ground
  ['grass', 60, 430, 70, 50],
  ['grass', 300, 340, 70, 50],
  ['grass', 540, 360, 70, 50],
  ['grass', 250, 500, 70, 50],
  ['grass', 330, 590, 70, 50],
  ['grass', 150, 640, 70, 50],
  ['grass', 530, 610, 70, 50],
  ['grass', 250, 735, 70, 50],
  ['grass', 560, 725, 70, 50],
  ['grass', 590, 480, 70, 50],
  ['grass', 990, 350, 70, 50],
  ['grass', 880, 540, 70, 50],
  ['grass', 820, 650, 70, 50],
  ['grass', 900, 740, 70, 50],
  ['grass', 1260, 300, 70, 50],
  ['grass', 1120, 620, 70, 50],
  ['grass', 1270, 660, 70, 50],
  ['grass', 1090, 735, 70, 50],
];

/** What each cottage's roof is made of, by its roof spot's x. */
const ROOF_OF: Record<number, RoofKind> = { 256: 'gold', 660: 'slate', 1030: 'red' };
const DECAY_SPOTS: DecaySpot[] = SPECS.map(([kind, x, y, w, h, ax = x, ay = y], id) => ({ id, kind, x, y, w, h, ax, ay, ...(kind === 'roof' ? { roof: ROOF_OF[x] } : {}) }));

/** From off the bottom edge, straight up the path, then right onto the grass to the cart. */
const ARRIVAL_PATH: [number, number][] = [
  [695, 800], [695, 620], [702, 520], [750, 468], [CART_SPOT.x, CART_SPOT.y],
];

/** On the grass at the pond's left-hand edge, where the water is heard from. */
const POND = { x: 1036, y: 496 };
/** On the water, towards the pond's far bank. */
const FROG = { x: 1150, y: 446 };
/** The crown of the tree between the blue and red cottages. */
const APPLE_TREE = { x: 902, y: 66 };
/** The painted tree, crown to shadow, between the two roofs; and the part of that above the blue cottage's shadow. */
/** The other painted trees, left to right. */
const TREES: Tree[] = [
  { foot: { x: 93, y: 166 }, covers: [{ rect: [18, 0, 164, 184], from: { x: 8, y: 190 } }] },
  { foot: { x: 487, y: 177 }, covers: [{ rect: [418, 14, 562, 198], from: { x: 560, y: 8 } }, { rect: [418, 92, 433, 198], from: { x: 410, y: 150 } }] },   // the yellow cottage's shadow is carried on
  { foot: { x: 1302, y: 177 }, covers: [{ rect: [1244, 10, 1376, 198], from: { x: 1372, y: 5 } }] },
];
const TREE_COVER: Rect = [832, 0, 969, 194], TREE_LIGHT: Rect = [832, 0, 851, 91];

/** The three flowers whose places belong to someone; they are flowers 0, 1 and 2, in this order. */
const OWNED: OwnedSpot[] = [
  { kind: 'patch', x: 215, y: 250, person: 0 },    // Lucy's, on the grass left of the yellow cottage's door
  { kind: 'grave', x: 1090, y: 660, person: 5 },   // Sara's, in open grass below the pond, right of the path
  { kind: 'box', x: 767, y: 230, person: 6 },      // Mary's, under the blue cottage's right window, at the foot of the wall
];

/** In front of each cottage's door, just below the wall base. */
const DOOR = { red: { x: 1148, y: 240 }, blue: { x: 690, y: 238 }, yellow: { x: 286, y: 240 } };

/** Where each of the eight spends the morning (feet): the first town's arrangement, laid out round this picture. */
const POSTS: Post[] = [
  { person: 0, x: 150, y: 256, door: DOOR.yellow },    // Lucy, beside her patch, clear of her flower so both are seen
  { person: 1, x: 1150, y: 338, door: DOOR.blue },     // Rose, at her easel above the pond, clear of where the seller starts
  { person: 2, x: 1184, y: 250, door: DOOR.red },      // Tom, on the red doorstep with his fiddle
  { person: 3, x: 112, y: 366, door: DOOR.blue },      // Peter, in the grass on the left, beside his hive
  { person: 4, x: 1236, y: 348, door: DOOR.yellow },   // Anne, beside Rose, by the pond
  { person: 5, x: 1144, y: 668, door: DOOR.red },      // John, beside Sara's grave, winding his watch
  { person: 6, x: 858, y: 254, door: DOOR.blue },      // Mary, on the bench by the blue door, knitting booties (well apart from John)
  { person: 7, x: 1114, y: 262, door: DOOR.yellow },   // Sally, beside Tom
];

/** The third town, as painted. */
export const TOWN_C: TownMap = {
  background: 'meadow-c',
  walkBounds: WALK_BOUNDS, plantBounds: PLANT_BOUNDS, solids: SOLIDS, noPlant: NO_PLANT,
  decaySpots: DECAY_SPOTS, occluders: OCCLUDERS,
  cartSpot: CART_SPOT, cartSolid: CART_SOLID, start: START,
  arrivalPath: ARRIVAL_PATH, pond: POND, hive: HIVE, hives: MORE_HIVES, easel: EASEL, bench: BENCH, frog: FROG, appleTree: APPLE_TREE, trees: TREES, treeCover: TREE_COVER, treeLight: TREE_LIGHT, owned: OWNED, posts: POSTS,
};
