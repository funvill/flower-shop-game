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

## Revision 5: deepening the point (approved by the owner 2026-12-05)

See "Revision 6" below for what the owner changed on 2026-12-06;
where the two differ, Revision 6 wins.

Everything here was chosen or asked for by the owner in conversation on
2026-12-05, and the owner approved this revision and the draft script
for building. Items marked "agent's call" are still the owner's to
overrule. Where this revision disagrees with an earlier section, this
revision wins.

### Why

The game works by one inversion: warmth toward the player rises while
the world that warmth comes from drains. Each addition sharpens that
inversion without ever explaining it. Still no scores, counters,
meters, hints or explanations.

### Principles (from research into emotionally intense games and films)

- **Her own hands do it.** The weight comes from what the player is
  made to do, never from being told how to feel.
- **Take things away.** Fewer words, fewer sounds, fewer people, as the
  days pass.
- **Set up early, pay off late.** The loss can only be as large as what
  was first there. Day one is the fullest the game ever is, and is
  given time.
- **Closeness is what moves people.** A sudden act of care lands
  hardest. The villagers' care is warmest when the town is greyest.
- **The peak and the last beat are what is remembered.** The peak is
  the thirtieth flower. The last beat is the villagers waving.
- **Reward that feels wrong.** The music stays gentle to the end; it
  never turns sad.

### Decided by the owner

- She picks six every morning. The shop cannot open with fewer.
- The villagers have names, and common ones, so every player knows
  someone like them.
- The game ends on closeness, with no card as the last beat.
- All dialogue is curated. Every line said in the meadow and at the
  cart is written in advance for a named person on a given day; nothing
  is picked at random, and the queue order each day is fixed. Each
  person has a name, a backstory, someone the flowers are for, and a
  treasured thing whose giving-up is part of their story. The cast and
  full script are drafted in `docs/01.script.md` for the owner's
  wording pass, and that file is the source the game's lines are built
  from. Where it differs from the lists below (who goes without, when
  treasured things are given), the script wins.

### Rules this revision overrides

- **Words on screen.** Also allowed: each villager's name beside their
  head in the dialogue box; villagers' speech bubbles in the meadow;
  the reasons written under the book's plates.
- **The card.** "There are no more flowers." is no longer the last
  thing seen. See "How a town ends" below.
- **Butterfly counts by day** in the meadow are replaced by "the last
  of a kind".
- **Pooled villager lines** are replaced by each person's own lines.

### The people

1. **Eight named people.** The eight villagers become fixed people with
   common names (agent's call, to be matched to the sprites: John,
   Sally, Mary, Tom, Anne, Peter, Rose, and the child, Lucy). The name
   shows small beside the speaker's head in the dialogue box. Each has
   one reason for wanting flowers (a grave, a wedding, a sick sister, a
   first bouquet), heard only through their own lines. All eight queue
   every day. The order turns so that across five days every one of
   them goes without at least once, and two go without twice (agent's
   call).

