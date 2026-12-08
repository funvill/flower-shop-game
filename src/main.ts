/**
 * The whole game: five days of mornings in the meadow and afternoons on the
 * street, saved on every change, from the arrival to the book at the end and
 * the leaving shot; then the next town, and the next, for as long as she goes on.
 */
import { QUEUE, FLOWER_SEED, DARK_PAUSE_MS } from './config';
import { loadArt } from './art/loader';
import { startLoop, type Scene } from './render/loop';
import { bindInput } from './input';
import { newGame, arrive, nextMorning, finish, leave, nextTown, nextTownIndex, type GameState } from './state/game';
import { setTimeScale } from './render/loop';
import { resume, afterFailure } from './state/resume';
import { playedUntil, afternoonOf } from './state/dev';
import { save, restore, reset, rehydrate, safeLocalStorage } from './state/save';
import { placeFlowers } from './world/placement';
import { townMap, TOWNS } from './world/towns';
import { createMeadow, type Game } from './scenes/meadow';
import { createStreet } from './scenes/street';
import { askNextTown, createDark, playEnding } from './scenes/ending';
import { clearBook } from './ui/book';
import { createLeaving } from './scenes/leaving';
import { dusk, darkNow, liftDusk, setFades } from './ui/overlays';
import { sleep, holdGame } from './ui/sleep';
import { showWelcome } from './ui/welcome';
import { mountAbout } from './ui/about';
import { unlock } from './audio/sound';
import { setLayers } from './audio/layers';
import { levelsFor } from './story/sound';

const DEV_PARAMS = ['reset', 'town', 'day', 'phase', 'served'];

const cv = document.querySelector<HTMLCanvasElement>('#cv');
if (cv) start(cv).catch(e => { console.error(e); doneLoading(); });   // never left on the loading flower

/** The thirty flowers of a town, the same every time. */
const flowersFor = (town: number) => placeFlowers(FLOWER_SEED + town, townMap(town));

/** DEVELOPMENT ONLY (`?town=N`, 0 to TOWNS - 1): the town asked for, or null. */
function devTown(params: URLSearchParams): number | null {
  if (!params.has('town')) return null;
  return Math.min(TOWNS - 1, Math.max(0, Math.round(Number(params.get('town')) || 0)));
}

/**
 * DEVELOPMENT ONLY: the game `?day=N` (with `&phase=afternoon`, `&served=N`, `&town=N`) asks for, or null.
 * `&phase=book` and `&phase=leaving` go straight to the town's book or its leaving shot (any day).
 */
function devGame(params: URLSearchParams): GameState | null {
  if (!params.has('day')) return null;
  const day = Math.min(6, Math.max(1, Math.round(Number(params.get('day')) || 1)));
  const town = devTown(params) ?? 0;
  const phase = params.get('phase');
  if (phase === 'book' || phase === 'leaving') {
    const ended = finish(playedUntil(flowersFor(town), 6, town));
    return phase === 'book' ? ended : leave(ended);
  }
  const s = playedUntil(flowersFor(town), day, town);
  if (params.get('phase') !== 'afternoon' || s.phase !== 'morning') return s;
  const served = Math.min(QUEUE, Math.max(0, Math.round(Number(params.get('served')) || 0)));
  return afternoonOf(s, served);
}

/** The pictures are in: the loading flower (index.html) fades away, and is gone once it has. */
function doneLoading() {
  const loading = document.getElementById('loading');
  if (!loading) return;
  loading.classList.add('done');
  setTimeout(() => loading.remove(), 1000);
}

