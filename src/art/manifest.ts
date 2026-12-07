/**
 * Every image the game can draw. An image arrives later simply by dropping
 * `public/art/<id>.png` (or `.jpg` for a background) in place and running
 * `npm run cut`; until then the game uses its interim, or a labelled placeholder.
 */
import { GIFTS } from '../story/script';
import { FLOWER_NAMES } from '../content/names';

export interface AssetDef {
  id: string;            // also the file name: public/art/<id>.png, or .jpg for backgrounds
  kind: 'background' | 'sprite';
  w: number; h: number;  // size it is drawn at, in game pixels
  label: string;         // short words shown on a placeholder
  interim?: string;      // id of an existing asset to show until this one exists
  mirrorOf?: string;     // id of an asset this one is the left-right mirror image of, made at load (no file)
  sunflowerOf?: string;  // id of a daisy picture this one is recoloured from at load, until its own file exists
}

const bg = (id: string, label: string, interim?: string): AssetDef => ({ id, kind: 'background', w: 1376, h: 768, label, interim });
const sprite = (id: string, w: number, h: number, label: string, interim?: string): AssetDef => ({ id, kind: 'sprite', w, h, label, interim });

// Villagers: 235 high for a full-height adult (390 px tall in the sheet), so the
// child stays shorter, as in the spike. Widths follow each cut sprite's shape.
// The healthy eight are one crisp row; Anne's worn picture is from her own sheet.
const VILLAGER_SIZE: [number, number][] = [[113, 199], [95, 230], [94, 237], [103, 234], [89, 230], [102, 216], [101, 227], [101, 234]];
// The worn row is its own painting: the same heights, each width following its own cut shape.
const WORN_W = [109, 91, 90, 91, 89, 90, 89, 93];
// Seller: 250 high at the cart; the meadow draws her at 108.
const SELLER_W = { front: 146, back: 143, left: 144, right: 144 };
// Her empty-basket set (standing, walking, concerned) is a second painting with its own shapes.
const SELLER_SET_W = { front: 146, back: 138, left: 146, right: 142 };
const DIRS = ['front', 'back', 'left', 'right'] as const;
// Flowers: 130 high at the cart; the meadow draws them at 56.
const FLOWER_W = [73, 72, 69, 71, 58, 76];
// Plates: one cell of a 3 by 2 sheet, cut upright round its flower (the cutter's insets). The book scales them to its frames.
const PLATE_W = 357, PLATE_H = 446;
// Decay props, sized to their spots in src/world/meadow.ts.
const DECAY: [kind: string, w: number, h: number, label: string][] = [
  ['window', 40, 36, 'boarded window'], ['door', 50, 60, 'boarded door'], ['roof', 90, 60, 'missing tiles'],
  ['fence', 170, 50, 'broken fence'], ['pond', 240, 170, 'murky pond'], ['path', 80, 50, 'cracked path'],
  ['grass', 70, 50, 'weeds'],
];

const DECAY_VARIANTS = 6;
/** How many colours of butterfly there are: the first (`butterfly-0`, `-1`) and `butterfly-c1-…` on. */
export const BUTTERFLY_COLOURS = 7;
// Run-down ground is not all one weed: four kinds of weed, and here and there something left to ruin
// (6, a dead shrub). Spots take these in turn.
// Roofs take only the two holes that read as slipped tiles over bare battens, turn about.
const ROOF_WEAR = [2, 5];
const GROUND_WEAR = [0, 1, 3, 2, 6, 3, 0, 1, 2, 3];
/** The picture for the `n`th decay spot of its kind: roofs, paths and run-down ground take turns through their variants. */
export function decayId(kind: string, n: number): string {
  if (kind === 'roof') return `decay-roof-${ROOF_WEAR[n % ROOF_WEAR.length]}`;
  if (kind === 'path') return `decay-path-${n % DECAY_VARIANTS}`;
  const wear = kind === 'grass' ? GROUND_WEAR[n % GROUND_WEAR.length] : 0;
  return wear ? `decay-grass-${wear}` : `decay-${kind}`;
}

const CART_ROLL = { down: [213, 297], left: [392, 230], right: [397, 229], up: [205, 273] };

