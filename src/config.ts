/**
 * Every number an owner would retune by feel: pacing, distances, speeds,
 * volumes and counts, grouped by the scene they belong to. Seconds unless the
 * name ends in _MS (milliseconds); px are on the 1376 x 768 stage. Drawing
 * geometry, colours, the motion of the code-drawn creatures (butterflies,
 * cats, grass) and the recipes of synthesised sounds stay beside their code.
 * No imports and no DOM: the tests read this file in Node.
 */

// ---- The game's shape ----
export const W = 1376, H = 768;
export const MAX_FPS = 60;        // drawn at most about this often, on whole frames of the screen: a 120 or 144 Hz screen draws every second frame (0: every frame)
export const DAYS = 5, PER_DAY = 6, QUEUE = 8, TOTAL = DAYS * PER_DAY;
export const FLOWER_KINDS = 37;   // kinds of flower (src/content/names.ts): no two in a town's meadow are alike
export const LUCY_FLOWER = 0;      // the flower in Lucy's patch: picked only on the last day, or once every other is gone
export const LUCY_TYPE = 6;         // its kind: there is only ever one of it
export const LUCY_BLOOM_DAY = 3;   // the day it is in bloom from

// ---- The town fading, day by day ----
export const FADE_CURVE = 0.7;
// The grey round a picked flower: its full reach, and how long it takes to spread there from the flower, starting
// PATCH_SPREAD_FROM of the way out and greying its middle in the first half of that time.
export const PATCH_RADIUS = 200, PATCH_FADE_SECONDS = 6, PATCH_SPREAD_FROM = 0.05;
// A flower still in the ground defends weakly against the grey (src/render/fade.ts greyAt): fully at its foot, out to
// KEEP_NEAR's radius, so the grey never creeps up on the flower itself; and a little further out, to KEEP_FAR's, which
// slows the grey but never stops it. A picked flower's own defence fades as its grey spreads, so nothing snaps.
export const KEEP_NEAR = { radius: 36, strength: 1 }, KEEP_FAR = { radius: 130, strength: 0.35 };
export const FADED = { contrast: 0.82, brightness: 0.8 };
export const PEOPLE_FADE = 0.6;          // villagers fade at 60% of the land's rate
export const STREET_STAGE = [0, 0, 1, 2, 3];
export const BUTTERFLIES = [6, 4, 2, 0, 0];
export const CATS = [2, 1, 1, 0, 0];
/** Sara's apple tree, day by day: 0 in leaf and fruit, 1 bare with its last apples, 2 dead. */
export const APPLE_TREE = [0, 0, 1, 1, 2];
/** The town's other trees, day by day: 0 in leaf as painted, 1 bare and dead. */
export const TREE_STAGE = [0, 0, 1, 2, 2];   // the other trees: in leaf, thinning, bare (the street's turn bare at 2)
export const LIVELINESS = [1, 1, 0.8, 0.5, 0.3];
export const AMBIENT_VOLUME = [1, 0.75, 0.5, 0.25, 0];
export const FROG_DAYS = 1;            // a frog sits on the pond for this many days from the first; then it is gone

// ---- The arrival: the cart rolls into a town (src/render/meadow.ts) ----
// Seconds from the start: the cart travels in until ARRIVAL_TRAVEL, parks (closed) until ARRIVAL_PARKED,
// unfolds its awning until ARRIVAL_UNFOLD, and she steps away from beside it until ARRIVAL_TOTAL.
export const ARRIVAL_TRAVEL = 10, ARRIVAL_PARKED = 10.6, ARRIVAL_UNFOLD = 11.3, ARRIVAL_TOTAL = 12.3;

