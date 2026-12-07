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

test('a bubble is slid off someone it would cover, as little as it takes, its tail still on the speaker', () => {
  const rows = wrapText('Listen to them. Busy as anything today.');
  const plain = bubbleBox(rows, 600, 300, measure);
  // Someone standing up the screen, under the right half of the bubble.
  const other = { x0: 620, y0: plain.y - 40, x1: 660, y1: plain.y + 60 };
  const moved = bubbleBox(rows, 600, 300, measure, [other]);
  expect(moved.x + moved.w).toBeLessThanOrEqual(other.x0);
  expect(plain.x - moved.x).toBeLessThan(plain.w);
  expect(moved.y).toBe(plain.y);
  expect(Math.abs(moved.tipX - 600)).toBeLessThanOrEqual(1);
  // Nobody under it: it stays where it was.
  expect(bubbleBox(rows, 600, 300, measure, [{ x0: 900, y0: 0, x1: 950, y1: 768 }])).toEqual(plain);
  // Hemmed in on both sides it covers as little as it can, stays on screen and still points at the speaker.
  const tight = bubbleBox(rows, 600, 300, measure, [{ x0: 500, y0: 0, x1: 560, y1: 768 }, { x0: 640, y0: 0, x1: 700, y1: 768 }]);
  expect(tight.x).toBeGreaterThanOrEqual(0); expect(tight.x + tight.w).toBeLessThanOrEqual(W);
  expect(Math.abs(tight.tipX - 600)).toBeLessThanOrEqual(30);
  // Never into the top right corner to get off someone.
  const corner = bubbleBox(rows, 1100, 100, measure, [{ x0: 1000, y0: 0, x1: 1090, y1: 200 }]);
  expect(overlaps(corner, KEEP_OUT)).toBe(false);
});
