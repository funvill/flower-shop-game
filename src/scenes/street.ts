/**
 * The afternoon: her cart on the street and eight villagers queuing. One at a
 * time the front villager says a line; six go away with a flower, the last two
 * without, after she says she is sorry; once the cart is empty she droops. The
 * townsfolk breathe, shift and hop while they wait, a little less every day,
 * and they lose colour with the land; she, the cart and the flowers never do.
 */
import { W, H, PER_DAY, PEOPLE_FADE, VILLAGER_SPEED } from '../config';
import { openShop, serveNext, closeShop } from '../state/game';
import { butterflyCount, catCount, colourLevel, grassSway, isWorn, liveliness, streetStage } from '../state/rules';
import { shuffle } from '../rng';
import { VILLAGERS } from '../content/names';
import { linesForDay } from '../content/lines';
import { CART, SELLER, SHELF, QUEUE_Y, STREET_SPOTS, slot } from '../world/street';
import { assetDef } from '../art/manifest';
import { drawFaded, drawSpriteFaded } from '../render/fade';
import type { Scene } from '../render/loop';
import { say, advance } from '../ui/dialogue';
import type { Game } from './meadow';
import { createButterflies, createCats, type Wildlife } from '../life/wildlife';
import { createGrass } from '../life/grass';
import { chime } from '../audio/sound';

const CART_W = 420, CART_H = 380, SELLER_H = 250, FLOWER_H = 130;
const PLACEHOLDER_CART_ALPHA = 0.55;
const ENTER_X = 1460;                                        // where a fresh queue walks in from
const EXIT = { x: -160, y: 700 };
const PITCH = [420, 330, 250, 200, 300, 180, 280, 360];      // each villager's voice, Hz (from the spike)
const SELLER_PITCH = 130;                                    // hers, lower than any villager's

// Timing, from the spike's afternoon().
const FIRST_BEAT = 0.4, SAD_BEAT = 0.7, GONE_BEAT = 0.35, HAPPY_SECONDS = 1.5, AFTER_SALE = 1.6, AFTER_NONE = 0.3, LEAVE_BEAT = 1.0, CLOSE_BEAT = 2.6;
const HOP_HAPPY = 26, WALK_FPS = 7, WALK_BOB = 6;
const HELD_DX = 5, HELD_ABOVE_FEET = 20;                     // the flower in hand: its stem's centre from the sprite's left edge

// Idle life at full liveliness.
const BREATH = 0.025, SHIFT_PX = 5, QUIET = 0.3;             // at liveliness QUIET or less, only breathing
const BREATH_PERIOD = [2.4, 3.3, 2.7, 3.6, 2.55, 3.15, 2.85, 3.45];   // seconds, one per villager, all different
const SHIFT_PERIOD = [5.0, 6.2, 4.6, 6.8, 5.5, 4.9, 6.5, 5.8];
// Fidgets: a hop every HOP_MIN to HOP_MAX seconds, and on its own timer a toe bounce or a lean (the head tipped aside).
const HOP_MIN = 3, HOP_MAX = 6, HOP_PX = 12, HOP_SECONDS = 0.4;
const OTHER_MIN = 4, OTHER_MAX = 8, TOE_PX = 5, TOE_SECONDS = 0.5, LEAN_PX = 3, LEAN_SECONDS = 1.4;
const CHILD = 0, CHILD_RATE = 2;
const BUTTERFLY_SEED = 501;                                  // plus the day
const BUTTERFLY_AREA = { x0: 40, y0: 170, x1: W - 40, y1: 540 };   // over the road, above the dialogue box

const HEART_ROWS = ['.xx.xx.', 'xxxxxxx', 'xxxxxxx', '.xxxxx.', '..xxx..', '...x...'], HEART_CELL = 8, HEART_COLOUR = '#f0607a';
// The heart's mirror for those who go without: the same grid and size, a pale face with a frown.
const SAD_ROWS = ['.xxxxx.', 'xoxxxox', 'xxxxxxx', 'xxoooxx', 'xoxxxox', '.xxxxx.'], SAD_COLOUR = '#86a6dc', SAD_FEATURES = '#2c3550';

// The seller: a lean towards the villager while she speaks; once the cart is empty, lower and stiller.
const SPEAK_LEAN_PX = 6, SPEAK_EASE = 6;
const BREATH_RATE = 2, BREATH_PX = 2, CONCERN_DROP = 4, CONCERN_BREATH = 0.5;

const DEBUG = import.meta.env.DEV && new URLSearchParams(location.search).has('debug');

