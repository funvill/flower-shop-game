/**
 * The afternoon: her cart on the street and eight named people queuing in the
 * script's order. One at a time the front one says their own line (or only
 * nods); six go away with a flower and leave her a gift, held up large for a
 * moment with a line about it underneath, that then stays on the cart,
 * the last two go without, after she says she is sorry; once the cart is empty
 * she droops, and at dusk the cottage windows light. The townsfolk breathe,
 * shift and hop while they wait, a little less every day, and they lose colour
 * with the land; she, the cart, the flowers and the gifts never do. Everything
 * on the cart is drawn from the state, so a reload replays only the unfinished turn.
 */
import {
  W, H, PER_DAY, PEOPLE_FADE, VILLAGER_SPEED, LIT_WINDOWS,
  TURN_FIRST_BEAT, TURN_SAD_BEAT, TURN_MORE_BEAT, TURN_GONE_BEAT, TURN_HEART_SECONDS, TURN_HEART_BEAT, TURN_AFTER_SALE, TURN_AFTER_NONE,
  TURN_AFTER_GIFT, TURN_LEAVE_BEAT, GIFT_FLIGHT_SECONDS, GIFT_FLIGHT_ARC, GIFT_SHOW_IN, GIFT_SHOW_HOLD, GIFT_SHOW_FADE, GIFT_SHOW_PX, NOD_SECONDS, OFFER_SECONDS, PASS_GAP, PASS_SECONDS,
  TURN_AFTER_PASS, DUSK_CLOSE_BEAT, WINDOWS_LIGHT_UP, WINDOWS_LIT_HOLD,
  HOP_MIN, HOP_MAX, HOP_PX, HOP_SECONDS, OTHER_MIN, OTHER_MAX, TOE_PX, TOE_SECONDS, LEAN_PX, LEAN_SECONDS, CHILD_RATE,
} from '../config';
import { openShop, serveNext, closeShop } from '../state/game';
import { butterflyCount, catCount, colourLevel, grassSway, isWorn, liveliness, streetStage } from '../state/rules';
import { turnFor, giftsGiven, giftCaption, hasTreasure, holdsOutEmptyHands, passesTo, slotSoldAt } from '../story/story';
import { BEARING, CAST, type PersonId } from '../story/script';
import { CART, SELLER, SHELF, QUEUE_Y, STREET_SPOTS, GIFT_SPOTS, STREET_WINDOWS, slot } from '../world/street';
import { GIFT_PX, giftPlace, drawGift as drawGiftAt, drawCartGifts } from '../render/gifts';
import { assetDef } from '../art/manifest';
import { imageSize } from '../art/loader';
import { drawFaded, drawSpriteFaded } from '../render/fade';
import type { Scene } from '../render/loop';
import { say, advance } from '../ui/dialogue';
import { wrapText } from '../ui/bubble';
import { drawNameTag } from '../ui/nametag';
import { toGame } from '../render/loop';
import type { Game } from './meadow';
import { createButterflies, createCats, type Wildlife } from '../life/wildlife';
import { createGrass } from '../life/grass';
import { chime } from '../audio/sound';
import { tickLayers } from '../audio/layers';
import { levelsFor } from '../story/sound';
import { townMap } from '../world/towns';
import { WALK_FPS } from '../render/meadow';
import { DEBUG } from '../debug';

const { w: CART_W, h: CART_H } = assetDef('cart-open');
const SELLER_H = 250, FLOWER_H = 130;
const PLACEHOLDER_CART_ALPHA = 0.55;
const ENTER_X = 1460;                                        // where a fresh queue walks in from
const EXIT = { x: -160, y: 700 };
const SELLER_PITCH = 130;                                    // hers, lower than any villager's (theirs: BEARING)

// How long each beat of a turn takes (the gift's flight, a nod, empty hands, a flower passed on, the lit windows) is in config.
const PANE_W = 0.84, PANE_H = 0.8;                           // the glass, as a share of a window spot (sized to its boards)
const HOP_HAPPY = 26, WALK_BOB = 6;
const HELD_DX = 5, HELD_ABOVE_FEET = 20;                     // the flower in hand: its stem's centre from the sprite's left edge

