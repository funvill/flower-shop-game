/**
 * The afternoon: her cart on the street and eight named people queuing in the
 * script's order. One at a time the front one says their own line (or only
 * nods); six go away with a flower and leave her a gift, held up large for a
 * moment with a line about it underneath, that then stays on the cart,
 * the last two go without, after she says she is sorry; once the cart is empty
 * she droops. The townsfolk breathe,
 * shift and hop while they wait, a little less every day, and they lose colour
 * with the land; she, the cart, the flowers and the gifts never do. Everything
 * on the cart is drawn from the state, so a reload replays only the unfinished turn.
 */
import {
  W, H, PER_DAY, PEOPLE_FADE, VILLAGER_SPEED,
  TURN_FIRST_BEAT, TURN_SAD_BEAT, TURN_MORE_BEAT, TURN_GONE_BEAT, TURN_HEART_SECONDS, TURN_HEART_BEAT, TURN_AFTER_SALE, TURN_AFTER_NONE,
  TURN_AFTER_GIFT, TURN_LEAVE_BEAT, GIFT_FLIGHT_SECONDS, GIFT_FLIGHT_ARC, GIFT_SHOW_IN, GIFT_SHOW_HOLD, GIFT_SHOW_FADE, GIFT_SHOW_PX, NOD_SECONDS, OFFER_SECONDS, PASS_GAP, PASS_SECONDS,
  TURN_AFTER_PASS, DUSK_CLOSE_BEAT,
  HOP_MIN, HOP_MAX, HOP_PX, HOP_SECONDS, OTHER_MIN, OTHER_MAX, TOE_PX, TOE_SECONDS, LEAN_PX, LEAN_SECONDS, CHILD_RATE,
} from '../config';
import { openShop, serveNext, closeShop } from '../state/game';
import { butterflyCount, catCount, colourLevel, grassSway, isWorn, liveliness, streetStage, treeStage } from '../state/rules';
import { turnFor, giftsGiven, giftCaption, holdsOutEmptyHands, passesTo, slotSoldAt } from '../story/story';
import { BEARING, CAST, type PersonId } from '../story/script';
import { CART, SELLER, SHELF, SHELF_FLOWER_H, QUEUE_Y, STREET_SPOTS, GIFT_SPOTS, STREET_WINDOWS, STREET_TREES, slot } from '../world/street';
import { GIFT_PX, giftPx, giftPlace, drawGift as drawGiftAt, drawCartGifts } from '../render/gifts';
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
import { tickLayers, touchCat } from '../audio/layers';
import { levelsFor } from '../story/sound';
import { townMap } from '../world/towns';
import { WALK_FPS, drawDecay, facing, kindCounter, walkFrame, type Dir } from '../render/meadow';
import { DEBUG } from '../debug';

const { w: CART_W, h: CART_H } = assetDef('cart-open');
const SELLER_H = 232, FLOWER_H = SHELF_FLOWER_H;   // she stands with the queue, a little shorter than the tallest of them
const PLACEHOLDER_CART_ALPHA = 0.55;
const ENTER_X = 1460;                                        // where a fresh queue walks in from
const EXIT = { x: -160, y: 700 };
const SELLER_PITCH = 130;                                    // hers, lower than any villager's (theirs: BEARING)

// How long each beat of a turn takes (the gift's flight, a nod, empty hands, a flower passed on) is in config.
const HOP_HAPPY = 26, WALK_BOB = 6;
const HELD_FLOWER_H = 64;                                    // a flower in a villager's hand: smaller than on the shelf, to suit the hand
const HELD_DX = 5, HELD_ABOVE_FEET = 48, PASS_FRONT = 10;   // a gift in hand: its centre from the sprite's left edge; a held flower's foot above theirs
// Where each of the eight's cupped hands are in their receiving picture, as shares of its height: right of its middle, and up from its
// foot (from pack v8's grip guide). A stem's end sits STEM_IN_HAND px below that, so the hands are round the stem.
const GRIP: [number, number][] = [[-0.01, 0.38], [0, 0.48], [0, 0.41], [0, 0.4], [0, 0.44], [0.03, 0.42], [0, 0.37], [0, 0.41]];
const STEM_IN_HAND = 14;
const GIFT_ON_HANDS = 0.3;                                   // a gift laid in cupped hands sits this share of its size above them
const HAND_ARC = 30;                                         // px a flower rises on its way from the shelf to their hands

