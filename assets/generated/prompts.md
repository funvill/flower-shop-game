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
