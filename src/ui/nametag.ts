/**
 * The name shown beside the pointer while it rests on one of the eight or on a
 * flower: a small cream tag with an even brown edge all round, kept on screen.
 * Never shown for a finger: there is nothing to hover with. Layout is pure.
 */
import { W } from '../config';

const FONT = '15px Georgia, serif';
const PAD_X = 8, H = 24, RADIUS = 7, EDGE = 2, MARGIN = 6, ABOVE = 14;
const FILL = '#fff6e0', INK = '#3f3027', LINE = '#5a4332';   // as the speech bubbles

/** The top left of a tag `w` wide for a pointer at (`x`, `y`): centred above it, on screen; below it when there is no room above. */
export function tagPlace(w: number, x: number, y: number): { x: number; y: number } {
  const top = y - ABOVE - H;
  return { x: Math.min(Math.max(x - w / 2, MARGIN), W - MARGIN - w), y: top < MARGIN ? y + ABOVE + 8 : top };
}

/** The name as it is shown: its first letter a capital. */
export const tagText = (name: string): string => (name ? name[0].toUpperCase() + name.slice(1) : name);

export function drawNameTag(ctx: CanvasRenderingContext2D, name: string, x: number, y: number): void {
  ctx.save();
  ctx.font = FONT;
  const text = tagText(name), w = Math.ceil(ctx.measureText(text).width) + 2 * PAD_X, at = tagPlace(w, x, y);
  ctx.beginPath();
  ctx.moveTo(at.x + RADIUS, at.y);
  ctx.arcTo(at.x + w, at.y, at.x + w, at.y + H, RADIUS); ctx.arcTo(at.x + w, at.y + H, at.x, at.y + H, RADIUS);
  ctx.arcTo(at.x, at.y + H, at.x, at.y, RADIUS); ctx.arcTo(at.x, at.y, at.x + w, at.y, RADIUS);
  ctx.closePath();
  ctx.fillStyle = FILL; ctx.fill();
  ctx.lineWidth = EDGE; ctx.strokeStyle = LINE; ctx.stroke();   // the same on every side
  ctx.fillStyle = INK; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(text, at.x + w / 2, at.y + H / 2 + 1);
  ctx.restore();
}
