/**
 * Loads the art named in `available.json` (written by `npm run cut`) and gives
 * every manifest id an image: its own file, else its interim, else a labelled
 * placeholder built here. Each image also has a faded (grey) copy, made the
 * first time it is asked for, so the start is not held up making every one. An asset
 * marked `mirrorOf` is that asset flipped left to right, its faded copy too.
 * Browser only; the choice of image is `resolve` in manifest.ts.
 */
import { ASSETS, assetDef, resolve, type AssetDef } from './manifest';
import { fadePixels } from '../render/fade';

export interface Art {
  get(id: string): CanvasImageSource; faded(id: string): CanvasImageSource; isPlaceholder(id: string): boolean;
  /** `get(id)` flipped left to right, made once. */
  mirrored(id: string): CanvasImageSource;
  /** `get(id)` washed with `colour` (a tint made with `source-in` laid over the sprite), made once per colour. */
  tinted(id: string, colour: string): CanvasImageSource;
  /** Settles once every picture is in, the ones the first morning does without included (see FIRST). */
  complete: Promise<void>;
}

/**
 * The pictures a new game's first morning shows (the first town's meadow, its people standing, its flowers, the cart
 * and her, the trees, the creatures and the treasured things seen there): fetched first, so the game can start on
 * them, a fifth of the bytes of the whole. A game picked up later waits for every picture (main.ts).
 * Then SOON, the eight's walks (until they are in, one of the eight who sets off walks standing, with a little bob),
 * and then the rest (the street, the worn, the gifts, the decay, the book) while the welcome is read.
 */
const FIRST = /^(meadow$|villager-\d+$|villager-fiddle-|villager-knit-|flower-\d+$|cart-|seller-|butterfly-|cat-|tree-|prop-|frog|hole-|gift-(kite|paintbox|fiddle|booties)$)/;
const SOON = /^villager-walk-/;

type Img = HTMLImageElement | HTMLCanvasElement;

/** An art image's own size in pixels (an image file's natural size, or a canvas's). */
export function imageSize(img: CanvasImageSource): { w: number; h: number } {
  if (img instanceof HTMLImageElement) return { w: img.naturalWidth, h: img.naturalHeight };
  if (img instanceof HTMLCanvasElement) return { w: img.width, h: img.height };
  return { w: 0, h: 0 };
}

/** How far a worn villager's interim (the ordinary sprite) is drawn towards its faded copy. */
const WORN_INTERIM_FADE = 0.35;

/** The version on every file's address, so after an update a browser never mixes in a picture it kept from before. */
export const FRESH = `?v=${__APP_VERSION__}`;
const fileOf = (def: AssetDef) => `art/${def.id}.webp${FRESH}`;

function canvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  return [c, c.getContext('2d', { willReadFrequently: true })!];
}

type Available = { art: string[]; audio: string[] };
let available: Promise<Available> | null = null;

const strings = (x: unknown): string[] => (Array.isArray(x) ? x.filter((s): s is string => typeof s === 'string') : []);

/** `available.json`, fetched once and shared by the art and the sound. */
function availableList(): Promise<Available> {
  available ??= (async () => {
    try {
      const res = await fetch(`available.json${FRESH}`, { cache: 'no-cache' });
      if (!res.ok) return { art: [], audio: [] };
      const list = (await res.json()) as { art?: unknown; audio?: unknown };
      return { art: strings(list.art), audio: strings(list.audio) };
    } catch {
      return { art: [], audio: [] };
    }
  })();
  return available;
}

async function availableIds(): Promise<Set<string>> {
  return new Set((await availableList()).art);
}

/** The audio files listed in `available.json` (file names in `public/audio/`). */
export async function availableAudio(): Promise<string[]> {
  return (await availableList()).audio;
}

function loadImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise(ok => {
    const img = new Image();
    img.onload = () => ok(img.naturalWidth > 0 ? img : null);   // a file that decodes to nothing counts as missing
    img.onerror = () => ok(null);
    img.src = src;
  });
}

/** A muted hue per id, so neighbouring placeholders can be told apart. */
function hueOf(id: string): number {
  let h = 0;
  for (const ch of id) h = (h * 31 + ch.charCodeAt(0)) % 360;
  return h;
}

/**
 * What stands in for a picture not made yet, with no interim either: in development a labelled box the
 * size the picture will be, so it can be seen what is missing; in the released game an empty one, so
 * the player never sees a label or a box (the size is kept, so everything round it is placed the same).
 */