// Gifts: drawn giftPx(gift) across (GIFT_PX times its GIFT_SIZE), in the hand (a treasured thing) and on the cart; held HAND_SHARE of the way up the giver.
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

const STREET_TREE_H = 256, STREET_TREE_SHADOW_RX = 70, STREET_TREE_SHADOW_RY = 18;
/** A street tree's shadow: green, going grey with the street. */
const streetTreeShadow = (amount: number) => {
  const k = Math.min(1, Math.max(0, amount)), y = 0.3 * 20 + 0.59 * 70 + 0.11 * 30, c = (v: number) => Math.round(v + (y - v) * k);
  return `rgba(${c(20)}, ${c(70)}, ${c(30)}, 0.32)`;
};
// What they feel: thanks are a few pink petals rising from their hands and drifting off (the shop's own picture);
// going without, one large tear drop over their head, sliding slowly down as it fades. Each: a darker edge, a light fleck.
const PETAL_ROWS = ['..kk..', '.kxhk.', 'kxxhxk', 'kxxxxk', '.kxxk.', '..kk..'], PETAL_CELL = 4;
const TEAR_ROWS = ['...k...', '...k...', '..kxk..', '..kxk..', '.kxxxk.', '.kxhxk.', 'kxxhxxk', 'kxxhxxk', 'kxxxxxk', 'kxxxxxk', '.kxxxk.', '..kkk..'];
const TEAR_CELL = 6, TEAR_SLIDE = 24, TEAR_ABOVE = 34;   // px it slides down while it shows; its foot this far above their head
const THANKS = { x: '#f6a3b8', h: '#ffe1e8', k: '#c9617f' }, TEAR = { x: '#8fc3f0', h: '#e8f5ff', k: '#3f6fa8' };
const THANKS_PETALS = 3, THANKS_STAGGER = 0.18, THANKS_SPREAD = 20, THANKS_SWAY = 8;

// The seller: a lean towards the villager while she speaks; once the cart is empty, lower and stiller.
const SPEAK_LEAN_PX = 6, SPEAK_EASE = 6;
const BREATH_RATE = 2, BREATH_PX = 2, CONCERN_DROP = 4, CONCERN_BREATH = 0.5;

type Fidget = { kind: 'hop' | 'toe' | 'lean'; t: number; side: 1 | -1 };
const FIDGET_SECONDS = { hop: HOP_SECONDS, toe: TOE_SECONDS, lean: LEAN_SECONDS };
interface Person {
  v: number; x: number; y: number; tx: number; ty: number;
  walking: boolean; walkT: number; dir: Dir; leaving: boolean; alpha: number;
  held: number | null; happy: number; sad: number; nod: number; offer: number;
  /** 0 to 1: how much of the idle weight shift is showing; eased, so it never snaps. */
  settle: number;
  breathPhase: number; shiftPhase: number; nextHop: number; nextOther: number; fidget: Fidget | null;
}

const widthAt = (img: CanvasImageSource, h: number): number => { const s = imageSize(img); return s.w * h / s.h; };

