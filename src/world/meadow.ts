// Hand-authored map data for assets/generated/meadow.jpg (1376x768), in picture pixels: the first town.
import { W, H } from '../config';
import type { TownMap } from './towns';
import type { PersonId } from '../story/script';
import type { RoofKind } from '../art/manifest';

export type Rect = [x0: number, y0: number, x1: number, y1: number];
/** 'fence' is where the washing line stands (it was a fence in the first painting): once run down, the line hangs bare. */
export type DecayKind = 'window' | 'door' | 'roof' | 'fence' | 'pond' | 'path' | 'grass';

/**
 * A feature that wears as the land fades.
 * `x, y` (centre), `w`, `h` cover the feature itself in the picture: that is where it is drawn.
 * `ax, ay` is the point on the ground whose flowers the spot follows. For cottage features
 * (window, door, roof) it is the foot of that cottage's front wall below the feature; for every
 * other kind it equals `x, y`. The meadow calls `isRunDown({ x: s.ax, y: s.ay }, state)`.
 */
/** `roof`: on a roof spot, what the roof is made of, which decides the patches it takes. */
export interface DecaySpot { id: number; kind: DecayKind; x: number; y: number; w: number; h: number; ax: number; ay: number; roof?: RoofKind; }

/** A flower whose place belongs to someone: Lucy's patch, Sara's grave (John's), the window box at Mary's. */
export interface OwnedSpot { kind: 'patch' | 'grave' | 'box'; x: number; y: number; person: PersonId; }

/** Where one of the eight spends the morning, and the door they go in by when the grey reaches them. */
export interface Post { person: PersonId; x: number; y: number; door: { x: number; y: number }; }

/** Drawn over her when her feet are above `baseY` (a tree's trunk base, a cottage's wall base). */
/** `tree`: it is a painted tree (Sara's apple tree, or another), which hides nobody once it stands bare. */
export interface Occluder { poly: [number, number][]; baseY: number; tree?: 'apple' | 'other' }
/** A painted tree that goes bare: `covers` are laid over it in turn, each filled with the ground's colour at `from`; a bare tree then stands with its foot at `foot`. */
export interface Tree { foot: { x: number; y: number }; covers: { rect: Rect; from: { x: number; y: number } }[] }

/** Where her feet box may be. The top is open up to the cottage walls and the tree trunks. */
const WALK_BOUNDS: Rect = [30, 160, 1346, 756];
/** Where flowers may grow (their feet box, as for hers): the open meadow below the cottages. */
const PLANT_BOUNDS: Rect = [30, 232, 1346, 756];

const CART_SPOT = { x: 830, y: 440 };
const CART_SOLID: Rect = [765, 410, 895, 446];
const START = { x: 940, y: 446 };

/** Peter's bee hive (base centre), right of where he stands, between two flowers and clear of both in every town. */
const HIVE = { x: 1322, y: 390 };
const HIVE_SOLID: Rect = [1304, 374, 1340, 390];
/** His other two hives, in a row with the first, on the grass just above the big rock: he stands among them. */
const MORE_HIVES = [{ x: 1214, y: 382 }, { x: 1158, y: 382 }];
const MORE_HIVE_SOLIDS: Rect[] = MORE_HIVES.map(h => [h.x - 18, h.y - 16, h.x + 18, h.y]);

/** Rose's easel, a step in front of her and to her right, well clear of the pond's water, and Mary's bench just behind her (base centres); the easel 46 by 65, the bench 70 by 48. */
const EASEL = { x: 400, y: 492 }, BENCH = { x: 625, y: 240 };
const EASEL_SOLID: Rect = [382, 482, 418, 492], BENCH_SOLID: Rect = [592, 232, 658, 240];
/** No flower grows where the bench would hide it. The easel takes no flower's ground: the one that stands before its legs stays where it always was. */
const FURNITURE: Rect[] = [[520, 192, 590, 240]];

/** Where a fence stood in the first painting, and later a washing line: open grass now, that anyone may cross, but still no flower's ground (so the flowers stand where they always did). */
const OLD_FENCE: Rect = [410, 375, 578, 422];