// Gifts: drawn GIFT_PX across, in the hand (a treasured thing) and on the cart; held HAND_SHARE of the way up the giver.
const HAND_SHARE = 0.42;
// A gift held up to be seen, over the cart so whoever gave it stays in view: where its middle is, and the card behind it and its line (cream, an even brown edge all round).
const SHOW = { x: 300, y: 262 }, SHOW_PAD = 22, SHOW_RADIUS = 14, SHOW_EDGE = 3;
const CAPTION_FONT = '22px Georgia, serif', CAPTION_LINE = 28, CAPTION_WRAP = 30, CAPTION_GAP = 14;
const CARD_FILL = '#fff6e0', CARD_INK = '#3f3027', CARD_EDGE = '#5a4332';   // as the dialogue box
// A nod: the head dips, no words. Empty hands (nothing left to give: holdsOutEmptyHands): a lean towards her.
const NOD_PX = 10, OFFER_LEAN_PX = 10, OFFER_STEP_PX = 4;
const SETTLE_SECONDS = 0.3;                                  // the weight shift eases out and back in over this

// Idle life at full liveliness.
const BREATH = 0.025, SHIFT_PX = 5, QUIET = 0.3;             // at liveliness QUIET or less, only breathing; each one's periods: BEARING
// Fidgets (a hop, a toe bounce, a lean of the head): how often, how far and how long are in config.
const BUTTERFLY_SEED = 501;                                  // plus the day
const BUTTERFLY_AREA = { x0: 40, y0: 170, x1: W - 40, y1: 540 };   // over the road, above the dialogue box

const HEART_ROWS = ['.xx.xx.', 'xxxxxxx', 'xxxxxxx', '.xxxxx.', '..xxx..', '...x...'], HEART_CELL = 8, HEART_COLOUR = '#f0607a';
// The heart's mirror for those who go without: the same grid and size, a pale face with a frown.
const SAD_ROWS = ['.xxxxx.', 'xoxxxox', 'xxxxxxx', 'xxoooxx', 'xoxxxox', '.xxxxx.'], SAD_COLOUR = '#86a6dc', SAD_FEATURES = '#2c3550';

// The seller: a lean towards the villager while she speaks; once the cart is empty, lower and stiller.
const SPEAK_LEAN_PX = 6, SPEAK_EASE = 6;
const BREATH_RATE = 2, BREATH_PX = 2, CONCERN_DROP = 4, CONCERN_BREATH = 0.5;

type Fidget = { kind: 'hop' | 'toe' | 'lean'; t: number; side: 1 | -1 };
const FIDGET_SECONDS = { hop: HOP_SECONDS, toe: TOE_SECONDS, lean: LEAN_SECONDS };
interface Person {
  v: number; x: number; y: number; tx: number; ty: number;
  walking: boolean; walkT: number; leaving: boolean; alpha: number;
  held: number | null; happy: number; sad: number; nod: number; offer: number;
  /** 0 to 1: how much of the idle weight shift is showing; eased, so it never snaps. */
  settle: number;
  breathPhase: number; shiftPhase: number; nextHop: number; nextOther: number; fidget: Fidget | null;
}

