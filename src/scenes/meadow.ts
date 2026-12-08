/**
 * The morning: she walks the meadow and picks flowers. The ground greys around
 * every pick; spots near flowers picked on earlier days show their disrepair.
 * Also the arrival (the cart rolling in) and the held last morning. Everything
 * about the ground comes from the current town's map. Whoever is out today
 * stands at their post with their treasured thing, talking in speech bubbles
 * and stepping back from the grey; butterflies keep to the colour and leave
 * with the last of their kind; each picked flower flies to her cart,
 * where the day's flowers stand on the shelf, and leaves a hole where it stood.
 */
import {
  W, H, DAYS, PER_DAY, QUEUE, PICK_RADIUS, PATCH_RADIUS, PATCH_FADE_SECONDS, PLAYER_SPEED, PEOPLE_FADE, PEOPLE_SEED, KITE_SEED, LUCY_FLOWER,
  ARRIVAL_TOTAL, PICK_FLIGHT_SECONDS, PICK_FLIGHT_ARC, RETURN_PAUSE, RETURN_GIVE_UP, LAST_MORNING_HOLD, LAST_MORNING_LOOKS, FIDDLE_FPS, KNIT_FPS, KNIT_SCALE,
} from '../config';
import { pick, type GameState, type Flower } from '../state/game';
import { bloomed, canPick, catCount, colourLevel, isRunDown, isWorn, colourLeft, frogOut } from '../state/rules';
import { giftsGiven, hush } from '../story/story';
import type { Rect } from '../world/meadow';
import { townMap } from '../world/towns';
import { step, FEET_HALF_WIDTH, FEET_DEPTH } from '../world/movement';
import { findPath, besideFlower } from '../world/path';
import { FLOWER_H, SELLER_H } from '../world/placement';
import type { Art } from '../art/loader';
import type { Patch } from '../render/fade';
import { toGame, type Scene } from '../render/loop';
import {
  WALK_FPS, arrivalPose, createGround, drawCart as drawMeadowCart, drawPerson as drawFigure, drawSeller as drawHer,
  drawTreasureAt, facing, handOf, ownedProps, shelfPlace, townLife, patchesOf, personSize, scaledTo, type Dir, type Item, type Point,
  appleTreeBox, GRAVE_STONE,
} from '../render/meadow';
import { createButterflies, BUTTERFLY_TINTS, type Wildlife } from '../life/wildlife';
import { createAmbient } from '../life/ambient';
import { createPeople, type Villager } from '../life/people';
import { greyCores } from '../world/posts';
import { drawBubble, type Rect as Box } from '../ui/bubble';
import { drawNameTag } from '../ui/nametag';
import { assetDef } from '../art/manifest';
import { CAT_NAMES, THING_NAMES, hoverFlowerName } from '../content/names';
import { pluck } from '../audio/sound';
import { tickLayers, touchCat, touchFrog } from '../audio/layers';
import { levelsFor, beeFlowers } from '../story/sound';
import { drawBees } from '../life/bees';
import { createKite } from '../life/kite';
import { CAST } from '../story/script';
import { hasTreasure } from '../story/story';
import { DEBUG } from '../debug';

export interface Game {
  state: GameState; set(next: GameState): void; art: Art;
  held(): { dx: number; dy: number }; time(): number;
  /** True while the game ignores the player (fades, the arrival, the last morning, the ending). */
  locked(): boolean;
}

/** Where she is walking: the waypoints left, and how long she has made almost no headway. */
type Route = { path: Point[]; stuck: number };
type Mode =
  | { kind: 'free' }
  | { kind: 'returning'; wait: number; route: Route; clock: number }
  | { kind: 'returned' }
  | { kind: 'arrival'; t: number; done: () => void }
  | { kind: 'hold'; t: number; done: () => void };

