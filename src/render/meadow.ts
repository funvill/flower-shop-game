/**
 * How a town's meadow is drawn, shared by the mornings (src/scenes/meadow.ts)
 * and by the leaving shot (src/scenes/leaving.ts): the
 * ground with its decay, Lucy's patch and a hole where each picked flower
 * stood; the grave and the window box; the cart with its gifts; her; and the
 * eight, each with whatever stands in front of them redrawn over them.
 */
import { W, H, KEEP_FAR, KEEP_NEAR, LUCY_FLOWER, ARRIVAL_TRAVEL, ARRIVAL_PARKED, ARRIVAL_UNFOLD, ARRIVAL_TOTAL } from '../config';
import type { GameState, Flower } from '../state/game';
import { appleTreeStage, bloomed, frogOut, isRunDown, runDownNights, treeStage } from '../state/rules';
import type { TownMap } from '../world/towns';
import { cartRoad, cartRolling, pusherAt } from '../world/farewell';
import { CART_W, SELLER_H } from '../world/placement';
import { imageSize, type Art } from '../art/loader';
import { decayId, HOLES, POND_STAGES, type RoofKind } from '../art/manifest';
import { CART, SHELF, SHELF_FLOWER_H } from '../world/street';
import { assetDef } from '../art/manifest';
import { drawFaded, drawSpriteFaded, fadePixels, greyAt, GRID, maskCache, patchReach, type Keep, type Patch } from './fade';
import { drawFrog } from '../life/frog';
import { drawCartGifts, drawGift } from './gifts';
import { rng } from '../rng';
import { SCRIPT, type PersonId } from '../story/script';

export type Point = { x: number; y: number };
export type Dir = 'front' | 'back' | 'left' | 'right';
type Rect = { x: number; y: number; w: number; h: number };
/** Something to draw at depth `y` (feet): the scenes sort these so nearer things cover farther ones. */
export type Item = { y: number; draw: () => void };

export const WALK_FPS = 7;
// The eight walk on four beats: standing, a step, standing, the other step.
const VILLAGER_WALK_FPS = 6, WALK_LOOP = [0, 1, 0, 2];
const BOB = 3, SHADOW_RX = 26, SHADOW_RY = 8;
const SELLER_WALK_FPS = 8, SELLER_STEPS = [0, null, 1, null];
// The eight are drawn at her scale (250 high at the cart, SELLER_H here), so the child stays shorter; their treasured thing beside them.
const PERSON_SCALE = SELLER_H / assetDef('seller-empty-front').h, TREASURE_PX = 22, TREASURE_HEIGHT = 0.42;
const CART_SCALE = CART_W / assetDef('cart-open').w;   // the meadow's cart against the street's: its gifts are drawn the same, smaller
// A hole of turned earth where a picked flower stood; it never fills in. One of the `hole-N` pictures once they are
// made (assets/pack 09-holes); until then drawn in code, each a little different: its size, its tilt, the earth
// thrown up round it, and now and then a broken stem or a dropped leaf.
const HOLE_RX = 15, HOLE_RY = 6, HOLE_CLODS = 5;
const HOLE: [number, number, number] = [74, 58, 44], CLOD: [number, number, number] = [110, 89, 68], STEM: [number, number, number] = [93, 122, 58], LEAF: [number, number, number] = [122, 154, 72];
// A decay spot's picture is mirrored on every other spot, and run-down ground is a little bigger or smaller, so the same
// weed is never twice the same.
const GROUND_SIZES = [1, 0.85, 1.08, 0.92, 1.15, 0.8];

export const scaledTo = (img: CanvasImageSource, h: number) => { const s = imageSize(img); return { w: s.w * h / s.h, h }; };

export function facing(dx: number, dy: number, was: Dir): Dir {
  if (!dx && !dy) return was;
  return Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 'left' : 'right') : (dy < 0 ? 'back' : 'front');
}

/** How grey the ground is at (x, y): the same sum the fade mask makes, the flowers still standing holding it back. */
export function groundFadeAt(x: number, y: number, amount: number, patches: Patch[], keeps: Keep[] = []): number {
  return greyAt(x, y, amount, patches, keeps);
}

/** Point `distance` along a polyline. */
export function along(points: Point[], distance: number): { at: Point; dx: number; dy: number } {
  let left = distance;
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1], b = points[i], len = Math.hypot(b.x - a.x, b.y - a.y);
    if (left <= len || i === points.length - 1) {
      const u = len ? Math.min(1, left / len) : 1;
      return { at: { x: a.x + (b.x - a.x) * u, y: a.y + (b.y - a.y) * u }, dx: b.x - a.x, dy: b.y - a.y };
    }
    left -= len;
  }
  return { at: points[0], dx: 0, dy: 0 };
}

