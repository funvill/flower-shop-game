// Hand-authored map data for assets/generated/meadow.jpg (1376x768), in picture pixels: the first town.
import { W, H } from '../config';
import type { TownMap } from './towns';
import type { PersonId } from '../story/script';

export type Rect = [x0: number, y0: number, x1: number, y1: number];
export type DecayKind = 'window' | 'door' | 'roof' | 'fence' | 'pond' | 'path' | 'grass';

/**
 * A feature that wears as the land fades.
 * `x, y` (centre), `w`, `h` cover the feature itself in the picture: that is where it is drawn.
 * `ax, ay` is the point on the ground whose flowers the spot follows. For cottage features
 * (window, door, roof) it is the foot of that cottage's front wall below the feature; for every
 * other kind it equals `x, y`. The meadow calls `isRunDown({ x: s.ax, y: s.ay }, state)`.
 */
export interface DecaySpot { id: number; kind: DecayKind; x: number; y: number; w: number; h: number; ax: number; ay: number; }

/** A flower whose place belongs to someone: Lucy's patch, Margaret's grave (John's), Peter's mother's window box. */
export interface OwnedSpot { kind: 'patch' | 'grave' | 'box'; x: number; y: number; person: PersonId; }

/** Where one of the eight spends the morning, and the door they go in by when the grey reaches them. */
export interface Post { person: PersonId; x: number; y: number; door: { x: number; y: number }; }

/** Drawn over her when her feet are above `baseY` (a tree's trunk base, a cottage's wall base). */
export interface Occluder { poly: [number, number][]; baseY: number; }

/** Where her feet box may be. The top is open up to the cottage walls and the tree trunks. */
const WALK_BOUNDS: Rect = [30, 160, 1346, 756];
/** Where flowers may grow (their feet box, as for hers): the open meadow below the cottages. */
const PLANT_BOUNDS: Rect = [30, 232, 1346, 756];

const CART_SPOT = { x: 830, y: 440 };
const CART_SOLID: Rect = [765, 410, 895, 446];
const START = { x: 940, y: 446 };

const SOLIDS: Rect[] = [
  [95, 395, 328, 548],    // pond (must stay first)
  [410, 375, 578, 422],   // fence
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
  CART_SOLID,             // the parked cart (must stay last)
];

const OCCLUDERS: Occluder[] = [
  // trees: crown and trunk; baseY is the trunk base
  // far left: the rear (upper) tree, then the front (lower) tree, whose crown overlaps it
  { poly: [[0, 0], [145, 0], [145, 105], [105, 120], [0, 120]], baseY: 125 },
  { poly: [[0, 78], [60, 72], [100, 92], [105, 120], [105, 200], [92, 214], [62, 216], [60, 255], [8, 255], [0, 240]], baseY: 252 },
  { poly: [[445, 0], [585, 0], [585, 100], [550, 125], [545, 155], [490, 155], [485, 125], [445, 100]], baseY: 155 },
  { poly: [[852, 0], [995, 0], [995, 100], [955, 125], [952, 158], [898, 158], [893, 125], [852, 100]], baseY: 155 },
  // far right: the rear (upper) tree, then the front (lower) tree
  { poly: [[1218, 0], [1376, 0], [1300, 40], [1300, 80], [1262, 80], [1218, 40]], baseY: 80 },
  { poly: [[1300, 40], [1376, 0], [1376, 185], [1334, 185], [1334, 142], [1310, 136], [1294, 126], [1289, 100], [1293, 60]], baseY: 182 },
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
const NO_PLANT: Rect[] = [...PATH, ...SOLIDS, ...OCCLUDERS.map(o => bbox(o.poly))];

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
  ['roof', 630, 75, 90, 60, 625, 236],      // blue, left slope (kept inside the eave)
  ['roof', 1193, 75, 90, 60, 1205, 236],    // yellow, right slope (kept inside the eave)
  // fence, pond
  ['fence', 494, 398, 170, 50],
  ['pond', 212, 470, 240, 170],
  // path
  ['path', 420, 262, 80, 50],
  ['path', 960, 262, 80, 50],
  ['path', 700, 380, 80, 50],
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
  ['grass', 1150, 370, 70, 50],
  ['grass', 1290, 520, 70, 50],
  ['grass', 1200, 700, 70, 50],
  ['grass', 1010, 740, 70, 50],
];

