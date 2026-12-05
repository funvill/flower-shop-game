/**
 * What is said at the cart. Any villager's line may be said by any of the eight villagers;
 * the apologies are the seller's.
 */
import { DAYS, PER_DAY, QUEUE } from '../config';
import { rng, shuffle } from '../rng';

export type Stage = 'early' | 'mid' | 'late';

/** Days 1-2 early, 3-4 mid, 5 late. */
export function stageFor(day: number): Stage {
  return day <= 2 ? 'early' : day < DAYS ? 'mid' : 'late';
}

/** Said when she hands over a flower. */
export const LINES: Record<Stage, string[]> = {
  early: [
    'Oh, how lovely! This is going right on the kitchen table.',
    "Good afternoon! I was hoping you'd be open today.",
    'My grandmother had these by her gate. Thank you!',
    "What a treat. You've made my afternoon.",
    'Just right for the windowsill. Perfect.',
    'Mm, it smells like summer.',
    "I'll put it by the front door so everyone sees it.",
    'Oh, I know exactly which jar this is going in.',
    "It'll be the first thing I see in the morning.",
    'Lovely! My sister will be so jealous.',
    'What a nice surprise on a walk. Thank you, dear.',
    "Oh, I'll have to show the neighbours this one.",
  ],
  mid: [
    "I don't know what we'd do without your cart.",
    "I've been looking forward to this all morning.",
    'I keep mine in a cup by my bed, where I can see it.',
    "You're so good to us. Truly.",
    'Everyone at home asks about it first thing now.',
    'I walked the long way round to get here. Worth it.',
    'Coming here is the nicest part of my day.',
    "I'll set it where I can see it while I work.",
    'Thank you. I needed something nice today.',
    'Funny how much a little thing like this helps.',
    "I've started saving jars, just for these.",
    "We're lucky to have you. We really are.",
  ],
  late: [
    "Thank you. I'll hold on to this one.",
    "I'll put it where the light comes in.",
    'I just sit and look at it, most evenings.',
    "Thank you. I'll carry it carefully.",
    'Oh. Thank you. Thank you, dear.',
    "I'll keep it close tonight.",
    "I'll sit with it a while, I think.",
    'This is the part of the day I wait for.',
    "Thank you. I don't know what else to say.",
    "I'll walk it home slowly. There's no hurry.",
    "I'll find a good place for it.",
    "I'm so glad I came out today.",
  ],
};

/** Said by those who reach the cart after the last flower has gone. */
export const NONE_LEFT: Record<Stage, string[]> = {
  early: [
    "Oh, all gone? Never mind. I'll see you tomorrow.",
    'No matter! It was nice just to walk over.',
    "Oh, that's all right, dear. Tomorrow, then.",
    "Ah, never mind! It's a lovely afternoon for a walk.",
  ],
  mid: [
    "None left? That's all right. It's just nice to see you.",
    'Tomorrow, then. It was nice to stop and say hello.',
    "Oh, well. I'm glad I stopped by anyway.",
    "Never mind, dear. I'm glad someone else got one.",
  ],
  // Day 5 uses both, one after the other: the game's last spoken words.
  late: [
    "Oh. That's all right. It was nice to come by.",
    'Never mind, dear. Thank you all the same.',
  ],
};

/**
 * Said by the seller, before the villager answers, to those who reach the cart after the last
 * flower has gone. Short, plain and warm: no cause, no promise, no blame. Drafts for the owner.
 */
export const APOLOGIES: Record<Stage, string[]> = {
  early: [
    "Oh, I'm so sorry. That was my last one.",
    "I'm sorry, dear. They've all gone today.",
    "Oh no. I've nothing left for you. I am sorry.",
    "I'm so sorry. The cart's empty.",
  ],
  mid: [
    "I'm sorry. I wish I had one for you.",
    "Oh, I'm sorry. That's all of them.",
    "I'm so sorry. There isn't one left.",
    "Forgive me. I've none left today.",
  ],
  late: [
    "I'm sorry. I'm so sorry.",
    "I'm sorry. That was the last.",
  ],
};

const STAGES: Stage[] = ['early', 'mid', 'late'];
const FIRST_DAY: Record<Stage, number> = { early: 1, mid: 3, late: DAYS };
const NONE_PER_DAY = QUEUE - PER_DAY;

/**
 * The lines said on a day, in queue order: thanks[i] to the i-th served, noneLeft[j] by the
 * j-th who goes without, after she says apologies[j] to them. Each stage is shuffled once, the same way every time, and each of its
 * days takes the next slice, so no line is said twice in a game and a reload says the same lines.
 */
export function linesForDay(day: number): { thanks: string[]; noneLeft: string[]; apologies: string[] } {
  day = Math.min(DAYS, Math.max(1, day));
  const stage = stageFor(day), seed = STAGES.indexOf(stage) + 1, part = day - FIRST_DAY[stage];
  const thanks = shuffle(LINES[stage], rng(seed)), noneLeft = shuffle(NONE_LEFT[stage], rng(seed + 100));
  const apologies = shuffle(APOLOGIES[stage], rng(seed + 200));
  return {
    thanks: thanks.slice(part * PER_DAY, (part + 1) * PER_DAY),
    noneLeft: noneLeft.slice(part * NONE_PER_DAY, (part + 1) * NONE_PER_DAY),
    apologies: apologies.slice(part * NONE_PER_DAY, (part + 1) * NONE_PER_DAY),
  };
}