const arrivalOf = new Map<TownMap, { points: Point[]; length: number }>();
/** The cart's road in for a town, from wholly below the edge, and its length. */
export function arrivalRoute(m: TownMap): { points: Point[]; length: number } {
  let route = arrivalOf.get(m);
  if (!route) {
    const points = cartRoad(m);
    route = { points, length: points.slice(1).reduce((sum, p, i) => sum + Math.hypot(p.x - points[i].x, p.y - points[i].y), 0) };
    arrivalOf.set(m, route);
  }
  return route;
}

// Once the cart is parked she lets go of its handles and walks round in front of it to her place beside it, this far
// below its base as she passes, and there before it has finished opening.
const ROUND_FRONT = 30, ROUND_SPARE = 0.3;

/**
 * Where the cart (and which picture of it) and she are `t` seconds into the arrival in town `m`: she pushes it in, it
 * parks and unfolds its awning while she walks round to its side (ARRIVAL_ in config). `moving`: she is walking.
 */
export function arrivalPose(m: TownMap, t: number): { cart: Point & { id: string }; her: Point; moving: boolean } {
  if (t >= ARRIVAL_TOTAL) return { cart: { ...m.cartSpot, id: 'cart-open' }, her: { ...m.start }, moving: false };
  const route = arrivalRoute(m);
  const u = Math.min(1, t / ARRIVAL_TRAVEL), eased = 1 - Math.pow(1 - u, 1.8), s = eased * route.length;
  const { at, dx, dy } = along(route.points, s);
  const id = u < 1 ? cartRolling(dx, dy, s) : t < ARRIVAL_PARKED ? 'cart-travel' : t < ARRIVAL_UNFOLD ? 'cart-closed' : 'cart-open';
  const cart = { x: at.x, y: at.y, id };
  if (u < 1) return { cart, her: pusherAt(route.points, s, 1), moving: true };
  // Round the front of the cart: from the handles, below its middle, to the start.
  const from = pusherAt(route.points, route.length, 1), via = { x: m.cartSpot.x, y: m.cartSpot.y + ROUND_FRONT }, to = m.start;
  const k = Math.min(1, (t - ARRIVAL_TRAVEL) / (ARRIVAL_TOTAL - ARRIVAL_TRAVEL - ROUND_SPARE));
  const first = Math.hypot(via.x - from.x, via.y - from.y), d = k * (first + Math.hypot(to.x - via.x, to.y - via.y));
  const her = d <= first ? lerp(from, via, first ? d / first : 1) : lerp(via, to, (d - first) / (Math.hypot(to.x - via.x, to.y - via.y) || 1));
  return { cart, her, moving: k < 1 };
}

const lerp = (a: Point, b: Point, k: number): Point => ({ x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k });

/** The grey round every picked flower, as the fade draws it: each at `strength(f)`, 0 to 1, full unless told otherwise. */
export function patchesOf(flowers: Flower[], strength: (f: Flower) => number = () => 1): Patch[] {
  return flowers.filter(f => f.pickedDay !== null).map(f => ({ x: f.x, y: f.y, strength: strength(f) }));
}

/** The flowers still standing, which hold the grey back round their feet (Lucy's only once it has bloomed). */
export function keepsOf(s: GameState): Keep[] {
  return s.flowers.filter(f => f.pickedDay === null && (f.id !== LUCY_FLOWER || bloomed(s.day))).map(f => ({ x: f.x, y: f.y }));
}

/** A sprite drawn as the ground is at its base: by `groundFadeAt`, with its base centre at (x, y). */
export function drawProp(ctx: CanvasRenderingContext2D, art: Art, id: string, x: number, y: number, amount: number, ps: Patch[], keeps: Keep[] = []): void {
  const { w, h } = assetDef(id);
  drawSpriteFaded(ctx, art.get(id), () => art.faded(id), groundFadeAt(x, y, amount, ps, keeps), x - w / 2, y - h, w, h);
}

/** Lucy's patch: seeds every day before her flower blooms (it has not come up yet), then the bare bed under it, and once it is gone. */
const patchStage = (s: GameState) => {
  const f = s.flowers.find(x => x.id === LUCY_FLOWER);
  return f && f.pickedDay === null && !bloomed(s.day) ? 0 : 1;
};

// Sara's apple tree. The painted one is laid over with the ground just below it (a cottage's shadow carried up with it), and
// the day's picture of the tree stands there, its foot this far under the old crown's middle, on a shadow of its own.
const TREE_FOOT = 104, TREE_SHADOW_RX = 50, TREE_SHADOW_RY = 13;
/** A colour `fade` of the way to its own grey, as the ground goes grey (the tree shadows, the holes). */
function greyed([r, g, b]: [number, number, number], fade: number): [number, number, number] {
  const y = 0.3 * r + 0.59 * g + 0.11 * b, k = Math.min(1, Math.max(0, fade));
  return [Math.round(r + (y - r) * k), Math.round(g + (y - g) * k), Math.round(b + (y - b) * k)];
}
const rgb = (c: [number, number, number], a = 1) => `rgba(${c[0]}, ${c[1]}, ${c[2]}, ${a})`;
/** A tree's shadow: green on green grass, grey on grey. */
const treeShadow = (fade: number) => rgb(greyed([20, 70, 30], fade), 0.35);

