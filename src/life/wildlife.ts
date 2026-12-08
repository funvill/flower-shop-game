/**
 * The small life that leaves the village first: butterflies drifting over
 * both scenes, and cats on the street along the far edge of the road: two
 * that chase and tumble and take turns, or one that walks, sits a while, and
 * walks on. Always drawn in full colour. On the street there are fewer each
 * day, then none (`butterflyCount`, `catCount` in state/rules.ts); in the
 * meadow each butterfly is the colour of one kind of flower and leaves when
 * the last of that kind is picked.
 */
import { W, STREET_CAT_SCALE } from '../config';
import { rng } from '../rng';
import { CAT_NAMES } from '../content/names';
import { assetDef, BUTTERFLY_COLOURS } from '../art/manifest';
import type { Art } from '../art/loader';

export interface Wildlife {
  update(dt: number): void; draw(ctx: CanvasRenderingContext2D, art: Art): void;
  /** Whether a press at (x, y) lands on one of them (the cats only). */
  hit?(x: number, y: number): boolean;
  /** The name of the one at (x, y), shown beside the pointer (the cats only). */
  name?(x: number, y: number): string | null;
}

/** Where butterflies may wander, in game pixels. Kept below the dialogue box. */
export interface Area { x0: number; y0: number; x1: number; y1: number }
const WHOLE_SCENE: Area = { x0: 40, y0: 170, x1: W - 40, y1: 700 };

const FLAP_MIN = 6, FLAP_MAX = 9;            // wing beats a second
const LOOP_MIN = 16, LOOP_MAX = 34;          // seconds for one slow loop
const FLUTTER_X = 22, FLUTTER_Y = 9;         // the small quick wobble on top

/** Circles butterflies keep out of (the meadow passes one per picked flower). */
export type Avoid = () => { x: number; y: number; r: number }[];

/** Butterflies of a kind: each one's flower type (0..5), and whether that kind is still standing (read every frame). */
export interface Kinds { types: number[]; left(type: number): boolean }

/** A butterfly of each flower type is tinted that flower's colour: daisy, poppy, cornflower, buttercup, tulip, iris. */
export const BUTTERFLY_TINTS = ['#f6f2e6', '#e0453a', '#4f7fe0', '#f2c933', '#f08cb4', '#8a5ad0'];

/**
 * `count` butterflies on slow looping curves over `area`, each flapping between two frames.
 * With `avoid`, they wander instead and keep out of its circles: see `createSteeringButterflies`;
 * with `kinds` as well, butterfly i is of flower type `kinds.types[i]` and rises and leaves once its kind is gone.
 */
export function createButterflies(count: number, seed: number, area: Area = WHOLE_SCENE, avoid?: Avoid, kinds?: Kinds): Wildlife {
  if (avoid) return createSteeringButterflies(count, seed, area, avoid, kinds);
  const random = rng(seed);
  const between = (a: number, b: number) => a + random() * (b - a);
  const flies = Array.from({ length: count }, (_, i) => {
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
      colour: i % BUTTERFLY_COLOURS,                              // each a different colour, as far as the colours go
    };
  });
  let t = 0;
  return {
    update(dt) { t += dt; },
    draw(ctx, art) {
      for (const b of flies) {
        const x = b.cx + b.ax * Math.sin(b.fx * t + b.px) + FLUTTER_X * Math.sin(b.wobble * t + b.wp);
        const y = b.cy + b.ay * Math.sin(b.fy * t + b.py) + FLUTTER_Y * Math.sin(b.wobble * 2.3 * t + b.wp);
        const frame = Math.floor(t * b.flap + b.fp) % 2, id = b.colour ? `butterfly-c${b.colour}-${frame}` : `butterfly-${frame}`, { w, h } = assetDef(id);
        ctx.drawImage(art.get(id), x - w / 2, y - h / 2, w, h);
      }
    },
  };
}

