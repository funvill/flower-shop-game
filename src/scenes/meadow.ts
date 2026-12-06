/**
 * The morning: she walks the meadow and picks flowers. The ground greys around
 * every pick; spots near flowers picked on earlier days show their disrepair.
 * Also the arrival (the cart rolling in) and the held last morning. Everything
 * about the ground comes from the current town's map. Whoever is out today
 * stands at their post with their treasured thing, talking in speech bubbles
 * and stepping back from the grey; butterflies keep to the colour and leave
 * with the last of their kind; each picked flower flies up to the top right,
 * where the day's flowers gather, and leaves a hole where it stood.
 */
import { W, H, DAYS, QUEUE, FLOWER_TYPES, PICK_RADIUS, PATCH_RADIUS, PATCH_FADE_SECONDS, PLAYER_SPEED, PEOPLE_FADE, PEOPLE_SEED, LUCY_FLOWER, LUCY_BLOOM_DAY } from '../config';
import { pick, type GameState, type Flower } from '../state/game';
import { bloomed, canPick, colourLevel, isRunDown, isWorn, kindLeft } from '../state/rules';
import { giftsGiven, hush } from '../story/story';
import type { Rect } from '../world/meadow';
import { townMap, type TownMap } from '../world/towns';
import { step, FEET_HALF_WIDTH, FEET_DEPTH } from '../world/movement';
import { findPath, besideFlower } from '../world/path';
import { FLOWER_H, SELLER_H } from '../world/placement';
import { imageSize, type Art } from '../art/loader';
import { drawFaded, drawSpriteFaded, type Patch } from '../render/fade';
import { toGame, type Scene } from '../render/loop';
import { createButterflies, type Wildlife } from '../life/wildlife';
import { createPeople, type Villager } from '../life/people';
import { greyCores } from '../world/posts';
import { drawBubble } from '../ui/bubble';
import { drawCartGifts, drawHeap, drawGift } from '../render/gifts';
import { assetDef } from '../art/manifest';
import { rng } from '../rng';
import { pluck } from '../audio/sound';

export interface Game {
  state: GameState; set(next: GameState): void; art: Art;
  held(): { dx: number; dy: number }; time(): number;
  /** True while the game ignores the player (fades, the arrival, the last morning, the ending). */
  locked(): boolean;
}

type Dir = 'front' | 'back' | 'left' | 'right';
type Point = { x: number; y: number };
/** Where she is walking: the waypoints left, and how long she has made almost no headway. */
type Route = { path: Point[]; stuck: number };
type Mode =
  | { kind: 'free' }
  | { kind: 'returning'; wait: number; route: Route; clock: number }
  | { kind: 'returned' }
  | { kind: 'arrival'; t: number; done: () => void }
  | { kind: 'hold'; t: number; done: () => void };

const CART_W = 150, CART_H = 135;
const WALK_FPS = 7, BOB = 5, SHADOW_RX = 26, SHADOW_RY = 8;
const SWAY_RADIANS = 3 * Math.PI / 180;
const HIT_HALF_WIDTH = 30, HIT_ABOVE = 62, HIT_BELOW = 12;   // a flower's clickable box around its base
const STUCK_SECONDS = 0.4, STUCK_SHARE = 0.3;
const RETURN_PAUSE = 0.5, RETURN_GIVE_UP = 20;   // she also waits for the last flower to land
const ARRIVAL_TRAVEL = 10, ARRIVAL_PARKED = 10.6, ARRIVAL_UNFOLD = 11.3, ARRIVAL_TOTAL = 12.3;   // parked, awning unfolded, she steps away
/** Where she walks beside the cart during the arrival; she ends on the town's start. */
const besideCart = (m: TownMap) => ({ dx: m.start.x - m.cartSpot.x, dy: m.start.y - m.cartSpot.y });
const HOLD_SECONDS = 6;
// The day's picked flowers gather at the top right, left of the "i" button's corner: a back row, then a front row.
const GATHERED_H = 40;                         // a gathered flower's height, smaller than one growing (FLOWER_H)
const GATHERED_SLOTS: Point[] = [              // base centres
  { x: 1196, y: 64 }, { x: 1230, y: 64 }, { x: 1264, y: 64 },
  { x: 1213, y: 92 }, { x: 1247, y: 92 }, { x: 1281, y: 92 },
];
const FLIGHT_SECONDS = 0.6, FLIGHT_ARC = 0.18;  // a pick's flight up to its place; the arc's rise, as a share of the distance
const BUTTERFLY_SEED = 301;                  // plus the day
const BUTTERFLY_AREA = { x0: 40, y0: 180, x1: W - 40, y1: 720 };   // the meadow, clear of the screen's edges and below the gathered flowers
// The eight are drawn at her scale (250 high at the cart, SELLER_H here), so the child stays shorter; their treasured thing beside them.
const PERSON_SCALE = SELLER_H / assetDef('seller-front').h, PERSON_BOB = 3, TREASURE_PX = 22, TREASURE_HEIGHT = 0.42;
const CART_SCALE = CART_W / assetDef('cart-open').w;   // the meadow's cart against the street's: its gifts are drawn the same, smaller
// A hole of turned earth where a picked flower stood, drawn in code on the ground; it never fills in.
const HOLE_RX = 15, HOLE_RY = 6, HOLE_CLODS = 5, HOLE = '#4a3a2c', CLOD = '#6e5944';

