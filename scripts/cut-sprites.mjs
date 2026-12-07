// Cuts the generated sprite sheets in assets/generated/ into transparent PNGs in
// public/art/, copies the backgrounds there unchanged, and writes
// public/available.json: every art id and audio file the game can ask for.
// A port of sprites() in the throwaway prototype (spike/index.html, deleted;
// it is in git history), with three fixes noted below.
// Run with `npm run cut`. A sheet not made yet is skipped.
import sharp from 'sharp';
import { copyFile, mkdir, readdir, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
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
  ['stall', 'stall'],
  ['street', 'street', { zoom: 1.045, left: 4, top: 0 }],
  ['meadow-c', 'meadow-c'],
];
const BG_W = 1376, BG_H = 768;
/** Below this a transparent sheet's pixel is cleared; at or above it, made solid. */
const HEAD_SHARE = 0.2;   // of a walk frame's height, from the top: the part that is head
const ALPHA_CUT = 128;
/** Every cut sprite is saved with a palette: a fraction of the bytes for pixel art, and near enough for the plates. */
const PNG = { palette: true, colours: 256, effort: 8 };
/** A plate is saved no taller than this (the book shows it far smaller). */
const PLATE_MAX_H = 446;

/**
 * Sprite sheets: source name -> the ids it yields, left to right. A sheet on
 * magenta (or already transparent) is keyed and split into one row. A sheet
 * that is not keyed says `{ grid: [cols, rows], inset }`: it is sliced into
 * equal cells, read left to right then top to bottom, each trimmed by `inset`
 * source pixels on every side, with no keying and no rim peel. A later row
 * for the same id wins: `anne` over the fifth figure of both villager sheets.
 */