// ---- The meadow in the morning (src/scenes/meadow.ts) ----
export const PLAYER_SPEED = 270, PICK_RADIUS = 62;
export const FLOWER_SPACING = 78;
export const FLOWER_SEED = 5;          // a town's flowers are placed with FLOWER_SEED + town
export const PICK_FLIGHT_SECONDS = 0.6;   // a picked flower's flight up to the top right
export const PICK_FLIGHT_ARC = 0.18;      // that flight's rise, as a share of the distance flown
export const RETURN_PAUSE = 0.5;       // with six picked, she waits this long (and for the last to land) before walking back to the cart
export const RETURN_GIVE_UP = 20;      // seconds after which she is put at the cart, so the day never hangs
export const LAST_MORNING_HOLD = 6;    // the grey last morning, her at the cart, held this long before the dusk
// On that last morning she looks one way and the other for any flower left: from these seconds into the hold she faces this way.
export const LAST_MORNING_LOOKS: [number, 'front' | 'left' | 'right'][] = [[0, 'front'], [1.2, 'left'], [2.5, 'right'], [3.8, 'front']];

// ---- The eight in the meadow each morning (src/life/people.ts, src/world/posts.ts) ----
export const KITE_SEED = 601;         // her tries are timed with KITE_SEED + day
export const PEOPLE_SEED = 401;       // a morning's talk is timed with PEOPLE_SEED + day
export const GREY_AVOID_RADIUS = 110; // people keep out of this circle round every picked flower: the patch's solid core
export const STAND_SEARCH = 160;      // px along the line from a post to its door searched for clear ground
// Nobody stands within this of where someone else stands (px across, px up or down: an ellipse as wide as a person
// and as tall as one), so two are never drawn one on the other.
export const STAND_APART_X = 64, STAND_APART_Y = 112;
export const PERSON_SPEED = 40;       // px a second: they walk slowly
export const GO_IN_FADE = 120;        // someone going indoors fades out once this near their door, over the time it takes to walk this far
export const TALK_GAP_MIN = 12, TALK_GAP_MAX = 20;   // seconds before the same exchange is said again
export const TALK_PAUSE = 1.2;        // seconds of quiet between one exchange and the next anywhere in town: only one shows at a time
export const STROLL_RADIUS = 70;      // px from their place the strollers wander (less up and down the screen)
export const STROLL_REST_MIN = 4, STROLL_REST_MAX = 9;   // seconds a stroller stands before setting off again
// Lucy trying to fly her kite at her post (src/life/kite.ts), while she still has it. Seconds: it stays in her hand
// KITE_REST_MIN to KITE_REST_MAX between tries, climbs for KITE_CLIMB, hangs for KITE_HANG, flutters down for KITE_FALL,
// lies on the grass for KITE_ON_GRASS and is gathered up over KITE_GATHER.
export const KITE_REST_MIN = 3, KITE_REST_MAX = 7, KITE_CLIMB = 1.6, KITE_HANG = 1.3, KITE_FALL = 1.8, KITE_ON_GRASS = 1.2, KITE_GATHER = 0.6;
export const KITE_HEIGHT = 80, KITE_DRIFT = 64;   // px above her hand and away from her at the top of her best try
// Speech bubbles (src/ui/bubble.ts, src/life/people.ts).
export const BUBBLE_READ = 2, BUBBLE_READ_PER_CHAR = 0.06, BUBBLE_BEAT = 0.6;   // a bubble shows for 2 s + 0.06 s a letter; a beat before the reply
export const NEAR_BUBBLE = 150;       // a bubble said only when the seller is this close
export const BUBBLE_WRAP = 26;        // characters a row in a speech bubble

