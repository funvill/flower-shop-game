# The Flower Shop: rebuild design

Date: 2026-12-05. Status: approved by the owner on 2026-12-05 (revision 3, after three rounds of questions).

## Intent

Rebuild the flower shop game from scratch as a small, finished, playable
thing. The first attempt (January 2026) stopped after three hours with a
character walking on a tile map and never reached the part that matters.

The reason the game exists is one feeling, taken from
`docs/00.game_design_document.md`:

> Make the player feel cared for while they slowly remove care from the
> world.

A throwaway spike (`spike/index.html`) proved the loop delivers that
feeling. This design turns the spike into a real build. Where this
document and the spike disagree, this document wins; where this document
is silent, do what the spike does.

## What the player does

One session is about ten minutes and has five days. Every day has the
same three parts.

1. **Morning, the meadow.** The player walks a flower seller around a
   village meadow and picks six flowers. A picked flower is gone for
   good. The ground around it turns grey at once. By the next morning
   that part of the town has also fallen into disrepair.
2. **Afternoon, the cart.** Eight villagers queue at her flower cart. Each of
   the first six says one grateful line and takes a flower. The last two
   find there are none left; each says a gentle, unbothered line and
   leaves. There are always two more people
   than flowers.
3. **Evening.** The screen dims. The whole town comes back with less
   colour than before.

The game opens with the seller arriving: her cart rolls in along the
road, parks in an empty spot, and she sets up shop. The town starts out
visibly alive, with butterflies and a roaming cat, and loses that life as
the days pass.

There are thirty flowers in the world, so after day five there are none.
Then control is removed. The grey, run-down meadow is held on screen for
a few seconds with her standing at her cart, a title card reads "There
are no more flowers.",
and a book of pressed flowers opens and turns its own pages, ending on an
empty spread. The screen stays dark.

## Goals

- The full five-day loop and ending, playable start to finish in a
  browser, with keyboard, mouse and touch.
- Runs as a static website: `npm run build` produces a folder of plain
  files that works from any static host, including from a sub-folder.
- The look of the spike's final version: painted top-down village,
  human characters, cozy 16-bit farming-game pixel style.
- The colour drain is the star: strong, local where flowers were picked,
  and global overnight.
- Closing the spike's known gaps (see "Gaps to close").

## Non-goals

- No tile maps, no map editor, no isometric view.
- No game engine or runtime dependencies.
- No settings menu, save slots, achievements, or localisation.
- No second map, no extra days, no branching.
- No walk-in shop interior; the shop is the cart.
- Not using the downloaded asset packs (Sprout Lands, Little Garden).

## Anti-goals

These would make the game a failure even if it works. They come from
`docs/00.design_pillars.md` and `docs/00.forbidden_features.md`, which
remain in force.

- Any number, score, counter, currency, or progress meter on screen.
- Any text that explains the harm, or tells the player how to feel.
- Any way to regrow, replant, undo, or refuse.
- Any villager who is unkind, or who names cause and effect.
- Anything that rewards skill, speed, or cleverness.

One agreed exception to "no explanation": the end title card. It states
that the flowers are gone and does not say why.

## Constraints

- Static hosting only. No server, no accounts, no network calls at
  runtime.
- Art is generated with the Antigravity (Gemini) CLI on the owner's
  machine. It produces one 16:9 JPG of 1376x768 per request, with no
  transparency. Characters must be people, not animals.
- Non-commercial hobby project. One developer plus an AI agent.
- Git commits by the agent are authored as `SWS-Chipkin`, per the
  owner's global instructions.

## Approaches

Three ways of building it were considered.

- **A. Vite + TypeScript, plain 2D canvas (chosen).** Split the spike
  into modules and keep its drawing method. The approved look, including
  the local grey patches and the overnight fade, already works this way.
  With painted backgrounds there are no tile maps, which was the main
  thing an engine offered. Cost: animation, sound and scene switching
  are hand-written. Risk: the fade uses canvas filters, which older
  Safari lacks.
