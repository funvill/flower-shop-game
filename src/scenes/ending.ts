/**
 * The end of a town: in the dark, one line, "There are no more flowers.";
 * then the book of every flower turning its own pages. The one button,
 * "Go to the next town", comes later: over the grey town, once the cart
 * has gone from it (`askNextTown`, after the leaving shot).
 */
import type { Scene } from '../render/loop';
import { darkNow, ask, dismiss } from '../ui/overlays';
import { clearBook, playBook, plates } from '../ui/book';
import { beforePhoto } from '../render/photo';
import { sleep } from '../ui/sleep';
import type { Game } from './meadow';
import { BOOK_BEFORE_MS, BOOK_FADE_MS, END_LINE_FADE_MS, END_LINE_MS } from '../config';

const NEXT_TOWN = 'Go to the next town';
const NO_MORE = 'There are no more flowers.';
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

/** Shows the line alone in the dark: it fades in, is held, and fades away. Nothing is pressed. */
async function showLine(text: string): Promise<void> {
  const stage = document.getElementById('stage');
  if (!stage) return;
  const line = document.createElement('p');
  line.className = 'end-line';
  line.textContent = text;
  stage.append(line);
  try {
    void line.offsetWidth;                  // commit the hidden start so it fades in
    line.classList.add('on');
    await sleep(END_LINE_FADE_MS + END_LINE_MS);
    line.classList.remove('on');
    await sleep(END_LINE_FADE_MS);
  } finally {
    line.remove();
  }
}

/** The line, then the book; resolves once the book has gone, with the stage still dark. */
export async function playEnding(game: Game): Promise<void> {
  darkNow();                                // already dark after the last morning; at once on a reload
  await sleep(BOOK_BEFORE_MS);
  await showLine(NO_MORE);
  await sleep(BOOK_BEFORE_MS);
  await playBook(plates(game.state.flowers), game.art, beforePhoto(game.art, game.state));
  await sleep(BOOK_FADE_MS);               // #book's fade, so the button comes once the book has gone
  clearBook();                              // faded out: its plates need not stay in the page through the next town
}

/** "Go to the next town", over whatever the stage shows; resolves when it is pressed. */
export async function askNextTown(): Promise<void> {
  const { layer, pressed } = ask(NEXT_TOWN);
  void layer.offsetWidth;                   // commit the hidden start so the button fades in
  layer.classList.add('on');
  layer.querySelector('button')?.focus({ preventScroll: true });
  await pressed;
  dismiss(layer);
}
