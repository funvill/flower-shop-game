/**
 * The street's foreground grass, swaying: the band at the bottom of the
 * picture is drawn again from the already-faded backdrop in thin horizontal
 * slices, each shifted sideways by a slow travelling wave, with a gust now and
 * then. It sways less as the village loses its life, and not at all at the end.
 */
import { W, H } from '../config';

const BAND_TOP = 556;                 // in the road, above the blade tips and the weeds that grow there
const TIPS = 592;                     // the blade tips: the sway is widest here, nothing at BAND_TOP or the bottom
const SLICE = 2;                      // px
const AMPLITUDE = 3;                  // px at the tips
const PERIOD = 3;                     // seconds
const WAVE_LENGTH = 520;              // px down the band for one whole wave, so the tips move nearly together
const GUST_MIN = 8, GUST_MAX = 14, GUST_SECONDS = 2.4;   // a gust doubles the sway, easing in and out

/** How much of the full sway row `y` gets: rising from the band's top to the tips, falling to nothing at the bottom. */
const profile = (y: number): number => (y < TIPS ? (y - BAND_TOP) / (TIPS - BAND_TOP) : (H - y) / (H - TIPS));

export function createGrass(liveliness: number): { update(dt: number): void; draw(ctx: CanvasRenderingContext2D, backdrop: CanvasImageSource): void } {
  const between = (a: number, b: number) => a + Math.random() * (b - a);
  let t = Math.random() * PERIOD, nextGust = between(GUST_MIN, GUST_MAX), gust = -1;   // gust: seconds into one, or -1
  return {
    update(dt) {
      t += dt;
      if (gust >= 0) { gust += dt; if (gust >= GUST_SECONDS) { gust = -1; nextGust = between(GUST_MIN, GUST_MAX); } }
      else if ((nextGust -= dt) <= 0) gust = 0;
    },
    draw(ctx, backdrop) {
      if (liveliness <= 0) return;                             // the backdrop as it is
      const swell = gust >= 0 ? 1 + Math.sin(Math.PI * gust / GUST_SECONDS) ** 2 : 1;
      const amp = AMPLITUDE * liveliness * swell;
      for (let y = BAND_TOP; y < H; y += SLICE) {
        const mid = y + SLICE / 2;
        const dx = amp * profile(mid) * Math.sin(2 * Math.PI * (t / PERIOD - (mid - TIPS) / WAVE_LENGTH));
        // The strip a shift uncovers at one side is filled with the slice's own edge column, stretched, so no edge goes blank or shows a step.
        const gap = Math.ceil(Math.abs(dx));
        if (dx > 0) ctx.drawImage(backdrop, 0, y, 1, SLICE, 0, y, gap, SLICE);
        else if (dx < 0) ctx.drawImage(backdrop, W - 1, y, 1, SLICE, W - gap, y, gap, SLICE);
        ctx.drawImage(backdrop, 0, y, W, SLICE, dx, y, W, SLICE);
      }
    },
  };
}
