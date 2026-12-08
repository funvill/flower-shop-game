import { createPeople } from '../src/life/people';
import { townMap, TOWNS } from '../src/world/towns';
import { placeFlowers } from '../src/world/placement';
import { blocked } from '../src/world/movement';
import { rng, shuffle } from '../src/rng';
import { outToday, hasTreasure, bubblesFor } from '../src/story/story';
import { CAST, STROLLERS, type PersonId } from '../src/story/script';
import { standFor } from '../src/world/posts';
import { DAYS, FLOWER_SEED, GREY_AVOID_RADIUS, LUCY_FLOWER, NEAR_BUBBLE, PERSON_SPEED, STROLL_RADIUS } from '../src/config';

const FAR = { x: -1000, y: -1000 };
const ids = (p: ReturnType<typeof createPeople>) => p.list().map(v => v.person).sort();

const TOM = CAST.find(p => p.treasure === 'fiddle')!.id;
/** The day's pairs who talk: two people, one with a line to the other (said away from her). */
const pairsOn = (day: number) => {
  const pairs: [PersonId, PersonId][] = [];
  for (const b of bubblesFor(day)) if (b.to !== null && !b.near && !pairs.some(([a, c]) => (a === b.person && c === b.to) || (a === b.to && c === b.person))) pairs.push([b.person, b.to]);
  return pairs;
};

test('only the people out today are in the meadow', () => {
  for (let day = 1; day < DAYS; day++) {
    const p = createPeople(day, 0, townMap(0), 1);
    p.update(0.1, [], FAR);
    expect(ids(p)).toEqual(outToday(day).slice().sort());
  }
});

test('nobody is out on the last day, nor on the morning after it', () => {
  for (const day of [DAYS, DAYS + 1]) {
    const p = createPeople(day, 0, townMap(0), 1);
    p.update(0.1, [], FAR);
    expect(p.list()).toEqual([]);
  }
});

test('each person out is seen with their treasured thing exactly while they still have it', () => {
  // A morning: nobody has been served yet today.
  for (let day = 1; day < DAYS; day++) {
    const p = createPeople(day, 0, townMap(0), 1);
    p.update(0.1, [], FAR);
    for (const v of p.list()) expect(v.treasure, `day ${day}, ${CAST[v.person].name}`).toBe(hasTreasure(v.person, day, 0) ? CAST[v.person].treasure : null);
  }
});

for (let t = 0; t < TOWNS; t++) test(`town ${t}: as the grey spreads nobody rests in it or stands on blocked ground`, () => {
  const m = townMap(t), flowers = placeFlowers(FLOWER_SEED + t, m).filter(f => f.id !== LUCY_FLOWER);
  let wentIn = 0;
  const wrong: string[] = [];
  for (let day = 1; day < DAYS; day++) {
    const order = shuffle(flowers, rng(day * 31 + t));
    const people = createPeople(day, 0, m, day);
    const cores: { x: number; y: number; r: number }[] = [];
    for (let i = 0; i < 1200; i++) {                       // two minutes at 0.1 s, a new pick every 5 s
      if (i % 50 === 0 && cores.length < order.length) cores.push({ x: order[cores.length].x, y: order[cores.length].y, r: GREY_AVOID_RADIUS });
      people.update(0.1, cores, FAR);
      for (const v of people.list()) {
        if (blocked(v.x, v.y, m)) wrong.push(`day ${day}: ${v.person} on blocked ground at ${v.x}, ${v.y}`);
        // At rest: standing, not walking and not fading out at their door on the way in.
        if (!v.walking && v.alpha === 1 && cores.some(c => Math.hypot(v.x - c.x, v.y - c.y) < c.r)) wrong.push(`day ${day}: ${v.person} rests in the grey at ${v.x}, ${v.y}`);
      }
    }
    wentIn += outToday(day).length - people.list().length;
  }
  expect(wrong.slice(0, 5)).toEqual([]);
  expect(wentIn).toBeGreaterThan(0);                       // as the picks mount, some have gone indoors
});

