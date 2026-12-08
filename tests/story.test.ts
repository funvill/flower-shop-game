import { describe, expect, it } from 'vitest';
import scriptMarkdown from '../docs/01.script.md?raw';
import { DAYS, PER_DAY, QUEUE } from '../src/config';
import { CAST, GIFTS, SCRIPT, type PersonId, type Turn } from '../src/story/script';
import { renderScript, SCRIPT_END, SCRIPT_START } from '../src/story/render';
import { giftCaption, saleOrder, slotSoldAt,
  bubblesFor, giftsGiven, hasTreasure, holdsOutEmptyHands, hush, outToday, passesTo, passTarget, queueFor, reasonOf, receiverOf, turnFor,
} from '../src/story/story';

const days = Array.from({ length: DAYS }, (_, i) => i + 1);
const places = Array.from({ length: QUEUE }, (_, i) => i);
const ids = CAST.map((p) => p.id);
const treasures = new Set(CAST.map((p) => p.treasure));
// The longest a line may be, in characters: in the dialogue box at the cart (three rows), in a meadow bubble, under a plate in the book.
const LINE_MAX = 145, BUBBLE_MAX = 100, REASON_MAX = 40;
const smallGifts = GIFTS.map((g) => g.id).filter((id) => !treasures.has(id));

/** Every turn of the town, with its day (1-based) and place in the queue. */
const everyTurn = () => days.flatMap((day) => places.map((place) => ({ day, place, turn: turnFor(day, place) })));

function allSpoken(): string[] {
  const out: string[] = [];
  for (const d of SCRIPT) {
    for (const t of d.queue) {
      if (t.line !== null) out.push(t.line);
      if (t.apology !== null) out.push(t.apology);
      if (t.more) out.push(t.more.seller, t.more.reply);
    }
    for (const b of d.bubbles) out.push(b.line);
  }
  return out;
}

