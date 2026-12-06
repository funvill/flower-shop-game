/**
 * The last of each town, and the end of the game, in the grey meadow with a
 * hole where every flower stood.
 *
 * The leaving shot (`play`): all eight stand along the edges of the cart's
 * road and wave; the cart, in full colour with every gift of the town on it,
 * rolls back down the road it came in by, her walking beside it, and is gone.
 *
 * The final rest (`rest`): the first town as she left it. The cart rolls in
 * as on any arrival, the eight come out of their doors and wave her in, and
 * then the picture stays. Shown at once, already settled, after a reload.
 *
 * The grey keeps nobody indoors here: this is the one time all eight are out
 * in a grey town. No words, and nothing to do.
 */
import {
  DAYS, QUEUE, PEOPLE_FADE, GO_IN_FADE, LEAVE_WAIT, LEAVE_TRAVEL, LEAVE_AFTER,
  WAVE_HZ, WAVE_BOB, WAVE_LEAN, WAVE_SETTLE, REST_WALK_SPEED, REST_STAGGER, REST_WAVE_ON,
} from '../config';
import { colourLevel, isWorn } from '../state/rules';
import { giftsGiven } from '../story/story';
import type { PersonId } from '../story/script';
import { townMap } from '../world/towns';
import { besideCart, wavingPlaces } from '../world/farewell';
import { findPath } from '../world/path';
import type { Patch } from '../render/fade';
import type { Scene } from '../render/loop';
import {
  ARRIVAL_TOTAL, along, arrivalPose, arrivalRoute, createGround, drawCart, drawPerson, drawSeller, facing, ownedProps,
  type Dir, type Item, type Point,
} from '../render/meadow';
import type { Game } from './meadow';
import { tickLayers } from '../audio/layers';
import { levelsFor } from '../story/sound';

/** One of the eight: where they are, the way left to their place, how far they have come, and how long they have waved. */
interface Waver { person: PersonId; x: number; y: number; route: Point[]; walked: number; out: number }

type Mode =
  | { kind: 'leave'; t: number; rolling: boolean; done: () => void }
  | { kind: 'arrive'; t: number; done: () => void }
  | { kind: 'still' };

