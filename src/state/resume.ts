/**
 * Where the game starts when the page opens, from the saved game (or a fresh
 * one), and where it goes on after a scripted stretch has failed. Pure:
 * main.ts sets the scene and runs the sequence.
 */
import { arrive, leave, nextMorning, nextTown, nextTownIndex, type Flower, type GameState } from './game';

/**
 * What main.ts does on opening: the state to go on from (saved if it differs
 * from the one given), the scene to show, the scripted sequence to run (null:
 * none, the player has control) and whether the player is locked out meanwhile.
 */
export interface Resume {
  state: GameState;
  scene: 'meadow' | 'street' | 'dark' | 'leaving';
  /** welcome: the still meadow until "Open a flower shop", then the arrival; leaving: from the dark, at once. */
  sequence: 'welcome' | 'lastMorning' | 'ending' | 'leaving' | null;
  locked: boolean;
}

/** The opening for `saved`; `fresh` when there was no saved game and `saved` is a new one. */
export function resume(saved: GameState, fresh: boolean): Resume {
  let s = saved;
  if (s.phase === 'evening') s = nextMorning(s);                // closed, then the page was left
  if (s.phase === 'arrival' && !fresh) s = arrive(s);           // the arrival was already under way
  switch (s.phase) {
    case 'arrival': return { state: s, scene: 'meadow', sequence: 'welcome', locked: true };
    case 'lastMorning': return { state: s, scene: 'meadow', sequence: 'lastMorning', locked: true };
    case 'ended': return { state: s, scene: 'dark', sequence: 'ending', locked: true };
    case 'leaving': return { state: s, scene: 'leaving', sequence: 'leaving', locked: true };
    case 'afternoon': return { state: s, scene: 'street', sequence: null, locked: false };
    default: return { state: s, scene: 'meadow', sequence: null, locked: false };   // 'morning', or 'return' (she walks back again)
  }
}

/**
 * The state to go on from after a scripted stretch threw. In the ending and
 * the leaving shot a reload would only fail the same way again, so she goes
 * on to the next town's first morning (`flowersFor` gives a town's flowers);
 * an arrival counts as over. Any other phase is left as it is.
 */
export function afterFailure(s: GameState, flowersFor: (town: number) => Flower[]): GameState {
  if (s.phase === 'ended') s = leave(s);
  if (s.phase === 'leaving') s = nextTown(s, flowersFor(nextTownIndex(s)));
  if (s.phase === 'arrival') s = arrive(s);
  return s;
}