// Butterflies that keep to the colour: each wanders towards a spot of open (unavoided) ground, curving as it turns.
const STEER_SPEED_MIN = 45, STEER_SPEED_MAX = 70;   // px a second
const TURN = 2.4, TURN_INSIDE = 5;                  // radians a second; faster when it has strayed into a circle
const DEEP = 30;                                    // px inside a circle past which pushing gives way to heading straight out
const KEEP_OFF = 60, PUSH = 4;                      // px outside a circle (or inside the area's edge) where it starts to be pushed away, and how hard
const CLEAR = 16;                                   // px kept between a butterfly and a circle's edge
const ARRIVED = 30, TARGET_TRIES = 80;              // a target this close is reached; tries for a new one
const RETARGET_MIN = 7, RETARGET_MAX = 14;          // seconds before it changes its mind anyway (never circles one spot for ever)
const WANDER = 1.1, STEER_FLUTTER_X = 7, STEER_FLUTTER_Y = 4;
const OFF_EDGE = 60;                                // px past the side of the screen where a leaving butterfly is gone
const SCAN_STEP = 40;                               // px between the points of the last-resort search for open ground
const SEARCH_GAP = 1;                               // s: one that has reached its spot looks for the next no more often than this
const RISE_SPEED = 85;                              // px a second: once the last of its kind is picked, a butterfly rises and leaves

/**
 * `count` butterflies over `area` that stay out of the circles `avoid` returns (read every frame).
 * One inside a circle, or heading into one, turns out of it; each picks its next spot on open
 * ground, so as the circles spread they gather over what is left; with nowhere left, they fly off the nearer side.
 */
