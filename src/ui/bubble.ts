/**
 * A villager's speech bubble in the meadow, drawn on the canvas above their
 * head: cream, rounded, an even brown outline all round, a small tail down to
 * the speaker. Kept on screen and clear of the top right, where the day's
 * flowers gather and the "i" sits, and moved sideways off anyone else it would
 * cover. Layout is pure; only `drawBubble` draws.
 */
import { W, BUBBLE_WRAP } from '../config';

const FONT = '18px Georgia, serif', LINE_H = 22;
const PAD_X = 9, PAD_Y = 6, RADIUS = 8, TAIL_H = 9, TAIL_W = 9, OUTLINE = 2;
const TAIL_LEAN = 30;   // px the tail's tip may lean sideways towards a speaker the bubble has been moved away from
const MARGIN = 6, ABOVE_HEAD = 4;
const SHIFT_STEP = 8;   // px between the places tried when a bubble is moved off someone
const FILL = '#fff6e0', INK = '#3f3027', EDGE = '#5a4332';   // as the dialogue box and the about panel

/** The top right of the stage, which no bubble covers: the gathered flowers and the "i" button. */
export const KEEP_OUT = { x0: 1160, y0: 0, x1: W, y1: 112 };

/** `text` broken into rows of at most `width` characters, words kept whole. */
export function wrapText(text: string, width = BUBBLE_WRAP): string[] {
  const rows: string[] = [];
  let row = '';
  for (const word of text.split(/\s+/).filter(Boolean)) {
    if (row && row.length + 1 + word.length > width) { rows.push(row); row = word; }
    else row = row ? `${row} ${word}` : word;
  }
  if (row) rows.push(row);
  return rows;
}

/** A box on the stage a bubble should not cover: someone else standing there. */
export interface Rect { x0: number; y0: number; x1: number; y1: number }

/** `tailX`: the centre of the tail's base on the bubble's bottom edge; `tipX`: where its tip points, towards the speaker. */
export interface BubbleBox { x: number; y: number; w: number; h: number; tailX: number; tipX: number }

/**
 * Where the bubble for `rows` goes over a head whose top is at (`x`, `headY`); `measure` gives a row's width in px.
 * It is slid sideways, as little as it takes and only as far as its tail still reaches the speaker, to cover as
 * little of the `avoid` boxes as it can.
 */
export function bubbleBox(rows: string[], x: number, headY: number, measure: (row: string) => number, avoid: Rect[] = []): BubbleBox {
  const w = Math.ceil(Math.max(...rows.map(measure)) + 2 * PAD_X), h = rows.length * LINE_H + 2 * PAD_Y;
  let bx = Math.min(Math.max(x - w / 2, MARGIN), W - MARGIN - w);
  const by = Math.max(MARGIN, headY - ABOVE_HEAD - TAIL_H - h);
  if (bx < KEEP_OUT.x1 && bx + w > KEEP_OUT.x0 && by < KEEP_OUT.y1 && by + h > KEEP_OUT.y0) bx = KEEP_OUT.x0 - MARGIN - w;   // beside the corner, never over it
  const covered = (at: number) => avoid.reduce((sum, r) => sum + Math.max(0, Math.min(at + w, r.x1) - Math.max(at, r.x0)) * Math.max(0, Math.min(by + h, r.y1) - Math.max(by, r.y0)), 0);
  if (covered(bx) > 0) {
    const inCorner = (at: number) => at < KEEP_OUT.x1 && at + w > KEEP_OUT.x0 && by < KEEP_OUT.y1 && by + h > KEEP_OUT.y0;
    const lo = Math.max(MARGIN, x - TAIL_LEAN - (w - RADIUS - TAIL_W)), hi = Math.min(W - MARGIN - w, x + TAIL_LEAN - RADIUS - TAIL_W);
    let best = bx, least = covered(bx);
    for (let d = SHIFT_STEP; least > 0 && (bx - d >= lo || bx + d <= hi); d += SHIFT_STEP) {
      for (const at of [bx - d, bx + d]) {
        if (at < lo || at > hi || inCorner(at)) continue;
        const c = covered(at);
        if (c < least) { least = c; best = at; }
      }
    }
    bx = best;
  }
  const tailX = Math.min(Math.max(x, bx + RADIUS + TAIL_W), bx + w - RADIUS - TAIL_W);
  const tipX = tailX + Math.min(Math.max(x - tailX, -TAIL_LEAN), TAIL_LEAN);   // a bubble moved aside still points at its speaker
  return { x: bx, y: by, w, h, tailX, tipX };
}

/** Draws `text` in a bubble over a head whose top is at (`x`, `headY`), at opacity `alpha`, off the `avoid` boxes where it can be. */
export function drawBubble(ctx: CanvasRenderingContext2D, text: string, x: number, headY: number, alpha = 1, avoid: Rect[] = []): void {
  ctx.save();
  ctx.font = FONT;
  const rows = wrapText(text), b = bubbleBox(rows, x, headY, row => ctx.measureText(row).width, avoid);
  const r = RADIUS, bottom = b.y + b.h;
  ctx.globalAlpha = alpha;
  ctx.beginPath();
  ctx.moveTo(b.x + r, b.y);
  ctx.arcTo(b.x + b.w, b.y, b.x + b.w, bottom, r);
  ctx.arcTo(b.x + b.w, bottom, b.x, bottom, r);
  ctx.lineTo(b.tailX + TAIL_W / 2, bottom);
  ctx.lineTo(b.tipX, bottom + TAIL_H);
  ctx.lineTo(b.tailX - TAIL_W / 2, bottom);
  ctx.arcTo(b.x, bottom, b.x, b.y, r);
  ctx.arcTo(b.x, b.y, b.x + b.w, b.y, r);
  ctx.closePath();
  ctx.fillStyle = FILL;
  ctx.fill();
  ctx.lineWidth = OUTLINE;                       // the same on every side
  ctx.lineJoin = 'round';
  ctx.strokeStyle = EDGE;
  ctx.stroke();
  ctx.fillStyle = INK;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  rows.forEach((row, i) => ctx.fillText(row, b.x + b.w / 2, b.y + PAD_Y + LINE_H * (i + 0.5)));
  ctx.restore();
}
