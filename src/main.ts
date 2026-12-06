/**
 * The whole game: five days of mornings in the meadow and afternoons on the
 * street, saved on every change, from the arrival to the book at the end and
 * the leaving shot; three towns of that, then the final rest.
 */
import { QUEUE, TOWNS, FLOWER_SEED } from './config';
import { loadArt } from './art/loader';
import { startLoop, type Scene } from './render/loop';
import { bindInput } from './input';
import { newGame, arrive, nextMorning, finish, leave, nextTown, nextTownIndex, type GameState } from './state/game';
import { playedUntil, afternoonOf } from './state/dev';
import { save, restore, reset, rehydrate, safeLocalStorage } from './state/save';
import { placeFlowers } from './world/placement';
import { townMap } from './world/towns';
import { createMeadow, type Game } from './scenes/meadow';
import { createStreet } from './scenes/street';
import { createDark, playEnding } from './scenes/ending';
import { createLeaving } from './scenes/leaving';
import { dusk, darkNow } from './ui/overlays';
import { sleep } from './ui/sleep';
import { showWelcome } from './ui/welcome';
import { mountAbout } from './ui/about';
import { ambientVolume } from './state/rules';
import { unlock, setAmbient } from './audio/sound';

const DARK_PAUSE_MS = 1200;                  // between days, in the dark (from the spike's evening())
const DEV_PARAMS = ['reset', 'town', 'day', 'phase', 'served', 'played'];

const cv = document.querySelector<HTMLCanvasElement>('#cv');
if (cv) start(cv).catch(console.error);

/** The thirty flowers of a town, the same every time. */
const flowersFor = (town: number) => placeFlowers(FLOWER_SEED + town, townMap(town));

/** DEVELOPMENT ONLY (`?town=N`, 0 to TOWNS - 1): the town asked for, or null. */
function devTown(params: URLSearchParams): number | null {
  if (!params.has('town')) return null;
  return Math.min(TOWNS - 1, Math.max(0, Math.round(Number(params.get('town')) || 0)));
}

/** DEVELOPMENT ONLY (`&played=N`, 0 to TOWNS - 1): how many towns to count as already left, or null. */
function devPlayed(params: URLSearchParams): number | null {
  if (!params.has('played')) return null;
  return Math.min(TOWNS - 1, Math.max(0, Math.round(Number(params.get('played')) || 0)));
}

/** DEVELOPMENT ONLY: the game `?day=N` (with `&phase=afternoon`, `&served=N`, `&town=N`, `&played=N`) asks for, or null. */
function devGame(params: URLSearchParams): GameState | null {
  if (!params.has('day')) return null;
  const day = Math.min(6, Math.max(1, Math.round(Number(params.get('day')) || 1)));
  const town = devTown(params) ?? 0;
  let s = playedUntil(flowersFor(town), day, town);
  const played = devPlayed(params);
  if (played !== null) s = { ...s, townsPlayed: played };
  if (params.get('phase') !== 'afternoon' || s.phase !== 'morning') return s;
  const served = Math.min(QUEUE, Math.max(0, Math.round(Number(params.get('served')) || 0)));
  return afternoonOf(s, served);
}

