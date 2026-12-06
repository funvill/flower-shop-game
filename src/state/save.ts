import { SAVE_KEY, TOTAL, TOWNS, DAYS, PER_DAY, QUEUE, FLOWER_TYPES } from '../config';
import { queueFor } from '../story/story';
import type { Flower, GameState, Phase } from './game';

export interface Store { getItem(k: string): string | null; setItem(k: string, v: string): void; removeItem(k: string): void; }

const PHASES: Record<Phase, true> = { arrival: true, morning: true, return: true, afternoon: true, evening: true, lastMorning: true, ended: true, leaving: true };

const isNum = (v: unknown): boolean => typeof v === 'number' && Number.isFinite(v);
const isIntIn = (v: unknown, lo: number, hi: number): v is number => Number.isInteger(v) && (v as number) >= lo && (v as number) <= hi;

function isUsable(v: unknown): v is GameState {
  if (typeof v !== 'object' || v === null) return false;
  const s = v as Record<string, unknown>;
  if (s.version !== 4) return false;
  if ('townsPlayed' in s) return false;      // the old shape, from when towns ran out
  if (!isIntIn(s.town, 0, TOWNS - 1)) return false;
  if (typeof s.phase !== 'string' || !Object.prototype.hasOwnProperty.call(PHASES, s.phase)) return false;
  if (!isIntIn(s.day, 1, DAYS + 1)) return false;
  const day = s.day;
  if (!Array.isArray(s.basket) || s.basket.length > PER_DAY || !s.basket.every(t => isIntIn(t, 0, FLOWER_TYPES - 1))) return false;
  if (!Array.isArray(s.queue)) return false;
  const queue = s.queue;
  // Empty until the shop opens, then the day's eight exactly in the script's order.
  if (queue.length !== 0) {
    if (day > DAYS || queue.length !== QUEUE) return false;
    const script = queueFor(day);
    if (!queue.every((id, i) => id === script[i])) return false;
  }
  if (!isIntIn(s.served, 0, queue.length)) return false;
  if (!Array.isArray(s.flowers) || s.flowers.length !== TOTAL) return false;
  const lastPickDay = Math.min(day, DAYS);
  return s.flowers.every((f: unknown) => {
    if (typeof f !== 'object' || f === null) return false;
    const o = f as Record<string, unknown>;
    if (!isNum(o.x) || !isNum(o.y) || !isNum(o.type)) return false;
    // A picking order exactly when there is a picking day.
    if (o.pickedDay === null) return o.pickedSlot === null;
    return isIntIn(o.pickedDay, 1, lastPickDay) && isIntIn(o.pickedSlot, 0, PER_DAY - 1);
  });
}

/**
 * A restored game with every flower's place and type taken from `layout` (the
 * town's placement as the code makes it now), keeping only which day each was
 * picked and in what order: a save from before a layout change still matches
 * the meadow drawn.
 */
export function rehydrate(saved: GameState, layout: Flower[]): GameState {
  return { ...saved, flowers: layout.map((f, i) => ({ ...f, pickedDay: saved.flowers[i].pickedDay, pickedSlot: saved.flowers[i].pickedSlot })) };
}

export function save(s: GameState, store: Store | null): void {
  if (!store) return;
  try { store.setItem(SAVE_KEY, JSON.stringify(s)); } catch { /* storage full or denied: the game carries on unsaved */ }
}

export function restore(store: Store | null): GameState | null {
  if (!store) return null;
  try {
    const raw = store.getItem(SAVE_KEY);
    if (raw === null) return null;
    const parsed: unknown = JSON.parse(raw);
    return isUsable(parsed) ? parsed : null;
  } catch { return null; }
}

export function reset(store: Store | null): void {
  if (!store) return;
  try { store.removeItem(SAVE_KEY); } catch { /* nothing to clear if storage is denied */ }
}

export function safeLocalStorage(): Store | null {
  try {
    const ls = globalThis.localStorage;
    if (!ls) return null;
    const probe = '__flower-shop-probe';
    ls.setItem(probe, '1');
    ls.removeItem(probe);
    return ls;
  } catch { return null; }
}
