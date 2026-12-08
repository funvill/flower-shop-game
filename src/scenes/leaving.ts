/**
 * The last of every town, in the grey meadow with a hole where every flower
 * stood: all eight stand along the edges of the cart's road and wave; the
 * cart, in full colour with every gift of the town on it, rolls back down the
 * road it came in by, her walking beside it, and is gone.
 *
 * The grey keeps nobody indoors here: this is the one time all eight are out
 * in a grey town. As she goes they call out their goodbyes, one after another,
 * in speech bubbles (FAREWELLS). Nothing to do.
 */
import { FAREWELL_FROM, FAREWELL_EVERY, FAREWELL_SECONDS, PEOPLE_FADE, LEAVE_WAIT, LEAVE_TRAVEL, LEAVE_AFTER, WAVE_FPS, WAVE_BOB_PX, WAVE_SWAY_PX, WAVE_SWAY_SECONDS, CART_BUMP_EVERY, CART_BUMP_PX, CART_ROCK, DUST_EVERY, DUST_SECONDS, DUST_GROW } from '../config';
import { colourLevel, isWorn } from '../state/rules';
import { FAREWELLS, type PersonId } from '../story/script';
import { drawBubble } from '../ui/bubble';
import { townMap } from '../world/towns';
import { wavingPlaces, cartRolling, pusherAt } from '../world/farewell';
import type { Patch } from '../render/fade';
import type { Scene } from '../render/loop';
import {
  along, arrivalRoute, createGround, drawCart, drawPerson, drawSeller, facing, ownedProps, townLife, patchesOf, personSize, type Dir, type Item, type Point,
} from '../render/meadow';
import type { Game } from './meadow';
import { tickLayers } from '../audio/layers';
import { levelsFor } from '../story/sound';

