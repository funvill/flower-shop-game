# Meadow props: grave stone, window box, Lucy's patch (two states), bee hive

Five small things that stand in the meadow at places that belong to someone. They replace the small
labelled boxes ("grave", "window box", "seeds", "bee hive") in `context/game-now-meadow.jpg`. They
are drawn small, at the meadow's scale, so each must be simple and readable:

- Sara's grave stone, drawn 34x44 game pixels (a little taller than wide). John's wife. A flower
grows in front of it. It is the one thing in the game with a word on it: SARA. - The window box at
Mary's cottage, 62x22 (about three times as wide as tall). A flower grows out of it. - Lucy's seed
patch, 64x28 (about twice as wide as tall), twice: freshly sown, and bare. - Peter's bee hive, 44x50
(a little taller than wide). The bees round it are drawn by code.

The game fades these to grey along with the ground, so paint them in full healthy colour.

**Best tool:** Gemini or ChatGPT.

## Steps

1. Start a new chat. Attach `attach/1-meadow.jpg`, `attach/2-style-board.jpg`, paste `PROMPT.txt`, and save the picture you accept as **`props.png`** (grave, window box, seeded patch, bare patch, hive).

## Accept it only if

- There are exactly 5 separate things in one row, in the order asked for, none touching and none cut off by the edge.
- The background is one flat magenta (or fully transparent) with no shadows, ground or floor line.
- Side by side with the attached references it looks like the same artist: same chunky pixels, same dark brown outline, same soft colours.
- The headstone reads SARA and nothing else, spelt correctly.
- The two garden beds are the same size and shape.
- Nothing is growing in the box or the beds.

## For your eyes only (do not attach)

- `context/game-now-meadow.jpg`

## Game ids this fills

`prop-grave`, `prop-box`, `prop-patch-0`, `prop-patch-1`, `prop-hive`
