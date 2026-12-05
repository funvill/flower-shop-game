# The Flower Shop Rebuild Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build the five-day flower shop game as a static website, playable end to end on placeholder art, ready for generated art to be dropped in.

**Architecture:** Vite and TypeScript with a plain 2D canvas for the world and DOM elements for text, overlays and the book. All game rules live in pure modules (`src/state`, `src/world`) with unit tests; scenes read that state and draw. Every image is loaded through a manifest that falls back to an interim image or a labelled placeholder, so art arrives later by file name with no code changes.

**Tech Stack:** Vite 6, TypeScript 5 (strict), Vitest, `sharp` (dev only, for cutting sprites), GitHub Actions for Pages. No runtime dependencies.

**Spec:** `docs/superpowers/specs/2026-12-05-flower-shop-rebuild-design.md`. Read it first. The working reference for look, timing and feel is `spike/index.html`; where the spec is silent, do what the spike does.

## Global Constraints

- No runtime dependencies. Remove `phaser`.
- Static site only: no server, no network calls at runtime. Vite `base: './'`.
- Internal resolution 1376x768, letterboxed.
- Do not use canvas `ctx.filter` anywhere (Safari). Fading uses prepared faded copies.
- Nothing on screen may be a number, score, counter, meter, hint, or instruction. No text explains the harm. The only words in the game are the title, villagers' lines, flower names in the book, and "There are no more flowers."
  One exemption: placeholder art carries a short label so missing images are obvious. Placeholders are development scaffolding; the no-words and no-digits checks ignore them, and none may remain when the game is called finished.
- Development-only URL parameters (`?reset`, `?day=N`, `?debug`, `?fade=`) work only when `import.meta.env.DEV` is true. The built site ignores them: there is no way to bring the flowers back on the live site.
- Characters are people, not animals.
- Never give any UI element a coloured bar down one side; borders are even on all sides.
- The pillars and forbidden list in `docs/00.design_pillars.md` and `docs/00.forbidden_features.md` apply to every task.
- Work on branch `rebuild`. Do not push. Every commit uses:
  `git -c user.name="SWS-Chipkin" -c user.email="sws-dev@chipkin.com" commit -m "<message>"`
  with a body wrapped at 72 columns ending in the line
  `Co-Authored-By: Claude Fable 5.2 <noreply@anthropic.com>`.
- Do not call the image generator; its quota is exhausted until about 2026-12-12. Use placeholders.
- Do not download anything (sound, fonts, art) without the owner's explicit OK.
- Unit tests run in Node with no DOM. Anything needing a canvas or the DOM is checked in the browser with the stated observation.

## Review Focus

1. **Storage unavailable or save corrupt** (private browsing, edited or old-version data): the game starts a fresh day 1 and plays normally without crashing. Test in Task 5.
2. **Repeated or mistimed input** (double click on the sixth flower, key mashing during a fade, clicks during the arrival or ending): no flower is picked twice, no day is skipped, no line is skipped unseen. Test in Task 2 (invalid transitions return the same state).
3. **Reload at any moment** (mid-morning, mid-queue, during the evening, during the ending): resumes with the same flowers gone, the same basket, the same people still to serve, and never replays the arrival. Test in Task 5.
4. **Missing art or audio file** (a 404, or art not generated yet): a placeholder is used and the game still runs start to finish. Test in Task 6.
5. **Long or irregular frames and resizing** (tab hidden then shown, window resized or rotated mid-walk): she never passes through the pond or fence, and clicks land where the player pointed. Test in Task 4 (movement step) and browser check in Task 7.

---

## File Structure

| File | Responsibility |
|---|---|
| `index.html` | Canvas plus DOM layers (dialogue, dusk, title, card, book) |
| `src/main.ts` | Boot: load art, restore save, start loop, wire input to the current scene |
| `src/config.ts` | Every tunable number |
| `src/rng.ts` | Seeded random generator and shuffle |
| `src/state/game.ts` | `GameState`, phases, and the transitions between them (pure) |
| `src/state/rules.ts` | What each day looks and sounds like, derived from state (pure) |
| `src/state/save.ts` | Serialise, validate, restore |
| `src/world/meadow.ts` | Map data: blocked areas, no-plant areas, occluders, decay spots, cart spot, arrival path |
| `src/world/placement.ts` | Deterministic placement of the thirty flowers |
| `src/world/movement.ts` | Collision and one movement step |
| `src/world/street.ts` | Street scene data: cart position, queue slots, street decay spots |
| `src/content/lines.ts` | Dialogue lines |
| `src/content/names.ts` | Flower names, villager ids |
| `src/art/manifest.ts` | Asset ids, files, sizes, descriptions, interim sources |
| `src/art/loader.ts` | Loads the manifest, builds placeholders and faded copies |
| `src/render/fade.ts` | Faded-copy maths and the masked fade draw |
| `src/render/loop.ts` | Frame loop, letterbox, pointer mapping |
| `src/input.ts` | Keyboard, pointer and touch into `act` and `walkTo` |
| `src/scenes/meadow.ts` | Morning: walking, picking, patches, disrepair, occluders, arrival, last morning |
| `src/scenes/street.ts` | Afternoon: cart, queue, sales, idle life, street disrepair |
| `src/scenes/ending.ts` | Title card and the book |
| `src/ui/dialogue.ts` | Dialogue box with typed text |
| `src/ui/overlays.ts` | Dusk fade, game title, end card |
| `src/ui/book.ts` | Page-flip book |
| `src/audio/sound.ts` | Mumble, chime, pluck, ambient loop, mute |
| `src/life/wildlife.ts` | Butterflies and the cat |
| `scripts/cut-sprites.mjs` | Cuts magenta sprite sheets into transparent PNGs |
| `tests/*.test.ts` | Unit tests, one file per pure module |

---

### Task 1: Project reset and configuration

**Files:**
- Delete: `src/game/`, `src/assets/`, `src/style.css`, `assets/maps/`, `assets/tilesets/`, `docs/--.todo.md`, `docs/01.project-setup.md`
- Modify: `package.json`, `vite.config.ts`, `index.html`, `src/main.ts`, `tsconfig.json`
- Create: `src/config.ts`, `src/rng.ts`, `tests/config.test.ts`, `tests/rng.test.ts`

**Interfaces:**
- Produces: `src/config.ts` exporting these constants with exactly these values:

```ts
export const W = 1376, H = 768;
export const DAYS = 5, PER_DAY = 6, QUEUE = 8, TOTAL = DAYS * PER_DAY;
export const FLOWER_TYPES = 6;
export const FADE_CURVE = 0.7;
export const PATCH_RADIUS = 200, PATCH_FADE_SECONDS = 2.5;
export const FADED = { contrast: 0.82, brightness: 0.8 };
export const PEOPLE_FADE = 0.6;          // villagers fade at 60% of the land's rate
export const PLAYER_SPEED = 270, VILLAGER_SPEED = 330, PICK_RADIUS = 62;
export const FLOWER_SPACING = 78;
export const WORN_COUNT = [0, 0, 2, 5, 8];
export const STREET_STAGE = [0, 0, 1, 2, 3];
export const BUTTERFLIES = [6, 4, 2, 0, 0];
export const CAT_LAST_DAY = 3;
export const LIVELINESS = [1, 1, 0.8, 0.5, 0.3];
export const AMBIENT_VOLUME = [1, 0.75, 0.5, 0.25, 0];
export const SAVE_KEY = 'flower-shop-save-v1';
```

- Produces: `src/rng.ts` exporting `rng(seed: number): () => number` (mulberry32, as in the spike) and `shuffle<T>(items: T[], random: () => number): T[]` (returns a new array).

- [ ] **Step 1: Write the failing tests**

```ts
// tests/config.test.ts
import * as c from '../src/config';
test('five days of six flowers uses every flower', () => { expect(c.TOTAL).toBe(30); });
test('always two more people than flowers', () => { expect(c.QUEUE - c.PER_DAY).toBe(2); });
test('per-day tables cover every day', () => {
  for (const t of [c.WORN_COUNT, c.STREET_STAGE, c.BUTTERFLIES, c.LIVELINESS, c.AMBIENT_VOLUME]) expect(t).toHaveLength(c.DAYS);
});
// tests/rng.test.ts
import { rng, shuffle } from '../src/rng';
test('same seed, same sequence', () => { const a = rng(5), b = rng(5); expect([a(), a(), a()]).toEqual([b(), b(), b()]); });
test('shuffle keeps every item and does not mutate', () => {
  const src = [1, 2, 3, 4, 5, 6, 7, 8], out = shuffle(src, rng(1));
  expect(src).toEqual([1, 2, 3, 4, 5, 6, 7, 8]); expect([...out].sort()).toEqual(src);
});
```

- [ ] **Step 2: Set up tooling.** In `package.json`: remove `phaser`; add dev dependencies `vitest` and `sharp`; add scripts `"test": "vitest run"` and `"cut": "node scripts/cut-sprites.mjs"`; keep `dev`, `build`, `typecheck`. In `vite.config.ts` set `base: './'` and `test: { globals: true, environment: 'node', include: ['tests/**/*.test.ts'] }` (import `defineConfig` from `vitest/config`); add `"types": ["vitest/globals"]` and the `tests` folder to `tsconfig.json`. The tests in this plan rely on the global `test` and `expect`. Run `npm install`.
- [ ] **Step 3: Run tests to verify they fail.** Run: `npm test`. Expected: FAIL, cannot find `../src/config`.
- [ ] **Step 4: Implement `src/config.ts` and `src/rng.ts`** as specified above.
- [ ] **Step 5: Replace the page shell.** `index.html` holds `<div id="stage">` containing `<canvas id="cv" width="1376" height="768">` and empty divs `#say`, `#dusk`, `#title`, `#card`, `#book`, with the styles for them ported from the `<style>` block of `spike/index.html`. Change `#say` to sit at the top of the stage (`top: 4%` instead of `bottom`), so it never covers the queue. Remove the `#help` line. `src/main.ts` only fills the canvas black for now. Delete the files listed above.
- [ ] **Step 6: Verify.** Run: `npm test` (PASS), `npm run typecheck` (no errors), `npm run build` (creates `dist/` and `release/`).
- [ ] **Step 7: Commit** with message `Reset project to Vite, TypeScript and Vitest`.

---

### Task 2: Game state and day cycle

**Files:**
- Create: `src/state/game.ts`, `tests/game.test.ts`

**Interfaces:**
- Consumes: `PER_DAY`, `QUEUE`, `DAYS` from `src/config.ts`.
- Produces:

```ts
export type Phase = 'arrival' | 'morning' | 'return' | 'afternoon' | 'evening' | 'lastMorning' | 'ended';
export interface Flower { id: number; x: number; y: number; type: number; pickedDay: number | null; }
export interface GameState {
  version: 1; day: number; phase: Phase; flowers: Flower[];
  basket: number[];        // flower types picked today and not yet sold
  queue: number[];         // villager ids in today's order, set by openShop
  served: number;          // how many of today's queue have had their turn
}
export function newGame(flowers: Flower[]): GameState;                 // day 1, phase 'arrival'
export function arrive(s: GameState): GameState;                       // arrival -> morning
export function pick(s: GameState, flowerId: number): GameState;       // morning only
export function openShop(s: GameState, order: number[]): GameState;    // return -> afternoon
export function serveNext(s: GameState): { state: GameState; villager: number | null; flowerType: number | null };
export function closeShop(s: GameState): GameState;                    // afternoon, all served -> evening
export function nextMorning(s: GameState): GameState;                  // evening -> next morning, or lastMorning
export function finish(s: GameState): GameState;                       // lastMorning -> ended
```

Rules the tests pin: every function returns a new state when it applies and **the very same object** when it does not (wrong phase, flower already picked, unknown id, queue not finished). `pick` sets `pickedDay` to the current day and appends the flower's type to `basket`; the pick that makes `basket.length === PER_DAY` also sets phase `'return'`. `serveNext` sells from the front of the basket while it has flowers (`flowerType` set) and returns `flowerType: null` for the rest. `nextMorning` after day 5 sets `day` to 6 and phase `'lastMorning'`.

- [ ] **Step 1: Write the failing tests**

```ts
import { newGame, arrive, pick, openShop, serveNext, closeShop, nextMorning, finish, GameState } from '../src/state/game';
const flowers = () => Array.from({ length: 30 }, (_, i) => ({ id: i, x: i, y: i, type: i % 6, pickedDay: null }));
const order = [0, 1, 2, 3, 4, 5, 6, 7];
const pickSix = (s: GameState) => s.flowers.filter(f => f.pickedDay === null).slice(0, 6).reduce((st, f) => pick(st, f.id), s);
function playDay(s: GameState) { s = openShop(pickSix(s), order); for (let i = 0; i < 8; i++) s = serveNext(s).state; return nextMorning(closeShop(s)); }

test('starts on day 1 in the arrival', () => { const s = newGame(flowers()); expect([s.day, s.phase]).toEqual([1, 'arrival']); });
test('picking is ignored before the arrival ends', () => { const s = newGame(flowers()); expect(pick(s, 0)).toBe(s); });
test('the sixth pick ends the morning', () => {
  let s = arrive(newGame(flowers())); for (let i = 0; i < 5; i++) s = pick(s, i);
  expect(s.phase).toBe('morning'); s = pick(s, 5); expect(s.phase).toBe('return'); expect(s.basket).toHaveLength(6);
});
test('a flower cannot be picked twice, and a seventh cannot be picked', () => {
  let s = pick(arrive(newGame(flowers())), 3); expect(pick(s, 3)).toBe(s);
  s = pickSix(arrive(newGame(flowers()))); expect(pick(s, 20)).toBe(s);
});
test('six are served and two go without', () => {
  let s = openShop(pickSix(arrive(newGame(flowers()))), order); const got: (number | null)[] = [];
  for (let i = 0; i < 8; i++) { const r = serveNext(s); got.push(r.flowerType); s = r.state; }
  expect(got.filter(t => t !== null)).toHaveLength(6); expect(got.slice(6)).toEqual([null, null]);
  expect(serveNext(s).state).toBe(s);
});
test('the shop cannot close while people are waiting', () => {
  const s = serveNext(openShop(pickSix(arrive(newGame(flowers()))), order)).state; expect(closeShop(s)).toBe(s);
});
test('five days empties the world and leads to the last morning', () => {
  let s = arrive(newGame(flowers())); for (let d = 0; d < 5; d++) s = playDay(s);
  expect(s.flowers.every(f => f.pickedDay !== null)).toBe(true); expect([s.day, s.phase]).toEqual([6, 'lastMorning']);
  expect(finish(s).phase).toBe('ended'); expect(finish(finish(s)).phase).toBe('ended');
});
```

- [ ] **Step 2: Run to verify failure.** Run: `npm test -- game`. Expected: FAIL, module not found.
- [ ] **Step 3: Implement `src/state/game.ts`** to the interface and rules above. No randomness and no I/O in this file.
- [ ] **Step 4: Run to verify pass.** Run: `npm test -- game`. Expected: PASS.
- [ ] **Step 5: Commit** with message `Add game state and day cycle`.

---

### Task 3: Per-day rules

**Files:**
- Create: `src/state/rules.ts`, `tests/rules.test.ts`

**Interfaces:**
- Consumes: `GameState`, `Flower` from Task 2; tables from `src/config.ts`.
- Produces:

```ts
export function colourLevel(s: GameState): number;          // 1 = full colour, 0 = none
export function isGreyed(f: Flower): boolean;                // picked at all: its patch greys at once
export function isRunDown(spot: { x: number; y: number }, s: GameState): boolean;
export function streetStage(day: number): 0 | 1 | 2 | 3;
export function isWorn(villager: number, day: number): boolean;
export function butterflyCount(day: number): number;
export function catPresent(day: number): boolean;
export function liveliness(villager: number, day: number): number;
export function ambientVolume(day: number): number;
export const WORN_ORDER: number[];                           // villager ids, first to look worn first
```

