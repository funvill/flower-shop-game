# Generated art: how each image was made

All images were made on 2026-12-05 with the Antigravity (Gemini) CLI,
`~/.gemini/bin/agy.exe`. Each request produces one 16:9 JPG of 1376x768,
saved under `~/.gemini/antigravity-cli/brain/<conversation>/` and copied
here by hand. The image quota is small (it ran out after six images and
resets weekly), so plan requests carefully.

Command shape:

    agy.exe --print-timeout 280s -p "Use your image generation tool to
    create exactly one image named <name>. Do not end your turn until
    generation has finished. Do not run shell commands or create other
    files; just reply with the path of the generated image. Image
    description: <description> <style>"

To edit an existing image, name the file in the current directory and ask
for it to be used as the input image (the generator accepts input images;
not yet proven end to end because the quota ran out).

## Style line (append to every prompt)

Style: cozy 16-bit farming-sim video game pixel art, SNES-era top-down RPG
look, warm pastel palette, dark brown pixel outlines, crisp hard-edged
pixels, no anti-aliasing, no text, no watermark, no border.

## villagers.jpg

A sprite sheet of 8 different friendly human villagers for a cozy 16-bit
farming-sim video game, in classic SNES-era top-down RPG pixel art style,
chibi proportions (big head, small body), each standing facing the camera,
full body, varied ages, hair and clothes in warm pastel colours, arranged
evenly spaced in a single horizontal row, crisp hard-edged pixels, no
anti-aliasing, flat solid pure magenta (#FF00FF) background, no ground, no
shadows, no text, no border.

## player.jpg

A character sprite sheet of ONE young woman flower seller with a brown
braid, straw hat, cream apron over a soft yellow dress, carrying a small
wicker basket. Chibi proportions (big head, small body), full body. Show
her exactly four times in a single evenly spaced horizontal row: 1) facing
the camera, 2) facing away (back view), 3) facing left (side view), 4)
facing right (side view). Same size and outfit in every view. Flat solid
pure magenta (#FF00FF) background, no ground, no shadows.

## flowers.jpg

A sprite sheet of exactly six different single wildflowers growing
upright, each with a green stem and two leaves, seen from the front: a
white daisy, a red poppy, a blue cornflower, a yellow buttercup, a pink
tulip, a purple iris. Bright saturated petals. Arranged evenly spaced in a
single horizontal row, all the same height. Flat solid pure magenta
(#FF00FF) background, no ground, no soil, no pots, no shadows.

## meadow.jpg

A game map background, wide 16:9, seen from a high top-down three-quarter
view: the edge of a small gentle village in summer. Along the very top
edge only: three small cottages with coloured roofs and a few round trees.
Everything below the cottages is a large open sunny grass meadow with a
winding dirt footpath, a tiny pond on the left side, a short wooden fence,
and a few rocks. Lush saturated greens. Absolutely NO flowers anywhere, NO
people, NO animals. Zoomed in so the cottages are large, about one quarter
of the image height. Fills the whole frame edge to edge.

(Two images came back; the second, with the path joining all three
cottages, was kept.)

## stall.jpg

A game scene background, wide 16:9, seen from a top-down three-quarter
view: a village street in warm afternoon light. On the left third stands
an empty wooden market stall with a pink and cream striped awning on two
poles and a plain empty wooden counter. A wide dirt road runs horizontally
across the middle from the stall to the right edge. Behind the road are
two cottages and round trees; grass along the bottom. The stall is EMPTY:
no goods. Absolutely NO people, NO flowers, NO animals. Fills the whole
frame edge to edge.

## To generate

Images the game already expects but that do not exist yet. Until each one
is made the game shows its interim (an existing image) or a labelled
placeholder of the right size. To make one: run its prompt, save the
result in this folder under the file name given, run `npm run cut`, and
look at the cut sprites in `public/art/`. No code changes are needed; the
ids and the order left to right are fixed by `scripts/cut-sprites.mjs`
and `src/art/manifest.ts`.

The list is in the spec's priority order and is exactly one week's quota
(six images). Every sprite sheet is a single evenly spaced horizontal row
on flat pure magenta (#FF00FF), because the tool always returns one 16:9
1376x768 JPG and the cutter splits the row. Leave clear magenta between
neighbours so the cutter can find the gaps. People are always people,
never animals.

### 1. decay.jpg (decay props)

Ids, left to right: `decay-window`, `decay-door`, `decay-roof`,
`decay-fence`, `decay-pond`, `decay-path`, `decay-grass`.

Must show: seven small overlay props, each laid over the painted meadow
to show one spot run down. Drawn at: window 40x36, door 50x60, roof
90x60, fence 170x50, pond 240x170, path 80x50, grass 70x50 game pixels,
so each must read at that size and match that shape. 1) A small cottage
window boarded over with two crossed grey planks, a corner of cobweb.
2) A cottage door with three grey planks nailed across it. 3) A patch of
roof with tiles missing, dark gaps and bare battens showing, a couple of
loose tiles. 4) A short length of wooden fence with one rail broken and
fallen, one post leaning. 5) A low, murky pond edge: a ring of dried mud
and dull green-brown water with a few limp reeds, wide and flat, seen
from above. 6) Cracks across a dirt path with weeds pushing through.
7) A tuft of overgrown long grass and weeds with a bare earth patch.
Nothing alive, no people, no animals. Muted, weathered colours, but the
same warm style as the meadow.

