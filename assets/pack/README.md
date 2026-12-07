# The Flower Shop: art to generate

20 pictures in 14 folders. Each folder has everything one picture (or one small family of
pictures) needs:

- `README.md`: what the picture is for, where the game uses it, how to make it, and how to judge it.
- `PROMPT.txt` (or `PROMPT-1.txt`, `PROMPT-2.txt` ...): paste-ready. The top lines say what to attach.
- `attach/`: the source pictures to upload with the prompt, numbered in the order the prompt refers to them.
- `context/`: the game as it looks today, with a labelled box wherever art is missing. For you, not the tool.

`00-style-reference/` holds the five pictures the game already has (the look everything must match), a
`style-board.jpg` that shows all of that look in one picture, and the two screenshots.

Put what you accept in `returned/`, named as each folder's README says.

## The folders, in the order to make them

| Folder | What | Pictures | Game images filled |
|---|---|---|---|
| `01-cart` | The flower cart (three states) | 1 | 3 |
| `02-street` | The selling street without the stall | 1 | 1 |
| `03-props` | Meadow props: grave stone, window box, Lucy's patch (two states), bee hive | 1 | 5 |
| `04-treasures` | The eight treasured things (two sheets of four) | 2 | 8 |
| `05-gifts` | The eight small gifts (two sheets of four) | 2 | 8 |
| `06-anne` | Anne, younger: the schoolteacher (well and worn) | 1 | 2 |
| `07-villagers-worn` | The eight villagers, worn | 1 | 7 |
| `08-seller` | The seller: empty basket, walking, and worried (four sheets) | 4 | 13 |
| `09-critters` | Town life: a butterfly and a cat | 1 | 5 |
| `10-decay` | Run-down overlays for the meadow (six) | 1 | 6 |
| `11-plates` | Botanical plates for the book (six, then the sunflower) | 2 | 7 |
| `12-sunflower` | Lucy's sunflower (the one flower she grows) | 1 | 1 |
| `13-meadow-repaint` | The first meadow, with the fence taken out | 1 | 1 |
| `14-meadow-third-town` | The third town's meadow (a new background) | 1 | 1 |

The order is by how much each one improves the game, and by what depends on what:

- **04 before 05**: the gifts are matched to an accepted treasures sheet.
- **06 and 07** can be done in either order; 06's Anne replaces the fifth figure of 07.
- **08**: the front sheet first; it is attached to the other three.
- **11**: the grid of six first; the sunflower plate is matched to it.
- **13 before 14**: the third town is matched to the repainted first meadow if you have it.

## Getting them to match

The hard part is not any one picture, it is making 20 pictures look like one artist drew them. What helps:

1. **Always attach the files in `attach/`.** Every prompt leans on them ("match attached image 1"). A prompt
   pasted without its pictures will give you a handsome image in the wrong style.
2. **One family, one tool.** Never mix tools inside a folder, and keep 04 and 05 in the same tool, and all of
   08 in the same tool. Between folders you can switch freely.
3. **One new chat per prompt.** A long chat drifts: the tool starts copying its own earlier pictures instead of
   the references.
4. **Chain the accepted result.** Where a prompt says to attach "the picture you accepted", do it. That is
   what keeps two halves of a set the same size and weight.
5. **Ask for three or four and pick with the checklist** in the folder's README. Regenerate before you repair:
   if it fails a check, run the same prompt again, or add one line naming the failed check ("the basket must be
   empty"). Do not fix it by hand.
6. **Edits (02, 07, 13) go to Gemini first.** They must leave the rest of the picture exactly where it is,
   and Gemini's image editing does that more often. Judge them by flipping between the original and the result.
7. **Judge at game size, not full size.** Shrink the picture until a figure is about as tall as in the
   screenshot. If it still reads and still matches its neighbours, it is good.

## What the tools will get wrong

- **Counting.** "Exactly four" comes back as three or five. Count before anything else.
- **The magenta.** You may get a gradient, a shadow, a floor line, or a transparent background. Flat magenta
  and fully transparent both work. Shadows and gradients do not.
- **Pink and purple things on magenta** get eaten when I cut the sheet. The prompts steer away from them; if
  an object comes back hot pink, regenerate.
- **Smooth "pixel art".** Soft, airbrushed, high-detail pictures that are pixel art in name only. Compare the
  outline: the game's is a chunky dark brown line a few pixels thick.
- **Writing.** Invented letters on the invitation, the book, the plates. The only word wanted anywhere is SARA
  on the grave stone.
- **Size and shape.** ChatGPT will not give 16:9 or the game's exact size. That is fine: I fit backgrounds and
  cut sprites to whatever comes back. Do not resize or crop them yourself.

## Rules that hold for every picture

- People are people, never animals.
- No text, numbers, signs, logos or watermarks (except SARA on the grave stone).
- Nothing frightening. The town gets tired and grey, never gruesome.
- Sprites: flat magenta `#FF00FF` (or transparent), one row, clear gaps, nothing touching the edge.

## What is not in this pack

These stay drawn by code because they change as the days pass, and need no picture: the washing line, the
apples in the tree, the lily pad and the frog, the bees, the kite Lucy flies, the hearts and sad faces over
people's heads. The second town's meadow is the first one mirrored. `decay-fence` is no longer drawn.

## The words used in every pixel-art prompt

The same style paragraph ends every pixel-art prompt, word for word, so that both tools hear it the same way:

> Style: cozy 16-bit farming-sim video game pixel art, SNES-era top-down RPG look, warm pastel palette, dark brown pixel outlines, crisp hard-edged chunky pixels, flat cel shading with two or three tones per colour, no anti-aliasing, no gradients, no glow, no text, no watermark, no border. Match the attached reference image(s) exactly in pixel size, outline weight, shading and palette, so the new picture looks drawn by the same artist on the same day.

The botanical plates (folder 11) have their own, and are the only pictures that are not pixel art.
