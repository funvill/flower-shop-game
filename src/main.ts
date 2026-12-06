/**
 * The whole game: five days of mornings in the meadow and afternoons on the
 * street, saved on every change, from the arrival to the book at the end.
 */
import { PER_DAY, QUEUE, TOWNS, FLOWER_SEED } from './config';
import { loadArt } from './art/loader';
import { startLoop, type Scene } from './render/loop';
import { bindInput } from './input';
import { rng, shuffle } from './rng';
import { newGame, arrive, pick, openShop, serveNext, closeShop, nextMorning, finish, leave, nextTown, type GameState } from './state/game';
import { save, restore, reset, rehydrate, safeLocalStorage } from './state/save';
import { placeFlowers } from './world/placement';
import { townMap } from './world/towns';
import { createMeadow, type Game } from './scenes/meadow';
import { createStreet } from './scenes/street';
import { createDark, playEnding } from './scenes/ending';
import { dusk } from './ui/overlays';
import { showWelcome } from './ui/welcome';
import { mountAbout } from './ui/about';
import { ambientVolume } from './state/rules';
import { unlock, setAmbient } from './audio/sound';

const DEV_DAY_SEED = 11;
const DARK_PAUSE_MS = 1200;                  // between days, in the dark (from the spike's evening())
const DEV_PARAMS = ['reset', 'town', 'day', 'phase', 'served'];

const cv = document.querySelector<HTMLCanvasElement>('#cv');
if (cv) start(cv).catch(console.error);

/** The thirty flowers of a town, the same every time. */
const flowersFor = (town: number) => placeFlowers(FLOWER_SEED + town, townMap(town));

const sleep = (ms: number) => new Promise<void>(resolve => setTimeout(resolve, ms));

/**
 * DEVELOPMENT ONLY (`?day=N`, 1 to 6): a game in `town` whose earlier days
 * are already played, a seeded choice of six flowers picked on each, built
 * with the real day functions.
 */
function playedUntil(day: number, town: number): GameState {
  const random = rng(DEV_DAY_SEED);
  let s = arrive(newGame(flowersFor(town), town));
  while (s.day < day && s.phase === 'morning') {
    const unpicked = s.flowers.filter(f => f.pickedDay === null).map(f => f.id);
    for (const id of shuffle(unpicked, random).slice(0, PER_DAY)) s = pick(s, id);
    s = openShop(s);
    for (let i = 0; i < QUEUE; i++) s = serveNext(s).state;
    s = nextMorning(closeShop(s));
  }
  return s;
}

/**
 * DEVELOPMENT ONLY (`&phase=afternoon`, with `?day=N`): the morning's six
 * flowers already picked and the shop open; `&served=N` (0 to 8) also serves
 * N, to land in the middle of the queue.
 */
function afternoonOf(morning: GameState, served: number): GameState {
  const random = rng(DEV_DAY_SEED + morning.day);
  let s = morning;
  const unpicked = s.flowers.filter(f => f.pickedDay === null).map(f => f.id);
  for (const id of shuffle(unpicked, random).slice(0, PER_DAY)) s = pick(s, id);
  s = openShop(s);
  for (let i = 0; i < served; i++) s = serveNext(s).state;
  return s;
}

/** DEVELOPMENT ONLY (`?town=N`, 0 to TOWNS - 1): the town asked for, or null. */
function devTown(params: URLSearchParams): number | null {
  if (!params.has('town')) return null;
  return Math.min(TOWNS - 1, Math.max(0, Math.round(Number(params.get('town')) || 0)));
}

/** DEVELOPMENT ONLY: the game `?day=N` (with `&phase=afternoon`, `&served=N`, `&town=N`) asks for, or null. */
function devGame(params: URLSearchParams): GameState | null {
  if (!params.has('day')) return null;
  const day = Math.min(6, Math.max(1, Math.round(Number(params.get('day')) || 1)));
  const s = playedUntil(day, devTown(params) ?? 0);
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

  // The card, the book, and "Move to the next town?"; then on to the next town.
  const ending = async () => {
    await playEnding(game);
    game.set(leave(state));                  // the leaving shot comes later (Task 6); for now it is passed straight through
    await moveOn();
  };

  // Leaving: the arrival in the next town, with no welcome; after the last town, the rest (for now the dark).
  const moveOn = async () => {
    const last = state.townsPlayed + 1 >= TOWNS;
    game.set(nextTown(state, flowersFor(last ? 0 : (state.town + 1) % TOWNS)));   // saved: a reload is mid-arrival
    setAmbient(ambientVolume(state.day));
    if (state.phase === 'rest') { scene = dark; return; }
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
      scene = dark;
      void script(moveOn);
      break;
    case 'rest':
      scene = dark;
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
