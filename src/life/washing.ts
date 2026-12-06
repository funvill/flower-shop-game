/**
 * The washing line in the meadow, drawn in code: two posts, a line sagging
 * between them and the day's washing stirring on it. Once the ground there has
 * run down the line hangs bare. Where it stands is the town map's; how it
 * looks and moves is here.
 */
import { fadedColour } from '../render/fade';

type Point = { x: number; y: number };

const POST = '#8a5a34', POST_DARK = '#3b2414', POST_TOP = '#c48a52', LINE = '#efe6d0', SHADOW = '#2f7d3a';
const POST_W = 8, POST_H = 64, POST_INSET = 6, SAG = 9, LINE_BELOW_TOP = 6;
const SWAY_PX = 3, SWAY_HZ = 0.35;
/** What hangs on it: how far along the line, how wide and long, and its colours (cloth, shade). */
const WASHING: { at: number; w: number; h: number; cloth: string; shade: string }[] = [
  { at: 0.17, w: 30, h: 30, cloth: '#f7f3e8', shade: '#cfc8b4' },   // a sheet
  { at: 0.41, w: 18, h: 22, cloth: '#d9544a', shade: '#a23a34' },   // a red shirt
  { at: 0.6, w: 16, h: 26, cloth: '#5b8fd6', shade: '#3d68a6' },    // blue trousers
  { at: 0.82, w: 20, h: 18, cloth: '#f0c84a', shade: '#bf9a2e' },   // a yellow cloth
];

/** The line `width` across with its base centre at `at`; `fade` (0 to 1) is how grey the ground is there; `bare`: nothing on it. */
export function drawWashing(ctx: CanvasRenderingContext2D, at: Point, width: number, t: number, fade: number, bare: boolean): void {
  const c = (hex: string) => fadedColour(hex, fade);
  const x0 = Math.round(at.x - width / 2 + POST_INSET), x1 = Math.round(at.x + width / 2 - POST_INSET), base = Math.round(at.y), top = base - POST_H;
  const lineY = (u: number) => top + LINE_BELOW_TOP + SAG * 4 * u * (1 - u);
  ctx.save();
  ctx.fillStyle = c(SHADOW); ctx.globalAlpha = 0.5;
  ctx.fillRect(x0 - POST_W / 2 - 2, base - 3, x1 - x0 + POST_W + 4, 5);
  ctx.globalAlpha = 1;
  ctx.fillStyle = c(LINE);
  for (let x = x0; x <= x1; x += 2) ctx.fillRect(x, Math.round(lineY((x - x0) / (x1 - x0))), 2, 2);
  if (!bare) WASHING.forEach((w, i) => {
    const cx = x0 + (x1 - x0) * w.at, y = Math.round(lineY(w.at)) + 1, sway = Math.sin((t * SWAY_HZ + i * 0.23) * Math.PI * 2) * SWAY_PX;
    // Pegged along its top edge; the bottom edge drifts a little with the air.
    ctx.fillStyle = c(w.shade);
    ctx.beginPath(); ctx.moveTo(cx - w.w / 2, y); ctx.lineTo(cx + w.w / 2, y); ctx.lineTo(cx + w.w / 2 + sway, y + w.h); ctx.lineTo(cx - w.w / 2 + sway, y + w.h); ctx.closePath(); ctx.fill();
    ctx.fillStyle = c(w.cloth);
    ctx.beginPath(); ctx.moveTo(cx - w.w / 2 + 2, y); ctx.lineTo(cx + w.w / 2 - 2, y); ctx.lineTo(cx + w.w / 2 - 2 + sway, y + w.h - 3); ctx.lineTo(cx - w.w / 2 + 2 + sway, y + w.h - 3); ctx.closePath(); ctx.fill();
  });
  for (const x of [x0, x1]) {
    ctx.fillStyle = c(POST_DARK); ctx.fillRect(x - POST_W / 2 - 1, top - 1, POST_W + 2, POST_H + 2);
    ctx.fillStyle = c(POST); ctx.fillRect(x - POST_W / 2, top, POST_W, POST_H);
    ctx.fillStyle = c(POST_TOP); ctx.fillRect(x - POST_W / 2, top, POST_W, 4);
  }
  ctx.restore();
}
