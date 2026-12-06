import { TOTAL, FADE_CURVE, PATCH_RADIUS, WORN_COUNT, STREET_STAGE, BUTTERFLIES, CATS, STROLLERS, LIVELINESS, AMBIENT_VOLUME, DAYS } from '../config';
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

export function catCount(day: number): number {
  return CATS[dayIndex(day)];
}

/** Villagers strolling the meadow in the morning; none on the last morning. */
export function strollerCount(day: number): number {
  return Math.round(day) > DAYS ? 0 : STROLLERS[dayIndex(day)];
}

export function liveliness(villager: number, day: number): number {
  return LIVELINESS[dayIndex(day)] * (isWorn(villager, day) ? 0.3 : 1);
}

/** How far the street's foreground grass sways: the day's liveliness, and still on the last day. */
export function grassSway(day: number): number {
  return dayIndex(day) === DAYS - 1 ? 0 : LIVELINESS[dayIndex(day)];
}

export function ambientVolume(day: number): number {
  return AMBIENT_VOLUME[dayIndex(day)];
}
