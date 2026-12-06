/**
 * The end of a town: in the dark, the book of every flower turning its own
 * pages to its last line, then one button in the dark: "Move on to the
 * next town".
 */
import type { Scene } from '../render/loop';
import { darkNow, ask } from '../ui/overlays';
import { clearBook, playBook, plates } from '../ui/book';
import { sleep } from '../ui/sleep';
import type { Game } from './meadow';

const NEXT_TOWN = 'Move on to the next town';
const BEFORE_BOOK_MS = 800;
const BOOK_FADE_MS = 3000;                  // #book's CSS fade, so the button comes once the book has gone
const DARK = '#17152a';                     // the same as #dusk

/** What the canvas shows while a town's ending plays: only the dark. */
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

/** The book, then "Move on to the next town"; resolves when that is pressed, with the stage still dark. */
export async function playEnding(game: Game): Promise<void> {
  darkNow();                                // already dark after the last morning; at once on a reload
  await sleep(BEFORE_BOOK_MS);
  await playBook(plates(game.state.flowers), game.art);
  await sleep(BOOK_FADE_MS);
  clearBook();                              // faded out: its plates need not stay in the page through the next town
  const { layer, pressed } = ask(NEXT_TOWN);
  void layer.offsetWidth;                   // commit the hidden start so the button fades in
  layer.classList.add('on');
  layer.querySelector('button')?.focus({ preventScroll: true });
  await pressed;
  layer.remove();                           // gone at once, so it never shows over the leaving shot as the dark lifts
}
