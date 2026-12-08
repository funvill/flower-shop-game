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
const GRID = 8;
let mask: CanvasRenderingContext2D | null = null, grid: CanvasRenderingContext2D | null = null, cells: ImageData | null = null;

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

export function drawFaded(ctx: CanvasRenderingContext2D, colour: CanvasImageSource, faded: Faded, amount: number, patches: Patch[], keeps: Keep[] = []): void {
  ctx.drawImage(colour, 0, 0, W, H);
  if (amount <= 0 && patches.every(p => p.strength <= 0)) return;   // keeps only ever take grey away

  const m = maskCtx();
  m.globalCompositeOperation = 'source-over';
  m.globalAlpha = 1;
  m.clearRect(0, 0, W, H);
  if (!patches.some(p => p.strength > 0) && !keeps.length) {
    m.fillStyle = `rgba(255,255,255,${Math.min(1, amount)})`;   // the same grey everywhere
    m.fillRect(0, 0, W, H);
  } else {
    if (!grid) {
      const c = document.createElement('canvas');
      c.width = Math.ceil(W / GRID) + 1; c.height = Math.ceil(H / GRID) + 1;
      grid = c.getContext('2d')!;
      cells = grid.createImageData(c.width, c.height);
    }
    const px = cells!.data, cw = cells!.width;
    for (let j = 0; j < cells!.height; j++) {
      for (let i = 0; i < cw; i++) {
        const o = (j * cw + i) * 4;
        px[o] = px[o + 1] = px[o + 2] = 255;
        px[o + 3] = Math.round(255 * greyAt(i * GRID, j * GRID, amount, patches, keeps));
      }
    }
    grid.putImageData(cells!, 0, 0);
    m.imageSmoothingEnabled = true;
    m.drawImage(grid.canvas, 0, 0, cw, cells!.height, -GRID / 2, -GRID / 2, cw * GRID, cells!.height * GRID);
  }
  m.globalCompositeOperation = 'source-in';
  m.drawImage(made(faded), 0, 0, W, H);
  m.globalCompositeOperation = 'source-over';
  ctx.drawImage(m.canvas, 0, 0);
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
