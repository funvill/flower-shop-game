/**
 * The frame loop. The canvas is always W x H inside; the page's CSS
 * letterboxes its stage at 16:9, and this keeps the overlays' font size in
 * step with the stage's width so text scales with the picture.
 */
import { W, H, MAX_FPS } from '../config';

export interface Scene {
  enter(): void;
  update(dt: number): void;
  draw(ctx: CanvasRenderingContext2D): void;
  act(): void;
  walkTo(x: number, y: number): void;
}

const MAX_DT = 0.1;

/**
 * How many of the screen's frames go by for each one drawn, so the game is drawn no more than `maxFps` times a second
 * (0: every frame) and always evenly: every frame on a screen up to about twice `maxFps` (60, 75, 90 Hz), every
 * second frame on 120 and 144 Hz, every fourth on 240. Never a time threshold, which would judder on 90 or 144 Hz.
 */
export function framesPerDraw(hz: number, maxFps: number): number {
  if (maxFps <= 0 || !(hz > 0)) return 1;
  return Math.max(1, Math.floor(hz / maxFps + 0.05));   // a 119.8 Hz screen is a 120 Hz one
}
/** Frames further apart than this are a pause or a stall, not the screen's rate. */
const RATE_GAP_MS = 50;

let timeScale = 1;
/** DEVELOPMENT ONLY (`?speed=N`): how many times as fast the scenes run. */
export function setTimeScale(k: number): void { timeScale = k; }

/** Runs `current()` every animation frame; calls its `enter()` whenever the scene changes. */
export function startLoop(canvas: HTMLCanvasElement, current: () => Scene, paused: () => boolean = () => false): void {
  canvas.width = W; canvas.height = H;
  const ctx = canvas.getContext('2d')!;

  const stage = canvas.parentElement;
  if (stage) {
    const fit = () => { stage.style.fontSize = stage.clientWidth / 60 + 'px'; };
    addEventListener('resize', fit);
    fit();
  }

  let scene: Scene | null = null, last: number | null = null, reported = false;
  let prev: number | null = null, gap = 0, count = 0;   // the screen's own frames: the last one's time, their average spacing, how many
  const frame = (now: number) => {
    requestAnimationFrame(frame);            // first, so one exception cannot stop the game
    const g = prev === null ? 0 : now - prev;
    prev = now;
    if (g > 0 && g < RATE_GAP_MS) gap = gap ? gap * 0.9 + g * 0.1 : g;
    if (count++ % framesPerDraw(gap ? 1000 / gap : 0, MAX_FPS)) return;   // a fast screen: the next drawn frame moves on as far
    const dt = (last === null ? 0 : Math.min(MAX_DT, Math.max(0, (now - last) / 1000))) * timeScale;
    last = now;
    try {
      const s = current();
      if (s !== scene) { scene = s; s.enter(); }
      if (!paused()) s.update(dt);            // held (the about panel is open): drawn, but nothing moves on
      s.draw(ctx);
    } catch (err) {
      if (!reported) { reported = true; console.error(err); }   // once, not sixty times a second
    }
  };
  requestAnimationFrame(frame);
}

/** Converts a pointer position in the page to game coordinates (0..W, 0..H). */
export function toGame(canvas: HTMLCanvasElement, clientX: number, clientY: number): { x: number; y: number } {
  const b = canvas.getBoundingClientRect();
  return {
    x: (clientX - b.left) / b.width * W,
    y: (clientY - b.top) / b.height * H,
  };
}
