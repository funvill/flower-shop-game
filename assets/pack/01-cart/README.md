# The flower cart (three states)

The seller's hand-pulled flower cart, the same cart three times: travelling, parked and closed, and
set up and open. It replaces the grey box labelled "cart open" in `context/game-now-street.jpg` and
stands where the old market stall is painted (folder 02 removes the stall). It is drawn 420x380 game
pixels on the street (so about 11 wide to 10 tall, each state) and 150x135 in the meadow.

The game draws things ON the open cart, so its layout matters: six flowers stand in a row on one
long shelf just under the awning, and up to sixteen small gifts are laid out in two rows on the wide
front of the cart below that shelf. Both places must be plain, flat and EMPTY. The seller stands
just to its right.

**Best tool:** Gemini or ChatGPT. Keep all three in one picture.

## Steps

1. Start a new chat. Attach `attach/1-stall.jpg`, `attach/2-style-board.jpg`, paste `PROMPT.txt`, and save the picture you accept as **`cart.png`** (travelling, closed, open, left to right).

## Accept it only if

- There are exactly 3 separate things in one row, in the order asked for, none touching and none cut off by the edge.
- The background is one flat magenta (or fully transparent) with no shadows, ground or floor line.
- Side by side with the attached references it looks like the same artist: same chunky pixels, same dark brown outline, same soft colours.
- All three are plainly the same cart: same width, same wheels, same wood.
- The open cart has an empty shelf under the awning and an empty flat front. No buckets, no flowers.
- The awning is rose pink and cream, not magenta.

## For your eyes only (do not attach)

- `context/game-now-street.jpg`

## Game ids this fills

`cart-travel`, `cart-closed`, `cart-open`
