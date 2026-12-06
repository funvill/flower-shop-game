/**
 * The eight in the meadow on a morning: whoever is out today stands at their
 * post with their treasured thing, and the pairs talk in turn in speech
 * bubbles the player only overhears. When the grey reaches someone they walk
 * slowly back towards their door to clear ground; with none left on that way
 * they go indoors, fading out gently once they are near the door. Pure: the scene draws them.
 */
import { DAYS, PERSON_SPEED, GO_IN_FADE, TALK_GAP_MIN, TALK_GAP_MAX, BUBBLE_READ, BUBBLE_READ_PER_CHAR, BUBBLE_BEAT, NEAR_BUBBLE } from '../config';
import { rng } from '../rng';
import { outToday, bubblesFor, hasTreasure } from '../story/story';
import { CAST, type Bubble, type PersonId } from '../story/script';
import type { Post } from '../world/meadow';
import type { TownMap } from '../world/towns';
import { standFor, type Core } from '../world/posts';
import { findPath } from '../world/path';
import { step } from '../world/movement';

/** One person as the scene draws them. `flip`: mirrored, facing left. */
export interface Villager {
  person: PersonId; x: number; y: number; flip: boolean; walking: boolean;
  treasure: string | null; bubble: string | null; alpha: number;
}

type Point = { x: number; y: number };

interface Walker {
  person: PersonId; post: Post; x: number; y: number; flip: boolean;
  route: Point[]; goal: Point | null; stuck: number; walking: boolean;
  goingIn: boolean; gone: boolean; alpha: number;
}

/** A pair's exchange (or one person's line) and where it is: `at` is the line showing, -1 between exchanges. */
interface Talk { who: PersonId[]; lines: Bubble[]; near: boolean; wait: number; at: number; left: number; beat: boolean; armed: boolean }

const STUCK_SECONDS = 0.6, STUCK_SHARE = 0.3;   // a waypoint they make almost no headway towards for this long is given up
const ARRIVED = 0.5;                             // px

const readSeconds = (b: Bubble) => BUBBLE_READ + BUBBLE_READ_PER_CHAR * b.line.length;

