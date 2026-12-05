import { PER_DAY, QUEUE } from './config';
import { loadArt } from './art/loader';
import { startLoop, type Scene } from './render/loop';
import { bindInput } from './input';
import { rng, shuffle } from './rng';
import { newGame, arrive, pick, openShop, serveNext, closeShop, nextMorning, type GameState } from './state/game';
import { placeFlowers } from './world/placement';
import { createMeadow, type Game } from './scenes/meadow';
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

async function start(canvas: HTMLCanvasElement) {
  const art = await loadArt();
  const devDay = import.meta.env.DEV && params.has('day') ? Math.min(6, Math.max(1, Math.round(Number(params.get('day')) || 1))) : 1;
  const devArrival = import.meta.env.DEV && params.has('arrival');

  let state: GameState = devArrival ? newGame(placeFlowers(FLOWER_SEED)) : playedUntil(devDay);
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

  const meadow = createMeadow(game, { onReturned() { if (import.meta.env.DEV) console.info('meadow: returned to the cart'); } });
  scene = meadow;
  if (devArrival) meadow.playArrival(() => game.set(arrive(game.state)));
  else if (import.meta.env.DEV && state.phase === 'lastMorning') meadow.holdLastMorning(() => console.info('meadow: last morning held'));
  startLoop(canvas, () => meadow);
}
