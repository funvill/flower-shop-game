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

**Use `assets/pack/` to make these (2026-12-06).** The owner makes the
art in Gemini and then ChatGPT by hand, so the list below was rewritten
as a pack: fourteen folders in the order to make them, each with
paste-ready prompts (no `agy.exe` wrapper), the source pictures to attach
and a checklist to judge the result. `assets/pack/README.md` is the way
in. Where the pack and the entries below differ, the pack is right: it
splits the treasures, the gifts and the seller over more sheets, drops
the broken fence, asks for a seventh plate and for Anne without her
book, and repaints the meadow only to take the fence out. Pictures come
back under the names in `assets/pack/returned/README.md`, in any size or
format; `scripts/cut-sprites.mjs` knows those names. The entries below
are kept as the record of what was first planned.


Twelve images to make.

Images the game already expects but that do not exist yet. Until each one
is made the game shows its interim (an existing image) or a labelled
placeholder of the right size. Every id in `src/art/manifest.ts` that is
still a placeholder or an interim is in exactly one of these twelve. To
make one: run its prompt from this folder (`assets/generated/`), copy
the generated image here under the file name given, run `npm run cut`
from the repository root, and look at the cut sprites in `public/art/`.
Each entry ends with that step. No code changes are needed; the ids and
the order left to right are fixed by `scripts/cut-sprites.mjs` and
`src/art/manifest.ts`.

Twelve images against a quota of about six a week take two weeks at the
least. Images 1 to 6 are in the spec's priority order; 7 to 9 came with
the owner's Revision 4; 10 to 12 came with Revision 5 (the treasured
things, the small gifts and the owned places). The owner ranks them:
renumber this list, top first, and make them in that order.

1. `decay.jpg`, decay props
2. `cart.jpg`, the flower cart
3. `street.jpg`, the selling street without the stall
4. `villagers-worn.jpg`, worn villagers
5. `critters.jpg`, butterflies and the cat
6. `seller-empty.jpg`, the seller with an empty basket, and walk frames
7. `plates.jpg`, botanical plates for the book
8. `seller-concerned.jpg`, the seller looking concerned
9. `meadow-c.jpg`, the third town's meadow
10. `treasures.jpg`, the eight treasured things
11. `gifts.jpg`, the eight small gifts
12. `props.jpg`, the grave stone, the window box, Lucy's patch and the bee hive

