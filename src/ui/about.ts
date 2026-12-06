/**
 * The faint "i" in the stage's top right corner and the panel it opens:
 * the game's name, a short description, the version and the credits.
 * Escape, the close button or a press on the dim backdrop closes it.
 */
import { ABOUT } from '../content/about';

const VERSION = `Version ${__APP_VERSION__}`;

/** Adds the "i" button and its panel to the stage; `onOpenChange` hears each open and close. */
export function mountAbout(onOpenChange: (open: boolean) => void): void {
  const stage = document.getElementById('stage');
  if (!stage) return;

  const button = document.createElement('button');
  button.type = 'button';
  button.id = 'about-i';
  button.textContent = 'i';
  button.setAttribute('aria-label', `About ${ABOUT.title}`);
  button.setAttribute('aria-haspopup', 'dialog');

  const backdrop = document.createElement('div');
  backdrop.id = 'about';
  const panel = document.createElement('div');
  panel.className = 'about-panel';
  panel.setAttribute('role', 'dialog');
  panel.setAttribute('aria-modal', 'true');
  panel.setAttribute('aria-labelledby', 'about-title');
  const close = document.createElement('button');
  close.type = 'button';
  close.className = 'about-close';
  close.textContent = '×';
  close.setAttribute('aria-label', 'Close');
  const title = document.createElement('h2');
  title.id = 'about-title';
  title.textContent = ABOUT.title;
  const para = (text: string, className?: string) => {
    const p = document.createElement('p');
    p.textContent = text;
    if (className) p.className = className;
    return p;
  };
  panel.append(close, title, ...ABOUT.body.map(t => para(t)), para(VERSION, 'about-small about-version'),
    ...ABOUT.credits.map(t => para(t, 'about-small')));
  backdrop.append(panel);
  stage.append(button, backdrop);

  let open = false, focusBefore: Element | null = null;
  const setOpen = (next: boolean) => {
    if (next === open) return;
    open = next;
    backdrop.classList.toggle('on', open);
    if (open) {
      focusBefore = document.activeElement;
      close.focus({ preventScroll: true });
    } else if (focusBefore instanceof HTMLElement && focusBefore !== button && focusBefore !== document.body && focusBefore.isConnected) {
      focusBefore.focus({ preventScroll: true });   // back to the welcome or next-town button
    } else {
      close.blur();                                  // so Space and Enter go back to the game
    }
    onOpenChange(open);
  };

  button.addEventListener('click', () => setOpen(true));
  close.addEventListener('click', () => setOpen(false));
  backdrop.addEventListener('click', e => { if (e.target === backdrop) setOpen(false); });
  addEventListener('keydown', e => {
    if (!open) return;
    if (e.key === 'Escape') { e.preventDefault(); setOpen(false); }
    else if (e.key === 'Tab') { e.preventDefault(); close.focus({ preventScroll: true }); }   // the panel's only control
  });
}