const DEBUG = import.meta.env.DEV && new URLSearchParams(location.search).has('debug');

const scaledTo = (img: CanvasImageSource, h: number) => { const s = imageSize(img); return { w: s.w * h / s.h, h }; };

function facing(dx: number, dy: number, was: Dir): Dir {
  if (!dx && !dy) return was;
  return Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 'left' : 'right') : (dy < 0 ? 'back' : 'front');
}

/** How grey the ground is at (x, y): the same sum the fade mask makes. */
function groundFadeAt(x: number, y: number, amount: number, patches: Patch[]): number {
  let clear = 1 - Math.min(1, Math.max(0, amount));
  for (const p of patches) {
    const d = Math.hypot(p.x - x, p.y - y), inner = PATCH_RADIUS * 0.55;
    const falloff = d <= inner ? 1 : d >= PATCH_RADIUS ? 0 : (PATCH_RADIUS - d) / (PATCH_RADIUS - inner);
    clear *= 1 - Math.min(1, Math.max(0, p.strength)) * falloff;
  }
  return 1 - clear;
}

/** Point `distance` along a polyline. */
function along(points: Point[], distance: number): { at: Point; dx: number; dy: number } {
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
/** The cart's road in for a town, with a lead-in so the cart starts wholly below the edge. */
function arrivalRoute(m: TownMap): { points: Point[]; length: number } {
  let route = arrivalOf.get(m);
  if (!route) {
    const pts = m.arrivalPath.map(([x, y]) => ({ x, y }));
    const points = [{ x: pts[0].x, y: H + CART_H + 20 }, ...pts];
    route = { points, length: points.slice(1).reduce((sum, p, i) => sum + Math.hypot(p.x - points[i].x, p.y - points[i].y), 0) };
    arrivalOf.set(m, route);
  }
  return route;
}

export function createMeadow(game: Game, events: { onReturned(): void }): Scene & {
  playArrival(done: () => void): void;
  holdLastMorning(done: () => void): void;
} {
  const map = () => townMap(game.state.town);
  const pos: Point = { x: map().start.x, y: map().start.y };
  let dir: Dir = 'front', walking = 0, moving = false;
  let target: (Route & { flower: number | null }) | null = null;
  let mode: Mode = { kind: 'free' };
  let cart = { x: map().cartSpot.x, y: map().cartSpot.y, id: 'cart-open' };   // parked in the meadow, awning up, every morning
  const pickedAt = new Map<number, number>();

  const ground = document.createElement('canvas');
  ground.width = W; ground.height = H;
  const gctx = ground.getContext('2d')!;
  let groundKey = '';

  let boundCanvas: HTMLCanvasElement | null = null, hover: Point | null = null, cursor = '';

  // Today's butterflies and people, rebuilt when the town or the day changes.
  // The butterflies keep out of the grey around every picked flower, today's included: one of each kind still standing,
  // leaving when the last of its kind is picked, and all of them when one flower is left (`hush`).
  const greyCircles = () => game.state.flowers.filter(f => f.pickedDay !== null).map(f => ({ x: f.x, y: f.y, r: PATCH_RADIUS }));
  const stays = (type: number) => kindLeft(game.state, type) && !hush(game.state);
  let wildKey = '', butterflies: Wildlife = createButterflies(0, 0);
  let people = createPeople(0, 0, map(), 0);
  const wildlifeForToday = () => {
    const { day, town, served } = game.state, key = `${town}|${day}`;
    if (key === wildKey) return;
    wildKey = key;
    const types = Array.from({ length: FLOWER_TYPES }, (_, t) => t).filter(stays);
    butterflies = createButterflies(types.length, BUTTERFLY_SEED + day, BUTTERFLY_AREA, greyCircles, { types, left: stays });
    people = createPeople(day, served, map(), PEOPLE_SEED + day);
  };
  wildlifeForToday();

  /** Today's picks on their way up to the top right: which gathered place, from where, and for how long so far. */
  let flights: { slot: number; type: number; from: Point; t: number }[] = [];
  const landing = () => flights.some(f => f.t < FLIGHT_SECONDS);

  const interactive = () => mode.kind === 'free' && game.state.phase === 'morning' && !game.locked();

  const flowerAt = (x: number, y: number): Flower | null => {
    let best: Flower | null = null, bestD = Infinity;
    for (const f of game.state.flowers) {
      // Lucy's flower, until it is the last, is not one to click: no pointer, and a click there is a plain walk.
      if (!canPick(game.state, f.id) || Math.abs(f.x - x) >= HIT_HALF_WIDTH || y <= f.y - HIT_ABOVE || y >= f.y + HIT_BELOW) continue;
      const d = Math.hypot(f.x - x, f.y - HIT_ABOVE / 2 - y);
      if (d < bestD) { bestD = d; best = f; }
    }
    return best;
  };

  const pickFlower = (id: number) => {
    const before = game.state, next = pick(before, id);
    if (next === before) return;
    pickedAt.set(id, game.time());
    const f = before.flowers.find(x => x.id === id)!;
    flights.push({ slot: next.basket.length - 1, type: f.type, from: { x: f.x, y: f.y }, t: 0 });
    game.set(next);
    pluck();
  };

  /** Walks along (dx, dy) for dt; returns how far she actually went. */
  const walk = (dx: number, dy: number, dt: number): number => {
    const next = step(pos, dx, dy, dt, map()), moved = Math.hypot(next.x - pos.x, next.y - pos.y);
    pos.x = next.x; pos.y = next.y;
    dir = facing(dx, dy, dir);
    if (dt > 0) moving = true;
    return moved;
  };

  /**
   * Walks her along a route for dt. A waypoint she cannot make headway towards
   * for a moment is given up. Returns true once no waypoints are left.
   */
  const follow = (route: Route, dt: number): boolean => {
    while (route.path.length && Math.hypot(route.path[0].x - pos.x, route.path[0].y - pos.y) < 1) route.path.shift();
    const next = route.path[0];
    if (!next) return true;
    const dx = next.x - pos.x, dy = next.y - pos.y, d = Math.hypot(dx, dy);
    const t = Math.min(dt, d / PLAYER_SPEED), moved = walk(dx, dy, t);
    route.stuck = moved < PLAYER_SPEED * t * STUCK_SHARE ? route.stuck + dt : 0;
    if (route.stuck > STUCK_SECONDS) { route.path.shift(); route.stuck = 0; }
    return route.path.length === 0;
  };

  const reachTarget = () => {
    const t = target!;
    target = null;
    if (t.flower === null) return;
    const f = game.state.flowers.find(x => x.id === t.flower);
    if (f && f.pickedDay === null && Math.hypot(f.x - pos.x, f.y - pos.y) <= PICK_RADIUS) pickFlower(f.id);
  };

  const patches = (s: GameState): Patch[] => {
    const now = game.time();
    return s.flowers.filter(f => f.pickedDay !== null).map(f => {
      const at = f.pickedDay === s.day ? pickedAt.get(f.id) : undefined;
      return { x: f.x, y: f.y, strength: at === undefined ? 1 : Math.min(1, Math.max(0, (now - at) / PATCH_FADE_SECONDS)) };
    });
  };

  /** A sprite drawn as the ground is at its base: by `groundFadeAt`, with its base centre at (x, y). */
  const drawProp = (ctx: CanvasRenderingContext2D, id: string, x: number, y: number, amount: number, ps: Patch[]) => {
    const { w, h } = assetDef(id);
    drawSpriteFaded(ctx, game.art.get(id), game.art.faded(id), groundFadeAt(x, y, amount, ps), x - w / 2, y - h, w, h);
  };

  /** Lucy's patch: seeded, then sprouting the day before it blooms, then the bare bed (under her flower, and once it is gone). */
  const patchStage = (s: GameState) => {
    const f = s.flowers.find(x => x.id === LUCY_FLOWER);
    if (f && f.pickedDay === null && !bloomed(s.day)) return s.day < LUCY_BLOOM_DAY - 1 ? 0 : 1;
    return 2;
  };

  const drawHole = (ctx: CanvasRenderingContext2D, f: Flower) => {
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
  };

  /** The background, every visible decay overlay, Lucy's patch and a hole where each picked flower stood; recomposed only when something changed. */
  const composeGround = () => {
    const s = game.state, m = map(), amount = 1 - colourLevel(s), ps = patches(s);
    const key = `${s.town}|${m.background}|${s.day}|${amount}|${ps.map(p => `${p.x},${p.y},${p.strength.toFixed(3)}`).join(';')}`;
    if (key === groundKey) return;
    groundKey = key;
    drawFaded(gctx, game.art.get(m.background), game.art.faded(m.background), amount, ps);
    for (const spot of m.decaySpots) {
      if (!isRunDown({ x: spot.ax, y: spot.ay }, s)) continue;
      const id = `decay-${spot.kind}`;
      drawSpriteFaded(gctx, game.art.get(id), game.art.faded(id), groundFadeAt(spot.x, spot.y, amount, ps), spot.x - spot.w / 2, spot.y - spot.h / 2, spot.w, spot.h);
    }
    const patch = m.owned.find(o => o.kind === 'patch');
    if (patch) drawProp(gctx, `prop-patch-${patchStage(s)}`, patch.x, patch.y + 6, amount, ps);
    const box = m.owned.findIndex(o => o.kind === 'box');   // the owned three are flowers 0, 1, 2: an emptied window box shows no hole
    for (const f of s.flowers) if (f.pickedDay !== null && f.id !== box) drawHole(gctx, f);
  };

  const bindPointer = (canvas: HTMLCanvasElement) => {
    boundCanvas = canvas;
    canvas.addEventListener('pointermove', e => { hover = toGame(canvas, e.clientX, e.clientY); });
    canvas.addEventListener('pointerleave', () => { hover = null; });
  };

  const setCursor = (canvas: HTMLCanvasElement) => {
    const want = interactive() && hover && flowerAt(hover.x, hover.y) ? 'pointer' : 'default';
    if (want !== cursor) { cursor = want; canvas.style.cursor = want; }
  };

  const drawFlower = (ctx: CanvasRenderingContext2D, f: Flower, t: number) => {
    const img = game.art.get(`flower-${f.type}`), { w, h } = scaledTo(img, FLOWER_H);
    const rhythm = 1.3 + ((f.id * 0.618) % 1) * 0.9, phase = f.id * 2.399;
    ctx.save();
    ctx.translate(f.x, f.y);
    ctx.rotate(Math.sin(t * rhythm + phase) * SWAY_RADIANS);
    ctx.drawImage(img, -w / 2, -h, w, h);
    ctx.restore();
  };

  const sellerRect = () => {
    const id = moving ? `seller-walk-${dir}-${Math.floor(walking * WALK_FPS) % 2}` : `seller-empty-${dir}`;
    const img = game.art.get(id), { w, h } = scaledTo(img, SELLER_H);
    const bob = moving ? (Math.floor(walking * WALK_FPS) % 2) * BOB : 0;
    return { img, x: Math.round(pos.x - w / 2), y: Math.round(pos.y - h + 4 - bob), w: Math.round(w), h };
  };

  /** Redraws, from the ground canvas, whatever stands in front of someone whose sprite is `r` and whose feet are at `feetY`. */
  const drawOccludersOver = (ctx: CanvasRenderingContext2D, r: { x: number; y: number; w: number; h: number }, feetY: number) => {
    for (const o of map().occluders) {
      if (o.baseY <= feetY) continue;
      const xs = o.poly.map(p => p[0]), ys = o.poly.map(p => p[1]);
      if (Math.max(...xs) < r.x || Math.min(...xs) > r.x + r.w || Math.max(...ys) < r.y || Math.min(...ys) > r.y + r.h) continue;
      ctx.save();
      ctx.beginPath(); ctx.rect(r.x, r.y, r.w, feetY + SHADOW_RY - r.y); ctx.clip();   // down to the bottom of the shadow
      ctx.beginPath(); o.poly.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.closePath(); ctx.clip();
      ctx.drawImage(ground, 0, 0);
      ctx.restore();
    }
  };

  /** Her, then whatever she is behind redrawn over her. */
  const drawSeller = (ctx: CanvasRenderingContext2D) => {
    const r = sellerRect();
    ctx.fillStyle = 'rgba(0,0,0,0.2)';
    ctx.beginPath(); ctx.ellipse(pos.x, pos.y, SHADOW_RX, SHADOW_RY, 0, 0, Math.PI * 2); ctx.fill();
    ctx.drawImage(r.img, r.x, r.y, r.w, r.h);
    drawOccludersOver(ctx, r, pos.y);
  };

  const personSize = (p: Villager) => { const def = assetDef(`villager-${p.person}`); return { w: Math.round(def.w * PERSON_SCALE), h: Math.round(def.h * PERSON_SCALE) }; };

  /** One of the eight, faded and worn as the villagers fade, with their treasured thing beside them in full colour; then whatever they are behind. */
  const drawPerson = (ctx: CanvasRenderingContext2D, p: Villager, i: number, t: number, amount: number) => {
    const day = game.state.day, id = isWorn(p.person, day) ? `villager-worn-${p.person}` : `villager-${p.person}`;
    const { w, h } = personSize(p), side = p.flip ? -1 : 1;
    const bob = p.walking ? (Math.floor(t * WALK_FPS + i * 0.5) % 2) * PERSON_BOB : 0;
    const r = { x: Math.round(p.x - w / 2), y: Math.round(p.y - h + 4 - bob), w, h };
    ctx.save();
    ctx.globalAlpha = p.alpha;
    ctx.fillStyle = 'rgba(0,0,0,0.2)';
    ctx.beginPath(); ctx.ellipse(p.x, p.y, SHADOW_RX * 0.8, SHADOW_RY * 0.8, 0, 0, Math.PI * 2); ctx.fill();
    if (p.flip && !game.art.isPlaceholder(id)) { ctx.translate(2 * p.x, 0); ctx.scale(-1, 1); }   // mirrored about their feet; never a backwards label
    drawSpriteFaded(ctx, game.art.get(id), game.art.faded(id), amount, r.x, r.y, r.w, r.h);
    ctx.restore();
    if (p.treasure) {
      ctx.globalAlpha = p.alpha;
      drawGift(ctx, game.art, p.treasure, p.x + side * (w / 2 + TREASURE_PX / 3), p.y - h * TREASURE_HEIGHT - bob, TREASURE_PX);
      ctx.globalAlpha = 1;
    }
    drawOccludersOver(ctx, { x: r.x - TREASURE_PX, y: r.y, w: r.w + 2 * TREASURE_PX, h: r.h }, p.y);
  };

  /** This town's gifts so far: the same as on the street, on the meadow's smaller cart, following it as it rolls in. */
  const cartGifts = (s: GameState) => (s.day > DAYS ? giftsGiven(DAYS, QUEUE) : giftsGiven(s.day, s.served));

  const drawCart = (ctx: CanvasRenderingContext2D) => {
    drawHeap(ctx, game.art, game.state.townsPlayed, cart, CART_SCALE);
    ctx.drawImage(game.art.get(cart.id), cart.x - CART_W / 2, cart.y - CART_H, CART_W, CART_H);
    drawCartGifts(ctx, game.art, cartGifts(game.state), cart, CART_SCALE);
  };

  /** The day's flowers gathered at the top right; one just picked flies there from the ground on a slight arc, shrinking. */
  const drawGathered = (ctx: CanvasRenderingContext2D) => {
    game.state.basket.slice(0, GATHERED_SLOTS.length).forEach((type, i) => {
      const img = game.art.get(`flower-${type}`), slot = GATHERED_SLOTS[i];
      const flight = flights.find(f => f.slot === i && f.t < FLIGHT_SECONDS);
      let x = slot.x, y = slot.y, h = GATHERED_H;
      if (flight) {
        const u = flight.t / FLIGHT_SECONDS, e = u * u * (3 - 2 * u), a = flight.from;   // eased in and out
        const lift = Math.hypot(slot.x - a.x, slot.y - a.y) * FLIGHT_ARC;
        const cx = (a.x + slot.x) / 2, cy = (a.y + slot.y) / 2 - lift;                 // the arc's control point, above the straight line
        x = (1 - e) * (1 - e) * a.x + 2 * (1 - e) * e * cx + e * e * slot.x;
        y = (1 - e) * (1 - e) * a.y + 2 * (1 - e) * e * cy + e * e * slot.y;
        h = FLOWER_H + (GATHERED_H - FLOWER_H) * e;
      }
      const { w } = scaledTo(img, h);
      ctx.drawImage(img, x - w / 2, y - h, w, h);
    });
  };

  const drawDebug = (ctx: CanvasRenderingContext2D) => {
    const rect = (r: Rect, colour: string, dash: number[] = []) => {
      ctx.setLineDash(dash); ctx.strokeStyle = colour; ctx.strokeRect(r[0], r[1], r[2] - r[0], r[3] - r[1]);
    };
    const m = map();
    ctx.save();
    ctx.lineWidth = 1.5;
    ctx.font = '11px system-ui, sans-serif';
    rect(m.walkBounds, '#fff', [2, 4]);
    rect(m.plantBounds, '#9f9', [2, 4]);
    for (const r of m.noPlant) rect(r, 'rgba(255,220,0,0.7)', [6, 4]);
    for (const r of m.solids) rect(r, '#f22');
    ctx.setLineDash([]);
    for (const o of m.occluders) {
      ctx.strokeStyle = '#0ff';
      ctx.beginPath(); o.poly.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.closePath(); ctx.stroke();
      const xs = o.poly.map(p => p[0]);
      ctx.strokeStyle = '#08f';
      ctx.beginPath(); ctx.moveTo(Math.min(...xs), o.baseY); ctx.lineTo(Math.max(...xs), o.baseY); ctx.stroke();
    }
    for (const s of m.decaySpots) {
      const down = isRunDown({ x: s.ax, y: s.ay }, game.state);
      ctx.strokeStyle = '#f0f';
      if (down) { ctx.fillStyle = 'rgba(255,0,255,0.25)'; ctx.fillRect(s.x - s.w / 2, s.y - s.h / 2, s.w, s.h); }
      ctx.strokeRect(s.x - s.w / 2, s.y - s.h / 2, s.w, s.h);
      if (s.ax !== s.x || s.ay !== s.y) { ctx.beginPath(); ctx.moveTo(s.x, s.y); ctx.lineTo(s.ax, s.ay); ctx.stroke(); }
      ctx.fillStyle = '#f0f'; ctx.fillRect(s.ax - 2, s.ay - 2, 4, 4);
      ctx.fillStyle = '#fff'; ctx.fillText(s.kind, s.x - s.w / 2 + 2, s.y - s.h / 2 + 11);
    }
    for (const f of game.state.flowers) {
      ctx.strokeStyle = f.pickedDay === null ? 'rgba(255,255,255,0.35)' : 'rgba(0,0,0,0.6)';
      ctx.beginPath(); ctx.arc(f.x, f.y, PATCH_RADIUS, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = f.pickedDay === null ? '#fff' : '#000';
      ctx.fillRect(f.x - 2, f.y - 2, 4, 4);
      ctx.fillText(f.pickedDay === null ? `${f.id}` : `${f.id} d${f.pickedDay}`, f.x + 4, f.y + 12);
    }
    for (const p of m.posts) {
      ctx.strokeStyle = '#6cf';
      ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.door.x, p.door.y); ctx.stroke();
      ctx.fillStyle = '#6cf'; ctx.fillRect(p.x - 3, p.y - 3, 6, 6); ctx.fillText(`post ${p.person}`, p.x + 5, p.y + 12);
    }
    ctx.setLineDash([3, 3]); ctx.strokeStyle = 'rgba(255,90,90,0.7)';
    for (const c of greyCores(game.state)) { ctx.beginPath(); ctx.arc(c.x, c.y, c.r, 0, Math.PI * 2); ctx.stroke(); }
    ctx.setLineDash([]);
    rect([pos.x - FEET_HALF_WIDTH, pos.y - FEET_DEPTH, pos.x + FEET_HALF_WIDTH, pos.y], '#ff0');
    ctx.fillStyle = '#fff';
    ctx.fillText(`${Math.round(pos.x)}, ${Math.round(pos.y)}  town ${game.state.town}  day ${game.state.day} ${game.state.phase}${hover ? `  pointer ${Math.round(hover.x)}, ${Math.round(hover.y)}` : ''}`, 8, H - 8);
    ctx.restore();
  };

  const updateFree = (dt: number) => {
    const held = game.held();
    if (held.dx || held.dy) { target = null; walk(held.dx, held.dy, dt); return; }
    if (target && follow(target, dt)) reachTarget();
  };

  const updateReturning = (m: Extract<Mode, { kind: 'returning' }>, dt: number) => {
    m.clock += dt;
    if (m.wait > 0 || landing()) { m.wait -= dt; return; }
    const { start } = map();
    if (m.clock > RETURN_GIVE_UP) { pos.x = start.x; pos.y = start.y; m.route.path = []; }   // never leave the day hanging
    if (!follow(m.route, dt)) return;
    pos.x = start.x; pos.y = start.y;
    dir = 'front';
    mode = { kind: 'returned' };
    events.onReturned();
  };

  const updateArrival = (m: Extract<Mode, { kind: 'arrival' }>, dt: number) => {
    m.t += dt;
    const town = map(), route = arrivalRoute(town), beside = besideCart(town);
    const u = Math.min(1, m.t / ARRIVAL_TRAVEL), eased = 1 - Math.pow(1 - u, 1.8);
    const { at } = along(route.points, eased * route.length);
    const was = { ...pos };
    cart = { x: at.x, y: at.y, id: m.t < ARRIVAL_PARKED ? 'cart-travel' : m.t < ARRIVAL_UNFOLD ? 'cart-closed' : 'cart-open' };
    pos.x = at.x + beside.dx; pos.y = at.y + beside.dy;
    const dx = pos.x - was.x, dy = pos.y - was.y;
    if (u < 1 && dt > 0 && Math.hypot(dx, dy) > 0.01) { dir = facing(dx, dy, dir); moving = true; } else if (u >= 1) dir = 'front';
    if (m.t >= ARRIVAL_TOTAL) {
      cart = { x: town.cartSpot.x, y: town.cartSpot.y, id: 'cart-open' };
      pos.x = town.start.x; pos.y = town.start.y;
      mode = { kind: 'free' };
      m.done();
    }
  };

  return {
    enter() {
      cursor = '';                                                     // another scene may have set it since
      wildlifeForToday();
      if (mode.kind === 'arrival' || mode.kind === 'hold') return;   // a scripted sequence already set her up
      const m = map();
      pos.x = m.start.x; pos.y = m.start.y;
      dir = 'front'; walking = 0; moving = false; target = null;
      cart = { x: m.cartSpot.x, y: m.cartSpot.y, id: 'cart-open' };
      mode = { kind: 'free' };
      pickedAt.clear();
      flights = [];
      groundKey = '';
    },

    update(dt) {
      moving = false;
      butterflies.update(dt);
      people.update(mode.kind === 'arrival' ? 0 : dt, greyCores(game.state), pos);   // standing still, saying nothing, while the cart rolls in
      for (const f of flights) f.t += dt;
      if (game.state.phase === 'return' && mode.kind === 'free') {
        target = null;
        mode = { kind: 'returning', wait: RETURN_PAUSE, route: { path: findPath(pos, map().start, map()), stuck: 0 }, clock: 0 };
      }
      if (mode.kind === 'free' && game.state.phase === 'morning') updateFree(dt);
      else if (mode.kind === 'returning') updateReturning(mode, dt);
      else if (mode.kind === 'arrival') updateArrival(mode, dt);
      else if (mode.kind === 'hold') {
        mode.t += dt;
        if (mode.t >= HOLD_SECONDS) { const done = mode.done; mode = { kind: 'free' }; done(); }
      }
      walking = moving ? walking + dt : 0;
    },

    draw(ctx) {
      if (boundCanvas !== ctx.canvas) bindPointer(ctx.canvas);
      composeGround();
      ctx.drawImage(ground, 0, 0);
      const t = game.time();
      const items: { y: number; draw: () => void }[] = [];
      const s = game.state, amount = 1 - colourLevel(s), ps = patches(s);
      for (const f of s.flowers) {
        if (f.pickedDay !== null || (f.id === LUCY_FLOWER && !bloomed(s.day))) continue;   // before it blooms, her patch shows seeds or a sprout
        items.push({ y: f.y, draw: () => drawFlower(ctx, f, t) });
      }
      // The grave stone stands behind its flower, the window box in front of its stems; both stay, empty, once it is picked.
      for (const o of map().owned) {
        if (o.kind === 'grave') items.push({ y: o.y - 1, draw: () => drawProp(ctx, 'prop-grave', o.x, o.y - 4, amount, ps) });
        if (o.kind === 'box') items.push({ y: o.y + 1, draw: () => drawProp(ctx, 'prop-box', o.x, o.y + 4, amount, ps) });
      }
      items.push({ y: cart.y, draw: () => drawCart(ctx) });
      items.push({ y: pos.y, draw: () => drawSeller(ctx) });
      const faded = amount * PEOPLE_FADE, folk = people.list();
      folk.forEach((p, i) => items.push({ y: p.y, draw: () => drawPerson(ctx, p, i, t, faded) }));
      items.sort((a, b) => a.y - b.y).forEach(i => i.draw());
      butterflies.draw(ctx, game.art);
      if (mode.kind !== 'arrival') for (const p of folk) if (p.bubble) drawBubble(ctx, p.bubble, p.x, p.y - personSize(p).h + 4, p.alpha);
      drawGathered(ctx);
      if (DEBUG) drawDebug(ctx);
      setCursor(ctx.canvas);
    },

    act() {
      if (!interactive()) return;
      let best: Flower | null = null, bestD = PICK_RADIUS;
      for (const f of game.state.flowers) {
        if (!canPick(game.state, f.id)) continue;   // Lucy's flower, until it is the last, never takes the press from one in reach
        const d = Math.hypot(f.x - pos.x, f.y - pos.y);
        if (d <= bestD) { bestD = d; best = f; }
      }
      if (best) pickFlower(best.id);
    },

    walkTo(x, y) {
      if (!interactive()) return;
      const f = flowerAt(x, y);
      const goal = f ? besideFlower(f) : { x, y };
      target = { path: findPath(pos, goal, map()), stuck: 0, flower: f ? f.id : null };
    },

    playArrival(done) {
      target = null;
      mode = { kind: 'arrival', t: 0, done };
      updateArrival(mode, 0);
    },

    holdLastMorning(done) {
      target = null;
      const { start } = map();
      pos.x = start.x; pos.y = start.y; dir = 'front';
      mode = { kind: 'hold', t: 0, done };
    },
  };
}
