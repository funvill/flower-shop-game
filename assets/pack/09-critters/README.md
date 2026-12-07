# Town life: a butterfly and a cat

Small living things that thin out as the town fades: butterflies over the meadow and a cat that
crosses the street (the box labelled "cat walk" in `context/game-now-street.jpg`). The butterfly is
drawn 28x24 game pixels and the cat 90x70, so they must be simple. The game flips between the two
butterfly pictures to flap it and the two cat pictures to walk it. Unlike everything else, these
stay bright to the end.

**Best tool:** Gemini or ChatGPT.

## Steps

1. Start a new chat. Attach `attach/1-style-board.jpg`, paste `PROMPT.txt`, and save the picture you accept as **`critters.png`** (butterfly open, butterfly closed, cat step, cat step, cat sitting).

## Accept it only if

- There are exactly 5 separate things in one row, in the order asked for, none touching and none cut off by the edge.
- The background is one flat magenta (or fully transparent) with no shadows, ground or floor line.
- Side by side with the attached references it looks like the same artist: same chunky pixels, same dark brown outline, same soft colours.
- The two butterflies are one butterfly; the three cats are one cat, all facing right.

## For your eyes only (do not attach)

- `context/game-now-street.jpg`

## Game ids this fills

`butterfly-0`, `butterfly-1`, `cat-walk-0`, `cat-walk-1`, `cat-sit`
