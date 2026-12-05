/**
 * The small life that leaves the village first: butterflies drifting over
 * both scenes, and a cat on the street that walks the far edge of the road,
 * sits a while, and walks on. Always drawn in full colour; on later days there
 * are fewer, then none (`butterflyCount`, `catPresent` in state/rules.ts).
 */
import { W } from '../config';
import { rng } from '../rng';
import { assetDef } from '../art/manifest';
import type { Art } from '../art/loader';

export interface Wildlife { update(dt: number): void; draw(ctx: CanvasRenderingContext2D, art: Art): void }

/** Where butterflies may wander, in game pixels. Kept below the dialogue box. */
export interface Area { x0: number; y0: number; x1: number; y1: number }
const WHOLE_SCENE: Area = { x0: 40, y0: 170, x1: W - 40, y1: 700 };

const FLAP_MIN = 6, FLAP_MAX = 9;            // wing beats a second
const LOOP_MIN = 16, LOOP_MAX = 34;          // seconds for one slow loop
const FLUTTER_X = 22, FLUTTER_Y = 9;         // the small quick wobble on top

/** `count` butterflies on slow looping curves over `area`, each flapping between two frames. */
export function createButterflies(count: number, seed: number, area: Area = WHOLE_SCENE): Wildlife {
  const random = rng(seed);
  const between = (a: number, b: number) => a + random() * (b - a);
  const flies = Array.from({ length: count }, () => {
    const ax = between(110, 260), ay = between(45, 110);
    const cx = between(area.x0 + ax + FLUTTER_X, area.x1 - ax - FLUTTER_X);
    const cy = between(area.y0 + ay + FLUTTER_Y, area.y1 - ay - FLUTTER_Y);
    const loop = between(LOOP_MIN, LOOP_MAX);
    return {
      cx, cy, ax, ay,
      fx: 2 * Math.PI / loop, fy: 2 * Math.PI / (loop * between(0.45, 0.7)),   // unequal, so the curve is a looping figure
      px: between(0, 2 * Math.PI), py: between(0, 2 * Math.PI),
      wobble: between(1.6, 2.6), wp: between(0, 2 * Math.PI),
      flap: between(FLAP_MIN, FLAP_MAX), fp: random(),
    };
  });
  let t = 0;
  return {
    update(dt) { t += dt; },
    draw(ctx, art) {
      for (const b of flies) {
        const x = b.cx + b.ax * Math.sin(b.fx * t + b.px) + FLUTTER_X * Math.sin(b.wobble * t + b.wp);
        const y = b.cy + b.ay * Math.sin(b.fy * t + b.py) + FLUTTER_Y * Math.sin(b.wobble * 2.3 * t + b.wp);
        const id = `butterfly-${Math.floor(t * b.flap + b.fp) % 2}`, { w, h } = assetDef(id);
        ctx.drawImage(art.get(id), x - w / 2, y - h / 2, w, h);
      }
    },
  };
}

// The cat's lane: the far edge of the road, behind the queue's heads, right of the cart.
const CAT_Y = 335;                           // its feet
const CAT_SPEED = 55, CAT_FPS = 5;
const CAT_ENTER_X = W + 60, CAT_EXIT_X = -60;
const SIT_X_MIN = 600, SIT_X_MAX = 1250, SIT_MIN = 6, SIT_MAX = 12;
const AWAY_MIN = 8, AWAY_MAX = 16;           // off screen between visits

type CatState = { kind: 'walk'; sitAt: number | null } | { kind: 'sit'; left: number } | { kind: 'away'; left: number };

/** The street cat, if `present`: walks in from the right along the road's far edge, sits 6 to 12 s, walks off left, comes back later. */
export function createCat(present: boolean): Wildlife {
  if (!present) return { update() {}, draw() {} };
  const between = (a: number, b: number) => a + Math.random() * (b - a);
  // It is already strolling somewhere on the road when the scene opens.
  let x = between(SIT_X_MIN + 100, W - 60), walkT = 0;
  let state: CatState = { kind: 'walk', sitAt: Math.random() < 0.6 ? between(SIT_X_MIN, Math.min(SIT_X_MAX, x)) : null };
  return {
    update(dt) {
      if (state.kind === 'walk') {
        x -= CAT_SPEED * dt; walkT += dt;
        if (state.sitAt !== null && x <= state.sitAt) { x = state.sitAt; state = { kind: 'sit', left: between(SIT_MIN, SIT_MAX) }; }
        else if (x <= CAT_EXIT_X) state = { kind: 'away', left: between(AWAY_MIN, AWAY_MAX) };
      } else if ((state.left -= dt) <= 0) {
        if (state.kind === 'sit') state = { kind: 'walk', sitAt: null };
        else { x = CAT_ENTER_X; state = { kind: 'walk', sitAt: between(SIT_X_MIN, SIT_X_MAX) }; }
      }
    },
    draw(ctx, art) {
      if (state.kind === 'away') return;
      const id = state.kind === 'sit' ? 'cat-sit' : `cat-walk-${Math.floor(walkT * CAT_FPS) % 2}`, { w, h } = assetDef(id);
      ctx.drawImage(art.get(id), x - w / 2, CAT_Y - h, w, h);
    },
  };
}
