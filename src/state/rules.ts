import { FROG_DAYS, TOTAL, FADE_CURVE, PATCH_RADIUS, STREET_STAGE, BUTTERFLIES, CATS, APPLE_TREE, TREE_STAGE, LIVELINESS, AMBIENT_VOLUME, DAYS, LUCY_FLOWER, LUCY_BLOOM_DAY } from '../config';
import type { GameState } from './game';
import { CAST, SCRIPT } from '../story/script';
import { FLOWER_COLOUR } from '../content/names';

/** Whether Lucy's flower is in bloom on `day`. */
export function bloomed(day: number): boolean {
  return day >= LUCY_BLOOM_DAY;
}

/** Whether the frog is on the pond on `day`: the first day (FROG_DAYS) only; its picture and its croak both follow this. */
export function frogOut(day: number): boolean {
  return day >= 1 && day <= FROG_DAYS;
}

/** Whether flower `flowerId` may be picked now: not if it is gone; Lucy's only on the last day (in any order), or once every other flower is gone. */
export function canPick(s: GameState, flowerId: number): boolean {
  const flower = s.flowers.find(f => f.id === flowerId);
  if (!flower || flower.pickedDay !== null) return false;
  return flowerId !== LUCY_FLOWER || s.day >= DAYS || s.flowers.every(f => f.id === LUCY_FLOWER || f.pickedDay !== null);
}

/** Whether any flower of colour `colour` (FLOWER_COLOUR) is still standing (its butterfly stays while one is). */
export function colourLeft(s: GameState, colour: number): boolean {
  return s.flowers.some(f => FLOWER_COLOUR[f.type] === colour && f.pickedDay === null);
}


const dayIndex = (day: number): number => Math.min(Math.max(Math.round(day), 1), DAYS) - 1;

export function colourLevel(s: GameState): number {
  const n = s.flowers.filter(f => f.pickedDay !== null && f.pickedDay < s.day).length;
  return Math.min(1, Math.max(0, 1 - Math.pow(n / TOTAL, FADE_CURVE)));
}

export function isRunDown(spot: { x: number; y: number }, s: GameState): boolean {
  return runDownNights(spot, s) > 0;
}

/** How many nights `spot` has been run down: since the first flower picked near it (0 if none was before today). */
export function runDownNights(spot: { x: number; y: number }, s: GameState): number {
  const days = s.flowers.filter(f => f.pickedDay !== null && f.pickedDay < s.day && Math.hypot(f.x - spot.x, f.y - spot.y) <= PATCH_RADIUS).map(f => f.pickedDay!);
  return days.length ? s.day - Math.min(...days) : 0;
}

export function streetStage(day: number): 0 | 1 | 2 | 3 {
  return STREET_STAGE[dayIndex(day)] as 0 | 1 | 2 | 3;
}

/** The day on which each of the eight gives their treasured thing away at the cart (Infinity if never). */
const TREASURE_GIVEN: number[] = CAST.map(p => {
  const d = SCRIPT.findIndex(day => day.queue.some(t => t.person === p.id && t.gift === p.treasure));
  return d < 0 ? Infinity : d + 1;
});

/**
 * Whether they look worn and sad: only once they have given their treasured thing away, from the morning after
 * (`afterCart`: from the end of the afternoon they gave it, as when they wave her out of town). Until then they look
 * as they did on the first day, however grey the town has gone.
 */
export function isWorn(villager: number, day: number, afterCart = false): boolean {
  return afterCart ? day >= TREASURE_GIVEN[villager] : day > TREASURE_GIVEN[villager];
}

export function butterflyCount(day: number): number {
  return BUTTERFLIES[dayIndex(day)];
}

export function catCount(day: number): number {
  return CATS[dayIndex(day)];
}

/** Which picture of Sara's apple tree the day shows: 0 in leaf and fruit, 1 bare with its last apples, 2 dead. */
export function appleTreeStage(day: number): number {
  return APPLE_TREE[dayIndex(day)];
}

/** How the town's other trees stand that day: 0 in leaf, 1 thinning, 2 bare. */
export function treeStage(day: number): number {
  return TREE_STAGE[dayIndex(day)];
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
