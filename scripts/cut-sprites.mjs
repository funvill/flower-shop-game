// Cuts the generated sprite sheets in assets/generated/ into transparent WebPs in
// public/art/, fits the backgrounds there as WebPs, and writes
// public/available.json: every art id and audio file the game can ask for.
// A port of sprites() in the throwaway prototype (spike/index.html, deleted;
// it is in git history), with three fixes noted below.
// Run with `npm run cut` (through vite-node, so it can read the TypeScript manifest). A sheet not made yet is skipped.
import sharp from 'sharp';
import { ASSETS } from '../src/art/manifest.ts';
import { mkdir, readdir, writeFile } from 'node:fs/promises';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join, parse } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const SRC = join(ROOT, 'assets', 'generated');
const ART = join(ROOT, 'public', 'art');
const AUDIO = join(ROOT, 'public', 'audio');

const range = (prefix, n) => Array.from({ length: n }, (_, i) => `${prefix}${i}`);

/**
 * Backgrounds: source name -> id. A picture comes back from an image tool in whatever size and format it likes
 * (`assets/pack/` asks for these by name), so a source is found as `<name>.png`, `.jpg`, `.jpeg` or `.webp`, and a
 * background is fitted to the game's 1376x768. A later row for the same id wins: the repainted meadow over the first.
 * `{ zoom, left, top }` enlarges a picture and takes the game's frame out of it from that corner: the street came back
 * drawn a little smaller than the stall picture every street position was authored against, and this lines its
 * cottages, trees and road up with that picture again (measured: 1.045 times, four pixels in from the left).
 */
const BACKGROUNDS = [
  ['meadow', 'meadow'],
  ['meadow-repainted', 'meadow'],
  ['street', 'street', { zoom: 1.045, left: 4, top: 0 }],
  ['street-treeless', 'street', { zoom: 1.043, left: 2, top: 0 }],   // the same street without its trees, which stand over it as sprites
  ['meadow-c', 'meadow-c'],
];
const BG_W = 1376, BG_H = 768;
/** Below this a transparent sheet's pixel is cleared; at or above it, made solid. */
const HEAD_SHARE = 0.2;   // of a walk frame's height, from the top: the part that is head
const ALPHA_CUT = 128;
/** Every cut sprite is first reduced to a palette: a fraction of the bytes for pixel art, and near enough for the plates. */
const PNG = { palette: true, colours: 256, effort: 8 };
/**
 * Every picture is saved as WebP, about half the bytes of the PNGs and JPEGs it replaced. A sprite (pixel art, hard
 * edged, drawn magnified) is lossless: the very pixels of its palette PNG. The paintings (the backgrounds, and the
 * plates and pressed things on the book's paper) are lossy, at a quality whose change cannot be seen even magnified.
 * To try the sprites lossy as well, give SPRITE_WEBP a `quality` in place of `lossless`.
 */
const SPRITE_WEBP = { lossless: true, effort: 6 };
const PAINTED_WEBP = { quality: 88, effort: 6 };
const BG_WEBP = { quality: 85, effort: 6 };
/** A sprite saved: its palette PNG, then that as WebP. */
const spriteWebp = async img => sharp(await img.png(PNG).toBuffer()).webp(SPRITE_WEBP);
/** A plate is saved no taller than this (the book shows it far smaller). */
const PLATE_MAX_H = 446;
/**
 * The canvas is always 1376x768, so a sprite's pixels beyond its drawn size never reach the screen: a sheet's sprites
 * are saved at most FIT times the height the manifest draws them at (the frog came out 903 high for a 28 high spot).
 * All the sprites from one sheet share one factor, so pictures sized against each other (a set of frames, a tree and
 * its bare twin) keep their proportions. Pictures shown in the page rather than the canvas keep every pixel: the
 * dialogue box's faces, the seller's faces there, and the gifts, which are also held up four times their size. And
 * the street's trees, whose thinning and bare pictures (other sheets) are sized against the tree in leaf.
 */
const FIT = 2;
const DRAWN_H = new Map(ASSETS.map(a => [a.id, a.h]));
const FULL_SIZE = /^(gift-|plate-|street-tree-|villager-(worn-)?\d+$|seller-(empty|concerned)-front$)/;
/** The one factor (at most 1) for a sheet's cut sprites. */
function fitScale(ids, parts) {
  let k = 1;
  for (let i = 0; i < ids.length; i++) {
    if (ids[i] === null) continue;
    if (FULL_SIZE.test(ids[i]) || !DRAWN_H.has(ids[i])) return 1;
    k = Math.min(k, (FIT * DRAWN_H.get(ids[i])) / parts[i].height);
  }
  return k;
}

/**
 * Sprite sheets: source name -> the ids it yields, left to right. A sheet on
 * magenta (or already transparent) is keyed and split into one row. A sheet
 * that is not keyed says `{ grid: [cols, rows], inset }`: it is sliced into
 * equal cells, read left to right then top to bottom, each trimmed by `inset`
 * source pixels on every side, with no keying and no rim peel. A later row
 * for the same id wins: `anne` over the fifth figure of both villager sheets.
 */