type Fidget = { kind: 'hop' | 'toe' | 'lean'; t: number; side: 1 | -1 };
const FIDGET_SECONDS = { hop: HOP_SECONDS, toe: TOE_SECONDS, lean: LEAN_SECONDS };
interface Person {
  v: number; x: number; y: number; tx: number; ty: number;
  walking: boolean; walkT: number; leaving: boolean; alpha: number;
  held: number | null; happy: number; sad: number;
  breathPhase: number; shiftPhase: number; nextHop: number; nextOther: number; fidget: Fidget | null;
}

const height = (img: CanvasImageSource): number => (img instanceof HTMLImageElement ? img.naturalHeight : (img as HTMLCanvasElement).height);
const width = (img: CanvasImageSource): number => (img instanceof HTMLImageElement ? img.naturalWidth : (img as HTMLCanvasElement).width);

function drawCells(ctx: CanvasRenderingContext2D, rows: string[], colours: Record<string, string>, x: number, y: number): void {
  rows.forEach((row, r) => [...row].forEach((ch, c) => {
    const colour = colours[ch];
    if (colour) { ctx.fillStyle = colour; ctx.fillRect(x + c * HEART_CELL, y + r * HEART_CELL, HEART_CELL, HEART_CELL); }
  }));
}
const drawHeart = (ctx: CanvasRenderingContext2D, x: number, y: number) => drawCells(ctx, HEART_ROWS, { x: HEART_COLOUR }, x, y);
const drawSadFace = (ctx: CanvasRenderingContext2D, x: number, y: number) => drawCells(ctx, SAD_ROWS, { x: SAD_COLOUR, o: SAD_FEATURES }, x, y);

