# The eight treasured things (two sheets of four)

The one thing each villager treasures and, in the end, gives up for a flower. The player sees each
one beside its owner in the meadow and the queue, then held up large with a line of words under it
at the moment it is given, then lying on the cart, then pressed in the book at the end. They replace
the labelled boxes ("kite", "watch", "fiddle" ...) in `context/game-now-street.jpg`.

The line shown under each, so the picture must fit it:

- kite: "The kite her mother gave her." (Lucy, a child) - paint box: "Her paint set." (Rose, a
painter) - fiddle: "His father's fiddle." (Tom) - honey: "The last jar of honey, meant for the
wedding cake." (Peter, the beekeeper) - book: "Her book of pressed flowers, every flower in the town
named." (Anne, the schoolteacher) - watch: "The pocket watch Sara gave him on their wedding day."
(John, an old widower) - booties: "The baby booties, one finished, the needles still in the other."
(Mary) - ribbon: "Her mother's lace ribbon, her something borrowed." (Sally, the bride)

They are split into two pictures of four so each object gets enough pixels.

**Best tool:** Make both sheets in the SAME tool. Attach the first accepted sheet to the second prompt.

## Steps

1. Start a new chat. Attach `attach/1-style-board.jpg`, `attach/2-villagers.jpg`, paste `PROMPT-1.txt`, and save the picture you accept as **`treasures-1.png`** (kite, paint box, fiddle, honey).
2. Start a new chat. Attach `attach/1-style-board.jpg`, (the treasures-1 picture you accepted), paste `PROMPT-2.txt`, and save the picture you accept as **`treasures-2.png`** (book, watch, booties, ribbon).

## Accept it only if

- There are exactly 4 separate things in one row, in the order asked for, none touching and none cut off by the edge.
- The background is one flat magenta (or fully transparent) with no shadows, ground or floor line.
- Side by side with the attached references it looks like the same artist: same chunky pixels, same dark brown outline, same soft colours.
- Each object fits its line above (one bootie finished, needles in the other; the watch lid open; the ribbon cream, not pink).
- The two sheets match each other in size, outline and detail.
- No readable letters or numbers anywhere.

## For your eyes only (do not attach)

- `context/game-now-street.jpg`

## Game ids this fills

`gift-kite`, `gift-paintbox`, `gift-fiddle`, `gift-honey`, `gift-book`, `gift-watch`, `gift-booties`, `gift-ribbon`
