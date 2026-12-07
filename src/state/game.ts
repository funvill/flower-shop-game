import { PER_DAY, DAYS, SAVE_VERSION } from '../config';
import { TOWNS } from '../world/towns';
import { lucySlotOn, queueFor, saleOrder } from '../story/story';
import { canPick } from './rules';

export type Phase = 'arrival' | 'morning' | 'return' | 'afternoon' | 'evening' | 'lastMorning' | 'ended' | 'leaving';
export interface Flower {
  id: number; x: number; y: number; type: number;
  pickedDay: number | null;
  pickedSlot: number | null;   // 0 to PER_DAY - 1: the order it was picked in on its day; null exactly when pickedDay is
}
export interface GameState {
  version: typeof SAVE_VERSION;
  town: number;            // which town's layout, 0 to TOWNS - 1
  day: number; phase: Phase; flowers: Flower[];
  basket: number[];        // flower types picked today and not yet sold
  queue: number[];         // villager ids in today's order, set by openShop from the script
  served: number;          // how many of today's queue have had their turn
}

export function newGame(flowers: Flower[], town = 0): GameState {
  return { version: SAVE_VERSION, town, day: 1, phase: 'arrival', flowers, basket: [], queue: [], served: 0 };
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
  // The shelf, in the order the flowers will be sold: as picked, but Lucy's own flower waits for her turn.
  const order = saleOrder(s.day, lucySlotOn(s.day, s.flowers));
  const basket = s.basket.length === order.length ? order.map(slot => s.basket[slot]) : s.basket;
  return { ...s, phase: 'afternoon', basket, queue: queueFor(s.day), served: 0 };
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

/** The book has closed: the leaving shot plays ("Go to the next town" comes at its end). */
export function leave(s: GameState): GameState {
  return s.phase === 'ended' ? { ...s, phase: 'leaving' } : s;
}

/**
 * After the leaving shot: a new game at day one in the next town's layout, the
 * cart arriving with `flowers`. There is no last town: after the last layout
 * comes the first again, fresh and full of flowers, for as long as she goes on.
 */
export function nextTown(s: GameState, flowers: Flower[]): GameState {
  return s.phase === 'leaving' ? newGame(flowers, nextTownIndex(s)) : s;
}

/** The layout `nextTown` moves on to from `s`, whose flowers it is given: the next one, wrapping to the first. */
export function nextTownIndex(s: GameState): number {
  return (s.town + 1) % TOWNS;
}
