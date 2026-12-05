/**
 * The end: in the dark, the card "There are no more flowers.", then the book
 * of every flower turning its own pages. Then it stays dark.
 */
import type { Scene } from '../render/loop';
import { darkNow, showCard } from '../ui/overlays';
import { playBook } from '../ui/book';
import type { Game } from './meadow';

const CARD_TEXT = 'There are no more flowers.';
const BEFORE_CARD_MS = 800, CARD_SECONDS = 6.5;
const DARK = '#17152a';                     // the same as #dusk

/** What the canvas shows once the game is over: only the dark. */
export function createDark(): Scene {
  let cursorSet = false;
  return {
    enter() { cursorSet = false; },
    update() {},
    draw(ctx) {
      if (!cursorSet) { ctx.canvas.style.cursor = 'default'; cursorSet = true; }
      ctx.fillStyle = DARK;
      ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
    },
    act() {},
    walkTo() {},
  };
}

export async function playEnding(game: Game): Promise<void> {
  darkNow();                                // already dark after the last morning; at once on a reload
  await new Promise(resolve => setTimeout(resolve, BEFORE_CARD_MS));
  await showCard(CARD_TEXT, CARD_SECONDS);
  await playBook(game.state.flowers.map(f => f.type), game.art);
}
