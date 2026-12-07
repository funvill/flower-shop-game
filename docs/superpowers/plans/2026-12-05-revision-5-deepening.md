# Revision 5: Deepening the Point — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Turn the eight villagers into named people with a fully scripted story, in which they trade the things that make them happy for flowers, and end each town on them waving her off.

**Architecture:** One pure story module (`src/story/`) holds the script as data and derives everything that follows from it: who is in the queue, what each person says, which gifts are on the cart, who still has their treasured thing, which sounds are alive. Scenes, book and sound read from it and store nothing of their own. The saved game gains only what cannot be derived: the order flowers were picked in a day, and how many towns have been played.

**Tech Stack:** Vite 6, TypeScript strict, Vitest (node), plain 2D canvas with DOM overlays, Web Audio. No runtime dependencies.

**Spec:** `docs/superpowers/specs/2026-12-05-flower-shop-rebuild-design.md`, section "Revision 5", and the script `docs/01.script.md`. Where they disagree, the script wins on who says what and who gives what.

## Global Constraints

- No on-screen number, score, counter, meter, hint, instruction or explanation. Nobody links the flowers to what happens to the town.
- Words allowed on screen after this plan: everything allowed today, plus a villager's name beside their head in the dialogue box, villagers' speech bubbles in the meadow, the reasons under the book's plates, and "There are no more flowers." as the book's last page (no longer a card).
- Every line of dialogue comes from `src/story/script.ts`. Nothing is chosen at random; the queue order is fixed per day.
- A dialogue line is at most 60 characters. A meadow speech bubble is at most 60 characters.
- She picks six every morning. The seller and her cart are never faded.
- Never use canvas `ctx.filter`. Never give a UI element a coloured bar down one side.
- Do not call the image generator. Every new picture is a manifest entry that resolves to a labelled placeholder.
- Do not download anything. A sound layer whose recording does not exist is silent.
- Game-rule numbers live in `src/config.ts`; pure rules live in `src/state`, `src/world` or `src/story` with tests. Scene timings may stay in the scene file.
- Dev-only URL parameters stay behind `import.meta.env.DEV`.
- Bump `SAVE_KEY` when the saved shape changes (Task 2 does, once).
- Commits are authored `SWS-Chipkin <sws-dev@chipkin.com>` with a `Co-Authored-By` trailer naming the model that did the work. Never push.

## Rulings made while planning (the owner may overrule)