const FAMILIES = ['garden', 'meadow', 'cottage', 'spring', 'late-summer'];
const family = (prefix, k) => Array.from({ length: 6 }, (_, i) => `${prefix}${7 + 6 * k + i}`);

/**
 * The eight, by the name their sheets are saved under. John is drawn from the black set (`john-black*.png`, pack
 * 0.4.1). Which of a sheet's figures are kept is the manifest's to say (src/art/manifest.ts): the worn are seen only
 * at the cart and waving, so most worn walks and every worn holding are cut and left unsaved.
 */
const EIGHT = ['lucy', 'rose', 'tom', 'peter', 'anne', 'john-black', 'mary', 'sally'];

const SHEETS = [
  ['villagers', range('villager-', 8)],
  ['villagers-healthy', range('villager-', 8)],   // the crisp row, over the first
  ['tom-standing', ['villager-2'], { maxH: 280 }],   // Tom eager, not scowling (art pack 0.5.0), as tall as the crisp row's
  ['flowers', range('flower-', 6)],
  ['flowers-six', range('flower-', 6)],          // the crisp six, over the first
  ['sunflower', ['flower-6']],
  // Thirty more kinds, six to a family: as they grow, as they are cut, and their plates for the book.
  ...FAMILIES.flatMap((name, k) => [
    [`${name}-planted`, family('flower-', k), { rows: 2 }],
    [`${name}-cut`, family('flower-cut-', k), { rows: 2 }],
    [`${name}-plates`, family('plate-', k), { grid: [3, 2], inset: 6, insetX: 56, lift: 20, drop: 28, paper: true }],
  ]),
  ['street-trees-leafy', ['street-tree-0', 'street-tree-1', 'street-tree-2']],
  ['street-trees-bare', ['street-tree-bare-0', 'street-tree-bare-1', 'street-tree-bare-2']],
  ['street-trees-thin', ['street-tree-thin-0', 'street-tree-thin-1', 'street-tree-thin-2']],
  ['meadow-tree-states', ['tree-meadow-0', 'tree-meadow-1', 'tree-meadow-2']],
  ['cart-travel-four-directions', ['down', 'left', 'right', 'up'].flatMap(d => [0, 1].map(f => `cart-roll-${d}-${f}`)), { rows: 4 }],
  ['decay', ['decay-window', 'decay-door', 'decay-roof', 'decay-pond', 'decay-path', 'decay-grass']],
  // assets/pack (Review of 0.4.1): more of the run-down town, the holes, Tom fiddling, Mary knitting.
  ['boarded-windows', range('decay-window-', 7).slice(1), { rows: 2 }],
  ['boarded-doors', range('decay-door-', 4).slice(1)],
  ['roof-more', range('decay-roof-', 10).slice(6), { rows: 2 }],
  // Patches for the red and the gold roofs, then the street's red and slate, three a roof (art pack 0.5.0).
  ['roof-warm', range('decay-roof-', 16).slice(10), { rows: 2 }],
  ['roof-street', range('decay-roof-', 22).slice(16), { rows: 2 }],
  ['pond-states', ['decay-pond-1', 'decay-pond-2', 'decay-pond']],   // the pond going: low, a muddy puddle, dry
  ['weeds-more', range('decay-grass-', 13).slice(7), { rows: 2 }],
  ['litter', range('decay-litter-', 8), { rows: 2 }],   // the crate has a brown floor now (art pack 0.5.0), so needs no dark key
  ['holes', range('hole-', 8), { rows: 2 }],
  ['tom-fiddle', [...range('villager-fiddle-2-', 4), ...range('villager-worn-fiddle-2-', 4)], { rows: 2 }],
  ['mary-knitting', [...range('villager-knit-6-', 2), null, ...range('villager-worn-knit-6-', 2), 'villager-worn-sit-6'], { rows: 2 }],
  ['path-cracks', range('decay-path-', 6), { rows: 2 }],
  ['frog-lily-pad', ['frog']],
  ['apple-tree-states', ['tree-apple-0', 'tree-apple-1', 'tree-apple-2']],   // in leaf and fruit, bare with three apples, dead
  // Weeds of three more kinds (the last cell of each sheet) and garden things gone to ruin, so run-down ground is not all one weed.
  ['decay-mild', [null, null, null, null, null, 'decay-grass-1'], { rows: 2 }],
  ['decay-weathered', [null, null, null, null, null, 'decay-grass-2'], { rows: 2 }],
  ['decay-heavy', [null, null, null, null, null, 'decay-grass-3'], { rows: 2 }],
  ['decay-garden', [null, null, null, null, 'decay-grass-6', null], { rows: 2 }],
  // Butterflies of six more colours, a row each: wings open, wings shut.
  ['butterflies-bright', [1, 2, 3].flatMap(c => [`butterfly-c${c}-0`, `butterfly-c${c}-1`]), { rows: 3 }],
  ['butterflies-soft', [4, 5, 6].flatMap(c => [`butterfly-c${c}-0`, `butterfly-c${c}-1`]), { rows: 3 }],
  // The second cat, black and white.
  ['cat-tuxedo', ['cat-b-sit', 'cat-b-walk-0', 'cat-b-walk-1']],
  // Each of the eight holding what they bring to the cart: their treasured thing, their small gift; then the same, worn.
  // (Art pack 0.5.0 redrew Tom, Peter, John, Anne, Mary and Sally, each with their own gift in their hands.)
  ...EIGHT.map((name, i) =>
    [`${name}-holding`, [`villager-hold-${i}-treasure`, `villager-hold-${i}-gift`, `villager-worn-hold-${i}-treasure`, `villager-worn-hold-${i}-gift`], { rows: 2 }]),
  // Rose's easel and Mary's bench; the washing line beside them waits for its bare twin (readme, "Art").
  ['easel-bench-washing-line', ['prop-easel', 'prop-bench', null]],
  ['easel-bench-washing-line-empty', ['prop-easel-blank', null, null]],   // her canvas blank and her shelf bare, once the paints are given away
  ['cart', ['cart-travel', 'cart-closed', 'cart-open']],
  // The worn row (art pack 0.5.0) has today's Anne and John, tired and not smiling, so it is not overridden below.
  ['villagers-worn', range('villager-worn-', 8)],
  // John's black set: his healthy standing picture, over his figure in the crisp row.
  ['john-black', ['villager-5', null]],
  ['critters', ['butterfly-0', 'butterfly-1', 'cat-walk-0', 'cat-walk-1', 'cat-sit']],
  ['cat-ginger', ['cat-sit', 'cat-walk-0', 'cat-walk-1']],   // the ginger cat again, crisp (art pack 0.5.0)
  ['seller-set-front', ['seller-empty-front', 'seller-walk-front-0', 'seller-walk-front-1', 'seller-concerned-front']],
  ...['back', 'left', 'right'].map(d => [`seller-set-${d}`, [`seller-empty-${d}`, `seller-walk-${d}-0`, `seller-walk-${d}-1`]]),
  // The book's frames are upright, so each plate is cut upright round its flower: more is trimmed at the sides (`insetX`).
  ['plates', range('plate-', 6), { grid: [3, 2], inset: 12, insetX: 100, lift: 24, paper: true }],   // the lower row is painted high: the iris touches its cell's top
  ['plate-sunflower', ['plate-6'], { grid: [1, 1], paper: true }],   // the whole plant, roots and all (art pack 0.5.0)
  // The treasured things engraved like the plates, pressed beside their flowers in the book (art pack 0.5.0).
  ['pressed-treasures', ['kite', 'paintbox', 'fiddle', 'honey', 'book', 'watch', 'booties', 'ribbon'].map(g => `pressed-${g}`), { grid: [4, 2], paper: true }],
  ['treasures-1', ['kite', 'paintbox', 'fiddle', 'honey'].map(g => `gift-${g}`)],
  ['treasures-2', ['book', 'watch', 'booties', 'ribbon'].map(g => `gift-${g}`)],
  ['gifts-1', ['invitation', 'sugar-rose', 'apple', 'mittens'].map(g => `gift-${g}`)],
  ['gifts-2', ['painting', 'paper-flower', 'candle', 'seeds'].map(g => `gift-${g}`)],
  // Lucy's seeds again, closed (assets/pack 06): over the torn twist in gifts-2.
  ['seeds-closed', ['gift-seeds']],
  // The seller's walk (assets/pack 05): standing, left foot, right foot, a row a direction; over the two near-alike
  // steps in seller-set-*. Standing side-on she is this sheet's too (her set's side pictures give her a long braid, and
  // everywhere else she has a bob); facing us or away she stays the one from her set.
  ['seller-walk', ['front', 'left', 'right', 'back'].flatMap(d => [d === 'left' || d === 'right' ? `seller-empty-${d}` : null, `seller-walk-${d}-0`, `seller-walk-${d}-1`]), { rows: 4, head: true }],
  ['seller-back', ['seller-empty-back']],   // standing with her back to us, her bob and not a braid (art pack 0.5.0)
  ['props', ['prop-grave', 'prop-box', 'prop-patch-0', 'prop-patch-1', 'prop-hive']],
  // Each villager's walk sheet: four rows (towards us, left, right, away), three figures a row (standing, and a step
  // on each foot). `rows` splits the sheet into that many bands first; each band is then cut like any one-row sheet.
  ...EIGHT.map((name, i) =>
    [`${name}-walk`, ['front', 'left', 'right', 'back'].flatMap(d => [0, 1, 2].map(f => `villager-walk-${i}-${d}-${f}`)), { rows: 4, head: true }]),
  ...EIGHT.map((name, i) =>
    [`${name}-walk-worn`, ['front', 'left', 'right', 'back'].flatMap(d => [0, 1, 2].map(f => `villager-worn-walk-${i}-${d}-${f}`)), { rows: 4, head: true }]),
  // Each of the eight waving goodbye: four frames healthy, then the same four worn.
  ...EIGHT.map((name, i) =>
    [`${name}-wave`, ['', 'worn-'].flatMap(k => [0, 1, 2, 3].map(f => `villager-${k}wave-${i}-${f}`)),
      { rows: 2, wave: true }]),
  // Each of the eight with empty hands cupped before them, for a flower: healthy, then worn.
  ...EIGHT.map((name, i) => [`${name}-empty-hold`, [`villager-receive-${i}`, `villager-worn-receive-${i}`]]),
];