// ---- The cart in the afternoon: one turn in the queue (src/scenes/street.ts) ----
export const VILLAGER_SPEED = 330;    // px a second: the queue walking in, shuffling up and leaving
export const TURN_FIRST_BEAT = 0.4;   // the one at the front stands this long before speaking
export const TURN_SAD_BEAT = 0.7;     // after her apology, before the one going without answers
export const TURN_MORE_BEAT = 0.5;    // after their answer, before she says a little more to them
export const TURN_GONE_BEAT = 0.7;    // a sale: the flower's way from the shelf to their hands
export const TURN_HEART_SECONDS = 1.5;   // their thanks (petals rising from their hands) or, for one going without, a tear drop, last this long
export const TURN_HEART_BEAT = 0.6;   // after the petals appear, before the turn goes on
export const TURN_AFTER_SALE = 1.6;   // a sale with no gift: from the petals to the turn going on
export const TURN_AFTER_NONE = 0.3;   // no flower left for them: after their words, before they go
export const TURN_AFTER_GIFT = 0.3;   // after a gift lands on the heap, before the flower is handed over
export const TURN_LEAVE_BEAT = 1.0;   // after one turns to go, before the next at the front begins
export const GIFT_FLIGHT_SECONDS = 0.9, GIFT_FLIGHT_ARC = 90;   // a gift's arc down to its place on the cart, and its rise in px
// Before that it is held up to be seen: GIFT_SHOW_IN seconds out of their hand to the middle, growing to GIFT_SHOW_PX across
// (four times its painted 64), held there over its line for GIFT_SHOW_HOLD seconds (a press lets it go sooner).
export const GIFT_SHOW_IN = 0.4, GIFT_SHOW_HOLD = 3, GIFT_SHOW_PX = 256;
// How big each gift is beside the others, on the heap, in a hand and in the air: times the 44 px square an apple fills.
// A treasured thing stays big enough to be someone's treasure; a gift not named here is 1.
export const GIFT_SIZE: Record<string, number> = {
  watch: 0.75, seeds: 0.8, 'sugar-rose': 0.85, booties: 0.85, invitation: 0.95, candle: 1, honey: 1, 'paper-flower': 1,
  mittens: 1.1, ribbon: 1.1, paintbox: 1.3, book: 1.3, painting: 1.5, fiddle: 1.4, kite: 1.4,
};
export const GIFT_SHOW_FADE = 0.25;   // seconds its card and line take to appear and to go
export const NOD_SECONDS = 0.7;       // a nod instead of words
export const OFFER_SECONDS = 0.6;     // nothing left to give: empty hands held out to her
export const PASS_GAP = 78;           // px short of the one they pass their flower to that the giver stops
export const PASS_SECONDS = 0.6, TURN_AFTER_PASS = 0.4;   // the flower going hand to hand, and the beat after
// After the last one leaves: a beat before the dusk.
export const DUSK_CLOSE_BEAT = 0.6;
// Waiting in the queue, at full liveliness: a hop every HOP_MIN to HOP_MAX seconds, and on its own timer
// (OTHER_MIN to OTHER_MAX) a toe bounce or a lean of the head. Each: px, and how many seconds it lasts.
export const HOP_MIN = 3, HOP_MAX = 6, HOP_PX = 12, HOP_SECONDS = 0.4;
export const OTHER_MIN = 4, OTHER_MAX = 8, TOE_PX = 5, TOE_SECONDS = 0.5, LEAN_PX = 3, LEAN_SECONDS = 1.4;
export const CHILD_RATE = 2;          // a child (BEARING in src/story/script.ts) fidgets this many times as often

// ---- Between scenes: the dark (src/ui/overlays.ts, src/main.ts) ----
// The three CSS fades below are set on the stage at start-up (src/ui/overlays.ts setFades); index.html has no copy.
export const DUSK_FADE_MS = 2400;     // the stage fading to dark, or back
export const DUSK_SETTLE_MS = 100;    // the scene changes this long after the fade is over (the spike waited a touch longer)
export const ASK_FADE_MS = 2000;      // a button's layer ("Open a flower shop", the next town) fading in or out
export const DARK_PAUSE_MS = 1200;    // between days, in the dark

// ---- The dialogue box (src/ui/dialogue.ts) ----
export const TYPE_MS = 30;            // a line types itself out at this many ms a letter
export const MIN_READ_MS = 350;       // the whole line stays up at least this long before a press moves on (the box fades in over 0.4 s)