The tool always returns one 16:9 1376x768 JPG. Every sprite sheet except
the plates is a single evenly spaced horizontal row on flat pure magenta
(#FF00FF), and the cutter keys out the magenta and splits the row: leave
clear magenta between neighbours so it can find the gaps. The plates are
a 3 by 2 grid on cream paper that the cutter slices into equal cells
without keying. People are always people, never animals.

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

Afterwards: copy the generated image (one 16:9 JPG, 1376x768) to
`assets/generated/decay.jpg`, run `npm run cut` from the repository
root, and check `public/art/decay-*.png` (seven files).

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

Afterwards: copy the generated image (one 16:9 JPG, 1376x768) to
`assets/generated/cart.jpg`, run `npm run cut` from the repository root,
and check `public/art/cart-*.png` (three files).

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

Afterwards: copy the generated image (one 16:9 JPG, 1376x768) to
`assets/generated/street.jpg`, run `npm run cut` from the repository
root, and check `public/art/street.jpg` (a background, copied as it is).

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

Afterwards: copy the generated image (one 16:9 JPG, 1376x768) to
`assets/generated/villagers-worn.jpg`, run `npm run cut` from the
repository root, and check `public/art/villager-worn-0.png` to `-7.png`.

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

Afterwards: copy the generated image (one 16:9 JPG, 1376x768) to
`assets/generated/critters.jpg`, run `npm run cut` from the repository
root, and check `public/art/butterfly-*.png` and `cat-*.png` (five
files).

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

Afterwards: copy the generated image (one 16:9 JPG, 1376x768) to
`assets/generated/seller-empty.jpg`, run `npm run cut` from the
repository root, and check `public/art/seller-empty-*.png` and
`seller-walk-*.png` (twelve files).

### 7. plates.jpg (botanical plates for the book)

Ids, in reading order (left to right, top row then bottom row):
`plate-0` daisy, `plate-1` poppy, `plate-2` cornflower, `plate-3`
buttercup, `plate-4` tulip, `plate-5` iris (until each exists the book
shows the matching pixel flower `flower-N`, unsmoothed, on the same page
layout).

Must show: six separate plates from an old natural-history book, one
image, laid out as a 3 by 2 grid. Each plate is a detailed hand-coloured
engraving of one flower, the whole plant with its stem, leaves and a bud,
in fine ink line and watercolour wash, in the manner of an
eighteenth-century florilegium. Plain cream paper between and around
them, each flower centred in its own sixth of the image. No text, no
names, no borders or frames (the book draws its own), no magenta. The
cutter slices the sheet into six equal cells with a 12 pixel inset and no
keying, so nothing may cross from one cell into the next. The book lays
the paper over its own with multiply, so cream or white paper both work.
This sheet uses its own style line, not the pixel-art one.

Prompt:

    agy.exe --print-timeout 280s -p "Use your image generation tool to
    create exactly one image named plates. Do not end your turn until
    generation has finished. Do not run shell commands or create other
    files; just reply with the path of the generated image. Image
    description: Six separate botanical plates on plain cream paper,
    arranged in a grid of three columns and two rows, each flower centred
    in its own equal sixth of the image with plain paper all around it
    and nothing crossing into its neighbours. Top row, left to right: a
    white daisy, a red poppy, a blue cornflower. Bottom row, left to
    right: a yellow buttercup, a pink tulip, a purple iris. Each is the
    whole plant, upright, with its stem, leaves and one bud. Style: a
    detailed hand-coloured copperplate engraving in the manner of an
    eighteenth-century florilegium, fine black ink line with delicate
    watercolour wash, soft natural colours, plain cream paper. No text,
    no labels, no numbers, no borders, no frames, no watermark, no
    magenta."

Afterwards: copy the generated image (one 16:9 JPG, 1376x768) to
`assets/generated/plates.jpg`, run `npm run cut` from the repository
root, and check `public/art/plate-0.png` to `plate-5.png`.

### 8. seller-concerned.jpg (the seller looking concerned)

Id: `seller-concerned-front` (until it exists the game shows
`seller-empty-front`, and until that exists `seller-front`, with the
coded droop).

Must show: the same young woman flower seller as `player.jpg`, front
view, the same character and the same size as her standing front sprite,
her wicker basket EMPTY. Brows drawn together, mouth small, shoulders a
little dropped: worried and sorry, not crying. She is shown from the
moment the cart is empty, drawn 250 high at the cart. One figure on its
own; the cutter trims it. Made with `player.jpg` as the input image so
she stays the same person.

Prompt (run from this folder so `player.jpg` is in the current
directory):

    agy.exe --print-timeout 280s -p "Use your image generation tool to
    create exactly one image named seller-concerned. Use the file
    player.jpg in the current directory as the input image for the
    character's look. Do not end your turn until generation has
    finished. Do not run shell commands or create other files; just
    reply with the path of the generated image. Image description: A
    single character sprite of the same ONE young woman flower seller as
    the first figure in the input image, facing the camera, brown braid,
    straw hat, cream apron over a soft yellow dress, holding a small
    wicker basket that is completely EMPTY, no flowers in it. Same size
    and outfit as in the input image. Chibi proportions (big head, small
    body), full body. Her brows are drawn together, her mouth is small
    and her shoulders are a little dropped: she looks worried and sorry,
    but she is not crying. Shown once, in the centre. Flat solid pure
    magenta (#FF00FF) background, no ground, no shadows. Style: cozy
    16-bit farming-sim video game pixel art, SNES-era top-down RPG look,
    warm pastel palette, dark brown pixel outlines, crisp hard-edged
    pixels, no anti-aliasing, no text, no watermark, no border."

Afterwards: copy the generated image (one 16:9 JPG, 1376x768) to
`assets/generated/seller-concerned.jpg`, run `npm run cut` from the
repository root, and check `public/art/seller-concerned-front.png`.

### 9. meadow-c.jpg (the third town's meadow)

Id: `meadow-c` (background, 1376x768; until it exists the third town
plays in `meadow`, the first town's meadow).

Must show: the same style, size and elements as `meadow.jpg`, in a
different arrangement: three small cottages with coloured roofs and a
few round trees, a pond, a short wooden fence, a few rocks, and a forked
dirt path that leaves by the bottom edge, where the cart comes in. The
cottages are still along the top, large, about a quarter of the image
height, with open sunny meadow below. No flowers, no people, no animals.
Once it is made, the third town's map (walk bounds, solid ground, tree
crowns, decay spots, the eight people's posts and their doors, the owned
points for the patch, the grave and the window box, and the pond point
where the water is heard) is authored afresh in `src/world/towns.ts` to
match it.

Prompt (run from this folder so `meadow.jpg` is in the current
directory):

    agy.exe --print-timeout 280s -p "Use your image generation tool to
    create exactly one image named meadow-c. Use the file meadow.jpg in
    the current directory as the input image for its style and scale
    only. Do not end your turn until generation has finished. Do not run
    shell commands or create other files; just reply with the path of
    the generated image. Image description: A game map background, wide
    16:9, seen from a high top-down three-quarter view: the edge of a
    different small gentle village in summer, in exactly the same style,
    colours and scale as the input image but arranged differently. Along
    the top edge: three small cottages with coloured roofs and a few
    round trees, the cottages large, about one quarter of the image
    height. Below them a large open sunny grass meadow with a pond on the
    right side, a short wooden fence, a few rocks, and a dirt footpath
    that forks to reach the cottages and leaves the picture by the
    bottom edge. Lush saturated greens. Absolutely NO flowers anywhere,
    NO people, NO animals. Fills the whole frame edge to edge. Style:
    cozy 16-bit farming-sim video game pixel art, SNES-era top-down RPG
    look, warm pastel palette, dark brown pixel outlines, crisp
    hard-edged pixels, no anti-aliasing, no text, no watermark, no
    border."

Afterwards: copy the generated image (one 16:9 JPG, 1376x768) to
`assets/generated/meadow-c.jpg`, run `npm run cut` from the repository
root, and check `public/art/meadow-c.jpg` (a background, copied as it
is); then the third town's map is authored, as above.

### 10. treasures.jpg (the eight treasured things)

Ids, left to right: `gift-kite`, `gift-paintbox`, `gift-fiddle`,
`gift-honey`, `gift-book`, `gift-watch`, `gift-booties`, `gift-ribbon`
(until each exists the game shows a labelled placeholder).

Must show: the one thing each of the eight villagers treasures
(`docs/01.script.md`), each a single object on its own: Lucy's kite,
Rose's paint box, Tom's fiddle, Peter's last jar of honey, Anne's book of
pressed flowers, John's pocket watch, Mary's baby booties, Sally's
mother's lace ribbon. Each is drawn 44x44 game pixels, square, beside the person who
holds it, on the cart once it is given, and pressed in the book at 40%
opacity; so each must read at that size and fit a square, and none may
be long and thin (lay the fiddle and the kite on a diagonal). Loved, a
little worn, well kept. Nothing magenta, hot pink or purple anywhere,
because the cutter keys out magenta: the ribbon is cream lace. No
people, no hands.

Prompt:

    agy.exe --print-timeout 280s -p "Use your image generation tool to
    create exactly one image named treasures. Do not end your turn until
    generation has finished. Do not run shell commands or create other
    files; just reply with the path of the generated image. Image
    description: A sprite sheet of exactly eight small cherished
    keepsake objects, each one on its own and drawn large and simple,
    each fitting a square, arranged evenly spaced in a single horizontal
    row with clear space between them, left to right: 1) a child's
    diamond-shaped paper kite in yellow and red with a short tail of
    cloth bows, laid on a diagonal; 2) an open wooden paint box with a
    row of little watercolour pans and a brush; 3) an old wooden fiddle
    with its bow laid across it, on a diagonal; 4) a glass jar of golden
    honey with a cloth cover tied with string; 5) a thick worn book of
    pressed flowers with a plain green cloth cover and a pressed flower
    showing between its pages; 6) a round gold pocket watch, lid open, with
    its chain coiled beside it; 7) a pair of tiny knitted baby
    booties in pale yellow wool, one finished and two knitting needles
    still in the other; 8) a
    coiled length of cream lace ribbon. Each looks loved, a little worn
    and well kept. No people, no hands, no hot pink or purple. Flat solid
    pure magenta (#FF00FF) background, no ground, no shadows. Style: cozy
    16-bit farming-sim video game pixel art, SNES-era top-down RPG look,
    warm pastel palette, dark brown pixel outlines, crisp hard-edged
    pixels, no anti-aliasing, no text, no watermark, no border."

Afterwards: copy the generated image (one 16:9 JPG, 1376x768) to
`assets/generated/treasures.jpg`, run `npm run cut` from the repository
root, and check `public/art/gift-kite.png` and the other seven treasured
things.

### 11. gifts.jpg (the eight small gifts)

Ids, left to right: `gift-invitation`, `gift-sugar-rose`, `gift-apple`,
`gift-mittens`, `gift-painting`, `gift-paper-flower`, `gift-candle`,
`gift-seeds` (until each exists the game shows a labelled placeholder).

Must show: the small gift each villager gives once, on day one or two
(`docs/01.script.md`): Tom's hand-written invitation to the wedding, a
sugar rose off the wedding cake Sally is practising, an apple from the
tree John's wife Sara planted, mittens Mary knitted before she began
the booties, Rose's small
painting of the flower cart, a paper flower the schoolchildren made, a beeswax candle from Peter's hives, and a twist of paper holding
Lucy's flower seeds. Each is drawn 44x44 game pixels on the cart, so
each must read at that size and fit a square. They sit in one row
spread evenly across the whole width of the sheet, as in
`treasures.jpg` (the cutter splits a magenta sheet by columns only, so
it must be one row). Nothing magenta, hot pink or purple, because the
cutter keys out magenta: the sugar rose is white with the faintest
blush, the paper flower pale blue, the painting in soft greens and
creams. No people, no hands, no writing on the invitation.

Prompt:

    agy.exe --print-timeout 280s -p "Use your image generation tool to
    create exactly one image named gifts. Do not end your turn until
    generation has finished. Do not run shell commands or create other
    files; just reply with the path of the generated image. Image
    description: A sprite sheet of exactly eight small homely gift
    objects, each one on its own and drawn large and simple, each
    fitting a square, arranged evenly spaced across the whole width in
    a single horizontal row with clear space between them, left to
    right: 1) a folded cream card invitation sealed with a little wax
    seal, no writing; 2) a white sugar rose with the faintest blush, as
    if lifted off a cake; 3) a shiny red apple with one leaf; 4) a pair
    of knitted mittens in red and cream; 5) a small painting in a plain
    wooden frame showing a flower cart in a meadow, in soft greens and
    creams; 6) a folded pale blue paper flower; 7) a short beeswax
    candle, honey-coloured; 8) a little twist of brown paper with a few
    seeds spilling out. No people, no hands, no hot pink or purple. Flat solid pure magenta (#FF00FF) background, no ground,
    no shadows. Style: cozy 16-bit farming-sim video game pixel art,
    SNES-era top-down RPG look, warm pastel palette, dark brown pixel
    outlines, crisp hard-edged pixels, no anti-aliasing, no text, no
    watermark, no border."

Afterwards: copy the generated image (one 16:9 JPG, 1376x768) to
`assets/generated/gifts.jpg`, run `npm run cut` from the repository
root, and check `public/art/gift-invitation.png` and the other seven
small gifts.

### 12. props.jpg (the grave stone, the window box, Lucy's patch and the bee hive)

Ids, left to right: `prop-grave`, `prop-box`, `prop-patch-0`,
`prop-patch-1`, `prop-hive` (until each exists the game shows a
labelled placeholder).

Must show: the three places in the meadow where a flower belongs to
someone, and Peter's bee hive (`src/world/meadow.ts`), seen from the same high top-down
three-quarter view as `meadow.jpg` and drawn at the meadow's small
scale. 1) Sara's grave: a small, plain, rounded headstone of pale
grey stone, a little mossy, upright, carved with the single word SARA
and no other lettering or symbol; drawn 34x44, a little taller than
wide. Its flower is drawn in front of it.
2) The window box at Mary's: a long, low wooden planter box full of
dark soil, empty of plants; drawn 62x22, about three times as wide as
tall. Its flower is drawn growing from it. 3) Lucy's patch, seeded: a
small oblong bed of freshly turned dark earth in neat little rows, a
few seeds visible, a child's small stick marker at one end; drawn 64x28,
about twice as wide as tall. 4) The same patch, bare: the same bed with
no seeds and no marker, plain turned earth; it lies under her flower
once it blooms and stays after the flower is picked. 5) Peter's bee hive: a small old-fashioned wooden box hive on short
legs, with a little pitched roof and a dark slot entrance, seen from the
front; drawn 44x50, a little taller than wide. All five fade with the
meadow's ground in the game, so draw them in full colour. No flowers, no
plants, no bees, no people, and no writing except the word SARA on the
headstone.