function placeholder(def: AssetDef): HTMLCanvasElement {
  const [c, g] = canvas(def.w, def.h);
  if (!import.meta.env.DEV) return c;
  const hue = hueOf(def.id), border = 3, radius = Math.min(12, def.w / 4, def.h / 4);
  g.beginPath();
  if (typeof g.roundRect === 'function') g.roundRect(border / 2, border / 2, def.w - border, def.h - border, radius);
  else g.rect(border / 2, border / 2, def.w - border, def.h - border);   // older browsers: square corners
  g.fillStyle = `hsl(${hue} 22% 72%)`;
  g.fill();
  g.lineWidth = border;                         // the same 3 px on every side
  g.strokeStyle = `hsl(${hue} 22% 42%)`;
  g.stroke();
  let size = Math.max(8, Math.min(20, Math.floor(def.h / 3)));
  const font = (s: number) => `600 ${s}px system-ui, sans-serif`;
  g.font = font(size);
  while (size > 8 && g.measureText(def.label).width > def.w - 2 * border - 4) g.font = font(--size);
  g.fillStyle = `hsl(${hue} 25% 22%)`;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(def.label, def.w / 2, def.h / 2, def.w - 2 * border - 2);
  return c;
}

function fadedCopy(src: Img): HTMLCanvasElement {
  const [c, g] = canvas(src.width, src.height);
  g.drawImage(src, 0, 0);
  const id = g.getImageData(0, 0, c.width, c.height), d = id.data;
  fadePixels(d);
  g.putImageData(id, 0, 0);
  return c;
}

/** `src` flipped left to right. */
function flipped(src: Img): HTMLCanvasElement {
  const [c, g] = canvas(src.width, src.height);
  g.translate(c.width, 0);
  g.scale(-1, 1);
  g.drawImage(src, 0, 0);
  return c;
}

/**
 * A daisy recoloured as Lucy's sunflower: its white petals gold, its yellow heart dark brown, its green left alone.
 * Pixel by pixel, so the outline and shading are kept.
 */
function sunflowerCopy(src: Img): HTMLCanvasElement {
  const [c, g] = canvas(src.width, src.height);
  g.drawImage(src, 0, 0);
  const id = g.getImageData(0, 0, c.width, c.height), d = id.data;
  for (let i = 0; i < d.length; i += 4) {
    const r = d[i], gr = d[i + 1], b = d[i + 2], max = Math.max(r, gr, b), min = Math.min(r, gr, b);
    if (d[i + 3] === 0 || (gr >= r && gr > b && max - min > 30)) continue;          // clear, or stem and leaves
    if (max - min < 60) { d[i] = r; d[i + 1] = Math.round(gr * 0.78); d[i + 2] = Math.round(b * 0.12); }   // petals: white and its greys to gold
    else if (r > b + 60 && gr > b + 40) { d[i] = Math.round(r * 0.42); d[i + 1] = Math.round(gr * 0.26); d[i + 2] = Math.round(b * 0.3); }   // the heart
  }
  g.putImageData(id, 0, 0);
  return c;
}

/** How strongly a tint covers the sprite under it. */
const TINT_STRENGTH = 0.7;

/** `src` washed with `colour`: the colour cut to the sprite's shape (`source-in`), laid over it. */
function tintedCopy(src: Img, colour: string): HTMLCanvasElement {
  const [mask, m] = canvas(src.width, src.height);
  m.drawImage(src, 0, 0);
  m.globalCompositeOperation = 'source-in';
  m.fillStyle = colour;
  m.fillRect(0, 0, mask.width, mask.height);
  const [c, g] = canvas(src.width, src.height);
  g.drawImage(src, 0, 0);
  g.globalAlpha = TINT_STRENGTH;
  g.drawImage(mask, 0, 0);
  return c;
}

/** `src` drawn `amount` of the way towards its faded copy. */
function towardsFaded(src: Img, faded: Img, amount: number): HTMLCanvasElement {
  const [c, g] = canvas(src.width, src.height);
  g.drawImage(src, 0, 0);
  g.globalAlpha = amount;
  g.drawImage(faded, 0, 0);
  return c;
}

/**
 * The art, once the pictures the first morning needs are in (FIRST); the rest go on loading, and as soon as they are
 * all in, every id is looked up again among them and `complete` settles. Until then an id from the rest draws as its
 * interim or its placeholder (nothing, in the released game).
 */
