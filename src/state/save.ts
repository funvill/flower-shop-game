import { SAVE_KEY, TOTAL, TOWNS } from '../config';
import type { GameState, Phase } from './game';

export interface Store { getItem(k: string): string | null; setItem(k: string, v: string): void; removeItem(k: string): void; }

const PHASES: readonly string[] = ['arrival', 'morning', 'return', 'afternoon', 'evening', 'lastMorning', 'ended'] satisfies Phase[];

const isNum = (v: unknown): boolean => typeof v === 'number' && Number.isFinite(v);

function isUsable(v: unknown): v is GameState {
  if (typeof v !== 'object' || v === null) return false;
  const s = v as Record<string, unknown>;
  if (s.version !== 2) return false;
  if (!Number.isInteger(s.town) || (s.town as number) < 0 || (s.town as number) >= TOWNS) return false;
  if (typeof s.phase !== 'string' || !PHASES.includes(s.phase)) return false;
  if (!Number.isInteger(s.day) || (s.day as number) < 1 || (s.day as number) > 6) return false;
  if (!isNum(s.served)) return false;
  if (!Array.isArray(s.basket) || !Array.isArray(s.queue)) return false;
  if (!Array.isArray(s.flowers) || s.flowers.length !== TOTAL) return false;
  return s.flowers.every((f: unknown) => {
    if (typeof f !== 'object' || f === null) return false;
    const o = f as Record<string, unknown>;
    return isNum(o.x) && isNum(o.y) && isNum(o.type);
  });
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
