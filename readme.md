# The Flower Shop

A small, quiet browser game. For five days a flower seller picks six flowers each morning from a village meadow and sells them from her cart each afternoon to eight grateful villagers, two of whom always go without. The flowers never grow back, and the town loses its colour, falls into disrepair and grows quiet. About ten minutes from start to finish; afterwards the seller may move on to the next town and begin again there.

The design is in `docs/00.game_design_document.md`, `docs/00.design_pillars.md` and `docs/00.forbidden_features.md`.

## Run

Needs Node 22.18 or later (`npm run script` runs TypeScript with Node's built-in type stripping, which older versions lack).

```
npm install
npm run dev
```

Then open http://localhost:5173. A welcome screen over the still meadow shows the title and one button, "Open a flower shop". Click or tap to walk, click or tap a flower to pick it; arrow keys or WASD walk and Space picks or moves the conversation on. `M` mutes. A faint "i" in the top right corner opens the about panel (the game's name, what the project is, a sound switch reading "Sound on" or "Sound off" that `M` also turns and that is remembered between visits, the version from `package.json`, credits).

What the player sees, in Revisions 5 to 10 of the design (`docs/superpowers/specs/2026-12-05-flower-shop-rebuild-design.md`; every villager's line is in `docs/01.script.md`): eight named villagers stand at their places in the meadow with their treasured things, talking in small speech bubbles on day one, fewer on day two; they step back from greyed ground and go indoors, and nobody is out on the last morning. Lucy tries to fly her kite at her post while she still has it (`KITE_*` in `src/config.ts`), and a few bees go between Peter's three hives and the flowers still standing near him (`BEES_MAX`, `BEES_NEAR`). Pressing one of the eight in the meadow has them say what they have to say that day; pressing the frog makes it croak and pressing a cat makes it meow. The other trees thin on day three and stand bare from day four, the street's with them (`TREE_STAGE`). Sara's apple tree stands in leaf and fruit, then bare with its last apples, then dead (`APPLE_TREE` in `src/config.ts`). Picked flowers fly to her cart and leave a hole of turned earth; three of them belong to someone (Sara's grave, Mary's window box, Lucy's patch, whose flower blooms on day three and can only be picked last). No two of a town's thirty flowers are alike (37 kinds, `src/content/names.ts`). Each colour of flower has a butterfly, which leaves when the last of that colour is picked. On the street the eight queue in the script's order, each named beside their head in the dialogue box at the bottom; a served villager may give a gift, which stays on the cart, and from day three their treasured thing; when the cart is empty the seller looks concerned and apologises first, and a small blue sad face rises over each villager who goes without. Cats play by day (`CATS` in `src/config.ts`) and the grass sways less as the town fades. "There are no more flowers." is shown alone in the dark, then the book, bright and sharp, four plates to a page, with the reason under each plate; then the leaving shot (the eight wave the cart, its gifts packed away, out of the grey town), and once the road is empty "Go to the next town" starts a fresh five days in the next town (`TOWNS` in `src/world/towns.ts`, one for each town map; the second is the first mirrored, the third waits for its own meadow), with the same eight and the same lines and nothing carried over. After the third town comes the first again, fresh; the towns repeat for ever and the game never ends.

Progress is saved in the browser's local storage after every pick and every sale; nothing within a town is ever restored. If the page is opened again after a town has ended, it replays the book, the leaving shot and then offers the next town; during the leaving shot it plays the shot again from the start.

### Development-only URL parameters

These work only under `npm run dev`. The built site ignores them completely (the code is removed from the build).

- `?reset`: forget the saved game and start fresh with the arrival.
- `?town=N` (counted from 0, up to `TOWNS` - 1): forget the saved game and start fresh in town N; with `?day=N` it picks the town for that game.
- `?day=N` (1 to 6): start on morning N, the earlier days already played with a fixed choice of flowers. `?day=6` is the held last morning before the ending.
- `?day=N&phase=afternoon`: the same, but the morning's flowers already picked and the cart open; add `&served=N` (0 to 8) to start part-way down the queue.
- `?debug`: draw the hand-authored map data over the scene (in the meadow the walk bounds, solid ground, occluders and decay spots; on the street the decay spots and queue places).
- `?day=6&phase=book`: the book at the end; `?day=6&phase=leaving`: the leaving shot.
- `?speed=N` (0.25 to 16): everything that moves in the scenes moves N times as fast (fades and the book keep their time).
- `?gallery`: every picture the game knows, grouped, at one height, each marked as its own, an interim (amber: another picture stands in) or a placeholder (red); every numbered set (walks, waves, the seller's steps, butterflies, decay variants) plays as a loop at the top.
- `?capture`: plays every scene worth reviewing (each town's five mornings, each afternoon as it opens and after six are served, the last morning, the leaving and the book) one after another and saves a picture of each to `review/shots/` (git-ignored), with `review/shots/art-used.json`: every picture the scenes drew, and every one in the manifest they never did. `?capture=t1-` captures only the scenes whose names start so. Keep the tab in front while it runs (a hidden tab is throttled), or run it headless: `msedge --headless=new --user-data-dir=<an empty folder> "http://localhost:5173/?capture"` (Chrome takes the same flags).

`reset`, `town`, `day`, `phase` and `served` are applied once and then removed from the address, so a reload resumes the save; `debug` and `speed` stay until you remove them.

### The dev panel

Under `npm run dev` a small "dev" tab sits at the bottom left (or press the backquote key). It shows where the game is (town, day, phase, how many are served and picked) and has a link for every town's mornings (`d1` to `d5`), afternoons (`pm`, and `pm6` with six served), last morning, book, leaving and arrival; reset; the debug overlay; the speed (1x to 8x); and the gallery and capture pages. Each link reloads the page with the parameters above. None of it is in the build.

## Test

```
npm test
npm run typecheck
```

## Changing things

- **The words**: `src/story/script.ts`, then `npm run script`; see "Changing the words" below.
- **A timing, distance, speed, volume or count**: `src/config.ts`, grouped by scene (the arrival, the meadow, the cart, the dark between scenes, the dialogue box, the book, the leaving shot, sound; Lucy's kite is `KITE_*` and the bees round Peter's hive `BEES_MAX` and `BEES_NEAR`). The fades of the dark, the buttons and the book are set from there too; `index.html` has no copy. Drawing geometry, colours, the motion of the butterflies, cats, bees and grass, and the recipes of the sounds made in code stay beside their code.
- **A placeholder swapped for art**: generate the sheet, save it in `assets/generated/`, run `npm run cut`; see "Add art" below. No code changes.
- **A recording added**: put the file in `public/audio/` under the name "Waiting on art" gives it, with a `.txt` beside it recording its source and licence, then run `npm run cut` so `public/available.json` lists it.
- **A town layout added**: its meadow picture in `assets/generated/` and in the backgrounds table of `scripts/cut-sprites.mjs`; its asset id in `src/art/manifest.ts`; its map (a `TownMap`, as `TOWN_A` in `src/world/meadow.ts`); and that map added to `TOWN_MAPS` in `src/world/towns.ts`. `TOWNS` follows, and `npm test` checks every town's map.

## Changing the words

Every villager's line, the seller's apologies and what she says after them, the speech bubbles in the meadow and the reasons under the book's plates are in one file, `src/story/script.ts`.

1. Edit the words in `src/story/script.ts`.
2. Run `npm run script`. It rewrites the generated part of `docs/01.script.md` from that file.
3. Run `npm test`. It fails if a line is longer than its place allows (130 characters at the cart, 100 in a meadow bubble, 40 for a reason under a plate), or if `docs/01.script.md` was not rewritten.

## Build

```
npm run build
```

builds into `dist/` and copies it to `release/`. The output is plain static files with relative paths (`base: './'`), so it works from any static host, including a sub-folder. `npm run build:dist` builds `dist/` only.

## Publish (GitHub Pages)

`.github/workflows/pages.yml` runs when a version tag (`0.4.0` or `v0.4.0`) is pushed (and by hand from the Actions tab, once the workflow is on `main`): it installs, runs the tests and the typecheck, builds `dist/` and deploys it to GitHub Pages. Pushing a branch publishes nothing. To publish a version, set it in `package.json` (`npm version 0.5.0 --no-git-tag-version`; the about panel shows it), commit, then tag that commit and push the tag.

One-time steps for the owner, not done by the workflow:

1. In the repository on GitHub, open Settings, then Pages, and set Source to "GitHub Actions".
2. The repository is public, which GitHub Pages needs on the free plan (a private repository needs GitHub Pro, Team or Enterprise).
3. In Settings, then Environments, then `github-pages`, add a deployment tag rule for `*.*.*`. GitHub otherwise lets only the default branch deploy, and refuses a tag.
4. Push a version tag, or re-run the failed run for one; the run shows the site's address.

## Add art

All art is generated with the Antigravity (Gemini) CLI; `assets/generated/prompts.md` records the exact command, the shared style line and the prompt for every image.

1. Run the image's prompt from `assets/generated/prompts.md`.
2. Save the JPG in `assets/generated/` under the file name given there.
3. If it is a new sheet, add it to the table in `scripts/cut-sprites.mjs`. A sheet that is not on magenta (the botanical plates) says `{ grid: [cols, rows], inset }` there and is sliced into equal cells instead.
4. Run `npm run cut`. It keys out the magenta and cuts each row into transparent PNGs in `public/art/` (or slices a grid sheet into cells), copies the backgrounds, and writes `public/available.json`, the list of art and sound the game loads.
5. Look at it in the game and have the owner approve the look before keeping it.

No source code changes are needed: the game picks up any art listed in `public/available.json`.

## Waiting on art

**Now asked for: the pack in `assets/pack/` (Review of 0.4.1).** One folder per picture with its README, prompts,
attachments and the game as it looks now; `00-style-reference/` says what everything must match and how big it is
drawn. Save what you accept in `assets/generated/` under the name its README gives and run `npm run cut`: every one
of them already has its place in the cutter and the game, and until it exists the game shows what it does now: its
interim if it has one, otherwise (in development only) a labelled box; the released game draws nothing there.

| Folder | Picture(s) | Until it exists |
|---|---|---|
| `01-tom-fiddle` | `tom-fiddle.png` | Tom stands with the fiddle beside him |
| `02-mary-bench` | `mary-knitting.png` | Mary stands in front of her bench |
| `03-meadow-trees` | `meadow-tree-states.png`, `apple-tree-states.png` (redone) | the trees in another style from day three |
| `04-street-trees` | `street-trees-leafy.png`, `-thin.png` (new), `-bare.png` (redone) | the street's trees in another style, no thinning |
| `05-villagers-at-the-cart` | `<name>-empty-hold.png`, `<name>-holding.png`, `villagers-worn.png` (redone) | the villagers change style at the cart |
| `06-seller-walk` | `seller-walk.png` | her standing picture between two near-alike steps |
| `07-lucy-seeds` | `seeds-closed.png` | the twist of seeds looks torn |
| `08-holes` | `holes.png` | holes drawn in code, varied in size and spill |
| `09-run-down` | `boarded-windows`, `boarded-doors`, `roof-more`, `weeds-more`, `litter` | the few there are, mirrored and taken in turn |

Copy it to another computer as `flower-shop-art-request-0.4.1.zip` at the repository root (git-ignored).

### Before

The twenty pictures the first pack asked for have come back and are in the game: their sources are the `.png` files in `assets/generated/`, and `npm run cut` cuts them into `public/art/`. A sheet that comes back already transparent has its faint haze cleared by the cutter (`ALPHA_CUT`); the street is zoomed a little so it lines up with the stall picture its positions were authored against; the book's plates are cut upright round each flower.

The fourth pack answered the list that stood here: roof holes and path cracks as overlays that suit any roof and path (`roof-damage`, `path-cracks`, six of each, taken in turn by the decay spots), a crisp healthy row and six crisp flowers (`villagers-healthy`, `flowers-six`), Anne redrawn in the others' proportions, the eight walking worn (`<name>-walk-worn`), and the frog on its lily pad (`frog-lily-pad`).

Also from that pack: each villager holding what they bring to the cart (`<name>-holding`, drawn while they queue on a day they give something), the black and white cat (`cat-tuxedo`, the second of the street's pair and the one that wanders the meadow), butterflies of six more colours (`butterflies-bright`, `butterflies-soft`, on the street), three more weeds and a dead shrub for run-down ground (`decay-mild`, `-weathered`, `-heavy`, `decay-garden`; its planter, flowerpots and wheelbarrow are not used), Sara's apple tree in three states (`apple-tree-states`, standing where the painted tree was, which is covered with grass), and Rose's easel and Mary's bench (`easel-bench-washing-line`, placed in every town's map).

The fifth and sixth packs: Rose's easel with a blank canvas (`easel-bench-washing-line-empty`, shown once she has given her paints away; its bare washing line is not used, since the line is gone) and each worn villager walking with their treasured thing in their hands (`<name>-carry-worn`, used as they walk up the queue on the day they give it).

Still to make:

- **The eight carrying, walking, healthy; and with their small gift.** Only the worn walk with the treasured thing exists, so anyone else who has brought something bobs up the queue on their holding picture.
- Everything from the review of 0.4.0 (`assets/generated/prompts.md`, 21 to 25) is in the pack above.

Stand-ins that remain: `decay-fence` is not drawn (the painted fence is covered with grass and nothing stands there; there is no washing line); the frog is drawn in code if its picture is missing. Her first painting (`player.jpg`, cut as `seller-front` and so on) and the stall picture (`stall.jpg`, which the street's positions were measured against) stay in `assets/generated/` as references; nothing in the game uses them any more.

Sound:

- `public/audio/ambient.mp3` is a 45-second birdsong loop that thins out day by day, cut from a public-domain dawn chorus recording on Wikimedia Commons; `public/audio/ambient.txt` beside it records its source and licence, and the three knocks on the microphone that were taken out of it (they came round every loop). Run `npm run cut` after replacing it so `public/available.json` lists it.
- The town's sound is in layers that live at places in the meadow and drop out as its life goes (`src/story/sound.ts`). The wind, the far-off bell, John's watch ticking are made in code; nobody has yet listened to them in the game. The frog's "rib-bit" (day one, at its lily pad) is made in code too, and it croaks as she walks up to it; Tom's fiddle likewise starts as she comes near (`SOUND_PROMPT_LEVEL`). Six layers wait on recordings; until a layer's file is in `public/audio/` and listed in `public/available.json` (run `npm run cut`) a stand-in made in code plays in its place (`src/audio/layers.ts`, levels in `STAND_IN_LEVEL` in `src/config.ts`), and nobody has yet listened to those either. Each must be public domain or CC0, approved by the owner before it is downloaded, and have a `.txt` beside it recording its source and licence, as `ambient.txt` does:
  - `fiddle.mp3`: in place since Revision 9: a solo violin playing a folk tune, cut into phrases with rests between (`public/audio/fiddle.txt`); at Tom's doorstep until he gives the fiddle away.
  - `needles.mp3`: knitting needles clicking softly; Mary on her bench until she gives her booties away.
  - `singing.mp3`: a small girl singing to herself, wordless or nearly; Lucy at her patch on days one to three.
  - `bees.mp3`: in place since Revision 9: a bumblebee among flowers (`public/audio/bees.txt`); by Peter's hive while any flower stands near it. Without the file a soft drone with a cartoon "bzz bzz" over it is made in code.
  - `water.mp3`: still water lapping gently at a pond's edge; by the pond.
  - `cat.mp3`: a cat now and then, a soft mew or a purr, somewhere behind the red cottage; while there are cats.
