# The look everything must match

- `1-villagers.jpg`: the eight villagers as first painted. **This is the look of every person.** Chunky pixels
  about 4 game pixels across, thick dark brown outlines, strong flat colour, simple faces.
- `2-meadow.jpg`: the meadow background. Its painted trees, cottages and grass are the look of every **meadow**
  thing (trees, weeds, holes, boarded windows): soft painted shading, a darker edge of the same colour rather than a
  black outline, pixels about 4 game pixels across.
- `3-street-treeless.jpg`: the selling street without its trees. Its hedges and cottages are the look of every
  **street** thing (its trees above all): pixels 2 to 3 game pixels across, outlines 1 to 3 pixels in a darker shade.
- `4-style-board.jpg`: all of it in one picture.
- `game-now-*.jpg`: the game as it is today (town 0's first and fifth morning, town 1's street on day 1 and day 4,
  and the leaving). For your eyes; attach them only where a folder says so.

## Size and scale

The game is drawn on a 1376 x 768 canvas. How tall things are on it:

| Thing | Meadow | Street |
|---|---|---|
| A grown-up villager | about 100 px | about 230 px |
| Lucy (the child) | about 85 px | about 200 px |
| The seller | about 108 px | 250 px |
| A tree | 150 px | 256 px |
| Mary's bench | 48 px (70 wide) | |
| A weed patch or a thing left lying | 50 px (70 wide) | 50 px (70 wide) |
| A boarded window / door | 36 / 60 px | 60 / 110 px |
| A hole where a flower was | 16 px (34 wide) | |

Make every picture **at least twice** that size (people 300 px or taller is good); `npm run cut` cuts each figure out
and shrinks it to twice its drawn size, nearest neighbour. Never smaller than the game draws it.

## Getting them to match (the same rules as before)

1. Always attach the files in each folder's `attach/`, in order. A prompt without its pictures gives a handsome
   picture in the wrong style.
2. One family, one tool, one new chat per prompt.
3. Ask for three or four and pick with the folder's checklist; regenerate rather than repair.
4. Judge at game size: shrink until a person is about 100 px tall, beside `game-now-*.jpg`.
5. Magenta (#FF00FF) or transparent background; figures in even rows, feet on one line.
