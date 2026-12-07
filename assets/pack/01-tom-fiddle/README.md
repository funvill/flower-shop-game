# Tom playing his fiddle (meadow)

In the meadow Tom stands on the red cottage's doorstep with his fiddle, and you hear him practising, but he only
stands there with a little fiddle floating by his hand. This is him playing it, a loop of four frames, while he still
has his fiddle (he gives it away on day three; after that he stands as now). The game draws him about 100 px tall.

**Best tool:** Gemini (it keeps the attached character best).

## Steps

1. New chat. Attach `attach/1` to `attach/4` in order, paste `PROMPT.txt`, ask for three, keep the best.

## Accept it only if

- Two rows of four: healthy on top, worn (tired, pale, patched clothes, still kind) below; the same four poses in
  both rows.
- It is Tom from `attach/1-tom.png`: same face, hair, clothes and colours, same pixel size and outline.
- The fiddle sits under his chin on his left shoulder, the bow in his right hand; the bow moves across the strings
  from frame to frame (left, middle, right, middle); nothing else moves much.
- Every frame the same height, feet on one line, about as tall as `attach/1` (a fiddle does not make him taller).

## Save what you accept as

- `tom-fiddle.png`

in `assets/generated/` (any of .png, .jpg, .webp), then run `npm run cut`.
