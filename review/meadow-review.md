# Meadow review (art direction and design)

Shots: `review/shots/`, frame 1376x768. **`t0-d3`, `t0-d4` and `t0-d5-meadow.png` are blank white (23 KB each)**, so town 0's days 3 to 5 are unreviewed; `t0-last-morning` and `t0-leaving-*` did render. Recapture those three before acting on town 0.

## 1. Labelled grey boxes all over the run-down ground (a code bug)

From day 2 every town shows rounded grey boxes reading "weeds", "litter", "boarded window" and "boarded door". In `t1-d5` there are 11 on the ground (52,518; 316,618; 366,738; 1316,598 ...), and boxes sit on every cottage window and door (yellow cottage 195,175 and 330,175; blue door 665,185). They stay through the leaving shot (`t1-leaving-1`), where the waving villagers stand among them. Nothing breaks the spell faster, and it puts words on screen, which the rules forbid.

Cause: `drawDecay` in `src/render/meadow.ts` calls `decayId(spot.kind, n)` without its `made` filter. Since none of `decay-litter-0..7`, `decay-grass-7..12`, `decay-window-1..6` or `decay-door-1..3` exist (`public/available.json`), the loader draws its labelled placeholders. The street makes the same call (`src/scenes/street.ts:349`).

Fix: `decayId(spot.kind, n, id => !art.isPlaceholder(id))`. Once that is done, the owner's "carbon copy" complaint is accurate: windows have **one** picture (`decay-window`), doors **one** (`decay-door`), weeds four plus a dead shrub, and roof holes two (`ROOF_WEAR`), so all three cottages wear the same black roof splotch (`t1-d5` at 320,45, 730,45 and 1160,100). See "New art needed". Also, a weeds spot at (1150,370) in `src/world/meadow.ts` lies on the middle hive (1158,366) in `t0-d2`; move it.

## 2. Holes stay brown in a grey world, and they are all one shape

`drawHole` fills a flat `#4a3a2c` oval with `#6e5944` clods *after* the fade, so the holes never go grey. In `t1-last-morning` and `t2-last-morning` about 30 warm-brown ovals (88,290; 236,640; 1325,675 ...) are the only colour left besides the cart. They read as stickers on top of the scene, not as part of the ground. Every hole is the same 30x12 ellipse, at the same angle.

Fix (code, `src/render/meadow.ts`): colour each hole by `groundFadeAt(f.x, f.y, ...)` (draw it to a small canvas and use `drawSpriteFaded`), vary `HOLE_RX/RY` and the angle per `rng(f.id)`, and use `hole-${f.id % HOLES}` when that picture is not a placeholder. Today `drawHole` has no path to the reserved `hole-N` ids at all.

## 3. The trees: three styles and a visible seam

- **Day 1 to 2:** the trees are painted into the background (soft shading, dark-green edges, chunky pixels about 4 px). Sara's apple tree is already a sprite (`tree-apple-0`, `t0-d1` at 515,85): near-black outline, flat.
- **Day 3 on:** the painted trees are covered and `tree-meadow-1/2` are drawn instead (`drawBareTrees`). These are a different tree: a spreading oak with a pale orange trunk and a thick black outline. They are drawn from 611x677 sources at 150 high, a 4.5x reduction, so their pixel grain is far finer than the background's. The player sees the trees replaced, not losing their leaves.
- **The covers show.** Each cover is a flat rectangle of one sampled colour. Examples: `t2-d3`, a grey box at x 20-165, y 0-185 on green grass; `t1-d5`, a dark band at x 115-145, y 40-220 beside the yellow cottage; `t0-last-morning`, top right (1240-1376, 0-100).
- **Green shadows under grey trees.** `TREE_SHADOW` (`rgba(20,70,30,.35)`) is never faded: see `t2-last-morning` at 90,160, 485,170 and 1300,165.

Fix: repaint each meadow **without trees** (ground and shadow only), and make one tree sheet in the background's own painted style: three shapes, each in leaf, thinning and bare. Draw sprites from day 1 so only the leaves change. That deletes `covers`, `treeCover` and `treeLight` from all three maps. Until then, fade the shadow by `groundFadeAt`.

## 4. Tom does not play and Mary does not sit or knit

`POSTS` says "Tom, on the red doorstep with his fiddle" and "Mary, on the bench ... knitting booties". In fact (`t0-d1`, enlarged) Tom stands still with a 22 px fiddle icon hovering by his hand (322,212). Mary *stands* 14 px in front of the bench (her feet at y 254, the bench base at 240), with the yellow booties hovering beside her (655,210). In `t1-d2` she stands beside the bench, not on it. Lucy, "kneeling at her patch", also stands.

