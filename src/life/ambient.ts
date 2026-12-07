/**
 * What moves over the meadow besides its people: birds crossing in ones and twos, petals on the wind, rings on the
 * pond, and a cat that wanders, sits a while and wanders on, keeping out of the grey as the bees and butterflies do. All of it is
 * drawn in code except the cat. How much there is follows `life` (1 in the
 * full town, 0 in the grey one): fewer birds and petals as the colour goes,
 * dry leaves in their place.
 */
import { W, H } from '../config';
import { rng } from '../rng';
import { assetDef } from '../art/manifest';
import type { Art } from '../art/loader';
import type { TownMap } from '../world/towns';
import { findPath } from '../world/path';
import { blocked } from '../world/movement';

type Point = { x: number; y: number };
type Circle = Point & { r: number };

// Birds: a few cross together, then the sky is empty a while. Their shadows cross the grass below them.
const BIRD_GAP_MIN = 7, BIRD_GAP_MAX = 16, BIRD_SPEED = 170, BIRD_FLAP = 11, BIRD_WING = 7, BIRD_SHADOW_DROP = 130, BIRD = '#2f3340';
// Petals on the wind while there are flowers; dry leaves as the town empties.
const PETALS = 16, LEAVES = 7, DRIFT_X_MIN = 16, DRIFT_X_MAX = 34, DRIFT_Y_MIN = 6, DRIFT_Y_MAX = 15;
const PETAL_COLOURS = ['#f6f2e6', '#f29bb6', '#f2c933', '#e0453a', '#b79ae6'], LEAF_COLOURS = ['#9a7440', '#7d6a45', '#a88c52'];
// Rings on the pond, while its water is clear.
const RING_GAP_MIN = 1.6, RING_GAP_MAX = 4.5, RING_SECONDS = 2.2, RING_REACH = 46, RING_MAX = 15;
// The cat: the size of the street's against the people there, at the meadow's scale.
const CAT_HIT_W = 46, CAT_HIT_H = 42;   // a little more than the cat itself, so a finger finds it
const CAT_SCALE = 0.43, CAT_SPEED = 44, CAT_FPS = 6, CAT_SIT_MIN = 4, CAT_SIT_MAX = 10, CAT_TRIES = 8, CAT_ROUTE_STEP = 8;

export interface Ambient {
  /** `life`: 1 in the full town, 0 in the grey one. */
  update(dt: number, life: number): void;
  /** On the ground, under everyone: birds' shadows and the pond's rings (`pondClear`: its water is not yet murky). */
  drawUnder(ctx: CanvasRenderingContext2D, pondClear: boolean): void;
  /** The cat, to be sorted among everyone by where its feet are; null when it is not about. */
  cat(): { y: number; draw(ctx: CanvasRenderingContext2D, art: Art): void } | null;
  /** Over everything: the birds and whatever is on the wind. */
  drawOver(ctx: CanvasRenderingContext2D): void;
  /** Where the cat is, for tests. */
  catAt(): Point | null;
  /** Whether a press at (x, y) lands on the cat. */
  catHit(x: number, y: number): boolean;
}

