/**
 * How the world loses its colour, without canvas filters: every image has a
 * faded (grey) copy, and the faded copy is drawn over the colour one through
 * a mask. The mask is the day's overall fade plus a grey patch where each
 * flower was picked.
 */
import { FADED, W, H, PATCH_RADIUS } from '../config';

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

let mask: CanvasRenderingContext2D | null = null;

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
export function drawFaded(ctx: CanvasRenderingContext2D, colour: CanvasImageSource, faded: CanvasImageSource, amount: number, patches: Patch[]): void {
  ctx.drawImage(colour, 0, 0, W, H);
  if (amount <= 0 && patches.every(p => p.strength <= 0)) return;

  const m = maskCtx();
  m.globalCompositeOperation = 'source-over';
  m.globalAlpha = 1;
  m.clearRect(0, 0, W, H);
  if (amount > 0) {
    m.fillStyle = `rgba(255,255,255,${Math.min(1, amount)})`;
    m.fillRect(0, 0, W, H);
  }
  for (const p of patches) {
    if (p.strength <= 0) continue;
    const a = Math.min(1, p.strength);
    const g = m.createRadialGradient(p.x, p.y, 0, p.x, p.y, PATCH_RADIUS);
    g.addColorStop(0, `rgba(255,255,255,${a})`);
    g.addColorStop(0.55, `rgba(255,255,255,${a})`);
    g.addColorStop(1, 'rgba(255,255,255,0)');
    m.fillStyle = g;
    m.fillRect(p.x - PATCH_RADIUS, p.y - PATCH_RADIUS, PATCH_RADIUS * 2, PATCH_RADIUS * 2);
  }
  m.globalCompositeOperation = 'source-in';
  m.drawImage(faded, 0, 0, W, H);
  m.globalCompositeOperation = 'source-over';
  ctx.drawImage(m.canvas, 0, 0);
}

/** Draws a sprite at (x, y, w, h): the colour sprite, then its faded copy at alpha `amount`. */
export function drawSpriteFaded(ctx: CanvasRenderingContext2D, colour: CanvasImageSource, faded: CanvasImageSource, amount: number, x: number, y: number, w: number, h: number): void {
  ctx.drawImage(colour, x, y, w, h);
  if (amount <= 0) return;
  const before = ctx.globalAlpha;
  ctx.globalAlpha = before * Math.min(1, amount);
  ctx.drawImage(faded, x, y, w, h);
  ctx.globalAlpha = before;
}