// ---- The ending: the book (src/scenes/ending.ts, src/ui/book.ts) ----
export const BOOK_BEFORE_MS = 800;    // in the dark after the last morning, before the book opens
export const BOOK_FADE_MS = 3000;     // the book fading in, and out; the button comes once it has gone
export const BOOK_FIRST_SPREAD_MS = 7500;   // the first spread, open, before the first page turns
export const BOOK_FLIP_MS = 2200;     // a page turning over
export const BOOK_FLIP_SETTLE_MS = 100;     // after a turn, before the next spread's reading time starts
export const BOOK_READ_MS = 6000;     // each spread of plates
export const BOOK_TILT = 14;          // degrees: a pressed flower lies turned up to half this either way
export const END_LINE_FADE_MS = 1800; // "There are no more flowers." fading in, and out, in the dark before the book
export const END_LINE_MS = 4500;      // the line held, fully shown, before it fades and the book opens
export const BOOK_LOOK_SEED = 21;     // the same tilt of each plate every time
export const PRESSED_SEED = 22;       // the same slight turn of each pressed gift every time
export const PRESSED_TILT = 24;       // degrees: a treasured thing pressed in the book lies turned up to half this either way

// ---- The leaving shot (src/scenes/leaving.ts, src/world/farewell.ts) ----
export const LEAVE_WAIT = 1.5, LEAVE_TRAVEL = 9, LEAVE_AFTER = 2;   // seconds: the eight wave, the cart rolls out, the road stays empty before the dusk
// Their goodbyes (FAREWELLS in src/story/script.ts): the first this long into the shot, the next this long after, each shown this long.
export const FAREWELL_FROM = 0.6, FAREWELL_EVERY = 1.15, FAREWELL_SECONDS = 2.8;
// Tom fiddling and Mary knitting at their posts in the meadow, once their pictures are made (assets/pack 01, 02):
// pictures a second, and how tall Mary on her bench is drawn against her standing height.
export const FIDDLE_FPS = 3, KNIT_FPS = 2, KNIT_SCALE = 0.86;
/** How big the street's cats are drawn against their pictures' size: about a fifth of a grown-up's height. */
export const STREET_CAT_SCALE = 0.62;
// While they wave their body moves a little with it: a lift of up to WAVE_BOB_PX with each swing of the hand, and a
// slow sway from side to side of WAVE_SWAY_PX, once every WAVE_SWAY_SECONDS (each in their own time).
export const WAVE_BOB_PX = 2, WAVE_SWAY_PX = 2, WAVE_SWAY_SECONDS = 1.8;
export const WAVE_FPS = 4;    // a wave: its pictures a second (raised, out, in, out); were they missing, a rise on the toes of this many px
// The photo on the book's last page (src/render/photo.ts), of everyone before the cottage with the pond in front: the
// side of the square of meadow it shows, how far above the door its top is, how wide it is made, how far apart the
// eight stand, and how far before the door each of the two rows stands.
export const PHOTO_SIDE = 380, PHOTO_ABOVE_DOOR = 140, PHOTO_WIDTH = 3 * PHOTO_SIDE, PHOTO_SPACING = 52, PHOTO_ROWS = [44, 88];
// The ground the group stands on in the photo, kept clear of flowers: this far beyond the outer places, either side and above.
export const PHOTO_CLEAR = { x: 52, y: 20 };
export const PHOTO_CAT = { dx: -24, dy: 132, scale: 0.72 };   // the cat sitting in front of them in the photo: from the door, and its size
export const CART_WHEEL_PX = 12, CART_BUMP_EVERY = 34, CART_BUMP_PX = 3, CART_ROCK = 0.014;   // the cart rolling out: a jolt every so many px of road, how high, and radians it rocks either way
export const DUST_EVERY = 0.14, DUST_SECONDS = 1.1, DUST_GROW = 16;       // dust behind its wheels: seconds between puffs, how long one hangs, px it spreads
export const WAVE_SIDE_MIN = 20, WAVE_SIDE_MAX = 240, WAVE_SIDE_STEP = 8;   // px out from the road's middle tried for a waving place
export const WAVE_FIRST = 70, WAVE_STEP = 75;   // px back along the road from the cart's spot to the first place tried, then between places
export const WAVE_GAP = 40;           // no two of the eight wave from closer than this
export const WAVE_APART_X = 56, WAVE_APART_Y = 84;   // nor from so close one hides the other: this far across, or this far up or down

