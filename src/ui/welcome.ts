/**
 * The welcome on a fresh game: the title over the still meadow and one
 * button. Nothing starts until it is pressed.
 */
import { ask, dismiss } from './overlays';

const TITLE = 'The Flower Shop';
const OPEN = 'Open a flower shop';

/** Shows the welcome; resolves when "Open a flower shop" is pressed, and fades it away. */
export async function showWelcome(): Promise<void> {
  const title = document.createElement('h1');
  title.textContent = TITLE;
  const { layer, pressed } = ask(OPEN, title);
  layer.classList.add('on', 'welcome');
  layer.querySelector('button')?.focus({ preventScroll: true });   // Enter or Space presses it at once
  await pressed;
  dismiss(layer);
}
