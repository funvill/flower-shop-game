# The Flower Shop

A small browser game of five days: each morning the player picks six flowers from a village meadow, each afternoon eight grateful villagers, named people with their own lines (Revision 5), queue at her cart in a fixed order and two always go without, giving her small gifts and then their treasured things for the flowers (each held up large for a moment, Revision 8), the two who go without telling her a little of themselves (Revision 9), and the town loses colour and life overnight. After the book at the end the eight wave her cart out of the grey town; then she may move on to the next, where the same eight begin a fresh day one in a slightly different layout; the towns repeat for ever and the game never ends (Revision 6). Nothing within a town is ever restored. It is a static Vite + TypeScript site on a plain 2D canvas with DOM overlays and no runtime dependencies.

North star: **Make the player feel cared for while they slowly remove care from the world.**

Read `docs/00.design_pillars.md` and `docs/00.forbidden_features.md` before changing behaviour or text. `docs/00.game_design_document.md` says what the game is. Where they disagree, the owner's latest revision ("Revision 10") at the end of `docs/superpowers/specs/2026-12-05-flower-shop-rebuild-design.md` wins, and `src/story/script.ts` is the source of every villager's line.

## Rules

- Never add an on-screen number, score, counter, meter, hint, instruction or explanation. The only words in the game are the title, "Loading..." under the swaying book page while the game must wait to start (the page carries the poppy's plate with its names, as in the book), the welcome button "Open a flower shop", villagers' lines, a villager's name beside their head in the dialogue box, the name of a villager, a flower, a cat or a thing of the meadow (the frog, Sara's grave, Peter's hives, Sara's apple tree) beside the pointer while a mouse rests on them, the line under a gift while it is held up at the cart (its `note` in `GIFTS`), the name carved on Sara's grave stone, villagers' speech bubbles in the meadow and their goodbyes as she leaves (`FAREWELLS` in `src/story/script.ts`), the seller's apology lines and the little more she says to someone who goes without (their `more` in `src/story/script.ts`), flower names and botanical names in the book with the reason written under each plate, "There are no more flowers." alone in the dark before the book opens (Revision 9), the end button "Go to the next town", and the about panel's text (name, short description, a link to the project page on abluestar.com, the sound switch "Sound on" / "Sound off", version, credits); the version there is the only number on screen. The line before the book is not a card: it has no button and passes by itself. Placeholder art may carry a short label in development; in the released game a picture not made yet, with no interim, draws nothing.
- Villagers' words are edited only in `src/story/script.ts`; then run `npm run script`.
- Every number an owner would retune by feel (pacing, distances, speeds, volumes, counts) lives in `src/config.ts`; drawing geometry, colours, the motion of the code-drawn creatures and the recipes of synthesised sounds stay beside their code. Pure rules live in `src/state`, `src/world` and `src/story`, tested in `tests/`.
- Development-only URL parameters (`?reset`, `?town=N`, `?day=N`, `&phase=afternoon`, `&served=N`, `?debug`; see `readme.md`) must stay behind `import.meta.env.DEV`.
- Never use canvas `ctx.filter`. Never give a UI element a coloured bar down one side.
- Characters are people, never animals.
- Bump `SAVE_VERSION` in `src/config.ts` whenever the saved game's shape changes.
- Every push to the website raises the minor version in `package.json` (0.5.0, then 0.6.0) and adds a section to the top of `CHANGELOG.md`.
- The game is CC BY-NC 4.0 (`LICENSE`); the recorded sounds keep their own licences.

## Commands

- `npm run dev`: development server (Vite, port 5173).
- `npm test`: unit tests (Vitest). `npm run typecheck`: TypeScript.
- `npm run build`: build into `dist/` and copy it to `release/`.
- `npm run cut`: cut sprite sheets in `assets/generated/` into `public/art/` and write `public/available.json`.
- `npm run script`: rewrite the generated part of `docs/01.script.md` from `src/story/script.ts`.

## Art

Art is generated with the Antigravity (Gemini) CLI. `assets/generated/prompts.md` records how every image was made and holds the ready-to-run prompts for the images still to make, in a list the owner ranks; `readme.md` "Art" says what came back and what still stands in. The owner approves the look of anything new before it is built on.

## Commits

- Every agent commit is authored `SWS-Chipkin <sws-dev@chipkin.com>`, set on the command: `git -c user.name="SWS-Chipkin" -c user.email="sws-dev@chipkin.com" commit ...`. Never commit as a human contributor.
- End each commit message with a `Co-Authored-By: Claude <model> <noreply@anthropic.com>` trailer naming the model that did the work.
- Never push without being asked.