/** The file a source name was saved as, or null if it is not made yet. */
const found = name => ['.png', '.jpg', '.jpeg', '.webp'].map(ext => join(SRC, name + ext)).find(existsSync) ?? null;

/**
 * Where a sheet's cells are, measured by whoever made it (art pack 0.5.0 came with them): `rows`, the y of each row's
 * top and then the sheet's height; `cols`, for each row, the x of each cell's left and then the row's right. A sheet
 * listed here is cut on these lines instead of at its gaps or into equal cells, since its cells are not all one size.
 */
const CELLS = existsSync(join(SRC, 'cells.json')) ? JSON.parse(readFileSync(join(SRC, 'cells.json'), 'utf8')) : {};

/** Slice a sheet into `cols` x `rows` equal cells, each less `inset` pixels on every side (`lift`: rows after the first start that much higher; `drop`: rows before the last end that much higher). Cell edges round down, so the cells cover the sheet with no pixel lost. */
function grid(width, height, [cols, rows], inset = 0, insetX = inset, lift = 0, drop = 0) {
  const cells = [];
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    const x0 = Math.floor(c * width / cols), x1 = Math.floor((c + 1) * width / cols);
    const y0 = Math.floor(r * height / rows), y1 = Math.floor((r + 1) * height / rows);
    const up = r ? lift : 0;   // a lower row painted a little high in its cell reaches this far up into the gap above it
    cells.push({ left: x0 + insetX, top: y0 + inset - up, width: x1 - x0 - 2 * insetX, height: y1 - y0 - 2 * inset + up - (r < rows - 1 ? drop : 0) });
  }
  return cells;
}

