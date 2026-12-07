/**
 * DEVELOPMENT ONLY: games partway through, built with the real day functions,
 * for the `?day=N` URL parameters that main.ts reads behind import.meta.env.DEV.
 */
import { PER_DAY, QUEUE } from '../config';
import { rng, shuffle } from '../rng';
import { newGame, arrive, pick, openShop, serveNext, closeShop, nextMorning, type Flower, type GameState } from './game';
import { canPick } from './rules';

const DEV_DAY_SEED = 11;

/**
 * Picks until the basket is full, each time the first flower in a seeded
 * shuffle that can be picked now; one at a time, because Lucy's flower becomes
 * pickable only on the last day, or once the others are gone.
 */
function pickSeeded(s: GameState, random: () => number): GameState {
  const order = shuffle(s.flowers.map(f => f.id), random);
  for (let i = 0; i < PER_DAY; i++) {
    const id = order.find(x => canPick(s, x));
    if (id === undefined) break;
    s = pick(s, id);
  }
  return s;
}

/** A game in `town` on the morning of `day` (1 to 6), six flowers picked on each earlier day. */
export function playedUntil(flowers: Flower[], day: number, town: number): GameState {
  const random = rng(DEV_DAY_SEED);
  let s = arrive(newGame(flowers, town));
  while (s.day < day && s.phase === 'morning') {
    s = openShop(pickSeeded(s, random));
    for (let i = 0; i < QUEUE; i++) s = serveNext(s).state;
    s = nextMorning(closeShop(s));
  }
  return s;
}

/** The morning's six flowers picked and the shop open, with `served` (0 to 8) of the queue already served. */
export function afternoonOf(morning: GameState, served: number): GameState {
  let s = openShop(pickSeeded(morning, rng(DEV_DAY_SEED + morning.day)));
  for (let i = 0; i < served; i++) s = serveNext(s).state;
  return s;
}