function createSteeringButterflies(count: number, seed: number, area: Area, avoid: Avoid, kinds?: Kinds): Wildlife {
  const random = rng(seed);
  const between = (a: number, b: number) => a + random() * (b - a);
  const inside = (x: number, y: number, circles: ReturnType<Avoid>, pad = CLEAR) => circles.some(c => Math.hypot(x - c.x, y - c.y) < c.r + pad);
  /** Whether the straight line from a to b keeps out of every circle. */
  const clearLine = (a: { x: number; y: number }, b: { x: number; y: number }, circles: ReturnType<Avoid>) => {
    const n = Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / 20);
    for (let i = 1; i <= n; i++) if (inside(a.x + (b.x - a.x) * i / n, a.y + (b.y - a.y) * i / n, circles)) return false;
    return true;
  };
  /** A spot of open ground in the area, one it can fly straight to from `from` if there is one; null only when there is no open ground at all. */
  const openSpot = (circles: ReturnType<Avoid>, from?: { x: number; y: number }) => {
    let fallback: { x: number; y: number } | null = null;
    for (let i = 0; i < TARGET_TRIES; i++) {
      const p = { x: between(area.x0, area.x1), y: between(area.y0, area.y1) };
      if (inside(p.x, p.y, circles)) continue;
      if (!from || clearLine(from, p, circles)) return p;
      fallback ??= p;
    }
    if (fallback) return fallback;
    // Random tries can miss a small patch: before it gives up and leaves, a sweep of the whole area, edges included.
    const nx = Math.ceil((area.x1 - area.x0) / SCAN_STEP), ny = Math.ceil((area.y1 - area.y0) / SCAN_STEP);
    for (let i = 0; i <= nx; i++) for (let j = 0; j <= ny; j++) {
      const p = { x: area.x0 + (area.x1 - area.x0) * i / nx, y: area.y0 + (area.y1 - area.y0) * j / ny };
      if (inside(p.x, p.y, circles)) continue;
      if (!from || clearLine(from, p, circles)) return p;
      fallback ??= p;
    }
    return fallback;
  };

  const startCircles = avoid();
  const flies = Array.from({ length: count }, (_, i) => {
    const at = openSpot(startCircles);
    return {
      type: kinds?.types[i] ?? null, rising: false, searched: 0,
      x: at ? at.x : -OFF_EDGE, y: at ? at.y : area.y0, gone: !at,   // with no colour left when the morning opens, it is already away
      heading: between(0, 2 * Math.PI), speed: between(STEER_SPEED_MIN, STEER_SPEED_MAX),
      target: openSpot(startCircles), retarget: between(RETARGET_MIN, RETARGET_MAX), leaving: false,
      wp: between(0, 2 * Math.PI), wf: between(0.5, 0.9),
      flap: between(FLAP_MIN, FLAP_MAX), fp: random(),
    };
  });
  let t = 0;
  return {
    update(dt) {
      if (dt <= 0) return;
      t += dt;
      const circles = avoid();
      for (const b of flies) {
        if (b.gone) continue;
        b.retarget -= dt; b.searched += dt;
        if (!b.rising && b.type !== null && kinds && !kinds.left(b.type)) { b.rising = true; b.leaving = true; b.speed = RISE_SPEED; }
        // A new spot when it has none, its spot has gone grey, it has changed its mind, or it has arrived and not just
        // looked (where the only colour left is a sliver, the search keeps finding the spot it is already on).
        const arrived = !!b.target && Math.hypot(b.target.x - b.x, b.target.y - b.y) < ARRIVED && b.searched >= SEARCH_GAP;
        if (!b.leaving && (!b.target || b.retarget <= 0 || inside(b.target.x, b.target.y, circles) || arrived)) {
          b.target = openSpot(circles, b);
          b.retarget = between(RETARGET_MIN, RETARGET_MAX); b.searched = 0;
          if (!b.target) b.leaving = true;
        }
        const goal = b.rising ? { x: b.x, y: -2 * OFF_EDGE } : b.leaving ? { x: b.x < W / 2 ? -2 * OFF_EDGE : W + 2 * OFF_EDGE, y: b.y } : b.target!;
        // Towards the goal; out on the colour, also pushed off every circle and area edge it is near (harder the nearer), with a lazy wander.
        const gd = Math.hypot(goal.x - b.x, goal.y - b.y) || 1;
        let vx = (goal.x - b.x) / gd, vy = (goal.y - b.y) / gd, pushed = 0, turn = TURN;
        if (inside(b.x, b.y, circles, -DEEP)) turn = TURN_INSIDE;   // well into the grey: straight for its spot of colour, turning hard
        else if (!b.leaving) {
          for (const c of circles) {
            const d = Math.hypot(b.x - c.x, b.y - c.y) || 1, near = (c.r + CLEAR + KEEP_OFF - d) / KEEP_OFF;
            if (near <= 0) continue;
            const k = PUSH * near * near;
            vx += (b.x - c.x) / d * k; vy += (b.y - c.y) / d * k; pushed += k;
          }
          const edge = (gap: number) => (gap < KEEP_OFF ? PUSH * ((KEEP_OFF - gap) / KEEP_OFF) ** 2 : 0);
          vx += edge(b.x - area.x0) - edge(area.x1 - b.x); vy += edge(b.y - area.y0) - edge(area.y1 - b.y);
        }
        let want = Math.atan2(vy, vx);
        if (!b.leaving && pushed === 0) want += Math.sin(t * b.wf + b.wp) * WANDER;
        const diff = Math.atan2(Math.sin(want - b.heading), Math.cos(want - b.heading));
        b.heading += Math.max(-turn * dt, Math.min(turn * dt, diff));
        b.x += Math.cos(b.heading) * b.speed * dt;
        b.y += Math.sin(b.heading) * b.speed * dt;
        if (b.leaving && (b.x < -OFF_EDGE || b.x > W + OFF_EDGE || b.y < -OFF_EDGE)) b.gone = true;
      }
    },
    draw(ctx, art) {
      for (const b of flies) {
        if (b.gone) continue;
        const x = b.x + STEER_FLUTTER_X * Math.sin(2.1 * t + b.wp), y = b.y + STEER_FLUTTER_Y * Math.sin(4.8 * t + b.wp);
        const id = `butterfly-${Math.floor(t * b.flap + b.fp) % 2}`, { w, h } = assetDef(id);
        ctx.drawImage(b.type === null ? art.get(id) : art.tinted(id, BUTTERFLY_TINTS[b.type]), x - w / 2, y - h / 2, w, h);
      }
    },
  };
}

