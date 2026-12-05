/**
 * The full-screen overlays in index.html: `#dusk` (the dark between scenes),
 * `#title` and `#card` (a few words on the dark). Timings from the spike.
 */

const DUSK_MS = 2500;          // the CSS fade is 2.4 s; the spike waited a touch longer
const CARD_AFTER_MS = 3600;    // the card's 3 s fade-out, then a breath in the dark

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

/** Shows `text` as the title for `seconds`, then lets it fade; does not wait. */
export function showTitle(text: string, seconds: number): void {
  const t = el('title');
  if (!t) return;
  t.textContent = text;
  t.classList.add('on');
  setTimeout(() => t.classList.remove('on'), seconds * 1000);
}

/** Shows `text` on the card for `seconds`; resolves once it has faded away again. */
export async function showCard(text: string, seconds: number): Promise<void> {
  const c = el('card');
  if (c) { c.textContent = text; c.classList.add('on'); }
  await sleep(seconds * 1000);
  c?.classList.remove('on');
  await sleep(CARD_AFTER_MS);
}
