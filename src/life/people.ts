/**
 * The eight in the meadow on a morning: whoever is out today stands at their
 * post with their treasured thing, a few strolling a little way round it, and
 * they talk one exchange at a time across the whole town, in speech bubbles
 * the player only overhears; someone she walks up to speaks at once. When the grey reaches someone they walk
 * slowly back towards their door to clear ground; with none left on that way
 * they go indoors, fading out gently once they are near the door. Pure: the scene draws them.
 */
import { DAYS, PERSON_SPEED, GO_IN_FADE, TALK_GAP_MIN, TALK_GAP_MAX, TALK_PAUSE, BUBBLE_READ, BUBBLE_READ_PER_CHAR, BUBBLE_BEAT, NEAR_BUBBLE, STROLL_RADIUS, STROLL_REST_MIN, STROLL_REST_MAX } from '../config';
import { rng } from '../rng';
import { outToday, bubblesFor, hasTreasure } from '../story/story';
import { CAST, STROLLERS, type Bubble, type PersonId } from '../story/script';
import type { Post } from '../world/meadow';
import type { TownMap } from '../world/towns';
import { standAll, clear, type Core } from '../world/posts';
import { findPath } from '../world/path';
import { step } from '../world/movement';

/** One person as the scene draws them. `flip`: mirrored, facing left. `dir`: the way they walk, or last walked. */
export interface Villager {
  person: PersonId; x: number; y: number; flip: boolean; dir: 'front' | 'back' | 'left' | 'right'; walking: boolean;
  treasure: string | null; bubble: string | null; alpha: number;
}

type Point = { x: number; y: number };

interface Walker {
  person: PersonId; post: Post; x: number; y: number; flip: boolean; dir: Villager['dir'];
  route: Point[]; goal: Point | null; stuck: number; walking: boolean;
  goingIn: boolean; gone: boolean; alpha: number;
  /** A stroller's spot away from their place, while they are out at it; the seconds until they next set off. */
  spot: Point | null; rest: number;
}

/** A pair's exchange (or one person's line) and where it is: `at` is the line showing, -1 between exchanges. */
interface Talk { who: PersonId[]; lines: Bubble[]; near: boolean; wait: number; at: number; left: number; beat: boolean; armed: boolean }

const STUCK_SECONDS = 0.6, STUCK_SHARE = 0.3;   // a waypoint they make almost no headway towards for this long is given up
const TURN_BIAS = 1.3;                           // how much more one axis must lead before a walker turns to face it
const ASKED = 1000;                              // seconds a pressed person's talk is put ahead of every other
const ARRIVED = 0.5;                             // px
const STROLL_TRIES = 6;                          // spots tried for a stroll before waiting for the next
const STROLL_DETOUR = 2;                         // a spot whose way there is longer than this many times the straight line is passed over

const readSeconds = (b: Bubble) => BUBBLE_READ + BUBBLE_READ_PER_CHAR * b.line.length;

