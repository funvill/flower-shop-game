# Changelog

What changed in each version of The Flower Shop that went to the website. Every push to the website raises the minor version (0.5.0, then 0.6.0, and so on) and adds a section here; see `readme.md` "Publish".

## 0.6.0 (2026-12-07)

Faster, smaller and lighter on the computer. The game itself is unchanged.

- Picking a flower no longer makes the game stutter. While the grey creeps out from a picked flower, only the ground round it is redrawn, not the whole meadow, and the grey copy of the ground is made in a quiet moment before the first flower is picked.
- Every picture is now WebP: the art is 11 MB instead of 14 MB. The sprites are exactly the same pixels; the backgrounds and the book's pages are compressed a little more, with no change that can be seen.
- A new game starts on half as much: about 2.3 MB of pictures instead of 5.4 MB, so the loading page goes in about half the time. The eight's walking pictures follow at once (until then anyone who sets off walks standing), and the rest load while the welcome is read.
- On a 120 or 144 Hz screen the game is drawn on every second frame, not two or more times as often for the same picture.

## 0.5.1 (2026-12-07)

- John's pocket watch and Sally's ribbon are no longer shown in the meadow, as Peter's honey and Anne's book are not.

## 0.5.0 (2026-12-07)

The first public release.

### Art

- The last art pack is in. John is now an old Black man with a cane, in every picture of him.
- Everyone holds the right gift and the right treasure at the cart, redrawn in the 0.5.0 art pack.
- The seller has a shadow, stands in line with the queue at the cart, and her side-on picture matches the rest of her (the bob, not the braid).
- The magenta box round John's waving pictures is gone.
- The covered trees, apple tree and fence now go grey with the ground round them instead of standing out as flat boxes.
- Sara's grave shows her name beside the poppy, and the smallest litter is drawn smaller.
- The book's plates are recut: each flower whole with its roots, centred, with nothing of its neighbours; the pressed treasure sits beside the flower, not on its head.
- The broken crate has a brown floor.
- John's wave is redrawn with a hand in every frame.
- New worn faces for the eight on the late days, with Rose's green eyes kept; Tom looks eager when well.
- The pond dries in stages over the nights after a flower near it is picked: low water, then mud, then dry.
- A ginger cat, and a picture of the seller from behind.
- A new sunflower plate, and the treasured things pressed in the book are drawn as book illustrations.
- Every roof is patched in its own material: blue slate, red and gold tiles in the meadow, red and grey slate in the street. The burnt-looking roof holes are not used.
- Only the pictures the game can show are kept: no worn pictures of anyone holding or carrying a gift, fiddling, knitting or sitting, and worn walks only the ways they go at the cart (about 210 pictures fewer, so the game loads less).

### The town

- The grey creeps out from where a flower was picked, over a few seconds, never all at once. Flowers still standing push it back a little round them and keep their own feet green, but do not stop it.
- As the seller leaves, the eight call goodbye to her in speech bubbles, one after another.
- Anne stands up and to the right of Rose's easel, away from the pond and John.
- The gifts at the cart are heaped on the road, above the grass.
- Peter stays at his hives instead of strolling.
- The eight wave the seller out standing a little further apart.
- The photo on the book's last page is square, and the cat sits in front of the eight.
- No meadow flower grows among the eight in the photo, and the photo is sharp.
- Lucy's seed bed keeps no hole when her sunflower is picked.
- Litter is smaller and never lies where a flower still stands; weeds grow there instead.
- The door of someone who goes without that day is not boarded up while they stand by it.
- Someone stepping back never stands behind Peter's hives.
- The day-five heap of gifts stays low, below the cart wheel's hub.

### Words

- Rewritten lines for Rose (days one to three), Tom (day four), Mary (days two to four; on day two she no longer sounds as if she were John's wife), Lucy (day four), Anne (day five) and Peter (days four and five), and the sugar rose's note. Peter's bees live in hives, plural, everywhere.
- A few more of the villagers' lines read more naturally.
- The old cast (John's wife Margaret, Anne's sister Beth) is gone from the remaining documents: John's wife is Sara, and Anne is Lucy's teacher.
- The daisy is named *Leucanthemum vulgare* (an ox-eye daisy) and the crocus *Crocus vernus*.
- A gift's note under the picture no longer ends with one word alone on its last line.

### Playing

- The game opens at once when it can. When it has to wait, a page of the book with the poppy's plate on it sways, with "Loading..." under it, and only after half a second; the pictures not needed for the first morning load behind the game.
- Opening the about panel pauses the game; the game also waits while the tab is hidden.
- Enter and Space work on the about panel's link; its buttons are easier to hit.
- The book's text never gets too small to read. Pressing the book (or Space, Enter or the right arrow) turns the page sooner.
- Speech bubbles have larger text, and the book's labels no longer crowd the plates on small screens.
- The "i" button is easier to see on the green meadow, and the about panel says who made the game.
- Grey copies of the pictures are made only when first needed, so the game starts sooner and uses less memory.
- Pictures, sounds and the art list are fetched fresh after each new version.

### The page

- A description, a favicon and a picture for links shared on social sites, with no one hidden behind a speech bubble.
- The game is now licensed CC BY-NC 4.0 (see `LICENSE`).

## 0.4.1 (2026-12-07)

- Published the rebuild to GitHub Pages from a version tag.

## 0.4.0 (2026-12-07)

- The rebuilt game: five days in a town, six flowers each morning, eight villagers at the cart each afternoon, the book at the end, and the towns repeating for ever.