// The cats' lane: the far edge of the road, behind the queue's heads, right of the cart.
const CAT_Y = 335;                           // their feet
const CAT_SPEED = 55, CAT_FPS = 5;
const CAT_ENTER_X = W + 60, CAT_EXIT_X = -60;
const SIT_X_MIN = 600, SIT_X_MAX = 1250, SIT_MIN = 6, SIT_MAX = 12;
const AWAY_MIN = 8, AWAY_MAX = 16;           // off screen between visits

// Two cats at play: one runs, the other gives chase a beat later and catches up; they tumble, sit, and swap.
const PLAY_X_MIN = 640, PLAY_X_MAX = 1300;   // clear of the cart and her, and of the screen's edges
const RUN_SPEED = 80, CHASE_SPEED = 125, RUN_FPS = 9;
const DELAY_MIN = 0.7, DELAY_MAX = 1.8;       // how long the chaser watches before it gives chase
const CATCH_GAP = 30, APART = 76;            // they tumble when this close, and roll this far apart
const MIN_RUN = 260;                         // the room a runner wants ahead of it
const TUMBLE_SECONDS = 0.6, TUMBLE_HOP = 18, REST_MIN = 1, REST_MAX = 2;

type CatState = { kind: 'walk'; sitAt: number | null } | { kind: 'sit'; left: number } | { kind: 'away'; left: number };
type Facing = 1 | -1;

const between = (a: number, b: number) => a + Math.random() * (b - a);

/** Draws a cat sprite with its feet at (x, CAT_Y - lift). The art faces right; a placeholder is never flipped (no backwards label). */
function drawCat(ctx: CanvasRenderingContext2D, art: Art, id: string, x: number, facing: Facing, lift = 0): void {
  const def = assetDef(id), w = def.w * STREET_CAT_SCALE, h = def.h * STREET_CAT_SCALE;
  const img = facing < 0 && !art.isPlaceholder(id) ? art.mirrored(id) : art.get(id);
  ctx.drawImage(img, x - w / 2, CAT_Y - h - lift, w, h);
}

/** Whether (x, y) is on a cat whose feet are at `catX` on the road. */
const onCat = (catX: number, x: number, y: number) => Math.abs(x - catX) <= CAT_HIT_W / 2 && y <= CAT_Y + 6 && y >= CAT_Y - CAT_HIT_H;
const CAT_HIT_W = 96, CAT_HIT_H = 90;

/** The street's cats: none, one that strolls and sits (`count` 1), or two that play (`count` 2). */
export function createCats(count: number): Wildlife {
  if (count <= 0) return { update() {}, draw() {} };
  return count === 1 ? createStrollingCat() : createPlayingCats();
}

/** The single cat: walks in from the right along the road's far edge, sits 6 to 12 s, walks off left, comes back later. */
function createStrollingCat(): Wildlife {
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
      drawCat(ctx, art, state.kind === 'sit' ? 'cat-sit' : `cat-walk-${Math.floor(walkT * CAT_FPS) % 2}`, x, -1);
    },
    hit(px, py) { return state.kind !== 'away' && onCat(x, px, py); },
    name(px, py) { return state.kind !== 'away' && onCat(x, px, py) ? CAT_NAMES.cat : null; },
  };
}

type Play =
  | { kind: 'chase'; t: number; delay: number; ahead: boolean }   // t: seconds since the runner set off; ahead: it has pulled clear
  | { kind: 'tumble'; t: number; mid: number; low: number; from: [number, number] } // low: the cat that rolls to the left; from: where low and high started
  | { kind: 'rest'; left: number };