/** Where Sara's apple tree stands on `day`: the middle of its foot, and how big its picture is drawn. */
export function appleTreeBox(m: TownMap, day: number): { x: number; y: number; w: number; h: number } {
  const { w, h } = assetDef(`tree-apple-${appleTreeStage(day)}`);
  return { x: m.appleTree.x, y: m.appleTree.y + TREE_FOOT, w, h };
}

/** Lays the painted apple tree over with the ground just below it, on the background in colour (`coveredGround`). */
function coverAppleTree(ctx: CanvasRenderingContext2D, canvas: HTMLCanvasElement, m: TownMap): void {
  const [x0, y0, x1, y1] = m.treeCover, [lx0, ly0, lx1, ly1] = m.treeLight, w = x1 - x0;
  ctx.drawImage(canvas, x0, y1 + 2, w, 1, x0, y0, w, y1 - y0 + 2);
  const open = lx0 === x0 ? x1 - 3 : x0 + 2;                       // plain grass, on the side away from the shadow
  ctx.drawImage(canvas, open, y1 + 2, 1, 1, lx0, ly0, lx1 - lx0, ly1 - ly0);
}

function drawAppleTree(ctx: CanvasRenderingContext2D, art: Art, m: TownMap, day: number, fade: number): void {
  const id = `tree-apple-${appleTreeStage(day)}`, { w: tw, h: th } = assetDef(id), x = m.appleTree.x, y = m.appleTree.y + TREE_FOOT;
  ctx.fillStyle = treeShadow(fade);
  ctx.beginPath(); ctx.ellipse(x, y - 4, TREE_SHADOW_RX, TREE_SHADOW_RY, 0, 0, Math.PI * 2); ctx.fill();
  drawSpriteFaded(ctx, art.get(id), () => art.faded(id), fade, x - tw / 2, y - th, tw, th);
}

/** The town's other trees, thinning or bare: each painted one is laid over with the ground beside it, and the day's picture stands at its foot. */
/** Lays each painted tree over with the ground beside it, on the background in colour (`coveredGround`). */
function coverTrees(ctx: CanvasRenderingContext2D, m: TownMap): void {
  // Every colour is read before anything is laid down, so no cover is filled from another.
  const fills = m.trees.flatMap(t => t.covers).map(c => {
    const [r, g, b] = ctx.getImageData(c.from.x, c.from.y, 1, 1).data;
    return { rect: c.rect, colour: `rgb(${r}, ${g}, ${b})` };
  });
  for (const { rect: [x0, y0, x1, y1], colour } of fills) { ctx.fillStyle = colour; ctx.fillRect(x0, y0, x1 - x0, y1 - y0); }
}

function drawBareTrees(ctx: CanvasRenderingContext2D, art: Art, m: TownMap, stage: number, fadeAt: (x: number, y: number) => number): void {
  const id = `tree-meadow-${stage}`, k = MEADOW_TREE_H / imageSize(art.get('tree-meadow-0')).h, size = imageSize(art.get(id));
  const w = size.w * k, h = size.h * k;
  for (const t of m.trees) {
    ctx.fillStyle = treeShadow(fadeAt(t.foot.x, t.foot.y));
    ctx.beginPath(); ctx.ellipse(t.foot.x, t.foot.y - 4, TREE_SHADOW_RX, TREE_SHADOW_RY, 0, 0, Math.PI * 2); ctx.fill();
    drawSpriteFaded(ctx, art.get(id), () => art.faded(id), fadeAt(t.foot.x, t.foot.y), t.foot.x - w / 2, t.foot.y - h, w, h);
  }
}
const MEADOW_TREE_H = 150;   // a tree in leaf, drawn this tall; thinning and bare keep its scale

// Which painted trees a ground no longer shows in leaf: they hide nobody (drawOccludersOver).
const bare = new WeakMap<HTMLCanvasElement, { apple: boolean; other: boolean }>();

// The painted fence is covered with the clear grass just above it: nothing stands there now.
const COVER_PAD = 6, COVER_ABOVE = 2;

function coverFence(ctx: CanvasRenderingContext2D, canvas: HTMLCanvasElement, spot: { x: number; y: number; w: number; h: number }): void {
  const w = spot.w + 2 * COVER_PAD, h = spot.h + 2 * COVER_ABOVE, x = spot.x - w / 2, y = spot.y - h / 2;
  ctx.drawImage(canvas, x, y - h, w, h, x, y, w, h);
}