/** Where to split a sheet into `n` bands, top to bottom: at the emptiest row near each even boundary. Returns n + 1 edges. */
function bands(data, width, height, n) {
  const count = new Array(height).fill(0);
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) if (data[(y * width + x) * 4 + 3] !== 0) count[y]++;
  const step = height / n, reach = Math.round(step / 3), edges = [0];
  for (let i = 1; i < n; i++) {
    const mid = Math.round(i * step);
    let best = mid;
    for (let y = Math.max(1, mid - reach); y <= Math.min(height - 2, mid + reach); y++)
      if (count[y] < count[best] || (count[y] === count[best] && Math.abs(y - mid) < Math.abs(best - mid))) best = y;
    edges.push(best);
  }
  edges.push(height);
  return edges;
}

/** The spike's magenta test, exactly. */
const isMagenta = (r, g, b) => (r > 170 && b > 170 && g < 120) || (r > 140 && b > 140 && r - g > 70 && b - g > 70);

/** Key out the magenta round the sprites of a band, in place (a sheet already transparent has none to key). */
function keyMagenta(data, width, height) {
  // The spike keyed every pixel that passed its test, which also punches holes
  // in purple and pink parts of a sprite (the iris petals). Here the test keys
  // the background reached from the sheet's edge; a pocket enclosed by a sprite
  // (inside a basket handle) is keyed only if on average it is strongly
  // magenta, which purple petals are not.
  const rgb = p => [data[p * 4], data[p * 4 + 1], data[p * 4 + 2]];
  const seen = new Uint8Array(width * height);
  /** Every pixel passing the test that is connected to the seeds. */
  const region = seeds => {
    const out = [], stack = seeds.filter(p => !seen[p] && isMagenta(...rgb(p)));
    for (const p of stack) seen[p] = 1;
    while (stack.length) {
      const p = stack.pop(), x = p % width;
      out.push(p);
      for (const q of [x > 0 ? p - 1 : -1, x < width - 1 ? p + 1 : -1, p - width, p + width])
        if (q >= 0 && q < width * height && !seen[q] && isMagenta(...rgb(q))) { seen[q] = 1; stack.push(q); }
    }
    return out;
  };
  const border = [];
  for (let x = 0; x < width; x++) border.push(x, (height - 1) * width + x);
  for (let y = 0; y < height; y++) border.push(y * width, y * width + width - 1);
  for (const p of region(border)) data[p * 4 + 3] = 0;
  for (let s = 0; s < width * height; s++) {
    if (seen[s] || !isMagenta(...rgb(s))) continue;
    const pocket = region([s]);
    let r = 0, g = 0, b = 0;
    for (const p of pocket) { const c = rgb(p); r += c[0]; g += c[1]; b += c[2]; }
    const size = pocket.length;
    if (g / size <= 60 && (r - g) / size >= 110 && (b - g) / size >= 110) for (const p of pocket) data[p * 4 + 3] = 0;
  }
  const opaque = (x, y) => data[(y * width + x) * 4 + 3] !== 0;
  // JPEG blends the dark outline into the magenta, leaving a dark purple rim
  // the spike's test misses. Peel off rim pixels that are still magenta-tinted.
  for (let pass = 0; pass < 2; pass++) {
    const peel = [];
    for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
      if (!opaque(x, y)) continue;
      const edge = x === 0 || y === 0 || x === width - 1 || y === height - 1 ||
        !opaque(x - 1, y) || !opaque(x + 1, y) || !opaque(x, y - 1) || !opaque(x, y + 1);
      const i = (y * width + x) * 4, r = data[i], g = data[i + 1], b = data[i + 2];
      if (edge && r - g > 30 && b - g > 30) peel.push(i);
    }
    for (const i of peel) data[i + 3] = 0;
  }
}