/** One of the eight, at their waving place. */
interface Waver { person: PersonId; x: number; y: number }
const WAVE_LOOP = [1, 2, 3, 2];                       // the hand raised, out, in, out
const DUST_SPREAD = 60;                               // px across the road a puff may start, about the cart's wheels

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
  let rolled = 0, sinceDust = 0;                       // px of road behind the cart; seconds since its last puff of dust
  let dust: { x: number; y: number; t: number }[] = [];
  let cursorSet = false;

  /** Everyone at their place by the road. */
  const standing = (): Waver[] => wavingPlaces(map()).map((p, person) => ({ person: person as PersonId, x: p.x, y: p.y }));

  /** Every flower is gone and the town is fully grey: the patches all at full strength. */
  const patches = (): Patch[] => patchesOf(game.state.flowers);

  /** Moves `her` to `to`, walking if she went anywhere. */
  const moveHer = (to: Point, dt: number) => {
    const dx = to.x - her.x, dy = to.y - her.y;
    if (dt > 0 && Math.hypot(dx, dy) > 0.01) { dir = facing(dx, dy, dir); moving = true; }
    her.x = to.x; her.y = to.y;
  };

  const updateLeave = (m: Extract<Mode, { kind: 'leave' }>, dt: number) => {
    if (m.rolling) m.t += dt;
    const town = map(), route = arrivalRoute(town);
    const u = Math.min(1, Math.max(0, (m.t - LEAVE_WAIT) / LEAVE_TRAVEL)), eased = Math.pow(u, 1.8);   // slow to start, then away
    const { at, dx, dy } = along(route.points, (1 - eased) * route.length);
    rolled = eased * route.length;
    if (u > 0 && u < 1 && (sinceDust += dt) >= DUST_EVERY) { sinceDust = 0; dust.push({ x: cart.x + (Math.random() - 0.5) * DUST_SPREAD, y: cart.y - 2, t: 0 }); }
    for (const d of dust) d.t += dt;
    dust = dust.filter(d => d.t < DUST_SECONDS);
    cart = { x: at.x, y: at.y, id: m.t < LEAVE_WAIT ? 'cart-closed' : cartRolling(-dx, -dy, rolled) };
    if (u <= 0 && m.rolling) {
      // While the eight wave she goes from her place to the cart's handles.
      const to = pusherAt(route.points, route.length, -1), k = Math.min(1, m.t / LEAVE_WAIT), s = town.start;
      moveHer({ x: s.x + (to.x - s.x) * k, y: s.y + (to.y - s.y) * k }, k < 1 ? dt : 0);
    } else if (u < 1) moveHer(pusherAt(route.points, (1 - eased) * route.length, -1), dt);
    if (m.t >= LEAVE_WAIT + LEAVE_TRAVEL + LEAVE_AFTER) { const done = m.done; mode = { kind: 'still' }; done(); }
  };

  /**
   * Which waving picture someone shows now (only the hand differs between them), and how their body moves with it:
   * a small lift with each swing of the hand and a slow sway. Each keeps their own time.
   */
  const wave = (w: Waver) => {
    const at = clock + w.person * 0.37, frame = WAVE_LOOP[Math.floor(at * WAVE_FPS) % WAVE_LOOP.length], set = isWorn(w.person, game.state.day, true) ? 'worn-' : '';
    const bob = Math.round(Math.abs(Math.sin(at * WAVE_FPS * Math.PI / 2)) * WAVE_BOB_PX);
    const sway = Math.round(Math.sin(at * 2 * Math.PI / WAVE_SWAY_SECONDS + w.person) * WAVE_SWAY_PX);
    return { bob, sway, pose: `villager-${set}wave-${w.person}-${frame}`, stand: `villager-${set}wave-${w.person}-0` };
  };

  /** The cart as it rolls: a small jolt every little way and a slight rock, both from the road gone by, so they slow and quicken with it. */
  const drawRolling = (ctx: CanvasRenderingContext2D, gifts: string[]) => {
    const phase = rolled / CART_BUMP_EVERY * Math.PI, jolt = rolled > 0 ? Math.abs(Math.sin(phase)) * CART_BUMP_PX : 0, rock = rolled > 0 ? Math.sin(phase * 0.5) * CART_ROCK : 0;
    ctx.save();
    ctx.translate(cart.x, cart.y - jolt); ctx.rotate(rock); ctx.translate(-cart.x, -cart.y);
    drawCart(ctx, game.art, cart, gifts);
    ctx.restore();
  };
  /** Each one's goodbye over their head in turn (FAREWELLS), fading in and out, `t` seconds into the shot. */
  const drawFarewells = (ctx: CanvasRenderingContext2D, t: number) => {
    FAREWELLS.forEach((f, i) => {
      const age = t - FAREWELL_FROM - i * FAREWELL_EVERY, w = wavers.find(v => v.person === f.person);
      if (!w || age < 0 || age > FAREWELL_SECONDS) return;
      const alpha = Math.min(1, age / 0.3, (FAREWELL_SECONDS - age) / 0.4);
      drawBubble(ctx, f.line, w.x + wave(w).sway, w.y - personSize(f.person).h + 4, alpha);
    });
  };
  const drawDust = (ctx: CanvasRenderingContext2D) => {
    for (const d of dust) {
      const u = d.t / DUST_SECONDS;
      ctx.fillStyle = `rgba(214, 206, 190, ${(0.5 * (1 - u)).toFixed(3)})`;
      ctx.beginPath(); ctx.ellipse(d.x, d.y - u * 6, 6 + u * DUST_GROW, 3 + u * DUST_GROW * 0.45, 0, 0, Math.PI * 2); ctx.fill();
    }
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
      const items: Item[] = [...ownedProps(ctx, game.art, m, amount, ps, true), ...townLife(ctx, game.art, m, s, amount, ps, clock)];
      // Every gift of the town is packed away inside the cart: none lies loose on it as it goes.
      const gifts: string[] = [];
      items.push({ y: cart.y - 1, draw: () => drawDust(ctx) });
      items.push({ y: cart.y, draw: () => drawRolling(ctx, gifts) });
      items.push({ y: her.y, draw: () => drawSeller(ctx, game.art, ground.canvas, m, her, dir, moving, walking) });
      for (const w of wavers) {
        const { bob, sway, pose, stand } = wave(w);
        const figure = { person: w.person, x: w.x + sway, y: w.y, flip: false, alpha: 1 };   // facing us, as the waving pictures do
        items.push({ y: w.y, draw: () => drawPerson(ctx, game.art, ground.canvas, m, figure, { worn: isWorn(w.person, s.day, true), amount: amount * PEOPLE_FADE, bob, pose, poseStand: stand }) });
      }
      items.sort((a, b) => a.y - b.y).forEach(i => i.draw());
      if (mode.kind === 'leave') drawFarewells(ctx, mode.t);
    },

    act() {},
    walkTo() {},

    play(done) {
      const m = map();
      ground.reset();
      cart = { ...m.cartSpot, id: 'cart-closed' };
      her.x = m.start.x; her.y = m.start.y; dir = 'front'; walking = 0;
      wavers = standing(); rolled = 0; sinceDust = 0; dust = [];
      mode = { kind: 'leave', t: 0, rolling: false, done };
    },

    roll() {
      if (mode.kind === 'leave') mode.rolling = true;
    },
  };
}