Prompt:

    agy.exe --print-timeout 280s -p "Use your image generation tool to
    create exactly one image named decay. Do not end your turn until
    generation has finished. Do not run shell commands or create other
    files; just reply with the path of the generated image. Image
    description: A sprite sheet of exactly seven small run-down overlay
    props for a cozy village map, seen from a high top-down
    three-quarter view, arranged evenly spaced in a single horizontal row
    with clear space between them, left to right: 1) a small cottage
    window boarded over with two crossed grey planks and a corner of
    cobweb; 2) a cottage door with three grey planks nailed across it;
    3) a wide patch of roof tiles with several tiles missing, dark gaps
    and bare wooden battens showing; 4) a long low length of wooden fence
    with one rail broken and fallen and one post leaning; 5) a wide flat
    murky pond edge, a ring of dried mud around dull green-brown water
    with a few limp reeds; 6) cracks across a patch of dirt path with
    weeds pushing through; 7) a tuft of overgrown long grass and weeds
    beside a bare earth patch. Weathered muted colours. No people, no
    animals. Flat solid pure magenta (#FF00FF) background, no ground
    under the props, no shadows. Style: cozy 16-bit farming-sim video
    game pixel art, SNES-era top-down RPG look, warm pastel palette, dark
    brown pixel outlines, crisp hard-edged pixels, no anti-aliasing, no
    text, no watermark, no border."

### 2. cart.jpg (the flower cart)

Ids, left to right: `cart-travel`, `cart-closed`, `cart-open`.

Must show: the seller's hand-pulled wooden flower cart, the same cart
three times, the same size each time, seen from the same top-down
three-quarter view as the backgrounds, side-on with the pulling handles
pointing right. Drawn at 420x380 on the street and 150x135 in the
meadow. 1) Travelling: awning folded down flat on top, handles raised
as if being pulled. 2) Parked and closed: handles resting on the ground,
awning still folded. 3) Set up and open: a pink and cream striped awning
unfolded on two poles above it, tiered wooden shelves with empty tin
buckets ready for flowers. No flowers anywhere (the game adds them), no
people. Clean and cared for. Pink and cream to match the old stall.