test('picking beside Tom: he walks slowly back towards his door and stops on clear ground', () => {
  // Town 0's flower 3 is within the grey's reach of Tom's post; the clear point lies on the way to the red door.
  const m = townMap(0), post = m.posts.find(p => p.person === TOM)!, f3 = placeFlowers(FLOWER_SEED, m)[3];
  const cores = [{ x: f3.x, y: f3.y, r: GREY_AVOID_RADIUS }], goal = standFor(post, cores, m)!;
  expect(goal).not.toBeNull();
  expect(Math.hypot(goal.x - post.x, goal.y - post.y)).toBeGreaterThan(5);
  const people = createPeople(1, 0, m, 1), tom = () => people.list().find(v => v.person === TOM)!;
  people.update(0.1, [], FAR);
  expect([tom().x, tom().y]).toEqual([post.x, post.y]);
  people.update(0.1, cores, FAR);
  expect(tom().walking).toBe(true);
  expect(Math.hypot(tom().x - post.x, tom().y - post.y)).toBeLessThanOrEqual(PERSON_SPEED * 0.1 + 0.001);   // slowly
  for (let i = 0; i < 50; i++) people.update(0.1, cores, FAR);
  expect(tom().walking).toBe(false);
  expect(tom().x).toBeCloseTo(goal.x, 0); expect(tom().y).toBeCloseTo(goal.y, 0);
  expect(Math.hypot(tom().x - f3.x, tom().y - f3.y)).toBeGreaterThanOrEqual(GREY_AVOID_RADIUS);
  expect(tom().alpha).toBe(1);
});

test('someone who goes in close by their door fades out smoothly, never in a jump', () => {
  // Tom's post is within 40 px of the red door; grey over the post sends him in.
  const m = townMap(0), post = m.posts.find(p => p.person === TOM)!;
  expect(Math.hypot(post.door.x - post.x, post.door.y - post.y)).toBeLessThan(40);
  const people = createPeople(1, 0, m, 1);
  people.update(0.1, [], FAR);
  const cores = [{ x: post.x, y: post.y, r: GREY_AVOID_RADIUS }];
  expect(standFor(post, cores, m)).toBeNull();
  let alpha = 1, steps = 0;
  for (let i = 0; i < 100; i++) {
    people.update(0.1, cores, FAR);
    const tom = people.list().find(v => v.person === TOM);
    const now = tom ? tom.alpha : 0;
    expect(alpha - now).toBeLessThanOrEqual(0.05);
    if (now < alpha) steps++;
    alpha = now;
  }
  expect(alpha).toBe(0);                                    // gone in
  expect(steps).toBeGreaterThan(10);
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

  test('everyone with a line that is not said only near her says it, and only the lines of the day', () => {
    const said = seen(FAR), lines = bubblesFor(1);
    for (const b of lines) if (!b.near) expect(said.get(b.person)?.has(b.line), b.line).toBe(true);
    for (const [person, heard] of said) for (const line of heard) expect(lines.some(b => b.person === person && b.line === line && !b.near), line).toBe(true);
  });

  test('a line said only near her is said only when the seller comes near', () => {
    const near = bubblesFor(1).filter(b => b.near);
    expect(near.length).toBeGreaterThan(0);
    for (const b of near) {
      expect(seen(FAR).get(b.person)?.has(b.line) ?? false, b.line).toBe(false);
      const post = townMap(0).posts.find(p => p.person === b.person)!;
      expect(seen({ x: post.x + NEAR_BUBBLE - 20, y: post.y }, 2).get(b.person)?.has(b.line), b.line).toBe(true);
    }
  });

  test('never two lines from one pair at once', () => {
    const people = createPeople(1, 0, townMap(0), 9);
    for (let i = 0; i < 600; i++) {
      people.update(0.1, [], FAR);
      const talking = new Set(people.list().filter(v => v.bubble).map(v => v.person));
      expect(pairsOn(1).length).toBeGreaterThan(0);
      for (const [a, b] of pairsOn(1)) expect(talking.has(a) && talking.has(b)).toBe(false);
    }
  });
});

test('one whose partner has gone indoors still says their own line, alone', () => {
  for (const [a, b] of pairsOn(3)) {
    for (const [stays, goes] of [[a, b], [b, a]]) {
      const own = bubblesFor(3).filter(x => x.person === stays && !x.near);
      if (!own.length) continue;
      const m = townMap(0), post = m.posts.find(q => q.person === goes)!;
      const cores = [{ x: post.x, y: post.y, r: GREY_AVOID_RADIUS }];
      if (standFor(post, cores, m)) continue;                      // they could stand elsewhere: not this case
      const people = createPeople(3, 0, m, 3), said = new Set<string>();
      people.update(0.1, [], FAR);
      for (let i = 0; i < 1200; i++) {
        people.update(0.1, i < 5 ? [] : cores, FAR);
        for (const v of people.list()) if (v.person === stays && v.bubble) said.add(v.bubble);
      }
      expect(people.list().some(v => v.person === goes), `${goes} went in`).toBe(false);
      for (const x of own) expect(said.has(x.line), x.line).toBe(true);
    }
  }
});