export function createPeople(day: number, served: number, map: TownMap, seed: number): {
  update(dt: number, cores: Core[], seller: Point): void;
  list(): Villager[];
  /** `person` is pressed: what they have to say today is said now, or as soon as they stand still. False if they have nothing to say or are not out. */
  speak(person: PersonId): boolean;
} {
  const today = Number.isInteger(day) && day >= 1 && day <= DAYS ? day : 0;   // nobody is out on the morning after the last day
  const random = rng(seed);
  const between = (a: number, b: number) => a + random() * (b - a);

  const walkers: Walker[] = (today ? outToday(today) : []).map(person => {
    const post = map.posts.find(p => p.person === person)!;
    return { person, post, x: post.x, y: post.y, flip: false, dir: 'front', route: [], goal: null, stuck: 0, walking: false, goingIn: false, gone: false, alpha: 1, spot: null, rest: between(STROLL_REST_MIN, STROLL_REST_MAX) };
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
    // The way they are going: sideways when it is mostly across, else up or down the meadow. On a slant they keep
    // the way they already face (TURN_BIAS), so a winding route does not flick them between side-on and face-on.
    if (moved > 0) {
      const sideways = w.dir === 'left' || w.dir === 'right';
      const across = Math.abs(dx) * (sideways ? TURN_BIAS : 1) >= Math.abs(dy) * (sideways ? 1 : TURN_BIAS);
      w.dir = across ? (dx < 0 ? 'left' : 'right') : (dy < 0 ? 'back' : 'front');
    }
    w.stuck = moved < PERSON_SPEED * t * STUCK_SHARE ? w.stuck + dt : 0;
    if (w.stuck > STUCK_SECONDS) { w.route.shift(); w.stuck = 0; }
  };

  const routeLeft = (w: Walker) => w.route.reduce((sum, p, i) => sum + Math.hypot(p.x - (i ? w.route[i - 1].x : w.x), p.y - (i ? w.route[i - 1].y : w.y)), 0);

  /** Whether everyone in a talk is out and standing at their place. */
  const ready = (t: Talk) => t.who.every(id => { const w = byId(id); return !!w && !w.gone && !w.goingIn && !w.walking; });

  const start = (t: Talk) => { t.at = 0; t.left = readSeconds(t.lines[0]); t.beat = false; };
  let pause = 0;                                   // seconds of quiet left before the next exchange may begin

  /**
   * One exchange shows at a time across the whole town, so each can be read; the one that has waited longest goes next.
   * A line said only near her is the exception: it is said the moment she comes close, and cuts short whatever was showing.
   */
  const updateTalks = (dt: number, seller: Point) => {
    // One whose other half has gone indoors says their own part alone, so nobody left out is without a bubble.
    for (const t of talks) {
      if (t.who.length < 2) continue;
      const stays = t.who.filter(id => { const w = byId(id); return !!w && !w.gone && !w.goingIn; });
      if (stays.length !== 1) continue;
      t.who = stays; t.lines = t.lines.filter(b => b.person === stays[0]); t.at = -1; t.beat = false;
    }
    for (const t of talks) {
      if (t.at >= 0 && !ready(t)) { t.at = -1; t.beat = false; }      // someone walked off: it is said again later
      if (t.at < 0) t.wait -= dt;
    }
    for (const t of talks.filter(k => k.near)) {
      const w = byId(t.who[0]), close = !!w && Math.hypot(seller.x - w.x, seller.y - w.y) <= NEAR_BUBBLE;
      if (!close) { t.armed = true; continue; }                       // said again only once she has gone and come back
      if (t.at >= 0 || !t.armed || !ready(t) || talks.some(k => k.near && k.at >= 0)) continue;
      for (const k of talks) if (k.at >= 0) { k.at = -1; k.beat = false; k.wait = 0; }
      start(t); t.armed = false;
    }
    const now = talks.find(t => t.at >= 0);
    if (now) {
      if ((now.left -= dt) > 0) return;
      if (now.beat) { now.beat = false; now.at++; now.left = readSeconds(now.lines[now.at]); }
      else if (now.at + 1 < now.lines.length) { now.beat = true; now.left = BUBBLE_BEAT; }
      else { now.at = -1; now.wait = between(TALK_GAP_MIN, TALK_GAP_MAX); pause = TALK_PAUSE; }
      return;
    }
    if ((pause -= dt) > 0) return;
    const next = talks.filter(t => !t.near && t.lines.length && t.wait <= 0 && ready(t)).sort((a, b) => a.wait - b.wait)[0];
    if (next) start(next);
  };

  /** Whether everyone in a talk is still out (walking or not). */
  const possible = (t: Talk) => t.who.every(id => { const w = byId(id); return !!w && !w.gone && !w.goingIn; });
  /** Whether `w` is in an exchange that is showing or due, so stays put for it. */
  const wanted = (w: Walker) => talks.some(t => t.who.includes(w.person) && (t.at >= 0 || (!t.near && t.lines.length > 0 && t.wait <= 0 && possible(t))));

  /** A stroller's next spot: back to their place if they are away from it, else somewhere clear a short, direct walk off. */
  const stroll = (w: Walker, home: Point, cores: Core[]): Point | null => {
    if (w.spot) return null;
    for (let i = 0; i < STROLL_TRIES; i++) {
      const a = random() * Math.PI * 2, r = STROLL_RADIUS * (0.4 + 0.6 * random());
      const p = { x: Math.round(home.x + Math.cos(a) * r), y: Math.round(home.y + Math.sin(a) * r * 0.6) };
      if (!clear(p, cores, map)) continue;
      const route = findPath(home, p, map), end = route[route.length - 1];
      const length = route.reduce((sum, q, j) => sum + Math.hypot(q.x - (j ? route[j - 1].x : home.x), q.y - (j ? route[j - 1].y : home.y)), 0);
      if (end && Math.hypot(end.x - p.x, end.y - p.y) <= ARRIVED && length <= STROLL_DETOUR * Math.hypot(p.x - home.x, p.y - home.y)) return p;
    }
    return w.spot;
  };

  const saying = (id: PersonId): string | null => {
    const t = talks.find(k => k.at >= 0 && !k.beat && k.lines[k.at].person === id);
    return t ? t.lines[t.at].line : null;
  };

  return {
    update(dt, cores, seller) {
      const out = walkers.filter(w => !w.gone && !w.goingIn), stands = standAll(out.map(w => w.post), cores, map);
      for (const w of walkers) {
        if (w.gone) continue;
        if (!w.goingIn) {
          const at = stands[out.indexOf(w)];
          if (!placed) {                               // the morning opens with everyone already where they can stand
            if (at) { w.x = at.x; w.y = at.y; w.goal = at; } else w.gone = true;
            continue;
          }
          if (!at) { w.goingIn = true; w.goal = w.post.door; w.route = findPath(w, w.post.door, map); }
          else {
            // A stroller sets off now and then, there and back, never while a talk wants them and never onto grey ground.
            if (w.spot && !clear(w.spot, cores, map)) w.spot = null;
            if (STROLLERS.includes(w.person) && !w.walking && !wanted(w) && (w.rest -= dt) <= 0) {
              w.spot = stroll(w, at, cores);
              w.rest = between(STROLL_REST_MIN, STROLL_REST_MAX);
            }
            const to = w.spot ?? at;
            if (!w.goal || Math.hypot(to.x - w.goal.x, to.y - w.goal.y) > ARRIVED) { w.goal = to; w.route = findPath(w, to, map); }
          }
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
      if (dt > 0) updateTalks(dt, seller);
      // Two talking face each other.
      for (const t of talks) {
        if (t.at < 0 || t.who.length < 2) continue;
        const [a, b] = t.who.map(id => byId(id)!);
        a.flip = b.x < a.x; b.flip = a.x < b.x;
      }
    },
    list() {
      return walkers.filter(w => !w.gone).map(w => ({
        person: w.person, x: w.x, y: w.y, flip: w.flip, dir: w.dir, walking: w.walking, alpha: w.alpha,
        treasure: hasTreasure(w.person, today, served) ? CAST[w.person].treasure : null,
        bubble: saying(w.person),
      }));
    },

    speak(person) {
      const w = byId(person);
      if (!w || w.gone || w.goingIn) return false;
      const t = talks.find(k => k.lines.some(b => b.person === person)) ?? talks.find(k => k.who.includes(person));
      if (!t || !t.lines.length || !possible(t)) return false;
      if (t.at >= 0) return true;                                      // already being said
      for (const k of talks) if (k.at >= 0) { k.at = -1; k.beat = false; k.wait = 0; }
      pause = 0;
      if (ready(t)) start(t); else t.wait = -ASKED;                    // first in line once everyone in it stands still
      return true;
    },
  };
}
