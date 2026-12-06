import { createPeople } from '../src/life/people';
import { townMap } from '../src/world/towns';
import { placeFlowers } from '../src/world/placement';
import { blocked } from '../src/world/movement';
import { rng, shuffle } from '../src/rng';
import { outToday, hasTreasure } from '../src/story/story';
import { CAST, type PersonId } from '../src/story/script';
import { TOWNS, FLOWER_SEED, GREY_AVOID_RADIUS, LUCY_FLOWER, NEAR_BUBBLE } from '../src/config';

const FAR = { x: -1000, y: -1000 };
const ids = (p: ReturnType<typeof createPeople>) => p.list().map(v => v.person).sort();

test('only the people out today are in the meadow', () => {
  for (let day = 1; day <= 4; day++) {
    const p = createPeople(day, 0, townMap(0), 1);
    p.update(0.1, [], FAR);
    expect(ids(p)).toEqual(outToday(day).slice().sort());
  }
});

test('nobody is out on the last day, nor on the morning after it', () => {
  for (const day of [5, 6]) {
    const p = createPeople(day, 0, townMap(0), 1);
    p.update(0.1, [], FAR);
    expect(p.list()).toEqual([]);
  }
});

test('a person who has given their treasured thing away is not seen with it', () => {
  // Three turns into day three, Tom (fiddle) and Rose (paint box) have given theirs; Lucy still has her kite.
  const p = createPeople(3, 3, townMap(0), 1);
  p.update(0.1, [], FAR);
  for (const v of p.list()) {
    expect(v.treasure).toBe(hasTreasure(v.person as PersonId, 3, 3) ? CAST[v.person].treasure : null);
  }
  expect(p.list().find(v => v.person === 2)!.treasure).toBeNull();
  expect(p.list().find(v => v.person === 0)!.treasure).toBe('kite');
});

for (let t = 0; t < TOWNS; t++) test(`town ${t}: as the grey spreads nobody rests in it or stands on blocked ground`, () => {
  const m = townMap(t), flowers = placeFlowers(FLOWER_SEED + t, m).filter(f => f.id !== LUCY_FLOWER);
  let wentIn = 0;
  const wrong: string[] = [];
  for (let day = 1; day <= 4; day++) {
    const order = shuffle(flowers, rng(day * 31 + t));
    const people = createPeople(day, 0, m, day);
    const cores: { x: number; y: number; r: number }[] = [];
    for (let i = 0; i < 1200; i++) {                       // two minutes at 0.1 s, a new pick every 5 s
      if (i % 50 === 0 && cores.length < order.length) cores.push({ x: order[cores.length].x, y: order[cores.length].y, r: GREY_AVOID_RADIUS });
      people.update(0.1, cores, FAR);
      for (const v of people.list()) {
        if (blocked(v.x, v.y, m)) wrong.push(`day ${day}: ${v.person} on blocked ground at ${v.x}, ${v.y}`);
        if (!v.walking && cores.some(c => Math.hypot(v.x - c.x, v.y - c.y) < c.r)) wrong.push(`day ${day}: ${v.person} rests in the grey at ${v.x}, ${v.y}`);
      }
    }
    wentIn += outToday(day).length - people.list().length;
  }
  expect(wrong.slice(0, 5)).toEqual([]);
  expect(wentIn).toBeGreaterThan(0);                       // as the picks mount, some have gone indoors
});

test('a person who must move walks there, slowly', () => {
  const m = townMap(0), people = createPeople(1, 0, m, 1);
  people.update(0.1, [], FAR);
  const tom = people.list().find(v => v.person === 2)!;
  people.update(0.1, [{ x: tom.x, y: tom.y, r: GREY_AVOID_RADIUS }], FAR);
  const step = people.list().find(v => v.person === 2);
  if (step) { expect(step.walking).toBe(true); expect(Math.hypot(step.x - tom.x, step.y - tom.y)).toBeLessThan(10); }
});

describe('talk on day one', () => {
  const seen = (seller: { x: number; y: number }, seconds = 60) => {
    const people = createPeople(1, 0, townMap(0), 5), said = new Map<number, Set<string>>();
    for (let i = 0; i < seconds * 10; i++) {
      people.update(0.1, [], seller);
      for (const v of people.list()) if (v.bubble) { if (!said.has(v.person)) said.set(v.person, new Set()); said.get(v.person)!.add(v.bubble); }
    }
    return said;
  };

  test('each pair takes turns, and only the lines of the day are said', () => {
    const said = seen(FAR);
    for (const id of [2, 7, 5, 6, 1, 4, 3]) expect(said.has(id)).toBe(true);
    expect([...said.get(2)!]).toEqual(["Listen. I've nearly got the hard part."]);
  });

  test('Lucy speaks only when the seller comes near', () => {
    expect(seen(FAR).has(0)).toBe(false);
    const lucy = townMap(0).posts.find(p => p.person === 0)!;
    expect(seen({ x: lucy.x + NEAR_BUBBLE - 20, y: lucy.y }, 2).has(0)).toBe(true);
  });

  test('never two lines from one pair at once', () => {
    const people = createPeople(1, 0, townMap(0), 9);
    for (let i = 0; i < 600; i++) {
      people.update(0.1, [], FAR);
      const talking = new Set(people.list().filter(v => v.bubble).map(v => v.person));
      for (const [a, b] of [[2, 7], [5, 6], [1, 4]] as const) expect(talking.has(a) && talking.has(b)).toBe(false);
    }
  });
});

test('the same arguments give the same morning', () => {
  const a = createPeople(1, 0, townMap(1), 77), b = createPeople(1, 0, townMap(1), 77);
  for (let i = 0; i < 300; i++) { a.update(0.1, [], FAR); b.update(0.1, [], FAR); }
  expect(a.list()).toEqual(b.list());
});