Prompt:

    agy.exe --print-timeout 280s -p "Use your image generation tool to
    create exactly one image named cart. Do not end your turn until
    generation has finished. Do not run shell commands or create other
    files; just reply with the path of the generated image. Image
    description: A sprite sheet of ONE small hand-pulled wooden flower
    cart with two spoked wheels and two long pulling handles, seen from a
    top-down three-quarter view, side-on with the handles pointing right.
    Show the same cart exactly three times, same size, in a single evenly
    spaced horizontal row with clear space between them: 1) travelling,
    awning folded down flat on top, handles raised as if being pulled;
    2) parked and closed, handles resting on the ground, awning still
    folded; 3) set up and open, a pink and cream striped awning unfolded
    on two poles above it, tiered wooden shelves holding empty tin
    buckets. The cart is clean and well cared for. Absolutely NO flowers,
    NO people. Flat solid pure magenta (#FF00FF) background, no ground,
    no shadows. Style: cozy 16-bit farming-sim video game pixel art,
    SNES-era top-down RPG look, warm pastel palette, dark brown pixel
    outlines, crisp hard-edged pixels, no anti-aliasing, no text, no
    watermark, no border."

### 3. street.jpg (the selling street, no stall)

Id: `street` (background, 1376x768; until it exists the game shows
`stall`).

Must show: the same village street as `stall.jpg`, same light, same
cottages, trees and road in the same places, but with the market stall
removed, leaving an open patch of packed dirt on the left third where
the cart will stand. No people, no flowers, no animals. Made as an edit
of `stall.jpg` so everything else stays put; if the edit route fails,
generate it fresh from the same description.

Prompt (run from this folder so `stall.jpg` is in the current
directory):

    agy.exe --print-timeout 280s -p "Use your image generation tool to
    create exactly one image named street. Use the file stall.jpg in the
    current directory as the input image and edit it. Do not end your
    turn until generation has finished. Do not run shell commands or
    create other files; just reply with the path of the generated image.
    Image description: The same village street scene as the input image,
    with everything in exactly the same place, same light and same
    framing, except that the wooden market stall and its striped awning
    on the left third are removed completely, leaving an open patch of
    packed dirt beside the road where a small cart could stand.
    Absolutely NO people, NO flowers, NO animals. Fills the whole frame
    edge to edge. Style: cozy 16-bit farming-sim video game pixel art,
    SNES-era top-down RPG look, warm pastel palette, dark brown pixel
    outlines, crisp hard-edged pixels, no anti-aliasing, no text, no
    watermark, no border."

### 4. villagers-worn.jpg (worn villagers)

Ids, left to right: `villager-worn-0` ... `villager-worn-7` (the same
order as `villagers.jpg`; until each exists the game shows the matching
`villager-N` drawn a little paler).

Must show: the same eight people as `villagers.jpg`, same order, same
poses, same clothes, same size and spacing, made as an edit of that
image. Each is worn: tired, pale, thinner, slumped, still smiling; no
coughing, sores, collapse or visible pain. Colours a little faded and
greyer, clothes a little shabbier, shoulders down, but every one of them
still warm and friendly. They must look like people who are tired, never
ill, frightening or in pain.

Prompt (run from this folder so `villagers.jpg` is in the current
directory):

    agy.exe --print-timeout 280s -p "Use your image generation tool to
    create exactly one image named villagers-worn. Use the file
    villagers.jpg in the current directory as the input image and edit
    it. Do not end your turn until generation has finished. Do not run
    shell commands or create other files; just reply with the path of
    the generated image. Image description: The same eight human
    villagers as the input image, in the same order, same poses, same
    clothes, same size and the same even spacing in a single horizontal
    row, but each one now looks worn: tired, pale, thinner, slumped,
    still smiling; no coughing, sores, collapse or visible pain. Their
    colours are slightly faded and greyer and their clothes a little
    shabbier, shoulders drooping, but they are still warm, friendly and
    smiling. They look tired, never ill or frightening. Flat solid pure
    magenta (#FF00FF) background, no ground, no shadows. Style: cozy
    16-bit farming-sim video game pixel art, SNES-era top-down RPG look,
    warm pastel palette, dark brown pixel outlines, crisp hard-edged
    pixels, no anti-aliasing, no text, no watermark, no border."

### 5. critters.jpg (butterflies and the cat)

Ids, left to right: `butterfly-0`, `butterfly-1`, `cat-walk-0`,
`cat-walk-1`, `cat-sit`.

Must show: ambient town life. Two frames of one small butterfly (pale
yellow with a little orange) seen from above: 1) wings spread open,
2) wings raised, nearly closed. Then one friendly ginger tabby cat, side
view facing right: 3) mid-stride walking, 4) the other half of the
stride, 5) sitting upright, tail curled round its feet, looking out.
Drawn at 28x24 for a butterfly and 90x70 for the cat, so they must stay
simple and readable when small; draw them large on the sheet anyway
(the cutter trims and the game scales). Bright and cheerful: these never
lose their colour.