async function start(canvas: HTMLCanvasElement) {
  const art = await loadArt();
  const store = safeLocalStorage();

  const saved = restore(store);
  let restored = saved && rehydrate(saved, flowersFor(saved.town)), freshTown = 0;   // the flowers stand where this build places them
  if (import.meta.env.DEV) {
    // One-shot: applied, then taken out of the address so a reload resumes the save.
    const params = new URLSearchParams(location.search);
    const town = devTown(params);
    if (params.has('reset') || town !== null) { reset(store); restored = null; }   // `?town=N` alone: a fresh game there
    freshTown = town ?? 0;
    const dev = devGame(params);
    if (dev) { save(dev, store); restored = dev; }
    if (DEV_PARAMS.some(p => params.has(p))) {
      DEV_PARAMS.forEach(p => params.delete(p));
      const query = params.toString();
      history.replaceState(null, '', location.pathname + (query ? `?${query}` : '') + location.hash);
    }
  }
  const fresh = restored === null;
  let state: GameState = restored ?? newGame(flowersFor(freshTown), freshTown);

  let scene: Scene;
  let locked = false, busy = false, aboutOpen = false;
  let clockFrom: number | null = fresh ? null : performance.now();   // still until the welcome is pressed
  const ignore: Scene = { enter() {}, update() {}, draw() {}, act() {}, walkTo() {} };
  const noInput = () => locked || aboutOpen;
  const input = bindInput(canvas, () => (noInput() ? ignore : scene));
  mountAbout(open => { aboutOpen = open; });          // while it is open the game draws on but hears nothing

  const game: Game = {
    get state() { return state; },
    set(next) { if (next === state) return; state = next; save(state, store); },
    art,
    held: () => (noInput() ? { dx: 0, dy: 0 } : input.held()),
    time: () => (clockFrom === null ? 0 : (performance.now() - clockFrom) / 1000),
    locked: noInput,
  };

  const dark = createDark();
  const street = createStreet(game, { onClosed() { void toNextDay(); } });
  const meadow = createMeadow(game, { onReturned() { void toStreet(); } });
  const leaving = createLeaving(game);

  /** The game is over, or is ending: the player never gets control back. */
  const finished = () => state.phase === 'lastMorning' || state.phase === 'ended' || state.phase === 'leaving' || state.phase === 'rest';

  /** Runs one scripted stretch with the player locked out; never two at once. */
  const script = async (body: () => Promise<void>) => {
    if (busy) return;
    busy = true; locked = true;
    try { await body(); } finally { busy = false; locked = finished(); }
  };

  // She is back at the cart with six flowers: to the street.
  const toStreet = () => script(async () => {
    if (state.phase !== 'return') return;
    await dusk(true);
    scene = street;                          // its enter() opens the shop
    await dusk(false);
  });

  // The street has closed: the next morning, greyer, chosen in the dark.
  const toNextDay = () => script(async () => {
    if (state.phase !== 'evening') return;
    await dusk(true);
    game.set(nextMorning(state));
    setAmbient(ambientVolume(game.state.day));
    scene = meadow;
    await sleep(DARK_PAUSE_MS);
    await dusk(false);
    if (game.state.phase === 'lastMorning') await lastMorning();   // after day five
  });

  // The meadow fully grey, her at the cart, held; then the end.
  const lastMorning = async () => {
    await new Promise<void>(done => meadow.holdLastMorning(done));
    await dusk(true);
    game.set(finish(state));
    scene = dark;
    await ending();
  };

  // The book, and "Move to the next town?"; then the leaving shot.
  const ending = async () => {
    await playEnding(game);
    game.set(leave(state));                  // saved: a reload plays the leaving shot again from the start
    await leavingShot();
  };

  // Out of the dark onto the grey town, the eight waving the cart off down the road; into the dark again, and on.
  const leavingShot = async () => {
    scene = leaving;
    const gone = new Promise<void>(done => leaving.play(done));
    await dusk(false);
    leaving.roll();                          // the cart waits, closed, until the town is fully in view
    await gone;
    await dusk(true);
    await moveOn();
  };

  // The arrival in the next town, with no welcome; after the last town, the final rest.
  const moveOn = async () => {
    game.set(nextTown(state, flowersFor(nextTownIndex(state))));   // saved: a reload is mid-arrival, or at rest
    setAmbient(ambientVolume(state.day));
    if (state.phase === 'rest') {
      scene = leaving;                       // the first town again, bare and grey; the eight wave her in, and it stays
      const parked = new Promise<void>(done => leaving.rest(done));
      await dusk(false);
      await parked;
      return;
    }
    scene = meadow;
    const arrived = new Promise<void>(done => meadow.playArrival(done));
    await dusk(false);                       // the dusk lifts on the new meadow as the cart comes in
    await arrived;
    game.set(arrive(state));
  };

  const arrival = () => script(async () => {
    save(state, store);                      // from now on a reload counts the arrival as seen
    clockFrom = performance.now();
    scene = meadow;                          // its enter() leaves the arrival be
    await new Promise<void>(done => meadow.playArrival(done));
    game.set(arrive(state));
  });

  // A fresh game waits on the welcome; then it starts, and sound may (whatever sound does, the game starts first).
  const welcome = async () => {
    await showWelcome();
    void arrival();
    unlock();                                // browsers allow sound only after a press
  };
  // Every press may wake sound: a touch is only a gesture on release, and phones suspend audio.
  addEventListener('keydown', unlock);
  addEventListener('pointerup', unlock);

  if (state.phase === 'evening') game.set(nextMorning(state));       // closed, then the page was left
  if (state.phase === 'arrival' && !fresh) game.set(arrive(state));   // the arrival was already under way

  setAmbient(ambientVolume(state.day));       // heard once a press unlocks sound
  switch (state.phase) {
    case 'arrival':
      // Nothing moves until the welcome is pressed: the meadow as the arrival begins, drawn and not updated.
      meadow.playArrival(() => {});
      scene = { ...ignore, draw: ctx => meadow.draw(ctx) };
      locked = true;
      void welcome();
      break;
    case 'lastMorning':
      scene = meadow;
      void script(lastMorning);
      break;
    case 'ended':
      scene = dark;
      void script(ending);
      break;
    case 'leaving':
      darkNow();                             // the shot comes up out of the dark, from its start
      scene = leaving;
      void script(leavingShot);
      break;
    case 'rest':
      leaving.rest();                        // the picture as it stays, without the arrival again
      scene = leaving;
      locked = true;
      break;
    case 'afternoon':
      scene = street;
      break;
    default:                                 // 'morning', or 'return' (she walks back again)
      scene = meadow;
  }
  startLoop(canvas, () => scene);
}