const SHEETS = [
  ['villagers', range('villager-', 8)],
  ['villagers-healthy', range('villager-', 8)],   // the crisp row, over the first
  ['player', ['seller-front', 'seller-back', 'seller-left', 'seller-right']],
  ['flowers', range('flower-', 6)],
  ['flowers-six', range('flower-', 6)],          // the crisp six, over the first
  ['sunflower', ['flower-6']],
  ['decay', ['decay-window', 'decay-door', 'decay-roof', 'decay-pond', 'decay-path', 'decay-grass']],
  // Damage that suits any roof and any stretch of path: holes and cracks alone, six of each, three to a row.
  ['roof-damage', range('decay-roof-', 6), { rows: 2 }],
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
  ...['lucy', 'rose', 'tom', 'peter', 'anne', 'john', 'mary', 'sally'].map((name, i) =>
    [`${name}-holding`, [`villager-hold-${i}-treasure`, `villager-hold-${i}-gift`, `villager-worn-hold-${i}-treasure`, `villager-worn-hold-${i}-gift`], { rows: 2 }]),
  // Rose's easel and Mary's bench; the washing line beside them waits for its bare twin (readme, "Waiting on art").
  ['easel-bench-washing-line', ['prop-easel', 'prop-bench', null]],
  ['easel-bench-washing-line-empty', ['prop-easel-blank', null, null]],   // her canvas blank and her shelf bare, once the paints are given away
  ['cart', ['cart-travel', 'cart-closed', 'cart-open']],
  ['villagers-worn', range('villager-worn-', 8)],
  // Anne's own pair: her healthy picture is the one in the crisp row; this sheet gives her worn one.
  ['anne', [null, 'villager-worn-4']],
  ['critters', ['butterfly-0', 'butterfly-1', 'cat-walk-0', 'cat-walk-1', 'cat-sit']],
  ['seller-set-front', ['seller-empty-front', 'seller-walk-front-0', 'seller-walk-front-1', 'seller-concerned-front']],
  ...['back', 'left', 'right'].map(d => [`seller-set-${d}`, [`seller-empty-${d}`, `seller-walk-${d}-0`, `seller-walk-${d}-1`]]),
  // The book's frames are upright, so each plate is cut upright round its flower: more is trimmed at the sides (`insetX`).
  ['plates', range('plate-', 6), { grid: [3, 2], inset: 12, insetX: 100, lift: 24 }],   // the lower row is painted high: the iris touches its cell's top
  ['plate-sunflower', ['plate-6'], { grid: [1, 1], inset: 12, insetX: 373 }],
  ['treasures-1', ['kite', 'paintbox', 'fiddle', 'honey'].map(g => `gift-${g}`)],
  ['treasures-2', ['book', 'watch', 'booties', 'ribbon'].map(g => `gift-${g}`)],
  ['gifts-1', ['invitation', 'sugar-rose', 'apple', 'mittens'].map(g => `gift-${g}`)],
  ['gifts-2', ['painting', 'paper-flower', 'candle', 'seeds'].map(g => `gift-${g}`)],
  ['props', ['prop-grave', 'prop-box', 'prop-patch-0', 'prop-patch-1', 'prop-hive']],
  // Each villager's walk sheet: four rows (towards us, left, right, away), three figures a row (standing, and a step
  // on each foot). `rows` splits the sheet into that many bands first; each band is then cut like any one-row sheet.
  ...['lucy', 'rose', 'tom', 'peter', 'anne', 'john', 'mary', 'sally'].map((name, i) =>
    [`${name}-walk`, ['front', 'left', 'right', 'back'].flatMap(d => [0, 1, 2].map(f => `villager-walk-${i}-${d}-${f}`)), { rows: 4, head: true }]),
  ...['lucy', 'rose', 'tom', 'peter', 'anne', 'john', 'mary', 'sally'].map((name, i) =>
    [`${name}-walk-worn`, ['front', 'left', 'right', 'back'].flatMap(d => [0, 1, 2].map(f => `villager-worn-walk-${i}-${d}-${f}`)), { rows: 4, head: true }]),
  // Each of the eight waving goodbye: four frames healthy, then the same four worn.
  ...['lucy', 'rose', 'tom', 'peter', 'anne', 'john', 'mary', 'sally'].map((name, i) =>
    [`${name}-wave`, ['', 'worn-'].flatMap(k => [0, 1, 2, 3].map(f => `villager-${k}wave-${i}-${f}`)), { rows: 2 }]),
  // Each of the eight with empty hands held out for a flower: healthy, then worn (not made yet).
  ...['lucy', 'rose', 'tom', 'peter', 'anne', 'john', 'mary', 'sally'].map((name, i) => [`${name}-receive`, [`villager-receive-${i}`, `villager-worn-receive-${i}`]]),
  // The same walk, worn, carrying their treasured thing up the queue.
  ...['lucy', 'rose', 'tom', 'peter', 'anne', 'john', 'mary', 'sally'].map((name, i) =>
    [`${name}-carry-worn`, ['front', 'left', 'right', 'back'].flatMap(d => [0, 1, 2].map(f => `villager-worn-carry-${i}-${d}-${f}`)), { rows: 4, head: true }]),
];

/** The file a source name was saved as, or null if it is not made yet. */
const found = name => ['.png', '.jpg', '.jpeg', '.webp'].map(ext => join(SRC, name + ext)).find(existsSync) ?? null;