/** Cells of `rows` centred on (x, y), whole pixels, `flip` mirrored. */
function drawCells(ctx: CanvasRenderingContext2D, rows: string[], cell: number, colours: Record<string, string>, x: number, y: number, flip = false): void {
  const x0 = Math.round(x - rows[0].length * cell / 2), y0 = Math.round(y - rows.length * cell / 2);
  rows.forEach((row, r) => [...row].forEach((ch, c) => {
    const colour = colours[ch];
    if (colour) { ctx.fillStyle = colour; ctx.fillRect(x0 + (flip ? row.length - 1 - c : c) * cell, y0 + r * cell, cell, cell); }
  }));
}
const drawPetal = (ctx: CanvasRenderingContext2D, colours: Record<string, string>, x: number, y: number, flip: boolean) => drawCells(ctx, PETAL_ROWS, PETAL_CELL, colours, x, y, flip);
/** Thanks, `u` (0 to 1) of the way through: petals rising from their hands at (x, hand) up past their head, `tall` px tall. */
function drawThanks(ctx: CanvasRenderingContext2D, x: number, hand: number, tall: number, u: number, alpha: number): void {
  for (let i = 0; i < THANKS_PETALS; i++) {
    const v = Math.min(1, Math.max(0, (u - i * THANKS_STAGGER) / (1 - (THANKS_PETALS - 1) * THANKS_STAGGER)));
    if (v <= 0 || v >= 1) continue;
    ctx.globalAlpha = alpha * Math.min(1, (1 - v) * 2.5);
    drawPetal(ctx, THANKS, x + (i - 1) * THANKS_SPREAD + Math.sin(v * Math.PI * 2 + i) * THANKS_SWAY, hand - v * tall * 0.75, i % 2 === 1);
  }
}
/** Going without, `u` of the way through: a large tear drop over their head, sliding a little down as it fades. */
function drawSorry(ctx: CanvasRenderingContext2D, x: number, head: number, u: number, alpha: number): void {
  ctx.globalAlpha = alpha * Math.min(1, u * 5, (1 - u) * 2.5);
  drawCells(ctx, TEAR_ROWS, TEAR_CELL, TEAR, x, head - TEAR_ABOVE - TEAR_ROWS.length * TEAR_CELL / 2 + u * TEAR_SLIDE);
}

