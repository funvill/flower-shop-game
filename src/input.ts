/**
 * Keyboard and pointer input. Arrows and WASD are a held direction; Space,
 * Enter and E act; a press on the canvas (mouse, pen or touch, through
 * pointer events only, so one tap is one walk) walks there. M mutes.
 * Space and Enter on a focused button (welcome, about, next town) are the
 * button's, not the game's.
 */
import { toGame, type Scene } from './render/loop';
import { toggleMute } from './audio/sound';

const LEFT = ['arrowleft', 'a'], RIGHT = ['arrowright', 'd'], UP = ['arrowup', 'w'], DOWN = ['arrowdown', 's'];
const MOVE = new Set([...LEFT, ...RIGHT, ...UP, ...DOWN]);
const ACT = new Set([' ', 'enter', 'e']);
const BUTTON_KEYS = new Set([' ', 'enter']);                // a focused button's own keys
const MUTE = 'm';

export function bindInput(canvas: HTMLCanvasElement, current: () => Scene): { held(): { dx: number; dy: number } } {
  const keys = new Set<string>();

  addEventListener('keydown', e => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;           // leave browser shortcuts alone
    const k = e.key.toLowerCase();
    if (BUTTON_KEYS.has(k) && (e.target instanceof HTMLButtonElement || e.target instanceof HTMLAnchorElement)) return;   // a focused button or link takes its own Space and Enter; E still picks
    if (MOVE.has(k) || ACT.has(k)) e.preventDefault();       // no page scrolling
    if (e.repeat) return;
    if (ACT.has(k)) current().act();
    else if (MOVE.has(k)) keys.add(k);
    else if (k === MUTE) toggleMute();                       // works even while the player is locked out
  });
  addEventListener('keyup', e => { keys.delete(e.key.toLowerCase()); });
  addEventListener('blur', () => keys.clear());               // a key released elsewhere must not stick

  canvas.style.touchAction = 'none';
  canvas.addEventListener('pointerdown', e => {
    if (!e.isPrimary || e.button !== 0) return;
    e.preventDefault();
    const p = toGame(canvas, e.clientX, e.clientY);
    current().walkTo(p.x, p.y);
  });

  const any = (list: string[]) => list.some(k => keys.has(k));
  return {
    held: () => ({ dx: Number(any(RIGHT)) - Number(any(LEFT)), dy: Number(any(DOWN)) - Number(any(UP)) }),
  };
}
