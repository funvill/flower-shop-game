/**
 * Peter's bees, drawn in code: each one goes out from the hive to one of the
 * flowers still standing near it and back again. With no flower near, there
 * are none. How many at most is in config; how they move is here.
 */
import { BEES_MAX } from '../config';

type Point = { x: number; y: number };

const HIVE_MOUTH = 14, FLOWER_TOP = 44;          // px above the hive's base and a flower's foot where a bee comes and goes
const TRIP_SECONDS = 5.5, TRIP_SPREAD = 1.7;     // a trip out and back, and how much longer the slowest takes
const WOBBLE_PX = 5, WOBBLE_HZ = 2.3;
const BODY = '#3a2a14', STRIPE = '#f2c230', WING = 'rgba(255, 255, 255, 0.7)';

/** Where every bee is at time `t` (seconds): at most BEES_MAX, one flower each in turn; none without a flower. */
export function beesAt(hive: Point, flowers: Point[], t: number): Point[] {
  if (!flowers.length) return [];
  const count = Math.min(BEES_MAX, flowers.length * 2);
  return Array.from({ length: count }, (_, i) => {
    const flower = flowers[i % flowers.length], period = TRIP_SECONDS + (i * TRIP_SPREAD) / count;
    const out = 0.5 - 0.5 * Math.cos((t / period + i / count) * Math.PI * 2);   // 0 at the hive, 1 at the flower
    const wob = t * WOBBLE_HZ * Math.PI * 2 + i * 1.9;
    return {
      x: hive.x + (flower.x - hive.x) * out + Math.sin(wob) * WOBBLE_PX,
      y: hive.y - HIVE_MOUTH + (flower.y - FLOWER_TOP - (hive.y - HIVE_MOUTH)) * out + Math.cos(wob * 1.3) * WOBBLE_PX,
    };
  });
}

/** The bees between `hive` and `flowers` at time `t`, each a few pixels: a striped body and a pale wing. */
export function drawBees(ctx: CanvasRenderingContext2D, hive: Point, flowers: Point[], t: number): void {
  for (const b of beesAt(hive, flowers, t)) {
    const x = Math.round(b.x), y = Math.round(b.y);
    ctx.fillStyle = WING; ctx.fillRect(x, y - 2, 3, 2);
    ctx.fillStyle = BODY; ctx.fillRect(x - 1, y, 4, 2);
    ctx.fillStyle = STRIPE; ctx.fillRect(x, y, 1, 2); ctx.fillRect(x + 2, y, 1, 2);
  }
}
