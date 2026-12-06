import { PER_DAY, DAYS, TOWNS } from '../config';
import { queueFor } from '../story/story';
import { canPick } from './rules';

export type Phase = 'arrival' | 'morning' | 'return' | 'afternoon' | 'evening' | 'lastMorning' | 'ended' | 'leaving' | 'rest';
export interface Flower {
  id: number; x: number; y: number; type: number;
  pickedDay: number | null;
  pickedSlot: number | null;   // 0 to PER_DAY - 1: the order it was picked in on its day; null exactly when pickedDay is
}
export interface GameState {
  version: 3;
  town: number;            // which town, 0 to TOWNS - 1
  townsPlayed: number;     // how many towns have been fully left, 0 to TOWNS
  day: number; phase: Phase; flowers: Flower[];
  basket: number[];        // flower types picked today and not yet sold
  queue: number[];         // villager ids in today's order, set by openShop from the script
  served: number;          // how many of today's queue have had their turn
}

export function newGame(flowers: Flower[], town = 0, townsPlayed = 0): GameState {
  return { version: 3, town, townsPlayed, day: 1, phase: 'arrival', flowers, basket: [], queue: [], served: 0 };
}

export function arrive(s: GameState): GameState {
  return s.phase === 'arrival' ? { ...s, phase: 'morning' } : s;
}

export function pick(s: GameState, flowerId: number): GameState {
  if (s.phase !== 'morning' || s.basket.length >= PER_DAY || !canPick(s, flowerId)) return s;
  const flower = s.flowers.find(f => f.id === flowerId)!;
  const pickedSlot = s.flowers.filter(f => f.pickedDay === s.day).length;
  const flowers = s.flowers.map(f => (f.id === flowerId ? { ...f, pickedDay: s.day, pickedSlot } : f));
  const basket = [...s.basket, flower.type];
  return { ...s, flowers, basket, phase: basket.length === PER_DAY ? 'return' : 'morning' };
}

/** The shop opens: today's eight queue in the script's order. */
export function openShop(s: GameState): GameState {
  if (s.phase !== 'return') return s;
  return { ...s, phase: 'afternoon', queue: queueFor(s.day), served: 0 };
}

export function serveNext(s: GameState): { state: GameState; villager: number | null; flowerType: number | null } {
  if (s.phase !== 'afternoon' || s.served >= s.queue.length) return { state: s, villager: null, flowerType: null };
  const flowerType = s.basket.length > 0 ? s.basket[0] : null;
  const state = { ...s, basket: s.basket.slice(1), served: s.served + 1 };
  return { state, villager: s.queue[s.served], flowerType };
}

export function closeShop(s: GameState): GameState {
  return s.phase === 'afternoon' && s.served >= s.queue.length ? { ...s, phase: 'evening' } : s;
}

export function nextMorning(s: GameState): GameState {
  if (s.phase !== 'evening') return s;
  const day = s.day + 1;
  return { ...s, day, phase: day > DAYS ? 'lastMorning' : 'morning', basket: [], queue: [], served: 0 };
}

export function finish(s: GameState): GameState {
  return s.phase === 'lastMorning' ? { ...s, phase: 'ended' } : s;
}

/** "Move to the next town?" was pressed: the leaving shot plays. */
export function leave(s: GameState): GameState {
  return s.phase === 'ended' ? { ...s, phase: 'leaving' } : s;
}

/**
 * After the leaving shot: a new game in the next town, the cart arriving with
 * `flowers`; after the last town, the rest. The town wraps so that a game
 * begun in a later town still stays within 0 to TOWNS - 1.
 */
export function nextTown(s: GameState, flowers: Flower[]): GameState {
  if (s.phase !== 'leaving') return s;
  const townsPlayed = s.townsPlayed + 1;
  return townsPlayed < TOWNS ? newGame(flowers, nextTownIndex(s), townsPlayed) : rest(s, flowers);
}

/** The town `nextTown` moves on to from `s`, whose flowers it is given: the next one, or 0 when the rest comes next. */
export function nextTownIndex(s: GameState): number {
  return s.townsPlayed + 1 < TOWNS ? (s.town + 1) % TOWNS : 0;
}

/**
 * The final picture: the first town, every flower gone, nothing more to do.
 * The `pickedSlot` values are filler, not a real picking order: they are there
 * only because every picked flower must have one to pass the save check.
 */
export function rest(s: GameState, flowers: Flower[]): GameState {
  return {
    ...s, version: 3, town: 0, townsPlayed: TOWNS, day: DAYS + 1, phase: 'rest',
    flowers: flowers.map((f, i) => ({ ...f, pickedDay: DAYS, pickedSlot: i % PER_DAY })),
    basket: [], queue: [], served: 0,
  };
}