// ---- Sound: the voices and the small sounds (src/audio/sound.ts) ----
export const MUMBLE_VOLUME = 0.035;   // a villager's blip as their line types
export const CHIME_VOLUMES = [0.05, 0.04, 0.025];   // a sale's chime: its three notes, low to high
export const PLUCK_VOLUME = 0.04;     // a flower picked
export const PAGE_TURN_VOLUME = 0.05; // a page of the book turning

// ---- Sound: the town, in layers that live at places in the meadow (src/story/sound.ts, src/audio/layers.ts) ----
export const SOUND_REACH = {          // px from its place at which a layer can no longer be heard; full within a quarter of it
  fiddle: 460, needles: 260, singing: 340, ticking: 90, bees: 320, water: 380, cat: 360, frog: 190,
};
export const BEES_MAX = 6;            // bees drawn round Peter's hive at most (two for each flower still near it)
export const BEES_NEAR = 250;         // px round Peter's post: the bees stay while any flower but Lucy's stands this near
export const SINGING_DAYS = 3;        // Lucy sings at her patch on days one to this
export const BELL_DAYS = 3;           // the far-off bell rings on days one to this
export const CAT_BEHIND = 110;        // px above the red cottage's door: the cat, somewhere behind the cottage
export const CART_SOUND = 0.5;        // at the cart every alive layer plays at this, wherever it lives
export const SOUND_TICK = 0.1;        // seconds between one setting of the layers and the next (10 Hz)
export const LAYER_FADE = 1.5;        // seconds a layer takes to cross-fade to a new level
export const LAYER_LEVEL = {          // each layer's loudness at level 1, under the master gain; all well under the voices
  birds: 0.4, wind: 0.05, bell: 0.035, ticking: 0.025,
  fiddle: 0.15, needles: 0.25, singing: 0.3, water: 0.25, cat: 0.2, bees: 0.09,   // these six from their recordings
  frog: 0.16,
};
export const STAND_IN_LEVEL = {       // the same six made in code while their recordings are missing, in place of the levels above
  fiddle: 0.03, needles: 0.02, singing: 0.015, water: 0.04, cat: 0.03, bees: 0.05,
};
export const TOUCH_CROAK = 0.16, TOUCH_MEOW = 0.05;   // the frog's croak and a cat's meow when one is pressed, under the master gain
export const BELL_MIN = 40, BELL_MAX = 70;   // seconds between one far-off bell and the next
export const SOUND_REST = {           // seconds of quiet, at least and at most, after a phrase, a run of stitches, a drip, a meow, a croak, a "bzz bzz"
  fiddle: [2, 5], needles: [0.8, 4], singing: [3, 9], water: [0.3, 2.5], cat: [30, 80], frog: [6, 14], bees: [0.5, 2.2],
} as const;
export const FIDDLE_AGAIN = 0.65;     // how often Tom goes at the same tune again, 0 to 1, and not on to another
export const SOUND_PROMPT_LEVEL = 0.4;   // the fiddle and the frog make their first sound once she hears them this well (0 to 1), so it meets her as she comes near
export const SOUND_PROMPT_GAP = 3;    // seconds after such a sound before stepping away and back can set off another

// ---- The saved game ----
export const SAVE_VERSION = 6;        // bump whenever the saved game's shape changes
export const SAVE_KEY = `flower-shop-save-v${SAVE_VERSION}`;
