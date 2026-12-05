/**
 * The dialogue box (`#say` in index.html): a villager's line types itself out,
 * then waits for the player. A press while it is typing only finishes the
 * typing; a press once the whole line has been up for a moment moves on.
 */

const TYPE_MS = 30;           // per character, as in the spike
const MIN_READ_MS = 350;      // the whole line stays up at least this long (the box fades in over 0.4 s)

type Line = { text: string; shown: number; full: number | null; timer: number | null; done: () => void };

let line: Line | null = null;

const box = (): HTMLElement | null => document.getElementById('say');

function showAll(l: Line): void {
  if (l.timer !== null) { clearTimeout(l.timer); l.timer = null; }
  l.shown = l.text.length;
  const b = box();
  if (b) b.textContent = l.text;
  if (l.full === null) l.full = performance.now();
}

/** Types `text` into the box; resolves when the player advances past it. */
export function say(text: string, pitch: number): Promise<void> {
  if (line) { const old = line; showAll(old); line = null; old.done(); }   // never two lines at once
  const b = box();
  if (b) { b.textContent = ''; b.classList.add('on'); }
  return new Promise(resolve => {
    const l: Line = { text, shown: 0, full: null, timer: null, done: () => { b?.classList.remove('on'); resolve(); } };
    line = l;
    const type = () => {
      l.timer = null;
      if (line !== l || l.full !== null) return;
      l.shown++;
      if (b) b.textContent = text.slice(0, l.shown);
      const ch = text[l.shown - 1];
      if ((l.shown - 1) % 3 === 0 && ch !== ' ') mumble(pitch);
      if (l.shown >= text.length) showAll(l);
      else l.timer = window.setTimeout(type, TYPE_MS);
    };
    type();
  });
}

/**
 * SOUND CALL SITE: the villager's mumble, one blip every third letter at about
 * `pitch` Hz. The sound task fills this in; there is no audio yet.
 */
function mumble(pitch: number): void {
  void pitch;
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