describe('the story as data', () => {
  it('has a day for every day, each with a full queue, and a cast in id order', () => {
    expect(SCRIPT).toHaveLength(DAYS);
    for (const d of SCRIPT) expect(d.queue).toHaveLength(QUEUE);
    expect(ids).toEqual(CAST.map((_, i) => i));
    expect(CAST).toHaveLength(QUEUE);
  });

  it('queues every person exactly once each day', () => {
    for (const d of days) expect([...queueFor(d)].sort()).toEqual([...ids].sort());
  });

  it('gives apologies and no gift only to the two at the back, who go without', () => {
    for (const { place, turn } of everyTurn()) {
      if (place < PER_DAY) expect(turn.apology).toBeNull();
      else {
        expect(turn.apology).not.toBeNull();
        expect(turn.gift).toBeNull();
      }
    }
  });

  it('has her say a little more only to those who go without, and to every one of the eight at least once', () => {
    const told = new Set<PersonId>();
    for (const { turn } of everyTurn()) {
      if (!turn.more) continue;
      expect(turn.apology).not.toBeNull();
      told.add(turn.person);
    }
    expect([...told].sort()).toEqual([...ids].sort());
  });

  it('has everyone go without at least once', () => {
    const without = new Set(days.flatMap((d) => queueFor(d).slice(PER_DAY)));
    for (const id of ids) expect(without.has(id), CAST[id].name).toBe(true);
  });

  it('gives each treasure once, by its owner', () => {
    for (const p of CAST) {
      const given = everyTurn().filter(({ turn }) => turn.gift === p.treasure);
      expect(given, p.name).toHaveLength(1);
      expect(given[0].turn.person, p.name).toBe(p.id);
    }
  });

  it('tracks who still has a treasure: until the turn after they give it, and never again', () => {
    for (const p of CAST) {
      const { day, place } = everyTurn().find(({ turn }) => turn.gift === p.treasure)!;
      expect(hasTreasure(p.id, day, place), p.name).toBe(true);
      expect(hasTreasure(p.id, day, place + 1), p.name).toBe(false);
      expect(hasTreasure(p.id, 1, 0), p.name).toBe(true);
      expect(hasTreasure(p.id, DAYS, QUEUE), p.name).toBe(false);
    }
  });

  it('has each person give exactly two things in a town: one small gift, then their treasure', () => {
    for (const p of CAST) {
      const given = everyTurn().filter(({ turn }) => turn.person === p.id && turn.gift !== null).map(({ turn }) => turn.gift);
      expect(given, p.name).toHaveLength(2);
      expect(smallGifts, p.name).toContain(given[0]);
      expect(given[1], p.name).toBe(p.treasure);
    }
    const small = everyTurn().map(({ turn }) => turn.gift).filter((g) => g !== null && smallGifts.includes(g));
    expect(new Set(small).size).toBe(small.length);
    expect(small).toHaveLength(CAST.length);
  });

  it('lists gifts given so far, in order', () => {
    const all = everyTurn().map(({ turn }) => turn.gift).filter((g): g is string => g !== null);
    expect(giftsGiven(DAYS, QUEUE)).toEqual(all);
    expect(giftsGiven(1, 0)).toEqual([]);
    expect(giftsGiven(1, QUEUE)).toEqual(SCRIPT[0].queue.map((t) => t.gift).filter((g) => g !== null));
    for (const p of CAST) expect(all).toContain(p.treasure);
  });

  it('keeps every line, bubble and reason short enough for where it is shown, without digits, and without blame', () => {
    for (const s of allSpoken()) {
      expect(s, s).not.toMatch(/\d/);
      // "Because she's yellow" (Lucy naming her flower, day four) is the owner's line and names no cause; any other because is held to.
      expect(s, s).not.toMatch(/because(?! she's yellow)|your fault|flowers are gone|no flowers left in|you caused|if only you|you should(n't| not| have (left|known|stopped))|you failed|this is wrong/i);
    }
    for (const d of SCRIPT) {
      for (const t of d.queue) for (const s of [t.line, t.apology, t.more?.seller ?? null, t.more?.reply ?? null]) if (s !== null) expect(s.length, s).toBeLessThanOrEqual(LINE_MAX);
      for (const b of d.bubbles) expect(b.line.length, b.line).toBeLessThanOrEqual(BUBBLE_MAX);
    }
    for (const p of CAST) expect(p.reason.length, p.reason).toBeLessThanOrEqual(REASON_MAX);
  });

  it('says who is out and what they overhear, as the script has it', () => {
    for (const d of days) {
      expect(outToday(d)).toEqual(SCRIPT[d - 1].out);
      expect(bubblesFor(d)).toEqual(SCRIPT[d - 1].bubbles);
      for (const b of bubblesFor(d)) expect(SCRIPT[d - 1].out, b.line).toContain(b.person);
    }
    expect(outToday(DAYS)).toEqual([]);
    expect(bubblesFor(DAYS)).toEqual([]);
  });

  it('knows who was sold each flower and each reason', () => {
    for (const { day, place, turn } of everyTurn()) if (place < PER_DAY) expect(receiverOf(day, place)).toBe(turn.person);
    for (const p of CAST) expect(reasonOf(p.id)).toBe(p.reason);
  });

  it('rejects out-of-range arguments', () => {
    expect(() => queueFor(0)).toThrow(RangeError);
    expect(() => queueFor(DAYS + 1)).toThrow(RangeError);
    expect(() => turnFor(1, QUEUE)).toThrow(RangeError);
    expect(() => receiverOf(1, PER_DAY)).toThrow(RangeError);
    expect(() => hasTreasure(CAST.length as PersonId, 1, 0)).toThrow(RangeError);
  });

  it('names every gift once, in GIFTS', () => {
    const giftIds = GIFTS.map((g) => g.id);
    expect(new Set(giftIds).size).toBe(giftIds.length);
    for (const { turn } of everyTurn()) if (turn.gift !== null) expect(giftIds).toContain(turn.gift);
    for (const p of CAST) expect(giftIds).toContain(p.treasure);
  });

  it('has a short line to show under every gift held up at the cart: a sentence, no numbers, no blame', () => {
    for (const g of GIFTS) {
      const c = giftCaption(g.id);
      expect(c, g.id).toMatch(/^[A-Z].*[a-z]\.$/);
      expect(c.length, c).toBeLessThanOrEqual(70);
      expect(c, c).not.toMatch(/\d|you|!/i);
    }
    expect(() => giftCaption('nothing')).toThrow(RangeError);
  });

  it('matches docs/01.script.md between the markers', () => {
    const md = scriptMarkdown.replace(/\r\n/g, '\n');
    const a = md.indexOf(SCRIPT_START), b = md.indexOf(SCRIPT_END);
    expect(a).toBeGreaterThan(-1);
    expect(b).toBeGreaterThan(a);
    expect(md.slice(a + SCRIPT_START.length, b), 'docs/01.script.md is out of date: run npm run script').toBe(renderScript());
  });
});