const SOLIDS: Rect[] = [
  [95, 395, 328, 548],    // pond (must stay first)
  [45, 420, 90, 458],     // stones left of the pond
  [96, 358, 120, 378],    // stone above the pond
  [1000, 307, 1046, 350], // rock below the yellow cottage's path
  [1193, 388, 1280, 455], // big rock, right
  [1240, 152, 1286, 190], // rock beside the yellow cottage
  [183, 690, 229, 728],   // rock, bottom left
  [230, 733, 268, 762],   // rock, bottom left
  [160, 140, 418, 224],   // red cottage footprint, wing and main house, down to the wall base
  [598, 140, 836, 222],   // blue cottage footprint
  [1008, 145, 1226, 222], // yellow cottage footprint
  [10, 210, 60, 252],     // trunk, tree far left
  [490, 112, 545, 155],   // trunk, tree between red and blue
  [898, 112, 952, 158],   // trunk, tree between blue and yellow
  [1262, 40, 1300, 80],   // trunk, upper tree far right
  [1330, 140, 1376, 185], // trunk, lower tree far right
  HIVE_SOLID,             // Peter's bee hive
  ...MORE_HIVE_SOLIDS,
  EASEL_SOLID, BENCH_SOLID,
  CART_SOLID,             // the parked cart (must stay last)
];

const OCCLUDERS: Occluder[] = [
  // trees: crown and trunk; baseY is the trunk base
  // far left: the rear (upper) tree, then the front (lower) tree, whose crown overlaps it
  { poly: [[0, 0], [145, 0], [145, 105], [105, 120], [0, 120]], baseY: 125, tree: 'other' },
  { poly: [[0, 78], [60, 72], [100, 92], [105, 120], [105, 200], [92, 214], [62, 216], [60, 255], [8, 255], [0, 240]], baseY: 252, tree: 'other' },
  { poly: [[445, 0], [585, 0], [585, 100], [550, 125], [545, 155], [490, 155], [485, 125], [445, 100]], baseY: 155, tree: 'apple' },
  { poly: [[852, 0], [995, 0], [995, 100], [955, 125], [952, 158], [898, 158], [893, 125], [852, 100]], baseY: 155, tree: 'other' },
  // far right: the rear (upper) tree, then the front (lower) tree
  { poly: [[1218, 0], [1376, 0], [1300, 40], [1300, 80], [1262, 80], [1218, 40]], baseY: 80, tree: 'other' },
  { poly: [[1300, 40], [1376, 0], [1376, 185], [1334, 185], [1334, 142], [1310, 136], [1294, 126], [1289, 100], [1293, 60]], baseY: 182, tree: 'other' },
  // cottages: roof and front wall; baseY is the wall base. The red cottage's side wing is set back.
  { poly: [[150, 20], [262, 20], [232, 140], [242, 145], [242, 207], [160, 207], [160, 137], [150, 137]], baseY: 207 },
  { poly: [[262, 0], [430, 0], [430, 148], [418, 150], [418, 224], [242, 224], [242, 145], [232, 140]], baseY: 224 },
  { poly: [[585, 0], [848, 0], [848, 145], [836, 148], [836, 222], [598, 222], [598, 145], [585, 140]], baseY: 222 },
  { poly: [[998, 0], [1238, 0], [1238, 150], [1226, 150], [1226, 222], [1008, 222], [1008, 150], [998, 148]], baseY: 222 },
];

const PATH: Rect[] = [
  [295, 222, 1145, 305], // along the cottage fronts, with a stub to each door
  [655, 300, 745, 470],  // the stem going down from the blue door
  [540, 460, 735, 515],  // the bend, upper
  [475, 495, 640, 560],  // the bend, lower
  [455, 550, 540, 768],  // down to the bottom edge
];

const bbox = (poly: [number, number][]): Rect => {
  const xs = poly.map(p => p[0]), ys = poly.map(p => p[1]);
  return [Math.max(0, Math.min(...xs)), Math.max(0, Math.min(...ys)), Math.min(W, Math.max(...xs)), Math.min(H, Math.max(...ys))];
};

/** Where flowers never grow: the path, everything solid, and under every tree crown and roof. */
const NO_PLANT: Rect[] = [...PATH, ...SOLIDS.filter(r => r !== EASEL_SOLID), OLD_FENCE, ...FURNITURE, ...OCCLUDERS.map(o => bbox(o.poly))];