/** Key out magenta and split one row of sprites into n trimmed RGBA buffers (at `edges`, n + 1 x's, when they are known). */
function cut(data, width, height, n, edges = null) {
  keyMagenta(data, width, height);
  const opaque = (x, y) => data[(y * width + x) * 4 + 3] !== 0;
  const cols = new Array(width).fill(0);
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) if (opaque(x, y)) cols[x]++;
  let runs = [], start = -1, gap = 0;
  for (let x = 0; x <= width; x++) {
    if (x < width && cols[x] > 2) { if (start < 0) start = x; gap = 0; }
    else if (start >= 0 && (++gap > 5 || x === width)) { runs.push([start, x - gap]); start = -1; gap = 0; }
  }
  runs = runs.filter(r => r[1] - r[0] > 12);
  if (edges) runs = edges.slice(0, -1).map((x, i) => [x, edges[i + 1] - 1]);
  while (runs.length > n) {                        // merge the two runs with the narrowest gap
    let k = 0;
    for (let i = 1; i < runs.length - 1; i++) if (runs[i + 1][0] - runs[i][1] < runs[k + 1][0] - runs[k][1]) k = i;
    runs.splice(k, 2, [runs[k][0], runs[k + 1][1]]);
  }
  if (runs.length < n) {
    // Sprites touch or nearly touch. The spike split the row evenly here, which
    // clips hair and elbows; instead cut at the emptiest column near each even
    // boundary (within a third of a sprite's width).
    const step = width / n, reach = Math.round(step / 3), cuts = [0];
    for (let i = 1; i < n; i++) {
      const mid = Math.round(i * step);
      let best = mid;
      for (let x = Math.max(1, mid - reach); x <= Math.min(width - 2, mid + reach); x++)
        if (cols[x] < cols[best] || (cols[x] === cols[best] && Math.abs(x - mid) < Math.abs(best - mid))) best = x;
      cuts.push(best);
    }
    cuts.push(width);
    runs = cuts.slice(0, -1).map((x, i) => [x, cuts[i + 1] - 1]);
  }

  return runs.map(([a, b]) => {
    let x0 = b, x1 = a, y0 = height, y1 = 0;          // trim to the opaque pixels on all four sides
    for (let y = 0; y < height; y++) for (let x = a; x <= b; x++) if (opaque(x, y)) {
      if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
    }
    if (y1 < y0) { x0 = a; x1 = b; y0 = 0; y1 = height - 1; }   // an empty band: keep it whole rather than fail
    const w = x1 - x0 + 1, h = y1 - y0 + 1, out = Buffer.alloc(w * h * 4);
    for (let y = 0; y < h; y++) data.copy(out, y * w * 4, ((y0 + y) * width + x0) * 4, ((y0 + y) * width + x1 + 1) * 4);
    return { data: out, width: w, height: h };
  });
}

/**
 * A walk frame padded at one side so its head (the opaque pixels of its top fifth) sits on the middle of the picture.
 * The game centres each frame on the walker's feet, so without this a long stride or a swung arm would shift the body.
 */
function headCentred({ data, width, height }) {
  let x0 = width, x1 = -1;
  for (let y = 0; y < Math.ceil(height * HEAD_SHARE); y++) for (let x = 0; x < width; x++) if (data[(y * width + x) * 4 + 3]) { if (x < x0) x0 = x; if (x > x1) x1 = x; }
  if (x1 < 0) return { data, width, height };
  const off = Math.round((x0 + x1 + 1) / 2 - width / 2), pad = 2 * Math.abs(off), w = width + pad, out = Buffer.alloc(w * height * 4);
  for (let y = 0; y < height; y++) data.copy(out, (y * w + (off < 0 ? pad : 0)) * 4, y * width * 4, (y + 1) * width * 4);
  return { data: out, width: w, height };
}

