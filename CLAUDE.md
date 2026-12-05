# The Flower Shop

A small browser game of five days: each morning the player picks six flowers from a village meadow, each afternoon eight grateful villagers queue at her cart and two always go without, and the town loses colour and life overnight. It is a static Vite + TypeScript site on a plain 2D canvas with DOM overlays and no runtime dependencies.

North star: **Make the player feel cared for while they slowly remove care from the world.**

Read `docs/00.design_pillars.md` and `docs/00.forbidden_features.md` before changing behaviour or text. `docs/00.game_design_document.md` says what the game is.

## Rules

- Never add an on-screen number, score, counter, meter, hint, instruction or explanation. The only words in the game are the title, villagers' lines, flower names in the book, and "There are no more flowers." Placeholder art may carry a short label.
- Every tunable number lives in `src/config.ts`. Pure rules live in `src/state` and `src/world`, tested in `tests/`.
- Development-only URL parameters must stay behind `import.meta.env.DEV`.
- Never use canvas `ctx.filter`. Never give a UI element a coloured bar down one side.
- Characters are people, never animals.

## Commands

- `npm run dev`: development server (Vite, port 5173).
- `npm test`: unit tests (Vitest). `npm run typecheck`: TypeScript.
- `npm run build`: build into `dist/` and copy it to `release/`.
- `npm run cut`: cut sprite sheets in `assets/generated/` into `public/art/` and write `public/available.json`.

## Art

Art is generated with the Antigravity (Gemini) CLI. `assets/generated/prompts.md` records how every image was made and holds the ready-to-run prompts for the images still to make. Never run the generator without the owner's go-ahead; the owner approves every new look.

## Commits

- Every agent commit is authored `SWS-Chipkin <sws-dev@chipkin.com>`, set on the command: `git -c user.name="SWS-Chipkin" -c user.email="sws-dev@chipkin.com" commit ...`. Never commit as a human contributor.
- End each commit message with a `Co-Authored-By: Claude <model> <noreply@anthropic.com>` trailer naming the model that did the work.
- Never push without being asked.