type Spec = [kind: DecayKind, x: number, y: number, w: number, h: number, ax?: number, ay?: number];
const SPECS: Spec[] = [
  // windows (anchor: foot of the front wall below)
  ['window', 210, 162, 40, 36, 210, 236],   // red, side wing
  ['window', 332, 107, 40, 36, 332, 236],   // red, gable
  ['window', 716, 93, 40, 36, 716, 236],    // blue, gable
  ['window', 640, 172, 40, 36, 640, 236],   // blue, left
  ['window', 788, 172, 40, 36, 740, 236],   // blue, right (anchor nudged left: the ground right of the cart is kept clear beside her)
  ['window', 1115, 98, 40, 36, 1115, 236],  // yellow, gable
  ['window', 1048, 177, 40, 36, 1048, 236], // yellow, left
  ['window', 1182, 177, 40, 36, 1182, 236], // yellow, right
  // doors
  ['door', 334, 187, 50, 60, 334, 236],
  ['door', 709, 184, 50, 60, 709, 236],
  ['door', 1110, 187, 50, 60, 1110, 236],
  // roofs
  ['roof', 215, 105, 90, 60, 215, 236],     // red, side wing
  ['roof', 645, 46, 80, 50, 625, 236],      // blue, left slope (well inside it: clear of the eave and the gable)
  ['roof', 1052, 48, 80, 50, 1205, 236],    // yellow, left slope (well inside it: clear of the eave and the gable)
  // the washing line (over the painted fence), pond
  ['fence', 494, 398, 170, 50],
  ['pond', 212, 470, 272, 192],
  // path
  ['path', 420, 262, 80, 50],
  ['path', 960, 262, 80, 50],
  ['path', 700, 380, 56, 50],   // narrower: the path is narrow here, and a wider crack runs onto the grass
  ['path', 590, 500, 80, 50],
  ['path', 497, 610, 80, 50],
  ['path', 497, 720, 80, 50],
  // grass, spread over open ground
  ['grass', 110, 300, 70, 50],
  ['grass', 360, 320, 70, 50],
  ['grass', 600, 345, 70, 50],
  ['grass', 390, 480, 70, 50],
  ['grass', 60, 600, 70, 50],
  ['grass', 250, 610, 70, 50],
  ['grass', 370, 690, 70, 50],
  ['grass', 90, 730, 70, 50],
  ['grass', 610, 610, 70, 50],
  ['grass', 700, 710, 70, 50],
  ['grass', 820, 560, 70, 50],
  ['grass', 870, 680, 70, 50],
  ['grass', 1000, 500, 70, 50],
  ['grass', 1060, 620, 70, 50],
  ['grass', 1150, 370, 70, 50],   // round the foot of Peter's middle hive, drawn over it (it is pinned: town 0's flowers grow round these spots)
  ['grass', 1290, 520, 70, 50],
  ['grass', 1200, 700, 70, 50],
  ['grass', 1010, 740, 70, 50],
];

/** What each cottage's roof is made of, by its roof spot's x. */
const ROOF_OF: Record<number, RoofKind> = { 215: 'red', 645: 'slate', 1052: 'gold' };
const DECAY_SPOTS: DecaySpot[] = SPECS.map(([kind, x, y, w, h, ax = x, ay = y], id) => ({ id, kind, x, y, w, h, ax, ay, ...(kind === 'roof' ? { roof: ROOF_OF[x] } : {}) }));

/** From off the bottom edge, up the path, then right onto the grass to the cart. */
const ARRIVAL_PATH: [number, number][] = [
  [490, 800], [492, 620], [505, 560], [560, 515], [650, 485], [700, 440], [CART_SPOT.x, CART_SPOT.y],
];

