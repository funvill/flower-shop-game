/**
 * Every image the game can draw. An image arrives later simply by dropping
 * `public/art/<id>.png` (or `.jpg` for a background) in place and running
 * `npm run cut`; until then the game uses its interim, or a labelled placeholder.
 */
export interface AssetDef {
  id: string;            // also the file name: public/art/<id>.png, or .jpg for backgrounds
  kind: 'background' | 'sprite';
  w: number; h: number;  // size it is drawn at, in game pixels
  label: string;         // short words shown on a placeholder
  interim?: string;      // id of an existing asset to show until this one exists
  mirrorOf?: string;     // id of an asset this one is the left-right mirror image of, made at load (no file)
}

const bg = (id: string, label: string, interim?: string): AssetDef => ({ id, kind: 'background', w: 1376, h: 768, label, interim });
const sprite = (id: string, w: number, h: number, label: string, interim?: string): AssetDef => ({ id, kind: 'sprite', w, h, label, interim });

// Villagers: 235 high for a full-height adult (390 px tall in the sheet), so the
// child stays shorter, as in the spike. Widths follow each cut sprite's shape.
const VILLAGER_SIZE: [number, number][] = [[112, 199], [92, 230], [92, 237], [99, 234], [102, 230], [95, 216], [92, 227], [92, 234]];
// Seller: 250 high at the cart; the meadow draws her at 108.
const SELLER_W = { front: 146, back: 143, left: 144, right: 144 };
const DIRS = ['front', 'back', 'left', 'right'] as const;
// Flowers: 130 high at the cart; the meadow draws them at 56.
const FLOWER_W = [71, 71, 68, 69, 56, 74];
const FLOWER_NAMES = ['daisy', 'poppy', 'cornflower', 'buttercup', 'tulip', 'iris'];
// Plates: one cell of a 3 by 2 sheet of 1376x768, less the cutter's inset. The book scales them to its frames.
const PLATE_W = 434, PLATE_H = 360;
// Decay props, sized to their spots in src/world/meadow.ts.
const DECAY: [kind: string, w: number, h: number, label: string][] = [
  ['window', 40, 36, 'boarded window'], ['door', 50, 60, 'boarded door'], ['roof', 90, 60, 'missing tiles'],
  ['fence', 170, 50, 'broken fence'], ['pond', 240, 170, 'murky pond'], ['path', 80, 50, 'cracked path'],
  ['grass', 70, 50, 'weeds'],
];
// What the villagers give her (src/story/script.ts): each person's one small gift, then their treasured thing.
const GIFTS: [id: string, label: string][] = [
  ['invitation', 'invite'], ['sugar-rose', 'sugar rose'], ['apple', 'apple'], ['mittens', 'mittens'],
  ['painting', 'painting'], ['paper-flower', 'paper flower'], ['candle', 'candle'], ['seeds', 'seeds'],
  ['kite', 'kite'], ['paintbox', 'paint box'], ['fiddle', 'fiddle'], ['honey', 'honey'], ['book', 'book'],
  ['watch', 'watch'], ['knitting', 'knitting'], ['ribbon', 'ribbon'],
];

export const ASSETS: AssetDef[] = [
  // Exist now, cut from the five generated JPGs.
  bg('meadow', 'meadow'),
  bg('stall', 'stall'),
  ...VILLAGER_SIZE.map(([w, h], i) => sprite(`villager-${i}`, w, h, `villager ${i}`)),
  ...DIRS.map(d => sprite(`seller-${d}`, SELLER_W[d], 250, `seller ${d}`)),
  ...FLOWER_W.map((w, i) => sprite(`flower-${i}`, w, 130, FLOWER_NAMES[i])),

  // To generate, in the spec's priority order (see assets/generated/prompts.md).
  ...DECAY.map(([k, w, h, label]) => sprite(`decay-${k}`, w, h, label)),
  sprite('cart-travel', 420, 380, 'cart travelling'),
  sprite('cart-closed', 420, 380, 'cart closed'),
  sprite('cart-open', 420, 380, 'cart open'),
  bg('street', 'street', 'stall'),
  ...VILLAGER_SIZE.map(([w, h], i) => sprite(`villager-worn-${i}`, w, h, `worn villager ${i}`, `villager-${i}`)),
  sprite('butterfly-0', 28, 24, 'butterfly'),
  sprite('butterfly-1', 28, 24, 'butterfly'),
  sprite('cat-walk-0', 90, 70, 'cat walk'),
  sprite('cat-walk-1', 90, 70, 'cat walk'),
  sprite('cat-sit', 90, 70, 'cat sit'),
  ...DIRS.map(d => sprite(`seller-empty-${d}`, SELLER_W[d], 250, `seller empty ${d}`, `seller-${d}`)),
  sprite('seller-concerned-front', SELLER_W.front, 250, 'seller concerned', 'seller-empty-front'),
  ...DIRS.flatMap(d => [0, 1].map(f => sprite(`seller-walk-${d}-${f}`, SELLER_W[d], 250, `seller walk ${d} ${f}`, `seller-${d}`))),

  // The gifts left on her cart, and the heap of the earlier towns' gifts beside it.
  ...GIFTS.map(([id, label]) => sprite(`gift-${id}`, 64, 64, label)),
  sprite('gift-heap', 160, 110, 'old gifts'),

  // At the owned three (src/world/meadow.ts OWNED), drawn at the meadow's size: Margaret's grave stone, Peter's mother's
  // window box, and Lucy's patch, seeded, sprouting, and bare (under her flower once it blooms, and after).
  sprite('prop-grave', 34, 44, 'grave'),
  sprite('prop-box', 62, 22, 'window box'),
  sprite('prop-patch-0', 64, 28, 'seeds'),
  sprite('prop-patch-1', 64, 28, 'sprout'),
  sprite('prop-patch-2', 64, 28, 'patch'),

  // The book's botanical plates, one per flower, cut from one 3 by 2 sheet; until then the pixel flowers.
  ...FLOWER_NAMES.map((name, i) => sprite(`plate-${i}`, PLATE_W, PLATE_H, `${name} plate`, `flower-${i}`)),

  // The other towns' meadows: the second is the first mirrored; the third waits for its own picture.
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