const widthAt = (img: CanvasImageSource, h: number): number => { const s = imageSize(img); return s.w * h / s.h; };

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
  let boundCanvas: HTMLCanvasElement | null = null, hover: { x: number; y: number } | null = null;   // a mouse or pen resting on the stage
  let speaking = false, lean = 0;                             // she is apologising; how far she leans, 0 to 1
  // This turn's gift, from the sale until it lands (index: its place in giftsGiven), and the gift in the air.
  let pending: { gift: string; index: number; person: number } | null = null;
  let flight: { gift: string; x0: number; y0: number; x1: number; y1: number; t: number } | null = null;
  let passing: { type: number; x0: number; foot0: number; to: Person; t: number } | null = null;   // a flower going hand to hand
  let litFrom: number | null = null;                          // when the windows began to light, by `clock`
  let wildDay = 0, butterflies: Wildlife = createButterflies(0, 0), cats: Wildlife = createCats(0), grass = createGrass(0);

  const backdrop = document.createElement('canvas');
  backdrop.width = W; backdrop.height = H;
  const bctx = backdrop.getContext('2d')!;
  let backdropKey = '';

  const until = (ready: () => boolean) => new Promise<void>(resolve => { waiters.push({ ready, resolve }); });
  const wait = (seconds: number) => { const end = clock + seconds; return until(() => clock >= end); };

  const secondsTo = (v: number, min: number, max: number) => (min + Math.random() * (max - min)) / (BEARING[v].child ? CHILD_RATE : 1);

  const person = (v: number, x: number, tx: number): Person => ({
    v, x, y: QUEUE_Y, tx, ty: QUEUE_Y, walking: false, walkT: 0, leaving: false, alpha: 1, held: null, happy: 0, sad: 0, nod: 0, offer: 0, settle: 1,
    breathPhase: Math.random() * Math.PI * 2, shiftPhase: Math.random() * Math.PI * 2, nextHop: secondsTo(v, HOP_MIN, HOP_MAX), nextOther: secondsTo(v, OTHER_MIN, OTHER_MAX), fidget: null,
  });

  const byVillager = (v: number) => people.find(p => p.v === v)!;
  /** Someone still standing in the queue, or undefined. */
  const waiting = (v: number) => people.find(p => p.v === v && !p.leaving);
  const atFront = (p: Person) => !p.walking && p.x === slot(0) && p.y === QUEUE_Y;

  /** Where a person's hands are: the left of the sprite (towards her), at hand height. */
  const handOf = (p: Person) => {
    const { w, h } = assetDef(`villager-${p.v}`);
    return { x: p.x - w / 2 + HELD_DX, y: p.y - h * HAND_SHARE };
  };

  /** Serves the whole queue from wherever today's state is; stops if the scene is entered again. */
  const serveAll = async (token: number) => {
    const alive = () => token === run;

    while (alive() && game.state.served < game.state.queue.length) {
      const s = game.state, i = s.served, turn = turnFor(s.day, i), p = byVillager(turn.person);
      await until(() => atFront(p));
      await wait(TURN_FIRST_BEAT);
      if (!alive()) return;

      // The speaker's head goes in the dialogue box, with their name: the villager as they look today. Hers has no name.
      const face = game.art.get(isWorn(p.v, s.day) ? `villager-worn-${p.v}` : `villager-${p.v}`), name = CAST[p.v].name;
      // Nothing changes in the state until the words are done, so a reload replays all of this.
      if (turn.apology === null) {
        if (turn.line !== null) await say(turn.line, BEARING[p.v].pitch, face, name);
        else { p.nod = NOD_SECONDS; await wait(NOD_SECONDS); }   // a nod: no box at all
      } else {
        speaking = true;
        await say(turn.apology, SELLER_PITCH, game.art.get('seller-concerned-front'));
        speaking = false;
        if (!alive()) return;
        p.sad = TURN_HEART_SECONDS;
        await wait(TURN_SAD_BEAT);
        if (!alive()) return;
        if (turn.line !== null) await say(turn.line, BEARING[p.v].pitch, face, name);
        if (turn.more) {                                         // a little more between them, before they go
          if (!alive()) return;
          await wait(TURN_MORE_BEAT);
          if (!alive()) return;
          speaking = true;
          await say(turn.more.seller, SELLER_PITCH, game.art.get('seller-front'));
          speaking = false;
          if (!alive()) return;
          await say(turn.more.reply, BEARING[p.v].pitch, face, name);
        }
      }
      if (!alive()) return;

      const place = PER_DAY - game.state.basket.length;
      // Set before the sale counts it given, so a treasured thing stays in their hands until it flies.
      pending = turn.gift === null ? null : { gift: turn.gift, index: giftsGiven(s.day, i).length, person: p.v };
      const sale = serveNext(game.state);
      game.set(sale.state);
      if (sale.flowerType !== null) {
        leavingFlowers.push({ type: sale.flowerType, place, alpha: 1 });
        await wait(TURN_GONE_BEAT);
        p.held = sale.flowerType;
        p.happy = TURN_HEART_SECONDS;
        chime();
        await wait(TURN_HEART_BEAT);
        if (!alive()) return;
        if (pending) {
          const from = handOf(p), to = giftPlace(pending.index);
          flight = { gift: pending.gift, x0: from.x, y0: from.y, x1: to.x, y1: to.y, t: 0 };
          await until(() => flight === null);
          if (!alive()) return;
          await wait(TURN_AFTER_GIFT);
        } else if (holdsOutEmptyHands(s.day, i)) {
          p.offer = OFFER_SECONDS;                              // nothing left to give: empty hands held out
          await wait(OFFER_SECONDS);
          if (!alive()) return;
          await wait(Math.max(0, TURN_AFTER_SALE - TURN_HEART_BEAT - OFFER_SECONDS));
        } else {
          await wait(TURN_AFTER_SALE - TURN_HEART_BEAT);
        }
      } else {
        pending = null;                                        // no sale, so no gift: never leave one undrawn
        await wait(TURN_AFTER_NONE);
      }
      if (!alive()) return;

      // A flower passed on: the giver walks the short step to them in the queue and it goes from hand to hand; then the giver goes.
      // Skipped, quietly, if the one it is for is not standing in the queue.
      const passTo = passesTo(s.day, i), her = passTo === null ? undefined : waiting(passTo);
      if (her && p.held !== null) {
        p.tx = her.x - PASS_GAP;
        await until(() => p.x === p.tx && p.y === p.ty);
        if (!alive()) return;
        passing = { type: p.held, x0: handOf(p).x, foot0: p.y - HELD_ABOVE_FEET, to: her, t: 0 };
        p.held = null;
        await wait(PASS_SECONDS);
        if (!alive()) return;
        her.held = passing.type;
        passing = null;
        await wait(TURN_AFTER_PASS);
        if (!alive()) return;
      }

      p.leaving = true;
      p.tx = EXIT.x; p.ty = EXIT.y;
      const st = game.state;
      st.queue.slice(st.served).forEach((v, k) => { byVillager(v).tx = slot(k); });
      await wait(TURN_LEAVE_BEAT);
    }
    await wait(DUSK_CLOSE_BEAT);
    if (!alive()) return;
    litFrom = clock;                                           // dusk: the windows light, and hold
    await wait(WINDOWS_LIT_HOLD);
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
    if (p.nod > 0) p.nod = Math.max(0, p.nod - dt);
    if (p.offer > 0) p.offer = Math.max(0, p.offer - dt);
    if (p.leaving && p.x < 120) p.alpha = Math.max(0, p.alpha - dt * 2);

    if (p.fidget) {
      p.fidget.t += dt;
      if (p.fidget.t >= FIDGET_SECONDS[p.fidget.kind]) p.fidget = null;
    }
    const still = !p.walking && p.happy <= 0 && p.sad <= 0 && p.nod <= 0 && p.offer <= 0, side = (): 1 | -1 => (Math.random() < 0.5 ? 1 : -1);
    // The hop keeps its own beat: it cuts short a toe bounce or a lean rather than wait for it.
    if ((p.nextHop -= dt) <= 0) {
      p.nextHop = secondsTo(p.v, HOP_MIN, HOP_MAX);
      if (still && p.fidget?.kind !== 'hop') p.fidget = { kind: 'hop', t: 0, side: side() };
    }
    if ((p.nextOther -= dt) <= 0) {
      p.nextOther = secondsTo(p.v, OTHER_MIN, OTHER_MAX);
      if (still && !p.fidget) p.fidget = { kind: Math.random() < 0.5 ? 'toe' : 'lean', t: 0, side: side() };
    }
    // The weight shift eases away while they walk, rejoice, grieve or gesture, and back once they stand easy.
    const step = dt / SETTLE_SECONDS;
    p.settle = still ? Math.min(1, p.settle + step) : Math.max(0, p.settle - step);
  };

  /** How a waiting villager moves this instant: breath (vertical scale), weight shift, lift and lean of the head (px). */
  const idle = (p: Person, t: number) => {
    const day = game.state.day, life = liveliness(p.v, day);
    const extra = Math.max(0, (life - QUIET) / (1 - QUIET));   // shifting and hopping, gone at QUIET
    const { child, breathPeriod, shiftPeriod } = BEARING[p.v], rate = child ? CHILD_RATE : 1;
    const breath = Math.sin(2 * Math.PI * t / breathPeriod + p.breathPhase) * BREATH * life;
    // The weight shift fades out and in with `settle` (updatePerson), so it never snaps to the middle.
    const shift = Math.sin(2 * Math.PI * t * rate / shiftPeriod + p.shiftPhase) * SHIFT_PX * extra * p.settle;
    let lift = 0, lean = 0;
    if (extra > 0 && !p.walking && p.happy <= 0) {
      // A hop already in the air lands (no new one starts: updatePerson's `still`).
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
    const img = game.art.get(`flower-${type}`), w = widthAt(img, FLOWER_H);
    ctx.drawImage(img, x - w / 2, footY - FLOWER_H, w, FLOWER_H);
  };

  const drawSeller = (ctx: CanvasRenderingContext2D, t: number) => {
    const concerned = game.state.basket.length === 0;          // from the last sale until the scene ends
    const img = game.art.get(concerned ? 'seller-concerned-front' : 'seller-empty-front'), w = widthAt(img, SELLER_H);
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

  const drawGift = (ctx: CanvasRenderingContext2D, gift: string, x: number, y: number) => drawGiftAt(ctx, game.art, gift, x, y);

  /** What she has been given in this town: earlier days' gifts and today's so far, each in its place (one still in a hand or the air left out). */
  const drawGifts = (ctx: CanvasRenderingContext2D) => {
    const s = game.state;
    drawCartGifts(ctx, game.art, giftsGiven(s.day, s.served), CART, 1, pending ? pending.index : -1);
  };

  /** The gift held up large on a card, its line underneath; `a` is how much of the card and the words show. */
  const drawShown = (ctx: CanvasRenderingContext2D, gift: string, a: number) => {
    ctx.save();
    ctx.font = CAPTION_FONT;
    const rows = wrapText(giftCaption(gift), CAPTION_WRAP);
    const w = Math.max(GIFT_SHOW_PX, ...rows.map(r => ctx.measureText(r).width)) + 2 * SHOW_PAD;
    const h = GIFT_SHOW_PX + CAPTION_GAP + rows.length * CAPTION_LINE + 2 * SHOW_PAD;
    const x = SHOW.x - w / 2, y = SHOW.y - GIFT_SHOW_PX / 2 - SHOW_PAD;
    ctx.globalAlpha = a;
    ctx.beginPath();
    ctx.moveTo(x + SHOW_RADIUS, y);
    ctx.arcTo(x + w, y, x + w, y + h, SHOW_RADIUS); ctx.arcTo(x + w, y + h, x, y + h, SHOW_RADIUS);
    ctx.arcTo(x, y + h, x, y, SHOW_RADIUS); ctx.arcTo(x, y, x + w, y, SHOW_RADIUS);
    ctx.closePath();
    ctx.fillStyle = CARD_FILL; ctx.fill();
    ctx.lineWidth = SHOW_EDGE; ctx.strokeStyle = CARD_EDGE; ctx.stroke();   // the same on every side
    ctx.fillStyle = CARD_INK; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    rows.forEach((row, i) => ctx.fillText(row, SHOW.x, SHOW.y + GIFT_SHOW_PX / 2 + CAPTION_GAP + CAPTION_LINE * (i + 0.5)));
    ctx.globalAlpha = 1;
    ctx.imageSmoothingEnabled = false;                         // a whole number of times its painted size, so kept crisp
    drawGiftAt(ctx, game.art, gift, SHOW.x, SHOW.y, GIFT_SHOW_PX);
    ctx.restore();
  };

  const drawInAir = (ctx: CanvasRenderingContext2D) => {
    if (flight) {
      // Out of their hand and up to the middle, growing; held there over its line; then down to its place on the cart, shrinking.
      const ease = (u: number) => u * u * (3 - 2 * u), t = flight.t, down = t - GIFT_SHOW_IN - GIFT_SHOW_HOLD;
      if (t < GIFT_SHOW_IN) {
        const e = ease(t / GIFT_SHOW_IN);
        drawGiftAt(ctx, game.art, flight.gift, flight.x0 + (SHOW.x - flight.x0) * e, flight.y0 + (SHOW.y - flight.y0) * e, GIFT_PX + (GIFT_SHOW_PX - GIFT_PX) * e);
      } else if (down < 0) {
        drawShown(ctx, flight.gift, Math.min(1, (t - GIFT_SHOW_IN) / GIFT_SHOW_FADE, -down / GIFT_SHOW_FADE));
      } else {
        const u = Math.min(1, down / GIFT_FLIGHT_SECONDS), e = ease(u);
        drawGiftAt(ctx, game.art, flight.gift, SHOW.x + (flight.x1 - SHOW.x) * e, SHOW.y + (flight.y1 - SHOW.y) * e - Math.sin(Math.PI * u) * GIFT_FLIGHT_ARC, GIFT_SHOW_PX + (GIFT_PX - GIFT_SHOW_PX) * e);
      }
    }
    if (passing) {
      // Drawn as a held flower is, from his hand to hers.
      const toX = handOf(passing.to).x, toFoot = passing.to.y - HELD_ABOVE_FEET, u = Math.min(1, passing.t / PASS_SECONDS), e = u * u * (3 - 2 * u);
      drawFlowerAt(ctx, passing.type, passing.x0 + (toX - passing.x0) * e, passing.foot0 + (toFoot - passing.foot0) * e);
    }
  };

  /**
   * At dusk, the cottage windows lit warm: fewer each evening, the last boarded the last dark. A boarded
   * window stays boarded: only light round its edges, nothing over the boards.
   */
  const drawWindows = (ctx: CanvasRenderingContext2D) => {
    if (litFrom === null) return;
    const a = Math.min(1, (clock - litFrom) / WINDOWS_LIGHT_UP), stage = streetStage(game.state.day);
    ctx.save();
    ctx.globalAlpha = a;
    for (const w of STREET_WINDOWS.slice(0, LIT_WINDOWS[game.state.day - 1] ?? 0)) {
      const r = Math.max(w.w, w.h) * 1.1, boarded = stage >= w.stage;
      const glow = ctx.createRadialGradient(w.x, w.y, 0, w.x, w.y, r);
      if (boarded) {                                           // a ring that starts outside the boards
        const inner = Math.max(w.w, w.h) / 2 / r;
        glow.addColorStop(0, 'rgba(255, 196, 110, 0)');
        glow.addColorStop(inner, 'rgba(255, 196, 110, 0)');
        glow.addColorStop(Math.min(1, inner + 0.08), 'rgba(255, 196, 110, 0.45)');
      } else {
        glow.addColorStop(0, 'rgba(255, 196, 110, 0.45)');
      }
      glow.addColorStop(1, 'rgba(255, 176, 90, 0)');
      ctx.fillStyle = glow;
      ctx.fillRect(w.x - r, w.y - r, r * 2, r * 2);
      if (boarded) continue;
      const pw = w.w * PANE_W, ph = w.h * PANE_H;
      const pane = ctx.createRadialGradient(w.x, w.y, 0, w.x, w.y, Math.max(pw, ph) * 0.6);
      pane.addColorStop(0, 'rgba(255, 226, 150, 0.95)');
      pane.addColorStop(0.7, 'rgba(255, 190, 100, 0.8)');
      pane.addColorStop(1, 'rgba(240, 160, 80, 0.35)');
      ctx.fillStyle = pane;
      ctx.fillRect(w.x - pw / 2, w.y - ph / 2, pw, ph);
    }
    ctx.restore();
  };

  const drawPerson = (ctx: CanvasRenderingContext2D, p: Person, t: number, amount: number) => {
    if (p.alpha <= 0) return;
    const day = game.state.day, id = isWorn(p.v, day) ? `villager-worn-${p.v}` : `villager-${p.v}`;
    const { w, h } = assetDef(`villager-${p.v}`);
    const { breath, shift, lift: idleLift, lean: idleLean } = idle(p, t);
    const lift = p.happy > 0 ? Math.abs(Math.sin(p.happy * 7)) * HOP_HAPPY : p.walking ? (Math.floor(p.walkT * WALK_FPS) % 2) * WALK_BOB : idleLift;
    // A nod dips the head (a little shorter, tipped towards her); empty hands lean towards her with a small step.
    const nod = p.nod > 0 ? Math.sin(Math.PI * (1 - p.nod / NOD_SECONDS)) * NOD_PX : 0;
    const offer = p.offer > 0 ? Math.sin(Math.PI * (1 - p.offer / OFFER_SECONDS)) : 0;
    const lean = idleLean - nod * 0.4 - offer * OFFER_LEAN_PX;
    const x = p.x + shift - offer * OFFER_STEP_PX, feet = p.y - lift, tall = h * (1 + breath) - nod * 0.6;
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
    // A treasured thing not yet given, in their hand, in full colour however faded they are.
    const treasure = CAST[p.v].treasure;
    const keeping = hasTreasure(p.v as PersonId, day, game.state.served) || (pending?.person === p.v && pending.gift === treasure && flight === null);
    if (keeping) drawGift(ctx, treasure, x - w / 2 + HELD_DX, feet - h * HAND_SHARE);
    if (p.happy > 0) {
      ctx.globalAlpha = Math.min(1, p.happy) * p.alpha;
      drawHeart(ctx, x - 28, feet - h - 60 - (TURN_HEART_SECONDS - p.happy) * 34);
    }
    if (p.sad > 0) {
      ctx.globalAlpha = Math.min(1, p.sad) * p.alpha;
      drawSadFace(ctx, x - 28, feet - h - 60 - (TURN_HEART_SECONDS - p.sad) * 34);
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
    ctx.strokeStyle = '#8f8';
    for (const g of GIFT_SPOTS) ctx.strokeRect(g.x - GIFT_PX / 2, g.y - GIFT_PX / 2, GIFT_PX, GIFT_PX);
    ctx.strokeStyle = '#fc6';
    for (const w of STREET_WINDOWS) ctx.strokeRect(w.x - w.w / 2, w.y - w.h / 2, w.w, w.h);
    ctx.strokeStyle = '#f80';                                  // the drawn rectangles that must never meet
    for (const p of SHELF) ctx.strokeRect(p.x - 37, p.y - FLOWER_H, 74, FLOWER_H);
    const img = game.art.get('seller-empty-front'), sw = widthAt(img, SELLER_H);
    ctx.strokeRect(SELLER.x - sw / 2, SELLER.y - SELLER_H, sw, SELLER_H);
    ctx.fillStyle = '#fff';
    const s = game.state;
    ctx.fillText(`day ${s.day} ${s.phase} served ${s.served}/${s.queue.length} basket ${s.basket.length}`, 8, H - 8);
    ctx.restore();
  };

  /** A press moves the words on; while a gift is held up, it lets it go down to the cart. */
  const press = () => {
    if (flight && flight.t >= GIFT_SHOW_IN && flight.t < GIFT_SHOW_IN + GIFT_SHOW_HOLD) flight.t = Math.max(flight.t, GIFT_SHOW_IN + GIFT_SHOW_HOLD - GIFT_SHOW_FADE);
    else advance();
  };

  return {
    enter() {
      run++;
      waiters = []; leavingFlowers = []; people = []; clock = 0; cursorSet = false; speaking = false; lean = 0;
      pending = null; flight = null; passing = null; litFrom = null;
      if (game.state.day !== wildDay) {
        wildDay = game.state.day;
        butterflies = createButterflies(butterflyCount(wildDay), BUTTERFLY_SEED + wildDay, BUTTERFLY_AREA);
        cats = createCats(catCount(wildDay));
        grass = createGrass(grassSway(wildDay));
      }
      let s = game.state, fresh = false;
      if (s.queue.length === 0) {
        const opened = openShop(s);
        if (opened !== s) { game.set(opened); s = opened; fresh = true; }
      }
      if (s.phase !== 'afternoon') return;
      closed = false;
      // A fresh queue walks in from the right; a resumed one is already standing in line.
      people = s.queue.slice(s.served).map((v, k) => person(v, fresh ? ENTER_X + slot(k) - slot(0) : slot(k), slot(k)));
      // A reload after a flower was passed on in the queue: whoever it went to and is still waiting has it.
      for (let place = 0; place < s.served; place++) {
        const to = passesTo(s.day, place), holder = to === null ? undefined : waiting(to);
        const flower = s.flowers.find(f => f.pickedDay === s.day && f.pickedSlot === slotSoldAt(s.day, place, s.flowers));   // the one sold at that place, not the one picked then
        if (holder && flower) holder.held = flower.type;
      }
      void serveAll(run);
    },

    update(dt) {
      clock += dt;
      butterflies.update(dt);
      cats.update(dt);
      grass.update(dt);
      tickLayers(dt, () => levelsFor(game.state, townMap(game.state.town), null));   // at the cart: whatever is alive, from nowhere in particular
      for (const p of people) updatePerson(p, dt);
      for (const f of leavingFlowers) f.alpha = Math.max(0, f.alpha - dt * 2.5);
      if (flight && (flight.t += dt) >= GIFT_SHOW_IN + GIFT_SHOW_HOLD + GIFT_FLIGHT_SECONDS) { flight = null; pending = null; }   // landed: drawn on the cart from now
      if (passing) passing.t += dt;
      lean += ((speaking ? 1 : 0) - lean) * Math.min(1, dt * SPEAK_EASE);
      const due = waiters.filter(w => w.ready());
      if (due.length) { waiters = waiters.filter(w => !due.includes(w)); for (const w of due) w.resolve(); }
    },

    draw(ctx) {
      if (!cursorSet) { ctx.canvas.style.cursor = 'default'; cursorSet = true; }
      if (boundCanvas !== ctx.canvas) {
        const canvas = boundCanvas = ctx.canvas;
        canvas.addEventListener('pointermove', e => { hover = e.pointerType === 'touch' ? null : toGame(canvas, e.clientX, e.clientY); });
        canvas.addEventListener('pointerleave', () => { hover = null; });
      }
      const t = game.time(), amount = (1 - colourLevel(game.state)) * PEOPLE_FADE;
      composeBackdrop();
      ctx.drawImage(backdrop, 0, 0);
      grass.draw(ctx, backdrop);                               // part of the picture: under everyone who walks through it
      cats.draw(ctx, game.art);                                // behind the cart and the queue
      drawWindows(ctx);                                        // part of the picture: under everything that stands in front
      drawSeller(ctx, t);
      drawCart(ctx);
      drawShelf(ctx);
      drawGifts(ctx);
      butterflies.draw(ctx, game.art);                         // over the road, under the villagers
      people.slice().sort((a, b) => a.y - b.y).forEach(p => drawPerson(ctx, p, t, amount));
      drawInAir(ctx);
      // The name of whoever in the queue the pointer rests on, the one nearest the front of the picture.
      const at = hover, over = at && people.filter(p => { const { w, h } = assetDef(`villager-${p.v}`); return p.alpha > 0.5 && Math.abs(at.x - p.x) <= w / 2 && at.y <= p.y && at.y >= p.y - h; }).sort((a, b) => b.y - a.y || a.x - b.x)[0];
      if (at && over) drawNameTag(ctx, CAST[over.v].name, at.x, at.y);
      if (DEBUG) drawDebug(ctx);
    },

    act() { press(); },
    walkTo() { press(); },
  };
}
