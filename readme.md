# The Flower Shop

A small, quiet browser game. For five days a flower seller picks six flowers each morning from a village meadow and sells them from her cart each afternoon to eight grateful villagers, two of whom always go without. The flowers never grow back, and the town loses its colour, falls into disrepair and grows quiet. About ten minutes from start to finish; afterwards the seller may move on to the next town and begin again there.

The design is in `docs/00.game_design_document.md`, `docs/00.design_pillars.md` and `docs/00.forbidden_features.md`.

## Run

Needs Node (22 is what the Pages workflow uses).

```
npm install
npm run dev
```

Then open http://localhost:5173. A welcome screen over the still meadow shows the title and one button, "Open a flower shop". Click or tap to walk, click or tap a flower to pick it; arrow keys or WASD walk and Space picks or moves the conversation on. `M` mutes. A faint "i" in the top right corner opens the about panel (the game's name, what the project is, a sound switch reading "Sound on" or "Sound off" that `M` also turns and that is remembered between visits, the version from `package.json`, credits).

What the player sees, in Revision 5 of the design (`docs/superpowers/specs/2026-12-05-flower-shop-rebuild-design.md`; every villager's line is in `docs/01.script.md`): eight named villagers stand at their places in the meadow with their treasured things, talking in small speech bubbles on day one, fewer on day two; they step back from greyed ground and go indoors, and nobody is out on the last morning. Picked flowers fly to the top right and leave a hole of turned earth; three of them belong to someone (a grave, a window box, Lucy's patch, whose flower blooms on day three and can only be picked last). Each kind of flower has butterflies of its colour, which leave when the last of that kind is picked. On the street the eight queue in the script's order, each named beside their head in the dialogue box at the bottom; a served villager may give a gift, which stays on the cart, and from day three their treasured thing; when the cart is empty the seller looks concerned and apologises first, and a small sad face rises over each villager who goes without; the cottage windows light at dusk, fewer each evening. Cats play by day (`CATS` in `src/config.ts`) and the grass sways less as the town fades. The book carries the reason under each plate and ends on "There are no more flowers."; "Move to the next town?" plays the leaving shot (the eight wave the cart out of the grey town) and starts a new five days in the next town (`TOWNS` in `src/config.ts`; the second is the first mirrored, the third waits for its own meadow) with the earlier gifts in a heap by the cart. After the third town the cart returns to the first, grey and bare, the eight wave her in, and the game rests there.

Progress is saved in the browser's local storage after every pick and every sale; nothing within a town is ever restored. If the page is opened again after a town has ended, it replays the book and offers the next town; during the leaving shot it plays the shot again from the start; at the final rest it shows the same picture without the arrival.

### Development-only URL parameters

These work only under `npm run dev`. The built site ignores them completely (the code is removed from the build).

- `?reset`: forget the saved game and start fresh with the arrival.
- `?town=N` (counted from 0, up to `TOWNS` - 1): forget the saved game and start fresh in town N; with `?day=N` it picks the town for that game.
- `?day=N` (1 to 6): start on morning N, the earlier days already played with a fixed choice of flowers. `?day=6` is the held last morning before the ending.
- `?day=N&phase=afternoon`: the same, but the morning's flowers already picked and the cart open; add `&served=N` (0 to 8) to start part-way down the queue.
- `&played=N` (0 to `TOWNS` - 1), with `?day=N`: count N towns as already played, so the heap of earlier gifts shows by the cart and the game knows how many towns remain. `?town=2&day=5&phase=afternoon&played=2` is the last afternoon of the third town, which leads through the book and the leaving shot to the final rest.
- `?debug`: draw the hand-authored map data over the scene (in the meadow the walk bounds, solid ground, occluders and decay spots; on the street the decay spots and queue places).

`reset`, `town`, `day`, `phase`, `served` and `played` are applied once and then removed from the address, so a reload resumes the save; `debug` stays until you remove it.

## Test

```
npm test
npm run typecheck
```

## Changing the words

Every villager's line, the seller's apologies, the speech bubbles in the meadow and the reasons under the book's plates are in one file, `src/story/script.ts`.

1. Edit the words in `src/story/script.ts`.
2. Run `npm run script`. It rewrites the generated part of `docs/01.script.md` from that file.
3. Run `npm test`. It fails if a line is longer than sixty characters, or if `docs/01.script.md` was not rewritten.

## Build

```
npm run build
```

builds into `dist/` and copies it to `release/`. The output is plain static files with relative paths (`base: './'`), so it works from any static host, including a sub-folder. `npm run build:dist` builds `dist/` only.

## Publish (GitHub Pages)

`.github/workflows/pages.yml` runs on every push to `main` (and by hand from the Actions tab): it installs, runs the tests, builds `dist/` and deploys it to GitHub Pages. It does nothing until it is on `main`.

One-time steps for the owner, not done by the workflow:

1. In the repository on GitHub, open Settings, then Pages, and set Source to "GitHub Actions".
2. The repository is private. GitHub Pages for a private repository needs a paid plan (GitHub Pro, Team or Enterprise); on the free plan the repository must be made public first.
3. Merge or push to `main`; the first run publishes the site and shows its address on the workflow run.