export function createStreet(game: Game, events: { onClosed(): void }): Scene {
  let people: Person[] = [];
  let leavingFlowers: { type: number; place: number; alpha: number }[] = [];
  let waiters: { ready: () => boolean; resolve: () => void }[] = [];
  let clock = 0, run = 0, closed = false, cursorSet = false;
  let speaking = false, lean = 0;                             // she is apologising; how far she leans, 0 to 1
  let wildDay = 0, butterflies: Wildlife = createButterflies(0, 0), cats: Wildlife = createCats(0), grass = createGrass(0);

  const backdrop = document.createElement('canvas');
  backdrop.width = W; backdrop.height = H;
  const bctx = backdrop.getContext('2d')!;
  let backdropKey = '';

  const until = (ready: () => boolean) => new Promise<void>(resolve => { waiters.push({ ready, resolve }); });
  const wait = (seconds: number) => { const end = clock + seconds; return until(() => clock >= end); };

  const secondsTo = (v: number, min: number, max: number) => (min + Math.random() * (max - min)) / (v === CHILD ? CHILD_RATE : 1);

  const person = (v: number, x: number, tx: number): Person => ({
    v, x, y: QUEUE_Y, tx, ty: QUEUE_Y, walking: false, walkT: 0, leaving: false, alpha: 1, held: null, happy: 0, sad: 0,
    breathPhase: Math.random() * Math.PI * 2, shiftPhase: Math.random() * Math.PI * 2, nextHop: secondsTo(v, HOP_MIN, HOP_MAX), nextOther: secondsTo(v, OTHER_MIN, OTHER_MAX), fidget: null,
  });

  const byVillager = (v: number) => people.find(p => p.v === v)!;
  const atFront = (p: Person) => !p.walking && p.x === slot(0) && p.y === QUEUE_Y;

  /** Serves the whole queue from wherever today's state is; stops if the scene is entered again. */
  const serveAll = async (token: number) => {
    const alive = () => token === run;
    const start = game.state;
    const { thanks, noneLeft, apologies } = linesForDay(start.day);   // the same lines on a reload

    while (alive() && game.state.served < game.state.queue.length) {
      const s = game.state, i = s.served, p = byVillager(s.queue[i]);
      await until(() => atFront(p));
      await wait(FIRST_BEAT);
      if (!alive()) return;

      const selling = s.basket.length > 0;
      // The speaker's head goes in the dialogue box: the villager as they look today, or her.
      const face = game.art.get(isWorn(p.v, s.day) ? `villager-worn-${p.v}` : `villager-${p.v}`);
      if (selling) {
        await say(thanks[i % thanks.length], PITCH[p.v], face);
      } else {
        // Nothing changes in the state until after the villager's answer, so a reload replays all of this.
        const j = Math.max(0, i - PER_DAY);
        speaking = true;
        await say(apologies[j % apologies.length], SELLER_PITCH, game.art.get('seller-concerned-front'));
        speaking = false;
        if (!alive()) return;
        p.sad = HAPPY_SECONDS;
        await wait(SAD_BEAT);
        if (!alive()) return;
        await say(noneLeft[j % noneLeft.length], PITCH[p.v], face);
      }
      if (!alive()) return;

      const place = PER_DAY - game.state.basket.length;
      const sale = serveNext(game.state);
      game.set(sale.state);
      if (sale.flowerType !== null) {
        leavingFlowers.push({ type: sale.flowerType, place, alpha: 1 });
        await wait(GONE_BEAT);
        p.held = sale.flowerType;
        p.happy = HAPPY_SECONDS;
        chime();
        await wait(AFTER_SALE);
      } else {
        await wait(AFTER_NONE);
      }
      if (!alive()) return;

      p.leaving = true;
      p.tx = EXIT.x; p.ty = EXIT.y;
      const st = game.state;
      st.queue.slice(st.served).forEach((v, k) => { byVillager(v).tx = slot(k); });
      await wait(LEAVE_BEAT);
    }
    await wait(CLOSE_BEAT);
    if (!alive() || closed) return;
    game.set(closeShop(game.state));
    closed = true;
    events.onClosed();
  };

  const updatePerson = (p: Person, dt: number) => {
    const dx = p.tx - p.x, dy = p.ty - p.y, d = Math.hypot(dx, dy), sp = VILLAGER_SPEED * dt;
    if (d > sp) { p.x += dx / d * sp; p.y += dy / d * sp; p.walking = true; p.walkT += dt; }
    else { p.x = p.tx; p.y = p.ty; p.walking = false; p.walkT = 0; }
    if (p.happy > 0) p.happy = Math.max(0, p.happy - dt);
    if (p.sad > 0) p.sad = Math.max(0, p.sad - dt);
    if (p.leaving && p.x < 120) p.alpha = Math.max(0, p.alpha - dt * 2);

    if (p.fidget) {
      p.fidget.t += dt;
      if (p.fidget.t >= FIDGET_SECONDS[p.fidget.kind]) p.fidget = null;
    }
    const still = !p.walking && p.happy <= 0 && p.sad <= 0, side = (): 1 | -1 => (Math.random() < 0.5 ? 1 : -1);
    // The hop keeps its own beat: it cuts short a toe bounce or a lean rather than wait for it.
    if ((p.nextHop -= dt) <= 0) {
      p.nextHop = secondsTo(p.v, HOP_MIN, HOP_MAX);
      if (still && p.fidget?.kind !== 'hop') p.fidget = { kind: 'hop', t: 0, side: side() };
    }
    if ((p.nextOther -= dt) <= 0) {
      p.nextOther = secondsTo(p.v, OTHER_MIN, OTHER_MAX);
      if (still && !p.fidget) p.fidget = { kind: Math.random() < 0.5 ? 'toe' : 'lean', t: 0, side: side() };
    }
  };

  /** How a waiting villager moves this instant: breath (vertical scale), weight shift, lift and lean of the head (px). */
  const idle = (p: Person, t: number) => {
    const day = game.state.day, life = liveliness(p.v, day);
    const extra = Math.max(0, (life - QUIET) / (1 - QUIET));   // shifting and hopping, gone at QUIET
    const rate = p.v === CHILD ? CHILD_RATE : 1;
    const breath = Math.sin(2 * Math.PI * t / BREATH_PERIOD[p.v] + p.breathPhase) * BREATH * life;
    let shift = 0, lift = 0, lean = 0;
    if (extra > 0 && !p.walking && p.happy <= 0) {
      shift = Math.sin(2 * Math.PI * t * rate / SHIFT_PERIOD[p.v] + p.shiftPhase) * SHIFT_PX * extra;
      if (p.fidget?.kind === 'hop') lift = Math.sin(Math.PI * p.fidget.t / HOP_SECONDS) * HOP_PX * extra;
      else if (p.fidget?.kind === 'toe') lift = Math.abs(Math.sin(2 * Math.PI * p.fidget.t / TOE_SECONDS)) * TOE_PX * extra;
      else if (p.fidget?.kind === 'lean') lean = Math.sin(Math.PI * p.fidget.t / LEAN_SECONDS) * LEAN_PX * extra * p.fidget.side;
    }
    return { breath, shift, lift, lean };
  };

  const composeBackdrop = () => {
    const s = game.state, amount = 1 - colourLevel(s), stage = streetStage(s.day);
    const key = `${stage}|${amount}`;
    if (key === backdropKey) return;
    backdropKey = key;
    drawFaded(bctx, game.art.get('street'), game.art.faded('street'), amount, []);
    for (const spot of STREET_SPOTS) {
      if (stage < spot.stage) continue;
      const id = `decay-${spot.kind}`;
      drawSpriteFaded(bctx, game.art.get(id), game.art.faded(id), amount, spot.x - spot.w / 2, spot.y - spot.h / 2, spot.w, spot.h);
    }
  };

  const drawFlowerAt = (ctx: CanvasRenderingContext2D, type: number, x: number, footY: number) => {
    const img = game.art.get(`flower-${type}`), w = width(img) * FLOWER_H / height(img);
    ctx.drawImage(img, x - w / 2, footY - FLOWER_H, w, FLOWER_H);
  };

  const drawSeller = (ctx: CanvasRenderingContext2D, t: number) => {
    const concerned = game.state.basket.length === 0;          // from the last sale until the scene ends
    const img = game.art.get(concerned ? 'seller-concerned-front' : 'seller-empty-front'), w = width(img) * SELLER_H / height(img);
    const feet = SELLER.y + (concerned ? CONCERN_DROP : 0);
    const bob = Math.sin(t * BREATH_RATE * (concerned ? CONCERN_BREATH : 1)) * BREATH_PX;
    // The lean shears her about her feet, so her head moves towards the villager and her feet stay put.
    ctx.save();
    ctx.translate(SELLER.x, feet);
    ctx.transform(1, 0, -lean * SPEAK_LEAN_PX / SELLER_H, 1, 0, 0);
    ctx.drawImage(img, -w / 2, -SELLER_H + bob, w, SELLER_H);
    ctx.restore();
  };

  const drawCart = (ctx: CanvasRenderingContext2D) => {
    // PLACEHOLDER ONLY: the labelled stand-in for cart-open is a solid box that would hide her
    // completely, so it is drawn see-through until the real cart (open above its counter) exists.
    if (game.art.isPlaceholder('cart-open')) ctx.globalAlpha = PLACEHOLDER_CART_ALPHA;
    ctx.drawImage(game.art.get('cart-open'), CART.x - CART_W / 2, CART.y - CART_H, CART_W, CART_H);
    ctx.globalAlpha = 1;
  };

  const drawShelf = (ctx: CanvasRenderingContext2D) => {
    const basket = game.state.basket, first = PER_DAY - basket.length;
    basket.forEach((type, j) => drawFlowerAt(ctx, type, SHELF[first + j].x, SHELF[first + j].y));
    for (const f of leavingFlowers) {
      if (f.alpha <= 0) continue;
      ctx.globalAlpha = f.alpha;
      drawFlowerAt(ctx, f.type, SHELF[f.place].x, SHELF[f.place].y - (1 - f.alpha) * 20);
      ctx.globalAlpha = 1;
    }
  };

  const drawPerson = (ctx: CanvasRenderingContext2D, p: Person, t: number, amount: number) => {
    if (p.alpha <= 0) return;
    const day = game.state.day, id = isWorn(p.v, day) ? `villager-worn-${p.v}` : `villager-${p.v}`;
    const { w, h } = assetDef(`villager-${p.v}`);
    const { breath, shift, lift: idleLift, lean } = idle(p, t);
    const lift = p.happy > 0 ? Math.abs(Math.sin(p.happy * 7)) * HOP_HAPPY : p.walking ? (Math.floor(p.walkT * WALK_FPS) % 2) * WALK_BOB : idleLift;
    const x = p.x + shift, feet = p.y - lift, tall = h * (1 + breath);
    ctx.globalAlpha = p.alpha;
    ctx.fillStyle = 'rgba(0,0,0,0.2)';
    ctx.beginPath(); ctx.ellipse(p.x, p.y, w * 0.45, 12, 0, 0, Math.PI * 2); ctx.fill();
    // A lean shears the sprite about its feet, so the head moves `lean` px and the feet stay put.
    ctx.save();
    ctx.translate(x, feet);
    ctx.transform(1, 0, -lean / tall, 1, 0, 0);
    drawSpriteFaded(ctx, game.art.get(id), game.art.faded(id), amount, -w / 2, -tall + 6, w, tall);
    ctx.restore();
    if (p.held !== null) drawFlowerAt(ctx, p.held, x - w / 2 + HELD_DX, feet - HELD_ABOVE_FEET);
    if (p.happy > 0) {
      ctx.globalAlpha = Math.min(1, p.happy) * p.alpha;
      drawHeart(ctx, x - 28, feet - h - 60 - (HAPPY_SECONDS - p.happy) * 34);
    }
    if (p.sad > 0) {
      ctx.globalAlpha = Math.min(1, p.sad) * p.alpha;
      drawSadFace(ctx, x - 28, feet - h - 60 - (HAPPY_SECONDS - p.sad) * 34);
    }
    ctx.globalAlpha = 1;
  };

  const drawDebug = (ctx: CanvasRenderingContext2D) => {
    const stage = streetStage(game.state.day);
    ctx.save();
    ctx.lineWidth = 1.5;
    ctx.font = '11px system-ui, sans-serif';
    for (const s of STREET_SPOTS) {
      ctx.strokeStyle = stage >= s.stage ? '#f0f' : 'rgba(255,0,255,0.45)';
      ctx.setLineDash(stage >= s.stage ? [] : [4, 4]);
      ctx.strokeRect(s.x - s.w / 2, s.y - s.h / 2, s.w, s.h);
      ctx.fillStyle = '#fff'; ctx.fillText(`${s.kind} ${s.stage}`, s.x - s.w / 2 + 2, s.y - s.h / 2 + 11);
    }
    ctx.setLineDash([]);
    ctx.strokeStyle = '#ff0';
    for (let i = 0; i < 8; i++) { ctx.beginPath(); ctx.moveTo(slot(i), QUEUE_Y - 8); ctx.lineTo(slot(i), QUEUE_Y + 8); ctx.stroke(); }
    ctx.strokeStyle = '#0ff';
    ctx.strokeRect(CART.x - CART_W / 2, CART.y - CART_H, CART_W, CART_H);
    ctx.strokeStyle = '#f80';                                  // the drawn rectangles that must never meet
    for (const p of SHELF) ctx.strokeRect(p.x - 37, p.y - FLOWER_H, 74, FLOWER_H);
    const img = game.art.get('seller-empty-front'), sw = width(img) * SELLER_H / height(img);
    ctx.strokeRect(SELLER.x - sw / 2, SELLER.y - SELLER_H, sw, SELLER_H);
    ctx.fillStyle = '#fff';
    const s = game.state;
    ctx.fillText(`day ${s.day} ${s.phase} served ${s.served}/${s.queue.length} basket ${s.basket.length}`, 8, H - 8);
    ctx.restore();
  };

  return {
    enter() {
      run++;
      waiters = []; leavingFlowers = []; people = []; clock = 0; cursorSet = false; speaking = false; lean = 0;
      if (game.state.day !== wildDay) {
        wildDay = game.state.day;
        butterflies = createButterflies(butterflyCount(wildDay), BUTTERFLY_SEED + wildDay, BUTTERFLY_AREA);
        cats = createCats(catCount(wildDay));
        grass = createGrass(grassSway(wildDay));
      }
      let s = game.state, fresh = false;
      if (s.queue.length === 0) {
        const opened = openShop(s, shuffle(VILLAGERS, Math.random));
        if (opened !== s) { game.set(opened); s = opened; fresh = true; }
      }
      if (s.phase !== 'afternoon') return;
      closed = false;
      // A fresh queue walks in from the right; a resumed one is already standing in line.
      people = s.queue.slice(s.served).map((v, k) => person(v, fresh ? ENTER_X + slot(k) - slot(0) : slot(k), slot(k)));
      void serveAll(run);
    },

    update(dt) {
      clock += dt;
      butterflies.update(dt);
      cats.update(dt);
      grass.update(dt);
      for (const p of people) updatePerson(p, dt);
      for (const f of leavingFlowers) f.alpha = Math.max(0, f.alpha - dt * 2.5);
      lean += ((speaking ? 1 : 0) - lean) * Math.min(1, dt * SPEAK_EASE);
      const due = waiters.filter(w => w.ready());
      if (due.length) { waiters = waiters.filter(w => !due.includes(w)); for (const w of due) w.resolve(); }
    },

    draw(ctx) {
      if (!cursorSet) { ctx.canvas.style.cursor = 'default'; cursorSet = true; }
      const t = game.time(), amount = (1 - colourLevel(game.state)) * PEOPLE_FADE;
      composeBackdrop();
      ctx.drawImage(backdrop, 0, 0);
      grass.draw(ctx, backdrop);                               // part of the picture: under everyone who walks through it
      cats.draw(ctx, game.art);                                // behind the cart and the queue
      drawSeller(ctx, t);
      drawCart(ctx);
      drawShelf(ctx);
      butterflies.draw(ctx, game.art);                         // over the road, under the villagers
      people.slice().sort((a, b) => a.y - b.y).forEach(p => drawPerson(ctx, p, t, amount));
      if (DEBUG) drawDebug(ctx);
    },

    act() { advance(); },
    walkTo() { advance(); },
  };
}
