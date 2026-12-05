/** What the villagers say at the cart. The spike's lines, for now (Task 12 replaces them). */
import { DAYS } from '../config';

export type Stage = 'early' | 'mid' | 'late';

/** Days 1-2 early, 3-4 mid, 5 late. */
export function stageFor(day: number): Stage {
  return day <= 2 ? 'early' : day < DAYS ? 'mid' : 'late';
}

/** Said when she hands over a flower. */
export const LINES: Record<Stage, string[]> = {
  early: [
    'Oh, how lovely! These will brighten the whole kitchen.',
    'Good afternoon! I was hoping you would be open today.',
    'My mother used to grow these. Thank you, dear.',
    'What a treat. You have made my day.',
    'One for the windowsill. Perfect.',
    'They smell like summer. Thank you!',
    'I will put this right by the door, so everyone can see it.',
    'You always pick the prettiest ones.',
  ],
  mid: [
    'I do not know what we would do without your stall.',
    'I have been looking forward to this all morning.',
    'The house feels so quiet lately. This helps.',
    'I keep the last one in a cup by my bed. So here I am again.',
    'You are so good to us. Truly.',
    'It is the first thing my little one asks about now.',
    'I walked the long way round to get here. Worth it.',
    'Somehow they look brighter every time.',
  ],
  late: [
    'Thank you. I will hold on to this one.',
    'It is the only colour in the room now. I love it so.',
    'We are so lucky to have you.',
    'I waited since early. I did not mind.',
    'Please do not ever close the stall.',
    'I just sit and look at it, most evenings.',
    'You are the kindest person in town.',
    'It is enough. It is more than enough.',
  ],
};

/** Said by those who reach the cart after the last flower has gone. */
export const NONE_LEFT: Record<Stage, string[]> = {
  early: ['Oh, all gone? Never mind. I will come earlier tomorrow.', 'No matter! It was nice just to walk over.'],
  mid: ['None left? That is alright. It is just nice to see you.', 'Tomorrow, then. I will be first in line.'],
  late: ['That is alright. I will wait.', 'I will come back. I always do.'],
};
