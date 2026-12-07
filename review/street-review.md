# The street: art and design review

Coordinates are in the 1376x768 frame. **Coverage:** `t0-d2`…`t0-d5` (both kinds) are blank white captures (23 KB each), so they were not reviewed. Town 0 is covered by `t0-d1` and by towns 1 and 2. A pixel diff of `t1-dN` against `t2-dN` and of `t0-d1` against `t1-d1` finds differences only between y 205 and 642 (flowers, cats, butterflies, idle poses). Everything above that line is identical in every town.

## 1. Words on the street from day 3 (worst)

Grey boxes labelled "weeds", "litter", "boarded door" and "boarded window" appear on the street:

- **Day 3** (`t1-d3-street`): two "weeds", at (330,598) and (1290,326), and one "boarded window" at (660,215), peeking from behind the tree.
- **Days 4 and 5** add more: doors at (745,223) and (1181,223); windows at (660,210), (838,210), (1094,212) and (1274,210); and weeds or litter at (960,330), (1180,318) and (520,616).

On the saddest days the town is labelled, which makes the decay an explanation (Pillars 3 and 8).

The cause is a code bug. `drawDecay` (`src/render/meadow.ts:255`) calls `decayId(spot.kind, n)` without its `made` filter, so spots pick `decay-litter-*`, `decay-grass-7..12`, `decay-window-1..6` and `decay-door-1..3`, none of which exist. That contradicts the manifest's comment ("a spot takes only the ones made"), and the loader draws labelled placeholders in production builds too.

**Fix:** pass `id => !art.isPlaceholder(id)` into `decayId` there. This fixes the meadow too. Also make a placeholder with no interim draw nothing outside `import.meta.env.DEV`.

## 2. Decay is carbon-copy (owner's note: confirmed)

Even with fix 1, `decayId` gives the same answer for neighbouring spots: `(n*5 + …) % 5` is constant when there are 5 choices. Worked by hand from the formula and `available.json`:

- spots 0 to 2 (the stage 1 weeds) all get `decay-grass`; spots 7 to 9 all get `decay-grass-1`;
- every window gets `decay-window` and both doors get `decay-door`;
- both roofs get `decay-roof-5`. You can see this now: two identical holes at (852,60) and (1108,38) in `t1-d5`.

A copied pattern reads as a texture, not as a town the player has worn down, which is the irreversible harm Pillar 3 wants noticed.

**Fix (code):** in `composeBackdrop`, pass a per-kind index rather than the global `n`. Use a stride coprime with the choice count, offset by `game.state.town` so towns differ, and mirror every other weed or litter sprite.

**Art:** the manifest cites an `assets/pack` "10-debris", but `10-decay` asks only for the single original sheet. No prompt anywhere asks for the extra windows, doors, weeds or litter.

**Gift heap among rubbish:** the weed or litter spots at (330,598) and (520,616) flank the gift heap at (390–580, 500–595). On day 5 the treasures read as part of the litter. Move these two `SPECS` to the hedge line under the back of the queue (x≈1150–1300, y≈615), where they show as the queue empties.

## 3. Villagers change style mid-turn (owner's note: confirmed, wider than noted)

The healthy standing pictures (`villager-N`, 237–281 px sources, about 1:1) have cells about 4 game px across, thick 3–4 px dark-brown outlines and strong colour. The holding pictures (663–692 px sources), the receiving pictures (763–840 px) and the worn standing pictures (415–491 px) are drawn at 0.28–0.5x. Their cells are about 2 px, with thinner, lighter outlines and soft shading. Their faces are redrawn too: John's is softer and Sally's eyes are shut.

Where it shows:

- In `t1-d3-street`, Lucy standing at (640,490) has chunky pixels, while Tom holding the fiddle at (772,470) and worn Mary at (905,470) have fine ones.
- On day 1, four holding pictures (x 775 to 1170) stand between two standing ones.
- The dialogue head comes from the standing picture (`street.ts:191`) while the body at the cart is the holding one, so one person is two drawings on screen at once.

Pillar 2's reward is gratitude. Here the villager becomes a different drawing at the very moment of thanks, which spends that beat on noticing the art.

**Fix:** prompts.md #22 already queues the empty hands. Extend the same instruction to the 32 holding pictures and the 8 worn standing pictures.

## 4. Trees don't belong (owner's note: confirmed)