- **B. Vite + TypeScript + Phaser.** Ready-made loader, scenes, tweens
  and audio. But the fade and grey patches would have to be rebuilt as
  shader effects, which is the riskiest part of the game to redo. Worth
  it only if the game grew well beyond two scenes.
- **C. Keep growing the single spike file.** Rejected: already hard to
  change safely, and untestable.

The owner picked A on 2026-12-05.

## Decisions already made by the owner

- Five days, six flowers a day, eight in the queue, two go without.
- The game loop as in the spike.
- Stronger greying than the first spike had: immediate local patches
  plus a front-loaded overnight fade, reaching no colour at all by the
  end.
- The ending: title card, then a book whose pages visibly flip.
- Top-down "Harvest Moon" style look, generated art, human characters.
- Plain canvas, static website.
- **Disrepair, not only grey.** The morning after flowers are picked,
  those parts of the town look neglected: long grass, boarded-up
  windows, broken things. Places without joy are forgotten.
- **A town that feels alive.** Villagers at the stall are animated and
  lively. Butterflies in the background, a cat roaming the street.
- **A cart, not a fixed stall.** The shop is a mobile flower cart that
  comes into town.
- **The street decays too.** By day three or four the selling scene
  looks decrepit, buildings are boarded up, and the villagers start to
  look sickly.
- **Opening animation.** The cart arrives by road, parks in an empty
  spot, and sets up shop.

### Confirmed by the owner in review (2026-12-05)

- "Sickly" means tired, pale, thinner and slumped. No coughing, sores,
  collapse or visible pain. Warmth and smiles unchanged.
- The town's life drains too: butterflies thin out and are gone by day
  4, the cat is last seen on day 3, idle movement slows. Nobody remarks
  on it. Butterflies appear in both scenes; the cat only on the street.
- Meadow disrepair is local to where the player picked and appears the
  next morning. Street disrepair follows the day number.
- One stage of disrepair per spot: fine, then run-down.
- The thirty flowers are placed so every decay spot is within reach of
  at least one flower. The final meadow is entirely run down.
- Exactly six flowers must be picked each day. No picking fewer, no
  skipping. The player chooses which and where.
- After the sixth flower she walks back to the cart on her own.
- The seller and her cart never fade or decay.
- The same eight villagers come every day, in shuffled order, unnamed,
  with no storylines. All eight still come on day 5.
- Progress is saved in the browser; a reload never brings flowers back.
  After the ending, reopening only replays the card and the book.
- The arrival plays once, in full, with no skip. Days 2 to 5 start with
  her at the parked cart.
- A last held shot: after the final evening, the fully grey, run-down
  meadow with her at the cart, about six seconds, no control, then the
  title card and the book.
- The game is called "The Flower Shop".
- Touch: tap to walk, tap a flower to pick, tap to advance. No on-screen
  controls. No accessibility mode in this version; disrepair, wildlife
  and sound carry the message for players who miss the colour change.
- Dialogue: the agent drafts all 46 lines, the owner edits for voice.
- Sound: one CC0 birdsong loop, shown to the owner before download.
- Hosting: GitHub Pages, published by a GitHub Actions workflow on push
  to `main`. The repository `funvill/flower-shop-game` is private and
  Pages is not yet enabled; enabling it (and whether the repository
  stays private, which needs a paid plan) is the owner's step.
- Build order: the whole game first, playable end to end on
  placeholders plus the five existing images; real art swapped in after.
- The downloaded asset packs and the two older spike copies are
  deleted.
- Work happens on a new branch, committed as `SWS-Chipkin`, not pushed
  until the owner says so.

## Design (builder's proposals unless marked otherwise)

Sections below were written by the author and then reviewed by the
owner, who accepted them as they stand.

### Stack and layout

- Vite and TypeScript, strict mode. No runtime dependencies. Remove
  Phaser from `package.json`.
- Vite `base: './'` so the build works from a sub-folder.
- Keep the existing `npm run build` behaviour (Vite build, then copy
  `dist/` to `release/`).
