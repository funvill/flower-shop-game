import { W, H } from './config';
import { loadArt } from './art/loader';
import { drawFaded } from './render/fade';
import { startLoop, type Scene } from './render/loop';
import { bindInput } from './input';

const cv = document.querySelector<HTMLCanvasElement>('#cv');
const params = new URLSearchParams(location.search);

if (cv && import.meta.env.DEV && params.has('fade')) {
  void fadeViewer(cv, Number(params.get('fade')));
} else if (cv) {
  cv.width = W; cv.height = H;
  const ctx = cv.getContext('2d')!;
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, W, H);
}

/**
 * TEMPORARY development viewer (`?fade=0..1`): the meadow drawn through
 * drawFaded with one patch at the centre. Taps and clicks are logged in game
 * coordinates and marked. Replaced when the real scenes arrive.
 */
async function fadeViewer(canvas: HTMLCanvasElement, fade: number) {
  const art = await loadArt();
  const amount = Number.isFinite(fade) ? Math.min(1, Math.max(0, fade)) : 0;
  let mark: { x: number; y: number } | null = null, walks = 0;
  const scene: Scene = {
    enter() {},
    update() {},
    draw(ctx) {
      drawFaded(ctx, art.get('meadow'), art.faded('meadow'), amount, [{ x: W / 2, y: H / 2, strength: 1 }]);
      if (mark) { ctx.fillStyle = '#f0f'; ctx.fillRect(mark.x - 4, mark.y - 4, 8, 8); }
    },
    act() { console.log('act'); },
    walkTo(x, y) { mark = { x, y }; console.log(`walkTo #${++walks}`, Math.round(x), Math.round(y)); },
  };
  bindInput(canvas, () => scene);
  startLoop(canvas, () => scene);
}
