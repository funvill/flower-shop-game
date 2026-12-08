/**
 * The frog on the pond, drawn in code: it sits on a lily pad, and now and then
 * its throat swells and it blinks. Whether it is there at all is a rule
 * (frogOut in src/state/rules.ts); how it looks and moves is here.
 */
import { drawSpriteFaded, fadedColour } from '../render/fade';
import { assetDef } from '../art/manifest';
import type { Art } from '../art/loader';

type Point = { x: number; y: number };

const PAD = '#3f9a4a', PAD_EDGE = '#2c6e38', BODY = '#6cc24a', BODY_DARK = '#3d8a2e', THROAT = '#e8f0b0', EYE = '#1d2a16', EYE_WHITE = '#f4f8e0';
const CROAK_EVERY = 4.2, CROAK_SECONDS = 0.7;    // its throat swells this often, for this long
const BLINK_EVERY = 5.3, BLINK_SECONDS = 0.15;
const PAD_BELOW = 0.3;   // how much of the picture's height lies below the pad's middle

/** The frog on its pad, the pad's middle at `at`; `fade` (0 to 1) is how grey the water there has gone. */
export function drawFrog(ctx: CanvasRenderingContext2D, art: Art, at: Point, t: number, fade: number): void {
  const x = Math.round(at.x), y = Math.round(at.y), c = (hex: string) => fadedColour(hex, fade);
  const croak = t % CROAK_EVERY < CROAK_SECONDS ? Math.sin(Math.PI * (t % CROAK_EVERY) / CROAK_SECONDS) : 0;
  if (!art.isPlaceholder('frog')) {
    // Its picture, pad and all: as it croaks it swells a little, standing on the pad's lower edge.
    const { w, h } = assetDef('frog'), tall = h + Math.round(croak * 2), foot = y + h * PAD_BELOW;
    drawSpriteFaded(ctx, art.get('frog'), () => art.faded('frog'), fade, x - w / 2, foot - tall, w, tall);
    return;
  }
  const blink = t % BLINK_EVERY < BLINK_SECONDS;
  ctx.fillStyle = c(PAD_EDGE); ctx.fillRect(x - 14, y - 3, 28, 8); ctx.fillRect(x - 11, y - 5, 22, 12);
  ctx.fillStyle = c(PAD); ctx.fillRect(x - 12, y - 2, 24, 6); ctx.fillRect(x - 9, y - 4, 18, 10);
  ctx.fillStyle = c(PAD_EDGE); ctx.fillRect(x + 6, y + 1, 6, 2);                       // the notch in the pad
  ctx.fillStyle = c(BODY_DARK); ctx.fillRect(x - 7, y - 8, 14, 9);                       // its back legs and outline
  ctx.fillStyle = c(BODY); ctx.fillRect(x - 5, y - 10, 10, 9); ctx.fillRect(x - 6, y - 12, 4, 4); ctx.fillRect(x + 2, y - 12, 4, 4);
  if (croak > 0) { const w = 4 + Math.round(croak * 4); ctx.fillStyle = c(THROAT); ctx.fillRect(x - w / 2, y - 4, w, 2 + Math.round(croak * 2)); }
  if (blink) return;
  ctx.fillStyle = c(EYE_WHITE); ctx.fillRect(x - 5, y - 11, 2, 2); ctx.fillRect(x + 3, y - 11, 2, 2);
  ctx.fillStyle = c(EYE); ctx.fillRect(x - 4, y - 11, 1, 2); ctx.fillRect(x + 3, y - 11, 1, 2);
}
