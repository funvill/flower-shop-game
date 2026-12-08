import { apart, behindHive, greyCores, standAll, standFor } from '../src/world/posts';
import { townMap, TOWNS } from '../src/world/towns';
import { placeFlowers } from '../src/world/placement';
import { blocked } from '../src/world/movement';
import { rng, shuffle } from '../src/rng';
import { bubblesFor } from '../src/story/story';
import { CAST } from '../src/story/script';
import { FLOWER_SEED, GREY_AVOID_RADIUS, STAND_SEARCH } from '../src/config';

const DOOR_OF = { red: 0, blue: 1, yellow: 2 } as const;
// The posts are placed by hand so that the pairs who talk on day one stand near enough to be seen talking
// (John and Mary the farthest apart, so they do not look like a couple).
const TALK_PAIR_GAP = 160;

for (let t = 0; t < TOWNS; t++) describe(`town ${t}`, () => {
  const m = townMap(t), flowers = placeFlowers(FLOWER_SEED + t, m);

  test('eight posts, one for each person, each with the door of their home', () => {
    expect(m.posts.map(p => p.person).sort()).toEqual([0, 1, 2, 3, 4, 5, 6, 7]);
    const doors = m.decaySpots.filter(s => s.kind === 'door');
    for (const p of m.posts) expect(p.door.x).toBe(doors[DOOR_OF[CAST[p.person].home]].ax);
  });

  test('every post and door is standable', () => {
    for (const p of m.posts) { expect(blocked(p.x, p.y, m)).toBe(false); expect(blocked(p.door.x, p.door.y, m)).toBe(false); }
  });

  test('the pairs who talk on day one stand close', () => {
    const at = (id: number) => m.posts.find(p => p.person === id)!;
    for (const b of bubblesFor(1)) if (b.to !== null) expect(Math.hypot(at(b.person).x - at(b.to).x, at(b.person).y - at(b.to).y)).toBeLessThanOrEqual(TALK_PAIR_GAP);
  });

  test('no post stands under the cart on its road in', () => {
    // The cart (150 x 135, base centre on the road) along its arrival, from below the edge; a person about 60 x 100.
    const road = [[m.arrivalPath[0][0], 768 + 155], ...m.arrivalPath];
    for (const p of m.posts) for (let i = 1; i < road.length; i++) for (let k = 0; k <= 40; k++) {
      const cx = road[i - 1][0] + (road[i][0] - road[i - 1][0]) * k / 40, cy = road[i - 1][1] + (road[i][1] - road[i - 1][1]) * k / 40;
      expect(p.x + 30 > cx - 75 && p.x - 30 < cx + 75 && p.y > cy - 135 && p.y - 100 < cy).toBe(false);
    }
  });

  test('with no grey, everyone stands at their post', () => {
    for (const p of m.posts) expect(standFor(p, [], m)).toEqual({ x: p.x, y: p.y });
  });

  test('with grey over the post, a clear point on the way to the door, or indoors', () => {
    for (const p of m.posts) {
      const cores = [{ x: p.x, y: p.y, r: GREY_AVOID_RADIUS }];
      const at = standFor(p, cores, m);
      if (at === null) continue;
      expect(blocked(at.x, at.y, m)).toBe(false);
      expect(Math.hypot(at.x - p.x, at.y - p.y)).toBeGreaterThanOrEqual(GREY_AVOID_RADIUS);
    }
  });

  test('never a blocked point, never in the grey, never far from the post (200 seeded sets of picks)', () => {
    const random = rng(1000 + t);
    for (let k = 0; k < 200; k++) {
      const picked = shuffle(flowers, random).slice(0, 1 + Math.floor(random() * 29)).map(f => ({ ...f, pickedDay: 1 }));
      const cores = greyCores({ flowers: picked } as never);
      for (const p of m.posts) {
        const at = standFor(p, cores, m);
        if (at === null) continue;
        expect(blocked(at.x, at.y, m)).toBe(false);
        for (const c of cores) expect(Math.hypot(at.x - c.x, at.y - c.y)).toBeGreaterThanOrEqual(c.r);
        expect(Math.hypot(at.x - p.x, at.y - p.y)).toBeLessThanOrEqual(STAND_SEARCH + 0.001);
      }
    }
  });

  test("the pond's point is standable ground by the pond", () => {
    expect(blocked(m.pond.x, m.pond.y, m)).toBe(false);
  });
});

test('the grey people keep out of: the solid core round every picked flower', () => {
  const flowers = [
    { id: 0, x: 10, y: 20, type: 0, pickedDay: null, pickedSlot: null },
    { id: 1, x: 30, y: 40, type: 1, pickedDay: 2, pickedSlot: 0 },
  ];
  expect(greyCores({ flowers } as never)).toEqual([{ x: 30, y: 40, r: GREY_AVOID_RADIUS }]);
  expect(GREY_AVOID_RADIUS).toBe(110);
});

describe('standing apart', () => {
  test('someone whose spot another already stands on steps back from them', () => {
    const m = townMap(0), p = m.posts[0];
    const at = standFor(p, [], m, [{ x: p.x, y: p.y, atPost: false }]);
    if (at) expect(apart(at, p)).toBe(true);
  });

  test('someone straight behind another, closer than a person is tall, is not apart', () => {
    expect(apart({ x: 240, y: 225 }, { x: 245, y: 310 })).toBe(false);   // Lucy and Peter in town 2, as they were
    expect(apart({ x: 100, y: 300 }, { x: 200, y: 300 })).toBe(true);
  });

  for (let t = 0; t < TOWNS; t++) test(`town ${t}: nobody who has stepped back stands on anyone else (200 seeded sets of picks)`, () => {
    const m = townMap(t), flowers = placeFlowers(FLOWER_SEED + t, m), random = rng(2000 + t);
    for (let k = 0; k < 200; k++) {
      const picked = shuffle(flowers, random).slice(0, 1 + Math.floor(random() * 29)).map(f => ({ ...f, pickedDay: 1 }));
      const stands = standAll(m.posts, greyCores({ flowers: picked } as never), m)
        .map((a, i) => a && { ...a, atPost: a.x === m.posts[i].x && a.y === m.posts[i].y }).filter(a => a !== null);
      for (let i = 0; i < stands.length; i++) for (let j = i + 1; j < stands.length; j++)
        if (!(stands[i]!.atPost && stands[j]!.atPost)) expect(apart(stands[i]!, stands[j]!)).toBe(true);
    }
  });
});

test('someone who steps back from the grey never stands just behind a hive, head over its roof', () => {
  for (let town = 0; town < TOWNS; town++) {
    const map = townMap(town);
    for (const post of map.posts) {
      const at = standFor(post, [{ x: post.x, y: post.y, r: 10 }], map);   // their own post gone grey
      if (at) expect(behindHive(at, map)).toBe(false);
    }
  }
});