export function createPeople(day: number, served: number, map: TownMap, seed: number): {
  update(dt: number, cores: Core[], seller: Point): void;
  list(): Villager[];
} {
  const today = Number.isInteger(day) && day >= 1 && day <= DAYS ? day : 0;   // nobody is out on the morning after the last day
  const random = rng(seed);
  const between = (a: number, b: number) => a + random() * (b - a);

  const walkers: Walker[] = (today ? outToday(today) : []).map(person => {
    const post = map.posts.find(p => p.person === person)!;
    return { person, post, x: post.x, y: post.y, flip: false, route: [], goal: null, stuck: 0, walking: false, goingIn: false, gone: false, alpha: 1 };
  });
  const byId = (id: PersonId) => walkers.find(w => w.person === id);

  // The day's bubbles: a near line on its own; a line to nobody on its own; lines between the same two, one exchange in script order.
  const talks: Talk[] = [];
  for (const b of today ? bubblesFor(today) : []) {
    const pair = b.to === null || b.near ? null : talks.find(t => !t.near && t.who.length === 2 && t.who.includes(b.person) && t.who.includes(b.to!));
    if (pair) { pair.lines.push(b); continue; }
    talks.push({ who: b.to === null || b.near ? [b.person] : [b.person, b.to], lines: [b], near: b.near, wait: random() * TALK_GAP_MIN, at: -1, left: 0, beat: false, armed: true });
  }

  let placed = false;

  /** Walks `w` along its route for dt; it makes no headway into anything solid. */
  const walk = (w: Walker, dt: number) => {
    while (w.route.length && Math.hypot(w.route[0].x - w.x, w.route[0].y - w.y) < ARRIVED) w.route.shift();
    const next = w.route[0];
    w.walking = !!next;
    if (!next || dt <= 0) return;
    const dx = next.x - w.x, dy = next.y - w.y, t = Math.min(dt, Math.hypot(dx, dy) / PERSON_SPEED);
    const to = step(w, dx, dy, t, map, PERSON_SPEED), moved = Math.hypot(to.x - w.x, to.y - w.y);
    w.x = to.x; w.y = to.y;
    if (Math.abs(dx) > ARRIVED) w.flip = dx < 0;
    w.stuck = moved < PERSON_SPEED * t * STUCK_SHARE ? w.stuck + dt : 0;
    if (w.stuck > STUCK_SECONDS) { w.route.shift(); w.stuck = 0; }
  };

  const routeLeft = (w: Walker) => w.route.reduce((sum, p, i) => sum + Math.hypot(p.x - (i ? w.route[i - 1].x : w.x), p.y - (i ? w.route[i - 1].y : w.y)), 0);

  /** Whether everyone in a talk is out and standing at their place. */
  const ready = (t: Talk) => t.who.every(id => { const w = byId(id); return !!w && !w.gone && !w.goingIn && !w.walking; });

  const updateTalk = (t: Talk, dt: number, seller: Point) => {
    if (!ready(t)) { t.at = -1; t.beat = false; return; }
    if (t.near) {
      const w = byId(t.who[0])!, close = Math.hypot(seller.x - w.x, seller.y - w.y) <= NEAR_BUBBLE;
      if (t.at >= 0 && (t.left -= dt) <= 0) t.at = -1;
      if (t.at < 0 && close && t.armed && !talks.some(k => k !== t && k.at >= 0 && k.who.includes(t.who[0]))) { t.at = 0; t.left = readSeconds(t.lines[0]); t.armed = false; }
      if (!close) t.armed = true;                    // said again only once she has gone and come back
      return;
    }
    if (t.at < 0) {
      // Nobody is in two conversations at once: it waits while another talk with one of the same people is going on.
      const busy = talks.some(k => k !== t && k.at >= 0 && k.who.some(id => t.who.includes(id)));
      if ((t.wait -= dt) <= 0 && !busy) { t.at = 0; t.left = readSeconds(t.lines[0]); t.beat = false; }
      return;
    }
    if ((t.left -= dt) > 0) return;
    if (t.beat) { t.beat = false; t.at++; t.left = readSeconds(t.lines[t.at]); }
    else if (t.at + 1 < t.lines.length) { t.beat = true; t.left = BUBBLE_BEAT; }
    else { t.at = -1; t.wait = between(TALK_GAP_MIN, TALK_GAP_MAX); }
  };

  const saying = (id: PersonId): string | null => {
    const t = talks.find(k => k.at >= 0 && !k.beat && k.lines[k.at].person === id);
    return t ? t.lines[t.at].line : null;
  };

  return {
    update(dt, cores, seller) {
      for (const w of walkers) {
        if (w.gone) continue;
        if (!w.goingIn) {
          const at = standFor(w.post, cores, map);
          if (!placed) {                               // the morning opens with everyone already where they can stand
            if (at) { w.x = at.x; w.y = at.y; w.goal = at; } else w.gone = true;
            continue;
          }
          if (!at) { w.goingIn = true; w.goal = w.post.door; w.route = findPath(w, w.post.door, map); }
          else if (!w.goal || Math.hypot(at.x - w.goal.x, at.y - w.goal.y) > ARRIVED) { w.goal = at; w.route = findPath(w, at, map); }
        }
        walk(w, dt);
        // A route that ran out short of where they were going (a waypoint given up) is found again, so nobody stops short.
        if (!w.route.length && w.goal && Math.hypot(w.goal.x - w.x, w.goal.y - w.y) > ARRIVED) { w.route = findPath(w, w.goal, map); w.walking = true; }
        // Near the door they fade, at the pace of walking GO_IN_FADE, from however they look now: never a jump, even for one already at the door.
        if (w.goingIn && routeLeft(w) <= GO_IN_FADE) {
          w.alpha = Math.max(0, w.alpha - dt * PERSON_SPEED / GO_IN_FADE);
          if (w.alpha <= 0) w.gone = true;
        }
      }
      placed = true;
      if (dt > 0) for (const t of talks) updateTalk(t, dt, seller);
      // Two talking face each other.
      for (const t of talks) {
        if (t.at < 0 || t.who.length < 2) continue;
        const [a, b] = t.who.map(id => byId(id)!);
        a.flip = b.x < a.x; b.flip = a.x < b.x;
      }
    },
    list() {
      return walkers.filter(w => !w.gone).map(w => ({
        person: w.person, x: w.x, y: w.y, flip: w.flip, walking: w.walking, alpha: w.alpha,
        treasure: hasTreasure(w.person, today, served) ? CAST[w.person].treasure : null,
        bubble: saying(w.person),
      }));
    },
  };
}
