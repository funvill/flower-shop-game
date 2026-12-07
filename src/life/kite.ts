/**
 * Lucy trying to fly her kite. She is still learning: every little while it
 * goes up on its string, hangs for a moment, loses the wind and flutters down
 * to the grass beside her, and she gathers it up to try again. Pure: the scene
 * draws it. How often, how long and how high are in config; the shape of the
 * flight is here.
 */
import {
  KITE_REST_MIN, KITE_REST_MAX, KITE_CLIMB, KITE_HANG, KITE_FALL, KITE_ON_GRASS, KITE_GATHER, KITE_HEIGHT, KITE_DRIFT,
} from '../config';
import { rng } from '../rng';

/**
 * Where the kite is, from her hand: `dx` px away from her (always the same side), `dy` px up (negative: below her
 * hand, on the grass), turned `tilt` radians. `aloft` is false while it is in her hand.
 */
export interface KitePose { dx: number; dy: number; tilt: number; aloft: boolean }

type Stage = 'held' | 'climb' | 'hang' | 'fall' | 'grass' | 'gather';
const NEXT: Record<Stage, Stage> = { held: 'climb', climb: 'hang', hang: 'fall', fall: 'grass', grass: 'gather', gather: 'held' };
const HELD: KitePose = { dx: 0, dy: 0, tilt: 0, aloft: false };

const SWAY_PX = 6, SWAY_HZ = 0.9, FLUTTER_PX = 14, FLUTTER_HZ = 1.6;   // side to side in the air, and wider as it comes down
const TILT_UP = 0.35, TILT_FLAT = 1.4;                                 // leaning into the wind; lying on the grass
const GRASS_OUT = 0.55;                                                // it lands this share of its drift away from her

const ease = (u: number) => u * u * (3 - 2 * u);

/**
 * `handHeight`: how far her hand is above the grass, in px. `update(dt, can)` moves it on; with `can` false (she is
 * walking, going in, or the cart is still rolling into town) it is back in her hand and the wait starts again.
 */
export function createKite(seed: number, handHeight: number): { update(dt: number, can: boolean): void; pose(): KitePose } {
  const random = rng(seed);
  const rest = () => KITE_REST_MIN + random() * (KITE_REST_MAX - KITE_REST_MIN);
  const seconds = (s: Stage) => ({ held: rest(), climb: KITE_CLIMB, hang: KITE_HANG, fall: KITE_FALL, grass: KITE_ON_GRASS, gather: KITE_GATHER })[s];
  let stage: Stage = 'held', left = rest(), total = left, clock = 0;
  let top = 1;                                     // this try's height, as a share of KITE_HEIGHT

  const begin = (s: Stage) => { stage = s; total = left = seconds(s); if (s === 'climb') top = 0.6 + random() * 0.4; };

  return {
    update(dt, can) {
      if (!can) { if (stage !== 'held') begin('held'); return; }
      clock += dt;
      left -= dt;
      while (left <= 0) { const over = left; begin(NEXT[stage]); left += over; }
    },
    pose() {
      if (stage === 'held') return HELD;
      const u = 1 - left / total, up = KITE_HEIGHT * top, out = KITE_DRIFT * top;
      const sway = Math.sin(clock * SWAY_HZ * Math.PI * 2) * SWAY_PX;
      const landed = { dx: out * GRASS_OUT, dy: -handHeight, tilt: TILT_FLAT };
      switch (stage) {
        case 'climb': { const e = ease(u); return { dx: out * e + sway * e, dy: up * e, tilt: TILT_UP * e, aloft: true }; }
        case 'hang': return { dx: out + sway, dy: up + Math.sin(clock * SWAY_HZ * Math.PI) * 3, tilt: TILT_UP + sway / 60, aloft: true };
        case 'fall': {
          const e = u * u, flutter = Math.sin(u * FLUTTER_HZ * Math.PI * 2) * FLUTTER_PX * (1 - u);
          return { dx: out + (landed.dx - out) * e + flutter, dy: up + (landed.dy - up) * e, tilt: TILT_UP + (TILT_FLAT - TILT_UP) * e + flutter / 40, aloft: true };
        }
        case 'grass': return { ...landed, aloft: true };
        default: { const e = ease(u); return { dx: landed.dx * (1 - e), dy: landed.dy * (1 - e), tilt: TILT_FLAT * (1 - e), aloft: true }; }
      }
    },
  };
}
