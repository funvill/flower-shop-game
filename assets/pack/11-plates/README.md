# Botanical plates for the book (six, then the sunflower)

At the end of each town a book opens and every flower she picked is shown pressed in it, as a plate
from an old natural-history book, with the reason someone wanted it written underneath. These are
the only pictures in the game that are NOT pixel art: the change of style is the point.

Right now the book shows the little pixel flowers instead. There are seven kinds: the six
wildflowers in `attach/1-flowers.jpg`, and the one sunflower that Lucy, a child, grows herself.

The first picture is a grid of six that I cut into equal cells, so nothing may cross from one cell
into its neighbour, and there must be no lines between cells. The second is the sunflower alone,
made to match.

**Best tool:** ChatGPT is usually better at fine engraving; Gemini is better at keeping to an exact grid. Use one tool for both pictures.

## Steps

1. Start a new chat. Attach `attach/1-flowers.jpg`, paste `PROMPT-1.txt`, and save the picture you accept as **`plates.png`** (daisy, poppy, cornflower / buttercup, tulip, iris).
2. Start a new chat. Attach (the plates picture you accepted), paste `PROMPT-2-sunflower.txt`, and save the picture you accept as **`plate-sunflower.png`** (the sunflower alone).

## Accept it only if

- Six flowers, three over three, in the order asked for, each well inside its own sixth. Fold the picture in thirds and in half in your head: no cut goes through a plant.
- No writing, numbers, frames or dividing lines anywhere.
- The sunflower looks like a seventh plate from the same book.

## Game ids this fills

`plate-0`, `plate-1`, `plate-2`, `plate-3`, `plate-4`, `plate-5`, `plate-6`
