# The villagers at the cart, redrawn in their own style

At the cart a villager turns into a different drawing at the very moment of thanks: the pictures of them holding out
their hands (`<name>-empty-hold`), holding their gift or treasured thing (`<name>-holding`) and the worn standing row
(`villagers-worn`) were made later, finer and softer (pixels about 2 px, thin light outlines, redrawn faces), while
their standing pictures have chunky 4 px pixels and thick dark outlines. The dialogue box shows the standing face
beside the other body. Redraw them from the standing pictures (`attach/1` to `attach/16`, healthy then worn for each
of the eight, at full cut size).

17 pictures: two for each of the eight, then the worn row. Lucy's seeds are drawn **closed** now (see 07).

**Best tool:** Gemini (it edits from a picture and keeps the person). One new chat per prompt.

## Steps

For each villager (in order Lucy, Rose, Tom, Peter, Anne, John, Mary, Sally): a new chat with the three files named
at the top of `PROMPT-NN-<name>-empty-hold.txt`, saved as `<name>-empty-hold.png`; then a new chat for
`PROMPT-NN-<name>-holding.txt`, saved as `<name>-holding.png`. Last, `PROMPT-17-villagers-worn.txt`, saved as
`villagers-worn.png`.

## Accept it only if

- Side by side with the standing picture at game size (shrink both to about 230 px tall) you cannot tell which was
  drawn first: the same pixel size, outline, face and colours.
- `empty-hold`: two figures, healthy then worn, hands cupped and empty before the chest, at the same height.
- `holding`: two rows of two, healthy above worn; treasured thing left, small gift right; the things held big
  enough to read (a fiddle is a fiddle).
- `villagers-worn`: the eight in the order of `attach/18`; tired, never ill.

## Save what you accept as

- `lucy-empty-hold.png`
- `rose-empty-hold.png`
- `tom-empty-hold.png`
- `peter-empty-hold.png`
- `anne-empty-hold.png`
- `john-empty-hold.png`
- `mary-empty-hold.png`
- `sally-empty-hold.png`
- `lucy-holding.png`
- `rose-holding.png`
- `tom-holding.png`
- `peter-holding.png`
- `anne-holding.png`
- `john-holding.png`
- `mary-holding.png`
- `sally-holding.png`
- `villagers-worn.png`

in `assets/generated/` (any of .png, .jpg, .webp), then run `npm run cut`.