- Vitest for unit tests of the pure logic.
- Suggested source layout:
  - `src/main.ts`: boot, asset loading, the frame loop.
  - `src/config.ts`: every tunable number (days, per-day count, queue
    length, fade curve, patch radius, speeds, timings).
  - `src/content/`: dialogue lines, flower names, villager list.
  - `src/state/`: game state and the day cycle as a small state machine
    with no drawing code in it.
  - `src/world/`: flower placement, collision, the fade calculation.
  - `src/scenes/`: meadow, stall, ending. Each has `update` and `draw`.
  - `src/ui/`: dialogue box, dusk overlay, title card, book (DOM, as in
    the spike).
  - `src/audio/`: sound.
- The old `src/game/`, `assets/maps/`, `assets/tilesets/` and the root
  `index.html` are replaced. The spike folder stays until the real build
  matches it, then is deleted.

### Screen

- Internal resolution 1376x768, the size of the generated images,
  letterboxed to fit the window. Canvas for the world; DOM elements for
  text, the dusk overlay, the title card and the book.

### The colour drain

- Global colour level = `1 - (picked / total) ^ 0.7`, recalculated each
  evening while the screen is dark. Applied to the background as
  saturation, with a small drop in brightness and contrast.
- Local: each picked flower greys a soft-edged circle of ground
  (radius about 200 px) over about 2.5 seconds, starting the moment it
  is picked.
- Villagers lose colour more slowly than the land. Flowers never lose
  colour. The seller never loses colour.
- **One drawing method for every browser.** Do not rely on canvas
  `filter`, which Safari has lacked. At load time, prepare a faded copy
  of each background and sprite sheet (grey, slightly darker, lower
  contrast). Draw the colour image, then the faded copy on top with
  opacity equal to how far the fade has gone, masked by the patches for
  local greying. Villagers use a lower opacity than the land. This
  replaces the spike's filter method and must be compared side by side
  with the spike on day one, three and five before it is accepted.

### Disrepair

- Each picked flower marks the area around it (the same circle that goes
  grey). The marks take effect overnight: the next morning, every decay
  spot inside a marked area shows its run-down state.
- Decay spots are hand-placed on the meadow: each cottage window and
  door (boards), each roof (missing tiles), the fence (broken rails),
  the pond (low and murky), the path (cracks, weeds), and open grass
  (long grass, weeds, bare patches). About 40 spots, so that by day five
  the whole meadow is run down.
- Each spot is a small overlay sprite drawn on top of the painted
  background, taken from one generated sheet of "decay props" (planks,
  boarded window, weeds, long grass tufts, cracks, fallen fence rail,
  cobweb, missing roof tiles). Overlays grey with the ground they sit
  on.
- This is the author's choice over generating a second, fully run-down
  painting of each scene and revealing it through a mask. A second
  painting would look better but needs the generator to redraw a scene
  with everything in exactly the same place, which is unproven, and it
  cannot be tuned spot by spot. If the image-edit route is proven later,
  it can replace the overlays without changing the game logic.
- The selling street decays by day, not by place: day 1 and 2 pristine;
  day 3 first signs (weeds, one boarded window); day 4 clearly
  decrepit; day 5 boarded up throughout. Same overlay method.
