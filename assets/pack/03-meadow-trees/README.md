# The meadow's trees, in the meadow's own style

On days one and two the meadow's trees are painted into the background. From day three each is covered and a
sprite stands in its place, thinning and then bare (`tree-meadow-1`, `-2`); Sara's apple tree is a sprite from the
start (`tree-apple-0` to `-2`). Those sprites are a different tree in a different style (near-black outline, much
finer pixels, a pale orange trunk), so the player sees the trees replaced rather than losing their leaves. Make them
again as **the painted trees in `attach/1`**, the same tree losing its leaves.

Drawn 150 px tall.

**Best tool:** Gemini (editing from the crop keeps the painting's look).

## Steps

1. New chat. Attach `attach/1`, `attach/2`, `attach/3`, paste `PROMPT-1.txt`. Save as `meadow-tree-states.png`.
2. New chat. Attach `attach/1`, `attach/4` and the picture you accepted in step 1, paste `PROMPT-2.txt`. Save as
   `apple-tree-states.png`.

## Accept it only if

- Three trees in one row: in full leaf, thinning (about half the leaves gone, the rest browning), bare.
- **The same tree** three times: same trunk, same branches; only the leaves change.
- Next to `attach/1` it looks painted by the same hand: the same soft shading, the same darker-green edge instead of
  a black outline, pixels as big.
- Bare is sad, not frightening: no twisted claws, no faces in the bark, not paler than the grey ground.

## Later (needs a code change; not asked for here)

The meadow reviewer's fuller fix: the three meadow backgrounds repainted **without** their trees, and these sprites
drawn from day one, so nothing is ever covered over. Ask before making those.

## Save what you accept as

- `meadow-tree-states.png`
- `apple-tree-states.png`

in `assets/generated/` (any of .png, .jpg, .webp), then run `npm run cut`.