const SWAY_RADIANS = 3 * Math.PI / 180;
const FROG_HIT = 24;                                          // px round the frog that a press counts as on it
const HIVE_HIT = { w: 44, h: 50 };                             // a hive, on its base
const HIT_HALF_WIDTH = 30, HIT_ABOVE = 62, HIT_BELOW = 12;   // a flower's clickable box around its base
const STUCK_SECONDS = 0.4, STUCK_SHARE = 0.3;
const KITE_PX = 52;                          // her kite, in the air and in her hand alike: a little bigger than her head
const AMBIENT_SEED = 977;                    // plus the day and the town
const BUTTERFLY_SEED = 301;                  // plus the day
const BUTTERFLY_AREA = { x0: 40, y0: 180, x1: W - 40, y1: 720 };   // the meadow, clear of the screen's edges
const PERSON_BOB = 3;
const KITE_OWNER = CAST.find(c => c.treasure === 'kite')!.id;
const EASEL_OWNER = CAST.find(c => c.treasure === 'paintbox')!.id;
/** Whose treasured thing is not shown in the meadow at all: Peter's honey, Anne's book, John's watch and Sally's ribbon. */
const UNSHOWN = ['honey', 'book', 'watch', 'ribbon'].map(g => CAST.find(c => c.treasure === g)!.id);
const FIDDLE_OWNER = CAST.find(c => c.treasure === 'fiddle')!.id;
const KNITTER = CAST.find(c => c.treasure === 'booties')!.id;
/** How near her bench Mary must stand to be sitting on it. */
const ON_BENCH = 24;
const KITE_STRING = 'rgba(70, 55, 40, 0.75)';

