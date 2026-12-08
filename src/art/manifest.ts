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
// Seller: 250 high at the cart; the meadow draws her at 108. Her set (standing with an empty basket, walking,
// concerned) is the second painting of her, which replaced the first (`player.jpg`) everywhere.
const SELLER_SET_W = { front: 146, back: 138, left: 146, right: 142 };
const DIRS = ['front', 'back', 'left', 'right'] as const;
type Dir = typeof DIRS[number];
// Flowers: 130 high at the cart; the meadow draws them at 56.
const FLOWER_W = [73, 72, 69, 71, 58, 76];
// Plates: one cell of a 3 by 2 sheet, cut upright round its flower (the cutter's insets). The book scales them to its frames.
const PLATE_W = 357, PLATE_H = 446;
// Decay props, sized to their spots in src/world/meadow.ts. (A roof takes only its own material's patches, and the old
// fence is only ever covered, so neither has a picture of its own.)
const DECAY: [kind: string, w: number, h: number, label: string][] = [
  ['window', 40, 36, 'boarded window'], ['door', 50, 60, 'boarded door'], ['pond', 240, 170, 'murky pond'],
  ['path', 80, 50, 'cracked path'], ['grass', 70, 50, 'weeds'],
];
/*
 * Who is ever seen worn, and how (tests/manifest.test.ts works it out again from the script). They look worn only from
 * the day after they give their treasured thing away, and by then nobody is out in the meadow, so the worn are seen only
 * at the cart, empty-handed, and waving her out of town (all eight by then). Lucy and Peter give theirs on the last
 * afternoon, so they are worn only as they wave.
 */
/** Worn at the cart: standing in the queue, and their face as they speak. */
export const WORN_AT_CART = [1, 2, 4, 5, 6, 7];
/** Handed a flower while worn (John, worn only on the last day, goes without that day). */
export const WORN_RECEIVING = [1, 2, 4, 6, 7];
/** Worn and walking at the cart: up the queue and away, always to the left; Tom also steps right on the last day to pass Sally his flower. */
export const WORN_WALKS: Record<number, readonly Dir[]> = { 1: ['left'], 2: ['left', 'right'], 4: ['left'], 5: ['left'], 6: ['left'], 7: ['left'] };
/** The healthy wave is seen only in the photo on the book's last page, the hand raised (1) or out (3); 0 is the standing frame it is sized by. */
export const PHOTO_WAVE = [0, 1, 3];

const DECAY_VARIANTS = 6;
/** How many colours of butterfly there are: the first (`butterfly-0`, `-1`) and `butterfly-c1-…` on. */
export const BUTTERFLY_COLOURS = 7;
/** More of the run-down town, asked for in assets/pack (`10-debris`): until each exists, the spots share the ones made. */
export const MORE_WINDOWS = 6, MORE_DOORS = 3, MORE_WEEDS = 6, LITTER = 8, MORE_ROOFS = 4;
/** What a roof is made of, which decides the patches it takes: the meadow's three cottages, and the street's two. */
export type RoofKind = 'slate' | 'red' | 'gold' | 'street-red' | 'street-slate';
/** The patches for each roof, `decay-roof-N` for N from the first, so many (the slate from `roof-more`, the rest art pack 0.5.0). */
export const ROOF_PATCHES: Record<RoofKind, [from: number, n: number]> = {
  slate: [6, MORE_ROOFS], red: [10, 3], gold: [13, 3], 'street-red': [16, 3], 'street-slate': [19, 3],
};
/** The pond going, a stage a night once the grey has reached it: low, a muddy puddle, dry. */
export const POND_STAGES = ['decay-pond-1', 'decay-pond-2', 'decay-pond'];
/**
 * Every picture a decay spot of `kind` may take, in order. Run-down ground is not all one weed: four kinds of weed,
 * a dead shrub (6), more weeds (7 on) and things left to ruin (litter); windows and doors have boarded variants.
 */
export function decayChoices(kind: string, roof?: RoofKind): string[] {
  const range = (stem: string, from: number, n: number) => Array.from({ length: n }, (_, i) => `${stem}${from + i}`);
  // A roof takes only the patches made for what it is made of; a roof of nothing named takes none.
  if (kind === 'roof') return roof ? range('decay-roof-', ...ROOF_PATCHES[roof]) : [];
  if (kind === 'path') return range('decay-path-', 0, DECAY_VARIANTS);
  if (kind === 'grass') return ['decay-grass', ...[1, 2, 3, 6].map(n => `decay-grass-${n}`), ...range('decay-grass-', 7, MORE_WEEDS), ...range('decay-litter-', 0, LITTER)];
  if (kind === 'window') return ['decay-window', ...range('decay-window-', 1, MORE_WINDOWS)];
  if (kind === 'door') return ['decay-door', ...range('decay-door-', 1, MORE_DOORS)];
  return [`decay-${kind}`];
}
const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : a);
/**
 * The picture for the `k`th decay spot of its kind (counted within its kind) in `town`, from those `made` (all of
 * them, if not given). It steps through the choices by a stride that shares no factor with how many there are, so
 * two spots one after the other never take the same picture, and each town starts somewhere else.
 */