test('someone in two conversations is only ever in one at a time, and every line still gets said', () => {
  const days = [1, 2, 3, 4].filter(d => bubblesFor(d).some(b => b.to !== null && bubblesFor(d).some(c => c !== b && c.to !== null && [c.person, c.to].includes(b.person) && !(c.person === b.to || c.to === b.to))));
  expect(days.length).toBeGreaterThan(0);                  // the script has such a day
  for (const day of days) {
    const people = createPeople(day, 0, townMap(0), 3), lines = bubblesFor(day), said = new Set<string>();
    for (let i = 0; i < 3000; i++) {
      people.update(0.1, [], FAR);
      const showing = people.list().filter(v => v.bubble).map(v => lines.find(b => b.person === v.person && b.line === v.bubble)!);
      for (const b of showing) said.add(b.line);
      // Everyone a showing line involves (speaker and listener) is in that one line only.
      const involved = showing.flatMap(b => (b.to === null ? [b.person] : [b.person, b.to]));
      expect(new Set(involved).size, `day ${day}`).toBe(involved.length);
    }
    for (const b of lines) if (!b.near) expect(said.has(b.line), b.line).toBe(true);
  }
});

test('the same arguments give the same morning', () => {
  const a = createPeople(1, 0, townMap(1), 77), b = createPeople(1, 0, townMap(1), 77);
  for (let i = 0; i < 300; i++) { a.update(0.1, [], FAR); b.update(0.1, [], FAR); }
  expect(a.list()).toEqual(b.list());
});

test('only one exchange shows at a time across the whole town, on every day', () => {
  for (let day = 1; day < DAYS; day++) {
    const people = createPeople(day, 0, townMap(0), day + 20), lines = bubblesFor(day);
    for (let i = 0; i < 1500; i++) {
      people.update(0.1, [], FAR);
      const showing = people.list().filter(v => v.bubble);
      expect(showing.length, `day ${day}`).toBeLessThanOrEqual(1);
      for (const v of showing) expect(lines.some(b => b.person === v.person && b.line === v.bubble)).toBe(true);
    }
  }
});

test('someone she walks up to speaks at once, cutting short whatever was showing, which is said again later', () => {
  const near = bubblesFor(1).find(b => b.near)!, post = townMap(0).posts.find(p => p.person === near.person)!;
  const people = createPeople(1, 0, townMap(0), 5), showing = () => people.list().filter(v => v.bubble);
  let i = 0;
  while (showing().length === 0 && i++ < 600) people.update(0.1, [], FAR);
  const cut = showing()[0];
  expect(cut).toBeDefined();
  people.update(0.1, [], { x: post.x + 10, y: post.y });
  expect(showing().map(v => v.bubble)).toEqual([near.line]);
  let again = false;
  for (let k = 0; k < 600 && !again; k++) { people.update(0.1, [], FAR); again = showing().some(v => v.bubble === cut.bubble); }
  expect(again).toBe(true);
});

test('the strollers wander a little way from their place and come back; the others stay where they are', () => {
  const m = townMap(0), people = createPeople(1, 0, m, 8);
  const far = new Map<number, number>(), home = new Map<number, number>();
  for (let i = 0; i < 3000; i++) {
    people.update(0.1, [], FAR);
    for (const v of people.list()) {
      const post = m.posts.find(p => p.person === v.person)!, d = Math.hypot(v.x - post.x, v.y - post.y);
      far.set(v.person, Math.max(far.get(v.person) ?? 0, d));
      if (i > 100 && d < 1) home.set(v.person, (home.get(v.person) ?? 0) + 1);
      expect(blocked(v.x, v.y, m)).toBe(false);
    }
  }
  const out = outToday(1).filter(id => STROLLERS.includes(id));
  expect(out.length).toBeGreaterThan(0);
  for (const id of outToday(1)) {
    if (STROLLERS.includes(id)) {
      expect(far.get(id)!, CAST[id].name).toBeGreaterThan(15);
      expect(far.get(id)!, CAST[id].name).toBeLessThanOrEqual(STROLL_RADIUS + 1);
      expect(home.get(id) ?? 0, CAST[id].name).toBeGreaterThan(0);
    } else expect(far.get(id)!, CAST[id].name).toBe(0);
  }
});

