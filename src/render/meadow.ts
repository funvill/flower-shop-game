/**
 * How a town's meadow is drawn, shared by the mornings (src/scenes/meadow.ts)
 * and by the leaving shot (src/scenes/leaving.ts): the
 * ground with its decay, Lucy's patch and a hole where each picked flower
 * stood; the grave and the window box; the cart with its gifts; her; and the
 * eight, each with whatever stands in front of them redrawn over them.
 */
import { W, H, PATCH_RADIUS, LUCY_FLOWER, ARRIVAL_TRAVEL, ARRIVAL_PARKED, ARRIVAL_UNFOLD, ARRIVAL_TOTAL } from '../config';
import type { GameState, Flower } from '../state/game';
import { bloomed, frogOut, isRunDown } from '../state/rules';
import type { TownMap } from '../world/towns';
import { cartRoad, besideCart } from '../world/farewell';
import { CART_W, CART_H, SELLER_H } from '../world/placement';
import { imageSize, type Art } from '../art/loader';
import { assetDef } from '../art/manifest';
import { drawFaded, drawSpriteFaded, fadedColour, type Patch } from './fade';
import { drawFrog } from '../life/frog';
import { drawWashing } from '../life/washing';
import { drawCartGifts, drawGift } from './gifts';
import { rng } from '../rng';
import type { PersonId } from '../story/script';

export type Point = { x: number; y: number };
export type Dir = 'front' | 'back' | 'left' | 'right';
type Rect = { x: number; y: number; w: number; h: number };
/** Something to draw at depth `y` (feet): the scenes sort these so nearer things cover farther ones. */
export type Item = { y: number; draw: () => void };

export const WALK_FPS = 7;
const BOB = 5, SHADOW_RX = 26, SHADOW_RY = 8;
// The eight are drawn at her scale (250 high at the cart, SELLER_H here), so the child stays shorter; their treasured thing beside them.
const PERSON_SCALE = SELLER_H / assetDef('seller-front').h, TREASURE_PX = 22, TREASURE_HEIGHT = 0.42;
const CART_SCALE = CART_W / assetDef('cart-open').w;   // the meadow's cart against the street's: its gifts are drawn the same, smaller
// A hole of turned earth where a picked flower stood, drawn in code on the ground; it never fills in.
const HOLE_RX = 15, HOLE_RY = 6, HOLE_CLODS = 5, HOLE = '#4a3a2c', CLOD = '#6e5944';

export const scaledTo = (img: CanvasImageSource, h: number) => { const s = imageSize(img); return { w: s.w * h / s.h, h }; };

export function facing(dx: number, dy: number, was: Dir): Dir {
  if (!dx && !dy) return was;
  return Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 'left' : 'right') : (dy < 0 ? 'back' : 'front');
}

