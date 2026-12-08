/**
 * The frame loop. The canvas is always W x H inside; the page's CSS
 * letterboxes its stage at 16:9, and this keeps the overlays' font size in
 * step with the stage's width so text scales with the picture.
 */
import { W, H } from '../config';

export interface Scene {
  enter(): void;
  update(dt: number): void;
  draw(ctx: CanvasRenderingContext2D): void;
  act(): void;
  walkTo(x: number, y: number): void;
}

const MAX_DT = 0.1;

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
  const frame = (now: number) => {
    requestAnimationFrame(frame);            // first, so one exception cannot stop the game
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