## Add art

All art is generated with the Antigravity (Gemini) CLI; `assets/generated/prompts.md` records the exact command, the shared style line and the prompt for every image.

1. Run the image's prompt from `assets/generated/prompts.md`.
2. Save the JPG in `assets/generated/` under the file name given there.
3. If it is a new sheet, add it to the table in `scripts/cut-sprites.mjs`. A sheet that is not on magenta (the botanical plates) says `{ grid: [cols, rows], inset }` there and is sliced into equal cells instead.
4. Run `npm run cut`. It keys out the magenta and cuts each row into transparent PNGs in `public/art/` (or slices a grid sheet into cells), copies the backgrounds, and writes `public/available.json`, the list of art and sound the game loads.
5. Look at it in the game and have the owner approve the look before keeping it.

No source code changes are needed: the game picks up any art listed in `public/available.json`.

## Waiting on art

These still show as placeholders or interims. The prompts for all of them are under "To generate" in `assets/generated/prompts.md`, where the owner ranks them: there are twelve images and about six a week of quota, so two weeks at the least.

Placeholders (a labelled shape of the right size, drawn in code):

- `decay.jpg`: `decay-window`, `decay-door`, `decay-roof`, `decay-fence`, `decay-pond`, `decay-path`, `decay-grass`, the run-down overlays in the meadow and on the street.
- `cart.jpg`: `cart-travel`, `cart-closed`, `cart-open`, the flower cart in the meadow and on the street.
- `critters.jpg`: `butterfly-0`, `butterfly-1`, `cat-walk-0`, `cat-walk-1`, `cat-sit`, the butterflies and the cats.
- `treasures.jpg`: `gift-kite`, `gift-paintbox`, `gift-fiddle`, `gift-honey`, `gift-book`, `gift-watch`, `gift-knitting`, `gift-ribbon`, the eight treasured things, held beside each person in the meadow and the queue, on the cart once given, and pressed in the book.
- `gifts.jpg`: `gift-invitation`, `gift-sugar-rose`, `gift-apple`, `gift-mittens`, `gift-painting`, `gift-paper-flower`, `gift-candle`, `gift-seeds`, the eight small gifts on the cart, and `gift-heap`, the earlier towns' gifts heaped beside the cart.
- `props.jpg`: `prop-grave`, `prop-box`, `prop-patch-0`, `prop-patch-1`, Margaret's grave stone, Peter's mother's window box, and Lucy's patch seeded and then bare. The holes where flowers stood and the lit windows are drawn in code and need no art.

Interims (an existing image shown instead):

- `street.jpg`: `street` shows `stall` for now, so the old painted market stall shows behind the cart.
- `villagers-worn.jpg`: `villager-worn-0` to `villager-worn-7` show the matching `villager-N`, drawn a little paler.
- `seller-empty.jpg`: `seller-empty-front`, `-back`, `-left`, `-right` show the seller from `player.jpg`, whose basket is painted full; `seller-walk-<direction>-0` and `-1` show her standing sprite, so she has no walk frames yet.
- `plates.jpg`: `plate-0` to `plate-5`, the book's botanical plates, show the matching pixel flower `flower-N`, unsmoothed at a whole-number scale, on the plate layout.
- `seller-concerned.jpg`: `seller-concerned-front`, the seller once the cart is empty, shows `seller-empty-front` (so for now her ordinary front sprite), drawn a little lower.
- `meadow-c.jpg`: `meadow-c`, the third town's meadow, shows `meadow`, so the third town plays in the first town's meadow and map until its picture exists and its map is authored.

Sound:

- `public/audio/ambient.mp3` is a 45-second birdsong loop that thins out day by day, cut from a public-domain dawn chorus recording on Wikimedia Commons; `public/audio/ambient.txt` beside it records its source and licence. Nobody has yet listened to it in the game. Run `npm run cut` after replacing it so `public/available.json` lists it.
- The town's sound is in layers that live at places in the meadow and drop out as its life goes (`src/story/sound.ts`). The wind, the far-off bell, John's watch ticking and Peter's bees are made in code; nobody has yet listened to them in the game. Six layers wait on recordings and stay silent until their file is in `public/audio/` and listed in `public/available.json` (run `npm run cut`). Each must be public domain or CC0, approved by the owner before it is downloaded, and have a `.txt` beside it recording its source and licence, as `ambient.txt` does:
  - `fiddle.mp3`: Tom practising a simple tune on his fiddle, outdoors, with mistakes; at his doorstep until he gives the fiddle away.
  - `needles.mp3`: knitting needles clicking softly; Mary on her bench until she gives her knitting away.
  - `singing.mp3`: a small girl singing to herself, wordless or nearly; Lucy at her patch on days one to three.
  - `murmur.mp3`: two people talking quietly a little way off, no words to be made out; between each pair who talk that morning.
  - `water.mp3`: still water lapping gently at a pond's edge; by the pond.
  - `cat.mp3`: a cat now and then, a soft mew or a purr, somewhere behind the red cottage; while there are cats.
