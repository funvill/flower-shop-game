/**
 * How the world loses its colour, without canvas filters: every image has a
 * faded (grey) copy, and the faded copy is drawn over the colour one through
 * a mask. The mask is the day's overall fade, plus a grey patch creeping out
 * from where each flower was picked, less a little round each flower still
 * standing: they slow the grey, and keep it off their own feet.
 */
import { FADED, W, H, PATCH_RADIUS, PATCH_SPREAD_FROM, KEEP_NEAR, KEEP_FAR } from '../config';

const channel = (l: number) => Math.min(255, Math.max(0, Math.round(((l - 128) * FADED.contrast + 128) * FADED.brightness)));

/** The faded colour of one pixel: grey, a little flatter and a little darker. */
export function fadedPixel(r: number, g: number, b: number): [number, number, number] {
  const v = channel(0.299 * r + 0.587 * g + 0.114 * b);
  return [v, v, v];
}

/** `channel` for every whole luminance, so a picture is greyed with a table look-up a pixel. */
const CHANNEL = Uint8Array.from({ length: 256 }, (_, l) => channel(l));

/** Greys RGBA pixels in place, as `fadedPixel` does each (the luminance rounded to a whole number first). */
export function fadePixels(px: Uint8ClampedArray): void {
  for (let i = 0; i < px.length; i += 4) {
    const v = CHANNEL[(px[i] * 299 + px[i + 1] * 587 + px[i + 2] * 114 + 500) / 1000 | 0];
    px[i] = v; px[i + 1] = v; px[i + 2] = v;
  }
}

/** `hex` (#rrggbb) gone `k` (0 to 1) of the way to its faded grey, as a CSS colour: for whatever is drawn in code. */
export function fadedColour(hex: string, k: number): string {
  const n = parseInt(hex.slice(1), 16), rgb = [n >> 16 & 255, n >> 8 & 255, n & 255], grey = fadedPixel(rgb[0], rgb[1], rgb[2]), u = Math.min(1, Math.max(0, k));
  return `rgb(${rgb.map((v, i) => Math.round(v + (grey[i] - v) * u)).join(', ')})`;
}

/** A grey circle where a flower was picked; `strength` grows 0..1 as it spreads. */
export interface Patch { x: number; y: number; strength: number; }

/** A flower still standing: the grey is held back round its foot. `weight` (0 to 1, 1 if not given): a flower just
 *  picked still defends while its grey spreads, less and less. */
export interface Keep { x: number; y: number; weight?: number; }

/** The shape of a patch or a keep: 1 out to 0.55 of its reach `r`, falling evenly to 0 at `r`. */
export function falloff(d: number, r: number): number {
  const inner = r * 0.55;
  return d <= inner ? 1 : d >= r ? 0 : (r - d) / (r - inner);
}

/** How much of the grey a keep holds off at distance `d` from it: all of it at its foot (KEEP_NEAR), a little further out (KEEP_FAR). */
export function keepAt(d: number): number {
  return Math.max(KEEP_NEAR.strength * falloff(d, KEEP_NEAR.radius), KEEP_FAR.strength * falloff(d, KEEP_FAR.radius));
}
const KEEP_REACH = Math.max(KEEP_NEAR.radius, KEEP_FAR.radius);

/** How far a patch reaches and how grey its middle is at `strength`: it greys from the middle and spreads outward. */
export function patchReach(strength: number): { r: number; a: number } {
  const k = Math.min(1, Math.max(0, strength));
  return { r: PATCH_RADIUS * (PATCH_SPREAD_FROM + (1 - PATCH_SPREAD_FROM) * k), a: Math.min(1, 2 * k) };
}

/**
 * How grey the world is at (x, y), 0 to 1: the day's `amount`, plus each picked flower's patch as far as it has crept,
 * less each standing flower's keep.
 */
export function greyAt(x: number, y: number, amount: number, patches: Patch[], keeps: Keep[] = []): number {
  let g = Math.min(1, Math.max(0, amount));
  for (const p of patches) {
    if (p.strength <= 0) continue;
    const { r, a } = patchReach(p.strength), dx = p.x - x, dy = p.y - y;
    if (dx * dx + dy * dy < r * r) g += a * falloff(Math.hypot(dx, dy), r);
  }
  for (const k of keeps) {
    const dx = k.x - x, dy = k.y - y;
    if (dx * dx + dy * dy < KEEP_REACH * KEEP_REACH) g -= (k.weight ?? 1) * keepAt(Math.hypot(dx, dy));
  }
  return Math.min(1, Math.max(0, g));
}

/** The mask is worked out on a grid this many px apart and drawn smoothly up to full size: patches and keeps are soft. */
export const GRID = 8;
let mask: CanvasRenderingContext2D | null = null;

/** A part of the screen, in game pixels. */
export interface Rect { x: number; y: number; w: number; h: number }

/**
 * The grid of the last mask drawn with it, kept by whoever draws the same picture again and again (the meadow's
 * ground), so a redraw of one part (`region`) works out only the cells there and keeps the rest.
 */
