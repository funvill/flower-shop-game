import { PER_DAY, QUEUE } from './config';
import { loadArt } from './art/loader';
import { startLoop, type Scene } from './render/loop';
import { bindInput } from './input';
import { rng, shuffle } from './rng';
import { newGame, arrive, pick, openShop, serveNext, closeShop, nextMorning, type GameState } from './state/game';
import { placeFlowers } from './world/placement';
import { createMeadow, type Game } from './scenes/meadow';
import { createStreet } from './scenes/street';
import { VILLAGERS } from './content/names';

const FLOWER_SEED = 5, DEV_DAY_SEED = 11;

const cv = document.querySelector<HTMLCanvasElement>('#cv');
const params = new URLSearchParams(location.search);
if (cv) void start(cv);

/**
 * DEVELOPMENT ONLY (`?day=N`, 1 to 6): a game whose earlier days are already
 * played, a seeded choice of six flowers picked on each, built with the real
 * day functions.
 */
function playedUntil(day: number): GameState {
  const random = rng(DEV_DAY_SEED);
  let s = arrive(newGame(placeFlowers(FLOWER_SEED)));
  while (s.day < day && s.phase === 'morning') {
    const unpicked = s.flowers.filter(f => f.pickedDay === null).map(f => f.id);
    for (const id of shuffle(unpicked, random).slice(0, PER_DAY)) s = pick(s, id);
    s = openShop(s, shuffle(VILLAGERS, random).slice(0, QUEUE));
    for (let i = 0; i < QUEUE; i++) s = serveNext(s).state;
    s = nextMorning(closeShop(s));
  }
  return s;
}

/**
 * DEVELOPMENT ONLY (`&phase=afternoon`, with `?day=N`): the morning's six
 * flowers already picked, so the street opens the shop; `&served=N` (0 to 8)
 * also opens it and serves N, to land in the middle of the queue.
 */
function afternoonOf(morning: GameState, served: number | null): GameState {
  const random = rng(DEV_DAY_SEED + morning.day);
  let s = morning;
  const unpicked = s.flowers.filter(f => f.pickedDay === null).map(f => f.id);
  for (const id of shuffle(unpicked, random).slice(0, PER_DAY)) s = pick(s, id);
  if (served === null) return s;
  s = openShop(s, shuffle(VILLAGERS, random).slice(0, QUEUE));
  for (let i = 0; i < served; i++) s = serveNext(s).state;
  return s;
}

async function start(canvas: HTMLCanvasElement) {
  const art = await loadArt();
  const devDay = import.meta.env.DEV && params.has('day') ? Math.min(6, Math.max(1, Math.round(Number(params.get('day')) || 1))) : 1;
  const devArrival = import.meta.env.DEV && params.has('arrival');

  const devAfternoon = import.meta.env.DEV && !devArrival && params.get('phase') === 'afternoon';
  const devServed = params.has('served') ? Math.min(QUEUE, Math.max(0, Math.round(Number(params.get('served')) || 0))) : null;

  let state: GameState = devArrival ? newGame(placeFlowers(FLOWER_SEED)) : playedUntil(devDay);
  if (devAfternoon && state.phase === 'morning') state = afternoonOf(state, devServed);
  let scene: Scene | null = null;
  const input = bindInput(canvas, () => scene!);
  const startedAt = performance.now();

  const game: Game = {
    get state() { return state; },
    set(next) { state = next; },          // saving arrives with Task 10
    art,
    held: () => input.held(),
    time: () => (performance.now() - startedAt) / 1000,
  };

  const street = createStreet(game, { onClosed() { if (import.meta.env.DEV) console.info('street: closed'); } });
  const meadow = createMeadow(game, { onReturned() { scene = street; } });
  scene = devAfternoon && (state.phase === 'return' || state.phase === 'afternoon') ? street : meadow;
  if (devArrival) meadow.playArrival(() => game.set(arrive(game.state)));
  else if (import.meta.env.DEV && state.phase === 'lastMorning') meadow.holdLastMorning(() => console.info('meadow: last morning held'));
  startLoop(canvas, () => scene!);
}
