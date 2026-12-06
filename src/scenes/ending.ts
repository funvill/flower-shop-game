/**
 * The end: in the dark, the card "There are no more flowers.", then the book
 * of every flower turning its own pages, then one button in the dark:
 * "Move to the next town?".
 */
import type { Scene } from '../render/loop';
import { darkNow, showCard, ask, dismiss } from '../ui/overlays';
import { playBook } from '../ui/book';
import type { Game } from './meadow';

const CARD_TEXT = 'There are no more flowers.';
const NEXT_TOWN = 'Move to the next town?';
const BEFORE_CARD_MS = 800, CARD_SECONDS = 6.5;
const BOOK_FADE_MS = 3000;                  // #book's CSS fade, so the button comes once the book has gone
const DARK = '#17152a';                     // the same as #dusk

const sleep = (ms: number) => new Promise<void>(resolve => setTimeout(resolve, ms));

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

/** The card, the book, then "Move to the next town?"; resolves when that is pressed. */
export async function playEnding(game: Game): Promise<void> {
  darkNow();                                // already dark after the last morning; at once on a reload
  await sleep(BEFORE_CARD_MS);
  await showCard(CARD_TEXT, CARD_SECONDS);
  await playBook(game.state.flowers.map(f => f.type), game.art);
  await sleep(BOOK_FADE_MS);
  const { layer, pressed } = ask(NEXT_TOWN);
  void layer.offsetWidth;                   // commit the hidden start so the button fades in
  layer.classList.add('on');
  layer.querySelector('button')?.focus({ preventScroll: true });
  await pressed;
  dismiss(layer);
}