2. **What makes each of them happy.** Each person has one treasured
   thing, and on days one and two they are seen enjoying it, in the
   meadow and in the queue: a fiddle played on a doorstep, a kite, a
   book read under a tree, knitting, a pipe, a ball, a straw hat, a
   music box (agent's call on the list).

3. **Happy little lives.** On day one the people in the meadow talk to
   each other in small speech bubbles about their lives: the fiddle
   tune, the kite, supper, the weather. They are short and need no
   reply from the player. Fewer on day two; none from day three.

4. **The child's flower.** On day one Lucy is planting by her door, and
   says in a speech bubble that she has planted flowers. She waters the
   patch each morning. One flower blooms on day three. It is one of the
   thirty and cannot be picked before it blooms (agent's call), so the
   player must take it by the end. Lucy is in the queue that afternoon,
   delighted.

5. **Flowers that belong to someone.** Three of the thirty grow in a
   window box, on a grave, and in Lucy's patch. They are picked like
   any other and nobody stops her. The place stays empty afterwards.

### The trade

6. **Gifts for the flowers.** A villager who receives a flower gives
   something in return; it floats to the cart after the heart and stays
   there. Each person gives two things in a town. First, on day one or
   two, one small gift with a purpose: an invitation to the wedding, an
   apple from the tree Sara planted, a paper flower the schoolchildren made.
   Then, from day three, their treasured thing: the fiddle, the kite,
   the book. Other times they are served they give nothing. Nobody
   remarks on it.

7. **What they lost.** After giving it, that person is never seen with
   their treasured thing again. The doorstep is silent, the child
   stands without her kite. They are as warm to the seller as ever.

8. **The cart fills.** The gifts stay on the cart, in the meadow as
   well as on the street, and travel with it to the next town. The
   seller and her cart never fade at any point in the game.

9. **Fewer words.** Villagers' lines get fewer and shorter as the days
   pass. On day five a person served gives a nod and their gift, and a
   person turned away says a word or two at most.

### The world

10. **A hole where each flower was.** Picking leaves a small patch of
    bare, turned earth where the flower stood. It never fills in.
    Drawn in code.

11. **The grey is avoided.** People, cats and butterflies will not
    enter greyed ground; they skirt it as if it were harmful, and stop
    at its edge. As the grey spreads there is less room to walk, until
    on the last morning nobody is out. The seller herself can walk
    anywhere (agent's call: she must reach every flower, and she is
    the one thing the grey does not touch).

12. **The last of a kind.** Each of the six flower types has
    butterflies of its colour. When the last flower of a type is
    picked, those butterflies rise and leave together. Tinted in code.

13. **A town made of sound** (owner's request). The soundtrack is
    layers, each tied to a place or a person, mixed by where the
    seller stands:
    - **Everywhere:** birdsong (the dawn chorus loop already in the
      game), and wind underneath.
    - **By a person:** Tom's bad fiddle from his doorstep; Mary's
      needles and humming; Lucy singing to her seedlings; a murmur of
      talk where two people stand together; John's watch ticking, very
      close.
    - **By a place:** bees near the flowers and Peter's hives; water
      at the pond; a cat somewhere behind the cottages; a distant bell.
    Each layer is loudest at its source and fades with distance, so
    walking the meadow changes what is heard. On day one everything
    sounds at once and the town is loud with life. A layer stops for
    good when its cause is gone: the fiddle the morning after Tom gives
    it up, the needles after Mary's scarf, the bees when the flowers
    near them are picked, talk when nobody is out, the cat with the
    cats, birdsong thinning each day. On the fifth morning only wind
    is left. The tune of the game itself stays gentle throughout.
    Nothing is announced; sounds are simply missing.
    *Needs:* wind, bell, ticking and bees can be synthesised in code.
    Fiddle, murmur of voices, humming, a cat and water need recordings,
    each public domain or CC0 and approved by the owner before any
    download. Until a recording exists its layer is silent.

14. **Lit windows at dusk.** The dusk fade holds for two seconds on the
    town with its windows lit warm. Fewer each evening; one on the
    last. Drawn in code.

15. **Day one is given time.** Day one carries everything at once: both
    cats, every sound, all eight with their treasured things, the
    speech bubbles, Lucy planting. Nothing hurries the player through
    it.

### How a town ends (agent's call on the order)

- **The thirtieth flower.** On the fifth morning, when one flower is
  left, everything stops: nobody is out, no sound but wind. She walks
  to it and takes it. This is the peak.
- The last afternoon plays as usual.
- **The book** follows. Under each plate, in small script, is the
  reason someone gave for wanting that flower ("for my mother", "for
  the wedding"), with the gifts shown pressed between the pages. No
  counts or totals. The line "There are no more flowers." closes the
  book, as its last page, not as a separate card.
- "Move to the next town?"
- **The leaving shot.** The cart rolls out in full colour, heaped with
  gifts, and all eight wave from the grey town. This is the last thing
  seen of each town.

### How the game ends

After the third town the cart returns to the first, and it is exactly
as she left it: grey, bare, holes where the flowers were. The eight
come out and wave her in, as glad as ever. The game rests on that
picture, with no card and no button (agent's call).

### Open decisions for the owner

- **Where "There are no more flowers." goes.** Decided by the owner
  (2026-12-05): the book's last page. It is no longer a separate card.
- **Whether the seller may enter the grey.** Proposed: yes.
- **The eight names, reasons and treasured things**, once written out
  in the plan, for the owner's wording pass.

### What it needs

- Writing: each person's lines by day (shrinking to almost nothing by
  day five), their reason, the day-one speech bubbles, and Lucy's
  line. For the owner's wording pass.
- Art, added to the waiting list: (10) eight treasured things and eight
  small gifts; (11) window box, grave and child's patch,
  the patch seeded and then bare (corrected after the build: there is
  no sprout stage); later, sprites of each
  person using their treasured thing. Placeholders with short labels
  until then; the treasured thing can be drawn beside the standing
  sprite in the meantime.
- Sound: six recordings (corrected after the build, which has six
  recorded layers: fiddle, needles, singing, murmur, water, cat; see
  `readme.md`), each approved by the owner first.
- Saved games from before this revision are not carried over.

### Suggested order

1. Names, fixed people and their own lines, with fewer words by day.
2. Treasured things, gifts, the filling cart, and what they lost.
3. How a town ends, the leaving shot, the book's reasons, and the
   return to the first town.
4. Holes, avoiding the grey, the last of a kind, lit windows, day-one
   speech bubbles (code only).
5. The child's flower and owned flowers; sound layers (these wait on
   art and recordings, and run on placeholders until then).

## Revision 6: the owner's changes of 2026-12-06

Decided by the owner on 2026-12-06. Where this revision differs from
Revision 5 or from any earlier section, this revision wins.

### Decided by the owner

- **Two gifts each.** Each person gives her exactly two things in a
  town: first one small gift with a purpose, on day one or two, then
  their treasured thing. The eight small gifts (`GIFTS` in
  `src/story/script.ts`): Tom's hand-written invitation to the
  wedding; a sugar rose off one of Sally's practice cakes; an
  apple from the tree Sara planted, from John; mittens Mary
  knitted before she started on the booties; Rose's small painting of the
  cart; a paper flower Anne's schoolchildren made; a beeswax
  candle from Peter's hives; a twist of Lucy's flower seeds.
- **The dialogue.** Every line is in a North American voice, and each
  carries why the flower matters to that person or why they give up
  their gift. Days four and five stay short, and on day five three
  people only nod. The wording is edited in one place,
  `src/story/script.ts`; `npm run script` writes the per-day part of
  `docs/01.script.md` from it.
- **Sound switch.** The about panel has a sound switch reading "Sound
  on" or "Sound off".
- **The next town is only a way to keep going.** It is the same eight
  people with the same lines, in a slightly different layout, starting
  a fresh day one each time. Nothing is carried over, and there is no
  heap of old gifts. After the last layout comes the first again,
  fresh. The game never ends; there is no final rest. The leaving shot,
  with all eight waving, is the last picture of every town.
- **The end button** reads "Move on to the next town".

- **Later again:** Peter keeps three hives in a row (`hives` on each
  town map) and says "A few hives" and "The last jar." The eight wave
  the cart off with their waving pictures (pack v7), and its gifts are
  packed away as it leaves. The book shows four plates to a page, two
  by two. The face over someone who goes without is blue. The cottage
  windows no longer light at dusk. A villager taking a flower will
  stand with empty hands held out once that picture is made
  (`assets/generated/prompts.md`, 17b); the flower is gone from them as
  soon as they turn to walk off.

- **Pack v8 and after:** no two flowers in a meadow are alike (37
  kinds; a butterfly for each colour). A villager takes a flower in
  cupped hands. The cart is seen from the way it rolls, wheels turning.
  The meadow's trees thin on day three and are bare from day four, and
  the street's trees, now sprites over a treeless painting, are bare
  with them. The wave moves only the hand. The book's pages are the
  colour of the plates' paper, with names and reason on white tape.

### What this revision overrides

- Revision 4, "Words on screen" and change 13: the end button's words
  are now "Move on to the next town", not "Move to the next town?".
- Revision 5, "Decided by the owner": the game does not end; each town
  ends on the villagers waving, with no card as its last beat. The
  source of the lines is `src/story/script.ts`, not
  `docs/01.script.md`.
- Revision 5, item 8: the gifts ride out on the cart in the leaving
  shot but do not travel to the next town.
- Revision 5, item 9: on day five three people only nod; the others
  served still speak a short line (`src/story/script.ts`).
- Revision 5, "How a town ends": the button's words, as above.
- Revision 5, "How the game ends": replaced. There is no return to a
  grey first town and no final rest.
- Revision 5, "Suggested order", item 3: there is no return to the
  first town as an ending.

## Revision 7: the owner's changes of 2026-12-06 (stories)

Decided by the owner on 2026-12-06, later the same day as Revision 6.
Where this revision differs from Revision 5, Revision 6 or any earlier
section, this revision wins. Every word is in `src/story/script.ts`;
this section says who the eight are now and what code came with them.

### Decided by the owner: the eight stories

- **Tom and Sally** marry on day five. Tom is learning his late
  father's fiddle; he gives it up on day three. On day five he hands
  his flower to Sally in the queue.
- **Mary** is Sally's mother. She knits baby booties for a baby nobody
  is told about (Sally is expecting; the game never says so). Her
  small gift is the mittens she knitted before the booties, and her
  treasured thing is the booties, one finished, the needles still in
  the other. The window box in the meadow is hers.
- **Peter**, the beekeeper, is Tom's brother and his best man. His last
  jar of honey was meant for the wedding cake. He sets flowers by the
  hives so the bees need not fly so far.
- **John** is a widower; his wife is Sara (a short name, so that it fits
  on the grave stone). They were married in this meadow fifty summers
  ago, and he promised her she would never be without flowers. On day
  two, in the meadow, he tells Tom "Bring her flowers even when
  there's no reason", which Tom acts on when he gives Sally his flower
  on day five. The apple is from the tree Sara planted; the watch is
  the one she gave him on their wedding day.
- **Anne** is the schoolteacher. Lucy is one of her pupils, not her
  daughter. She has pressed and named every flower of the town in one
  book over twenty years. That book is her treasured thing, and it is
  the book the player reads at the end. The paper flower is made by
  the schoolchildren.
- **Rose** is a painter who moved here for the light and has sold
  almost nothing. She gives up her paint set on day three, and on day
  four says she will move back to the city.
- **Lucy** grows her own flower for her mom, who is sad. Her mother
  gave her the kite. On day five she finds her flower gone ("Somebody
  took my flower") and trades the kite.
- The gift id `knitting` is now `booties` (`gift-booties`).

### Decided by the owner: three additions in code

- **Longer lines.** A line at the cart or an apology may run to 130
  characters (three rows in the dialogue box), a speech bubble in the
  meadow to 100 (`BUBBLE_WRAP` is 28 characters a row), a reason under
  a plate to 40. Nobody is in two conversations in the meadow at once
  (`src/life/people.ts`). The blame check in `tests/story.test.ts` no
  longer catches a plain "you should" (Peter's "You should have it."),
  only "you should have left", "known" or "stopped", and "you
  shouldn't".
- **Peter's bee hive.** A hive, `prop-hive`, 44x50, stands beside Peter
  in every town (its base centre is `TownMap.hive`, placed in
  `src/world/meadow.ts`; solid underfoot), a labelled placeholder
  until its picture is made. A few bees, drawn in code
  (`src/life/bees.ts`, `BEES_MAX` in `src/config.ts`), go between it
  and the flowers still standing within `BEES_NEAR` of Peter, by the
  same rule as the bees' hum (`beeFlowers` in `src/story/sound.ts`), so
  they are gone when the hum is.
- **Lucy's kite.** While she stands at her post with her kite she tries
  to fly it (`src/life/kite.ts`, pure and tested; `KITE_*` in
  `src/config.ts`): it goes up on its string, hangs, flutters down to
  the grass, and she gathers it up. It is drawn with the existing
  `gift-kite` picture; no new art.
- **The words on screen** gain one: the name SARA carved on the grave
  stone, in its picture.

### What this revision overrides

- Revision 5, the cast: Margaret (John's wife is Sara), Beth (there is
  no sister), Mary's unmet grandchild (the baby is Sally's, and untold),
  Anne as Lucy's mother (she teaches Lucy), "Anne's book of stories"
  (a book of pressed, named flowers), Rose as the schoolteacher (she
  paints), and the window box being Peter's mother's (it is Mary's).
  Revision 5 also made the grave stone carry no lettering; it now
  carries SARA.
- Revision 6, the small gifts: the apple is from the tree Sara planted,
  the paper flower is made by the schoolchildren, not by Beth.
- Revision 5 and 6, the length of a line: sixty characters is no longer
  the limit; see above.


## Revision 8: the owner's changes of 2026-12-06 (the town alive)

Asked for by the owner in one list; where it disagrees with anything
above, this wins. The agent's own calls are marked.

### Decided by the owner

- **Names beside the pointer.** While a mouse or pen rests on one of the
  eight (in the meadow or the queue) or on a flower still standing, its
  name shows in a small tag beside the pointer (`src/ui/nametag.ts`). A
  finger shows none.
- **Lucy's flower is its own kind.** A seventh kind, `flower-6`, "Lucy's
  sunflower" (`LUCY_TYPE` in `src/config.ts`; the name is the agent's
  call), of which there is only ever one. Until it has a picture it is
  the daisy recoloured as the art loads (`src/art/loader.ts`).
- **On the last day her flower may be picked in any order**, and the
  cart is sorted so that she gets it back: `saleOrder` in
  `src/story/story.ts` keeps it for her place in the queue, at the cart
  and in the book alike. `SAVE_VERSION` is 5.
- **Everyone who is given a flower says something.** No served turn is a
  bare nod. Day five's queue is now Peter, Anne, Mary, Rose, Tom (who
  hands his to Sally), Lucy; Sally and John go without. Lucy is the
  last one served, so the last flower to leave the cart is the one she
  grew. The order and the three new lines (Anne, Mary, Rose) are the
  agent's drafts for the owner to edit in `src/story/script.ts`.
- **Gifts are shown.** A gift leaves the giver's hand, is held up large
  over the cart on a cream card for `GIFT_SHOW_HOLD` seconds with its
  line underneath (the gift's `note` in `GIFTS`, as a sentence), then
  goes down to its place on the cart. A press lets it go sooner.
- **Talk in turn.** One exchange shows at a time across the whole town,
  the one that has waited longest next, `TALK_PAUSE` apart
  (`src/life/people.ts`). A line said only near her is said the moment
  she comes close and cuts short whatever was showing, which is said
  again later (agent's call). A bubble is slid sideways off anyone else
  it would cover (`bubbleBox` in `src/ui/bubble.ts`).
- **Some of them stroll.** Anne, John and Sally (`STROLLERS` in
  `src/story/script.ts`; who is the agent's call) wander a little way
  from their place and back (`STROLL_*` in `src/config.ts`), never onto
  grey ground and never while a talk wants them. Lucy, Rose, Tom, Mary
  and Peter are busy where they stand.
- **An apple tree.** The tree between the red and blue cottages bears
  apples (`TownMap.appleTree`, drawn in code into the ground): the tree
  Sara planted, that John's apple comes from.
- **A frog on day one.** It sits on a lily pad on the pond
  (`TownMap.frog`, `src/life/frog.ts`) and croaks, on the first day
  only (`frogOut`, `FROG_DAYS`).
- **The grave stone is seen.** It stands up and to the left of its
  flower (`GRAVE_STONE` in `src/render/meadow.ts`); the flower's own
  place is unchanged.
- **The fence is gone.** In its place stands a washing line with the
  day's washing on it (agent's call; `src/life/washing.ts`), bare once
  the ground under it has run down. The painted fence is covered with
  grass copied from beside it until the meadow is repainted. The map
  still calls the spot `fence`.
- **More sound.** The six layers that wait on recordings have stand-ins
  made in code (`src/audio/layers.ts`), and the frog croaks. None of it
  has been listened to.
- **Anne looks younger, a schoolteacher.** Art only: a prompt is
  recorded; her picture is unchanged until the owner makes it.

### What this revision overrides

- Revision 5: Lucy's flower could be picked only once every other
  flower was gone, and was an ordinary kind; a turn could be a nod with
  no words for someone given a flower.
- Revision 7: day five's order at the cart.
- The words on screen gain two: a name beside the pointer, and the line
  under a gift held up at the cart.

## Revision 9: the owner's changes of 2026-12-06 (more said, more heard)

The owner played Revision 8 and asked for seven things. Where this
revision and an earlier one disagree, this one wins.

### Decided by the owner

- **More is said when the flowers run out.** After the seller's apology
  and the answer, she says a little more to the one going without, and
  they tell her something of themselves (`more` on a `Turn` in
  `src/story/script.ts`; the wait before it is `TURN_MORE_BEAT`). All
  eight are told this way at least once in a town. John, the last of
  all on day five, is left to go (agent's call). Every one of these
  lines is the agent's draft for the owner to edit.
- **The line comes before the book.** "There are no more flowers." is
  shown alone in the dark, fading in and out by itself
  (`END_LINE_MS`, `END_LINE_FADE_MS`), and then the book opens. The
  book no longer carries the line; it closes on its empty spread
  (agent's reading: the line is shown once, not twice).
- **Tom is heard practising.** The fiddle's stand-in is louder and
  brighter, he fumbles a note, stops and tries that bit again, keeps at
  one tune (`FIDDLE_AGAIN`), and rests less between tries.
- **The frog says "rib-bit" as she walks up to it.** The croak lives at
  the frog, not the pond's middle, is louder, and the first comes as
  she nears it (`SOUND_PROMPT_LEVEL`, `SOUND_PROMPT_GAP`); the fiddle
  starts the same way.
- **The bees buzz as a cartoon's do.** A "bzz bzz" every moment or two
  over a softer drone.
- **The far-off talk is more like talk.** Two vowel bands that slide as
  a mouth does, questions that end going up, a laugh now and then.
- **The click in the birdsong.** The loop's join was measured clean;
  the click was three knocks on the microphone inside the recording,
  coming round every loop. They are turned down in the file
  (`public/audio/ambient.txt`). No new recording was fetched.

None of the sound has been listened to by the agent, which cannot hear.

### What this revision overrides

- Revision 5: the line was the book's last page.
- The words on screen gain what the seller says after her apology.

### Changed after the owner listened (2026-12-06)

- **The far-off talk is gone.** The `murmur` layer is removed, in code
  and as a recording to make.
- **The fiddle is half as loud**, and sounded too electronic: it and
  the bees are to play from recordings (`fiddle.mp3`, `bees.mp3` in
  `public/audio/`), each approved by the owner before it is fetched.
  The bees are now one of the six layers that play from a file, with
  the code-made buzz as their stand-in.
- **The birdsong loop stays as it is.**

## Revision 10: the owner's changes of 2026-12-06 (after playing it)

- **The book is bright.** Its plates are sharp and in full colour, each
  a little askew; none is faded, blurred or lost. It closes on the last
  spread that has a flower on it: there is no empty spread.
- **The button comes after the cart has gone.** The book closes, the
  leaving shot plays, and once the road is empty "Move on to the next
  town" appears over the grey town.
- **The button reads "Go to the next town"** (it was "Move on to the next
  town").
- **Pressing things in the meadow.** One of the eight says what they
  have to say that day (nothing, if they have no line); the frog croaks;
  a cat meows, in the meadow and on the street.
- **Sara's apple tree changes.** The painted tree is covered and a tree
  of three pictures stands there: in leaf and fruit, bare with its last
  three apples, dead (`APPLE_TREE` in `src/config.ts`).
- **Gone:** the washing line (nothing stands where the fence was), the
  drifting cloud shadows, and the potted plants, planter and wheelbarrow
  among the run-down ground.
- **The meadow's people walk** with their own walking pictures; picked
  flowers fly to her cart; the easel and the bench stand by Rose and
  Mary; Peter's jar stands on the grass by his hive.
- **At the cart:** the gifts heap on the ground beside it and the queue
  walks in front of the heap; a villager carries only the thing they
  give that day; a flower handed over is held smaller.
- **Words:** the lines changed this day are in `src/story/script.ts`.

- **Later the same day:** at the cart the gift is given first and then
  the flower goes from the shelf to the middle of their hands; whoever
  passes a flower on walks in front of the queue but behind the one it
  is for; boarded windows stay behind the street's trees; the face over
  someone who goes without is a small sad face with a tear; worn
  villagers walk up with their treasured thing in their hands. In the
  meadow the other trees stand bare from day four (`TREE_STAGE`), and
  Rose's easel is blank once her paints are given. In the leaving shot
  the cart jolts, rocks and raises dust, and the eight no longer sway:
  they wait on waving pictures (`assets/generated/prompts.md`, 17).

- **Review of 0.4.0:** she pushes the cart in and out from its handle end
  (`pusherAt`) and walks round to its side once it stops; on the last
  morning she looks one way and the other before the dark
  (`LAST_MORNING_LOOKS`); her walk steps (her standing picture between
  her two strides). Anne's book is not shown in the meadow. Mary and
  her bench stand well apart from John. The meadow cat keeps out of the
  grey as the bees and butterflies do. Whoever has given their treasured
  thing away looks worn from the next day. Everyone out in the meadow has
  a line, on days two to four. Still to make: `assets/generated/prompts.md`,
  21 to 25.

### What this revision overrides

- Revisions 5 and 9: the book's faded plates and its empty last spread.
- Revision 5: the button before the leaving shot.
- Revision 8: the washing line.
- Revision 5: six kinds of flower, with butterflies for each kind.
- Revision 5: the cottage windows lighting at dusk, and the cart leaving heaped with gifts.

### Changed since (2026-12-07)

Tom gives his dad's fiddle on day four; on day three he comes with
nothing, because he cannot part with it yet. Sally gives her mother's
ribbon on day three, and on day four, behind him in the queue, asks
whether that is Tom's fiddle on the cart. John stands at Sara's grave
most mornings. A villager looks worn only from the moment they give
their treasured thing, not from the next day. At the cart a served
villager's thanks are a few pink petals rising from their hands, and
over someone who goes without a large blue tear drop shows and slides
down as it fades, in place of the small sad face (owner's call). The
seller stands in front of her cart, between it and the head of the
queue. The book's last page is a photo of the eight gathered before
the cottage by the pond, waving, in the town as it was before she
came (`src/render/photo.ts`). Names show beside the pointer for the
two cats (Marmalade and Pepper) and for the things of the meadow: the
frog, Sara's grave, Peter's hives and Sara's apple tree
(`src/content/names.ts`). While the pictures load a single flower
shows, with no words (`#loading` in `index.html`). John is drawn from a
Black John set (`john-black*.png`; see `readme.md`).
