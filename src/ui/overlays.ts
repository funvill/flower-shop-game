/**
 * The full-screen overlays: `#dusk` (the dark between scenes) and `#card`
 * (a few words on the dark) in index.html, and the `.ask` layers that hold
 * the game's two buttons. Timings from the spike.
 */

const DUSK_MS = 2500;          // the CSS fade is 2.4 s; the spike waited a touch longer
const CARD_AFTER_MS = 3600;    // the card's 3 s fade-out, then a breath in the dark
const ASK_FADE_MS = 2000;      // the CSS fade of .ask

const el = (id: string): HTMLElement | null => document.getElementById(id);
const sleep = (ms: number) => new Promise<void>(resolve => setTimeout(resolve, ms));

/** Fades the whole stage to dark (or back from it); resolves when the fade is over. */
export async function dusk(dark: boolean): Promise<void> {
  el('dusk')?.classList.toggle('on', dark);
  await sleep(DUSK_MS);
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

/** Shows `text` on the card for `seconds`; resolves once it has faded away again. */
export async function showCard(text: string, seconds: number): Promise<void> {
  const c = el('card');
  if (c) { c.textContent = text; c.classList.add('on'); }
  await sleep(seconds * 1000);
  c?.classList.remove('on');
  await sleep(CARD_AFTER_MS);
}