/** On the grass at the pond's right-hand edge, where the water is heard from. */
const POND = { x: 372, y: 470 };
/** On the water, towards the pond's far bank. */
const FROG = { x: 236, y: 452 };
/** The crown of the tree between the red and blue cottages. */
const APPLE_TREE = { x: 514, y: 58 };
/** The painted tree, crown to shadow, between the two roofs; and the part of that above the red cottage's shadow. */
const GRASS_L = { x: 120, y: 240 }, GRASS_M = { x: 990, y: 185 }, GRASS_R = { x: 1280, y: 125 };
/** The other painted trees, back to front: the pair far left, the one between blue and yellow, the pair far right. */
const TREES: Tree[] = [
  { foot: { x: 82, y: 128 }, covers: [{ rect: [0, 0, 148, 112], from: GRASS_L }, { rect: [0, 100, 132, 165], from: GRASS_L }] },
  { foot: { x: 33, y: 254 }, covers: [{ rect: [0, 160, 108, 216], from: GRASS_L }, { rect: [0, 205, 92, 276], from: GRASS_L }] },
  { foot: { x: 924, y: 157 }, covers: [{ rect: [850, 0, 998, 178], from: GRASS_M }, { rect: [850, 52, 871, 178], from: { x: 860, y: 190 } }] },   // the blue cottage's shadow is carried up
  { foot: { x: 1281, y: 82 }, covers: [{ rect: [1240, 0, 1376, 104], from: GRASS_R }, { rect: [1218, 0, 1240, 14], from: GRASS_R }, { rect: [1240, 20, 1262, 104], from: { x: 1250, y: 210 } }] },
  { foot: { x: 1352, y: 186 }, covers: [{ rect: [1286, 8, 1376, 148], from: GRASS_R }, { rect: [1308, 148, 1376, 204], from: GRASS_R }] },   // clear of the rock
];
const TREE_COVER: Rect = [439, 0, 585, 175], TREE_LIGHT: Rect = [439, 0, 459, 76];

/**
 * The three flowers whose places belong to someone; they are flowers 0, 1 and 2, in this order.
 * The patch and the box stand on the strip of grass between a cottage wall and the path, which
 * the coarse no-plant rectangles cover; they are placed by hand, not by those rules.
 */
const OWNED: OwnedSpot[] = [
  { kind: 'patch', x: 1182, y: 250, person: 0 },   // Lucy's, on the grass right of the yellow cottage's door
  { kind: 'grave', x: 330, y: 660, person: 5 },    // Sara's, in open grass below the pond, left of the path
  { kind: 'box', x: 788, y: 236, person: 6 },      // Mary's, under the blue cottage's right window, at the foot of the wall
];

/** In front of each cottage's door, just below the wall base (the door decay spots' anchors at y 236 touch the wall). */
const DOOR = { red: { x: 334, y: 240 }, blue: { x: 709, y: 240 }, yellow: { x: 1110, y: 240 } };

/**
 * Where each of the eight spends the morning (feet), clear of every flower's sprite in towns 0 and 1,
 * and clear of each other. The pairs who talk on day one stand close (tests/posts.test.ts):
 * Tom and Sally, John and Mary (in the gap between the red and blue cottages), Rose and Anne.
 */
const POSTS: Post[] = [
  { person: 0, x: 1252, y: 256, door: DOOR.yellow },   // Lucy, beside her patch, clear of her flower so both are seen
  { person: 1, x: 368, y: 478, door: DOOR.blue },      // Rose, at her easel, facing the pond
  { person: 2, x: 300, y: 250, door: DOOR.red },       // Tom, on the red doorstep with his fiddle
  { person: 3, x: 1266, y: 386, door: DOOR.blue },     // Peter, in the gap between his hives, in front of them, clear of the big rock
  { person: 4, x: 436, y: 376, door: DOOR.yellow },    // Anne, up and right of Rose's easel, away from the pond and well clear of John (and of the cart's road in)
  { person: 5, x: 384, y: 668, door: DOOR.red },       // John, beside Sara's grave, winding his watch
  { person: 6, x: 625, y: 254, door: DOOR.blue },      // Mary, on the bench by the blue door, knitting booties (well apart from John)
  { person: 7, x: 368, y: 262, door: DOOR.yellow },    // Sally, beside Tom
];

/** The first town, as painted. */
export const TOWN_A: TownMap = {
  background: 'meadow',
  walkBounds: WALK_BOUNDS, plantBounds: PLANT_BOUNDS, solids: SOLIDS, noPlant: NO_PLANT,
  decaySpots: DECAY_SPOTS, occluders: OCCLUDERS,
  cartSpot: CART_SPOT, cartSolid: CART_SOLID, start: START,
  arrivalPath: ARRIVAL_PATH, pond: POND, hive: HIVE, hives: MORE_HIVES, easel: EASEL, bench: BENCH, frog: FROG, appleTree: APPLE_TREE, trees: TREES, treeCover: TREE_COVER, treeLight: TREE_LIGHT, owned: OWNED, posts: POSTS,
};
