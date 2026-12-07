# The seller: empty basket, walking, and worried (four sheets)

She is the player. Right now there are only four pictures of her standing still, and her basket has
flowers in it before she has picked any. These sheets give her an empty basket (the game draws the
flowers she picks into it), two walking steps in each direction, and one worried face for when the
cart is empty and she has to say sorry.

She is drawn 108 game pixels high in the meadow and 250 high at the cart, where she is looked at for
a long time, so the FRONT sheet matters most. Four sheets, one per direction, so each figure is
large. She must be the same person in all of them: that is why the first accepted sheet is attached
to the rest.

**Best tool:** ONE tool for all four sheets. Attach the accepted front sheet to the other three.

## Steps

1. Start a new chat. Attach `attach/1-player.jpg`, paste `PROMPT-1-front.txt`, and save the picture you accept as **`seller-set-front.png`** (standing, step, step, worried).
2. Start a new chat. Attach `attach/1-player.jpg`, (the seller-set-front picture you accepted), paste `PROMPT-2-back.txt`, and save the picture you accept as **`seller-set-back.png`** (standing, step, step).
3. Start a new chat. Attach `attach/1-player.jpg`, (the seller-set-front picture you accepted), paste `PROMPT-3-left.txt`, and save the picture you accept as **`seller-set-left.png`** (standing, step, step).
4. Start a new chat. Attach `attach/1-player.jpg`, (the seller-set-front picture you accepted), paste `PROMPT-4-right.txt`, and save the picture you accept as **`seller-set-right.png`** (standing, step, step).

## Accept it only if

- Every figure is the same height and is plainly the girl in `attach/1-player.jpg`: same hat, braid, dress and face.
- The basket is empty in every figure.
- The left sheet faces left and the right sheet faces right.
- The worried one is sorry, not crying, and not a different person.
- The background is one flat magenta (or fully transparent) with no shadows or ground, and no figures touch.

## For your eyes only (do not attach)

- `context/game-now-meadow.jpg`
- `context/game-now-street.jpg`

## Game ids this fills

`seller-empty-front`, `seller-walk-front-0`, `seller-walk-front-1`, `seller-concerned-front`, `seller-empty-back`, `seller-walk-back-0`, `seller-walk-back-1`, `seller-empty-left`, `seller-walk-left-0`, `seller-walk-left-1`, `seller-empty-right`, `seller-walk-right-0`, `seller-walk-right-1`