/** The book's paper (`.pg` in index.html): every plate's background is brought to it, so a plate has no edge on the page. */
const PAPER = [253, 227, 191];

/** A plate's picture with its paper (the middle value round its border) made PAPER. */
async function onPaper(png) {
  const { data, info } = await sharp(png).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const gains = [0, 1, 2].map(ch => {
    const border = [];
    for (let x = 0; x < info.width; x++) border.push(data[x * 3 + ch], data[((info.height - 1) * info.width + x) * 3 + ch]);
    for (let y = 0; y < info.height; y++) border.push(data[y * info.width * 3 + ch], data[(y * info.width + info.width - 1) * 3 + ch]);
    return PAPER[ch] / border.sort((a, b) => a - b)[border.length >> 1];
  });
  return sharp(data, { raw: info }).linear(gains, [0, 0, 0]).png().toBuffer();
}

/** A plate's cell is cut this much roomier on every side, so a flower painted off-centre or near its cell's edge is whole. */
const PLATE_ROOM = 40;
/** Ink: a pixel this far from PAPER (summed over the channels); nearer than PAPER_FLAT it is made PAPER, so no faint rectangle shows. */
const INK = 30, PAPER_FLAT = 36;
/** Runs of ink closer than this many empty pixels are one picture; a neighbour's petal reaching into the cell is past a wider gap. */
const INK_GAP = 10;
/** The paper left round a plate's flower, as a share of its height, on every side. */
const PLATE_MARGIN = 0.05;

/** The run of `counts` (ink per column or row) with the most ink, runs being split by INK_GAP or more places with no more
 *  than `speck` ink pixels (the paper's own grain is not ink). */
function mainRun(counts, speck) {
  let best = null, start = -1, end = -1, sum = 0, empty = 0;
  const close = () => { if (start >= 0 && (!best || sum > best.sum)) best = { start, end, sum }; };
  counts.forEach((c, i) => {
    if (c > speck) { if (start < 0 || empty >= INK_GAP) { close(); start = i; sum = 0; } end = i; sum += c; empty = 0; } else empty++;
  });
  close();
  return best ?? { start: 0, end: counts.length - 1 };
}

/** A plate (on PAPER) cut to its flower, centred, with an even margin of paper, and the paper made flat PAPER. */
async function centredPlate(png) {
  const { data, info } = await sharp(png).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const { width, height } = info, cols = new Array(width).fill(0), rows = new Array(height).fill(0);
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
    const i = (y * width + x) * 3, d = Math.abs(data[i] - PAPER[0]) + Math.abs(data[i + 1] - PAPER[1]) + Math.abs(data[i + 2] - PAPER[2]);
    if (d <= PAPER_FLAT) { data[i] = PAPER[0]; data[i + 1] = PAPER[1]; data[i + 2] = PAPER[2]; }
    if (d > INK) { cols[x]++; rows[y]++; }
  }
  const across = mainRun(cols, Math.max(3, height * 0.01)), down = mainRun(rows, Math.max(3, width * 0.01));
  const w = across.end - across.start + 1, h = down.end - down.start + 1, m = Math.round(h * PLATE_MARGIN);
  return sharp(data, { raw: info }).extract({ left: across.start, top: down.start, width: w, height: h })
    .extend({ top: m, bottom: m, left: m, right: m, background: { r: PAPER[0], g: PAPER[1], b: PAPER[2] } }).png().toBuffer();
}

/** A cell grown by PLATE_ROOM on every side, kept within the sheet. */
function roomier(c, width, height) {
  const left = Math.max(0, c.left - PLATE_ROOM), top = Math.max(0, c.top - PLATE_ROOM);
  return { left, top, width: Math.min(width, c.left + c.width + PLATE_ROOM) - left, height: Math.min(height, c.top + c.height + PLATE_ROOM) - top };
}

/** A pixel differing by more than this in any channel has changed between two frames of a wave. */
const MOVED = 60;
/** Changes thinner than this are the generator redrawing an outline; the arm is thicker. It then grows back by ARM_REACH. */
const ARM_CORE = 2, ARM_REACH = 11;

/** Each set pixel of `mask` grown (`grow`) or kept only if all round it is set, within `r` pixels. */
function spread(mask, width, height, r, grow) {
  const pass = (src, dx, dy) => {
    const out = new Uint8Array(src.length);
    for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
      let hit = grow ? 0 : 1;
      for (let d = -r; d <= r; d++) {
        const px = x + d * dx, py = y + d * dy, v = px >= 0 && px < width && py >= 0 && py < height ? src[py * width + px] : 0;
        if (grow ? v : !v) { hit = grow ? 1 : 0; break; }
      }
      out[y * width + x] = hit;
    }
    return out;
  };
  return pass(pass(mask, 1, 0), 0, 1);
}