Fix: art (Tom: prompt 21 is already queued; Mary: new), then code:
- Use the existing `pose`/`poseStand` hook in `drawPerson`, cycling frames.
- Skip the treasure icon while posed, as `scenes/meadow.ts:261` already does for `JAR_OWNER`.
- Seat Mary at `bench.y + 1` so she sorts in front of `prop-bench`.
- Once the fiddle or booties are given, show the worn standing picture (Tom) or worn and seated with empty hands (Mary).

These two are the care the player later takes away; they must be seen doing it.

## 5. The grey spreads as an airbrushed blot

`drawFaded` masks with a smooth radial gradient (`PATCH_RADIUS` 200). On pixel art it reads as a soft smear with a green halo, e.g. `t1-d2` (0-760, 420-768) and `t0-d2` around the pond. Fix in `src/render/fade.ts`: snap the mask to 4 px cells with an ordered-dither edge, so the grey creeps in as pixels.

## 6. Scale and style consistency

- **Pixel grain varies about 4x.** Painted ground is about 4 px a pixel. Villagers are reduced 2.3x (237 to 102 px); `decay-window` 4.5x (187 to 36); `prop-bench` about 9.7x (465 to 48); the trees 4.5x. The bench and hives look smeared. New art should come at an integer multiple of its drawn size (2x), cut nearest-neighbour.
- **Outlines.** The villagers, seller and new sprites have near-black outlines; the painted cottages and trees have none. The tree sheet in item 3 should follow the background.
- **The seller is chibi** (about 3 heads tall, black outline) beside villagers about 5 heads tall. At `SELLER_H` 108 she is taller than Tom (about 102). Keep her style, but draw her at about 96 so the grown-ups stand over her.
- **People against cottages.** Adults are about 100 px against doors about 68 px (`t0-d1` blue door). That is acceptable for a cozy game; leave it.
- **Overlaps.** In `t2-d3` and `t2-d4`, Lucy and Peter stack at the yellow door (230,200), his head over her. Separate their `POSTS` in `src/world/meadow-c.ts`.

## Works well: keep

- The day-1 meadows: warm, legible, and different across the three towns.
- Unpicked flowers stay full colour in the grey (`t1-d5`, `t2-d5`): the strongest image in the game.
- The drained pond, the planked door and the path cracks.
- Sara's name shows once the poppy before it is picked (`t2-d5` 1068,620); John faces her tree (`t0-d1`).
- The growing gift heap; on the last morning only she and the cart keep colour; the leaving shot's waving, patched eight.

## New art needed

| Id / sheet | Contents | Frames | Drawn size | Match |
|---|---|---|---|---|
| `decay-window-1..6` (reserved) | windows boarded differently: one diagonal plank, crossed planks, shutters closed, a shutter hanging, sacking nailed on, cracked glass with a curtain drawn | 6 | 40x36 | cottage window frames in `meadow.jpg`; no black outline |
| `decay-door-1..3` (reserved) | a door ajar and sagging, a door with a plank across it, a door with a faded wreath | 3 | 50x60 | `decay-door` |
| `decay-grass-7..12` (reserved) | thistle, dock, dandelion clocks, bramble, nettle, a tuft of dry grass: different silhouettes and widths | 6 | 70x50 | `decay-grass-1..3` |
| `decay-litter-0..7` (reserved) | a cracked flowerpot, a fallen shutter, a dropped basket, an overturned bucket, a torn sack, scattered straw, a lost ribbon, a broken crate | 8 | 70x50 | villager outline and palette |
| `decay-roof-*` (new, 4 more) | patches of slipped tiles of different sizes and shapes, not black splotches | 4 | 90x60 | `decay-roof-2/5` |
| `hole-0..7` (reserved) | turned earth in different shapes, some with a snapped root or a clod rolled away | 8 | 34x16 | ground pixel grain |
| `meadow`, `meadow-b`, `meadow-c` (repaint) | the same three meadows with the trees taken out | 1 each | 1376x768 | themselves |
| meadow tree sheet (new) | three tree shapes, each in leaf / thinning / bare, the apple tree as a fourth (with fruit / last three apples / dead) | 12 | about 140x150 | the painted trees: soft shading, dark-green edge, 4 px pixels |
| `tom-fiddle` (queued, prompt 21) | bowing loop, healthy and worn | 4+4 | 41x102 | `villager-2` |
| `mary-knit` (new) | seated, side-on, needles moving; then seated with empty hands in her lap | 4+4, plus 1+1 | about 44x80, seat at `prop-bench` seat height | `villager-6`; `prop-bench` as an input image |
| `lucy-kneel` (optional) | kneeling at her patch, healthy and worn | 1+1 | about 40x70 | `villager-0` |