Rules: `colourLevel` is `1 - (n / TOTAL) ^ FADE_CURVE` where `n` counts flowers with `pickedDay < s.day` (today's picks do not count until the evening), clamped to 0..1. `isRunDown` is true when some flower with `pickedDay < s.day` lies within `PATCH_RADIUS` of the spot. All per-day lookups clamp `day` to 1..5, so day 6 (the last morning) behaves as day 5. `isWorn(v, day)` is true when `WORN_ORDER.indexOf(v) < WORN_COUNT[day - 1]`. `liveliness` is `LIVELINESS[day - 1]`, multiplied by 0.3 for a worn villager. `WORN_ORDER` is `[6, 5, 4, 3, 7, 1, 2, 0]` (villager ids are their left-to-right position in `villagers.jpg`; the elderly fade first, the child last).

- [ ] **Step 1: Write the failing tests**

```ts
import { colourLevel, isRunDown, streetStage, isWorn, butterflyCount, catPresent, liveliness, ambientVolume } from '../src/state/rules';
const state = (day: number, pickedDays: (number | null)[]) => ({ version: 1 as const, day, phase: 'morning' as const, basket: [], queue: [], served: 0,
  flowers: Array.from({ length: 30 }, (_, i) => ({ id: i, x: i * 40, y: 400, type: 0, pickedDay: pickedDays[i] ?? null })) });
test('full colour on day 1, even after picking', () => { expect(colourLevel(state(1, [1, 1, 1]))).toBe(1); });
test('front-loaded fade', () => { expect(colourLevel(state(2, Array(6).fill(1)))).toBeCloseTo(1 - Math.pow(0.2, 0.7), 5); });
test('no colour on the last morning', () => { expect(colourLevel(state(6, Array(30).fill(1)))).toBe(0); });
test('disrepair appears the next day, near the pick', () => {
  const picks = [1]; // flower 0 at (0, 400)
  expect(isRunDown({ x: 100, y: 400 }, state(1, picks))).toBe(false);
  expect(isRunDown({ x: 100, y: 400 }, state(2, picks))).toBe(true);
  expect(isRunDown({ x: 900, y: 400 }, state(2, picks))).toBe(false);
});
test('street and villagers by day', () => {
  expect([1, 2, 3, 4, 5, 6].map(streetStage)).toEqual([0, 0, 1, 2, 3, 3]);
  expect([1, 2, 3, 4, 5].map(d => [0, 1, 2, 3, 4, 5, 6, 7].filter(v => isWorn(v, d)).length)).toEqual([0, 0, 2, 5, 8]);
});
test('life drains', () => {
  expect([1, 2, 3, 4, 5].map(butterflyCount)).toEqual([6, 4, 2, 0, 0]);
  expect([1, 2, 3, 4, 5].map(catPresent)).toEqual([true, true, true, false, false]);
  expect(ambientVolume(5)).toBe(0); expect(liveliness(6, 3)).toBeCloseTo(0.8 * 0.3, 5); expect(liveliness(0, 3)).toBeCloseTo(0.8, 5);
});
```

- [ ] **Step 2: Run to verify failure.** Run: `npm test -- rules`. Expected: FAIL.
- [ ] **Step 3: Implement `src/state/rules.ts`** as specified.
- [ ] **Step 4: Run to verify pass.** Run: `npm test -- rules`. Expected: PASS.
- [ ] **Step 5: Commit** with message `Add per-day rules for fade, disrepair and life`.

---

### Task 4: Meadow map, flower placement and movement

**Files:**
- Create: `src/world/meadow.ts`, `src/world/placement.ts`, `src/world/movement.ts`, `tests/meadow.test.ts`, `tests/placement.test.ts`, `tests/movement.test.ts`

**Interfaces:**
- Consumes: `Flower` (Task 2), `rng` (Task 1), config constants.
- Produces:

```ts
// meadow.ts
export type Rect = [x0: number, y0: number, x1: number, y1: number];
export type DecayKind = 'window' | 'door' | 'roof' | 'fence' | 'pond' | 'path' | 'grass';
export interface DecaySpot { id: number; kind: DecayKind; x: number; y: number; w: number; h: number; } // x, y = centre
export interface Occluder { poly: [number, number][]; baseY: number; }   // drawn over her when her feet are above baseY
export const WALK_BOUNDS: Rect;        // [30, 232, 1346, 756]
export const SOLIDS: Rect[];           // pond, fence, rocks, cottage fronts, tree trunks
export const NO_PLANT: Rect[];         // the dirt path, and SOLIDS
export const DECAY_SPOTS: DecaySpot[]; // exactly 40
export const OCCLUDERS: Occluder[];
export const CART_SPOT: { x: number; y: number };          // base centre of the parked cart, beside the path
export const CART_SOLID: Rect;                              // the cart's footprint; also the last entry of SOLIDS
export const START: { x: number; y: number };              // where she stands each morning, beside the cart
export const ARRIVAL_PATH: [number, number][];             // from off the bottom edge along the path to CART_SPOT
// placement.ts
export function placeFlowers(seed: number): Flower[];      // exactly TOTAL flowers, deterministic
// movement.ts
export function blocked(x: number, y: number): boolean;    // feet box 32 wide, 12 deep, against WALK_BOUNDS and SOLIDS
export function step(pos: { x: number; y: number }, dx: number, dy: number, dt: number): { x: number; y: number };
```

Data: start from the spike's `SOLIDS` and `NO_PLANT` values (same image, same coordinates). The top of the map opens up: `WALK_BOUNDS` y starts at 232, and each cottage front and tree trunk becomes a `SOLIDS` rectangle. Author the rest by looking at `assets/generated/meadow.jpg`. `DECAY_SPOTS` has exactly 40 entries: 8 `window`, 3 `door`, 3 `roof`, 1 `fence`, 1 `pond`, 6 `path`, 18 `grass` (grass spread evenly over open ground, none inside `SOLIDS`). `OCCLUDERS` covers each tree crown and each cottage roof. `CART_SPOT` is (830, 440), open grass right of the path (checked against the picture). In the meadow the cart is drawn 150 wide by 135 high with its base centre on `CART_SPOT`; it is solid: `CART_SOLID` is `[765, 410, 895, 446]` and is the last entry of `SOLIDS`. `START` is (940, 446), just right of the cart. `ARRIVAL_PATH` enters at the bottom edge where the path does (about x = 490, y = 800), follows the path up to about (700, 440), then turns right onto the grass to `CART_SPOT`. During the arrival the cart is not yet solid.

Placement algorithm (the tests do not determine it): repeat with the seeded generator; first, for each decay spot not yet within `PATCH_RADIUS - 20` of a placed flower, try up to 200 random points within 150 px of the spot and take the first that is inside `WALK_BOUNDS`, outside every `NO_PLANT` rectangle padded by 28, at least 70 from `START`, outside `CART_SOLID` padded by 40 at the sides and bottom and 90 at the top (so no flower hides behind or under the cart), and at least `FLOWER_SPACING` from every placed flower; then fill the remainder with random valid points until there are `TOTAL`. If fewer than `TOTAL` result, throw. `type` is `index % FLOWER_TYPES`. `main` will call `placeFlowers(5)`.

`step` moves by `PLAYER_SPEED * dt` along the normalised direction, split into sub-steps of at most 8 px, trying x and y separately at each sub-step so she slides along edges and can never cross a `SOLIDS` rectangle however large `dt` is.

- [ ] **Step 1: Write the failing tests**

```ts
// tests/meadow.test.ts
import { DECAY_SPOTS, SOLIDS, WALK_BOUNDS, START, CART_SPOT, ARRIVAL_PATH } from '../src/world/meadow';
import { blocked } from '../src/world/movement';
const count = (k: string) => DECAY_SPOTS.filter(s => s.kind === k).length;
test('forty decay spots of the agreed kinds', () => {
  expect(DECAY_SPOTS).toHaveLength(40);
  expect(['window', 'door', 'roof', 'fence', 'pond', 'path', 'grass'].map(count)).toEqual([8, 3, 3, 1, 1, 6, 18]);
  expect(new Set(DECAY_SPOTS.map(s => s.id)).size).toBe(40);
});
test('spots are on the map', () => { for (const s of DECAY_SPOTS) { expect(s.x).toBeGreaterThan(0); expect(s.x).toBeLessThan(1376); expect(s.y).toBeGreaterThan(0); expect(s.y).toBeLessThan(768); } });
test('she starts somewhere she can stand', () => { expect(blocked(START.x, START.y)).toBe(false); });
test('the arrival path ends at the cart', () => { expect(ARRIVAL_PATH.at(-1)).toEqual([CART_SPOT.x, CART_SPOT.y]); expect(ARRIVAL_PATH[0][1]).toBeGreaterThan(768); });
// tests/placement.test.ts
import { placeFlowers } from '../src/world/placement';
import { NO_PLANT, DECAY_SPOTS, CART_SOLID } from '../src/world/meadow';
import { blocked } from '../src/world/movement';
const f = placeFlowers(5);
test('thirty flowers, five of each type', () => { expect(f).toHaveLength(30); for (let t = 0; t < 6; t++) expect(f.filter(x => x.type === t)).toHaveLength(5); });
test('deterministic', () => { expect(placeFlowers(5)).toEqual(f); });
test('none on the path, in water or on blocked ground', () => { for (const x of f) { expect(blocked(x.x, x.y)).toBe(false); expect(NO_PLANT.some(r => x.x > r[0] && x.x < r[2] && x.y > r[1] && x.y < r[3])).toBe(false); } });
test('none crowd each other', () => { for (const a of f) for (const b of f) if (a !== b) expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeGreaterThanOrEqual(78); });
test('none under the cart', () => { for (const x of f) expect(x.x > CART_SOLID[0] - 40 && x.x < CART_SOLID[2] + 40 && x.y > CART_SOLID[1] - 90 && x.y < CART_SOLID[3] + 40).toBe(false); });
test('every decay spot is within reach of a flower', () => { for (const s of DECAY_SPOTS) expect(f.some(x => Math.hypot(x.x - s.x, x.y - s.y) <= 200)).toBe(true); });
// tests/movement.test.ts
import { step } from '../src/world/movement';
import { SOLIDS, START, WALK_BOUNDS } from '../src/world/meadow';
test('a huge frame cannot carry her through the pond', () => {
  const pond = SOLIDS[0]; const y = (pond[1] + pond[3]) / 2; let p = { x: pond[2] + 60, y };
  p = step(p, -1, 0, 5);  // five seconds in one frame, heading left into the pond
  expect(p.x).toBeGreaterThan(pond[2]);
});
test('she stays inside the walkable area', () => { const p = step({ x: START.x, y: START.y }, 0, 1, 60); expect(p.y).toBeLessThanOrEqual(WALK_BOUNDS[3]); });
```

- [ ] **Step 2: Run to verify failure.** Run: `npm test -- meadow placement movement`. Expected: FAIL.
- [ ] **Step 3: Implement the three modules.** Keep `SOLIDS[0]` as the pond (the movement test relies on it).
- [ ] **Step 4: Run to verify pass.** Run: `npm test`. Expected: PASS. If placement throws, adjust `DECAY_SPOTS` positions (a spot more than 200 px from any plantable ground cannot be covered), not the algorithm.
- [ ] **Step 5: Commit** with message `Add meadow map data, flower placement and movement`.

---

### Task 5: Save and restore

**Files:**
- Create: `src/state/save.ts`, `tests/save.test.ts`

**Interfaces:**
- Consumes: `GameState` (Task 2), `SAVE_KEY`, `TOTAL`.
- Produces:

```ts
export interface Store { getItem(k: string): string | null; setItem(k: string, v: string): void; removeItem(k: string): void; }
export function save(s: GameState, store: Store | null): void;        // never throws
export function restore(store: Store | null): GameState | null;       // null if nothing usable; never throws
export function reset(store: Store | null): void;
export function safeLocalStorage(): Store | null;                     // null when storage is unavailable or throws
```

Rules: `restore` returns `null` unless the stored JSON parses and has `version === 1`, a known phase, `flowers` of length `TOTAL` with numeric `x`, `y`, `type`, an integer `day` 1..6, and arrays for `basket` and `queue`. A state saved in phase `'evening'` is restored as-is; the caller (Task 10) moves it on. A state saved in `'arrival'` is restored as `'arrival'`; the caller treats a restored arrival as already seen and calls `arrive`.

- [ ] **Step 1: Write the failing tests**

```ts
import { save, restore, reset } from '../src/state/save';
import { newGame, arrive, pick, openShop, serveNext } from '../src/state/game';
const mem = () => { const m = new Map<string, string>(); return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v), removeItem: (k: string) => void m.delete(k), m }; };
const flowers = () => Array.from({ length: 30 }, (_, i) => ({ id: i, x: i, y: i, type: i % 6, pickedDay: null }));
test('round trip mid-morning keeps the picked flowers and the basket', () => {
  const st = mem(); let s = arrive(newGame(flowers())); s = pick(pick(s, 4), 9); save(s, st); expect(restore(st)).toEqual(s);
});
test('round trip mid-queue keeps who is still waiting', () => {
  const st = mem(); let s = arrive(newGame(flowers())); for (let i = 0; i < 6; i++) s = pick(s, i);
  s = openShop(s, [3, 1, 4, 0, 5, 2, 7, 6]); s = serveNext(serveNext(s).state).state; save(s, st);
  const r = restore(st)!; expect(r.served).toBe(2); expect(r.queue).toEqual([3, 1, 4, 0, 5, 2, 7, 6]); expect(r.basket).toHaveLength(4);
});
test('nothing saved gives null', () => { expect(restore(mem())).toBeNull(); });
test('corrupt or foreign data gives null', () => {
  for (const bad of ['{', '[]', '{"version":2}', '{"version":1,"day":1,"phase":"morning","flowers":[]}', 'null']) { const st = mem(); st.m.set('flower-shop-save-v1', bad); expect(restore(st)).toBeNull(); }
});
test('no storage at all is survivable', () => { expect(() => save(arrive(newGame(flowers())), null)).not.toThrow(); expect(restore(null)).toBeNull(); });
test('a store that throws is survivable', () => {
  const st = { getItem() { throw new Error('denied'); }, setItem() { throw new Error('full'); }, removeItem() { throw new Error('denied'); } };
  expect(() => save(arrive(newGame(flowers())), st)).not.toThrow(); expect(restore(st)).toBeNull(); expect(() => reset(st)).not.toThrow();
});
test('reset clears the save', () => { const st = mem(); save(arrive(newGame(flowers())), st); reset(st); expect(restore(st)).toBeNull(); });
```

- [ ] **Step 2: Run to verify failure.** Run: `npm test -- save`. Expected: FAIL.
- [ ] **Step 3: Implement `src/state/save.ts`** as specified.
- [ ] **Step 4: Run to verify pass.** Run: `npm test -- save`. Expected: PASS.
- [ ] **Step 5: Commit** with message `Add save and restore that survives bad or missing storage`.

---

### Task 6: Art manifest, sprite cutting and placeholders

**Files:**
- Create: `scripts/cut-sprites.mjs`, `src/art/manifest.ts`, `src/art/loader.ts`, `tests/manifest.test.ts`, `public/art/` (generated output, committed)
- Modify: `assets/generated/prompts.md`

**Interfaces:**
- Produces:

```ts
// manifest.ts
export interface AssetDef {
  id: string;            // also the file name: public/art/<id>.png, or .jpg for backgrounds
  kind: 'background' | 'sprite';
  w: number; h: number;  // size it is drawn at, in game pixels
  label: string;         // short words shown on a placeholder
  interim?: string;      // id of an existing asset to show until this one exists
}
export const ASSETS: AssetDef[];
export function resolve(id: string, available: ReadonlySet<string>): { use: string; placeholder: boolean };
// loader.ts
export interface Art { get(id: string): CanvasImageSource; faded(id: string): CanvasImageSource; isPlaceholder(id: string): boolean; }
export function loadArt(): Promise<Art>;
```

`resolve`: if `id` is available, use it; else if it has an `interim` that is available, use the interim (`placeholder: false`); else `placeholder: true`. An unknown id throws.

Asset ids. Exist now (cut from the five JPGs): `meadow`, `stall` (backgrounds); `villager-0` … `villager-7`; `seller-front`, `seller-back`, `seller-left`, `seller-right`; `flower-0` … `flower-5`. To generate later, each with its interim: `street` (background, interim `stall`); `cart-travel`, `cart-closed`, `cart-open` (no interim); `seller-empty-front`, `-back`, `-left`, `-right` (the seller with an empty basket; interim the matching `seller-*`, whose basket has painted flowers, accepted until the new sheet exists); `villager-worn-0` … `villager-worn-7` (interim `villager-N`); `seller-walk-front-0/1`, `-back-0/1`, `-left-0/1`, `-right-0/1` (also empty basket; interim the matching `seller-*`); `decay-window`, `decay-door`, `decay-roof`, `decay-fence`, `decay-pond`, `decay-path`, `decay-grass` (no interim); `butterfly-0`, `butterfly-1`, `cat-walk-0`, `cat-walk-1`, `cat-sit` (no interim). Drawn sizes: villagers 235 high, seller 108 high in the meadow and 250 at the cart, meadow flowers 56 high and cart flowers 130 high (the loader scales one PNG to the size asked), cart 420x380 on the street and 150x135 in the meadow, decay props sized to their spot's `w`,`h`, butterfly 28x24, cat 90x70.

`npm run cut` also writes `public/available.json`: the list of asset ids present in `public/art/` and file names present in `public/audio/`. `loadArt` reads that list and requests only what it names, so nothing that is simply not made yet causes a failed request; a listed file that still fails to load (or a missing list) is treated as "not available" too. It builds placeholders in code: a rounded rectangle of the asset's size in a muted colour with an even 3 px darker border on all sides and the `label` centred in it. It also builds a faded copy of every image using `fadedPixel` from Task 7. Worn-villager interims are additionally drawn 35% towards their faded copy so worn people are visibly paler even before real art exists.

`scripts/cut-sprites.mjs`: a port of the `sprites()` function in `spike/index.html` to Node with `sharp`. A table at the top lists each source sheet in `assets/generated/` and the ids it yields, left to right. It keys out magenta with the spike's exact test, splits the row into that many sprites, trims each, and writes `public/art/<id>.png`. Backgrounds are copied to `public/art/<id>.jpg` unchanged. A sheet listed but missing on disk is skipped with a printed note, not an error.

- [ ] **Step 1: Write the failing test**

```ts
import { ASSETS, resolve } from '../src/art/manifest';
test('ids are unique', () => { expect(new Set(ASSETS.map(a => a.id)).size).toBe(ASSETS.length); });
test('every interim points at a real asset', () => { const ids = new Set(ASSETS.map(a => a.id)); for (const a of ASSETS) if (a.interim) expect(ids.has(a.interim)).toBe(true); });
test('existing art is used as is', () => { expect(resolve('meadow', new Set(['meadow']))).toEqual({ use: 'meadow', placeholder: false }); });
test('missing art falls back to its interim', () => { expect(resolve('street', new Set(['stall']))).toEqual({ use: 'stall', placeholder: false }); });
test('missing art with no interim becomes a placeholder', () => { expect(resolve('cart-open', new Set(['meadow']))).toEqual({ use: 'cart-open', placeholder: true }); });
test('missing art whose interim is also missing becomes a placeholder', () => { expect(resolve('street', new Set())).toEqual({ use: 'street', placeholder: true }); });
test('an unknown id is a programming error', () => { expect(() => resolve('nope', new Set())).toThrow(); });
```

- [ ] **Step 2: Run to verify failure.** Run: `npm test -- manifest`. Expected: FAIL.
- [ ] **Step 3: Implement `src/art/manifest.ts`.** Run: `npm test -- manifest`. Expected: PASS.
- [ ] **Step 4: Implement `scripts/cut-sprites.mjs` and run it.** Run: `npm run cut`. Expected: `public/art/` contains `meadow.jpg`, `stall.jpg`, 8 `villager-N.png`, 4 `seller-*.png`, 6 `flower-N.png`; open three of the PNGs and confirm transparent backgrounds with no magenta fringe. `public/available.json` lists them.
- [ ] **Step 5: Implement `src/art/loader.ts`.**
- [ ] **Step 6: Write the "To generate" section of `assets/generated/prompts.md`.** One entry per missing sheet, in the spec's priority order (decay props, cart, street, worn villagers, critters, seller with empty basket and walk frames). Each entry gives: the output ids left to right, a plain description of what the image must show, and a ready-to-run prompt in the same form as the existing entries, ending with the shared style line. The worn-villagers entry is an edit of `villagers.jpg` and states the tone guard from the spec word for word: tired, pale, thinner, slumped, still smiling; no coughing, sores, collapse or visible pain.
- [ ] **Step 7: Commit** with message `Add art manifest, sprite cutter and placeholders`.

---

### Task 7: Fade rendering, frame loop and input

**Files:**
- Create: `src/render/fade.ts`, `src/render/loop.ts`, `src/input.ts`, `tests/fade.test.ts`
- Modify: `src/main.ts`

**Interfaces:**
- Consumes: `Art` (Task 6), `FADED`, `W`, `H`, `PATCH_RADIUS`, `PATCH_FADE_SECONDS`.
- Produces:

```ts
// fade.ts
export function fadedPixel(r: number, g: number, b: number): [number, number, number];
export interface Patch { x: number; y: number; strength: number; }   // strength 0..1
export function drawFaded(ctx: CanvasRenderingContext2D, colour: CanvasImageSource, faded: CanvasImageSource, amount: number, patches: Patch[]): void;
export function drawSpriteFaded(ctx: CanvasRenderingContext2D, colour: CanvasImageSource, faded: CanvasImageSource, amount: number, x: number, y: number, w: number, h: number): void;
// loop.ts
export interface Scene { enter(): void; update(dt: number): void; draw(ctx: CanvasRenderingContext2D): void; act(): void; walkTo(x: number, y: number): void; }
export function startLoop(canvas: HTMLCanvasElement, current: () => Scene): void;   // requestAnimationFrame; dt clamped to 0.1 s
export function toGame(canvas: HTMLCanvasElement, clientX: number, clientY: number): { x: number; y: number };
// input.ts
export function bindInput(canvas: HTMLCanvasElement, current: () => Scene): { held(): { dx: number; dy: number } };
```

`fadedPixel`: `l = 0.299 r + 0.587 g + 0.114 b`; each output channel is `((l - 128) * FADED.contrast + 128) * FADED.brightness`, rounded and clamped to 0..255.

`drawFaded` (the masked fade, replacing the spike's filter): draw `colour`; on a reused offscreen canvas, clear, fill with opaque white at alpha `amount`, then for each patch draw a radial gradient (white, alpha `strength` out to 55% of `PATCH_RADIUS`, falling to 0 at the edge); set `globalCompositeOperation = 'source-in'` and draw `faded` over it; draw that canvas onto `ctx`. `amount` is `1 - colourLevel`. `drawSpriteFaded` draws the colour sprite, then the faded sprite at alpha `amount`.

Input: arrow keys and WASD give a held direction; Space, Enter and E call `scene.act()`; a pointer press (mouse or touch) calls `scene.walkTo` with game coordinates from `toGame`. Key repeat is ignored. `M` toggles mute (wired in Task 11). Touch: the canvas has `touch-action: none`, the page does not scroll or zoom, and one tap produces exactly one `walkTo` (use pointer events, not both touch and mouse events).

- [ ] **Step 1: Write the failing test**

```ts
import { fadedPixel } from '../src/render/fade';
test('white stays light but dimmed', () => { expect(fadedPixel(255, 255, 255)).toEqual([186, 186, 186]); });
test('mid grey is only dimmed', () => { expect(fadedPixel(128, 128, 128)).toEqual([102, 102, 102]); });
test('colour is removed', () => { const [r, g, b] = fadedPixel(234, 79, 58); expect(r).toBe(g); expect(g).toBe(b); });
test('never out of range', () => { for (const v of [0, 255]) for (const c of fadedPixel(v, v, v)) { expect(c).toBeGreaterThanOrEqual(0); expect(c).toBeLessThanOrEqual(255); } });
```

- [ ] **Step 2: Run to verify failure.** Run: `npm test -- fade`. Expected: FAIL.
- [ ] **Step 3: Implement `fade.ts`, `loop.ts` and `input.ts`.** Run: `npm test -- fade`. Expected: PASS.
- [ ] **Step 4: Add a temporary viewer in `src/main.ts`:** draw the `meadow` background through `drawFaded` with `amount` from the URL parameter `?fade=` (0..1) and one patch at the centre.
- [ ] **Step 5: Browser check.** Run `npm run dev`. At `?fade=0` the meadow is in full colour with one grey circle in the middle. At `?fade=0.53` and `?fade=1`, compare side by side with `spike/index.html?day=3` and `?day=5`: the overall greyness and darkness match by eye. Resize the window narrow and tall: the picture letterboxes, stays 16:9, and a click logged through `toGame` at the picture's corners reports about (0,0) and (1376,768). In the browser's tablet emulation (landscape, touch), a tap walks once and the page does not scroll. `grep -r "\.filter\s*=" src` finds nothing.
- [ ] **Step 6: Commit** with message `Add filter-free fade rendering, frame loop and input`.

---

### Task 8: Meadow scene

**Files:**
- Create: `src/scenes/meadow.ts`, `src/content/names.ts`
- Modify: `src/main.ts`

**Interfaces:**
- Consumes: Tasks 2 to 7.
- Produces:

```ts
export interface Game { state: GameState; set(next: GameState): void; art: Art; held(): { dx: number; dy: number }; time(): number; }
export function createMeadow(game: Game, events: { onReturned(): void }): Scene & {
  playArrival(done: () => void): void;      // cart rolls in along ARRIVAL_PATH, parks, awning opens; about 12 s
  holdLastMorning(done: () => void): void;  // no control; resolves after 6 s
};
// names.ts
export const FLOWER_NAMES: string[];   // ['white daisy','red poppy','cornflower','buttercup','pink tulip','purple iris']
export const VILLAGERS: number[];      // [0..7]
```

`game.set` is the only way state changes; `main` implements it to store the state and (from Task 10) save it. Behaviour, all as in the spike unless stated:

- Draw order: background through `drawFaded` with `amount = 1 - colourLevel(state)` and one patch per picked flower (`strength` rises 0 to 1 over `PATCH_FADE_SECONDS` from the moment of the pick; flowers picked on earlier days are at 1); then decay overlays for every `DECAY_SPOTS` entry where `isRunDown` is true, drawn with `drawSpriteFaded` at the same amount as the ground under them; then y-sorted flowers, cart and seller; then the basket contents. To hide her behind things: the background plus decay overlays are composed once per change into a cached "ground" canvas; after the seller is drawn, every occluder whose `baseY` is below her feet **and** whose polygon overlaps her sprite's rectangle is redrawn from that ground canvas, clipped to the polygon intersected with her rectangle. Decay on roofs therefore stays visible, and flowers, which are never placed under an occluder (add the occluder polygons' bounding boxes to `NO_PLANT`), are never covered.
- Flowers and the seller are never faded. The cart is never faded. The cart is `cart-closed` at meadow size on `CART_SPOT`, y-sorted with her and the flowers by its base.
- The seller uses the `seller-empty-*` and `seller-walk-*` ids.
- Teaching without text: unpicked flowers sway gently (a few degrees, each on its own rhythm) and the mouse cursor becomes a pointer while over one; elsewhere it is the default arrow. Nothing else hints.
- In development, `?day=N` (1 to 6) starts from a made-up state in which a seeded choice of flowers was picked on each earlier day; `main` builds it with the real `pick`, `openShop`, `serveNext`, `closeShop` and `nextMorning` functions. Tasks 8 to 10 use it for their later-day checks.
- Walking uses `step` with the held direction, or towards a `walkTo` target. `act()` picks the nearest unpicked flower within `PICK_RADIUS`. `walkTo` on a flower walks beside it then picks it. Every pick goes through `pick()` and `game.set`.
- When the state's phase becomes `'return'`, control is removed, she walks to `START`, and `events.onReturned()` fires once.
- The basket is shown as the heads of the flowers picked today, grouped at the bottom right. No basket graphic with a count, no number.
- Phases other than `'morning'` ignore `act` and `walkTo`.
- Walk frames: use `seller-walk-<dir>-0/1` alternating at 7 per second while moving, `seller-<dir>` when still. With interims these are the same image, so also apply the spike's 5 px bob while moving.

- [ ] **Step 1: Implement `src/content/names.ts` and `src/scenes/meadow.ts`;** point `src/main.ts` at a meadow scene with a new game already past `arrive`, removing the Task 7 viewer.
- [ ] **Step 2: Add a `?debug` overlay** (URL parameter) that outlines `SOLIDS`, `NO_PLANT`, `OCCLUDERS`, `DECAY_SPOTS` (labelled by kind) and each flower's `PATCH_RADIUS`. Use it to correct the Task 4 map data against the picture; rerun `npm test` after any change.
- [ ] **Step 3: Browser check.** She walks with keys and by clicking; cannot enter the pond, fence, rocks, cottage walls or tree trunks; walks behind tree crowns and roof edges and is hidden by them; can reach each cottage door. Picking a flower removes it for good and the ground around it greys over about two seconds. The sixth pick takes control away and she walks to the cart on her own. Nothing on screen is a number or a word.
- [ ] **Step 4: Browser check of disrepair.** Pick six flowers near the left cottage on day 1 (finish the day once Task 10 exists; until then use `?day=2` and compare the picked flowers' positions under `?debug`): decay placeholders appear only at spots within reach of flowers picked on earlier days, and spots far from every picked flower show none. Walk behind a decayed roof: the decay stays drawn.
- [ ] **Step 5: Commit** with message `Add meadow scene with picking, local greying and disrepair`.

---

### Task 9: Street scene

**Files:**
- Create: `src/scenes/street.ts`, `src/world/street.ts`, `src/ui/dialogue.ts`, `src/content/lines.ts`, `tests/street.test.ts`
- Modify: `src/main.ts`

**Interfaces:**
- Consumes: Tasks 2, 3, 6, 7; `Game` from Task 8.
- Produces:

```ts
// world/street.ts
export const CART: { x: number; y: number };                 // cart sprite's base centre, left third of the street
export const SELLER: { x: number; y: number };                // behind the cart's counter
export const QUEUE_Y: number;                                 // 585
export function slot(i: number): number;                      // x of queue place i: 640 + i * 132
export interface StreetSpot { id: number; kind: DecayKind; x: number; y: number; w: number; h: number; stage: 1 | 2 | 3; }
export const STREET_SPOTS: StreetSpot[];                      // shown when streetStage(day) >= stage
// ui/dialogue.ts
export function say(text: string, pitch: number): Promise<void>;   // types the line; resolves when the player advances
export function advance(): boolean;                                  // true if a line was waiting; used by scene.act
// content/lines.ts
export type Stage = 'early' | 'mid' | 'late';
export const LINES: Record<Stage, string[]>; export const NONE_LEFT: Record<Stage, string[]>;
export function stageFor(day: number): Stage;                 // days 1-2 early, 3-4 mid, 5 late
// scenes/street.ts
export function createStreet(game: Game, events: { onClosed(): void }): Scene;
```

`STREET_SPOTS`: 4 at stage 1 (weeds at the road edge, one boarded window), 6 more at stage 2 (more windows, a door, long grass), 6 more at stage 3 (every remaining window and door, roof). `lines.ts` holds the spike's 24 lines and 6 none-left lines for now (Task 12 replaces them).

Behaviour: on `enter`, if `state.queue` is empty the scene calls `openShop` with a shuffle of `VILLAGERS`; otherwise it resumes, placing the `served` people off-screen and the rest in line. One at a time: the front villager's line is typed through `say`; on advance `serveNext` is called and saved; a sold flower leaves the cart and appears in the villager's hand with the heart and chime as in the spike; the villager walks off left and the line shuffles forward. After the eighth, `closeShop` and `events.onClosed()`.

Draw order: `street` background through `drawFaded` (no patches); street decay overlays for the day's stage; seller; `cart-open`; the unsold flowers standing on the cart; villagers y-sorted, each through `drawSpriteFaded` with `amount = (1 - colourLevel) * PEOPLE_FADE`, using `villager-worn-N` when `isWorn`. Seller, cart and flowers are never faded.

Idle life (in code, scaled by `liveliness(v, day)`): breathing (vertical scale 1 ± 1.5%, period 2.4 to 3.6 s, different per villager), slow side-to-side weight shift (± 3 px), an occasional small hop or toe-bounce at random intervals of 4 to 9 s, and villager 0 (the child) fidgeting at twice the rate. At liveliness 0.3 a villager only breathes.

- [ ] **Step 1: Write the failing test**

```ts
import { STREET_SPOTS, slot } from '../src/world/street';
import { LINES, NONE_LEFT, stageFor } from '../src/content/lines';
test('street decay grows by stage', () => { expect([1, 2, 3].map(s => STREET_SPOTS.filter(x => x.stage === s).length)).toEqual([4, 6, 6]); });
test('queue places run rightwards off the screen', () => { expect(slot(0)).toBe(640); expect(slot(7)).toBeGreaterThan(1376); });
test('line stage by day', () => { expect([1, 2, 3, 4, 5].map(stageFor)).toEqual(['early', 'early', 'mid', 'mid', 'late']); });
test('there are lines for every stage', () => { for (const s of ['early', 'mid', 'late'] as const) { expect(LINES[s].length).toBeGreaterThanOrEqual(6); expect(NONE_LEFT[s].length).toBeGreaterThanOrEqual(2); } });
```

- [ ] **Step 2: Run to verify failure,** then implement `world/street.ts` and `content/lines.ts`. Run: `npm test -- street`. Expected: PASS.
- [ ] **Step 3: Implement `ui/dialogue.ts` and `scenes/street.ts`;** wire `main.ts` so `onReturned` from the meadow switches to the street.
- [ ] **Step 4: Browser check.** Day 1: eight lively villagers, each visibly breathing and shifting, none identical in rhythm; six are served with a line each, two get a none-left line; the dialogue box sits at the top and covers nobody. Clicking fast never skips a line that has not appeared. Start from a day-4 state: five villagers are paler and nearly still, the street shows stage-2 decay placeholders, the seller, cart and flowers are in full colour.
- [ ] **Step 5: Commit** with message `Add street scene with cart, queue, idle life and decay by day`.

---

### Task 10: Whole-game flow, saving, arrival and ending

**Files:**
- Create: `src/ui/overlays.ts`, `src/ui/book.ts`, `src/scenes/ending.ts`
- Modify: `src/main.ts`, `src/scenes/meadow.ts`

**Interfaces:**
- Consumes: everything so far.
- Produces:

```ts
// ui/overlays.ts
export function dusk(dark: boolean): Promise<void>;       // 2.4 s fade to or from dark
export function showTitle(text: string, seconds: number): void;
export function showCard(text: string, seconds: number): Promise<void>;
// ui/book.ts
export function playBook(flowerTypes: number[], art: Art): Promise<void>;   // ported from the spike's ending()
// scenes/ending.ts
export function playEnding(game: Game): Promise<void>;   // card "There are no more flowers.", then the book, then stays dark
```

Flow in `main.ts`:

- Boot: in development only, `?reset` clears the save and `?day=N` replaces it. `restore()`; if null, `newGame(placeFlowers(5))`.
- `'arrival'` on a fresh game: wait for the first key or pointer press (it also unlocks sound), show the title "The Flower Shop" for 5 s, run `meadow.playArrival`, then `arrive`. A fresh game is saved as soon as that first press happens, so a reload during the arrival counts it as seen: a restored `'arrival'` skips straight to `arrive`.
- `'morning'`: meadow, she stands at `START`, awning folded (`cart-closed`).
- `'return'` reached: `dusk(true)`, switch to street, `dusk(false)`.
- Street closed: `dusk(true)`, `nextMorning`, switch scene, `dusk(false)`. The colour level therefore changes only while dark. A restored `'evening'` runs `nextMorning` immediately.
- `'lastMorning'`: meadow with no control, `holdLastMorning` (6 s), `dusk(true)`, `finish`, `playEnding`.
- `'ended'` on load: `playEnding` straight away, no meadow, no control.
- `game.set` saves on every change.
- All input is ignored while a `dusk` is running, during the arrival, the last morning and the ending.

The book: pages show the thirty flowers in the order they were placed, six per page, with the spike's random fading, blur and tilt (seeded, so it is the same every time), names from `FLOWER_NAMES`, then one fully empty spread; pages flip as in the spike.

- [ ] **Step 1: Implement overlays, book, ending and the flow.** Port timings from the spike.
- [ ] **Step 2: Browser check, fresh game.** With `?reset`: nothing moves until the first press; the title appears; the cart placeholder travels the path, parks, and opens; control begins. Play day 1 fully; the town returns greyer on day 2 and decay placeholders appear where flowers were picked.
- [ ] **Step 3: Browser check, reloads.** Reload after two picks: same two flowers gone, same two in the basket, no arrival. Reload with three people served: five remain, three flowers on the cart. Reload during an evening fade: lands on the next morning, once.
- [ ] **Step 4: Browser check, ending.** From a day-5 state, finish the day: fully grey run-down meadow held about six seconds with her at the cart and no control; "There are no more flowers."; the book flips through to an empty spread; dark. Reload: the card and book play again, nothing else. Mash keys and click throughout: nothing skips.
- [ ] **Step 5: Run** `npm test` and `npm run typecheck`. Expected: PASS, no errors.
- [ ] **Step 6: Commit** with message `Wire the full five-day flow, saving, arrival and ending`.

---

### Task 11: Wildlife and sound

**Files:**
- Create: `src/life/wildlife.ts`, `src/audio/sound.ts`
- Modify: `src/scenes/meadow.ts`, `src/scenes/street.ts`, `src/input.ts`, `src/ui/dialogue.ts`

**Interfaces:**
- Produces:

```ts
// wildlife.ts
export function createButterflies(count: number, seed: number): { update(dt: number): void; draw(ctx: CanvasRenderingContext2D, art: Art): void };
export function createCat(present: boolean): { update(dt: number): void; draw(ctx: CanvasRenderingContext2D, art: Art): void };
// sound.ts
export function unlock(): void;                      // call on first input
export function mumble(pitch: number): void; export function chime(): void; export function pluck(): void; export function pageTurn(): void;
export function setAmbient(volume: number): void;    // 0..1, cross-fades over 3 s
export function toggleMute(): void;
```

Butterflies wander on slow looping curves over the whole scene, flapping between two frames, in both scenes, `butterflyCount(day)` of them. The cat appears only on the street when `catPresent(day)`: it walks along the far edge of the road, sits for 6 to 12 s, walks on, and never crosses the queue. Wildlife is drawn in full colour and is simply absent on later days. The synthesised sounds are ported from the spike. The ambient loop plays `audio/ambient.mp3` (a format every target browser plays) if `available.json` lists it and is silent, with no request made, if it does not; `setAmbient(ambientVolume(day))` is called each morning. `M` toggles mute.

- [ ] **Step 1: Implement both modules and wire them in.**
- [ ] **Step 2: Browser check.** Day 1: six butterfly placeholders drifting in the meadow and on the street, a cat placeholder that walks and sits. Day 3: two butterflies, cat present. Day 4: neither. Mumbles while lines type, a chime on each sale, `M` silences everything, and the console shows no error for the missing ambient file.
- [ ] **Step 3: Ask the owner** to approve one CC0 birdsong loop (show source and licence) before downloading it to `public/audio/ambient.mp3` (convert if the source is another format), with a `public/audio/ambient.txt` beside it recording the source address, author and licence; rerun `npm run cut` so it is listed. If not approved today, leave it absent and note it in the hand-off.
- [ ] **Step 4: Commit** with message `Add butterflies, cat and sound`.

---

### Task 12: Dialogue

**Files:**
- Modify: `src/content/lines.ts`
- Create: `tests/lines.test.ts`

**Interfaces:**
- Consumes: `LINES`, `NONE_LEFT` (Task 9).

- [ ] **Step 1: Write the failing test**

```ts
import { LINES, NONE_LEFT } from '../src/content/lines';
const all = [...Object.values(LINES).flat(), ...Object.values(NONE_LEFT).flat()];
const RED_FLAGS = ['because of you', 'you caused', 'if only you', 'this is wrong', 'you should', 'you failed', 'you saved'];
test('enough lines that none repeats in a session', () => {
  expect(LINES.early).toHaveLength(12); expect(LINES.mid).toHaveLength(12); expect(LINES.late).toHaveLength(12);
  expect([NONE_LEFT.early.length, NONE_LEFT.mid.length, NONE_LEFT.late.length]).toEqual([4, 4, 2]);
});
test('no line appears twice', () => { expect(new Set(all).size).toBe(all.length); });
test('no red-flag language', () => { for (const l of all) for (const f of RED_FLAGS) expect(l.toLowerCase()).not.toContain(f); });
test('lines are short', () => { for (const l of all) expect(l.length).toBeLessThanOrEqual(90); });
```

- [ ] **Step 2: Run to verify failure.** Run: `npm test -- lines`. Expected: FAIL on the counts.
- [ ] **Step 3: Draft the lines,** keeping the spike's where they hold up. Early: cheerful, casual thanks. Mid: reliant, reflective. Late: quiet dependence, subdued warmth. None-left lines are unbothered and kind. No villager names a cause, mentions the colour, the decay, or how anyone looks. Run: `npm test -- lines`. Expected: PASS.
- [ ] **Step 4: Give the owner the full list to edit,** late lines first, and apply their edits. Rerun the test.
- [ ] **Step 5: Commit** with message `Write the full set of villager lines`.

---

### Task 13: Documents, deployment and final check

**Files:**
- Create: `.github/workflows/pages.yml`, `CLAUDE.md`, `readme.md` (replace empty)
- Modify: `docs/00.game_design_document.md`, `.claude/launch.json`
- Delete: `docs/00.system_prompt.md`, `spike/`

- [ ] **Step 1: Update the game design document** where it disagrees with the spec: perspective is top-down, not isometric; the afternoon is a flower cart; two people always go without; disrepair follows the picking; the town's life thins out; the ending has a held last morning and a title card; the book appears only at the end.
- [ ] **Step 2: Write `CLAUDE.md`** (under 40 lines): what the game is in two sentences, the north-star sentence, "read `docs/00.design_pillars.md` and `docs/00.forbidden_features.md` before changing behaviour or text", the commands (`npm run dev`, `test`, `build`, `cut`), where art comes from (`assets/generated/prompts.md`), and the rule that no on-screen numbers, hints or explanations may be added. Delete `docs/00.system_prompt.md`.
- [ ] **Step 3: Write `readme.md`:** how to run, test, build and add art; the development-only parameters (`?reset`, `?day=N`, `?debug`) and that the built site ignores them.
- [ ] **Step 4: Add the Pages workflow.** On push to `main`: check out, set up Node 22, `npm ci`, `npm test`, `npm run build:dist`, upload `dist/` as the Pages artifact, deploy. Use GitHub's official `configure-pages`, `upload-pages-artifact` and `deploy-pages` actions at their current major versions (check each action's README; do not guess). Enabling Pages on the repository is the owner's step; say so in the hand-off.
- [ ] **Step 5: Point `.claude/launch.json` at `npm run dev`** on Vite's port.
- [ ] **Step 6: Full play-through** from `?reset` to the dark screen in the built site (`npm run build`, then serve `release/` from a sub-folder path to prove relative paths work). Then answer the four questions in section 7 of `docs/00.forbidden_features.md`; all four must be "no". Confirm by searching the page during play that no digit is ever shown (placeholder labels excepted), and that `?reset` and `?day=5` do nothing on the built site. List in the hand-off every asset still showing as a placeholder or interim.
- [ ] **Step 7: Delete `spike/`** once the play-through matches it, and update `assets/generated/prompts.md` if it refers to the spike.
- [ ] **Step 8: Commit** with message `Update documents, add Pages workflow, remove spike`.

---

## After this plan

When the image quota returns (about 2026-12-12): run the prompts under "To generate" in `assets/generated/prompts.md`, copy each JPG into `assets/generated/`, add its sheet to the table in `scripts/cut-sprites.mjs`, run `npm run cut`, and show the owner each new look in the game before keeping it. No source code changes are needed for art to appear.


---

# Follow-on: owner changes after the first playable build

**Spec for these tasks:** "Revision 4" at the end of the spec. It overrides the Global Constraints above where they disagree. Read it first.

## Global Constraints for Tasks 14 onward (replace the matching lines above)

- Words allowed on screen: the title, villagers' lines, the seller's apology lines, flower names and botanical names in the book, "There are no more flowers.", the welcome button "Open a flower shop", the end button "Move to the next town?", and the about panel (name, short description, version, credits). Placeholder art labels are exempt. Still no scores, counters, meters, hints or instructions, and nothing that explains the harm.
- The dialogue box is at the bottom of the street screen.
- Nothing within a town is ever restored. The only restart is "Move to the next town?" after the book. Development-only URL parameters stay behind `import.meta.env.DEV`.
- Everything else in the original Global Constraints still applies (no runtime dependencies, no `ctx.filter`, 1376x768, people not animals, even borders, commit identity, no downloads, no image generation).
- Tasks 14 to 19 run strictly one after another; most of them touch `src/scenes/meadow.ts`, `src/scenes/street.ts` or `src/main.ts`.

## Review Focus for Tasks 14 onward

1. **A save from before this change, or one naming a town that does not exist:** starts a fresh game without crashing. Test in Task 14.
2. **"Move to the next town?" pressed twice, or mashed:** exactly one new game starts, one town on. Test in Task 14 (`nextTown` returns the same object unless ended).
3. **Reload on the welcome screen, with the about panel open, or after the book while the button shows:** returns to the same place; never skips the welcome on a fresh game, never shows it again mid-game. Browser check in Task 15.
4. **A mirrored town:** she still cannot walk through the pond, every decay spot is still within reach of a flower, and clicks land where pointed. Test in Task 14 (the Task 4 tests run for every town).
5. **The about panel or welcome screen open while the game would otherwise take input:** nothing underneath reacts. Browser check in Task 15.

---

### Task 14: Towns

**Files:**
- Create: `src/world/towns.ts`, `tests/towns.test.ts`
- Modify: `src/world/meadow.ts`, `src/world/movement.ts`, `src/world/placement.ts`, `src/state/game.ts`, `src/state/save.ts`, `src/config.ts`, `src/art/manifest.ts`, `src/art/loader.ts`, `src/scenes/meadow.ts`, `src/life/wildlife.ts` (only if it reads map constants), `src/main.ts`, existing tests that call the changed functions

**Interfaces:**
- Produces:

```ts
// config.ts
export const TOWNS = 3;
export const SAVE_KEY = 'flower-shop-save-v2';
// world/towns.ts
export interface TownMap {
  background: string;                 // asset id
  walkBounds: Rect; plantBounds: Rect; solids: Rect[]; noPlant: Rect[];
  decaySpots: DecaySpot[]; occluders: Occluder[];
  cartSpot: { x: number; y: number }; cartSolid: Rect; start: { x: number; y: number };
  arrivalPath: [number, number][];
}
export function mirrorMap(m: TownMap, background: string): TownMap;   // reflect every x about W / 2
export function townMap(town: number): TownMap;                        // town 0: the original; 1: mirrored; 2: see below
// world/movement.ts
export function blocked(x: number, y: number, map: TownMap): boolean;
export function step(pos: { x: number; y: number }, dx: number, dy: number, dt: number, map: TownMap): { x: number; y: number };
// world/placement.ts
export function placeFlowers(seed: number, map: TownMap): Flower[];
// state/game.ts
export interface GameState { version: 2; town: number; /* ...the rest unchanged */ }
export function newGame(flowers: Flower[], town?: number): GameState;        // town defaults to 0
export function nextTown(s: GameState, flowers: Flower[]): GameState;        // only from 'ended': day 1, 'arrival', town (s.town + 1) % TOWNS; otherwise the same object
// art/loader.ts
export interface Art { /* existing */ mirrored(id: string): CanvasImageSource; }   // horizontal flip, cached
```

`src/world/meadow.ts` keeps the hand-authored data but exports it as one `TownMap` value `TOWN_A` (the old named constants go away; update every importer). Town 1 is `mirrorMap(TOWN_A, 'meadow-b')`; asset `meadow-b` has no file and is produced by the loader as the mirror image of `meadow` (its faded copy too). Town 2 is `TOWN_A` with background `meadow-c`, an asset with interim `meadow`; when real art for `meadow-c` arrives its own map data will be authored then. In a mirrored map rectangles keep `x0 < x1`, `solids[0]` is still the pond and the cart solid still last. Flowers for a town are `placeFlowers(5 + town, townMap(town))`; town 0 must keep exactly the layout it has today (prove it deep-equal before and after). The meadow scene, the wildlife, and `main` read the map from `townMap(game.state.town)`; the street scene is unchanged in every town. `restore` accepts only `version === 2` with an integer `town` in `0..TOWNS-1`; anything else, including every version-1 save, gives `null`. `?town=N` (development only) starts a fresh game in that town.

- [ ] **Step 1: Write the failing tests** in `tests/towns.test.ts`, and extend the existing ones:

```ts
import { townMap, mirrorMap } from '../src/world/towns';
import { placeFlowers } from '../src/world/placement';
import { blocked, step } from '../src/world/movement';
import { newGame, nextTown, finish } from '../src/state/game';
import { W, TOWNS } from '../src/config';
for (let t = 0; t < TOWNS; t++) describe(`town ${t}`, () => {
  const m = townMap(t), f = placeFlowers(5 + t, m);
  test('thirty flowers, none blocked, none on no-plant ground', () => { expect(f).toHaveLength(30); for (const x of f) { expect(blocked(x.x, x.y, m)).toBe(false); expect(m.noPlant.some(r => x.x > r[0] && x.x < r[2] && x.y > r[1] && x.y < r[3])).toBe(false); } });
  test('every decay spot anchor is within reach of a flower', () => { for (const s of m.decaySpots) expect(f.some(x => Math.hypot(x.x - s.ax, x.y - s.ay) <= 200)).toBe(true); });
  test('she starts where she can stand, and the arrival ends at the cart', () => { expect(blocked(m.start.x, m.start.y, m)).toBe(false); expect(m.arrivalPath[m.arrivalPath.length - 1]).toEqual([m.cartSpot.x, m.cartSpot.y]); });
  test('a huge frame cannot carry her through the pond', () => { const p = m.solids[0]; const y = (p[1] + p[3]) / 2; expect(step({ x: p[2] + 60, y }, -1, 0, 5, m).x).toBeGreaterThan(p[2]); });
});
test('mirroring twice gives the original back', () => { const a = townMap(0); expect(mirrorMap(mirrorMap(a, 'x'), a.background)).toEqual(a); });
test('the mirrored town really is mirrored', () => { expect(townMap(1).cartSpot.x).toBe(W - townMap(0).cartSpot.x); expect(townMap(1).solids.every(r => r[0] < r[2])).toBe(true); });
const fl = () => Array.from({ length: 30 }, (_, i) => ({ id: i, x: i, y: i, type: i % 6, pickedDay: null }));
test('next town only after the ending, and it wraps', () => {
  const s = newGame(fl()); expect(nextTown(s, fl())).toBe(s);
  let e = { ...newGame(fl(), 2), phase: 'lastMorning' as const, day: 6 }; e = finish(e);
  const n = nextTown(e, fl()); expect([n.town, n.day, n.phase]).toEqual([0, 1, 'arrival']); expect(nextTown(n, fl())).toBe(n);
});
```

  In `tests/save.test.ts` add: a version-1 save gives `null`; a save with `town: 7` gives `null`; a town-1 mid-morning state round-trips.

- [ ] **Step 2: Run to verify failure.** Run: `npm test -- towns save`. Expected: FAIL.
- [ ] **Step 3: Implement.** Refactor first with town 0 only and the whole suite green, then add mirroring.
- [ ] **Step 4: Run** `npm test` and `npm run typecheck`. Expected: PASS.
- [ ] **Step 5: Browser check.** `/?town=0` looks exactly as before. `/?town=1&debug`: the picture is mirrored and every outline sits on its feature; she walks behind the mirrored trees, cannot enter the pond, reaches all three doors; a picked patch greys where the flower was; `/?town=1&day=3` shows decay placeholders on the mirrored features. `/?town=2` plays (in town 1's picture, as the interim).
- [ ] **Step 6: Commit** with message `Add three towns, the second a mirror of the first`.

---

### Task 15: Welcome screen, about panel, next-town button

**Files:**
- Create: `src/ui/welcome.ts`, `src/ui/about.ts`, `src/content/about.ts`
- Modify: `index.html`, `src/main.ts`, `src/scenes/ending.ts`, `src/ui/overlays.ts` (if needed), `vite.config.ts`, `package.json` (version `0.2.0`), a small `src/globals.d.ts` for the version constant

**Interfaces:**
- Consumes: `nextTown`, `townMap`, `placeFlowers` (Task 14).
- Produces:

```ts
// ui/welcome.ts
export function showWelcome(): Promise<void>;        // resolves when "Open a flower shop" is pressed; removes itself
// ui/about.ts
export function mountAbout(onOpenChange: (open: boolean) => void): void;   // adds the faint "i" button and the panel
// content/about.ts
export const ABOUT: { title: string; body: string[]; credits: string[] };  // version comes from __APP_VERSION__
// scenes/ending.ts
export function playEnding(game: Game): Promise<void>;   // card, book, then shows "Move to the next town?" and resolves when it is pressed
```

Behaviour:
- **Welcome.** On a fresh game (phase `'arrival'`, nothing saved yet) the still, full-colour meadow is shown with the title "The Flower Shop" and one button, "Open a flower shop", centred below it. Pressing it (pointer, Enter or Space) starts the arrival; the game must start even if sound setup throws (keep the existing order: start first, then `unlock()`). The old "first key or pointer press anywhere" start and the 5-second floating title are removed. The welcome is not shown again once the game has been saved: not mid-game, not after "Move to the next town?".
- **About.** A small round "i" button in the top right corner of the stage: about 4% of the stage height, opacity about 0.28, rising to 0.8 on hover or keyboard focus, even border all round, no colour accent. It opens a centred panel over a dim backdrop with `ABOUT.title`, the body paragraphs, "Version " plus the version, the credits, and a close button; Escape and a press on the backdrop also close it. While it is open the game takes no input (`onOpenChange` lets `main` lock input) but keeps drawing. It is available on every screen, including the welcome and the ending. `ABOUT` text, for the owner to edit: title "The Flower Shop"; body: "A small, short game about a flower seller who comes to town." and "It takes about ten minutes. There is nothing to win."; credits: "Art generated with Gemini.", "Built with Claude.". It must not explain what the game means. The version is injected by Vite: `define: { __APP_VERSION__: JSON.stringify(pkg.version) }`.
- **Next town.** After the book's final empty spread, the button "Move to the next town?" fades in at the centre of the dark screen, in the same style as the welcome button. Pressing it once (guard against a second press) calls `nextTown` with flowers placed for the next town index, saves, and runs the arrival in the new town (dusk lifts on the new meadow; no welcome). Reloading after the ending replays the card and book, then shows the button again.
- Buttons are real `<button>` elements, keyboard reachable, with visible focus, even borders, no side accent bars.

- [ ] **Step 1: Implement** the three UI modules, the flow changes and the version define.
- [ ] **Step 2: Browser check.** `/?reset`: welcome shows, nothing moves, keys other than activating the button do nothing; the button starts the arrival. Reload mid-arrival and mid-morning: no welcome. The "i" is faint, opens and closes by button, Escape and backdrop; with it open, clicks and keys do not move her or advance dialogue. From `/?day=5&phase=afternoon` finish the day: card, book, then the button; press it twice quickly: one new game, in the mirrored town, arrival plays. Reload at the button: card and book replay, button returns. Run once with `AudioContext` made to throw: the game still starts.
- [ ] **Step 3: Run** `npm test`, `npm run typecheck`, `npm run build`. Expected: PASS; the built site shows the version from `package.json` in the about panel.
- [ ] **Step 4: Commit** with message `Add welcome screen, about panel and moving to the next town`.

---

### Task 16: At the cart — apology, sad face, concern, text at the bottom

**Files:**
- Modify: `src/content/lines.ts`, `tests/lines.test.ts`, `src/scenes/street.ts`, `src/world/street.ts`, `src/ui/dialogue.ts`, `index.html`, `src/art/manifest.ts`, `tests/street.test.ts`

**Interfaces:**
- Produces:

```ts
// content/lines.ts
export const APOLOGIES: Record<Stage, string[]>;   // early 4, mid 4, late 2
export function linesForDay(day: number): { thanks: string[]; noneLeft: string[]; apologies: string[] };   // 6, 2, 2
// world/street.ts
export const SHELF: { x: number; y: number }[];    // six flower places on the cart, left to right
```

Behaviour:
- **Text at the bottom.** On the street the dialogue box sits at the bottom of the stage (`bottom: 3%`), below the villagers' feet (`QUEUE_Y` 585 of 768), covering nobody's face or body.
- **Apology.** When a villager reaches the front and the basket is empty, the seller speaks first: one apology line (lower mumble pitch than any villager, and a small forward lean of her sprite while she speaks so it is clear who is talking). When the player advances, a small sad face rises over the villager's head, drawn in code in the same size, motion and duration as the heart; then the villager's none-left line; then they leave as before. `serveNext` is still called exactly once per villager, after the villager's line. A reload at any point in this exchange replays that villager's exchange from its start and never skips them.
- **Apology lines** (drafted here for the owner to edit; they must stay short, plain and warm, name no cause, promise nothing about the flowers, and carry no blame): early: "Oh, I'm so sorry. That was my last one.", "I'm sorry, dear. They've all gone today.", "Oh no. I've nothing left for you. I am sorry.", "I'm so sorry. The cart's empty."; mid: "I'm sorry. I wish I had one for you.", "Oh, I'm sorry. That's all of them.", "I'm so sorry. There isn't one left.", "Forgive me. I've none left today."; late: "I'm sorry. I'm so sorry.", "I'm sorry. That was the last."
- **Concern.** From the moment the last flower is sold until the scene ends, the seller is drawn with `seller-concerned-front` (new asset, interim `seller-empty-front`) and stands 4 px lower with her idle breathing slowed by half.
- **No overlap.** `SHELF` and `SELLER` are placed so that no shelf flower's drawn rectangle (130 high, its natural aspect) overlaps the seller's drawn rectangle (250 high). Check it with real sizes, not by eye alone.

- [ ] **Step 1: Write the failing tests.** In `tests/lines.test.ts`: `APOLOGIES` counts are 4, 4, 2; no apology is duplicated or longer than 90 characters or contains a red-flag phrase; over days 1 to 5 `linesForDay` yields ten distinct apologies, two a day. In `tests/street.test.ts`: `SHELF` has six places, strictly left to right, and for a flower 110 wide by 130 high standing on each place and a seller 130 wide by 250 high standing on `SELLER`, no rectangles intersect.
- [ ] **Step 2: Run to verify failure,** implement, run to verify pass (`npm test`, `npm run typecheck`).
- [ ] **Step 3: Browser check** on `/?day=1&phase=afternoon` and `/?day=5&phase=afternoon`: text at the bottom covers no one; the seventh and eighth villagers get apology, sad face, kind answer, in that order; she looks lower and stiller once the cart is empty; fast clicking never skips the apology or the answer; reloading during the apology replays it for the same villager; no shelf flower touches her.
- [ ] **Step 4: Commit** with message `Have the seller apologise, and show the sadness of going without`.

---

### Task 17: On the street — two cats and swaying grass

**Files:**
- Modify: `src/config.ts`, `src/state/rules.ts`, `tests/rules.test.ts`, `src/life/wildlife.ts`, `src/scenes/street.ts`
- Create: `src/life/grass.ts`

**Interfaces:**
- Produces:

```ts
// config.ts
export const CATS = [2, 1, 1, 0, 0];            // replaces CAT_LAST_DAY
// state/rules.ts
export function catCount(day: number): number;   // replaces catPresent
// life/wildlife.ts
export function createCats(count: number): Wildlife;   // replaces createCat
// life/grass.ts
export function createGrass(liveliness: number): { update(dt: number): void; draw(ctx: CanvasRenderingContext2D, backdrop: CanvasImageSource): void };
```

Behaviour:
- **Cats.** With two cats they play: one chases the other along the far edge of the road, they close, tumble for a moment (a quick hop and a swap of direction), sit a second or two, then the other one chases. With one cat it behaves as the single cat does today (walks, sits 6 to 12 s, walks on). They never cross the queue and are drawn before the cart and villagers, in full colour.
- **Grass.** The foreground grass band at the bottom of the street picture sways: redraw that band from the already-faded backdrop in thin horizontal slices, each shifted sideways by a slow travelling sine wave (amplitude about 3 px at the blade tips falling to 0 at the band's bottom edge, period about 3 s, a slow gust every 8 to 14 s that doubles it briefly). Amplitude is multiplied by the day's liveliness and is 0 on day 5. No `ctx.filter`. It must not reveal a seam or a blank edge at the sides of the picture.

- [ ] **Step 1: Write the failing test** in `tests/rules.test.ts`: `[1, 2, 3, 4, 5, 6].map(catCount)` equals `[2, 1, 1, 0, 0, 0]`; remove the `catPresent` assertions.
- [ ] **Step 2: Run to verify failure,** implement, run to verify pass.
- [ ] **Step 3: Browser check.** Day 1: two cat placeholders chase, tumble and sit, taking turns; day 2 and 3: one; day 4: none. The grass visibly sways on day 1, less on day 4, not at all on day 5, with no seam or flicker and decay overlays in the band still drawn correctly.
- [ ] **Step 4: Commit** with message `Add a second cat that plays, and grass that sways`.

---

### Task 18: In the meadow — strollers, butterflies that keep to colour, flowers to the top right

**Files:**
- Modify: `src/config.ts`, `src/state/rules.ts`, `tests/rules.test.ts`, `src/world/meadow.ts`, `src/world/towns.ts`, `src/world/placement.ts`, `tests/towns.test.ts`, `src/life/wildlife.ts`, `src/scenes/meadow.ts`
- Create: `src/life/strollers.ts`, `tests/strollers.test.ts`

**Interfaces:**
- Produces:

```ts
// config.ts
export const STROLLERS = [4, 4, 3, 2, 1];
// state/rules.ts
export function strollerCount(day: number): number;        // 0 on day 6 (the last morning)
// world/towns.ts — TownMap gains:
strollRoutes: [number, number][][];                        // waypoint lists on paths and open grass
// life/strollers.ts
export interface Stroller { villager: number; x: number; y: number; moving: boolean; }
export function createStrollers(day: number, map: TownMap, seed: number): { update(dt: number): void; list(): Stroller[] };
// life/wildlife.ts
export function createButterflies(count: number, seed: number, area?: Area, avoid?: () => { x: number; y: number; r: number }[]): Wildlife;
```

Behaviour:
- **Strollers.** `strollerCount(day)` villagers walk the town in the morning: along the dirt path, to and from the cottage doors, pausing by the pond or the fence for a few seconds. Author three or four `strollRoutes` in `TOWN_A` (mirrored automatically); every waypoint must be standable (`blocked` false) and no route segment may cross a solid. Which villagers walk is seeded by day; worn villagers (`isWorn`) walk at half speed and pause longer. They are drawn about 100 px high with the villager's own sprite (worn sprite when worn), a walking bob, through `drawSpriteFaded` at `(1 - colourLevel) * PEOPLE_FADE`, y-sorted with the flowers, cart and seller, and hidden behind occluders exactly as she is. They do not block her, do not react to her, and never stand on the cart. They keep walking during the return walk and are absent on the last morning.
- **Butterflies.** In the meadow, pass `avoid` returning one circle per picked flower (radius `PATCH_RADIUS`). A butterfly inside or heading into a circle steers out; with most of the map grey they gather over the remaining colour; if no colour is left they fly off the edge. The street's butterflies are unchanged.
- **Flowers to the top right.** The day's picked flowers gather at the top right of the meadow screen (leaving the corner itself clear for the "i" button: keep them left of x = 1300 and below y = 20). On a pick, the flower's sprite flies from the ground to its place there in about 0.6 s along a slight arc, shrinking to the gathered size; the sixth flower's flight finishes before she starts walking back. Nothing is shown at the bottom right any more.
- **No flower beside her.** In `placeFlowers`, also reject any point whose flower rectangle (50 wide, 56 high, base centre on the point) would overlap her standing rectangle at `map.start` (70 wide, 108 high, base centre on the start point), padded by 10. Town 0's layout may change because of this; the reach test must still pass for every town (two anchors are 173 to 178 px from their nearest flower today; if one fails, adjust that decay spot's anchor by up to 40 px, not the reach).

- [ ] **Step 1: Write the failing tests.** `tests/rules.test.ts`: `[1, 2, 3, 4, 5, 6].map(strollerCount)` equals `[4, 4, 3, 2, 1, 0]`. `tests/strollers.test.ts`: for every town, every stroll waypoint is standable and no point sampled every 8 px along a route is blocked; after 120 simulated seconds in steps of 0.1 no stroller is on a blocked point; `createStrollers` with the same arguments gives the same positions after the same updates. `tests/towns.test.ts`: for every town no flower rectangle overlaps her standing rectangle.
- [ ] **Step 2: Run to verify failure,** implement, run to verify pass (`npm test`, `npm run typecheck`).
- [ ] **Step 3: Browser check.** Day 1 in towns 0 and 1: four people stroll the paths, pass behind tree crowns correctly, pause, never slide through the pond or fence; she walks through them unhindered. Day 5: one slow, pale stroller. `/?day=6`: none. Pick three flowers in one corner: butterflies leave that corner within a few seconds and stay out. A picked flower arcs to the top right and the six gather there clear of the "i". No flower touches her at the cart.
- [ ] **Step 4: Commit** with message `Fill the meadow with strollers and keep butterflies to the colour`.

---

### Task 19: Book plates, art waiting list, documents and the final play-through

**Files:**
- Modify: `src/ui/book.ts`, `index.html` (book styles), `src/content/names.ts`, `src/art/manifest.ts`, `scripts/cut-sprites.mjs`, `assets/generated/prompts.md`, `readme.md`, `CLAUDE.md`, `docs/00.game_design_document.md`, `tests/manifest.test.ts`

**Interfaces:**
- Produces: `export const BOTANICAL_NAMES: string[]` in `src/content/names.ts` (`['Bellis perennis', 'Papaver rhoeas', 'Centaurea cyanus', 'Ranunculus acris', 'Tulipa gesneriana', 'Iris germanica']`); asset ids `plate-0` … `plate-5` (interim `flower-N`), `seller-concerned-front` (if Task 16 has not added it), `meadow-c`.

Behaviour:
- **Plates.** Each flower in the book is laid out as a plate from an old natural-history book: cream, slightly foxed paper; a thin double-rule frame; the illustration (`plate-N`) large in the frame; beneath it the common name in small capitals and the botanical name in italics; a serif book face from the system font stack (no downloads). The existing fading, blur and tilt by page still apply to the illustration and its caption. With the interim pixel flowers the plate must still look deliberate: draw the flower with smoothing off, centred, at a whole-number scale.
- **Cutter.** `scripts/cut-sprites.mjs` gains a grid mode for sheets that are not magenta-keyed: a sheet entry may say `{ grid: [cols, rows], inset }` and is sliced into equal cells with no keying and no rim peel.
- **Prompts.** Add to "To generate" in `assets/generated/prompts.md`, each with ids, a plain description and a ready-to-run prompt: (7) botanical plates — one image, a 3 by 2 grid of six separate plates on cream paper, each a detailed hand-coloured engraving of one flower (daisy, poppy, cornflower, buttercup, tulip, iris; whole plant with stem, leaves and a bud; fine ink line and watercolour wash; in the manner of an eighteenth-century florilegium), plain paper between them, no text, no borders, no magenta; this sheet uses its own style line, not the pixel-art one; (8) concerned seller — front view, same character and size as the standing seller, empty basket, brows drawn together, mouth small, shoulders a little dropped; worried and sorry, not crying; (9) third-town meadow — same style, size and elements as `meadow.jpg` (three cottages, trees, pond, fence, rocks, forked dirt path leaving by the bottom edge) in a different arrangement. Renumber the priority list for the owner to rank and say that it is now nine images against about six a week.
- **Documents.** Bring `readme.md`, `CLAUDE.md` and `docs/00.game_design_document.md` in line with Revision 4: welcome screen, about panel, apology and sad face, text at the bottom on the street, cats by day, strollers, towns and "Move to the next town?", the new development parameter `?town=N`, the "Waiting on art" list.
- **Final play-through** on the built site served from a sub-folder: welcome → arrival → five days → ending → "Move to the next town?" → day 1 of the mirrored town. Record: no digit on screen except the version inside the about panel; dev parameters do nothing; no line (thanks, none-left or apology) repeats within a town; no console errors or failed requests.

- [ ] **Step 1: Write the failing test** in `tests/manifest.test.ts`: `ASSETS` contains `plate-0` … `plate-5` each with interim `flower-N`, `meadow-c` with interim `meadow`, and `seller-concerned-front` with interim `seller-empty-front`.
- [ ] **Step 2: Run to verify failure,** implement, run to verify pass.
- [ ] **Step 3: Browser check** of the book from `/?day=5&phase=afternoon`, then the final play-through above.
- [ ] **Step 4: Commit** with message `Lay the book out as botanical plates and bring the documents up to date`.
