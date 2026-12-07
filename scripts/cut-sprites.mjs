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
 */
const BACKGROUNDS = [
  ['meadow', 'meadow'],
  ['meadow-repainted', 'meadow'],
  ['stall', 'stall'],
  ['street', 'street'],
  ['meadow-c', 'meadow-c'],
];
const BG_W = 1376, BG_H = 768;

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
  ['player', ['seller-front', 'seller-back', 'seller-left', 'seller-right']],
  ['flowers', range('flower-', 6)],
  ['sunflower', ['flower-6']],
  ['decay', ['decay-window', 'decay-door', 'decay-roof', 'decay-pond', 'decay-path', 'decay-grass']],
  ['cart', ['cart-travel', 'cart-closed', 'cart-open']],
  ['villagers-worn', range('villager-worn-', 8)],
  ['anne', ['villager-4', 'villager-worn-4']],
  ['critters', ['butterfly-0', 'butterfly-1', 'cat-walk-0', 'cat-walk-1', 'cat-sit']],
  ['seller-set-front', ['seller-empty-front', 'seller-walk-front-0', 'seller-walk-front-1', 'seller-concerned-front']],
  ...['back', 'left', 'right'].map(d => [`seller-set-${d}`, [`seller-empty-${d}`, `seller-walk-${d}-0`, `seller-walk-${d}-1`]]),
  ['plates', range('plate-', 6), { grid: [3, 2], inset: 12 }],
  ['plate-sunflower', ['plate-6'], { grid: [1, 1], inset: 12 }],
  ['treasures-1', ['kite', 'paintbox', 'fiddle', 'honey'].map(g => `gift-${g}`)],
  ['treasures-2', ['book', 'watch', 'booties', 'ribbon'].map(g => `gift-${g}`)],
  ['gifts-1', ['invitation', 'sugar-rose', 'apple', 'mittens'].map(g => `gift-${g}`)],
  ['gifts-2', ['painting', 'paper-flower', 'candle', 'seeds'].map(g => `gift-${g}`)],
  ['props', ['prop-grave', 'prop-box', 'prop-patch-0', 'prop-patch-1', 'prop-hive']],
];

/** The file a source name was saved as, or null if it is not made yet. */
const found = name => ['.png', '.jpg', '.jpeg', '.webp'].map(ext => join(SRC, name + ext)).find(existsSync) ?? null;

/** Slice a sheet into `cols` x `rows` equal cells, each less `inset` pixels on every side. Cell edges round down, so the cells cover the sheet with no pixel lost. */
function grid(width, height, [cols, rows], inset = 0) {
  const cells = [];
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    const x0 = Math.floor(c * width / cols), x1 = Math.floor((c + 1) * width / cols);
    const y0 = Math.floor(r * height / rows), y1 = Math.floor((r + 1) * height / rows);
    cells.push({ left: x0 + inset, top: y0 + inset, width: x1 - x0 - 2 * inset, height: y1 - y0 - 2 * inset });
  }
  return cells;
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

await mkdir(ART, { recursive: true });

for (const [file, id] of BACKGROUNDS) {
  const src = found(file);
  if (!src) { console.log(`skip ${file}: not made yet`); continue; }
  const { width, height, format } = await sharp(src).metadata();
  if (width === BG_W && height === BG_H && format === 'jpeg') await copyFile(src, join(ART, `${id}.jpg`));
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
    const cells = grid(width, height, options.grid, options.inset);
    for (let i = 0; i < ids.length; i++) await sharp(src).extract(cells[i]).png().toFile(join(ART, `${ids[i]}.png`));
    console.log(`${file} -> ${ids.map((id, i) => `${id} ${cells[i].width}x${cells[i].height}`).join(', ')}`);
    continue;
  }
  const { data, info } = await sharp(src).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const parts = cut(data, info.width, info.height, ids.length);
  for (let i = 0; i < ids.length; i++) {
    const p = parts[i];
    await sharp(p.data, { raw: { width: p.width, height: p.height, channels: 4 } }).png().toFile(join(ART, `${ids[i]}.png`));
  }
  console.log(`${file} -> ${parts.map((p, i) => `${ids[i]} ${p.width}x${p.height}`).join(', ')}`);
}

const list = async dir => (existsSync(dir) ? (await readdir(dir)).filter(f => !f.startsWith('.')).sort() : []);
const art = (await list(ART)).filter(f => /\.(png|jpg)$/.test(f)).map(f => parse(f).name);
const audio = await list(AUDIO);
await writeFile(join(ROOT, 'public', 'available.json'), JSON.stringify({ art, audio }, null, 2) + '\n');
console.log(`public/available.json: ${art.length} art, ${audio.length} audio`);