describe('a flower passed on in the queue', () => {
  const turn = (person: PersonId, passes?: PersonId): Turn => ({ person, line: null, gift: null, apology: null, ...(passes !== undefined ? { passesTo: passes } : {}) });

  it('goes to the person named, while they are still waiting behind the giver', () => {
    expect(passTarget([turn(0), turn(2, 7), turn(7)], 1)).toBe(7);
  });

  it('is not passed when that person has had their turn already, or is not in the queue', () => {
    expect(passTarget([turn(7), turn(2, 7), turn(0)], 1)).toBeNull();
    expect(passTarget([turn(0), turn(2, 7), turn(1)], 1)).toBeNull();
    expect(passTarget([turn(2, 2), turn(0)], 0)).toBeNull();
  });

  it('is not passed on a turn that names nobody', () => {
    expect(passTarget([turn(0), turn(2)], 0)).toBeNull();
  });

  it('follows the script: every turn that names someone waiting behind passes to them, and no other', () => {
    for (const { day, place, turn: t } of everyTurn()) {
      const waiting = queueFor(day).slice(place + 1);
      expect(passesTo(day, place)).toBe(t.passesTo !== undefined && waiting.includes(t.passesTo) ? t.passesTo : null);
    }
    expect(everyTurn().some(({ day, place }) => passesTo(day, place) !== null)).toBe(true);
  });
});

describe('empty hands held out', () => {
  it('comes from a served person who gives nothing and no longer has their treasured thing', () => {
    for (const { day, place, turn: t } of everyTurn()) {
      const expected = place < PER_DAY && t.gift === null && t.passesTo === undefined && !hasTreasure(t.person, day, place);
      expect(holdsOutEmptyHands(day, place), `day ${day}, ${CAST[t.person].name}`).toBe(expected);
    }
  });

  it('never comes from someone who goes without, gives a gift, passes their flower on, or still has their treasure', () => {
    for (const { day, place, turn: t } of everyTurn()) {
      if (place >= PER_DAY || t.gift !== null || t.passesTo !== undefined || hasTreasure(t.person, day, place)) {
        expect(holdsOutEmptyHands(day, place)).toBe(false);
      }
    }
    expect(everyTurn().some(({ day, place }) => holdsOutEmptyHands(day, place))).toBe(true);
  });
});

describe('the thirtieth flower', () => {
  const at = (picked: number, phase: 'morning' | 'return' | 'afternoon') => ({
    phase, day: DAYS,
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

describe('the order flowers are sold in', () => {
  const lucyPlace = (day: number) => queueFor(day).indexOf(0 as PersonId);

  it('is the order they were picked, except that the flower Lucy grew is kept for her turn', () => {
    for (let day = 1; day <= DAYS; day++) {
      expect(saleOrder(day, null)).toEqual([0, 1, 2, 3, 4, 5]);
      for (let slot = 0; slot < PER_DAY; slot++) {
        const order = saleOrder(day, slot), place = lucyPlace(day);
        expect(order.slice().sort()).toEqual([0, 1, 2, 3, 4, 5]);            // every flower sold once
        if (place >= 0 && place < PER_DAY) expect(order[place], `day ${day}, slot ${slot}`).toBe(slot);
        else expect(order).toEqual([0, 1, 2, 3, 4, 5]);                      // she is not served: nothing is kept back
        expect(order.filter(s => s !== slot)).toEqual([0, 1, 2, 3, 4, 5].filter(s => s !== slot));   // the others keep their order
      }
    }
    expect(lucyPlace(DAYS)).toBeLessThan(PER_DAY);                           // on the last day she is served
    expect(() => saleOrder(DAYS, PER_DAY)).toThrow(RangeError);
    expect(() => saleOrder(DAYS, -1)).toThrow(RangeError);
  });

  it('tells which flower was sold at each place, so a flower passed on in the queue is the one that was handed over', () => {
    // The last day: Lucy's flower (id 0) picked in each slot in turn, five others around it.
    for (let slot = 0; slot < PER_DAY; slot++) {
      const flowers = Array.from({ length: PER_DAY }, (_, i) => ({ id: i === slot ? 0 : i + 10, pickedDay: DAYS, pickedSlot: i }));
      const sold = Array.from({ length: PER_DAY }, (_, place) => slotSoldAt(DAYS, place, flowers)!);
      expect(sold).toEqual(saleOrder(DAYS, slot));
      expect(sold[lucyPlace(DAYS)]).toBe(slot);
      // Nobody but Lucy is ever sold her flower: whoever passes one on never hands over hers.
      for (let place = 0; place < PER_DAY; place++) if (place !== lucyPlace(DAYS)) expect(sold[place]).not.toBe(slot);
      expect(slotSoldAt(DAYS, PER_DAY, flowers)).toBeUndefined();
    }
    // A day her flower is not picked: plain picking order.
    const plain = Array.from({ length: PER_DAY }, (_, i) => ({ id: i + 10, pickedDay: 1, pickedSlot: i }));
    for (let place = 0; place < PER_DAY; place++) expect(slotSoldAt(1, place, plain)).toBe(place);
  });
});