- Villagers have a second, "worn" sprite: paler, tired, thinner,
  shoulders down, still smiling. Days 1 and 2 nobody is worn; day 3 two
  of the eight; day 4 five; day 5 all. They stay as warm and grateful
  as ever. **Tone guard:** worn means tired and faded, never diseased,
  frightening, or in pain; no coughing, sores, or collapse. This keeps
  it inside pillar 1 ("could this moment exist in a genuinely wholesome
  game?").
- No villager ever mentions any of it.

### A living town

- Villagers in the queue idle like living people: breathing, small
  weight shifts, looking around, a blink, the occasional wave or bounce
  on their toes; children fidget more. Movement is done in code
  (squash, sway, hop, head-height bob) on the standing sprites, plus a
  blink frame if the art budget allows.
- The liveliness fades with the town: by day 4 the idles are slower and
  smaller, and worn villagers barely move.
- Ambient life: butterflies drifting over the meadow and the street; a
  cat that wanders the street, sits, and watches; leaves moving on the
  trees if cheap. Butterflies thin out each day and are gone by day 4.
  The cat is last seen on day 3. None of this is remarked on.
- Ambient life never loses colour while it is present; it simply stops
  appearing.

### The cart and the opening

- The shop is a hand-pulled flower cart with a striped awning, replacing
  the fixed stall in the selling scene.
- Opening, played once at the very start: the meadow is shown full of
  flowers; the seller pulls her cart in along the dirt path, stops at an
  empty spot near the path, unfolds the awning, and steps away. Control
  begins. About 12 seconds, no skip. It never replays; a reload on day 1
  starts with her at the cart.
- The cart stays parked in the meadow as a landmark. Picking the sixth
  flower sends her walking back to the cart, and the afternoon begins
  there: the selling scene is the same cart, seen close up, on the
  village street.
- The cart ages with the street: clean on days 1 and 2, a little worn
  by day 4, never broken (she looks after it).

### Art budget

The generator's image quota is small: it ran out after six images and
resets weekly (next reset about 2026-12-12). New art is therefore
planned as a short list of sheets, each packing many sprites into one
image, and the code is built first against the existing art with clear
swap-in points.

New images needed, in priority order:

1. Decay props sheet (magenta background).
2. Flower cart sheet: travelling, parked and closed, set up and open
   (magenta background).
3. Street background without a stall.
4. Worn villagers: an edit of `villagers.jpg`, same eight people, same
   poses.
5. Critters sheet: cat (walk, sit, two frames each) and butterflies
   (magenta background).
6. Seller sheet with an empty basket and two walk frames per direction.

That is one week's quota. Villager blink or walk frames come after, if
wanted.

**Placeholders (owner's decision, 2026-12-05).** Work continues without
the generator. Every image that does not exist yet gets a placeholder:
a simple labelled shape of the right size, drawn in code, good enough to
play and judge timing with. Each one has an entry in
`assets/generated/prompts.md` under "To generate", holding a full
description of what the final image must show and the ready-to-run
prompt, so that when the quota returns the images can be made in one
pass and dropped in by file name with no code changes.

### Art pipeline

- Source images are generated JPGs. The five that exist are in
  `assets/generated/`, and `assets/generated/prompts.md` records the
  exact command, the shared style line, and the prompt for each, so any
  image can be regenerated or extended in the same style.
- The agent runs the generator and makes the first judgement on whether
  a new image matches the existing ones. The owner approves the look of
  anything new before it is built on.
- Sprites are generated as a single row on flat magenta. A small Node
  script (`scripts/cut-sprites.mjs`, using a dev-only image library)
  keys out the magenta, splits the row, trims each sprite, and writes
  transparent PNGs into `public/art/`. The PNGs are committed, so the
  game does not depend on the generator to build.
- The spike does this cutting in the browser at load time; the real
  build does it once, ahead of time, so loading is fast and a sprite can
  be touched up by hand.

### Gaps to close

1. **Walk animation.** Two walk frames per direction for the seller
   (art budget item 6). Villagers walk with a coded bob. If generated
   walk frames do not stay consistent with the standing sprite, keep
   the bob and move on.
2. **Seller at her cart.** The street is a background without a stall;
   the cart is its own sprite. Draw order: street, seller, cart,
   flowers on the cart, villagers. She stands behind the cart's
   counter.
3. **Walking behind things.** Keep the painted meadow as one image. Add
   hand-authored occluders: outlined regions of the same image (tree
   tops, roofs) that are drawn again over the player when she stands
   above their base line. Open the top of the map so she can walk up to
   the cottage doors.
4. **Empty basket.** Regenerate the seller with an empty basket. The
   picked flowers shown on screen are the game's, not painted in.
5. **Sound.** Keep the synthesised mumble for speech and the chime for a
   sale. Add one quiet ambient outdoor loop (birdsong, breeze) that
   thins out as the town fades and is silent by day five. It must be a
   CC0 recording found by the agent, downloaded only with the owner's
   OK, with its origin recorded beside it. No music in the first
   version.
6. **Dialogue.** Expand to at least 36 gratitude lines (12 each for
   early, middle, late) and 10 "none left" lines (4 early, 4 middle, 2
   late), so no line repeats within a session. Drafted by the agent, edited by the owner. The
   late lines are where the tone is most at risk and get the closest
   read against the red-flag list in `docs/00.forbidden_features.md`.
7. **Dialogue box** must not cover the villagers.

### Things the spike did not have

- **Opening.** No title screen and no instructions. The first click or
  key press starts sound and the cart's arrival (see "The cart and the
  opening"). The game's name fades over the scene for a few seconds
  while the cart rolls in.
- **Teaching without text.** Click or tap anywhere to walk there; click
  or tap a flower to walk to it and pick it. Flowers sway and the cursor
  changes over them. Arrow keys and WASD also walk; Space picks. No
  on-screen hints.
- **Irreversibility across reloads.** Progress is saved in the browser
  (local storage) after every pick and every sale. Reloading the page
  resumes the same day with the same flowers gone. After the ending,
  the game stays ended: opening it again shows the dark screen, the
  "There are no more flowers." card, and the book turning its pages,
  with no control, exactly as the ending played. There is no walkable
  dead town and no in-game reset. A `?reset` URL parameter exists for
  development only.
- **The book each evening.** Not in the first version. The book appears
  only at the end.
- **Mute.** The M key toggles sound. No visible control.

### Browsers and devices

- Must work: current Chrome, Edge and Firefox on desktop, and landscape
  tablets by touch.
- Should work: Safari on Mac and iPad. The development machine is
  Windows, so Safari cannot be tested here; see the Safari check under
  "The colour drain".
- Not designed for: portrait phones. The game letterboxes and is
  playable but small.

### Testing

- Unit tests for: the fade curve, the day state machine (six picks ends
  the morning; queue of eight with six flowers serves six and turns away
  two; day five leads to the ending), flower placement (thirty flowers,
  deterministic, none on paths, water or blocked ground), and save and
  restore.
- A manual play-through checklist for everything visual, run in the
  browser on day one, day three, day five and the ending.
- A final pass against section 7 of `docs/00.forbidden_features.md`.

### Documents

- Update `docs/00.game_design_document.md` where it now disagrees with
  what was decided: top-down, not isometric; add "two always go without";
  add the title card.
- Replace `docs/00.system_prompt.md` with a short `CLAUDE.md` that points
  at the pillars and forbidden-features documents.
- Remove `docs/--.todo.md` and `docs/01.project-setup.md`, which describe
  the abandoned approach.

## Left to the builder

- Module boundaries and naming inside the suggested layout.
- Exact timings, easing, and positions, starting from the spike's.
- Which dev-only image library the cutting script uses.
- How occluder regions are authored and stored.
- How many unit tests beyond those listed.

## Out of scope for this build, possible later

- Music that thins out as the town fades.
- A glimpse of the book each evening.
- More maps or a longer game.
- A fully repainted run-down version of each scene, revealed through
  masks, if the generator proves able to redraw a scene in place.

## Revision 4: owner changes after the first playable build (2026-12-05)

The owner played the build and asked for the fourteen changes below.
Where one of them disagrees with an earlier section of this document or
with the pillars, this revision wins; it is the owner's decision.

### Rules this revision overrides

- **Words on screen.** In addition to the title, villagers' lines,
  flower names and the end card, the game may now show: the welcome
  button "Open a flower shop"; the seller's apology lines; the about
  panel's text, including a version number; and the end button "Move to
  the next town?". Still no scores, counters, meters, hints or
  instructions, and still nothing that explains the harm.
- **No title screen.** Replaced: there is now a welcome screen.
- **The game stays ended.** Replaced: after the book, the player may
  move to the next town, which starts a new five-day game in a different
  town. Within a town nothing is ever restored; there is still no way to
  bring flowers back.
- **Dialogue box at the top.** On the street it goes back to the bottom
  of the screen, below the villagers' feet.
- **One cat, last seen day three.** Replaced by the cat counts below.

### The fourteen changes

| # | Request | What is built | Needs new art? |
|---|---|---|---|
| 1 | Flowers must not overlap the seller | At the cart, the flowers on the shelf and the seller never overlap. In the meadow, no flower grows where it would overlap her standing beside the cart. | No |
| 2 | People walk around the map | Villagers stroll the meadow's paths and stop at doors and the pond. Fewer, slower and paler as days pass; none on the last morning. They never block her. | No (existing sprites, drawn small) |
| 3 | Butterflies avoid the damage | In the meadow, butterflies keep away from greyed ground and gather over what colour is left. | No |
| 4 | Seller apologises to the last two | When a villager's turn comes and the cart is empty, the seller speaks first with a short apology; then the villager answers kindly. Ten apology lines, two a day, none repeated. | No |
| 5 | Text at the bottom on the street | Dialogue box sits at the bottom of the street screen. | No |
| 6 | Two cats, then one, then none | Day 1: two cats playing with each other on the street. Days 2 and 3: one cat. Day 4 on: none. | Cat placeholder until critters sheet |
| 7 | Animate the grass on the street | Foreground grass sways gently; less as the town fades; still on day 5. | No |
| 8 | Sad face for those who go without | A small sad face rises over a villager's head when they hear there are none left, the mirror of the heart. | No (drawn in code) |
| 9 | Faint "i" button, about page | A faint "i" in the top right corner opens a small about panel: the game's name, a short description of the project, the version, credits. It never draws the eye. | No |
| 10 | Picked flowers fly to the top right | A picked flower flies to the top right, where the day's flowers gather. | No |
| 11 | Seller looks concerned when she runs out | From the moment the cart is empty she uses a concerned sprite and stands a little lower. | Yes: concerned seller (interim: her normal sprite, plus the coded droop) |
| 12 | Book flowers like plates from old nature books | Book pages are laid out as botanical plates on aged paper with fine frames and captions. | Yes: six detailed botanical illustrations (interim: the pixel flowers on the new page layout) |
| 13 | "Move to the next town?" | After the book, a button "Move to the next town?" starts a new game in the next of three towns; after the third it returns to the first. The cart arrives again. | Town 2 is the first town mirrored (no art). Town 3 needs a new meadow background (interim: plays in town 1's meadow). |
| 14 | Welcome screen | A welcome screen over the still meadow shows the title and one button, "Open a flower shop", which starts the game. | No |

### Interpretations made by the agent (owner may overrule)

- Cats by day: 2, 1, 1, 0, 0.
- Only the meadow differs by town. The street scene is the same in
  every town.
- A saved game from before this revision is not carried over.
- The about panel names the game, says in one or two plain sentences
  what the project is, shows the version, and credits the tools. It
  does not explain what the game means.
- Book captions keep the common flower name and add the botanical name
  in italics beneath it, as old plates do.
- Strolling villagers by day: 4, 4, 3, 2, 1, and none on the last
  morning.

### Art waiting list after this revision

In addition to the six sheets in "Art budget": (7) six botanical plates,
(8) the seller looking concerned, front view, (9) a second meadow
background for the third town. This is more than one week of image
quota; the owner ranks the list.

## Revision 5 (proposed, awaiting owner approval): deepening the point (2026-12-05)

The owner liked all seven ideas below, the gifts most of all. Nothing in
this section is built until the owner approves it. Items marked "agent's
call" are proposals the owner may overrule.

### Why

The game works by one inversion: warmth toward the player rises while
the world that warmth comes from drains. Each addition sharpens that
inversion without ever explaining it. No numbers, hints or explanations
are added.

### The seven additions

1. **The same eight people.** The eight villagers become fixed people,
   each with one reason for wanting flowers (a grave, a wedding, a sick
   sister, a child's first bouquet, and so on). Their reasons are heard
   only through their own lines; no names appear on screen. All eight
   queue every day. The order turns so that across five days every one
   of them goes without at least once, and two go without twice
   (agent's call). Each keeps their own lines, so the person served on
   day 1 is recognisably the person turned away on day 4.

2. **Gifts for the flowers.** A villager who receives a flower gives
   something in return. Gifts are personal and made or owned by the
   giver: a loaf, a jar of honey, a knitted scarf, a child's drawing, a
   carved bird. As the town fades the gifts grow more precious to the
   giver, not grander: on the last days a mother's shawl, a wedding
   ribbon, a child's only toy (agent's call). Each gift floats from the
   villager to the cart after the heart and stays there. The cart is
   visibly fuller each day, in the meadow as well as on the street, and
   the gifts travel with it to the next town. Nobody remarks on them.

3. **Coming back to the first town.** After the third town the cart
   returns to the first town, and it is exactly as she left it: grey,
   bare, no flowers. The villagers are still glad to see her. The card
   "There are no more flowers." is shown and the game rests there, with
   no further button (agent's call). This replaces Revision 4's "after
   the third it returns to the first" as a fresh game.

4. **Flowers that belong to someone.** In each town three of the thirty
   flowers grow somewhere that is plainly someone's: a window box, a
   grave, a child's patch by a door. They are picked like any other and
   nobody stops her. The owner of that flower is in the queue as usual
   and is as warm as ever; the box, grave or patch stays empty behind
   them for the rest of the game.

5. **Sound by subtraction.** The ambience is layered: birdsong, bees, a
   distant bell, children's voices, wind. One layer drops out each day
   until only wind is left on day five. Wind and bell are synthesised
   in code; birdsong, bees and children need recordings the owner
   approves before anything is downloaded.

6. **Lit windows at dusk.** The dusk fade holds for two seconds on the
   town with its windows lit warm. Fewer are lit each evening; one on
   the last. Drawn in code.

7. **The last of a kind.** Each of the six flower types has butterflies
   of its colour. When the last flower of a type is picked, those
   butterflies rise and leave together. This replaces the butterfly
   counts by day in the meadow. Tinted in code from the existing sprite.

### Open decisions for the owner

- **Fewer than six.** Decided by the owner (2026-12-05): keep six. She
  picks six every morning; the shop cannot open with fewer.
- **Who gives a gift.** Everyone served (six a day, thirty in a town),
  or only some. Thirty needs a large gift sheet; the agent's call is
  one gift per served villager, drawn from twelve gift pictures that
  repeat with variation.
- **The final return.** Whether the game should truly rest after the
  return to the first town, with no way on.

### What it needs

- Writing: about fifty-six lines (eight people, five thanks and two
  kind refusals each) replacing the pooled lines, for the owner's
  wording pass.
- Art: (10) a sheet of twelve gifts; (11) window box, grave and child's
  patch, full and empty. Placeholders with short labels until then.
- Sound: three recordings, each approved by the owner first.
- Saved games from before this revision are not carried over.

### Suggested order

Same eight people, then gifts, then the return to the first town; these
three are writing and rules, and each makes the next cut deeper. Then
lit windows and the last of a kind (code only). Owned flowers and sound
wait on art and recordings.

### Three more additions chosen by the owner (2026-12-05)

8. **The child's flower.** On day one a child is planting by her door
   in the meadow. When the seller comes near, the child speaks in a
   speech bubble about the flowers she has planted (owner's request;
   this is the first villager line heard in the meadow). She waters the
   patch each morning. It blooms on day three. It is one of the thirty
   flowers, so with six picked a day the player must take it by the end
   (agent's call: it cannot be picked before it blooms). The child is
   in the queue that afternoon, delighted. The child is one of the
   eight fixed people.

9. **The leaving shot.** When she moves to the next town the cart rolls
   out in full colour, heaped with gifts, and all eight villagers wave
   from the grey town. The seller and her cart never fade at any point
   in the game. This plays after "Move to the next town?" is pressed
   and before the new town appears.

10. **The book remembers who.** Under each plate, in small script, is
    the reason someone gave for wanting that flower ("for my mother",
    "for the wedding"), taken from the fixed people's reasons. The
    gifts received are shown pressed between the pages, so the book
    reads as a record of what was traded for what. No counts or totals.

Extra needs: a seedling, a sprout and a child kneeling or watering
(placeholder until art); villagers waving can reuse the standing
sprites with a coded arm-free bob until a wave frame exists.
