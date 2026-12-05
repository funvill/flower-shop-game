import { TOTAL, FADE_CURVE, PATCH_RADIUS, WORN_COUNT, STREET_STAGE, BUTTERFLIES, CAT_LAST_DAY, LIVELINESS, AMBIENT_VOLUME, DAYS } from '../config';
import type { GameState, Flower } from './game';

// Villager ids are left-to-right positions in villagers.jpg; the elderly fade first, the child last.
export const WORN_ORDER: number[] = [6, 5, 4, 3, 7, 1, 2, 0];

const dayIndex = (day: number): number => Math.min(Math.max(Math.round(day), 1), DAYS) - 1;

export function colourLevel(s: GameState): number {
  const n = s.flowers.filter(f => f.pickedDay !== null && f.pickedDay < s.day).length;
  return Math.min(1, Math.max(0, 1 - Math.pow(n / TOTAL, FADE_CURVE)));
}

export function isGreyed(f: Flower): boolean {
  return f.pickedDay !== null;
}

export function isRunDown(spot: { x: number; y: number }, s: GameState): boolean {
  return s.flowers.some(f => f.pickedDay !== null && f.pickedDay < s.day && Math.hypot(f.x - spot.x, f.y - spot.y) <= PATCH_RADIUS);
}

export function streetStage(day: number): 0 | 1 | 2 | 3 {
  return STREET_STAGE[dayIndex(day)] as 0 | 1 | 2 | 3;
}

export function isWorn(villager: number, day: number): boolean {
  return WORN_ORDER.indexOf(villager) < WORN_COUNT[dayIndex(day)];
}

export function butterflyCount(day: number): number {
  return BUTTERFLIES[dayIndex(day)];
}

export function catPresent(day: number): boolean {
  return Math.min(Math.max(day, 1), DAYS) <= CAT_LAST_DAY;
}

export function liveliness(villager: number, day: number): number {
  return LIVELINESS[dayIndex(day)] * (isWorn(villager, day) ? 0.3 : 1);
}

export function ambientVolume(day: number): number {
  return AMBIENT_VOLUME[dayIndex(day)];
}