export interface MaskCache { grid: CanvasRenderingContext2D; cells: ImageData; full: boolean }
export function maskCache(): MaskCache {
  const c = document.createElement('canvas');
  c.width = Math.ceil(W / GRID) + 1; c.height = Math.ceil(H / GRID) + 1;
  const grid = c.getContext('2d')!;
  return { grid, cells: grid.createImageData(c.width, c.height), full: false };
}
let shared: MaskCache | null = null;

/** The reused offscreen canvas the faded layer is masked on. */
function maskCtx(): CanvasRenderingContext2D {
  if (!mask) {
    const c = document.createElement('canvas');
    c.width = W; c.height = H;
    mask = c.getContext('2d')!;
  }
  return mask;
}

/**
 * Draws a full-screen picture: `colour`, then `faded` over it wherever the
 * mask says. `amount` (0..1, that is `1 - colourLevel`) fades everything
 * evenly; each patch fades its circle fully once its strength reaches 1.
 */
/** A picture's faded copy, or a way to get it: asked for only when it is drawn, so one never shown grey is never made. */
export type Faded = CanvasImageSource | (() => CanvasImageSource);
const made = (f: Faded): CanvasImageSource => (typeof f === 'function' ? f() : f);

/**
 * `region`: only that part is drawn (the rest of `ctx` is left as it was), and with `cache` only its grid cells are
 * worked out again: the meadow redraws just round a creeping patch, not the whole screen, every frame.
 */
export function drawFaded(ctx: CanvasRenderingContext2D, colour: CanvasImageSource, faded: Faded, amount: number, patches: Patch[], keeps: Keep[] = [],
  opts: { region?: Rect; cache?: MaskCache } = {}): void {
  const r = opts.region ?? { x: 0, y: 0, w: W, h: H };
  const part = (img: CanvasImageSource, to: CanvasRenderingContext2D) => {   // `img`, drawn over the whole screen, only in `r`
    const iw = img instanceof HTMLImageElement ? img.naturalWidth : (img as HTMLCanvasElement).width;
    const ih = img instanceof HTMLImageElement ? img.naturalHeight : (img as HTMLCanvasElement).height;
    to.drawImage(img, r.x * iw / W, r.y * ih / H, r.w * iw / W, r.h * ih / H, r.x, r.y, r.w, r.h);
  };
  part(colour, ctx);
  if (amount <= 0 && patches.every(p => p.strength <= 0)) return;   // keeps only ever take grey away

  const m = maskCtx();
  m.save();
  m.beginPath(); m.rect(r.x, r.y, r.w, r.h); m.clip();
  m.globalCompositeOperation = 'source-over';
  m.globalAlpha = 1;
  m.clearRect(r.x, r.y, r.w, r.h);
  if (!patches.some(p => p.strength > 0) && !keeps.length) {
    m.fillStyle = `rgba(255,255,255,${Math.min(1, amount)})`;   // the same grey everywhere
    m.fillRect(r.x, r.y, r.w, r.h);
  } else {
    const cache = opts.cache ?? (shared ??= maskCache());
    // Only a cache that has been filled whole, by this same caller, can be filled in part.
    const whole = !opts.region || !opts.cache || !cache.full;
    const { cells, grid } = cache, px = cells.data, cw = cells.width, ch = cells.height;
    // The cells whose smoothing reaches into `r` (each is drawn GRID wide, centred on its point).
    const i0 = whole ? 0 : Math.max(0, Math.floor(r.x / GRID) - 1), i1 = whole ? cw - 1 : Math.min(cw - 1, Math.ceil((r.x + r.w) / GRID) + 1);
    const j0 = whole ? 0 : Math.max(0, Math.floor(r.y / GRID) - 1), j1 = whole ? ch - 1 : Math.min(ch - 1, Math.ceil((r.y + r.h) / GRID) + 1);
    for (let j = j0; j <= j1; j++) {
      for (let i = i0; i <= i1; i++) {
        const o = (j * cw + i) * 4;
        px[o] = px[o + 1] = px[o + 2] = 255;
        px[o + 3] = Math.round(255 * greyAt(i * GRID, j * GRID, amount, patches, keeps));
      }
    }
    grid.putImageData(cells, 0, 0, i0, j0, i1 - i0 + 1, j1 - j0 + 1);
    cache.full = cache.full || whole;
    m.imageSmoothingEnabled = true;
    m.drawImage(grid.canvas, 0, 0, cw, ch, -GRID / 2, -GRID / 2, cw * GRID, ch * GRID);
  }
  m.globalCompositeOperation = 'source-in';
  part(made(faded), m);
  m.restore();
  ctx.drawImage(m.canvas, r.x, r.y, r.w, r.h, r.x, r.y, r.w, r.h);
}

/** Draws a sprite at (x, y, w, h): the colour sprite, then its faded copy at alpha `amount`. */
export function drawSpriteFaded(ctx: CanvasRenderingContext2D, colour: CanvasImageSource, faded: Faded, amount: number, x: number, y: number, w: number, h: number): void {
  ctx.drawImage(colour, x, y, w, h);
  if (amount <= 0) return;
  const before = ctx.globalAlpha;
  ctx.globalAlpha = before * Math.min(1, amount);
  ctx.drawImage(made(faded), x, y, w, h);
  ctx.globalAlpha = before;
}
