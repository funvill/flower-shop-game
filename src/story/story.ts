import { DAYS, PER_DAY, QUEUE, TOTAL } from '../config';
import type { GameState } from '../state/game';
import { CAST, SCRIPT, type Bubble, type PersonId, type Turn } from './script';

function dayScript(day: number) {
  if (!Number.isInteger(day) || day < 1 || day > DAYS) throw new RangeError(`day ${day} is out of range`);
  return SCRIPT[day - 1];
}

/** The eight people in the order they queue on `day`; the last two go without. */
export function queueFor(day: number): PersonId[] {
  return dayScript(day).queue.map((t) => t.person);
}

/** The turn at `place` (0..QUEUE-1) of `day`. */
export function turnFor(day: number, place: number): Turn {
  if (!Number.isInteger(place) || place < 0 || place >= QUEUE) throw new RangeError(`place ${place} is out of range`);
  return dayScript(day).queue[place];
}

/** Every gift id given in this town up to and including `served` turns of `day`, in order. */
export function giftsGiven(day: number, served: number): string[] {
  const out: string[] = [];
  for (let d = 1; d <= day; d++) {
    const turns = dayScript(d).queue;
    const upTo = d < day ? QUEUE : Math.min(Math.max(served, 0), QUEUE);
    for (let i = 0; i < upTo; i++) {
      const gift = turns[i].gift;
      if (gift !== null) out.push(gift);
    }
  }
  return out;
}

/** True until the turn on which `person` gives their treasured thing away. */
export function hasTreasure(person: PersonId, day: number, served: number): boolean {
  if (!CAST[person]) throw new RangeError(`person ${person} is unknown`);
  const treasure = CAST[person].treasure;
  return !giftsGiven(day, served).includes(treasure);
}

/** Who the turn at `place` of `queue` hands its flower to: the one it names, if they are still waiting behind the giver; else null. */
export function passTarget(queue: Turn[], place: number): PersonId | null {
  const to = queue[place]?.passesTo;
  if (to === undefined) return null;
  return queue.slice(place + 1).some((t) => t.person === to) ? to : null;
}

/** Who the turn at `place` of `day` hands its flower to in the queue, or null. */
export function passesTo(day: number, place: number): PersonId | null {
  turnFor(day, place);   // throws on a day or place out of range
  return passTarget(dayScript(day).queue, place);
}

/**
 * Whether the person at `place` of `day` holds out empty hands after their sale:
 * served, giving nothing, not passing the flower on, and with their treasured thing already given.
 */
export function holdsOutEmptyHands(day: number, place: number): boolean {
  const turn = turnFor(day, place);
  return place < PER_DAY && turn.gift === null && turn.passesTo === undefined && !hasTreasure(turn.person, day, place);
}

/** Who is out in the meadow on the morning of `day`. */
export function outToday(day: number): PersonId[] {
  return dayScript(day).out.slice();
}

export function bubblesFor(day: number): Bubble[] {
  return dayScript(day).bubbles.slice();
}

export function reasonOf(person: PersonId): string {
  return CAST[person].reason;
}

/** Who was sold the flower picked `slot`-th (0..PER_DAY-1) on `day`. */
export function receiverOf(day: number, slot: number): PersonId {
  if (!Number.isInteger(slot) || slot < 0 || slot >= PER_DAY) throw new RangeError(`slot ${slot} is out of range`);
  return dayScript(day).queue[slot].person;
}

/** The thirtieth flower: on a morning with exactly one flower left the meadow falls still (no one out, no butterflies, only wind). */
export function hush(s: Pick<GameState, 'phase' | 'flowers'>): boolean {
  return s.phase === 'morning' && s.flowers.filter(f => f.pickedDay !== null).length === TOTAL - 1;
}
