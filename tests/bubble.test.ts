import { wrapText, bubbleBox, KEEP_OUT } from '../src/ui/bubble';
import { SCRIPT } from '../src/story/script';
import { W, BUBBLE_WRAP } from '../src/config';

test('lines are wrapped to rows of at most BUBBLE_WRAP characters, words kept whole', () => {
  expect(BUBBLE_WRAP).toBeGreaterThanOrEqual(16);
  expect(wrapText("I planted flowers! Right here. They'll be the best ones.", 22)).toEqual(['I planted flowers!', "Right here. They'll be", 'the best ones.']);
  for (const d of SCRIPT) for (const b of d.bubbles) {
    const rows = wrapText(b.line);
    expect(rows.join(' ')).toBe(b.line);
    for (const r of rows) expect(r.length).toBeLessThanOrEqual(BUBBLE_WRAP);
  }
});

const measure = (s: string) => s.length * 7;
const overlaps = (a: { x: number; y: number; w: number; h: number }, r: typeof KEEP_OUT) => a.x < r.x1 && a.x + a.w > r.x0 && a.y < r.y1 && a.y + a.h > r.y0;

test('a bubble sits above the head, on screen, and never over the gathered flowers or the "i"', () => {
  const rows = wrapText('Listen to them. Busy as anything today.');
  const plain = bubbleBox(rows, 600, 300, measure);
  expect(plain.y + plain.h).toBeLessThanOrEqual(300);
  expect(plain.x + plain.w / 2).toBeCloseTo(600, 0);
  for (const x of [20, 700, 1150, 1250, 1360]) for (const head of [60, 150, 200, 260]) {
    const b = bubbleBox(rows, x, head, measure);
    expect(b.x).toBeGreaterThanOrEqual(0); expect(b.x + b.w).toBeLessThanOrEqual(W); expect(b.y).toBeGreaterThanOrEqual(0);
    expect(overlaps(b, KEEP_OUT)).toBe(false);
    expect(b.tailX).toBeGreaterThan(b.x); expect(b.tailX).toBeLessThan(b.x + b.w);
    // The tail leans towards the speaker, never away.
    expect(Math.sign(b.tipX - b.tailX)).toBe(Math.sign(Math.round(x - b.tailX)));
  }
  expect(plain.tipX).toBeCloseTo(600, 0);
  // Lucy at her patch in town 0 (x 1220, head near y 170): the bubble is moved left of the corner, its tail leans right to her.
  const lucy = bubbleBox(wrapText("I planted flowers! Right here. They'll be the best ones."), 1220, 170, measure);
  expect(lucy.x + lucy.w).toBeLessThanOrEqual(KEEP_OUT.x0);
  expect(lucy.tipX).toBeGreaterThan(lucy.tailX);
});