Prompt:

    agy.exe --print-timeout 280s -p "Use your image generation tool to
    create exactly one image named critters. Do not end your turn until
    generation has finished. Do not run shell commands or create other
    files; just reply with the path of the generated image. Image
    description: A sprite sheet of exactly five animal sprites in a
    single evenly spaced horizontal row with clear space between them,
    each drawn large and simple, left to right: 1) a small pale yellow
    and orange butterfly seen from above with wings spread open; 2) the
    same butterfly with wings raised and nearly closed; 3) one friendly
    ginger tabby cat in side view facing right, walking, mid-stride;
    4) the same cat in the other half of its walking stride; 5) the same
    cat sitting upright, tail curled round its feet, looking out. Same
    cat, same size in all three cat views. Flat solid pure magenta
    (#FF00FF) background, no ground, no shadows. Style: cozy 16-bit
    farming-sim video game pixel art, SNES-era top-down RPG look, warm
    pastel palette, dark brown pixel outlines, crisp hard-edged pixels,
    no anti-aliasing, no text, no watermark, no border."

### 6. seller-empty.jpg (seller with an empty basket, and walk frames)

Ids, left to right: `seller-empty-front`, `seller-walk-front-0`,
`seller-walk-front-1`, `seller-empty-back`, `seller-walk-back-0`,
`seller-walk-back-1`, `seller-empty-left`, `seller-walk-left-0`,
`seller-walk-left-1`, `seller-empty-right`, `seller-walk-right-0`,
`seller-walk-right-1` (until each exists the game shows the matching
`seller-*` from `player.jpg`).

Must show: the same young woman flower seller as `player.jpg` (brown
braid, straw hat, cream apron over a soft yellow dress, small wicker
basket), but the basket is EMPTY, because the flowers in it are the ones
she picks during the game. Twelve views in one row, grouped by
direction: front (standing, walk step one, walk step two), then back,
then left, then right, each group the same three. Same size and outfit
in every view. Drawn 108 high in the meadow and 250 high at the cart.
Made as an edit of `player.jpg` so she stays the same person.

Prompt (run from this folder so `player.jpg` is in the current
directory):

    agy.exe --print-timeout 280s -p "Use your image generation tool to
    create exactly one image named seller-empty. Use the file player.jpg
    in the current directory as the input image for the character's
    look. Do not end your turn until generation has finished. Do not run
    shell commands or create other files; just reply with the path of
    the generated image. Image description: A character sprite sheet of
    the same ONE young woman flower seller as the input image, brown
    braid, straw hat, cream apron over a soft yellow dress, carrying a
    small wicker basket that is completely EMPTY, no flowers in it.
    Chibi proportions (big head, small body), full body. Show her exactly
    twelve times in a single evenly spaced horizontal row with clear
    space between each, in four groups of three: facing the camera
    (standing, then left foot forward walking, then right foot forward
    walking), then facing away (the same three), then facing left (the
    same three), then facing right (the same three). Same size and
    outfit in every view. Flat solid pure magenta (#FF00FF) background,
    no ground, no shadows. Style: cozy 16-bit farming-sim video game
    pixel art, SNES-era top-down RPG look, warm pastel palette, dark
    brown pixel outlines, crisp hard-edged pixels, no anti-aliasing, no
    text, no watermark, no border."
