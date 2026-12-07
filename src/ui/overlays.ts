/**
 * The full-screen overlays: `#dusk` (the dark between scenes) in index.html,
 * and the `.ask` layers that hold the game's two buttons. Their fades, and
 * the book's, are timed in config and set on the stage by `setFades`.
 */
import { ASK_FADE_MS, BOOK_FADE_MS, DUSK_FADE_MS, DUSK_SETTLE_MS, END_LINE_FADE_MS } from '../config';
import { sleep } from './sleep';

const el = (id: string): HTMLElement | null => document.getElementById(id);

/**
 * Gives index.html's four CSS fades (#dusk, .ask, #book, .end-line) their durations from config, as custom
 * properties on the stage, so the waits here and the fades on screen never drift apart. Call once at start-up.
 */
export function setFades(): void {
  const stage = el('stage');
  if (!stage) return;
  stage.style.setProperty('--dusk-fade', `${DUSK_FADE_MS}ms`);
  stage.style.setProperty('--ask-fade', `${ASK_FADE_MS}ms`);
  stage.style.setProperty('--book-fade', `${BOOK_FADE_MS}ms`);
  stage.style.setProperty('--end-line-fade', `${END_LINE_FADE_MS}ms`);
}

/** Fades the whole stage to dark (or back from it); resolves when the fade is over. */
export async function dusk(dark: boolean): Promise<void> {
  el('dusk')?.classList.toggle('on', dark);
  await sleep(DUSK_FADE_MS + DUSK_SETTLE_MS);
}

/** Starts the dark lifting and lets presses through at once; does not wait for the fade. */
export function liftDusk(): void {
  el('dusk')?.classList.remove('on');
}

/** Puts the stage in the dark at once, with no fade (opening the page after the ending). */
export function darkNow(): void {
  const d = el('dusk');
  if (!d || d.classList.contains('on')) return;
  d.style.transition = 'none';
  d.classList.add('on');
  void d.offsetWidth;          // commit the dark before the fade comes back
  d.style.transition = '';
}

/**
 * A screen-centred layer (`.ask`) holding `parts` and a button reading
 * `label`, added to the stage. Resolves the first time the button is
 * pressed; a second press does nothing. The caller fades and removes it.
 */
export function ask(label: string, ...parts: HTMLElement[]): { layer: HTMLElement; pressed: Promise<void> } {
  const layer = document.createElement('div');
  layer.className = 'ask';
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'choice';
  button.textContent = label;
  layer.append(...parts, button);
  el('stage')?.append(layer);
  const pressed = new Promise<void>(resolve => {
    button.addEventListener('click', () => { button.disabled = true; resolve(); }, { once: true });
  });
  return { layer, pressed };
}

/** Fades an `.ask` layer out, then takes it off the page; does not wait. */
export function dismiss(layer: HTMLElement): void {
  layer.classList.remove('on');
  setTimeout(() => layer.remove(), ASK_FADE_MS);
}