test('a stroller whose talk partner has gone indoors goes on strolling', () => {
  // Day one, town 0: grey all along Tom's way to his door sends him in; Sally, who talks with him, is left outside.
  const m = townMap(0), tom = m.posts.find(p => p.person === TOM)!, SALLY = CAST.find(p => p.treasure === 'ribbon')!.id;
  expect(STROLLERS).toContain(SALLY);
  const cores = Array.from({ length: 12 }, (_, k) => ({ x: tom.x + (tom.door.x - tom.x) * k / 11, y: tom.y + (tom.door.y - tom.y) * k / 11, r: 30 }));
  const people = createPeople(1, 0, m, 8);
  for (let i = 0; i < 200; i++) people.update(0.1, [], FAR);
  let tomGone = false, moved = 0, was: { x: number; y: number } | null = null;
  for (let i = 0; i < 4000; i++) {
    people.update(0.1, cores, FAR);
    const list = people.list(), sally = list.find(v => v.person === SALLY);
    if (!list.some(v => v.person === TOM)) tomGone = true;
    if (tomGone && sally && was && Math.hypot(sally.x - was.x, sally.y - was.y) > 0.01) moved++;
    was = sally ? { x: sally.x, y: sally.y } : null;
  }
  expect(tomGone).toBe(true);
  expect(was).not.toBeNull();                              // she is still out
  expect(moved).toBeGreaterThan(20);
});

// A walker faces the way they go and holds it: a winding route must not flick them between side-on and face-on.
test('in every town a walker faces the way they move, and seldom turns', () => {
  for (let t = 0; t < TOWNS; t++) for (const seed of [1, 2, 3]) {
    const people = createPeople(1, 0, townMap(t), seed), was = new Map<number, { x: number; y: number; dir: string }>();
    let walked = 0, flicks = 0, wrong = 0;
    const runs = new Map<number, { before: string; steps: number }>();   // per walker: the way faced before this one, and steps since turning
    for (let i = 0; i < 3000; i++) {
      people.update(1 / 30, [], FAR);
      for (const v of people.list()) {
        const b = was.get(v.person), dx = b ? v.x - b.x : 0, dy = b ? v.y - b.y : 0;
        if (b && v.walking && Math.hypot(dx, dy) > 0.5) {
          walked++;
          const r = runs.get(v.person) ?? { before: '', steps: 99 };
          if (v.dir !== b.dir) { if (v.dir === r.before && r.steps < 10) flicks++; runs.set(v.person, { before: b.dir, steps: 0 }); }
          else runs.set(v.person, { ...r, steps: r.steps + 1 });
          const along = v.dir === 'left' ? -dx : v.dir === 'right' ? dx : v.dir === 'back' ? -dy : dy;
          if (along < -0.01) wrong++;
        }
        was.set(v.person, { x: v.x, y: v.y, dir: v.dir });
      }
    }
    expect(walked, `town ${t} seed ${seed}`).toBeGreaterThan(100);
    expect(wrong, `town ${t} seed ${seed}`).toBe(0);
    expect(flicks, `town ${t} seed ${seed}`).toBe(0);   // never there and straight back within a third of a second
  }
});

test('pressed, someone with a line today says it at once, and whoever was speaking stops; someone not out says nothing', () => {
  for (let day = 1; day < DAYS; day++) {
    const speakers = [...new Set(bubblesFor(day).filter(b => !b.near).map(b => b.person))].filter(id => !STROLLERS.includes(id));
    for (const id of speakers) {
      const p = createPeople(day, 0, townMap(0), 3);
      p.update(0.1, [], FAR);
      expect(p.speak(id)).toBe(true);
      p.update(0.1, [], FAR);
      const showing = p.list().filter(v => v.bubble);
      expect(showing.length).toBe(1);
      const theirs = bubblesFor(day).filter(b => b.person === id || b.to === id).map(b => b.line);
      expect(theirs).toContain(showing[0].bubble);
    }
    const p = createPeople(day, 0, townMap(0), 3);
    for (const v of CAST) if (!outToday(day).includes(v.id)) expect(p.speak(v.id)).toBe(false);
  }
});
