import { describe, expect, it } from 'vitest';
import scriptMarkdown from '../docs/01.script.md?raw';
import { DAYS, QUEUE } from '../src/config';
import { CAST, GIFTS, SCRIPT, SMALL_GIFTS, type PersonId } from '../src/story/script';
import { renderScript, SCRIPT_END, SCRIPT_START } from '../src/story/render';
import { bubblesFor, giftsGiven, hasTreasure, hush, outToday, queueFor, reasonOf, receiverOf, turnFor } from '../src/story/story';

const days = Array.from({ length: DAYS }, (_, i) => i + 1);

function allSpoken(): string[] {
  const out: string[] = [];
  for (const d of SCRIPT) {
    for (const t of d.queue) {
      if (t.line !== null) out.push(t.line);
      if (t.apology !== null) out.push(t.apology);
    }
    for (const b of d.bubbles) out.push(b.line);
  }
  return out;
}

describe('the story as data', () => {
  it('has five days of eight turns, and a cast of eight in id order', () => {
    expect(SCRIPT).toHaveLength(DAYS);
    for (const d of SCRIPT) expect(d.queue).toHaveLength(QUEUE);
    expect(CAST.map((p) => p.id)).toEqual([0, 1, 2, 3, 4, 5, 6, 7]);
    expect(SMALL_GIFTS).toHaveLength(8);
  });

  it('queues every person exactly once each day', () => {
    for (const d of days) expect([...queueFor(d)].sort()).toEqual([0, 1, 2, 3, 4, 5, 6, 7]);
  });

  it('has the two who go without each day', () => {
    expect(days.map((d) => queueFor(d).slice(6))).toEqual([[3, 1], [6, 2], [5, 4], [0, 3], [7, 5]]);
  });

  it('has apologies and no gift only for the last two', () => {
    for (const d of days) {
      for (let p = 0; p < QUEUE; p++) {
        const t = turnFor(d, p);
        if (p < 6) expect(t.apology).toBeNull();
        else {
          expect(t.apology).not.toBeNull();
          expect(t.gift).toBeNull();
        }
      }
    }
  });

  it('gives each treasure once, on its day, by its owner', () => {
    const treasureDay: Record<string, number> = { fiddle: 3, knitting: 3, paintbox: 3, book: 4, watch: 4, ribbon: 4, kite: 5, honey: 5 };
    for (const p of CAST) {
      const given: { day: number; person: PersonId }[] = [];
      for (const d of days) for (let i = 0; i < QUEUE; i++) {
        const t = turnFor(d, i);
        if (t.gift === p.treasure) given.push({ day: d, person: t.person });
      }
      expect(given).toEqual([{ day: treasureDay[p.treasure], person: p.id }]);
    }
  });

  it('tracks who still has a treasure', () => {
    expect(hasTreasure(2, 3, 0)).toBe(true);
    expect(hasTreasure(2, 3, 1)).toBe(false);
    expect(hasTreasure(2, 5, 0)).toBe(false);
    expect(hasTreasure(2, 1, 0)).toBe(true);
    // Peter is second in the queue on day five.
    expect(hasTreasure(3, 5, 1)).toBe(true);
    expect(hasTreasure(3, 5, 2)).toBe(false);
  });

  it('has each person give exactly two things in a town: one small gift, then their treasure', () => {
    for (const p of CAST) {
      const given: string[] = [];
      for (const d of days) for (let i = 0; i < QUEUE; i++) {
        const t = turnFor(d, i);
        if (t.person === p.id && t.gift !== null) given.push(t.gift);
      }
      expect(given, p.name).toHaveLength(2);
      expect(SMALL_GIFTS, p.name).toContain(given[0]);
      expect(given[1], p.name).toBe(p.treasure);
    }
    expect(new Set(SCRIPT.flatMap((d) => d.queue.map((t) => t.gift)).filter((g) => g !== null && SMALL_GIFTS.includes(g))).size).toBe(8);
  });

  it('lists gifts given so far', () => {
    expect(giftsGiven(1, 6)).toHaveLength(4);
    expect(giftsGiven(5, 8)).toHaveLength(16);
    expect(giftsGiven(1, 0)).toEqual([]);
    const all = giftsGiven(5, 8);
    for (const p of CAST) expect(all).toContain(p.treasure);
  });

  it('keeps every line short, without digits, and without blame', () => {
    for (const s of allSpoken()) {
      expect(s.length, s).toBeLessThanOrEqual(60);
      expect(s, s).not.toMatch(/\d/);
      expect(s, s).not.toMatch(/because|your fault|flowers are gone|no flowers left in|you caused|if only you|you should|you failed|this is wrong/i);
    }
    for (const p of CAST) expect(p.reason.length).toBeLessThanOrEqual(60);
  });

  it('has only nods on day five turns 2, 3 and 4', () => {
    for (const p of [2, 3, 4]) expect(turnFor(5, p).line).toBeNull();
  });

  it('says who is out and what they overhear', () => {
    expect(outToday(5)).toEqual([]);
    expect(outToday(4)).toEqual([0, 4, 3]);
    expect(outToday(3)).toHaveLength(6);
    expect(outToday(1)).toHaveLength(8);
    expect(bubblesFor(4)).toEqual([]);
    expect(bubblesFor(5)).toEqual([]);
    const one = bubblesFor(1);
    expect(one).toHaveLength(8);
    expect(one.find((b) => b.person === 0)?.near).toBe(true);
    expect(one.filter((b) => b.near)).toHaveLength(1);
    expect(bubblesFor(3).every((b) => b.near)).toBe(true);
  });

  it('knows who was sold each flower and each reason', () => {
    expect(receiverOf(1, 0)).toBe(0);
    expect(receiverOf(5, 5)).toBe(2);
    expect(reasonOf(5)).toBe('for Margaret');
  });

  it('rejects out-of-range arguments', () => {
    expect(() => queueFor(0)).toThrow(RangeError);
    expect(() => turnFor(1, 8)).toThrow(RangeError);
    expect(() => receiverOf(1, 6)).toThrow(RangeError);
    expect(() => hasTreasure(8 as PersonId, 1, 0)).toThrow(RangeError);
  });

  it('names every gift once, in GIFTS', () => {
    const ids = GIFTS.map((g) => g.id);
    expect(new Set(ids).size).toBe(16);
    expect(SMALL_GIFTS).toEqual(['invitation', 'sugar-rose', 'apple', 'mittens', 'painting', 'paper-flower', 'candle', 'seeds']);
    for (const d of SCRIPT) for (const t of d.queue) if (t.gift !== null) expect(ids).toContain(t.gift);
    for (const p of CAST) expect(ids).toContain(p.treasure);
  });

  it('matches docs/01.script.md between the markers', () => {
    const md = scriptMarkdown.replace(/\r\n/g, '\n');
    const a = md.indexOf(SCRIPT_START), b = md.indexOf(SCRIPT_END);
    expect(a).toBeGreaterThan(-1);
    expect(b).toBeGreaterThan(a);
    expect(md.slice(a + SCRIPT_START.length, b), 'docs/01.script.md is out of date: run npm run script').toBe(renderScript());
  });
});

describe('the thirtieth flower', () => {
  const at = (picked: number, phase: 'morning' | 'return' | 'afternoon') => ({
    phase, day: 5,
    flowers: Array.from({ length: 30 }, (_, i) => ({ id: i, x: 0, y: 0, type: i % 6, pickedDay: i < picked ? 1 : null, pickedSlot: i < picked ? 0 : null })),
  }) as never;
  it('hushes the meadow only when one flower is left on a morning', () => {
    expect(hush(at(29, 'morning'))).toBe(true);
    expect(hush(at(28, 'morning'))).toBe(false);
    expect(hush(at(30, 'morning'))).toBe(false);
    expect(hush(at(29, 'return'))).toBe(false);
    expect(hush(at(0, 'morning'))).toBe(false);
  });
});