- **R5-1 Lucy's flower is the thirtieth.** It blooms on day three and can only be picked when it is the last flower left in the town. On days three and four Lucy stands beside it. This keeps the script fixed (she is delighted on day five, the day it is taken) and makes her flower the peak.
- **R5-2 "The grey" that people avoid is its solid core.** People and cats keep out of a circle of radius 110 around each picked flower (the part of a patch that is fully grey). The measured open ground at the full 200 radius is 3 to 9 % by day five and often 6 % by day three, which would leave nowhere to stand; at 110 it is 20 to 28 %, and every cottage door stays clear. Butterflies keep their 200.
- **R5-3 Who is which sprite.** Lucy 0, Rose 1, Tom 2, Peter 3, Anne 4, John 5, Mary 6, Sally 7.
- **R5-4 Where they live.** Red cottage: Tom, and John. Blue cottage: Mary, Peter (his mother's window box is on it), Rose. Yellow cottage: Anne, Lucy (her patch is by this door), Sally. Margaret's grave is a small stone in the grass.
- **R5-5 Who is out in the meadow by day.** Day one all eight; day two all eight; day three six (not John, not Mary); day four three (Lucy, Anne, Peter); day five nobody.
- **R5-6 Earlier towns' gifts are a covered heap.** The cart shows this town's gifts one by one, and gifts from towns already left as a growing bundle under a cloth, so town two's Tom can still hold a fiddle.
- **R5-7 The held last morning stays.** After the fifth evening she still stands a moment in the bare meadow before the book, as today.
- **R5-8 Sound is positional in the meadow only.** At the cart the mix is that day's layers at an even level.
- **R5-9 The script file and the game data are kept in step by a test**, not generated: every quoted line in `docs/01.script.md` must appear in `src/story/script.ts` and the reverse.
- **R5-10 Small gifts are eight different things**, one each with a purpose, as the script names them, plus the eight treasured things: 8 small gifts + 8 treasures = 16 pictures, all placeholders for now. Each person gives exactly two things in a town, the small one first.

## Review Focus

- A save written before this plan (version 2) must be ignored cleanly and never crash the start.
- A reload at any moment (mid-queue, during a gift, mid leaving shot, on the final rest) must resume or replay without duplicating a gift or skipping a line.
- A person whose post is inside the grey must end up somewhere standable or indoors, never stuck walking into a wall, in all three towns including the mirrored one.
- Lucy's flower must be reachable and pickable when it is the last one, in all three towns; and unpickable before then without the game appearing broken (walking to it does nothing).
- The second and third towns must show their own gifts on a cart that already carries a heap, and the third town's ending must lead to the final rest, not to a fourth game.

---

### Task 1: The story as data

**Files:**
- Create: `src/story/script.ts`, `src/story/story.ts`
- Test: `tests/story.test.ts`

**Interfaces:**
- Consumes: `DAYS`, `PER_DAY`, `QUEUE` from `src/config.ts`.
- Produces (`src/story/script.ts`):
  - `type PersonId = 0|1|2|3|4|5|6|7`
  - `interface Person { id: PersonId; name: string; reason: string; treasure: string /* gift id */; home: 'red'|'blue'|'yellow' }`
  - `const CAST: Person[]` in id order, names per R5-3, `reason` exactly the eight strings under "The book" in the script (Lucy "for my mum", Tom "for my girl", John "for Margaret", Mary "for the kitchen table", Anne "for Beth, who can't get out", Peter "for Mother's window", Rose "so I can keep them", Sally "for my hair, to try it"); `treasure` ids `kite`, `fiddle`, `watch`, `knitting`, `book`, `honey`, `paintbox`, `ribbon`.
  - `interface Turn { person: PersonId; line: string | null /* null = a nod */; gift: string | null; apology: string | null /* set only for the two who go without */; note?: 'gives-flower-to-sally' }`
  - `interface Bubble { person: PersonId; to: PersonId | null; line: string; near: boolean /* said only when the seller comes close */ }`
  - `interface DayScript { queue: Turn[] /* length 8, in order; first 6 are served */; bubbles: Bubble[]; out: PersonId[] }`
  - `const SCRIPT: DayScript[]` (index day − 1), transcribed from `docs/01.script.md`; `out` per R5-5.
  - `const SMALL_GIFTS: string[]` the eight ids (owner change: one small gift per person, before their treasure): `invitation`, `sugar-rose`, `apple`, `mittens`, `painting`, `paper-flower`, `candle`, `seeds`.
- Produces (`src/story/story.ts`, all pure):
  - `queueFor(day: number): PersonId[]`
  - `turnFor(day: number, place: number): Turn`
  - `giftsGiven(day: number, served: number): string[]` every gift id given in this town up to and including `served` turns of `day`, in order.
  - `hasTreasure(person: PersonId, day: number, served: number): boolean` false from the turn they give it.
  - `outToday(day: number): PersonId[]`
  - `bubblesFor(day: number): Bubble[]`
  - `reasonOf(person: PersonId): string`
  - `receiverOf(day: number, slot: number): PersonId` who was sold the flower picked `slot`-th (0..5) on `day`.

- [ ] **Step 1: Write the failing tests** in `tests/story.test.ts`:
  - every day's queue is a permutation of 0..7;
  - who goes without by day is exactly `[[3,1],[6,2],[5,4],[0,3],[7,5]]` (Peter, Rose / Mary, Tom / John, Anne / Lucy, Peter / Sally, John);
  - turns 0..5 have `apology === null`, turns 6..7 have an apology and `gift === null`;
  - each treasure is given exactly once, on days `{fiddle:3, knitting:3, paintbox:3, book:4, watch:4, ribbon:4, kite:5, honey:5}`, by its owner;
  - `hasTreasure(2, 3, 0)` is true and `hasTreasure(2, 3, 1)` is false (Tom is first on day three); `hasTreasure(2, 5, 0)` false;
  - `giftsGiven(1, 6).length === 4`, `giftsGiven(5, 8)` has all eight treasures;
  - every `line`, `apology` and bubble `line` is ≤ 60 characters and contains no digit;
  - no line matches `/because|your fault|flowers are gone|no flowers left in/i`;
  - day five turns 2, 3, 4 have `line === null`;
  - `outToday(5)` is empty; `bubblesFor(4)` and `bubblesFor(5)` are empty; day one has eight bubbles, Lucy's with `near: true`;
  - `receiverOf(1, 0) === 0` (Lucy is first on day one);
  - **drift test:** read `docs/01.script.md`, take every double-quoted string that follows a bold name or `*Seller:*`, and assert the set equals the set of all `line`, `apology` and bubble `line` values in `SCRIPT` (reasons under "The book" compared with `CAST[].reason`).
- [ ] **Step 2:** Run `npx vitest run tests/story.test.ts`; expect failures for missing modules.
- [ ] **Step 3:** Write `script.ts` by transcribing the script file exactly, then `story.ts`.
- [ ] **Step 4:** Run the tests; all pass. If a script line is over 60 characters, shorten it in BOTH files and list the change in the report for the owner.
- [ ] **Step 5:** Commit.

### Task 2: State that remembers the order of picking and the towns played

**Files:**
- Modify: `src/state/game.ts`, `src/state/save.ts`, `src/config.ts`, `src/main.ts` (only the calls that break), `tests/game.test.ts`, `tests/save.test.ts`, `tests/towns.test.ts` (the `nextTown` test)

**Interfaces:**
- Consumes: `queueFor` from Task 1.
- Produces:
  - `Flower` gains `pickedSlot: number | null` (0..5, the order it was picked that day).
  - `GameState` becomes `version: 3` and gains `townsPlayed: number` (towns fully left, 0..TOWNS).
  - `Phase` gains `'leaving'` (the leaving shot is playing) and `'rest'` (the final picture).
  - `openShop(s)` takes no order; the queue is `queueFor(s.day)`.
  - `leave(s): GameState` only from `'ended'` → `'leaving'`.
  - `nextTown(s, flowers): GameState` only from `'leaving'`: if `s.townsPlayed + 1 < TOWNS`, a new game in town `s.town + 1` with `townsPlayed + 1`; otherwise `rest(s, flowers)`.
  - `rest(s, flowers)`: town 0, every flower `pickedDay: DAYS`, day `DAYS + 1`, phase `'rest'`, `townsPlayed: TOWNS`.
  - `SAVE_KEY = 'flower-shop-save-v3'`.
  - `isUsable` accepts version 3 only, the two new phases, `townsPlayed` 0..TOWNS, `pickedSlot` null or 0..5 and null exactly when `pickedDay` is null, and a non-empty queue equal to `queueFor(day)`.

- [ ] **Step 1: Failing tests.** `pick` sets `pickedSlot` 0..5 in order; `openShop` uses the script's order; `leave` then `nextTown` moves town 0→1→2 with `townsPlayed` 1, 2; after the third town `nextTown` gives phase `'rest'`, town 0, all 30 picked; `rest` state round-trips through save; a version 2 blob restores as null; a queue that is a permutation but not the script's order is rejected; `pickedSlot` without `pickedDay` is rejected.
- [ ] **Step 2:** Run; expect failures.
- [ ] **Step 3:** Implement. In `main.ts` change only what no longer compiles (`openShop` call, dev helpers building queues, the `nextTown` call wrapped with `leave` for now); behaviour of the leaving shot comes in Task 6.
- [ ] **Step 4:** `npm test` and `npm run typecheck` pass.
- [ ] **Step 5:** Commit.

### Task 3: Flowers that belong to someone, and Lucy's flower

**Files:**
- Modify: `src/world/towns.ts`, `src/world/meadow.ts`, `src/world/placement.ts`, `src/state/game.ts`, `src/state/rules.ts`, `src/config.ts`, `tests/placement.test.ts`, `tests/towns.test.ts`, `tests/path.test.ts`, `tests/game.test.ts`, `tests/rules.test.ts`

**Interfaces:**
- Produces:
  - `TownMap.owned: { kind: 'patch'|'grave'|'box'; x: number; y: number; person: PersonId }[]` — exactly three, mirrored by `mirrorMap`. Town A: Lucy's patch on the grass in front of the yellow cottage beside its door; Margaret's grave in open grass on the left half, away from the path; the window box at the foot of the blue cottage wall under a window (standable ground in front of it).
  - `placeFlowers` places the three owned flowers first, as ids 0 (patch), 1 (grave), 2 (box), at exactly those points, then continues as today. All existing validity rules apply to the other 27; the owned three are exempt from `noPlant` padding against their own cottage but must have a reachable standing point.
  - `config.ts`: `LUCY_FLOWER = 0`, `LUCY_BLOOM_DAY = 3`.
  - `rules.ts`: `bloomed(day: number): boolean` (day ≥ `LUCY_BLOOM_DAY`); `canPick(s: GameState, flowerId: number): boolean` — false for an already picked flower; for `LUCY_FLOWER`, true only when every other flower is picked; otherwise true.
  - `game.ts` `pick` ignores a flower for which `canPick` is false.

- [ ] **Step 1: Failing tests.** In all three towns: the three owned flowers are at `map.owned` points with ids 0, 1, 2; 30 flowers, five of each type still (types still cycle by id); spacing and reach tests still hold; every decay spot still has a flower within `PATCH_RADIUS` of its anchor; `findPath` reaches every flower including the owned three. `canPick(s, LUCY_FLOWER)` is false with 29 or fewer others picked on any day and true when it is the last; `pick` on it earlier returns the state unchanged; with five picked on day five and Lucy's left, `pick` succeeds and phase becomes `'return'`. A five-day game in which the player always picks the lowest-id pickable flower ends with all 30 picked.
- [ ] **Step 2:** Run; expect failures.
- [ ] **Step 3:** Implement. If a decay spot falls out of reach, move the owned grave or adjust anchor search, not `PATCH_RADIUS`. Re-pin `TOWN_0_LAYOUT` in `tests/towns.test.ts` from the new output.
- [ ] **Step 4:** `npm test`, `npm run typecheck`.
- [ ] **Step 5:** Commit.

### Task 4: At the cart — named people, their own words, gifts

**Files:**
- Modify: `src/scenes/street.ts`, `src/ui/dialogue.ts`, `index.html`, `src/art/manifest.ts`, `src/world/street.ts`, `src/main.ts` (dev helpers only), `tests/street.test.ts`, `tests/manifest.test.ts`, `CLAUDE.md` (the allowed-words rule)
- Delete: `src/content/lines.ts`, `tests/lines.test.ts` (its length and red-flag checks now live in `tests/story.test.ts`)

**Interfaces:**
- Consumes: `turnFor`, `giftsGiven`, `hasTreasure`, `CAST` (Task 1); `openShop(s)` (Task 2).
- Produces:
  - `say(text: string, pitch: number, face?: CanvasImageSource, name?: string)`; `index.html` gains `<span id="say-name">` above the text inside `#say` (small caps, same colour as the text, no bar, no box). The box must not grow: with a name and a two-line message its top must stay below the villagers' feet (76 % of stage height plus shadow); shrink `#say-face` if needed.
  - Manifest: `gift-<id>` for the eight small gifts and eight treasures (sprites 64×64, label = the thing's plain name, e.g. "fiddle"), no interim.
  - `src/world/street.ts`: `GIFT_SPOTS: {x:number;y:number}[]` — at least sixteen places (what one town gives: 8 small gifts + 8 treasures) on and around the cart that do not overlap the seller, the shelf flowers or each other (48 px apart), plus `HEAP = {x, y}` for R5-6.

- [ ] **Step 1: Failing tests** in `tests/street.test.ts`: `GIFT_SPOTS` has ≥ 16 entries, none inside the seller's rectangle or a shelf flower's rectangle, pairwise ≥ 48 px apart, all on screen. In `tests/manifest.test.ts`: every gift id used in `SCRIPT` has a `gift-` asset.
- [ ] **Step 2:** Run; expect failures.
- [ ] **Step 3: The exchange.** Replace the pooled lines with the script: for place `i` of the day, `turnFor(day, i)`. Served: the person's `line` with their name (a `null` line is a nod: a short dip of the head, no box); the sale as today (flower, heart, chime); then, if `gift` is set, the gift rises from the person and floats to its `GIFT_SPOTS` place and stays. If the person has no gift on days four or five, they hold out empty hands (a small coded gesture: both arms' worth of lean toward her, 0.6 s) — no words. Go without: the seller's `apology` as today (her head, her name is not shown), sad face, then the person's `line`.
  - Day five, Tom (`note: 'gives-flower-to-sally'`): after his sale he does not leave; he walks to Sally in the queue, the flower passes to her hand, then he leaves. Sally keeps it when she is turned away.
  - Treasured things: while `hasTreasure(person, day, served)` a person in the queue is drawn with `gift-<treasure>` beside them at hand height; after they give it, not.
  - The cart shows `giftsGiven(day, served)` plus all of the earlier days' gifts of this town; for `townsPlayed > 0` it also shows the heap (`gift-heap`, manifest, 160×110, growing with `townsPlayed`).
  - State stays the only truth: gifts are derived from `(day, served)`, so a reload mid-queue redraws them and replays only the unfinished turn.
- [ ] **Step 4: Lit windows.** After the last turn and before the dusk fade, hold two seconds with the street's cottage windows lit warm (coded rectangles over the window positions already in `STREET_SPOTS`/the backdrop); lit count by day `[all, most, half, two, one]` as a table `LIT_WINDOWS` in `src/config.ts` with a `config.test.ts` entry.
- [ ] **Step 5:** Update `CLAUDE.md`'s words rule to add names in the dialogue box. `npm test`, `npm run typecheck`, `npm run build`.
- [ ] **Step 6: Browser check** (dev server, `?day=N&phase=afternoon`): day one all eight in script order with names and the right gifts on the cart; day three Tom gives the fiddle and stands without it; day five three nods, Tom's flower passes to Sally, John's last line; a reload mid-queue on day four redraws the day's gifts and resumes; a two-line message with a name clears the feet. Say plainly what was watched and what was only measured.
- [ ] **Step 7:** Commit.

### Task 5: The meadow — the eight at home, their talk, and what picking leaves

**Files:**
- Create: `src/life/people.ts`, `src/world/posts.ts`, `src/ui/bubble.ts` (canvas speech bubbles)
- Modify: `src/scenes/meadow.ts`, `src/world/towns.ts`, `src/world/meadow.ts`, `src/life/wildlife.ts`, `src/config.ts`, `src/art/manifest.ts`, `src/state/rules.ts`
- Delete: `src/life/strollers.ts`, `tests/strollers.test.ts` (routes are kept as data; their tests move)
- Test: `tests/people.test.ts`, `tests/posts.test.ts`, `tests/wildlife.test.ts`, `tests/rules.test.ts`

**Interfaces:**
- Consumes: `outToday`, `bubblesFor`, `hasTreasure`, `CAST` (Task 1); `canPick`, `bloomed`, `LUCY_FLOWER`, `map.owned` (Task 3).
- Produces:
  - `config.ts`: `GREY_AVOID_RADIUS = 110`; `STROLLERS` and `strollerCount` removed.
  - `TownMap.posts: { person: PersonId; x: number; y: number; door: {x:number;y:number} }[]` — eight, mirrored. A post is where that person spends the morning (Tom on the red doorstep, John on the red cottage's other side winding his watch, Mary on a bench spot by the blue door, Peter near the top-right flowers, Rose at an easel spot facing the pond, Anne near Rose, Sally near Tom, Lucy at her patch). Pairs who talk on day one stand within 90 px of each other.
  - `src/world/posts.ts` (pure): `greyCores(s: GameState): {x:number;y:number;r:number}[]` (every picked flower, r = `GREY_AVOID_RADIUS`); `standFor(post, cores, map): {x:number;y:number} | null` — the post if clear; else the nearest standable point outside every core within 160 px along the line to the door; else `null` (the person goes indoors).
  - `src/life/people.ts`: `createPeople(day, served, map, seed)` with `update(dt, cores, seller)` and `list(): { person; x; y; flip; treasure: string|null; bubble: string|null; alpha }[]`. People walk slowly to `standFor`; when it is `null` they walk to their door and fade out. A cat or butterfly rule is not in this file.
  - `rules.ts`: `kindLeft(s, type): boolean` any unpicked flower of that type.
  - `createButterflies` gains a per-butterfly `type` (0..5) tinted with `source-in` from the existing sprite; meadow butterflies are one per type still left; when `kindLeft` turns false those of that type rise and leave. `BUTTERFLIES` by day stays for the street only.

- [ ] **Step 1: Failing tests.**
  - `posts.test.ts`: in all three towns every post and door is standable; `standFor` returns the post with no cores; with a core over the post it returns a standable point outside all cores or `null`; never a blocked point (fuzz 200 seeded core sets per town).
  - `people.test.ts`: `outToday` people only; nobody ever stands inside a core or on blocked ground over two simulated minutes while cores are added one by one (all towns); on day five the list is empty; a person whose `hasTreasure` is false has `treasure: null`.
  - `wildlife.test.ts`: with all flowers of type 2 picked, no type-2 butterfly remains after 20 s; the others stay.
  - `rules.test.ts`: `kindLeft`.
- [ ] **Step 2:** Run; expect failures.
- [ ] **Step 3: People and talk.** Draw each person at their place with their treasured thing beside them (`gift-<treasure>`), worn and faded as strollers were. Day-one and day-two bubbles from `bubblesFor(day)`: a pair's exchange plays in turn every 12 to 20 s while both are out; a `near: true` bubble shows when the seller is within 150 px. Bubbles are drawn on the canvas above the head: cream fill, even brown outline, rounded, small tail, text wrapped to 22 characters a row; never over the gathered flowers or the "i". No bubble while the cart is arriving.
- [ ] **Step 4: What picking leaves.** A hole where each picked flower stood (a coded patch of turned earth, drawn on the ground layer, never faded away). Lucy's patch: seeds and a watering child on days one and two, a sprout, then the bloomed flower from `LUCY_BLOOM_DAY`; on days three and four Lucy stands beside it; walking to it or pressing pick there does nothing while `canPick` is false. Grave stone and window box props at the other two owned points (manifest `prop-grave`, `prop-box`, `prop-patch-0..2`), empty after their flower is picked. The cart in the meadow shows the same gifts as on the street.
- [ ] **Step 5: The thirtieth flower.** When exactly one flower is left on day five the meadow is still: nobody out (already true), butterflies gone, grass and sound handled by Task 7's hook `story.hush(s): boolean` — add `hush` to `src/story/story.ts` with a test (true only when 29 are picked and the phase is morning).
- [ ] **Step 6:** `npm test`, `npm run typecheck`. Browser check on days one, three and five in towns 0 and 1 (`?town=1`): people at their posts with their things; a bubble pair on day one; picking beside Tom makes him step back to clear ground; a hole stays; Lucy's flower cannot be picked on day three and can as the last on day five. Say what was watched and what was measured.
- [ ] **Step 7:** Commit.

### Task 6: How a town ends, and how the game ends

**Files:**
- Create: `src/scenes/leaving.ts`, `src/ui/sleep.ts`
- Modify: `src/scenes/ending.ts`, `src/ui/book.ts`, `src/ui/overlays.ts`, `src/main.ts`, `src/scenes/meadow.ts`, `index.html`, `tests/` (new `tests/book.test.ts`)

**Interfaces:**
- Consumes: `receiverOf`, `reasonOf`, `CAST`, `SCRIPT` (Task 1); `leave`, `nextTown`, phases `'leaving'`, `'rest'`, `pickedSlot` (Task 2).
- Produces:
  - `src/ui/sleep.ts`: `sleep(ms): Promise<void>` that does not count time while `document.hidden`; replaces the private copies in `ending.ts`, `book.ts`, `overlays.ts`, `main.ts`.
  - `src/ui/book.ts`: pure `plates(flowers: Flower[]): { type: number; reason: string; pressed: string | null }[]` in picking order (day, then `pickedSlot`): `reason = reasonOf(receiverOf(day, slot))` for slots 0..5; `pressed` is the treasure id when that turn gave a treasure, else null. `playBook(plates, art)`.
  - `src/scenes/leaving.ts`: `createLeaving(game): Scene & { play(done: () => void): void }`.

- [ ] **Step 1: Failing test** `tests/book.test.ts`: for a finished town, `plates` has 30 entries; plate 0's reason is "for my mum"; exactly eight plates carry a `pressed` treasure and each treasure once; order follows day then slot.
- [ ] **Step 2:** Run; expect failure.
- [ ] **Step 3: The book.** No card before it. Each plate shows the reason in small script under the botanical name; a plate with `pressed` shows that gift pressed flat in the corner (the `gift-` image at 40 % opacity, slightly rotated). The final spread, after the empty one, has a single line centred on the right-hand page: "There are no more flowers." Add `overflow: hidden` to `.plate-art` if it does not clip the blend (the earlier parked item).
- [ ] **Step 4: The leaving shot.** After "Move to the next town?": `game.set(leave(state))`; the meadow of the town just played, grey, with holes; all eight stand along the path's edges outside the cart's road and wave (a coded bob and raised lean); the cart, in full colour with its gifts, rolls down the arrival path in reverse over about nine seconds with the seller beside it; no words; dusk; then `nextTown`. A reload during `'leaving'` replays the shot from the start.
- [ ] **Step 5: The final rest.** When `nextTown` returns phase `'rest'`: the first town as it was left (every flower a hole, fully grey), the cart rolls in as on arrival, the eight come out of their doors and wave her in; the picture then stays, with the birds silent and the wind on. No card, no button; input does nothing except the about panel and mute. A reload in `'rest'` shows the same picture without replaying the arrival.
- [ ] **Step 6:** Remove `showCard` use and the `#card` element if nothing else uses them. `npm test`, `npm run typecheck`, `npm run build`.
- [ ] **Step 7: Browser check** with `?day=5&phase=afternoon`: the last afternoon, the held bare morning, the book with reasons and eight pressed gifts and its last page, the button, the leaving shot, arrival in town two with a heap on the cart. With `?town=2&day=5&phase=afternoon`: the third town's ending leads to the final rest; reload keeps it. Say what was watched.
- [ ] **Step 8:** Commit.

### Task 7: A town made of sound

**Files:**
- Create: `src/audio/layers.ts`, `src/story/sound.ts`
- Modify: `src/audio/sound.ts`, `src/scenes/meadow.ts`, `src/scenes/street.ts`, `src/main.ts`, `src/config.ts`, `readme.md`
- Test: `tests/sound.test.ts`

**Interfaces:**
- Consumes: `hasTreasure`, `outToday`, `hush`, posts and `map.owned` (Tasks 1, 3, 5); `catCount`, `kindLeft`.
- Produces (`src/story/sound.ts`, pure):
  - `type LayerId = 'birds'|'wind'|'fiddle'|'needles'|'singing'|'murmur'|'ticking'|'bees'|'water'|'cat'|'bell'`
  - `interface Source { id: LayerId; x: number | null; y: number | null /* null = everywhere */; reach: number }`
  - `sourcesFor(s: GameState, map: TownMap): Source[]` — which layers are alive and where: `birds` everywhere at a level from `AMBIENT_VOLUME[day]`; `wind` always; `fiddle` at Tom's post while he is out and `hasTreasure`; `needles` at Mary's likewise; `singing` at Lucy's patch on days one to three; `murmur` at the midpoint of any talking pair that is out; `ticking` at John's post (reach 90) while he has the watch; `bees` at the centroid of unpicked flowers within 250 px of Peter's post while any remain; `water` at the pond stop; `cat` behind the red cottage while `catCount(day) > 0`; `bell` everywhere on days one to three. With `hush(s)` only `wind`.
  - `gainAt(source: Source, listener: {x:number;y:number}): number` — 1 inside a quarter of `reach`, falling linearly to 0 at `reach`; 1 for everywhere-sources.
- Produces (`src/audio/layers.ts`): `setLayers(levels: Partial<Record<LayerId, number>>): void` cross-fading each layer's gain over 1.5 s. Synthesised in code: `wind` (filtered noise), `bell` (a struck partial every 40 to 70 s), `ticking`, `bees` (two detuned saws through a wobbling band-pass, very quiet). Recorded, played only if listed in `available.json`, silent otherwise: `fiddle.mp3`, `needles.mp3`, `singing.mp3`, `murmur.mp3`, `water.mp3`, `cat.mp3`. `birds` is the existing loop; its day volume moves here.

- [ ] **Step 1: Failing tests** `tests/sound.test.ts`: day one in town 0 has every layer; `fiddle` is absent from day three's afternoon onward and on day four's morning; `needles` likewise after Mary's turn; `singing` absent on day four; `bees` absent once no flower is within 250 px of Peter's post; day five's morning has no `murmur`, `cat`, `bell`; with 29 picked only `wind`; `gainAt` is 1 at the source, 0 at `reach`, monotonic between.
- [ ] **Step 2:** Run; expect failures.
- [ ] **Step 3:** Implement the pure module, then the audio graph. In the meadow, each frame (throttled to 10 Hz) set levels from `sourcesFor` × `gainAt(seller)`. At the cart, alive layers at 0.5 with no position. Mute and the single master gain work as today; nothing plays before `unlock()`; any failure leaves the game silent, never stuck.
- [ ] **Step 4:** `readme.md`: list the six recordings still wanted, each to be public domain or CC0 and approved by the owner before download, with a `.txt` beside it as `ambient.txt` has.
- [ ] **Step 5:** `npm test`, `npm run typecheck`. Browser check: no console errors on days one and five; `setLayers` receives changing values while walking (log in DEV only). State plainly that nobody has listened.
- [ ] **Step 6:** Commit.

### Task 8: Documents, art prompts and the full play-through

**Files:**
- Modify: `CLAUDE.md`, `readme.md`, `docs/00.game_design_document.md`, `docs/00.design_pillars.md`, `docs/00.forbidden_features.md`, `docs/01.script.md` (only if Task 1 shortened lines), `assets/generated/prompts.md`, `scripts/cut-sprites.mjs`, `package.json` (version 0.3.0), `src/content/about.ts` (no change to the words unless a sentence is now false)

- [ ] **Step 1: Rules documents.** Change the minimum so no sentence is false under Revision 5, and say in each change that Revision 5 is why:
  - `CLAUDE.md`: the words rule (names, meadow speech bubbles, reasons in the book, the line as the book's last page); the summary paragraph (eight named people; ends on them waving).
  - `docs/00.forbidden_features.md` 1.3, 2.2, 2.3, 2.4 and `docs/00.design_pillars.md` pillars 2, 7, 8: gifts are not a currency or a tally (nothing can be done with them and nothing counts them); the book may carry reasons but no totals; requests are specific to a person but any flower satisfies them; the ending is a picture, observational, with no summary. Leave the Golden Cut Rule and the four closing questions as they are.
  - `docs/00.game_design_document.md`: the cast, the trade, the ending.
- [ ] **Step 2: Art prompts.** Add to `assets/generated/prompts.md`, as "to generate", one sheet of the eight treasured things, one sheet for the eight small gifts and the heap, and one sheet of props (grave stone, window box full and empty, patch in three stages, hole, lit window). Add the matching entries to `scripts/cut-sprites.mjs`. Renumber the waiting list and state its size against the weekly quota. Do not run the generator.
- [ ] **Step 3: Play-through on the built site** (`npm run build`, served from a sub-folder, no dev parameters): from the welcome screen, all five days of town one reading every line against `docs/01.script.md`; the book; the leaving shot; then towns two and three (played in full if time allows; if either is shortened, the report says exactly where and how); the final rest; a reload on the final rest. Confirm: no console errors, no digit on screen outside the about panel's version, no dev parameter has an effect, every request 200.
- [ ] **Step 4:** Commit. Report what was played by hand, what was shortened, and everything that still waits on the owner (wording, art, recordings, listening).