/** Two cats taking turns: the runner sets off, the chaser follows, they close, tumble, sit a second or two, and the other one runs. */
function createPlayingCats(): Wildlife {
  const cats = [0, 1].map(() => ({ x: 0, facing: 1 as Facing, runT: 0 }));
  let runner = Math.random() < 0.5 ? 0 : 1, dir: Facing = 1;
  let play: Play = { kind: 'chase', t: 0, delay: 0, ahead: true };   // already mid-chase when the scene opens
  const clamp = (x: number) => Math.min(PLAY_X_MAX, Math.max(PLAY_X_MIN, x));
  /** The chaser sets off once it has watched a moment and the runner is clear ahead (a runner doubling back must pass it first). */
  const chasing = (p: Play & { kind: 'chase' }) => p.ahead && p.t >= p.delay;

  /** The runner heads away from the other cat, unless the lane runs out that way first; then it doubles back past. */
  const setOff = (from: number, away: Facing) => {
    const room = away > 0 ? PLAY_X_MAX - from : from - PLAY_X_MIN;
    dir = room >= MIN_RUN ? away : (-away as Facing);
    for (const c of cats) c.facing = dir;
  };
  {
    const start = between(PLAY_X_MIN + MIN_RUN, PLAY_X_MAX - MIN_RUN);
    setOff(start, Math.random() < 0.5 ? 1 : -1);
    cats[runner].x = start;
    cats[1 - runner].x = clamp(start - dir * APART * 1.5);
  }

  return {
    update(dt) {
      const r = cats[runner], c = cats[1 - runner];
      if (play.kind === 'chase') {
        play.t += dt;
        r.x = clamp(r.x + dir * RUN_SPEED * dt); r.runT += dt;
        const gap = (r.x - c.x) * dir;
        if (gap > 2 * CATCH_GAP) play.ahead = true;
        if (chasing(play)) { c.x = clamp(c.x + dir * CHASE_SPEED * dt); c.runT += dt; }
        if (chasing(play) && (r.x - c.x) * dir <= CATCH_GAP) {
          const low = r.x < c.x ? runner : 1 - runner;
          play = { kind: 'tumble', t: 0, mid: clamp((r.x + c.x) / 2), low, from: [cats[low].x, cats[1 - low].x] };
        }
      } else if (play.kind === 'tumble') {
        play.t = Math.min(TUMBLE_SECONDS, play.t + dt);
        const k = play.t / TUMBLE_SECONDS, lo = cats[play.low], hi = cats[1 - play.low];
        // Each eases from where it was to its side of the tumble, so neither jumps.
        lo.x = play.from[0] + (play.mid - APART / 2 - play.from[0]) * k; hi.x = play.from[1] + (play.mid + APART / 2 - play.from[1]) * k;
        if (k >= 0.5) { lo.facing = 1; hi.facing = -1; }   // halfway through they turn to face each other
        if (play.t >= TUMBLE_SECONDS) play = { kind: 'rest', left: between(REST_MIN, REST_MAX) };
      } else if ((play.left -= dt) <= 0) {
        runner = 1 - runner;                                  // the one that was chased gives chase
        const r = cats[runner], c = cats[1 - runner];
        setOff(r.x, r.x >= c.x ? 1 : -1);
        play = { kind: 'chase', t: 0, delay: between(DELAY_MIN, DELAY_MAX), ahead: false };
      }
    },
    draw(ctx, art) {
      cats.forEach((cat, i) => {
        const kind = i ? 'cat-b' : 'cat';                     // two cats, two coats: ginger, and black and white
        if (play.kind === 'rest') return drawCat(ctx, art, `${kind}-sit`, cat.x, cat.facing);
        const moving = play.kind === 'tumble' || i === runner || chasing(play);
        const lift = play.kind === 'tumble' ? Math.sin(Math.PI * play.t / TUMBLE_SECONDS) * TUMBLE_HOP : 0;
        const id = moving ? `${kind}-walk-${Math.floor(cat.runT * RUN_FPS) % 2}` : `${kind}-sit`;
        drawCat(ctx, art, id, cat.x, cat.facing, lift);
      });
    },
    hit(px, py) { return cats.some(cat => onCat(cat.x, px, py)); },
    name(px, py) { const i = cats.findIndex(cat => onCat(cat.x, px, py)); return i < 0 ? null : CAT_NAMES[i ? 'cat-b' : 'cat']; },
  };
}
