# The street's trees, in the street's own style

The street's three trees stand over the treeless street picture. Today's are smooth, with no pixel grid, a thick
near-black outline and an airbrushed trunk, against the street's crisp 2 to 3 px pixels and soft dark-green edges;
the bare ones are different trees, paler than the grey street, so the dead trees glow. And the street has no
thinning stage: it goes from full leaf to bare overnight. Make the same three trees again in the street's style, in
leaf, thinning and bare.

Drawn 256 px tall; their feet stand on the grass strip in front of the cottages.

**Best tool:** Gemini.

## Steps

1. New chat. Attach `attach/1` to `attach/3`, paste `PROMPT-1.txt`. Save as `street-trees-leafy.png`.
2. New chat. Attach `attach/1` and the picture from step 1, paste `PROMPT-2.txt`. Save as `street-trees-thin.png`.
3. New chat. Attach `attach/1` and the picture from step 1, paste `PROMPT-3.txt`. Save as `street-trees-bare.png`.

## Accept it only if

- Next to `attach/1` the trees look painted with the hedges: the same pixel size, the same soft darker-green edges.
- Three different trees in a row, in the same order and shape in all three sheets: the thin and bare sheets are the
  leafy trees with leaves taken away, nothing else changed.
- Bare branches a soft grey-brown, never paler than the street.

## Save what you accept as

- `street-trees-leafy.png`
- `street-trees-thin.png`
- `street-trees-bare.png`

in `assets/generated/` (any of .png, .jpg, .webp), then run `npm run cut`.