/**
 * The big patches of set pixels in `mask`: where the hand and arm were and where they are now. A patch much smaller
 * than the biggest is the generator's redrawing somewhere else.
 */
const PATCH_SHARE = 0.12;
function armPatches(mask, width, height) {
  const seen = new Uint8Array(mask.length), patches = [];
  for (let s = 0; s < mask.length; s++) {
    if (!mask[s] || seen[s]) continue;
    const patch = [s];
    seen[s] = 1;
    for (let i = 0; i < patch.length; i++) {
      const p = patch[i], x = p % width;
      for (const q of [x > 0 ? p - 1 : -1, x < width - 1 ? p + 1 : -1, p - width, p + width])
        if (q >= 0 && q < width * height && mask[q] && !seen[q]) { seen[q] = 1; patch.push(q); }
    }
    patches.push(patch);
  }
  const out = new Uint8Array(mask.length), biggest = Math.max(0, ...patches.map(p => p.length));
  for (const patch of patches) if (patch.length >= biggest * PATCH_SHARE) for (const p of patch) out[p] = 1;
  return out;
}

/**
 * One row of a wave sheet: four frames, standing then three of the wave. The sheets do not put the figure at the same
 * place in each cell, so the frames are lined up on the feet at one size; and the last two keep the first wave frame's
 * body, taking only the arm from their own, so that nothing but the hand moves.
 */
function waveRow(data, width, height, n = 4, edges = null) {
  keyMagenta(data, width, height);                       // a wave sheet on magenta (John's black set) is keyed like any other
  const cells = [0, 1, 2, 3].map(c => {
    const x0 = edges ? edges[c] : Math.floor(c * width / 4), x1 = edges ? edges[c + 1] : Math.floor((c + 1) * width / 4);
    let left = x1, right = x0, top = height, bottom = 0;
    for (let y = 0; y < height; y++) for (let x = x0; x < x1; x++) if (data[(y * width + x) * 4 + 3]) {
      if (x < left) left = x; if (x > right) right = x; if (y < top) top = y; if (y > bottom) bottom = y;
    }
    let f0 = x1, f1 = x0;                                // the feet: the opaque pixels of the lowest tenth
    for (let y = bottom - Math.round((bottom - top) / 10); y <= bottom; y++) for (let x = x0; x < x1; x++) if (data[(y * width + x) * 4 + 3]) { if (x < f0) f0 = x; if (x > f1) f1 = x; }
    return { left, right, top, bottom, feet: Math.round((f0 + f1) / 2) };
  });
  const half = Math.max(...cells.map(c => Math.max(c.feet - c.left, c.right - c.feet))) + 1;
  const w = 2 * half, h = Math.max(...cells.map(c => c.bottom - c.top + 1));
  const frames = cells.map(c => {
    const out = Buffer.alloc(w * h * 4);
    for (let y = c.top; y <= c.bottom; y++) data.copy(out, ((h - 1 - (c.bottom - y)) * w + (c.left - c.feet + half)) * 4, (y * width + c.left) * 4, (y * width + c.right + 1) * 4);
    return out;
  });
  const base = frames[1];
  for (const k of [2, 3]) {
    let moved = new Uint8Array(w * h);
    for (let p = 0; p < w * h; p++) for (let ch = 0; ch < 4; ch++) if (Math.abs(base[p * 4 + ch] - frames[k][p * 4 + ch]) > MOVED) { moved[p] = 1; break; }
    moved = spread(armPatches(spread(moved, w, h, ARM_CORE, false), w, h), w, h, ARM_REACH, true);
    const out = Buffer.from(base);
    for (let p = 0; p < w * h; p++) if (moved[p]) frames[k].copy(out, p * 4, p * 4, p * 4 + 4);
    frames[k] = out;
  }
  return frames.map(f => ({ data: f, width: w, height: h }));
}

/** Writes a picture, trying again a few times: on Windows a file the dev server is reading cannot be written for a moment. */
async function save(img, file) {
  for (let tries = 1; ; tries++) {
    try { return await img.toFile(file); } catch (e) {
      if (tries >= 5) throw e;
      await new Promise(r => setTimeout(r, 300 * tries));
    }
  }
}

await mkdir(ART, { recursive: true });

for (const [file, id, fit] of BACKGROUNDS) {
  const src = found(file);
  if (!src) { console.log(`skip ${file}: not made yet`); continue; }
  const { width, height } = await sharp(src).metadata();
  if (fit) {
    await save(sharp(src).resize(Math.round(BG_W * fit.zoom), Math.round(BG_H * fit.zoom), { fit: 'cover' })
      .extract({ left: fit.left, top: fit.top, width: BG_W, height: BG_H }).webp(BG_WEBP), join(ART, `${id}.webp`));
  } else if (width === BG_W && height === BG_H) await save(sharp(src).webp(BG_WEBP), join(ART, `${id}.webp`));
  else await save(sharp(src).resize(BG_W, BG_H, { fit: 'cover' }).webp(BG_WEBP), join(ART, `${id}.webp`));
  console.log(`${file} -> ${id}.webp`);
}