export async function loadArt(): Promise<Art> {
  const listed = await availableIds();
  const files = new Map<string, HTMLImageElement>();
  const fetchAll = (defs: AssetDef[]) => Promise.all(defs.filter(a => listed.has(a.id)).map(async a => {
    const img = await loadImage(fileOf(a));
    if (img) files.set(a.id, img);               // a listed file that fails to load counts as not made
  }));
  await fetchAll(ASSETS.filter(a => FIRST.test(a.id)));

  // A faded copy that cannot be made (a phone out of canvas memory) is the colour picture: the game draws on in colour.
  const fadedOf = new Map<Img, Img>();
  const fade = (img: Img): Img => {
    let f = fadedOf.get(img);
    if (!f) { try { f = fadedCopy(img); } catch { f = img; } fadedOf.set(img, f); }
    return f;
  };

  const flipOf = new Map<Img, HTMLCanvasElement>();
  const flip = (img: Img) => {
    let f = flipOf.get(img);
    if (!f) { f = flipped(img); flipOf.set(img, f); }
    return f;
  };

  /** An image, and its faded copy made on first use (`lazy`). */
  const lazy = (make: () => Img) => { let f: Img | null = null; return () => (f ??= make()); };
  type Entry = { img: Img; faded: () => Img; placeholder: boolean };
  /** Every id's picture from the files in so far. */
  const build = (): Map<string, Entry> => {
  const loaded = new Set(files.keys());
  const images = new Map<string, Entry>();
  const mirrors: AssetDef[] = [];
  for (const def of ASSETS) {
    if (def.mirrorOf && !loaded.has(def.id)) { mirrors.push(def); continue; }   // made below, once its source exists
    const daisy = def.sunflowerOf && !loaded.has(def.id) ? images.get(def.sunflowerOf) : undefined;
    if (daisy && !daisy.placeholder) { const img = sunflowerCopy(daisy.img); images.set(def.id, { img, faded: lazy(() => fade(img)), placeholder: false }); continue; }
    const made = def.interim && !loaded.has(def.id) ? images.get(def.interim) : undefined;   // an interim made at load (the sunflower), not a file
    if (made && !made.placeholder && !loaded.has(def.interim!) && assetDef(def.interim!).sunflowerOf) { images.set(def.id, made); continue; }
    const { use, placeholder: isPh } = resolve(def.id, loaded);
    let img: Img = isPh ? placeholder(def) : files.get(use)!;
    if (!isPh && use !== def.id && def.id.startsWith('villager-worn-')) img = towardsFaded(img, fade(img), WORN_INTERIM_FADE);
    const own = img;
    images.set(def.id, { img, faded: lazy(() => fade(own)), placeholder: isPh });
  }
  for (const def of mirrors) {
    const src = images.get(def.mirrorOf!)!;
    if (src.placeholder) { const img = placeholder(def); images.set(def.id, { img, faded: lazy(() => fade(img)), placeholder: true }); }   // no backwards label
    else images.set(def.id, { img: flip(src.img), faded: lazy(() => flip(src.faded())), placeholder: false });
  }
  return images;
  };
  let images = build();
  const tints = new Map<string, HTMLCanvasElement>();
  const rebuild = () => { images = build(); tints.clear(); };
  const complete = fetchAll(ASSETS.filter(a => SOON.test(a.id))).then(rebuild)
    .then(() => fetchAll(ASSETS.filter(a => !FIRST.test(a.id) && !SOON.test(a.id)))).then(rebuild);

  // In development, every picture asked for is noted (`__artUsed`), so the dev capture can list the pictures never drawn.
  const used = import.meta.env.DEV ? ((globalThis as { __artUsed?: Set<string> }).__artUsed = new Set<string>()) : null;
  const entry = (id: string, draw = true) => { assetDef(id); if (draw) used?.add(id); return images.get(id)!; };   // throws on an unknown id
  const tint = (id: string, colour: string) => {
    const key = `${id}|${colour}`;
    let t = tints.get(key);
    if (!t) { t = tintedCopy(entry(id).img, colour); tints.set(key, t); }
    return t;
  };
  return {
    get: id => entry(id).img,
    faded: id => entry(id).faded(),
    isPlaceholder: id => entry(id, false).placeholder,
    mirrored: id => flip(entry(id).img),
    tinted: tint,
    complete,
  };
}