export const ASSETS: AssetDef[] = [
  // Exist now, cut from the five generated JPGs.
  bg('meadow', 'meadow'),
  bg('stall', 'stall'),
  ...VILLAGER_SIZE.map(([w, h], i) => sprite(`villager-${i}`, w, h, `villager ${i}`)),
  ...DIRS.map(d => sprite(`seller-${d}`, SELLER_W[d], 250, `seller ${d}`)),
  ...FLOWER_W.map((w, i) => sprite(`flower-${i}`, w, 130, FLOWER_NAMES[i])),
  // The one flower Lucy grows (LUCY_TYPE): until its own picture exists, the daisy with golden petals and a dark heart.
  { ...sprite('flower-6', 74, 130, 'sunflower'), sunflowerOf: 'flower-0' },
  // The thirty other kinds, as they grow; and every kind as it is cut, for the cart and for a hand (the first seven have no cut picture of their own).
  ...FLOWER_NAMES.slice(FLOWER_W.length + 1).map((name, k) => sprite(`flower-${FLOWER_W.length + 1 + k}`, 80, 130, name)),
  ...FLOWER_NAMES.map((name, i) => sprite(`flower-cut-${i}`, 70, 130, `${name} cut`, `flower-${i}`)),

  // To generate, in the spec's priority order (see assets/generated/prompts.md).
  ...DECAY.map(([k, w, h, label]) => sprite(`decay-${k}`, w, h, label)),
  // Roof holes and path cracks that suit any roof and any path: six of each, so no two spots side by side look alike.
  // Each is drawn inside its spot at its own shape (drawDecay). Until they exist, the one painted patch of each.
  ...(['roof', 'path'] as const).flatMap(k => Array.from({ length: DECAY_VARIANTS }, (_, n) => sprite(`decay-${k}-${n}`, 90, 60, `${k} damage`, `decay-${k}`))),
  ...[1, 2, 3, 6].map(n => sprite(`decay-grass-${n}`, 70, 50, n < 4 ? 'weeds' : 'dead shrub', 'decay-grass')),
  // The frog on its lily pad, on the pond the first day; until it exists the frog is drawn in code.
  sprite('frog', 36, 28, 'frog'),
  // Sara's apple tree, standing where the painted one was: in leaf and fruit, bare with its last three apples, dead.
  sprite('tree-apple-0', 138, 150, 'apple tree'),
  sprite('tree-apple-1', 132, 149, 'bare apple tree', 'tree-apple-0'),
  sprite('tree-apple-2', 135, 144, 'dead apple tree', 'tree-apple-1'),
  // The town's other trees in the meadow: in leaf (only the measure for the others: the painted ones are what stand), thinning, bare.
  ...[0, 1, 2].map(n => sprite(`tree-meadow-${n}`, 140, 150, 'meadow tree')),
  // The street's three trees, over the treeless picture: in leaf, and bare.
  ...[0, 1, 2].flatMap(n => [sprite(`street-tree-${n}`, 230, 256, 'street tree'), sprite(`street-tree-bare-${n}`, 220, 245, 'bare street tree', `street-tree-${n}`)]),
  // One scale for the three: folded away the cart is lower and a little narrower than with its awning up.
  sprite('cart-travel', 397, 216, 'cart travelling'),
  // The cart rolling, each way it goes, two frames so its wheels turn (one scale for the eight: a side view is as wide as cart-travel).
  ...(['down', 'left', 'right', 'up'] as const).flatMap(d => [0, 1].map(f => sprite(`cart-roll-${d}-${f}`, CART_ROLL[d][0], CART_ROLL[d][1], 'cart rolling', 'cart-travel'))),
  sprite('cart-closed', 398, 216, 'cart closed'),
  sprite('cart-open', 420, 387, 'cart open'),
  bg('street', 'street', 'stall'),
  ...VILLAGER_SIZE.map(([, h], i) => sprite(`villager-worn-${i}`, WORN_W[i], h, `worn villager ${i}`, `villager-${i}`)),
  // Each of the eight walking: four ways, three frames a way (0 standing, 1 and 2 a step with each foot). The nominal size is the
  // standing one; the game scales each frame from its own picture (walkFrame in src/render/meadow.ts). The worn walk is its
  // own set of sheets; a worn frame not yet made is the healthy one greyed a little.
  ...VILLAGER_SIZE.flatMap(([w, h], i) => DIRS.flatMap(d => [0, 1, 2].flatMap(f => [
    sprite(`villager-walk-${i}-${d}-${f}`, w, h, `villager ${i} walk`),
    sprite(`villager-worn-walk-${i}-${d}-${f}`, w, h, `worn villager ${i} walk`, `villager-walk-${i}-${d}-${f}`),
    // Worn, walking up the queue with their treasured thing in their hands. No interim: without it they hold it and bob.
    sprite(`villager-worn-carry-${i}-${d}-${f}`, w, h, `worn villager ${i} carrying`),
  ]))),
  // Each of the eight waving the cart goodbye, healthy and worn: 0 the hand lowered, 1 raised, 2 out, 3 in (the wave loops 1, 2, 3, 2).
  ...VILLAGER_SIZE.flatMap(([w, h], i) => [0, 1, 2, 3].flatMap(f => [
    sprite(`villager-wave-${i}-${f}`, w, h, `villager ${i} waving`),
    sprite(`villager-worn-wave-${i}-${f}`, w, h, `worn villager ${i} waving`, `villager-wave-${i}-${f}`),
  ])),
  // Each of the eight with empty hands cupped before them, for the flower they are given.
  ...VILLAGER_SIZE.flatMap(([w, h], i) => [sprite(`villager-receive-${i}`, w, h, `villager ${i} receiving`), sprite(`villager-worn-receive-${i}`, w, h, `worn villager ${i} receiving`, `villager-receive-${i}`)]),
  sprite('butterfly-0', 28, 20, 'butterfly'),
  sprite('butterfly-1', 13, 22, 'butterfly'),   // wings shut: the same butterfly, narrow
  sprite('cat-walk-0', 90, 73, 'cat walk'),
  sprite('cat-walk-1', 90, 73, 'cat walk'),
  sprite('cat-sit', 60, 81, 'cat sit'),
  // The second cat, black and white; and butterflies of six more colours (wings open, wings shut). Until made, the first of each.
  sprite('cat-b-walk-0', 90, 79, 'cat walk', 'cat-walk-0'),
  sprite('cat-b-walk-1', 90, 77, 'cat walk', 'cat-walk-1'),
  sprite('cat-b-sit', 58, 84, 'cat sit', 'cat-sit'),
  ...Array.from({ length: BUTTERFLY_COLOURS - 1 }, (_, c) => [sprite(`butterfly-c${c + 1}-0`, 28, 22, 'butterfly', 'butterfly-0'), sprite(`butterfly-c${c + 1}-1`, 13, 22, 'butterfly', 'butterfly-1')]).flat(),
  // Each of the eight holding what they bring to the cart (their treasured thing, or their small gift), healthy and worn.
  ...VILLAGER_SIZE.flatMap(([w, h], i) => (['treasure', 'gift'] as const).flatMap(k => [
    sprite(`villager-hold-${i}-${k}`, w, h, `villager ${i} holding`),
    sprite(`villager-worn-hold-${i}-${k}`, w, h, `worn villager ${i} holding`, `villager-hold-${i}-${k}`),
  ])),
  ...DIRS.map(d => sprite(`seller-empty-${d}`, SELLER_SET_W[d], 250, `seller empty ${d}`, `seller-${d}`)),
  sprite('seller-concerned-front', SELLER_SET_W.front, 250, 'seller concerned', 'seller-empty-front'),
  ...DIRS.flatMap(d => [0, 1].map(f => sprite(`seller-walk-${d}-${f}`, SELLER_SET_W[d], 250, `seller walk ${d} ${f}`, `seller-${d}`))),

  // The gifts left on her cart, named once in src/story/script.ts: each person's small gift, then their treasured thing.
  ...GIFTS.map(({ id, label }) => sprite(`gift-${id}`, 64, 64, label)),

  // At the owned three (src/world/meadow.ts OWNED), drawn at the meadow's size: Sara's grave stone, the
  // window box at Mary's, and Lucy's patch: seeded until her flower blooms, then bare (under it, and after it is picked).
  sprite('prop-grave', 42, 44, 'grave'),
  sprite('prop-box', 62, 27, 'window box'),
  sprite('prop-patch-0', 64, 45, 'seeds'),   // taller than the bare bed by its little sign
  sprite('prop-patch-1', 64, 35, 'patch'),
  // Peter's bee hive, beside where he stands in the meadow (TownMap.hive); its bees are drawn in code.
  sprite('prop-hive', 57, 73, 'bee hive'),
  // Rose's easel and Mary's bench, just behind where each stands in the meadow (TownMap.easel, TownMap.bench).
  sprite('prop-easel', 46, 65, 'easel'),
  sprite('prop-easel-blank', 46, 65, 'blank easel', 'prop-easel'),   // once she has given her paints away
  sprite('prop-bench', 70, 48, 'bench'),

  // The book's botanical plates, one per flower, cut from one 3 by 2 sheet; until then the pixel flowers.
  ...FLOWER_NAMES.map((name, i) => sprite(`plate-${i}`, PLATE_W, PLATE_H, `${name} plate`, `flower-${i}`)),

  // The other towns' meadows: the second is the first mirrored; the third is its own picture (its map: src/world/meadow-c.ts).
  { ...bg('meadow-b', 'meadow mirrored'), mirrorOf: 'meadow' },
  bg('meadow-c', 'third meadow', 'meadow'),
];

const BY_ID = new Map(ASSETS.map(a => [a.id, a]));

export function assetDef(id: string): AssetDef {
  const def = BY_ID.get(id);
  if (!def) throw new Error(`unknown art id: ${id}`);
  return def;
}

/**
 * Which image to show for `id`, given the ids whose files exist: its own, else
 * the first interim along the chain that exists. A chain that loops back on
 * itself is followed no further than there are assets, so it cannot hang.
 */
export function resolve(id: string, available: ReadonlySet<string>): { use: string; placeholder: boolean } {
  let at: string | undefined = id;
  for (let step = 0; at && step < ASSETS.length; step++, at = assetDef(at).interim) {
    if (available.has(at)) return { use: at, placeholder: false };
  }
  return { use: id, placeholder: true };
}