for (const [file, sheetIds, options] of SHEETS) {
  // A figure the manifest does not list is one the game never shows (a worn walk the wrong way, say): cut, then not saved.
  const ids = sheetIds.map(id => (id !== null && DRAWN_H.has(id) ? id : null));
  const src = found(file);
  if (!src) { console.log(`skip ${file}: not made yet`); continue; }
  if (options?.grid) {
    const [cols, rows] = options.grid;
    if (ids.length !== cols * rows) throw new Error(`${file}: a ${cols} x ${rows} grid has ${cols * rows} cells but ${ids.length} ids are named`);
    const { width, height } = await sharp(src).metadata(), known = CELLS[file];
    const cells = known
      ? known.cols.flatMap((xs, r) => xs.slice(0, -1).map((x, c) => ({ left: x, top: known.rows[r], width: xs[c + 1] - x, height: known.rows[r + 1] - known.rows[r] })))
      : grid(width, height, options.grid, options.inset, options.insetX, options.lift, options.drop).map(c => options.paper ? roomier(c, width, height) : c);
    for (let i = 0; i < ids.length; i++) {
      let cell = sharp(src).extract(cells[i]);
      if (options.paper) cell = sharp(await centredPlate(await onPaper(await cell.png().toBuffer())));
      cell = cell.resize({ height: PLATE_MAX_H, withoutEnlargement: true });
      await save(options.paper ? cell.webp(PAINTED_WEBP) : await spriteWebp(cell), join(ART, `${ids[i]}.webp`));
    }
    console.log(`${file} -> ${ids.map((id, i) => `${id} ${cells[i].width}x${cells[i].height}`).join(', ')}`);
    continue;
  }
  const { data, info } = await sharp(src).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  // A sheet that comes back already transparent carries a faint haze of nearly clear pixels and soft rims; pixel
  // art wants neither, so its alpha is made all or nothing before the row is split and trimmed.
  for (let i = 3; i < data.length; i += 4) data[i] = data[i] < ALPHA_CUT ? 0 : 255;
  // Magenta in deep shadow (as dark as 80,16,80), which the key's test misses: only on a sheet that asks, since the
  // same test would eat real purples in the flowers.
  if (options?.darkMagenta) for (let i = 0; i < data.length; i += 4) {
    const r = data[i], g = data[i + 1], b = data[i + 2];
    if (Math.abs(r - b) < 24 && g < 40 && r > 3 * g && r > 40) data[i + 3] = 0;
  }
  let parts;
  const known = CELLS[file];
  if (options?.rows) {
    const per = ids.length / options.rows, edges = known?.rows ?? bands(data, info.width, info.height, options.rows);
    const band = r => Buffer.from(data.subarray(edges[r] * info.width * 4, edges[r + 1] * info.width * 4));
    parts = edges.slice(0, -1).flatMap((y0, r) => (options.wave ? waveRow : cut)(band(r), info.width, edges[r + 1] - y0, per, known?.cols[r] ?? null)).map(p => (options.head ? headCentred(p) : p));
  } else parts = cut(data, info.width, info.height, ids.length, known?.cols[0] ?? null);
  for (const [to, from] of Object.entries(options?.sameAs ?? {})) parts[Number(to)] = parts[from];
  const k = Math.min(fitScale(ids, parts), options?.maxH ? options.maxH / Math.max(...parts.map(p => p.height)) : 1);   // `maxH`: no taller than the others in its set
  for (let i = 0; i < ids.length; i++) {
    const p = parts[i];
    if (ids[i] === null) continue;                    // a figure on the sheet the game does not use
    let img = sharp(p.data, { raw: { width: p.width, height: p.height, channels: 4 } });
    if (k < 1) {
      img = sharp(await img.resize(Math.max(1, Math.round(p.width * k)), Math.max(1, Math.round(p.height * k)), { kernel: 'lanczos3' }).png().toBuffer());
      parts[i] = { ...p, width: Math.max(1, Math.round(p.width * k)), height: Math.max(1, Math.round(p.height * k)) };
    }
    await save(await spriteWebp(img), join(ART, `${ids[i]}.webp`));
  }
  console.log(`${file} -> ${parts.map((p, i) => `${ids[i]} ${p.width}x${p.height}`).filter((_, i) => ids[i] !== null).join(', ')}`);
}

const list = async dir => (existsSync(dir) ? (await readdir(dir)).filter(f => !f.startsWith('.')).sort() : []);
const art = (await list(ART)).filter(f => f.endsWith('.webp')).map(f => parse(f).name);
const audio = await list(AUDIO);
await writeFile(join(ROOT, 'public', 'available.json'), JSON.stringify({ art, audio }, null, 2) + '\n');
console.log(`public/available.json: ${art.length} art, ${audio.length} audio`);