| | Painted hedges and cottages | `street-tree-N` |
|---|---|---|
| Pixel cells | 2–3 px | no pixel grid (528 px source, smoothed down to 0.49x) |
| Outline | 1–3 px, a darker shade of the fill | 4–5 px, near-black |
| Shading | painted | airbrushed trunk |

Other problems:

- The bare trees (`t1-d4` at 440–680, 60–300) are different trees with an antler-like silhouette. Their pale beige is lighter than the faded street, so the dead trees are the brightest thing in the picture, which is close to a horror cue (Pillar 1).
- The street has no thinning stage. `TREE_STAGE` is 1 on day 3, but `drawTrees` knows only leaf and bare, so the street goes from full leaf to bare overnight while the meadow thins. That is a sudden shift, not slow loss.
- `STREET_TREE_SHADOW` is a green `rgba(20,70,30,.32)` that never fades. Green ellipses sit under the dead trees at (558,302) and (1023,302) in `t1-d5`. Use a neutral shadow faded by `amount`.

**Art:** prompts.md #23 is queued. Add a thinning frame, and require the bare tree to be the leafy one with its leaves gone.

## 5. Scale and consistency

- **The seller is drawn bigger than people nearer the camera.** `SELLER_H` 250 at feet y 470, against adults at 216–237 at y 585; her head is about 1.6 times Lucy's. The cart shafts (y 450–490) cut her off at the shins, so in `t1-d1` (380–500, 220–470) she seems to stand on them, with no shadow. Since she is the one being cared for, she should look settled among the villagers, not looming over them.
  - **Fix:** `SELLER_H` about 215, a soft shadow at her feet, then check with `?debug`.
  - Her chibi proportions are a different style from the villagers'. Her look is approved across scenes, so that is the owner's call.
- **Cats are too big.** They are 73–84 px tall at `CAT_Y` 335: a third of an adult while standing further back, and two-thirds the height of a door (about 110 px). **Fix:** draw them at about 0.6x on the street (`drawCat` in `src/life/wildlife.ts`).
- **Butterflies** (28x20) read fine.
- **Gifts on the ground are all one size.** Every gift fits `GIFT_PX` 44, so the fiddle, kite and painting shrink to the size of the apple. In hand the kite is about 90 px and the fiddle about 75. A treasured thing should stay big enough to be someone's treasure. They are also soft illustrations downsampled about 0.11x beside crisp pixels. **Fix:** a size per gift in `GIFTS`, matched to its holding picture.
- **The held-up gift is probably jagged.** This is inferred from the code; the overlay is not in the shots. `drawShown` turns smoothing off, assuming a "painted 64", but the sources are about 337x391, so 256 px is a 0.65x nearest-neighbour downsample that drops pixels. **Fix:** smooth when scaling down, or resample once at load.

## 6. Every town has the same street (low)

That is the spec's stated interpretation (line 496), not a bug. Seeding the decay picks by town (item 2) still gives each town its own ruin at no art cost.

## Works well: keep

- The seller, cart, shelf flowers and gift heap stay in full colour while the town greys (the north star in one picture).
- Worn villagers' patches and tired faces read clearly and stay gentle.
- Day by day the butterflies (6→0) and the cats (2→0) quietly go, and the grass stops swaying.
- The queue reorders each day.
- She looks concerned once the cart is empty, and the two who go without stand at a bare cart (`t1-d5-street-six-served`).
- The gift card has an even border on all sides.

## New art needed

| Sheet → ids | Contents | Frames | Game size | Match |
|---|---|---|---|---|
| `<name>-empty-hold` (#22, queued) → `villager-[worn-]receive-N` | cupped empty hands | 8×2 | each `VILLAGER_SIZE` | `villager-N.png`: cell size, outline, palette, face; keep `GRIP` |
| `<name>-holding` (new) → `villager-[worn-]hold-N-gift/treasure` | as now, redrawn | 8×2×2 | `VILLAGER_SIZE` | `villager-N.png` |
| worn row (new) → `villager-worn-N` | as now, redrawn | 8 | `WORN_W` × height | `villager-N.png` |
| `street-trees-leafy` / `-thin` (new) / `-bare` (#23) → `street-tree[-thin/-bare]-N` | the same three trees; bare = leafy minus leaves | 3×3 | 230×256 | `street-treeless.png` hedges |
| debris (no prompt yet) → `decay-window-1..6`, `decay-door-1..3`, `decay-grass-7..12`, `decay-litter-0..7` | boarded windows and doors, weeds, quiet litter | 23 | 50×60, 96×110, 70×50, 70×50 spots | `street.jpg` at 1:1, nearest-neighbour |
