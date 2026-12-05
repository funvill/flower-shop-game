import { PER_DAY, QUEUE, DAYS, TOWNS } from '../config';

export type Phase = 'arrival' | 'morning' | 'return' | 'afternoon' | 'evening' | 'lastMorning' | 'ended';
export interface Flower { id: number; x: number; y: number; type: number; pickedDay: number | null; }
export interface GameState {
  version: 2;
  town: number;            // which town, 0 to TOWNS - 1
  day: number; phase: Phase; flowers: Flower[];
  basket: number[];        // flower types picked today and not yet sold
  queue: number[];         // villager ids in today's order, set by openShop
  served: number;          // how many of today's queue have had their turn
}

export function newGame(flowers: Flower[], town = 0): GameState {
  return { version: 2, town, day: 1, phase: 'arrival', flowers, basket: [], queue: [], served: 0 };
}

export function arrive(s: GameState): GameState {
  return s.phase === 'arrival' ? { ...s, phase: 'morning' } : s;
}

export function pick(s: GameState, flowerId: number): GameState {
  if (s.phase !== 'morning' || s.basket.length >= PER_DAY) return s;
  const flower = s.flowers.find(f => f.id === flowerId);
  if (!flower || flower.pickedDay !== null) return s;
  const flowers = s.flowers.map(f => (f.id === flowerId ? { ...f, pickedDay: s.day } : f));
  const basket = [...s.basket, flower.type];
  return { ...s, flowers, basket, phase: basket.length === PER_DAY ? 'return' : 'morning' };
}

export function openShop(s: GameState, order: number[]): GameState {
  if (s.phase !== 'return') return s;
  return { ...s, phase: 'afternoon', queue: order.slice(0, QUEUE), served: 0 };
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

/** After the ending: a new game in the next town (after the last, the first again), the cart arriving with `flowers`. */
export function nextTown(s: GameState, flowers: Flower[]): GameState {
  return s.phase === 'ended' ? newGame(flowers, (s.town + 1) % TOWNS) : s;
}