Prompt:

    agy.exe --print-timeout 280s -p "Use your image generation tool to
    create exactly one image named props. Do not end your turn until
    generation has finished. Do not run shell commands or create other
    files; just reply with the path of the generated image. Image
    description: A sprite sheet of exactly five small village map props,
    seen from a high top-down three-quarter view, each drawn large and
    simple, arranged evenly spaced in a single horizontal row with clear
    space between them, left to right: 1) a small plain rounded
    headstone of pale grey stone, a little mossy, upright, a little
    taller than wide, with the single word SARA carved on it and no other lettering or
    symbol; 2) a long low
    wooden window planter box full of dark soil with no plants in it,
    about three times as wide as it is tall; 3) a small oblong garden
    bed of freshly turned dark earth in neat little rows with a few
    seeds visible and a child's small wooden stick marker at one end,
    about twice as wide as it is tall; 4) the same garden bed, the same
    size and shape, plain bare turned earth with no seeds and no marker; 5) a small
    old-fashioned wooden box beehive on short legs, with a little
    pitched roof and a dark slot entrance, seen from the front, a
    little taller than wide, with no bees. No flowers, no plants, no
    people, no writing except the word SARA on the headstone. Flat solid pure magenta
    (#FF00FF) background, no ground around the props, no shadows. Style:
    cozy 16-bit farming-sim video game pixel art, SNES-era top-down RPG
    look, warm pastel palette, dark brown pixel outlines, crisp
    hard-edged pixels, no anti-aliasing, no text, no watermark, no
    border."

Afterwards: copy the generated image (one 16:9 JPG, 1376x768) to
`assets/generated/props.jpg`, run `npm run cut` from the repository
root, and check `public/art/prop-*.png` (five files).

## Revision 8 (not yet made; stood in for in code)

Four pictures the owner's Revision 8 asks for. None has a row in
`scripts/cut-sprites.mjs` yet: each says how it would get into the game.
Until then the game draws these in code (`readme.md`, "Waiting on art").

### 13. Anne, younger, a schoolteacher (`villager-4`, `villager-worn-4`)

Must show: Anne as a young village schoolteacher in her twenties, not
the older woman in `villagers.jpg`: neat hair pinned up, a plain long
skirt and a buttoned blouse with a small collar, a book held against
her chest, kind and a little earnest. Same chibi proportions, size and
facing as the other seven. Her worn picture is the same woman, paler
and tired, without the book.

Prompt (one figure; cut by hand to the size of `public/art/villager-4.png`
and saved over it):

    agy.exe --print-timeout 280s -p "Use your image generation tool to
    create exactly one image named anne. Do not end your turn until
    generation has finished. Do not run shell commands or create other
    files; just reply with the path of the generated image. Image
    description: A single friendly human villager for a cozy 16-bit
    farming-sim video game, a young village schoolteacher in her
    twenties, neat brown hair pinned up in a bun, a buttoned cream
    blouse with a small collar and a long plain blue-grey skirt,
    holding a closed book against her chest, kind and a little earnest,
    chibi proportions (big head, small body), standing facing the
    camera, full body, centred. Flat solid pure magenta (#FF00FF)
    background, no ground, no shadows. Style: cozy 16-bit farming-sim
    video game pixel art, SNES-era top-down RPG look, warm pastel
    palette, dark brown pixel outlines, crisp hard-edged pixels, no
    anti-aliasing, no text, no watermark, no border."

### 14. Lucy's sunflower (`flower-6`, and its plate `plate-6`)

Must show: one small sunflower, a child's pride: a single gold bloom
with a brown heart on a green stem with two leaves, drawn to match the
six in `flowers.jpg` (same size, same view). Saved as
`public/art/flower-6.png` it replaces the recoloured daisy; `plate-6`
shows `flower-6` until the plates are painted.

    agy.exe --print-timeout 280s -p "Use your image generation tool to
    create exactly one image named sunflower. Do not end your turn until
    generation has finished. Do not run shell commands or create other
    files; just reply with the path of the generated image. Image
    description: A single small sunflower sprite for a cozy 16-bit
    farming-sim video game: one gold bloom with a dark brown heart on a
    green stem with two leaves, seen from the front, centred, drawn
    large and simple. Flat solid pure magenta (#FF00FF) background, no
    ground, no shadows. Style: cozy 16-bit farming-sim video game pixel
    art, SNES-era top-down RPG look, warm pastel palette, dark brown
    pixel outlines, crisp hard-edged pixels, no anti-aliasing, no text,
    no watermark, no border."

### 15. The meadow repainted (`meadow.jpg`, and `meadow-c.jpg` when made)

An edit of the existing picture, everything else left exactly where it
is (the map in `src/world/meadow.ts` is authored to it): the short
wooden fence right of the pond removed and plain grass in its place,
with a washing line on two wooden posts standing there instead (a
sheet, a red shirt, blue trousers, a yellow cloth); red apples in the
crown of the round tree between the red and the blue cottage; one lily
pad on the pond. Since Revision 10 the game has no washing line, and
Sara's tree is its own three pictures (`apple-tree-states.png`: in leaf
and fruit, bare with three apples, dead; cut to `tree-apple-0..2` and
drawn over the painted tree, which is covered with grass). A repaint now
wants only the fence gone and that tree gone, so the covers in
`src/render/meadow.ts` can come out. The frog stays drawn in code, since
it is there on day one only.

### 16. The gifts, larger

`treasures.jpg` and `gifts.jpg` (10 and 11 above) are now also shown
large, 256 px across, when given. Nothing new to make: paint them with
enough detail to be looked at closely.

## Revision 10 (asked for; stood in for in code until made)

Same style, palette and outline as the villager walk sheets and the
apple tree. Transparent PNG, nearest-neighbour.

### 17. The eight waving goodbye (`<name>-wave.png`): made

Delivered in pack v7 (`flower-shop-v7-waves`): one sheet per villager,
four columns by two rows. Row one is the healthy design, row two the
worn; the columns are standing, arm raised, hand out, hand in. Cut to
`villager-wave-<n>-0..3` and `villager-worn-wave-<n>-0..3`; the leaving
shot loops frames 1, 2, 3, 2 (`WAVE_FPS`).

### 17b to 20: made (pack v8)

Delivered in `flower-shop-v8-holding-and-trees`:

- `<name>-empty-hold.png`: each of the eight with empty cupped hands,
  healthy then worn. At the cart the flower is drawn in the hands (the
  pack's grip points are `GRIP` in `src/scenes/street.ts`).
- `meadow-tree-states.png`: in leaf, thinning, bare (`TREE_STAGE`).
- `street-treeless.png` with `street-trees-leafy.png` and
  `street-trees-bare.png`: the street painted without its trees, which
  stand over it as sprites (`STREET_TREES` in `src/world/street.ts`).
- `cart-travel-four-directions.png`: the cart rolling down, left, right
  and up, two frames each (`cartRolling`). `cart-wheel-side.png` is in
  the folder and not used.

The thirty more kinds of flower (`<family>-planted.png`, `-cut.png`,
`-plates.png` for garden, meadow, cottage, spring and late-summer) come
from pack v4's `flower-expansion`.

## Review of 0.4.0 (asked for; stood in for in code until made)

Same style, palette and outline as `villagers.jpg` and the villager walk
sheets: thick dark brown outlines, chunky pixels, strong colour. Pack v8
did not match it, which is why 22 and 23 are here. Transparent PNG,
nearest-neighbour.

### 21. Tom playing the fiddle (`tom-fiddle.png`)

Must show: Tom as in `public/art/villager-2.png`, fiddle under his chin,
the bow across the strings, in four frames: the bow drawn one way, at the
middle, the other way, at the middle (looped while the fiddle is heard).
Row one healthy, row two worn (same frames). The same size and feet line
as his standing picture, so the frames can be swapped in place.

    agy.exe --print-timeout 280s -p "Use your image generation tool to
    create exactly one image named tom-fiddle. Do not end your turn until
    generation has finished. Do not run shell commands or create other
    files; just reply with the path of the generated image. Image
    description: A sprite sheet of one young man villager for a cozy
    16-bit farming-sim video game, spiky black hair, red shirt, brown
    trousers, playing a wooden fiddle held under his chin with a bow,
    chibi proportions, facing the camera, full body. Four frames in a
    row, the bow moving across the strings: bow pushed left, bow in the
    middle, bow pulled right, bow in the middle. Second row the same four
    frames with the same man looking tired and pale, his clothes patched.
    Every frame the same size, feet on the same line, evenly spaced.
    Transparent background, no ground, no shadows. Style: cozy 16-bit
    farming-sim video game pixel art, SNES-era top-down RPG look, warm
    pastel palette, thick dark brown pixel outlines, chunky crisp
    hard-edged pixels, no anti-aliasing, no text, no watermark, no
    border."

### 22. Empty hands again, in the villagers' own style (`<name>-empty-hold.png`)

Pack v8's pictures are softer and finer than the villagers' own (thin,
light outlines, smooth shading), so at the cart a villager changes style
the moment they hold out their hands. Remake each of the eight from its
standing picture (`public/art/villager-<n>.png` and
`villager-worn-<n>.png` as input images), same layout as pack v8 (two
cupped hands before the chest, healthy then worn), so `GRIP` in
`src/scenes/street.ts` still fits.

    ... Image description: Edit the input image: the same villager, the
    same pixel size, outline and colours, now holding both hands cupped
    together in front of the chest, empty, as if about to be given a
    flower. Nothing else changes. Transparent background. Style: as the
    input image, thick dark brown outlines, chunky crisp pixels, no
    anti-aliasing.

### 23. The street's trees, in the street's style (`street-trees-leafy.png`, `street-trees-bare.png`)

The same three trees as pack v8, painted with the same pixel size and
outline as `street-treeless.png` around them (its cottages and hedges),
in leaf and bare. Give `street-treeless.png` as the input image.

### 24. Lucy's seeds, closed (`gift-seeds` in `gifts.jpg`)

The twist of seeds is drawn open at the bottom with seeds spilling out,
so it looks torn. Must show: a small brown paper twist of seeds, whole,
tied at the top with string, a few seeds showing only at the top. Cut
as the fourth gift of `gifts-2.png`, or saved over
`public/art/gift-seeds.png`; and `lucy`'s gift-holding picture
(`villager-hold-0-gift`) with the same closed twist in her hands.

    ... Image description: A single small item sprite for a cozy 16-bit
    farming-sim video game: a closed brown paper twist of flower seeds,
    whole and unbroken, tied at the neck with string, the paper folded
    and creased, a few seeds peeking out of the top only. Front view,
    centred, drawn large and simple. Transparent background. Style: as
    above.

### 25. The seller walking (`seller-walk.png`)

Her two walking pictures in each direction are almost the same, so she
seems to slide (the game puts her standing picture between them for
now). Must show: four rows (towards us, left, right, away), three figures
a row (standing, left foot forward, right foot forward), like the
villager walk sheets, as she is in `seller-set-front.png` (straw hat,
yellow dress, apron, basket on her arm).

## Review of 0.4.1: the pack in `assets/pack/`

Items 21 to 25 above, and what two scene reviews of 0.4.1 found
(`review/meadow-review.md`, `review/street-review.md`, git-ignored, made with the dev panel's capture),
are asked for in `assets/pack/`: one folder per picture, with paste-ready prompts and the pictures to
attach, in the owner's order of making. As each comes back, record here how it was made, as above.

- 01 Tom playing his fiddle (`tom-fiddle.png`, 4 frames, healthy and worn)
- 02 Mary on her bench, knitting and then empty-handed (`mary-knitting.png`)
- 03 The meadow's trees and Sara's apple tree in the painted meadow's style (`meadow-tree-states.png`, `apple-tree-states.png`)
- 04 The street's trees in the street's style, with a thinning stage (`street-trees-leafy/-thin/-bare.png`)
- 05 The eight at the cart redrawn from their standing pictures (`<name>-empty-hold.png`, `<name>-holding.png`, `villagers-worn.png`)
- 06 The seller's walk (`seller-walk.png`)
- 07 Lucy's seeds, closed (`seeds-closed.png`)
- 08 Eight holes (`holes.png`)
- 09 More of the run-down town (`boarded-windows.png`, `boarded-doors.png`, `roof-more.png`, `weeds-more.png`, `litter.png`)
