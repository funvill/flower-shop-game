/**
 * The dialogue box (`#say` in index.html): the speaker's head on the left, a
 * villager's name above their line, and the line typing itself out, then waiting for the player. A press while it is typing only finishes the
 * typing; a press once the whole line has been up for a moment moves on.
 */
import { mumble } from '../audio/sound';
import { imageSize } from '../art/loader';

const TYPE_MS = 30;           // per character, as in the spike
const MIN_READ_MS = 350;      // the whole line stays up at least this long (the box fades in over 0.4 s)

type Line = { text: string; shown: number; full: number | null; timer: number | null; done: () => void };

let line: Line | null = null;

const HEAD_SHARE = 0.4;       // the top of a standing sprite that holds the head

const box = (): HTMLElement | null => document.getElementById('say');
const words = (): HTMLElement | null => document.getElementById('say-text');
const nameTag = (): HTMLElement | null => document.getElementById('say-name');

/** Draws the head of a standing sprite into the box's face, or hides the face when nobody is given. */
function showFace(sprite?: CanvasImageSource): void {
  const c = document.getElementById('say-face') as HTMLCanvasElement | null;
  if (!c) return;
  c.hidden = !sprite;
  const g = sprite ? c.getContext('2d') : null;
  if (!sprite || !g) return;
  const { w, h } = imageSize(sprite), side = Math.min(w, h * HEAD_SHARE);
  g.imageSmoothingEnabled = false;
  g.clearRect(0, 0, c.width, c.height);
  g.drawImage(sprite, (w - side) / 2, 0, side, side, 0, 0, c.width, c.height);
}

function showAll(l: Line): void {
  if (l.timer !== null) { clearTimeout(l.timer); l.timer = null; }
  l.shown = l.text.length;
  const b = words();
  if (b) b.textContent = l.text;
  if (l.full === null) l.full = performance.now();
}

/**
 * Types `text` into the box beside the speaker's head (`face` is their standing sprite), with
 * `name` above it if given (the seller's is never shown); resolves when the player advances past it.
 */
export function say(text: string, pitch: number, face?: CanvasImageSource, name?: string): Promise<void> {
  if (line) { const old = line; showAll(old); line = null; old.done(); }   // never two lines at once
  const b = words(), frame = box(), n = nameTag();
  showFace(face);
  if (n) { n.textContent = name ?? ''; n.hidden = !name; }
  if (b) b.textContent = '';
  frame?.classList.add('on');
  return new Promise(resolve => {
    const l: Line = { text, shown: 0, full: null, timer: null, done: () => { frame?.classList.remove('on'); resolve(); } };
    line = l;
    const type = () => {
      l.timer = null;
      if (line !== l || l.full !== null) return;
      l.shown++;
      if (b) b.textContent = text.slice(0, l.shown);
      const ch = text[l.shown - 1];
      if ((l.shown - 1) % 3 === 0 && ch !== ' ') mumble(pitch);   // a blip every third letter
      if (l.shown >= text.length) showAll(l);
      else l.timer = window.setTimeout(type, TYPE_MS);
    };
    type();
  });
}

/** The player pressed: finish the typing, or move past the line. True if a line was waiting. */
export function advance(): boolean {
  const l = line;
  if (!l) return false;
  if (l.full === null) { showAll(l); return true; }
  if (performance.now() - l.full < MIN_READ_MS) return true;   // too soon after it appeared: ignored
  line = null;
  l.done();
  return true;
}