export function decayId(kind: string, k: number, made: (id: string) => boolean = () => true, town = 0, roof?: RoofKind): string | null {
  const choices = decayChoices(kind, roof).filter(made), n = choices.length;
  if (!n) return kind === 'roof' ? null : `decay-${kind}`;   // a roof with none of its own patches made stays whole
  const stride = [7, 5, 3, 2, 1].find(s => s % n !== 0 && gcd(s, n) === 1) ?? 1;
  return choices[(k * stride + town * 2) % n];
}
/** How many kinds of hole a picked flower may leave (assets/pack `09-holes`); until they exist the hole is drawn in code. */
export const HOLES = 8;

const CART_ROLL = { down: [213, 297], left: [392, 230], right: [397, 229], up: [205, 273] };

export const ASSETS: AssetDef[] = [
  // Exist now, cut from the five generated JPGs.
  bg('meadow', 'meadow'),
  ...VILLAGER_SIZE.map(([w, h], i) => sprite(`villager-${i}`, w, h, `villager ${i}`)),
  ...FLOWER_W.map((w, i) => sprite(`flower-${i}`, w, 130, FLOWER_NAMES[i])),
  // The one flower Lucy grows (LUCY_TYPE): until its own picture exists, the daisy with golden petals and a dark heart.
  { ...sprite('flower-6', 74, 130, 'sunflower'), sunflowerOf: 'flower-0' },
  // The thirty other kinds, as they grow; and every kind as it is cut, for the cart and for a hand (the first seven have no cut picture of their own).
  ...FLOWER_NAMES.slice(FLOWER_W.length + 1).map((name, k) => sprite(`flower-${FLOWER_W.length + 1 + k}`, 80, 130, name)),
  ...FLOWER_NAMES.map((name, i) => sprite(`flower-cut-${i}`, 70, 130, `${name} cut`, `flower-${i}`)),

  // To generate, in the spec's priority order (see assets/generated/prompts.md).
  ...DECAY.map(([k, w, h, label]) => sprite(`decay-${k}`, w, h, label)),
  // Path cracks that suit any path: six, so no two spots side by side look alike. Each is drawn inside its spot at its
  // own shape (drawDecay). Until they exist, the one painted patch.
  ...Array.from({ length: DECAY_VARIANTS }, (_, n) => sprite(`decay-path-${n}`, 90, 60, 'path damage', 'decay-path')),
  ...[1, 2, 3, 6].map(n => sprite(`decay-grass-${n}`, 70, 50, n < 4 ? 'weeds' : 'dead shrub', 'decay-grass')),
  // More of the run-down town (assets/pack 10-debris), no interims: a spot takes only the ones made (decayId).
  ...Array.from({ length: MORE_WEEDS }, (_, i) => sprite(`decay-grass-${7 + i}`, 70, 50, 'weeds')),
  ...Array.from({ length: LITTER }, (_, i) => sprite(`decay-litter-${i}`, 70, 50, 'litter')),
  ...Array.from({ length: MORE_WINDOWS }, (_, i) => sprite(`decay-window-${1 + i}`, 40, 36, 'boarded window')),
  ...Array.from({ length: MORE_DOORS }, (_, i) => sprite(`decay-door-${1 + i}`, 50, 60, 'boarded door')),
  ...Array.from({ length: MORE_ROOFS }, (_, i) => sprite(`decay-roof-${6 + i}`, 90, 60, 'roof damage')),
  // Patches for the red and gold roofs in the meadow and the red and slate roofs on the street (art pack 0.5.0), no interims.
  ...Array.from({ length: 12 }, (_, i) => sprite(`decay-roof-${10 + i}`, 90, 60, 'roof damage')),
  // The pond low and then a muddy puddle, on the way to dry (decay-pond); no interims.
  sprite('decay-pond-1', 240, 170, 'low pond'), sprite('decay-pond-2', 240, 170, 'muddy pond'),
  // The holes picked flowers leave (assets/pack 09-holes); until they exist, drawn in code.
  ...Array.from({ length: HOLES }, (_, i) => sprite(`hole-${i}`, 34, 16, 'hole')),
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
  // ...and thinning, on the day the meadow's trees thin (assets/pack 04); until then still in leaf that day.
  ...[0, 1, 2].map(n => sprite(`street-tree-thin-${n}`, 230, 256, 'thinning street tree', `street-tree-${n}`)),
  // One scale for the three: folded away the cart is lower and a little narrower than with its awning up.
  sprite('cart-travel', 397, 216, 'cart travelling'),
  // The cart rolling, each way it goes, two frames so its wheels turn (one scale for the eight: a side view is as wide as cart-travel).
  ...(['down', 'left', 'right', 'up'] as const).flatMap(d => [0, 1].map(f => sprite(`cart-roll-${d}-${f}`, CART_ROLL[d][0], CART_ROLL[d][1], 'cart rolling', 'cart-travel'))),
  sprite('cart-closed', 398, 216, 'cart closed'),
  sprite('cart-open', 420, 387, 'cart open'),
  bg('street', 'street'),
  ...WORN_AT_CART.map(i => sprite(`villager-worn-${i}`, WORN_W[i], VILLAGER_SIZE[i][1], `worn villager ${i}`, `villager-${i}`)),
  // Each of the eight walking: four ways, three frames a way (0 standing, 1 and 2 a step with each foot). The nominal size is the
  // standing one; the game scales each frame from its own picture (walkFrame in src/render/meadow.ts). Worn, only the ways
  // they go at the cart (WORN_WALKS); a worn frame not yet made is the healthy one greyed a little.
  ...VILLAGER_SIZE.flatMap(([w, h], i) => DIRS.flatMap(d => [0, 1, 2].map(f => sprite(`villager-walk-${i}-${d}-${f}`, w, h, `villager ${i} walk`)))),
  ...Object.entries(WORN_WALKS).flatMap(([i, ways]) => ways.flatMap(d => [0, 1, 2].map(f =>
    sprite(`villager-worn-walk-${i}-${d}-${f}`, VILLAGER_SIZE[+i][0], VILLAGER_SIZE[+i][1], `worn villager ${i} walk`, `villager-walk-${i}-${d}-${f}`)))),
  // Each of the eight waving the cart goodbye, worn: 0 the hand lowered, 1 raised, 2 out, 3 in (the wave loops 1, 2, 3, 2);
  // and healthy, only in the photo (PHOTO_WAVE).
  ...VILLAGER_SIZE.flatMap(([w, h], i) => [
    ...PHOTO_WAVE.map(f => sprite(`villager-wave-${i}-${f}`, w, h, `villager ${i} waving`)),
    ...[0, 1, 2, 3].map(f => sprite(`villager-worn-wave-${i}-${f}`, w, h, `worn villager ${i} waving`, `villager-wave-${i}-${PHOTO_WAVE.includes(f) ? f : 1}`)),
  ]),
  // Tom playing his fiddle at his post in the meadow while he has it, and Mary knitting on her bench (bench and all):
  // drawn at their standing height, so the frames share their standing picture's scale (assets/pack 01, 02).
  ...[0, 1, 2, 3].map(f => sprite(`villager-fiddle-2-${f}`, 110, 237, 'Tom fiddling')),
  ...[0, 1].map(f => sprite(`villager-knit-6-${f}`, 150, 190, 'Mary knitting')),
  // Each of the eight with empty hands cupped before them, for the flower they are given.
  ...VILLAGER_SIZE.map(([w, h], i) => sprite(`villager-receive-${i}`, w, h, `villager ${i} receiving`)),
  ...WORN_RECEIVING.map(i => sprite(`villager-worn-receive-${i}`, VILLAGER_SIZE[i][0], VILLAGER_SIZE[i][1], `worn villager ${i} receiving`, `villager-receive-${i}`)),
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
  // Each of the eight holding what they bring to the cart (their treasured thing, or their small gift). Never worn:
  // the treasured thing is the last thing anyone gives.
  ...VILLAGER_SIZE.flatMap(([w, h], i) => (['treasure', 'gift'] as const).map(k => sprite(`villager-hold-${i}-${k}`, w, h, `villager ${i} holding`))),
  ...DIRS.map(d => sprite(`seller-empty-${d}`, SELLER_SET_W[d], 250, `seller empty ${d}`)),
  sprite('seller-concerned-front', SELLER_SET_W.front, 250, 'seller concerned', 'seller-empty-front'),
  ...DIRS.flatMap(d => [0, 1].map(f => sprite(`seller-walk-${d}-${f}`, SELLER_SET_W[d], 250, `seller walk ${d} ${f}`, `seller-empty-${d}`))),

  // The gifts left on her cart, named once in src/story/script.ts: each person's small gift, then their treasured thing.
  ...GIFTS.map(({ id, label }) => sprite(`gift-${id}`, 64, 64, label)),
  // The treasured things engraved like the plates, for the book (art pack 0.5.0); until one exists, its pixel gift.
  ...['kite', 'paintbox', 'fiddle', 'honey', 'book', 'watch', 'booties', 'ribbon'].map(g => sprite(`pressed-${g}`, 64, 64, `pressed ${g}`, `gift-${g}`)),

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
