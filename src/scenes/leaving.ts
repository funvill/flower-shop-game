/**
 * The last of every town, in the grey meadow with a hole where every flower
 * stood: all eight stand along the edges of the cart's road and wave; the
 * cart, in full colour with every gift of the town on it, rolls back down the
 * road it came in by, her walking beside it, and is gone.
 *
 * The grey keeps nobody indoors here: this is the one time all eight are out
 * in a grey town. No words, and nothing to do.
 */
import { DAYS, QUEUE, PEOPLE_FADE, LEAVE_WAIT, LEAVE_TRAVEL, LEAVE_AFTER, WAVE_HZ, WAVE_BOB, WAVE_LEAN } from '../config';
import { colourLevel, isWorn } from '../state/rules';
import { giftsGiven } from '../story/story';
import type { PersonId } from '../story/script';
import { townMap } from '../world/towns';
import { besideCart, wavingPlaces } from '../world/farewell';
import type { Patch } from '../render/fade';
import type { Scene } from '../render/loop';
import {
  along, arrivalRoute, createGround, drawCart, drawPerson, drawSeller, facing, ownedProps, type Dir, type Item, type Point,
} from '../render/meadow';
import type { Game } from './meadow';
import { tickLayers } from '../audio/layers';
import { levelsFor } from '../story/sound';

/** One of the eight, at their waving place. */
interface Waver { person: PersonId; x: number; y: number }

type Mode =
  | { kind: 'leave'; t: number; rolling: boolean; done: () => void }
  | { kind: 'still' };

export function createLeaving(game: Game): Scene & {
  /** The leaving shot of the town just played, held at its first moment until `roll`; `done` once the road is empty. */
  play(done: () => void): void;
  /** The leaving shot's clock starts: call once the scene is fully in view. */
  roll(): void;
} {
  const map = () => townMap(game.state.town);
  const ground = createGround(game.art);
  let mode: Mode = { kind: 'still' };
  let cart: Point & { id: string } = { ...map().cartSpot, id: 'cart-open' };
  const her: Point = { ...map().start };
  let dir: Dir = 'front', moving = false, walking = 0, clock = 0;
  let wavers: Waver[] = [];
  let cursorSet = false;

  /** Everyone at their place by the road. */
  const standing = (): Waver[] => wavingPlaces(map()).map((p, person) => ({ person: person as PersonId, x: p.x, y: p.y }));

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

  /** How far into a wave someone is: lifted px and lean radians. */
  const wave = (w: Waver) => {
    const s = Math.sin(clock * 2 * Math.PI * WAVE_HZ + w.person * 1.3);
    return { bob: Math.max(0, s) * WAVE_BOB, lean: s * WAVE_LEAN };
  };

  return {
    enter() { cursorSet = false; },

    update(dt) {
      clock += dt;
      moving = false;
      tickLayers(dt, () => levelsFor(game.state, map(), her));   // only the wind is left
      if (mode.kind === 'leave') updateLeave(mode, dt);
      walking = moving ? walking + dt : 0;
    },

    draw(ctx) {
      if (!cursorSet) { ctx.canvas.style.cursor = 'default'; cursorSet = true; }
      const s = game.state, m = map(), amount = 1 - colourLevel(s), ps = patches();
      ground.compose(s, m, amount, ps);
      ctx.drawImage(ground.canvas, 0, 0);
      const items: Item[] = [...ownedProps(ctx, game.art, m, amount, ps)];
      // The cart carries every gift of the town just played.
      const gifts = giftsGiven(DAYS, QUEUE);
      items.push({ y: cart.y, draw: () => drawCart(ctx, game.art, cart, gifts) });
      items.push({ y: her.y, draw: () => drawSeller(ctx, game.art, ground.canvas, m, her, dir, moving, walking) });
      for (const w of wavers) {
        const { bob, lean } = wave(w);
        const figure = { person: w.person, x: w.x, y: w.y, flip: cart.x < w.x, alpha: 1 };   // facing the cart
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
      mode = { kind: 'leave', t: 0, rolling: false, done };
    },

    roll() {
      if (mode.kind === 'leave') mode.rolling = true;
    },
  };
}