async function start(canvas: HTMLCanvasElement) {
  setFades();                                // before anything can fade
  const art = await loadArt();
  if (import.meta.env.DEV) {
    // The dev panel's review pages, instead of the game.
    const params = new URLSearchParams(location.search);
    if (params.has('gallery') || params.has('capture')) { await art.complete; doneLoading(); }
    if (params.has('gallery')) { const { showGallery } = await import('./dev/gallery'); await showGallery(art); return; }
    if (params.has('capture')) { const { runCapture } = await import('./dev/capture'); await runCapture(); return; }
  }
  const store = safeLocalStorage();

  const saved = restore(store);
  let restored = saved && rehydrate(saved, flowersFor(saved.town)), freshTown = 0;   // the flowers stand where this build places them
  if (import.meta.env.DEV) {
    // One-shot: applied, then taken out of the address so a reload resumes the save.
    const params = new URLSearchParams(location.search);
    // `?speed=N` stays in the address: everything that moves in the scenes moves N times as fast (fades and the book do not).
    if (params.has('speed')) setTimeScale(Math.min(16, Math.max(0.25, Number(params.get('speed')) || 1)));
    const { mountDevPanel } = await import('./dev/panel');
    mountDevPanel(() => state);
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
  if (!fresh || freshTown !== 0) await art.complete;   // a game picked up later may open anywhere: every picture first
  doneLoading();                               // a fresh one opens on the first town's first morning, whose pictures are in
  let state: GameState = restored ?? newGame(flowersFor(freshTown), freshTown);

  let scene: Scene;
  let locked = false, busy = false, aboutOpen = false;
  let clockFrom: number | null = fresh ? null : performance.now();   // still until the welcome is pressed
  const ignore: Scene = { enter() {}, update() {}, draw() {}, act() {}, walkTo() {} };
  const noInput = () => locked || aboutOpen;
  const input = bindInput(canvas, () => (noInput() ? ignore : scene));
  mountAbout(open => { aboutOpen = open; holdGame(open); });   // while it is open the game draws on, still, and hears nothing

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

  /** A town is ending (its last morning, the book, the leaving shot): the player has no control until the next town's arrival is over. */
  const finished = () => state.phase === 'lastMorning' || state.phase === 'ended' || state.phase === 'leaving';

  /** Runs one scripted stretch with the player locked out; never two at once. If it throws, the game goes on (`recover`). */
  const script = async (body: () => Promise<void>) => {
    if (busy) return;
    busy = true; locked = true;
    try { await body(); }
    catch (err) { console.error(err); recover(); }
    finally { busy = false; locked = finished(); }
  };

  /**
   * After a stretch threw: nothing left over the stage (the book, a button, the dark), and in the ending or the
   * leaving shot, where a reload would only fail the same way, on to the next town's morning; an arrival under
   * way is over. Never throws.
   */
  const recover = () => {
    try {
      clearBook();
      document.querySelectorAll('.ask').forEach(layer => layer.remove());
      const next = afterFailure(state, flowersFor);
      if (next !== state) { game.set(next); scene = meadow; }
      meadow.endArrival();                   // a cart still rolling in would move her under the player's hands
    } catch { /* the stage is as it is; the dusk still lifts */ }
    liftDusk();                              // at once: a fade awaited in a hidden tab would never end
  };

  // She is back at the cart with six flowers: to the street.
  const toStreet = () => script(async () => {
    if (state.phase !== 'return') return;
    await dusk(true);
    await art.complete;                      // long since, unless the morning was very quick
    scene = street;                          // its enter() opens the shop
    await dusk(false);
  });

  // The street has closed: the next morning, greyer, chosen in the dark.
  const toNextDay = () => script(async () => {
    if (state.phase !== 'evening') return;
    await dusk(true);
    await art.complete;
    game.set(nextMorning(state));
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

  // The book; then the leaving shot.
  const ending = async () => {
    await playEnding(game);
    game.set(leave(state));                  // saved: a reload plays the leaving shot again from the start
    await leavingShot();
  };

  // Out of the dark onto the grey town, the eight waving the cart off down the road; "Go to the next town"; into the dark, and on.
  const leavingShot = async () => {
    scene = leaving;
    const gone = new Promise<void>(done => leaving.play(done));
    await dusk(false);
    leaving.roll();                          // the cart waits, closed, until the town is fully in view
    await gone;
    await askNextTown();                     // the road is empty, the eight still standing by it: on when she chooses
    await dusk(true);
    await moveOn();
  };

  // The arrival in the next town, fresh and full of flowers, with no welcome; after the last layout, the first again.
  const moveOn = async () => {
    game.set(nextTown(state, flowersFor(nextTownIndex(state))));   // saved: a reload is mid-arrival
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

  const plan = resume(state, fresh);
  game.set(plan.state);                      // saved only if it moved on (an evening left, an arrival already under way)
  setLayers(levelsFor(state, townMap(state.town), null));   // heard once a press unlocks sound; each scene keeps them up to date
  scene = { meadow, street, dark, leaving }[plan.scene];
  locked = plan.locked;
  switch (plan.sequence) {
    case 'welcome':
      // Nothing moves until the welcome is pressed: the meadow as the arrival begins, drawn and not updated.
      meadow.playArrival(() => {});
      scene = { ...ignore, draw: ctx => meadow.draw(ctx) };
      void welcome();
      break;
    case 'lastMorning': void script(lastMorning); break;
    case 'ending': void script(ending); break;
    case 'leaving':
      darkNow();                             // the shot comes up out of the dark, from its start
      void script(leavingShot);
      break;
  }
  startLoop(canvas, () => scene, () => aboutOpen);
}