export function createStreet(game: Game, events: { onClosed(): void }): Scene {
  let people: Person[] = [];
  // A flower sold but still on the shelf while their gift is given first; and one on its way from the shelf to their hands.
  let kept: { type: number; place: number } | null = null;
  let handing: { type: number; place: number; to: Person; t: number } | null = null;
  let passPair: { from: Person; to: Person } | null = null;   // a flower being passed on: he walks in front of everyone but her
  let waiters: { ready: () => boolean; resolve: () => void }[] = [];
  let clock = 0, run = 0, closed = false, cursorSet = false;
  let boundCanvas: HTMLCanvasElement | null = null, hover: { x: number; y: number } | null = null;   // a mouse or pen resting on the stage
  let speaking = false, lean = 0;                             // she is apologising; how far she leans, 0 to 1
  // This turn's gift, from the sale until it lands (index: its place in giftsGiven), and the gift in the air.
  let pending: { gift: string; index: number; person: number } | null = null;
  let flight: { gift: string; x0: number; y0: number; x1: number; y1: number; t: number } | null = null;
  let passing: { type: number; x0: number; foot0: number; to: Person; t: number } | null = null;   // a flower going hand to hand
  let wildDay = 0, butterflies: Wildlife = createButterflies(0, 0), cats: Wildlife = createCats(0), grass = createGrass(0);

  const backdrop = document.createElement('canvas');
  backdrop.width = W; backdrop.height = H;
  const bctx = backdrop.getContext('2d')!;
  let backdropKey = '';

  const until = (ready: () => boolean) => new Promise<void>(resolve => { waiters.push({ ready, resolve }); });
  const wait = (seconds: number) => { const end = clock + seconds; return until(() => clock >= end); };

  const secondsTo = (v: number, min: number, max: number) => (min + Math.random() * (max - min)) / (BEARING[v].child ? CHILD_RATE : 1);

  const person = (v: number, x: number, tx: number): Person => ({
    v, x, y: QUEUE_Y, tx, ty: QUEUE_Y, walking: false, walkT: 0, dir: 'left', leaving: false, alpha: 1, held: null, happy: 0, sad: 0, nod: 0, offer: 0, settle: 1,
    breathPhase: Math.random() * Math.PI * 2, shiftPhase: Math.random() * Math.PI * 2, nextHop: secondsTo(v, HOP_MIN, HOP_MAX), nextOther: secondsTo(v, OTHER_MIN, OTHER_MAX), fidget: null,
  });

  const byVillager = (v: number) => people.find(p => p.v === v)!;
  /** Someone still standing in the queue, or undefined. */
  const waiting = (v: number) => people.find(p => p.v === v && !p.leaving);
  const atFront = (p: Person) => !p.walking && p.x === slot(0) && p.y === QUEUE_Y;

  /**
   * What someone has brought to give her today and still holds: their small gift or their treasured thing, from when
   * they join the queue until it flies to the heap. Nothing on a day they give nothing: what is precious stays at home.
   */
  const carrying = (p: Person): string | null => {
    const s = game.state, place = s.queue.indexOf(p.v as PersonId);
    if (place < 0 || place >= PER_DAY) return null;                       // the two who go without give nothing
    const gift = turnFor(s.day, place).gift;
    if (gift === null) return null;
    return place >= s.served || (pending?.person === p.v && flight === null) ? gift : null;
  };
  /** The picture of them holding it, if it is made. Never worn: the treasured thing is the last thing anyone gives. */
  const holdingId = (p: Person, gift: string): string | null => {
    const id = `villager-hold-${p.v}-${gift === CAST[p.v].treasure ? 'treasure' : 'gift'}`;
    return game.art.isPlaceholder(id) ? null : id;
  };
  /** With no picture of them holding it, their cupped hands with the gift laid in them (drawn over): that picture, if it is made. */
  const cuppingId = (p: Person, gift: string | null): string | null => gift !== null && !holdingId(p, gift) ? receivingId(p) : null;
  /** Where the middle of a gift laid in cupped hands goes, from the middle of their feet. */
  const inHands = (p: Person, gift: string, tall: number) => ({ dx: GRIP[p.v][0] * tall, dy: 6 - GRIP[p.v][1] * tall - giftPx(gift) * GIFT_ON_HANDS });

  /** The picture of them with empty hands held out before them, for the flower they are given, if it is made. */
  const receivingId = (p: Person): string | null => {
    const id = `villager-${isWorn(p.v, game.state.day) ? 'worn-' : ''}receive-${p.v}`;
    return game.art.isPlaceholder(id) ? null : id;
  };

  /** Where the foot of a flower they hold goes, from the middle of their feet: in their cupped hands, or before them as they walk. */
  const grip = (p: Person, walking = false): { dx: number; dy: number } => {
    if (walking || !receivingId(p)) return { dx: 0, dy: -HELD_ABOVE_FEET };
    const tall = assetDef(`villager-${p.v}`).h;
    return { dx: GRIP[p.v][0] * tall, dy: 6 - GRIP[p.v][1] * tall + STEM_IN_HAND };
  };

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
          await say(turn.more.seller, SELLER_PITCH, game.art.get('seller-empty-front'));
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
        const gave = pending !== null;
        if (pending) {
          // Their gift first: the flower waits on the shelf while it is held up and laid on the heap.
          kept = { type: sale.flowerType, place };
          const hold = holdingId(p, pending.gift), to = giftPlace(pending.index);
          const cup = hold ? null : cuppingId(p, pending.gift), tall = assetDef(`villager-${p.v}`).h;
          const from = hold ? { x: p.x, y: handOf(p).y } : cup ? { x: p.x + inHands(p, pending.gift, tall).dx, y: p.y + inHands(p, pending.gift, tall).dy } : handOf(p);
          flight = { gift: pending.gift, x0: from.x, y0: from.y, x1: to.x, y1: to.y, t: 0 };
          await until(() => flight === null);
          if (!alive()) return;
          await wait(TURN_AFTER_GIFT);
          if (!alive()) return;
          kept = null;
        }
        // Then the flower, from the cart to their hands.
        handing = { type: sale.flowerType, place, to: p, t: 0 };
        await wait(TURN_GONE_BEAT);
        handing = null;
        p.held = sale.flowerType;
        p.happy = TURN_HEART_SECONDS;
        chime();
        await wait(TURN_HEART_BEAT);
        if (!alive()) return;
        if (!gave && holdsOutEmptyHands(s.day, i)) {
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
        passPair = { from: p, to: her };
        p.tx = her.x - PASS_GAP; p.ty = QUEUE_Y + PASS_FRONT;   // a step nearer us, so he passes in front of whoever stands between (and behind her: drawOrder)
        await until(() => p.x === p.tx && p.y === p.ty);
        if (!alive()) return;
        passing = { type: p.held, x0: p.x + grip(p).dx, foot0: p.y + grip(p).dy, to: her, t: 0 };
        p.held = null;
        await wait(PASS_SECONDS);
        if (!alive()) return;
        her.held = passing.type;
        passing = null;
        await wait(TURN_AFTER_PASS);
        if (!alive()) return;
      }
      passPair = null;

      p.leaving = true;
      p.held = null;                                            // the flower is gone from them as they set off
      p.tx = EXIT.x; p.ty = EXIT.y;
      const st = game.state;
      st.queue.slice(st.served).forEach((v, k) => { byVillager(v).tx = slot(k); });
      await wait(TURN_LEAVE_BEAT);
    }
    await wait(DUSK_CLOSE_BEAT);
    if (!alive()) return;
    if (!alive() || closed) return;
    game.set(closeShop(game.state));
    closed = true;
    events.onClosed();
  };

  const updatePerson = (p: Person, dt: number) => {
    const dx = p.tx - p.x, dy = p.ty - p.y, d = Math.hypot(dx, dy), sp = VILLAGER_SPEED * dt;
    if (d > sp) { p.x += dx / d * sp; p.y += dy / d * sp; p.walking = true; p.walkT += dt; p.dir = facing(dx, dy, p.dir); }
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
    const key = `${stage}|${amount}|${treeStage(s.day)}`;
    if (key === backdropKey) return;
    backdropKey = key;
    drawFaded(bctx, game.art.get('street'), () => game.art.faded('street'), amount, []);
    const nth = kindCounter();
    STREET_SPOTS.forEach(spot => {
      const k = nth(spot.kind);
      if (stage < spot.stage) return;
      drawDecay(bctx, game.art, spot, k, amount, s.town);
    });
    drawTrees(s.day, amount);
  };

  /** The three trees, in front of the cottages and whatever is nailed to them: in leaf, then bare; they lose colour with the street. */
  const drawTrees = (day: number, amount: number) => {
    const stage = treeStage(day);   // in leaf, thinning, bare
    STREET_TREES.forEach((root, n) => {
      const id = stage === 2 ? `street-tree-bare-${n}` : stage === 1 ? `street-tree-thin-${n}` : `street-tree-${n}`;
      const k = STREET_TREE_H / imageSize(game.art.get(`street-tree-${n}`)).h, size = imageSize(game.art.get(id)), w = size.w * k, h = size.h * k;
      bctx.fillStyle = streetTreeShadow(amount);
      bctx.beginPath(); bctx.ellipse(root.x, root.y - 6, STREET_TREE_SHADOW_RX, STREET_TREE_SHADOW_RY, 0, 0, Math.PI * 2); bctx.fill();
      drawSpriteFaded(bctx, game.art.get(id), () => game.art.faded(id), amount, root.x - w / 2, root.y - h, w, h);
    });
  };

  const drawFlowerAt = (ctx: CanvasRenderingContext2D, type: number, x: number, footY: number, tall = FLOWER_H) => {
    const img = game.art.get(`flower-cut-${type}`), w = widthAt(img, tall);
    ctx.drawImage(img, x - w / 2, footY - tall, w, tall);
  };

  const drawSeller = (ctx: CanvasRenderingContext2D, t: number) => {
    const concerned = game.state.basket.length === 0 && !kept && !handing;   // from the last flower leaving her cart until the scene ends
    const img = game.art.get(concerned ? 'seller-concerned-front' : 'seller-empty-front'), w = widthAt(img, SELLER_H);
    const feet = SELLER.y + (concerned ? CONCERN_DROP : 0);
    const bob = Math.sin(t * BREATH_RATE * (concerned ? CONCERN_BREATH : 1)) * BREATH_PX;
    ctx.fillStyle = 'rgba(0,0,0,0.2)';                // her shadow, as each villager has
    ctx.beginPath(); ctx.ellipse(SELLER.x, SELLER.y, w * 0.4, 12, 0, 0, Math.PI * 2); ctx.fill();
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
    if (kept) drawFlowerAt(ctx, kept.type, SHELF[kept.place].x, SHELF[kept.place].y);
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
    // A last row of a word or two is wrapped again, shorter, so the rows come out about even.
    const text = giftCaption(gift), first = wrapText(text, CAPTION_WRAP);
    const rows = first.length > 1 && first[first.length - 1].length < CAPTION_WRAP / 3 ? wrapText(text, Math.ceil(text.length / first.length) + 2) : first;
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
    // Crisp when drawn a whole number of times its size; smoothed when its picture is bigger than the card shows it,
    // or nearest-neighbour would drop whole pixels.
    const big = imageSize(game.art.get(`gift-${gift}`));
    ctx.imageSmoothingEnabled = Math.max(big.w, big.h) > GIFT_SHOW_PX;
    ctx.imageSmoothingQuality = 'high';
    drawGiftAt(ctx, game.art, gift, SHOW.x, SHOW.y, GIFT_SHOW_PX);
    ctx.restore();
  };

  const drawInAir = (ctx: CanvasRenderingContext2D) => {
    if (flight) {
      // Out of their hand and up to the middle, growing; held there over its line; then down to its place on the cart, shrinking.
      const ease = (u: number) => u * u * (3 - 2 * u), t = flight.t, down = t - GIFT_SHOW_IN - GIFT_SHOW_HOLD;
      if (t < GIFT_SHOW_IN) {
        const e = ease(t / GIFT_SHOW_IN);
        drawGiftAt(ctx, game.art, flight.gift, flight.x0 + (SHOW.x - flight.x0) * e, flight.y0 + (SHOW.y - flight.y0) * e, giftPx(flight.gift) + (GIFT_SHOW_PX - giftPx(flight.gift)) * e);
      } else if (down < 0) {
        drawShown(ctx, flight.gift, Math.min(1, (t - GIFT_SHOW_IN) / GIFT_SHOW_FADE, -down / GIFT_SHOW_FADE));
      } else {
        const u = Math.min(1, down / GIFT_FLIGHT_SECONDS), e = ease(u);
        drawGiftAt(ctx, game.art, flight.gift, SHOW.x + (flight.x1 - SHOW.x) * e, SHOW.y + (flight.y1 - SHOW.y) * e - Math.sin(Math.PI * u) * GIFT_FLIGHT_ARC, GIFT_SHOW_PX + (giftPx(flight.gift) - GIFT_SHOW_PX) * e);
      }
    }
    if (handing) {
      // Off the shelf and into their hands, growing smaller to suit the hand.
      const from = SHELF[handing.place], to = handing.to, u = Math.min(1, handing.t / TURN_GONE_BEAT), e = u * u * (3 - 2 * u);
      drawFlowerAt(ctx, handing.type, from.x + (to.x + grip(to).dx - from.x) * e, from.y + (to.y + grip(to).dy - from.y) * e - Math.sin(Math.PI * u) * HAND_ARC, FLOWER_H + (HELD_FLOWER_H - FLOWER_H) * e);
    }
    if (passing) {
      // Drawn as a held flower is, from his hands to hers.
      const toX = passing.to.x + grip(passing.to).dx, toFoot = passing.to.y + grip(passing.to).dy, u = Math.min(1, passing.t / PASS_SECONDS), e = u * u * (3 - 2 * u);
      drawFlowerAt(ctx, passing.type, passing.x0 + (toX - passing.x0) * e, passing.foot0 + (toFoot - passing.foot0) * e, HELD_FLOWER_H);
    }
  };

  const drawPerson = (ctx: CanvasRenderingContext2D, p: Person, t: number, amount: number) => {
    if (p.alpha <= 0) return;
    const day = game.state.day, id = isWorn(p.v, day) ? `villager-worn-${p.v}` : `villager-${p.v}`;
    const { w, h } = assetDef(`villager-${p.v}`);
    const { breath, shift, lift: idleLift, lean: idleLean } = idle(p, t);
    // Walking, they stride the way they go; the bob is only for while those pictures are missing.
    const gift = carrying(p), hold = gift === null ? null : holdingId(p, gift), cup = cuppingId(p, gift);
    // Someone carrying a gift keeps hold of it as they shuffle up the queue, so they bob instead of striding.
    const stride = p.walking && p.happy <= 0 && !hold && !cup ? walkFrame(game.art, p.v, isWorn(p.v, day), p.dir, p.walkT, h) : null;
    const lift = p.happy > 0 ? Math.abs(Math.sin(p.happy * 7)) * HOP_HAPPY : stride ? 0 : p.walking ? (Math.floor(p.walkT * WALK_FPS) % 2) * WALK_BOB : idleLift;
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
    // Hands cupped before them while a flower is on its way to them, and with it in them.
    const got = (p.held !== null || handing?.to === p || passing?.to === p) && !stride ? receivingId(p) : null;
    if (got) { const gw = widthAt(game.art.get(got), h); drawSpriteFaded(ctx, game.art.get(got), () => game.art.faded(got), amount, -gw / 2, -tall + 6, gw, tall); }
    else if (stride) drawSpriteFaded(ctx, game.art.get(stride.id), () => game.art.faded(stride.id), amount, -stride.w / 2, -stride.h + 6, stride.w, stride.h);
    else if (hold ?? cup) { const pic = (hold ?? cup)!, hw = widthAt(game.art.get(pic), h); drawSpriteFaded(ctx, game.art.get(pic), () => game.art.faded(pic), amount, -hw / 2, -tall + 6, hw, tall); }
    else drawSpriteFaded(ctx, game.art.get(id), () => game.art.faded(id), amount, -w / 2, -tall + 6, w, tall);
    ctx.restore();
    if (p.held !== null) { const g = grip(p, stride !== null); drawFlowerAt(ctx, p.held, x + g.dx, feet + g.dy, HELD_FLOWER_H); }   // over their hands
    // What they have brought to give, in their hand, in full colour however faded they are (when there is no picture of them holding it).
    if (gift !== null && cup && !stride && !got) { const at = inHands(p, gift, tall); drawGift(ctx, gift, x + at.dx, feet + at.dy); }
    else if (gift !== null && !hold) drawGift(ctx, gift, x - w / 2 + HELD_DX, feet - h * HAND_SHARE);
    if (p.happy > 0) drawThanks(ctx, x, feet - h * HAND_SHARE, h, 1 - p.happy / TURN_HEART_SECONDS, p.alpha);
    if (p.sad > 0) drawSorry(ctx, x, feet - h, 1 - p.sad / TURN_HEART_SECONDS, p.alpha);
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
      waiters = []; kept = null; handing = null; passPair = null; people = []; clock = 0; cursorSet = false; speaking = false; lean = 0;
      pending = null; flight = null; passing = null;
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
      if (handing) handing.t += dt;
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
      drawCart(ctx);
      drawShelf(ctx);
      drawGifts(ctx);                                          // the heap against the cart's wheels
      drawSeller(ctx, t);                                      // in front of her cart
      butterflies.draw(ctx, game.art);                         // over the road, under the villagers
      // Front to back by where they stand; the one a flower is being passed to stands in front of whoever brings it.
      const depth = (p: Person) => (passPair && p === passPair.to ? Math.max(p.y, passPair.from.y + 1) : p.y);
      people.slice().sort((a, b) => depth(a) - depth(b)).forEach(p => drawPerson(ctx, p, t, amount));
      drawInAir(ctx);
      // The name of whoever in the queue the pointer rests on, the one nearest the front of the picture.
      const at = hover, over = at && people.filter(p => { const { w, h } = assetDef(`villager-${p.v}`); return p.alpha > 0.5 && Math.abs(at.x - p.x) <= w / 2 && at.y <= p.y && at.y >= p.y - h; }).sort((a, b) => b.y - a.y || a.x - b.x)[0];
      const named = over ? CAST[over.v].name : at ? cats.name?.(at.x, at.y) ?? null : null;   // a villager, else a cat
      if (at && named) drawNameTag(ctx, named, at.x, at.y);
      if (DEBUG) drawDebug(ctx);
    },

    act() { press(); },
    walkTo(x, y) { if (cats.hit?.(x, y)) touchCat(); else press(); },
  };
}
