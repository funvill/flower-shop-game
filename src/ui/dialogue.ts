/**
 * The dialogue box (`#say` in index.html): the speaker's head on the left, a
 * villager's name above their line, and the line typing itself out, then waiting for the player. A press while it is typing only finishes the
 * typing; a press once the whole line has been up for a moment moves on.
 */
import { mumble } from '../audio/sound';
import { imageSize } from '../art/loader';
import { TYPE_MS, MIN_READ_MS } from '../config';

type Line = { text: string; shown: number; full: number | null; timer: number | null; done: () => void };

let line: Line | null = null;

const HEAD_MARGIN = 1.06;    // a little air round the head in its square
const HEAD_SHARE = 0.4;       // the top of a standing sprite that holds the head

const box = (): HTMLElement | null => document.getElementById('say');
const words = (): HTMLElement | null => document.getElementById('say-text');
const nameTag = (): HTMLElement | null => document.getElementById('say-name');

/**
 * The square of a standing sprite that holds the head: centred on the head itself (the opaque pixels of the sprite's
 * top HEAD_SHARE), as wide as the head or as tall as that band, whichever is more, so no face is cut off at a side.
 */
const headSquares = new WeakMap<object, { x: number; y: number; side: number }>();
function headSquare(sprite: CanvasImageSource): { x: number; y: number; side: number } {
  const known = headSquares.get(sprite as object);
  if (known) return known;
  const { w, h } = imageSize(sprite), band = Math.max(1, Math.round(h * HEAD_SHARE));
  let sq = { x: (w - Math.min(w, band)) / 2, y: 0, side: Math.min(w, band) };
  const c = document.createElement('canvas'); c.width = w; c.height = band;
  const g = c.getContext('2d');
  if (g) {
    g.drawImage(sprite, 0, 0);
    const a = g.getImageData(0, 0, w, band).data;
    let x0 = w, x1 = -1;
    for (let y = 0; y < band; y++) for (let x = 0; x < w; x++) if (a[(y * w + x) * 4 + 3] > 127) { if (x < x0) x0 = x; if (x > x1) x1 = x; }
    if (x1 >= x0) { const side = Math.max(x1 - x0 + 1, band) * HEAD_MARGIN; sq = { x: (x0 + x1 + 1) / 2 - side / 2, y: -side * (HEAD_MARGIN - 1) / 2, side }; }
  }
  headSquares.set(sprite as object, sq);
  return sq;
}

/** Draws the head of a standing sprite into the box's face, or hides the face when nobody is given. */
function showFace(sprite?: CanvasImageSource): void {
  const c = document.getElementById('say-face') as HTMLCanvasElement | null;
  if (!c) return;
  c.hidden = !sprite;
  const g = sprite ? c.getContext('2d') : null;
  if (!sprite || !g) return;
  const { w, h } = imageSize(sprite), sq = headSquare(sprite), k = c.width / sq.side;
  g.imageSmoothingEnabled = false;
  g.clearRect(0, 0, c.width, c.height);
  g.drawImage(sprite, -sq.x * k, -sq.y * k, w * k, h * k);     // the whole sprite, placed so the head's square fills the face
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
