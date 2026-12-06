# The Flower Shop

A small browser game of five days: each morning the player picks six flowers from a village meadow, each afternoon eight grateful villagers queue at her cart and two always go without, and the town loses colour and life overnight. After the book at the end she may move on to the next town and begin again; nothing within a town is ever restored. It is a static Vite + TypeScript site on a plain 2D canvas with DOM overlays and no runtime dependencies.

North star: **Make the player feel cared for while they slowly remove care from the world.**

Read `docs/00.design_pillars.md` and `docs/00.forbidden_features.md` before changing behaviour or text. `docs/00.game_design_document.md` says what the game is. Where they disagree, the owner's "Revision 4" at the end of `docs/superpowers/specs/2026-12-05-flower-shop-rebuild-design.md` wins.

## Rules

- Never add an on-screen number, score, counter, meter, hint, instruction or explanation. The only words in the game are the title, the welcome button "Open a flower shop", villagers' lines, a villager's name beside their head in the dialogue box, the seller's apology lines, flower names and botanical names in the book, "There are no more flowers.", the end button "Move to the next town?", and the about panel's text (name, short description, version, credits); the version there is the only number on screen. Placeholder art may carry a short label.
- Every tunable number lives in `src/config.ts`. Pure rules live in `src/state` and `src/world`, tested in `tests/`.
- Development-only URL parameters (`?reset`, `?town=N`, `?day=N`, `&phase=afternoon`, `&served=N`, `?debug`; see `readme.md`) must stay behind `import.meta.env.DEV`.
- Never use canvas `ctx.filter`. Never give a UI element a coloured bar down one side.
- Characters are people, never animals.
- Bump `SAVE_KEY` in `src/config.ts` whenever the saved game's shape changes.

## Commands

- `npm run dev`: development server (Vite, port 5173).
- `npm test`: unit tests (Vitest). `npm run typecheck`: TypeScript.
- `npm run build`: build into `dist/` and copy it to `release/`.
- `npm run cut`: cut sprite sheets in `assets/generated/` into `public/art/` and write `public/available.json`.

## Art

Art is generated with the Antigravity (Gemini) CLI. `assets/generated/prompts.md` records how every image was made and holds the ready-to-run prompts for the images still to make, in a list the owner ranks; `readme.md` "Waiting on art" says what each one stands in for until then. The owner approves the look of anything new before it is built on.

## Commits

- Every agent commit is authored `SWS-Chipkin <sws-dev@chipkin.com>`, set on the command: `git -c user.name="SWS-Chipkin" -c user.email="sws-dev@chipkin.com" commit ...`. Never commit as a human contributor.
- End each commit message with a `Co-Authored-By: Claude <model> <noreply@anthropic.com>` trailer naming the model that did the work.
- Never push without being asked.