export function createMeadow(game: Game, events: { onReturned(): void }): Scene & {
  playArrival(done: () => void): void;
  /** An arrival under way is over at once, with the cart open at its spot and her beside it; its `done` is never called. */
  endArrival(): void;
  holdLastMorning(done: () => void): void;
} {
  const map = () => townMap(game.state.town);
  const pos: Point = { x: map().start.x, y: map().start.y };
  let dir: Dir = 'front', walking = 0, moving = false;
  let target: (Route & { flower: number | null }) | null = null;
  let mode: Mode = { kind: 'free' };
  let cart = { x: map().cartSpot.x, y: map().cartSpot.y, id: 'cart-open' };   // parked in the meadow, awning up, every morning
  const pickedAt = new Map<number, number>();

  const ground = createGround(game.art);

  let boundCanvas: HTMLCanvasElement | null = null, hover: Point | null = null, cursor = '';

  // Today's butterflies and people, rebuilt when the town or the day changes.
  // The butterflies keep out of the grey around every picked flower, today's included: one of each kind still standing,
  // leaving when the last of its kind is picked, and all of them when one flower is left (`hush`).
  const greyCircles = () => game.state.flowers.filter(f => f.pickedDay !== null).map(f => ({ x: f.x, y: f.y, r: PATCH_RADIUS }));
  const stays = (colour: number) => colourLeft(game.state, colour) && !hush(game.state);
  let wildKey = '', butterflies: Wildlife = createButterflies(0, 0), ambient = createAmbient(0, map(), false);
  let people = createPeople(0, 0, map(), 0);
  // Who each showing bubble keeps off, fixed as it appears so it does not shift about while it is read.
  const bubbleAvoid = new Map<number, { text: string; avoid: Box[] }>();
  const bodyBox = (x: number, y: number, w: number, h: number): Box => ({ x0: x - w / 2, y0: y - h, x1: x + w / 2, y1: y });
  const drawBubbles = (ctx: CanvasRenderingContext2D, folk: Villager[]) => {
    for (const [person, b] of bubbleAvoid) if (folk.find(p => p.person === person)?.bubble !== b.text) bubbleAvoid.delete(person);
    for (const p of folk) {
      if (!p.bubble) continue;
      let b = bubbleAvoid.get(p.person);
      if (!b) {
        const others = folk.filter(o => o !== p).map(o => { const { w, h } = personSize(o.person); return bodyBox(o.x, o.y, w, h); });
        b = { text: p.bubble, avoid: [...others, bodyBox(pos.x, pos.y, SELLER_H * 0.5, SELLER_H)] };
        bubbleAvoid.set(p.person, b);
      }
      drawBubble(ctx, p.bubble, p.x, p.y - personSize(p.person).h + 4, p.alpha, b.avoid);
    }
  };
  // Lucy's kite: she flies it away from her own door, so it never crosses her cottage.
  const kiteHand = (-handOf({ person: KITE_OWNER, x: 0, y: 0, flip: false, alpha: 1 }).y);
  let kite = createKite(0, kiteHand);
  const kiteAway = () => { const post = map().posts.find(p => p.person === KITE_OWNER)!; return post.x >= post.door.x ? 1 : -1; };
  /** Lucy as she is drawn: standing, she faces the way her kite goes. */
  const facingKite = (p: Villager): Villager => (p.person === KITE_OWNER && !p.walking && !p.bubble ? { ...p, flip: kiteAway() < 0 } : p);
  const wildlifeForToday = () => {
    const { day, town, served } = game.state, key = `${town}|${day}`;
    if (key === wildKey) return;
    wildKey = key;
    const types = BUTTERFLY_TINTS.map((_, colour) => colour).filter(stays);
    butterflies = createButterflies(types.length, BUTTERFLY_SEED + day, BUTTERFLY_AREA, greyCircles, { types, left: stays });
    ambient = createAmbient(AMBIENT_SEED + day + 10 * town, map(), catCount(day) > 0, greyCircles);   // the cat keeps the street's days, and out of the grey
    people = createPeople(day, served, map(), PEOPLE_SEED + day);
    kite = createKite(KITE_SEED + day, kiteHand);
  };
  wildlifeForToday();

  /** Today's picks on their way up to the top right: which gathered place, from where, and for how long so far. */
  let flights: { slot: number; type: number; from: Point; t: number }[] = [];
  const landing = () => flights.some(f => f.t < PICK_FLIGHT_SECONDS);

  const interactive = () => mode.kind === 'free' && game.state.phase === 'morning' && !game.locked();

  const flowerAt = (x: number, y: number): Flower | null => {
    let best: Flower | null = null, bestD = Infinity;
    for (const f of game.state.flowers) {
      // Lucy's flower, before the last day, is not one to click: no pointer, and a click there is a plain walk.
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

  /** Today's picks grey in over PATCH_FADE_SECONDS; earlier days' are full. */
  const patches = (s: GameState): Patch[] => {
    const now = game.time();
    return patchesOf(s.flowers, f => {
      const at = f.pickedDay === s.day ? pickedAt.get(f.id) : undefined;
      return at === undefined ? 1 : Math.min(1, Math.max(0, (now - at) / PATCH_FADE_SECONDS));
    });
  };

  /** The ground: the background, every visible decay overlay, Lucy's patch and a hole where each picked flower stood. */
  const composeGround = () => { const s = game.state; ground.compose(s, map(), 1 - colourLevel(s), patches(s)); };

  const bindPointer = (canvas: HTMLCanvasElement) => {
    boundCanvas = canvas;
    // A finger has nothing to hover with: only a mouse or a pen shows names and the pointing hand.
    canvas.addEventListener('pointermove', e => { hover = e.pointerType === 'touch' ? null : toGame(canvas, e.clientX, e.clientY); });
    canvas.addEventListener('pointerleave', () => { hover = null; });
  };

  /** Whoever of `folk` (x, y) is on: the one nearest the front. */
  const personAt = (folk: Villager[], x: number, y: number): Villager | undefined =>
    folk.filter(p => { const { w, h } = personSize(p.person); return p.alpha > 0.5 && Math.abs(x - p.x) <= w / 2 && y <= p.y && y >= p.y - h; }).sort((a, b) => b.y - a.y)[0];

  /** The name of whoever, or whatever flower, the pointer rests on: the one nearest the front; a person before a flower. */
  const hoverName = (folk: Villager[]): string | null => {
    if (!hover || mode.kind === 'arrival') return null;
    const { x, y } = hover;
    const over = personAt(folk, x, y);
    if (over) return CAST[over.person].name;
    const s = game.state;
    const flower = s.flowers.filter(f => f.pickedDay === null && (f.id !== LUCY_FLOWER || bloomed(s.day)) && Math.abs(f.x - x) < HIT_HALF_WIDTH && y > f.y - HIT_ABOVE && y < f.y + HIT_BELOW)
      .sort((a, b) => Math.hypot(a.x - x, a.y - HIT_ABOVE / 2 - y) - Math.hypot(b.x - x, b.y - HIT_ABOVE / 2 - y))[0];
    if (flower) return hoverFlowerName(flower.type, s.day);
    return thingAt(x, y);
  };
  /** The frog, the cat, Sara's grave stone, Peter's hives or Sara's apple tree at (x, y): its name, or null. */
  const thingAt = (x: number, y: number): string | null => {
    const m = map(), s = game.state;
    if (frogOut(s.day) && Math.abs(x - m.frog.x) <= FROG_HIT && Math.abs(y - m.frog.y) <= FROG_HIT) return THING_NAMES.frog;
    if (ambient.catHit(x, y)) return CAT_NAMES['cat-b'];
    const on = (bx: number, base: number, w: number, h: number) => Math.abs(x - bx) <= w / 2 && y <= base && y >= base - h;
    const grave = m.owned.find(o => o.kind === 'grave'), stone = assetDef('prop-grave');
    if (grave && on(grave.x + GRAVE_STONE.dx, grave.y + GRAVE_STONE.dy, stone.w, stone.h)) return THING_NAMES.grave;
    if ([m.hive, ...m.hives].some(h => on(h.x, h.y, HIVE_HIT.w, HIVE_HIT.h))) return THING_NAMES.hives;
    const tree = appleTreeBox(m, s.day);
    if (on(tree.x, tree.y, tree.w, tree.h)) return THING_NAMES.appleTree;
    return null;
  };
  /** A press on someone says what they have to say today; on the frog, a croak; on the cat, a meow. Whether it landed on any of them. */
  const touch = (x: number, y: number): boolean => {
    const over = personAt(people.list(), x, y);
    if (over) return people.speak(over.person);
    const m = map();
    if (frogOut(game.state.day) && Math.abs(x - m.frog.x) <= FROG_HIT && Math.abs(y - m.frog.y) <= FROG_HIT) { touchFrog(); return true; }
    if (ambient.catHit(x, y)) { touchCat(); return true; }
    return false;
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

  /** Her, then whatever she is behind redrawn over her. */
  const drawSeller = (ctx: CanvasRenderingContext2D) => drawHer(ctx, game.art, ground.canvas, map(), pos, dir, moving, walking);

  /** One of the eight, faded and worn as the villagers fade, with their treasured thing beside them in full colour; then whatever they are behind. */
  const drawPerson = (ctx: CanvasRenderingContext2D, p: Villager, i: number, t: number, amount: number) => {
    const bob = p.walking ? (Math.floor(t * WALK_FPS + i * 0.5) % 2) * PERSON_BOB : 0;
    // Her kite is in the air; the honey, the book, the watch and the ribbon are not shown in the meadow at all (UNSHOWN).
    let inHand = (p.person === KITE_OWNER && kite.pose().aloft) || UNSHOWN.includes(p.person) ? null : p.treasure;
    const worn = isWorn(p.person, game.state.day);   // never, with today's script (tests/manifest.test.ts)
    let figure = facingKite(p), pose: { pose: string; poseStand?: string; poseH?: number } | undefined;
    // Tom plays his fiddle at his post while he has it; Mary knits on her bench while she has her booties. Each only once the pictures exist.
    const fiddle = `villager-fiddle-${FIDDLE_OWNER}-${Math.floor(t * FIDDLE_FPS) % 4}`;
    if (p.person === FIDDLE_OWNER && p.treasure && !p.walking && !game.art.isPlaceholder(fiddle)) {
      pose = { pose: fiddle, poseStand: `villager-fiddle-${FIDDLE_OWNER}-0` }; inHand = null;
    }
    if (onBench(p)) {
      const m = map();
      pose = { pose: `villager-knit-${KNITTER}-${Math.floor(t * KNIT_FPS) % 2}`, poseH: personSize(KNITTER).h * KNIT_SCALE };
      figure = { ...figure, x: m.bench.x, y: m.bench.y, flip: false }; inHand = null;
    }
    drawFigure(ctx, game.art, ground.canvas, map(), figure, { worn, amount, bob, treasure: inHand, treasurePx: inHand === 'kite' ? KITE_PX : undefined, walk: p.walking ? { dir: p.dir, seconds: t + i * 0.5 } : undefined, ...pose });
  };
  /** Mary at her post, on her bench, knitting while she has her booties (she is never out without them); once those pictures are made. */
  const onBench = (p: Villager) => p.person === KNITTER && !p.walking && p.treasure !== null && !game.art.isPlaceholder(`villager-knit-${KNITTER}-0`)
    && Math.hypot(p.x - map().bench.x, p.y - map().bench.y) < ON_BENCH;

  /** Lucy's kite in the air or on the grass, on its string from her hand. */
  const drawKite = (ctx: CanvasRenderingContext2D, folk: Villager[]) => {
    const lucy = folk.find(p => p.person === KITE_OWNER), pose = kite.pose();
    if (!lucy || !pose.aloft || lucy.treasure === null) return;
    const hand = handOf(facingKite(lucy)), away = kiteAway();
    const at = { x: hand.x + away * pose.dx, y: hand.y - pose.dy };
    ctx.save();
    ctx.globalAlpha = lucy.alpha;
    ctx.strokeStyle = KITE_STRING; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(hand.x, hand.y);
    ctx.quadraticCurveTo((hand.x + at.x) / 2, Math.max(hand.y, at.y) + 6, at.x, at.y);   // the string sags a little
    ctx.stroke();
    ctx.restore();
    drawTreasureAt(ctx, game.art, 'kite', at, away * pose.tilt, lucy.alpha, KITE_PX);
  };

  /** This town's gifts so far: the same as on the street, on the meadow's smaller cart, following it as it rolls in. */
  const cartGifts = (s: GameState) => (s.day > DAYS ? giftsGiven(DAYS, QUEUE) : giftsGiven(s.day, s.served));

  const drawCart = (ctx: CanvasRenderingContext2D) => drawMeadowCart(ctx, game.art, cart, cartGifts(game.state));

  /**
   * The day's flowers on her cart's shelf, as they will stand on the street; one just picked flies there from the
   * ground on a slight arc, shrinking. `flying` picks which: those at rest are drawn with the cart, those in the air over everything.
   */
  const drawGathered = (ctx: CanvasRenderingContext2D, flying: boolean) => {
    game.state.basket.slice(0, PER_DAY).forEach((type, i) => {
      const img = game.art.get(`flower-cut-${type}`), slot = shelfPlace(i, cart);
      const flight = flights.find(f => f.slot === i && f.t < PICK_FLIGHT_SECONDS);
      if (!!flight !== flying) return;
      let x = slot.x, y = slot.y, h = slot.h;
      if (flight) {
        const u = flight.t / PICK_FLIGHT_SECONDS, e = u * u * (3 - 2 * u), a = flight.from;   // eased in and out
        const lift = Math.hypot(slot.x - a.x, slot.y - a.y) * PICK_FLIGHT_ARC;
        const cx = (a.x + slot.x) / 2, cy = (a.y + slot.y) / 2 - lift;                 // the arc's control point, above the straight line
        x = (1 - e) * (1 - e) * a.x + 2 * (1 - e) * e * cx + e * e * slot.x;
        y = (1 - e) * (1 - e) * a.y + 2 * (1 - e) * e * cy + e * e * slot.y;
        h = FLOWER_H + (slot.h - FLOWER_H) * e;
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
    const pose = arrivalPose(map(), m.t), dx = pose.her.x - pos.x, dy = pose.her.y - pos.y;
    cart = pose.cart;
    pos.x = pose.her.x; pos.y = pose.her.y;
    if (pose.moving && dt > 0 && Math.hypot(dx, dy) > 0.01) { dir = facing(dx, dy, dir); moving = true; } else if (!pose.moving) { dir = 'front'; moving = false; }
    if (m.t >= ARRIVAL_TOTAL) {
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
      ground.reset();
    },

    update(dt) {
      moving = false;
      butterflies.update(dt);
      ambient.update(dt, colourLevel(game.state));
      people.update(mode.kind === 'arrival' ? 0 : dt, greyCores(game.state), pos);   // standing still, saying nothing, while the cart rolls in
      const flier = people.list().find(p => p.person === KITE_OWNER);
      kite.update(dt, mode.kind !== 'arrival' && !!flier && flier.treasure !== null && !flier.walking && flier.alpha >= 1);
      for (const f of flights) f.t += dt;
      tickLayers(dt, () => levelsFor(game.state, map(), pos));   // the town as heard from where she stands
      if (game.state.phase === 'return' && mode.kind === 'free') {
        target = null;
        mode = { kind: 'returning', wait: RETURN_PAUSE, route: { path: findPath(pos, map().start, map()), stuck: 0 }, clock: 0 };
      }
      if (mode.kind === 'free' && game.state.phase === 'morning') updateFree(dt);
      else if (mode.kind === 'returning') updateReturning(mode, dt);
      else if (mode.kind === 'arrival') updateArrival(mode, dt);
      else if (mode.kind === 'hold') {
        mode.t += dt;
        const t = mode.t;
        dir = LAST_MORNING_LOOKS.filter(([at]) => t >= at).pop()?.[1] ?? 'front';   // looking both ways: there is nothing left
        if (mode.t >= LAST_MORNING_HOLD) { const done = mode.done; mode = { kind: 'free' }; done(); }
      }
      walking = moving ? walking + dt : 0;
    },

    draw(ctx) {
      if (boundCanvas !== ctx.canvas) bindPointer(ctx.canvas);
      composeGround();
      ctx.drawImage(ground.canvas, 0, 0);
      const t = game.time();
      const items: Item[] = [];
      const s = game.state, amount = 1 - colourLevel(s), ps = patches(s);
      const pondSpot = map().decaySpots.find(d => d.kind === 'pond');
      ambient.drawUnder(ctx, !pondSpot || !isRunDown({ x: pondSpot.ax, y: pondSpot.ay }, s));
      const cat = ambient.cat();
      if (cat) items.push({ y: cat.y, draw: () => cat.draw(ctx, game.art) });
      for (const f of s.flowers) {
        if (f.pickedDay !== null || (f.id === LUCY_FLOWER && !bloomed(s.day))) continue;   // before it blooms, her patch shows only seeds
        items.push({ y: f.y, draw: () => drawFlower(ctx, f, t) });
      }
      const folk = people.list();
      items.push(...ownedProps(ctx, game.art, map(), amount, ps, !hasTreasure(EASEL_OWNER, Math.min(s.day, DAYS), s.day > DAYS ? QUEUE : s.served), folk.some(onBench)), ...townLife(ctx, game.art, map(), s, amount, ps, t));
      items.push({ y: cart.y, draw: () => { drawCart(ctx); drawGathered(ctx, false); } });
      items.push({ y: pos.y, draw: () => drawSeller(ctx) });
      const faded = amount * PEOPLE_FADE;
      folk.forEach((p, i) => items.push({ y: p.y, draw: () => drawPerson(ctx, p, i, t, faded) }));
      const flier = folk.find(p => p.person === KITE_OWNER);
      if (flier) items.push({ y: flier.y + 0.5, draw: () => drawKite(ctx, folk) });   // at her depth: whoever stands nearer is in front of it
      items.sort((a, b) => a.y - b.y).forEach(i => i.draw());
      butterflies.draw(ctx, game.art);
      ambient.drawOver(ctx);
      drawBees(ctx, map().hive, beeFlowers(s, map()), t);
      if (mode.kind !== 'arrival') drawBubbles(ctx, folk);
      drawGathered(ctx, true);
      const named = hoverName(folk);
      if (named && hover) drawNameTag(ctx, named, hover.x, hover.y);
      if (DEBUG) drawDebug(ctx);
      setCursor(ctx.canvas);
    },

    act() {
      if (!interactive()) return;
      let best: Flower | null = null, bestD = PICK_RADIUS;
      for (const f of game.state.flowers) {
        if (!canPick(game.state, f.id)) continue;   // Lucy's flower, before the last day, never takes the press from one in reach
        const d = Math.hypot(f.x - pos.x, f.y - pos.y);
        if (d <= bestD) { bestD = d; best = f; }
      }
      if (best) pickFlower(best.id);
    },

    walkTo(x, y) {
      if (!interactive()) return;
      const f = flowerAt(x, y);
      if (!f && touch(x, y)) return;                // a person, the frog or the cat answers the press: she stays where she is
      const goal = f ? besideFlower(f) : { x, y };
      target = { path: findPath(pos, goal, map()), stuck: 0, flower: f ? f.id : null };
    },

    playArrival(done) {
      target = null;
      mode = { kind: 'arrival', t: 0, done };
      updateArrival(mode, 0);
    },

    endArrival() {
      if (mode.kind !== 'arrival') return;
      updateArrival({ kind: 'arrival', t: ARRIVAL_TOTAL, done() {} }, 0);   // the pose it would have ended on, and she is free
    },

    holdLastMorning(done) {
      target = null;
      const { start } = map();
      pos.x = start.x; pos.y = start.y; dir = 'front';
      mode = { kind: 'hold', t: 0, done };
    },
  };
}