const DECAY_SPOTS: DecaySpot[] = SPECS.map(([kind, x, y, w, h, ax = x, ay = y], id) => ({ id, kind, x, y, w, h, ax, ay }));

/** From off the bottom edge, up the path, then right onto the grass to the cart. */
const ARRIVAL_PATH: [number, number][] = [
  [490, 800], [492, 620], [505, 560], [560, 515], [650, 485], [700, 440], [CART_SPOT.x, CART_SPOT.y],
];

/**
 * Walks back and forth across the meadow, kept as data (villagers strolled them before the eight had posts). Door stops sit just below
 * the wall base (feet at y 240); the third route starts beside the far left tree, behind its crown.
 * All keep clear of the cart's road in (the lower path and the stem), so nobody is ever under the rolling cart.
 */
const STROLL_ROUTES: [number, number][][] = [
  [[334, 240], [334, 268], [700, 268], [679, 240]],                         // red door, along the path to beside the blue door (left of the next route's end, so two never stand together)
  [[709, 240], [709, 266], [1110, 266], [1110, 240]],                       // blue door to yellow door
  [[100, 238], [200, 268], [372, 340], [372, 470]],                         // beside the far left tree, to the pond
  [[1140, 290], [1120, 380], [1150, 480], [1260, 520], [1300, 700]],        // from the end of the path, past the big rock, down the grass
];

/**
 * The three flowers whose places belong to someone; they are flowers 0, 1 and 2, in this order.
 * The patch and the box stand on the strip of grass between a cottage wall and the path, which
 * the coarse no-plant rectangles cover; they are placed by hand, not by those rules.
 */
const OWNED: OwnedSpot[] = [
  { kind: 'patch', x: 1182, y: 250, person: 0 },   // Lucy's, on the grass right of the yellow cottage's door
  { kind: 'grave', x: 330, y: 660, person: 5 },    // Margaret's, in open grass below the pond, left of the path
  { kind: 'box', x: 788, y: 236, person: 3 },      // under the blue cottage's right window, at the foot of the wall
];

/** In front of each cottage's door, just below the wall base (the door decay spots' anchors at y 236 touch the wall). */
const DOOR = { red: { x: 334, y: 240 }, blue: { x: 709, y: 240 }, yellow: { x: 1110, y: 240 } };

/**
 * Where each of the eight spends the morning (feet), clear of every flower's sprite in towns 0 and 1,
 * and clear of each other. The pairs who talk on day one stand within TALK_PAIR_GAP of each other:
 * Tom and Sally, John and Mary (in the gap between the red and blue cottages), Rose and Anne.
 */
const POSTS: Post[] = [
  { person: 0, x: 1220, y: 256, door: DOOR.yellow },   // Lucy, kneeling at her patch
  { person: 1, x: 368, y: 478, door: DOOR.blue },      // Rose, at her easel, facing the pond
  { person: 2, x: 300, y: 250, door: DOOR.red },       // Tom, on the red doorstep with his fiddle
  { person: 3, x: 1265, y: 370, door: DOOR.blue },     // Peter, among the top-right flowers, near his bees
  { person: 4, x: 356, y: 566, door: DOOR.yellow },    // Anne, just below Rose, by the pond (clear of the cart's road in)
  { person: 5, x: 470, y: 250, door: DOOR.red },       // John, at the red cottage's far side, winding his watch
  { person: 6, x: 555, y: 254, door: DOOR.blue },      // Mary, on the bench towards the blue door, knitting
  { person: 7, x: 368, y: 262, door: DOOR.yellow },    // Sally, beside Tom
];

/** The first town, as painted. */
export const TOWN_A: TownMap = {
  background: 'meadow',
  walkBounds: WALK_BOUNDS, plantBounds: PLANT_BOUNDS, solids: SOLIDS, noPlant: NO_PLANT,
  decaySpots: DECAY_SPOTS, occluders: OCCLUDERS,
  cartSpot: CART_SPOT, cartSolid: CART_SOLID, start: START,
  arrivalPath: ARRIVAL_PATH, strollRoutes: STROLL_ROUTES, owned: OWNED, posts: POSTS,
};