export function createLeaving(game: Game): Scene & {
  /** The leaving shot of the town just played, held at its first moment until `roll`; `done` once the road is empty. */
  play(done: () => void): void;
  /** The leaving shot's clock starts: call once the scene is fully in view. */
  roll(): void;
  /** The final rest: with `done`, the cart rolls in and `done` is called once she has stopped; without, the picture as it stays. */
  rest(done?: () => void): void;
} {
  const map = () => townMap(game.state.town);
  const ground = createGround(game.art);
  let mode: Mode = { kind: 'still' };
  let cart: Point & { id: string } = { ...map().cartSpot, id: 'cart-open' };
  const her: Point = { ...map().start };
  let dir: Dir = 'front', moving = false, walking = 0, clock = 0;
  let wavers: Waver[] = [];
  let waveUntil = Infinity;   // by `clock`: when the waving settles (the rest), or never (the leaving shot)
  let parked = false;         // the rest: she has stopped; the waving settles once all eight are in place too
  let cursorSet = false;

  /** Everyone at their place by the road. */
  const standing = (): Waver[] => wavingPlaces(map()).map((p, person) => ({ person: person as PersonId, x: p.x, y: p.y, route: [], walked: Infinity, out: 0 }));

  /** Everyone at their own door, each to come out REST_STAGGER after the one before. */
  const atDoors = (): Waver[] => {
    const m = map(), places = wavingPlaces(m);
    return m.posts.map((post, k) => ({
      person: post.person, x: post.door.x, y: post.door.y, route: findPath(post.door, places[post.person], m), walked: 0, out: -k * REST_STAGGER,
    }));
  };

  /** Every flower is gone and the town is fully grey: the patches all at full strength. */
  const patches = (): Patch[] => game.state.flowers.filter(f => f.pickedDay !== null).map(f => ({ x: f.x, y: f.y, strength: 1 }));

  /** Moves `her` to `to`, walking if she went anywhere. */
  const moveHer = (to: Point, dt: number) => {
    const dx = to.x - her.x, dy = to.y - her.y;
    if (dt > 0 && Math.hypot(dx, dy) > 0.01) { dir = facing(dx, dy, dir); moving = true; }
    her.x = to.x; her.y = to.y;
  };

  const updateLeave = (m: Extract<Mode, { kind: 'leave' }>, dt: number) => {
    if (m.rolling) m.t += dt;
    const town = map(), route = arrivalRoute(town), beside = besideCart(town);
    const u = Math.min(1, Math.max(0, (m.t - LEAVE_WAIT) / LEAVE_TRAVEL)), eased = Math.pow(u, 1.8);   // slow to start, then away
    const { at } = along(route.points, (1 - eased) * route.length);
    cart = { x: at.x, y: at.y, id: m.t < LEAVE_WAIT ? 'cart-closed' : 'cart-travel' };
    if (u > 0 && u < 1) moveHer({ x: at.x + beside.dx, y: at.y + beside.dy }, dt);
    if (m.t >= LEAVE_WAIT + LEAVE_TRAVEL + LEAVE_AFTER) { const done = m.done; mode = { kind: 'still' }; done(); }
  };

  const updateArrive = (m: Extract<Mode, { kind: 'arrive' }>, dt: number) => {
    m.t += dt;
    const pose = arrivalPose(map(), m.t);
    cart = pose.cart;
    if (pose.rolling) moveHer(pose.her, dt);
    else { her.x = pose.her.x; her.y = pose.her.y; dir = 'front'; }
    if (m.t >= ARRIVAL_TOTAL) {
      const done = m.done;
      mode = { kind: 'still' };
      parked = true;
      done();
    }
  };

  /** The eight coming out of their doors and along to their places; once there, waving. */
  const updateWavers = (dt: number) => {
    for (const w of wavers) {
      w.out += dt;
      if (w.out < 0) continue;
      let left = REST_WALK_SPEED * dt;
      while (left > 0 && w.route.length) {
        const next = w.route[0], d = Math.hypot(next.x - w.x, next.y - w.y);
        if (d <= left) { w.x = next.x; w.y = next.y; w.walked += d; left -= d; w.route.shift(); continue; }
        w.x += (next.x - w.x) * left / d; w.y += (next.y - w.y) * left / d; w.walked += left; left = 0;
      }
    }
  };

  /** How far into a wave someone is: lifted px and lean radians, both settling to nothing once the waving stops. */
  const wave = (w: Waver) => {
    if (w.route.length || w.out < 0) return { bob: 0, lean: 0 };
    const k = Math.min(1, Math.max(0, (waveUntil - clock) / WAVE_SETTLE));
    const s = Math.sin(clock * 2 * Math.PI * WAVE_HZ + w.person * 1.3);
    return { bob: Math.max(0, s) * WAVE_BOB * k, lean: s * WAVE_LEAN * k };
  };

  return {
    enter() { cursorSet = false; },

    update(dt) {
      clock += dt;
      moving = false;
      tickLayers(dt, () => levelsFor(game.state, map(), her));   // only the wind is left
      if (mode.kind === 'leave') updateLeave(mode, dt);
      else if (mode.kind === 'arrive') updateArrive(mode, dt);
      updateWavers(dt);
      // All eight wave together for a while once she has stopped and the last of them has reached their place.
      if (parked && waveUntil === Infinity && wavers.every(w => w.out >= 0 && !w.route.length)) waveUntil = clock + REST_WAVE_ON;
      walking = moving ? walking + dt : 0;
    },

    draw(ctx) {
      if (!cursorSet) { ctx.canvas.style.cursor = 'default'; cursorSet = true; }
      const s = game.state, m = map(), amount = 1 - colourLevel(s), ps = patches();
      ground.compose(s, m, amount, ps);
      ctx.drawImage(ground.canvas, 0, 0);
      const items: Item[] = [...ownedProps(ctx, game.art, m, amount, ps)];
      // The leaving shot carries every gift of the town just played; at the rest they are all under the cover of the heap.
      const gifts = s.phase === 'rest' ? [] : giftsGiven(DAYS, QUEUE);
      items.push({ y: cart.y, draw: () => drawCart(ctx, game.art, cart, gifts, s.townsPlayed) });
      items.push({ y: her.y, draw: () => drawSeller(ctx, game.art, ground.canvas, m, her, dir, moving, walking) });
      for (const w of wavers) {
        if (w.out < 0) continue;   // still indoors
        const alpha = Math.min(1, w.walked / GO_IN_FADE), { bob, lean } = wave(w);
        const facingAt = w.route.length ? w.route[0] : cart;   // walking: the way they go; standing: towards the cart
        const figure = { person: w.person, x: w.x, y: w.y, flip: facingAt.x < w.x, alpha };
        items.push({ y: w.y, draw: () => drawPerson(ctx, game.art, ground.canvas, m, figure, { worn: isWorn(w.person, s.day), amount: amount * PEOPLE_FADE, bob, lean }) });
      }
      items.sort((a, b) => a.y - b.y).forEach(i => i.draw());
    },

    act() {},
    walkTo() {},

    play(done) {
      const m = map();
      ground.reset();
      cart = { ...m.cartSpot, id: 'cart-closed' };
      her.x = m.start.x; her.y = m.start.y; dir = 'front'; walking = 0;
      wavers = standing();
      waveUntil = Infinity; parked = false;
      mode = { kind: 'leave', t: 0, rolling: false, done };
    },

    roll() {
      if (mode.kind === 'leave') mode.rolling = true;
    },

    rest(done) {
      const m = map();
      ground.reset();
      dir = 'front'; walking = 0;
      if (done) {
        wavers = atDoors();
        waveUntil = Infinity; parked = false;
        mode = { kind: 'arrive', t: 0, done };
        updateArrive(mode, 0);
        return;
      }
      cart = { ...m.cartSpot, id: 'cart-open' };
      her.x = m.start.x; her.y = m.start.y;
      wavers = standing();
      waveUntil = -Infinity; parked = true;
      mode = { kind: 'still' };
    },
  };
}