/** `avoid`: the grey the cat keeps out of, read every frame (as the butterflies' is). */
export function createAmbient(seed: number, map: TownMap, withCat: boolean, avoid: () => Circle[] = () => []): Ambient {
  const inGrey = (p: Point, circles = avoid()) => circles.some(c => Math.hypot(p.x - c.x, p.y - c.y) < c.r);
  const random = rng(seed);
  const between = (a: number, b: number) => a + random() * (b - a);
  let t = 0, life = 1;

  let birds: { x: number; y: number; dir: 1 | -1; phase: number; wave: number }[] = [], nextBirds = between(2, 6);

  const mote = (k: number) => ({
    x: between(0, W), y: between(0, H), vx: between(DRIFT_X_MIN, DRIFT_X_MAX), vy: between(DRIFT_Y_MIN, DRIFT_Y_MAX),
    sway: between(1.2, 2.6), phase: between(0, 6.28), colour: k,
  });
  const petals = Array.from({ length: PETALS }, (_, i) => mote(i % PETAL_COLOURS.length));
  const leaves = Array.from({ length: LEAVES }, (_, i) => mote(i % LEAF_COLOURS.length));

  let rings: { x: number; y: number; t: number }[] = [], nextRing = between(RING_GAP_MIN, RING_GAP_MAX);

  // The cat starts somewhere it can stand, out of the grey, sitting.
  const open = (): Point | null => {
    const [x0, y0, x1, y1] = map.walkBounds, circles = avoid();
    for (let i = 0; i < CAT_TRIES * 4; i++) { const p = { x: Math.round(between(x0 + 30, x1 - 30)), y: Math.round(between(y0 + 60, y1 - 20)) }; if (!blocked(p.x, p.y, map) && !inGrey(p, circles)) return p; }
    return null;
  };
  // A way to `to` that never crosses the grey (tested every few px), or none.
  const clearRoute = (from: Point, to: Point): Point[] => {
    const route = findPath(from, to, map), circles = avoid();
    let a = from;
    for (const b of route) {
      const n = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / CAT_ROUTE_STEP));
      for (let k = 1; k <= n; k++) if (inGrey({ x: a.x + (b.x - a.x) * k / n, y: a.y + (b.y - a.y) * k / n }, circles)) return [];
      a = b;
    }
    return route;
  };
  const home = withCat ? open() : null;
  const cat = home && { x: home.x, y: home.y, route: [] as Point[], sit: between(1, CAT_SIT_MAX), walkT: 0, facing: 1 as 1 | -1 };

  const updateCat = (dt: number) => {
    if (!cat) return;
    const greyHere = inGrey(cat);
    if (!cat.route.length) {
      if ((cat.sit -= dt) > 0 && !greyHere) return;                       // the grey reaching where it sits gets it up at once
      for (let i = 0; i < CAT_TRIES && !cat.route.length; i++) {
        const to = open();
        // Out of the grey it never walks through any; caught in it, it takes the way out it is given.
        if (to) cat.route = greyHere ? findPath(cat, to, map) : clearRoute(cat, to);
      }
      cat.sit = between(CAT_SIT_MIN, CAT_SIT_MAX);
      return;
    }
    const next = cat.route[0], dx = next.x - cat.x, dy = next.y - cat.y, d = Math.hypot(dx, dy), go = CAT_SPEED * dt;
    if (d <= go) { cat.x = next.x; cat.y = next.y; cat.route.shift(); }
    else {
      const x = cat.x + dx / d * go, y = cat.y + dy / d * go;
      if (blocked(x, y, map) || (!greyHere && inGrey({ x, y }))) { cat.route = []; return; }   // never into anything solid, nor into new grey: it stops and thinks again
      cat.x = x; cat.y = y;
    }
    if (Math.abs(dx) > 0.5) cat.facing = dx < 0 ? -1 : 1;
    cat.walkT += dt;
  };

  return {
    update(dt, now) {
      t += dt; life = Math.min(1, Math.max(0, now));
      for (const b of birds) b.x += b.dir * BIRD_SPEED * dt;
      birds = birds.filter(b => b.x > -80 && b.x < W + 80);
      if (!birds.length && (nextBirds -= dt) <= 0) {
        nextBirds = between(BIRD_GAP_MIN, BIRD_GAP_MAX) / Math.max(0.25, life);
        const n = life <= 0.05 ? 0 : 1 + Math.floor(random() * 3 * life + 0.4), dir: 1 | -1 = random() < 0.5 ? 1 : -1, y = between(40, 300);
        birds = Array.from({ length: n }, (_, i) => ({ x: (dir > 0 ? -40 : W + 40) - dir * i * 34, y: y + (i % 2 ? 16 : 0) + i * 5, dir, phase: random() * 6.28, wave: between(0.8, 1.5) }));
      }
      for (const m of [...petals, ...leaves]) {
        m.x += m.vx * dt; m.y += m.vy * dt;
        if (m.x > W + 10) { m.x = -10; m.y = between(0, H); }
        if (m.y > H + 10) { m.y = -10; m.x = between(0, W); }
      }
      for (const r of rings) r.t += dt;
      rings = rings.filter(r => r.t < RING_SECONDS);
      if ((nextRing -= dt) <= 0) {
        nextRing = between(RING_GAP_MIN, RING_GAP_MAX);
        rings.push({ x: map.frog.x + between(-RING_REACH, RING_REACH), y: map.frog.y + between(-RING_REACH, RING_REACH) * 0.5, t: 0 });
      }
      updateCat(dt);
    },

    drawUnder(ctx, pondClear) {
      ctx.save();
      ctx.fillStyle = 'rgba(0, 0, 0, 0.12)';
      for (const b of birds) { ctx.beginPath(); ctx.ellipse(b.x, b.y + BIRD_SHADOW_DROP, 6, 2.5, 0, 0, Math.PI * 2); ctx.fill(); }
      if (pondClear) {
        ctx.lineWidth = 1.5;
        for (const r of rings) {
          const u = r.t / RING_SECONDS;
          ctx.strokeStyle = `rgba(255, 255, 255, ${(0.55 * (1 - u)).toFixed(3)})`;
          ctx.beginPath(); ctx.ellipse(r.x, r.y, 2 + u * RING_MAX, (2 + u * RING_MAX) * 0.45, 0, 0, Math.PI * 2); ctx.stroke();
        }
      }
      ctx.restore();
    },

    cat() {
      if (!cat) return null;
      return {
        y: cat.y,
        draw(ctx, art) {
          const moving = cat.route.length > 0, id = moving ? `cat-b-walk-${Math.floor(cat.walkT * CAT_FPS) % 2}` : 'cat-b-sit';
          const def = assetDef(id), w = def.w * CAT_SCALE, h = def.h * CAT_SCALE;
          const img = cat.facing < 0 && !art.isPlaceholder(id) ? art.mirrored(id) : art.get(id);   // the art faces right
          ctx.fillStyle = 'rgba(0,0,0,0.18)';
          ctx.beginPath(); ctx.ellipse(cat.x, cat.y, w * 0.4, 4, 0, 0, Math.PI * 2); ctx.fill();
          ctx.drawImage(img, cat.x - w / 2, cat.y - h + 2, w, h);
        },
      };
    },

    drawOver(ctx) {
      ctx.save();
      const drift = (list: typeof petals, share: number, colours: string[]) => {
        const n = Math.round(list.length * share);
        for (let i = 0; i < n; i++) {
          const m = list[i], x = m.x + Math.sin(t * m.sway + m.phase) * 9, y = m.y + Math.cos(t * m.sway * 0.7 + m.phase) * 4;
          ctx.save();
          ctx.translate(x, y); ctx.rotate(t * m.sway + m.phase);
          ctx.fillStyle = colours[m.colour];
          ctx.fillRect(-2, -1, 4, 2); ctx.fillRect(-1, -2, 2, 4);
          ctx.restore();
        }
      };
      drift(petals, life, PETAL_COLOURS);
      drift(leaves, 1 - life, LEAF_COLOURS);
      ctx.strokeStyle = BIRD; ctx.lineWidth = 2; ctx.lineCap = 'round';
      for (const b of birds) {
        const y = b.y + Math.sin(t * b.wave + b.phase) * 6, lift = Math.sin(t * BIRD_FLAP + b.phase) * BIRD_WING * 0.7;
        ctx.beginPath(); ctx.moveTo(b.x - BIRD_WING, y - lift); ctx.lineTo(b.x, y); ctx.lineTo(b.x + BIRD_WING, y - lift); ctx.stroke();
      }
      ctx.restore();
    },

    catAt() { return cat ? { x: cat.x, y: cat.y } : null; },
    catHit(x, y) { return !!cat && Math.abs(x - cat.x) <= CAT_HIT_W / 2 && y <= cat.y + 6 && y >= cat.y - CAT_HIT_H; },
  };
}