/** The hole a picked flower left, `fade` of the way grey with the ground round it. */
function drawHole(ctx: CanvasRenderingContext2D, art: Art, f: Flower, fade: number): void {
  const random = rng(f.id + 1), cy = f.y - 2;
  const made = Array.from({ length: HOLES }, (_, i) => `hole-${i}`).filter(id => !art.isPlaceholder(id));
  if (made.length) {
    const id = made[(f.id * 7 + f.type) % made.length], img = art.get(id), s = imageSize(img), k = (2 * HOLE_RX * (0.85 + random() * 0.3)) / s.w;
    ctx.save();
    if (f.id % 2) { ctx.translate(2 * f.x, 0); ctx.scale(-1, 1); }
    drawSpriteFaded(ctx, img, () => art.faded(id), fade, f.x - (s.w * k) / 2, cy - (s.h * k) / 2, s.w * k, s.h * k);
    ctx.restore();
    return;
  }
  const rx = HOLE_RX * (0.75 + random() * 0.5), ry = HOLE_RY * (0.8 + random() * 0.4), tilt = (random() - 0.5) * 0.5;
  ctx.save();
  ctx.fillStyle = rgb(greyed(HOLE, fade));
  ctx.beginPath(); ctx.ellipse(f.x, cy, rx, ry, tilt, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = rgb(greyed(CLOD, fade));
  const clods = HOLE_CLODS - 2 + Math.floor(random() * 5), side = random() < 0.5 ? -1 : 1;   // heaped more on one side
  for (let i = 0; i < clods; i++) {
    const a = random() * Math.PI * 2, r = 0.55 + random() * 0.6, heap = Math.cos(a) * side > 0 ? 1.3 : 0.8;
    ctx.beginPath(); ctx.ellipse(f.x + Math.cos(a) * rx * r * heap, cy + Math.sin(a) * ry * r, (2 + random() * 2.5) * heap, 1.3 + random(), 0, 0, Math.PI * 2); ctx.fill();
  }
  const left = random();
  if (left < 0.3) {                                   // the broken stem, snapped off at the ground
    ctx.strokeStyle = rgb(greyed(STEM, fade)); ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(f.x + rx * 0.2, cy); ctx.lineTo(f.x + rx * 0.2 + 3, cy - 6); ctx.lineTo(f.x + rx * 0.2 + 7, cy - 7); ctx.stroke();
  } else if (left < 0.55) {                           // a leaf it dropped
    ctx.fillStyle = rgb(greyed(LEAF, fade));
    ctx.beginPath(); ctx.ellipse(f.x - side * (rx + 4), cy + 2, 4, 1.8, side * 0.5, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

/** Runs `job` when the page is idle (or soon, where it cannot tell). */
const idle = (job: () => unknown) => ('requestIdleCallback' in window ? requestIdleCallback(() => job(), { timeout: 2000 }) : setTimeout(job, 300));

/**
 * The part of the ground that changes as `changed` (patches) creep: as far as each reaches, or its flower's keep, and
 * whatever stands on the ground there, since each is drawn as grey as the ground at its foot. Everything else drawn
 * there again comes out as it was, so only this is drawn.
 */
function creepRegion(changed: Patch[], s: GameState, m: TownMap): Rect {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  const add = (x: number, y: number, w: number, h: number) => { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x + w); y1 = Math.max(y1, y + h); };
  const reach = (p: Patch) => Math.max(patchReach(p.strength).r, KEEP_FAR.radius, KEEP_NEAR.radius) + 2 * GRID;
  const near = (x: number, y: number) => changed.some(p => Math.hypot(p.x - x, p.y - y) < reach(p));
  for (const p of changed) { const r = reach(p); add(p.x - r, p.y - r, 2 * r, 2 * r); }
  // Generous bounds of each (drawAppleTree, drawBareTrees, drawDecay, the patch prop, drawHole), shadows included.
  const tree = { x: m.appleTree.x, y: m.appleTree.y + TREE_FOOT };
  if (near(m.appleTree.x, m.appleTree.y)) add(tree.x - 80, tree.y - 170, 160, 190);
  for (const t of m.trees) if (near(t.foot.x, t.foot.y)) add(t.foot.x - 90, t.foot.y - 180, 180, 200);
  for (const spot of m.decaySpots) if (near(spot.x, spot.y)) add(spot.x - spot.w * 0.6 - 2, spot.y - spot.h * 0.6 - 2, spot.w * 1.2 + 4, spot.h * 1.2 + 4);
  for (const o of m.owned) if (o.kind === 'patch' && near(o.x, o.y + 6)) add(o.x - 40, o.y - 50, 80, 64);
  for (const f of s.flowers) if (f.pickedDay !== null && near(f.x, f.y)) add(f.x - 30, f.y - 24, 60, 44);
  const x = Math.max(0, Math.floor(x0)), y = Math.max(0, Math.floor(y0));
  return { x, y, w: Math.min(W, Math.ceil(x1)) - x, h: Math.min(H, Math.ceil(y1)) - y };
}

/**
 * The ground layer, on its own canvas: the background, every visible decay
 * overlay, Lucy's patch and a hole where each picked flower stood. `compose`
 * redraws it only when something on it changed; `reset` forces the next one.
 */
export function createGround(art: Art): {
  canvas: HTMLCanvasElement;
  compose(s: GameState, m: TownMap, amount: number, ps: Patch[]): void;
  reset(): void;
} {
  const canvas = document.createElement('canvas');
  canvas.width = W; canvas.height = H;
  const gctx = canvas.getContext('2d')!;
  let key = '';
  // The background with the old fence and the painted trees no longer shown laid over, in colour, and its grey copy
  // (made when first needed): the covers go grey with the ground round them, instead of standing out as flat boxes.
  let covered: { key: string; colour: HTMLCanvasElement; faded: () => HTMLCanvasElement } | null = null;
  const coveredGround = (m: TownMap, apple: boolean, trees: boolean) => {
    const k = `${m.background}|${apple}|${trees}`;
    if (covered?.key === k) return covered;
    const colour = document.createElement('canvas');
    colour.width = W; colour.height = H;
    const c = colour.getContext('2d', { willReadFrequently: true })!;
    c.drawImage(art.get(m.background), 0, 0, W, H);
    for (const spot of m.decaySpots) if (spot.kind === 'fence') coverFence(c, colour, spot);
    if (apple) coverAppleTree(c, colour, m);
    if (trees) coverTrees(c, m);
    let grey: HTMLCanvasElement | null = null;
    const faded = () => {
      if (grey) return grey;
      grey = document.createElement('canvas');
      grey.width = W; grey.height = H;
      const g = grey.getContext('2d')!, d = c.getImageData(0, 0, W, H);
      fadePixels(d.data);
      g.putImageData(d, 0, 0);
      return grey;
    };
    // Made while nothing else is happening, so the first flower picked does not stall on it.
    idle(faded);
    return (covered = { key: k, colour, faded });
  };
  const cache = maskCache();
  let base = '', strengths = new Map<string, number>();
  return {
    canvas,
    compose(s, m, amount, ps) {
      // A flower picked today still defends while its grey creeps out, less as it spreads: the grey never snaps in.
      const keeps = [...keepsOf(s), ...ps.filter(p => p.strength < 1).map(p => ({ x: p.x, y: p.y, weight: 1 - p.strength }))];
      const fadeAt = (x: number, y: number) => groundFadeAt(x, y, amount, ps, keeps);
      const next = `${s.town}|${m.background}|${s.day}|${amount}|${ps.map(p => `${p.x},${p.y},${p.strength.toFixed(3)}`).join(';')}|${keeps.length}`;
      if (next === key) return;
      key = next;
      // While only patches creep (strength, nothing else, changed), only the ground round them is drawn again.
      const nextBase = `${s.town}|${m.background}|${s.day}|${amount}|${ps.map(p => `${p.x},${p.y}`).join(';')}|${keeps.length}`;
      const changed = nextBase === base ? ps.filter(p => strengths.get(`${p.x},${p.y}`) !== p.strength) : null;
      const region = changed?.length ? creepRegion(changed, s, m) : undefined;
      base = nextBase; strengths = new Map(ps.map(p => [`${p.x},${p.y}`, p.strength]));
      gctx.save();
      if (region) { gctx.beginPath(); gctx.rect(region.x, region.y, region.w, region.h); gctx.clip(); }
      const ground = coveredGround(m, true, treeStage(s.day) > 0);
      drawFaded(gctx, ground.colour, ground.faded, amount, ps, keeps, { region, cache });
      drawAppleTree(gctx, art, m, s.day, fadeAt(m.appleTree.x, m.appleTree.y));
      if (treeStage(s.day) > 0) drawBareTrees(gctx, art, m, treeStage(s.day), fadeAt);
      bare.set(canvas, { apple: appleTreeStage(s.day) > 0, other: treeStage(s.day) > 0 });
      const nth = kindCounter(), outToday = m.posts.filter(p => SCRIPT[s.day - 1]?.out.includes(p.person));
      m.decaySpots.forEach(spot => {
        const k = nth(spot.kind);                                  // counted whether shown or not, so a spot keeps its picture
        if (spot.kind === 'fence' || !isRunDown({ x: spot.ax, y: spot.ay }, s)) return;   // the old fence is only ever covered
        drawDecay(gctx, art, spot, k, fadeAt(spot.x, spot.y), s.town, id => {
          if (id.startsWith('decay-litter-') && keeps.some(f => Math.hypot(f.x - spot.x, f.y - spot.y) < LITTER_CLEAR)) return `decay-grass-${WEEDS[k % WEEDS.length]}`;
          if (spot.kind === 'door' && outToday.some(p => Math.hypot(p.door.x - spot.x, p.door.y - spot.ay) < DOOR_OWNER_NEAR)) return DOOR_WITH_OWNER;
          if (spot.kind === 'pond') return POND_STAGES[Math.min(POND_STAGES.length, runDownNights({ x: spot.ax, y: spot.ay }, s)) - 1];
          return id;
        });
      });
      const patch = m.owned.find(o => o.kind === 'patch');
      if (patch) drawProp(gctx, art, `prop-patch-${patchStage(s)}`, patch.x, patch.y + 6, amount, ps, keeps);
      // An emptied window box shows no hole: its flower is the one standing on the box's point.
      const box = m.owned.find(o => o.kind === 'box');
      const inBox = (f: Flower) => !!box && f.x === box.x && f.y === box.y;
      // Nor does Lucy's bed: the bare tilled earth already shows her flower is gone.
      const inPatch = (f: Flower) => !!patch && f.id === LUCY_FLOWER;
      for (const f of s.flowers) if (f.pickedDay !== null && !inBox(f) && !inPatch(f)) drawHole(gctx, art, f, fadeAt(f.x, f.y));
      gctx.restore();
    },
    reset() { key = ''; base = ''; },
  };
}

/** Counts decay spots kind by kind: the first window is 0, the next 1, and so on. */
export function kindCounter(): (kind: string) => number {
  const seen = new Map<string, number>();
  return kind => { const k = seen.get(kind) ?? 0; seen.set(kind, k + 1); return k; };
}

/** Where the grave stone's base is from its flower's foot: up and to the left, so the flower stands beside it and the carved name shows. */
export const GRAVE_STONE = { dx: -42, dy: -14 };

/**
 * What lives in the town besides its people: on the first day, the frog on the pond.
 */
export function townLife(ctx: CanvasRenderingContext2D, art: Art, m: TownMap, s: GameState, amount: number, ps: Patch[], t: number): Item[] {
  const items: Item[] = [];
  if (frogOut(s.day)) items.push({ y: m.frog.y, draw: () => drawFrog(ctx, art, m.frog, t, groundFadeAt(m.frog.x, m.frog.y, amount, ps)) });
  return items;
}

/** The grave stone stands behind its flower, and so does the window box, so its flower's stem shows in front of the box as if planted in it; both stay, empty, once it is picked. And Peter's hive, Rose's easel (`easelBlank`: she has given her paints away) and Mary's bench. */
export function ownedProps(ctx: CanvasRenderingContext2D, art: Art, m: TownMap, amount: number, ps: Patch[], easelBlank = false, benchTaken = false): Item[] {
  const items: Item[] = [];
  for (const o of m.owned) {
    if (o.kind === 'grave') items.push({ y: o.y + GRAVE_STONE.dy, draw: () => drawProp(ctx, art, 'prop-grave', o.x + GRAVE_STONE.dx, o.y + GRAVE_STONE.dy, amount, ps) });
    if (o.kind === 'box') items.push({ y: o.y - 1, draw: () => drawProp(ctx, art, 'prop-box', o.x, o.y + 4, amount, ps) });
  }
  for (const h of [m.hive, ...m.hives]) items.push({ y: h.y, draw: () => drawProp(ctx, art, 'prop-hive', h.x, h.y, amount, ps) });
  items.push({ y: m.easel.y, draw: () => drawProp(ctx, art, easelBlank ? 'prop-easel-blank' : 'prop-easel', m.easel.x, m.easel.y, amount, ps) });
  if (!benchTaken) items.push({ y: m.bench.y, draw: () => drawProp(ctx, art, 'prop-bench', m.bench.x, m.bench.y, amount, ps) });   // taken: Mary's knitting picture has it
  return items;
}

/** Litter that would come out larger than a flower at a spot's full size, and how much smaller it is drawn: the lost ribbon. */
/** The weeds litter beside a flower is swapped for. */
const WEEDS = [1, 2, 3, 6];
const SMALL_LITTER: Record<string, number> = { 'decay-litter-6': 0.5, 'decay-litter-0': 0.55, 'decay-litter-2': 0.6, 'decay-litter-7': 0.8 };
/** A litter spot with a flower still standing this near takes a weed instead, so no flower grows out of a basket or a crate. */
const LITTER_CLEAR = 34;
/** A door with its owner out on its step that morning: a dried wreath, not boarded up against them. */
const DOOR_OWNER_NEAR = 60, DOOR_WITH_OWNER = 'decay-door-3';

/**
 * The wear on one decay spot, the `n`th in its list, faded by `fade`. A boarded window, a murky pond and the like fill
 * their spot; a roof hole, a path crack and the other weeds and ruined things keep their own shape inside the spot.
 */
/** `instead`: given the picture the spot would take, the one it takes (a weed for litter beside a flower, say). */
export function drawDecay(ctx: CanvasRenderingContext2D, art: Art, spot: { kind: string; x: number; y: number; w: number; h: number; roof?: RoofKind }, n: number, fade: number, town = 0, instead: (id: string) => string = id => id): void {
  const own = decayId(spot.kind, n, x => !art.isPlaceholder(x), town, spot.roof);
  if (own === null) return;                                   // a roof none of whose own patches are made stays whole
  const chosen = instead(own), id = art.isPlaceholder(chosen) ? own : chosen, img = art.get(id);
  let { w, h } = spot;
  if (spot.kind !== 'pond' && id !== `decay-${spot.kind}` && !art.isPlaceholder(id)) {   // the pond, at every stage, fills its spot
    const s = imageSize(img), k = Math.min(spot.w / s.w, spot.h / s.h) * (spot.kind === 'grass' ? GROUND_SIZES[n % GROUND_SIZES.length] : 1) * (SMALL_LITTER[id] ?? 1);
    w = s.w * k; h = s.h * k;
  }
  const mirror = n % 2 === 1 && spot.kind !== 'pond' && spot.kind !== 'door';   // a door keeps its hinge side
  ctx.save();
  if (mirror) { ctx.translate(2 * spot.x, 0); ctx.scale(-1, 1); }
  drawSpriteFaded(ctx, img, () => art.faded(id), fade, spot.x - w / 2, spot.y - h / 2, w, h);
  ctx.restore();
}

/** Redraws, from the ground canvas, whatever stands in front of someone whose sprite is `r` and whose feet are at `feetY`. */
export function drawOccludersOver(ctx: CanvasRenderingContext2D, ground: HTMLCanvasElement, m: TownMap, r: Rect, feetY: number): void {
  const leafless = bare.get(ground);
  for (const o of m.occluders) {
    if (o.baseY <= feetY || (o.tree && leafless?.[o.tree])) continue;   // a bare tree hides nobody
    const xs = o.poly.map(p => p[0]), ys = o.poly.map(p => p[1]);
    if (Math.max(...xs) < r.x || Math.min(...xs) > r.x + r.w || Math.max(...ys) < r.y || Math.min(...ys) > r.y + r.h) continue;
    ctx.save();
    ctx.beginPath(); ctx.rect(r.x, r.y, r.w, feetY + SHADOW_RY - r.y); ctx.clip();   // down to the bottom of the shadow
    ctx.beginPath(); o.poly.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.closePath(); ctx.clip();
    ctx.drawImage(ground, 0, 0);
    ctx.restore();
  }
}

/** Her at `pos` facing `dir`, walking (for `walking` seconds) or standing empty-handed; then whatever she is behind over her. */
export function drawSeller(ctx: CanvasRenderingContext2D, art: Art, ground: HTMLCanvasElement, m: TownMap, pos: Point, dir: Dir, moving: boolean, walking: number): void {
  // Her two strides with her standing picture between them, as the eight walk (WALK_LOOP): a step, feet together, the other step.
  const step = SELLER_STEPS[Math.floor(walking * SELLER_WALK_FPS) % SELLER_STEPS.length];
  const id = moving && step !== null ? `seller-walk-${dir}-${step}` : `seller-empty-${dir}`;
  const img = art.get(id), { w, h } = scaledTo(img, SELLER_H);
  const bob = moving && step !== null ? BOB : 0;
  const r = { x: Math.round(pos.x - w / 2), y: Math.round(pos.y - h + 4 - bob), w: Math.round(w), h };
  ctx.fillStyle = 'rgba(0,0,0,0.2)';
  ctx.beginPath(); ctx.ellipse(pos.x, pos.y, SHADOW_RX, SHADOW_RY, 0, 0, Math.PI * 2); ctx.fill();
  ctx.drawImage(img, r.x, r.y, r.w, r.h);
  drawOccludersOver(ctx, ground, m, r, pos.y);
}

/**
 * The picture of one of the eight mid-stride: facing `dir`, `seconds` into the walk, sized so that standing they are `tall`
 * (each frame keeps its own shape, so a long stride is wider). Null while the walk pictures are not made.
 */
export function walkFrame(art: Art, person: number, worn: boolean, dir: Dir, seconds: number, tall: number): { id: string; w: number; h: number } | null {
  const frame = WALK_LOOP[Math.floor(Math.max(0, seconds) * VILLAGER_WALK_FPS) % WALK_LOOP.length];
  const id = `villager-${worn ? 'worn-' : ''}walk-${person}-${dir}-${frame}`, stand = `villager-walk-${person}-front-0`;
  if (art.isPlaceholder(id) || art.isPlaceholder(stand)) return null;
  const k = tall / imageSize(art.get(stand)).h, s = imageSize(art.get(id));
  return { id, w: Math.round(s.w * k), h: Math.round(s.h * k) };
}

/** How big one of the eight is drawn in the meadow. */
export function personSize(person: PersonId): { w: number; h: number } {
  const def = assetDef(`villager-${person}`);
  return { w: Math.round(def.w * PERSON_SCALE), h: Math.round(def.h * PERSON_SCALE) };
}

/** Where one of the eight holds their treasured thing: its centre, beside them on the side they face. */
export function handOf(p: Figure): Point {
  const { w, h } = personSize(p.person), side = p.flip ? -1 : 1;
  return { x: p.x + side * (w / 2 + TREASURE_PX / 3), y: p.y - h * TREASURE_HEIGHT };
}

/** A treasured thing out of its owner's hand in the meadow (Lucy's kite in the air): centred on `at`, turned `tilt` radians. */
export function drawTreasureAt(ctx: CanvasRenderingContext2D, art: Art, treasure: string, at: Point, tilt: number, alpha: number, px = TREASURE_PX): void {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(at.x, at.y); ctx.rotate(tilt);
  drawGift(ctx, art, treasure, 0, 0, px);
  ctx.restore();
}

/** One of the eight as a scene places them: feet at (x, y), `flip` mirrored to face left, `alpha` how far in view. */
export interface Figure { person: PersonId; x: number; y: number; flip: boolean; alpha: number }

/**
 * One of the eight, `worn` or not, faded by `amount`, lifted `bob` px and
 * leaning `lean` radians about their feet; their treasured thing, if they
 * still have it, beside them in full colour (`treasurePx` across, or TREASURE_PX); then whatever they are behind.
 * With `walk` they are mid-stride the way they are going (the bob is only for when those pictures are missing).
 */
export function drawPerson(
  ctx: CanvasRenderingContext2D, art: Art, ground: HTMLCanvasElement, m: TownMap, p: Figure,
  look: { worn: boolean; amount: number; bob: number; lean?: number; treasure?: string | null; treasurePx?: number; walk?: { dir: Dir; seconds: number }; pose?: string; poseStand?: string; poseH?: number },
): void {
  const stride = look.walk ? walkFrame(art, p.person, look.worn, look.walk.dir, look.walk.seconds, personSize(p.person).h) : null;
  // `pose`: another picture of them (a wave), drawn at their height, if it has been made.
  const pose = !stride && look.pose && !art.isPlaceholder(look.pose) ? look.pose : null;
  const id = stride ? stride.id : pose ?? (look.worn ? `villager-worn-${p.person}` : `villager-${p.person}`);
  // A pose is scaled as its own standing frame (`poseStand`) would be to their height, so a raised hand does not shrink them.
  const stood = personSize(p.person), posed = pose ? imageSize(art.get(pose)) : null;
  // `poseH`: a pose drawn at a height of its own (Mary seated on her bench) instead.
  const k = posed ? (look.poseH ?? stood.h) / imageSize(art.get(look.poseStand && !art.isPlaceholder(look.poseStand) ? look.poseStand : pose!)).h : 1;
  const { w, h } = stride ?? (posed ? { w: Math.round(posed.w * k), h: Math.round(posed.h * k) } : stood), bob = stride ? 0 : look.bob;
  const r = { x: Math.round(p.x - w / 2), y: Math.round(p.y - h + 4 - bob), w, h };
  ctx.save();
  ctx.globalAlpha = p.alpha;
  ctx.fillStyle = 'rgba(0,0,0,0.2)';
  ctx.beginPath(); ctx.ellipse(p.x, p.y, SHADOW_RX * 0.8, SHADOW_RY * 0.8, 0, 0, Math.PI * 2); ctx.fill();
  if (look.lean) { ctx.translate(p.x, p.y); ctx.rotate(look.lean); ctx.translate(-p.x, -p.y); }
  if (p.flip && !stride && !art.isPlaceholder(id)) { ctx.translate(2 * p.x, 0); ctx.scale(-1, 1); }   // mirrored about their feet; never a backwards label; a stride is drawn the way it goes
  drawSpriteFaded(ctx, art.get(id), () => art.faded(id), look.amount, r.x, r.y, r.w, r.h);
  ctx.restore();
  if (look.treasure) {
    ctx.globalAlpha = p.alpha;
    const hand = handOf(p);
    drawGift(ctx, art, look.treasure, hand.x, hand.y - bob, look.treasurePx ?? TREASURE_PX);
    ctx.globalAlpha = 1;
  }
  drawOccludersOver(ctx, ground, m, { x: r.x - TREASURE_PX, y: r.y, w: r.w + 2 * TREASURE_PX, h: r.h }, p.y);
}

/** Where the `i`th flower of the day stands on the meadow's cart at `at`, and how tall: the street's shelf, at the meadow's scale. */
export function shelfPlace(i: number, at: Point): Point & { h: number } {
  const p = SHELF[i % SHELF.length];
  return { x: at.x + (p.x - CART.x) * CART_SCALE, y: at.y + (p.y - CART.y) * CART_SCALE, h: SHELF_FLOWER_H * CART_SCALE };
}

/** The meadow's cart (`id`: travelling, closed or open) with its base centre at `at`, this town's `gifts` on it. */
export function drawCart(ctx: CanvasRenderingContext2D, art: Art, at: Point & { id: string }, gifts: string[]): void {
  const { w, h } = assetDef(at.id);                    // folded away it is lower and narrower, at the same scale
  ctx.drawImage(art.get(at.id), at.x - w * CART_SCALE / 2, at.y - h * CART_SCALE, w * CART_SCALE, h * CART_SCALE);
  drawCartGifts(ctx, art, gifts, at, CART_SCALE);
}