/** Slice a sheet into `cols` x `rows` equal cells, each less `inset` pixels on every side (`lift`: rows after the first start that much higher). Cell edges round down, so the cells cover the sheet with no pixel lost. */
function grid(width, height, [cols, rows], inset = 0, insetX = inset, lift = 0) {
  const cells = [];
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    const x0 = Math.floor(c * width / cols), x1 = Math.floor((c + 1) * width / cols);
    const y0 = Math.floor(r * height / rows), y1 = Math.floor((r + 1) * height / rows);
    const up = r ? lift : 0;   // a lower row painted a little high in its cell reaches this far up into the gap above it
    cells.push({ left: x0 + insetX, top: y0 + inset - up, width: x1 - x0 - 2 * insetX, height: y1 - y0 - 2 * inset + up });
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

/** Key out magenta and split one row of sprites into n trimmed RGBA buffers. */
function cut(data, width, height, n) {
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

  const cols = new Array(width).fill(0);
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) if (opaque(x, y)) cols[x]++;
  let runs = [], start = -1, gap = 0;
  for (let x = 0; x <= width; x++) {
    if (x < width && cols[x] > 2) { if (start < 0) start = x; gap = 0; }
    else if (start >= 0 && (++gap > 5 || x === width)) { runs.push([start, x - gap]); start = -1; gap = 0; }
  }
  runs = runs.filter(r => r[1] - r[0] > 12);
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

await mkdir(ART, { recursive: true });

for (const [file, id, fit] of BACKGROUNDS) {
  const src = found(file);
  if (!src) { console.log(`skip ${file}: not made yet`); continue; }
  const { width, height, format } = await sharp(src).metadata();
  if (fit) {
    await sharp(src).resize(Math.round(BG_W * fit.zoom), Math.round(BG_H * fit.zoom), { fit: 'cover' })
      .extract({ left: fit.left, top: fit.top, width: BG_W, height: BG_H }).jpeg({ quality: 92 }).toFile(join(ART, `${id}.jpg`));
  } else if (width === BG_W && height === BG_H && format === 'jpeg') await copyFile(src, join(ART, `${id}.jpg`));
  else await sharp(src).resize(BG_W, BG_H, { fit: 'cover' }).jpeg({ quality: 92 }).toFile(join(ART, `${id}.jpg`));
  console.log(`${file} -> ${id}.jpg`);
}

for (const [file, ids, options] of SHEETS) {
  const src = found(file);
  if (!src) { console.log(`skip ${file}: not made yet`); continue; }
  if (options?.grid) {
    const [cols, rows] = options.grid;
    if (ids.length !== cols * rows) throw new Error(`${file}: a ${cols} x ${rows} grid has ${cols * rows} cells but ${ids.length} ids are named`);
    const { width, height } = await sharp(src).metadata();
    const cells = grid(width, height, options.grid, options.inset, options.insetX, options.lift);
    for (let i = 0; i < ids.length; i++) await sharp(src).extract(cells[i]).resize({ height: PLATE_MAX_H, withoutEnlargement: true }).png(PNG).toFile(join(ART, `${ids[i]}.png`));
    console.log(`${file} -> ${ids.map((id, i) => `${id} ${cells[i].width}x${cells[i].height}`).join(', ')}`);
    continue;
  }
  const { data, info } = await sharp(src).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  // A sheet that comes back already transparent carries a faint haze of nearly clear pixels and soft rims; pixel
  // art wants neither, so its alpha is made all or nothing before the row is split and trimmed.
  for (let i = 3; i < data.length; i += 4) data[i] = data[i] < ALPHA_CUT ? 0 : 255;
  let parts;
  if (options?.rows) {
    const per = ids.length / options.rows, edges = bands(data, info.width, info.height, options.rows);
    parts = edges.slice(0, -1).flatMap((y0, r) => cut(Buffer.from(data.subarray(y0 * info.width * 4, edges[r + 1] * info.width * 4)), info.width, edges[r + 1] - y0, per)).map(p => (options.head ? headCentred(p) : p));
  } else parts = cut(data, info.width, info.height, ids.length);
  for (let i = 0; i < ids.length; i++) {
    const p = parts[i];
    if (ids[i] === null) continue;                    // a figure on the sheet the game does not use
    await sharp(p.data, { raw: { width: p.width, height: p.height, channels: 4 } }).png(PNG).toFile(join(ART, `${ids[i]}.png`));
  }
  console.log(`${file} -> ${parts.map((p, i) => `${ids[i]} ${p.width}x${p.height}`).filter((_, i) => ids[i] !== null).join(', ')}`);
}

const list = async dir => (existsSync(dir) ? (await readdir(dir)).filter(f => !f.startsWith('.')).sort() : []);
const art = (await list(ART)).filter(f => /\.(png|jpg)$/.test(f)).map(f => parse(f).name);
const audio = await list(AUDIO);
await writeFile(join(ROOT, 'public', 'available.json'), JSON.stringify({ art, audio }, null, 2) + '\n');
console.log(`public/available.json: ${art.length} art, ${audio.length} audio`);