/** How grey the ground is at (x, y): the same sum the fade mask makes. */
export function groundFadeAt(x: number, y: number, amount: number, patches: Patch[]): number {
  let clear = 1 - Math.min(1, Math.max(0, amount));
  for (const p of patches) {
    const d = Math.hypot(p.x - x, p.y - y), inner = PATCH_RADIUS * 0.55;
    const falloff = d <= inner ? 1 : d >= PATCH_RADIUS ? 0 : (PATCH_RADIUS - d) / (PATCH_RADIUS - inner);
    clear *= 1 - Math.min(1, Math.max(0, p.strength)) * falloff;
  }
  return 1 - clear;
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

/**
 * Where the cart (and which picture of it) and she are `t` seconds into the arrival in town `m`: it travels in,
 * parks, and unfolds its awning; then she steps away from beside it (ARRIVAL_ in config).
 */
export function arrivalPose(m: TownMap, t: number): { cart: Point & { id: string }; her: Point; rolling: boolean } {
  if (t >= ARRIVAL_TOTAL) return { cart: { ...m.cartSpot, id: 'cart-open' }, her: { ...m.start }, rolling: false };
  const route = arrivalRoute(m), beside = besideCart(m);
  const u = Math.min(1, t / ARRIVAL_TRAVEL), eased = 1 - Math.pow(1 - u, 1.8);
  const { at } = along(route.points, eased * route.length);
  const id = t < ARRIVAL_PARKED ? 'cart-travel' : t < ARRIVAL_UNFOLD ? 'cart-closed' : 'cart-open';
  return { cart: { x: at.x, y: at.y, id }, her: { x: at.x + beside.dx, y: at.y + beside.dy }, rolling: u < 1 };
}

/** The grey round every picked flower, as the fade draws it: each at `strength(f)`, 0 to 1, full unless told otherwise. */
export function patchesOf(flowers: Flower[], strength: (f: Flower) => number = () => 1): Patch[] {
  return flowers.filter(f => f.pickedDay !== null).map(f => ({ x: f.x, y: f.y, strength: strength(f) }));
}

/** A sprite drawn as the ground is at its base: by `groundFadeAt`, with its base centre at (x, y). */
export function drawProp(ctx: CanvasRenderingContext2D, art: Art, id: string, x: number, y: number, amount: number, ps: Patch[]): void {
  const { w, h } = assetDef(id);
  drawSpriteFaded(ctx, art.get(id), art.faded(id), groundFadeAt(x, y, amount, ps), x - w / 2, y - h, w, h);
}

/** Lucy's patch: seeds every day before her flower blooms (it has not come up yet), then the bare bed under it, and once it is gone. */
const patchStage = (s: GameState) => {
  const f = s.flowers.find(x => x.id === LUCY_FLOWER);
  return f && f.pickedDay === null && !bloomed(s.day) ? 0 : 1;
};

// The apples on Sara's tree: how many, how far from the crown's middle they hang, and their colours.
const APPLES = 9, APPLE_RX = 46, APPLE_RY = 34, APPLE_SEED = 77;
const APPLE = '#d8342c', APPLE_DARK = '#7a1a18', APPLE_SHINE = '#f6a08c';

function drawApples(ctx: CanvasRenderingContext2D, tree: Point, fade: number): void {
  const random = rng(APPLE_SEED);
  for (let i = 0; i < APPLES; i++) {
    const a = (i + random() * 0.7) / APPLES * Math.PI * 2, r = 0.35 + random() * 0.65;
    const x = Math.round(tree.x + Math.cos(a) * APPLE_RX * r), y = Math.round(tree.y + Math.sin(a) * APPLE_RY * r);
    ctx.fillStyle = fadedColour(APPLE_DARK, fade); ctx.fillRect(x - 4, y - 3, 8, 6); ctx.fillRect(x - 3, y - 4, 6, 8);
    ctx.fillStyle = fadedColour(APPLE, fade); ctx.fillRect(x - 3, y - 3, 6, 6);
    ctx.fillStyle = fadedColour(APPLE_SHINE, fade); ctx.fillRect(x - 2, y - 2, 2, 2);
  }
}

// The painted fence is covered with the clear grass just above it, and the washing line stands there instead.
const COVER_PAD = 6, COVER_ABOVE = 2;

function coverFence(ctx: CanvasRenderingContext2D, canvas: HTMLCanvasElement, spot: { x: number; y: number; w: number; h: number }): void {
  const w = spot.w + 2 * COVER_PAD, h = spot.h + 2 * COVER_ABOVE, x = spot.x - w / 2, y = spot.y - h / 2;
  ctx.drawImage(canvas, x, y - h, w, h, x, y, w, h);
}

function drawHole(ctx: CanvasRenderingContext2D, f: Flower): void {
  const random = rng(f.id + 1), cy = f.y - 2;
  ctx.save();
  ctx.fillStyle = HOLE;
  ctx.beginPath(); ctx.ellipse(f.x, cy, HOLE_RX, HOLE_RY, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = CLOD;
  for (let i = 0; i < HOLE_CLODS; i++) {
    const a = random() * Math.PI * 2, r = 0.55 + random() * 0.5;   // turned earth heaped round the rim
    ctx.beginPath(); ctx.ellipse(f.x + Math.cos(a) * HOLE_RX * r, cy + Math.sin(a) * HOLE_RY * r, 2.5 + random() * 2, 1.5 + random(), 0, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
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
  return {
    canvas,
    compose(s, m, amount, ps) {
      const next = `${s.town}|${m.background}|${s.day}|${amount}|${ps.map(p => `${p.x},${p.y},${p.strength.toFixed(3)}`).join(';')}`;
      if (next === key) return;
      key = next;
      drawFaded(gctx, art.get(m.background), art.faded(m.background), amount, ps);
      for (const spot of m.decaySpots) if (spot.kind === 'fence') coverFence(gctx, canvas, spot);
      drawApples(gctx, m.appleTree, groundFadeAt(m.appleTree.x, m.appleTree.y, amount, ps));
      for (const spot of m.decaySpots) {
        if (spot.kind === 'fence' || !isRunDown({ x: spot.ax, y: spot.ay }, s)) continue;   // the washing line shows its own wear
        const id = `decay-${spot.kind}`;
        drawSpriteFaded(gctx, art.get(id), art.faded(id), groundFadeAt(spot.x, spot.y, amount, ps), spot.x - spot.w / 2, spot.y - spot.h / 2, spot.w, spot.h);
      }
      const patch = m.owned.find(o => o.kind === 'patch');
      if (patch) drawProp(gctx, art, `prop-patch-${patchStage(s)}`, patch.x, patch.y + 6, amount, ps);
      // An emptied window box shows no hole: its flower is the one standing on the box's point.
      const box = m.owned.find(o => o.kind === 'box');
      const inBox = (f: Flower) => !!box && f.x === box.x && f.y === box.y;
      for (const f of s.flowers) if (f.pickedDay !== null && !inBox(f)) drawHole(gctx, f);
    },
    reset() { key = ''; },
  };
}

/** Where the grave stone's base is from its flower's foot: up and to the left, so the flower stands before it without hiding it. */
export const GRAVE_STONE = { dx: -22, dy: -14 };

/**
 * What lives in the town besides its people: the washing line, bare once the ground under it has run down, and on the
 * first day the frog on the pond.
 */
export function townLife(ctx: CanvasRenderingContext2D, m: TownMap, s: GameState, amount: number, ps: Patch[], t: number): Item[] {
  const items: Item[] = [];
  for (const spot of m.decaySpots) {
    if (spot.kind !== 'fence') continue;
    const base = { x: spot.x, y: spot.y + spot.h / 2 - 2 };
    items.push({ y: base.y, draw: () => drawWashing(ctx, base, spot.w, t, groundFadeAt(spot.x, spot.y, amount, ps), isRunDown({ x: spot.ax, y: spot.ay }, s)) });
  }
  if (frogOut(s.day)) items.push({ y: m.frog.y, draw: () => drawFrog(ctx, m.frog, t, groundFadeAt(m.frog.x, m.frog.y, amount, ps)) });
  return items;
}

/** The grave stone stands behind its flower, the window box in front of its stems; both stay, empty, once it is picked. And Peter's hive. */
export function ownedProps(ctx: CanvasRenderingContext2D, art: Art, m: TownMap, amount: number, ps: Patch[]): Item[] {
  const items: Item[] = [];
  for (const o of m.owned) {
    if (o.kind === 'grave') items.push({ y: o.y + GRAVE_STONE.dy, draw: () => drawProp(ctx, art, 'prop-grave', o.x + GRAVE_STONE.dx, o.y + GRAVE_STONE.dy, amount, ps) });
    if (o.kind === 'box') items.push({ y: o.y + 1, draw: () => drawProp(ctx, art, 'prop-box', o.x, o.y + 4, amount, ps) });
  }
  items.push({ y: m.hive.y, draw: () => drawProp(ctx, art, 'prop-hive', m.hive.x, m.hive.y, amount, ps) });
  return items;
}

/** Redraws, from the ground canvas, whatever stands in front of someone whose sprite is `r` and whose feet are at `feetY`. */
export function drawOccludersOver(ctx: CanvasRenderingContext2D, ground: HTMLCanvasElement, m: TownMap, r: Rect, feetY: number): void {
  for (const o of m.occluders) {
    if (o.baseY <= feetY) continue;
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
  const frame = Math.floor(walking * WALK_FPS) % 2;
  const id = moving ? `seller-walk-${dir}-${frame}` : `seller-empty-${dir}`;
  const img = art.get(id), { w, h } = scaledTo(img, SELLER_H);
  const bob = moving ? frame * BOB : 0;
  const r = { x: Math.round(pos.x - w / 2), y: Math.round(pos.y - h + 4 - bob), w: Math.round(w), h };
  ctx.fillStyle = 'rgba(0,0,0,0.2)';
  ctx.beginPath(); ctx.ellipse(pos.x, pos.y, SHADOW_RX, SHADOW_RY, 0, 0, Math.PI * 2); ctx.fill();
  ctx.drawImage(img, r.x, r.y, r.w, r.h);
  drawOccludersOver(ctx, ground, m, r, pos.y);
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
export function drawTreasureAt(ctx: CanvasRenderingContext2D, art: Art, treasure: string, at: Point, tilt: number, alpha: number): void {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(at.x, at.y); ctx.rotate(tilt);
  drawGift(ctx, art, treasure, 0, 0, TREASURE_PX);
  ctx.restore();
}

/** One of the eight as a scene places them: feet at (x, y), `flip` mirrored to face left, `alpha` how far in view. */
export interface Figure { person: PersonId; x: number; y: number; flip: boolean; alpha: number }

/**
 * One of the eight, `worn` or not, faded by `amount`, lifted `bob` px and
 * leaning `lean` radians about their feet; their treasured thing, if they
 * still have it, beside them in full colour; then whatever they are behind.
 */
export function drawPerson(
  ctx: CanvasRenderingContext2D, art: Art, ground: HTMLCanvasElement, m: TownMap, p: Figure,
  look: { worn: boolean; amount: number; bob: number; lean?: number; treasure?: string | null },
): void {
  const id = look.worn ? `villager-worn-${p.person}` : `villager-${p.person}`;
  const { w, h } = personSize(p.person);
  const r = { x: Math.round(p.x - w / 2), y: Math.round(p.y - h + 4 - look.bob), w, h };
  ctx.save();
  ctx.globalAlpha = p.alpha;
  ctx.fillStyle = 'rgba(0,0,0,0.2)';
  ctx.beginPath(); ctx.ellipse(p.x, p.y, SHADOW_RX * 0.8, SHADOW_RY * 0.8, 0, 0, Math.PI * 2); ctx.fill();
  if (look.lean) { ctx.translate(p.x, p.y); ctx.rotate(look.lean); ctx.translate(-p.x, -p.y); }
  if (p.flip && !art.isPlaceholder(id)) { ctx.translate(2 * p.x, 0); ctx.scale(-1, 1); }   // mirrored about their feet; never a backwards label
  drawSpriteFaded(ctx, art.get(id), art.faded(id), look.amount, r.x, r.y, r.w, r.h);
  ctx.restore();
  if (look.treasure) {
    ctx.globalAlpha = p.alpha;
    const hand = handOf(p);
    drawGift(ctx, art, look.treasure, hand.x, hand.y - look.bob, TREASURE_PX);
    ctx.globalAlpha = 1;
  }
  drawOccludersOver(ctx, ground, m, { x: r.x - TREASURE_PX, y: r.y, w: r.w + 2 * TREASURE_PX, h: r.h }, p.y);
}

/** The meadow's cart (`id`: travelling, closed or open) with its base centre at `at`, this town's `gifts` on it. */
export function drawCart(ctx: CanvasRenderingContext2D, art: Art, at: Point & { id: string }, gifts: string[]): void {
  ctx.drawImage(art.get(at.id), at.x - CART_W / 2, at.y - CART_H, CART_W, CART_H);
  drawCartGifts(ctx, art, gifts, at, CART_SCALE);
}
