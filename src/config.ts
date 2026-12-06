export const W = 1376, H = 768;
export const DAYS = 5, PER_DAY = 6, QUEUE = 8, TOTAL = DAYS * PER_DAY;
export const FLOWER_TYPES = 6;
export const LUCY_FLOWER = 0;      // the flower in Lucy's patch: it can only be picked last
export const LUCY_BLOOM_DAY = 3;   // the day it is in bloom from
export const FADE_CURVE = 0.7;
export const PATCH_RADIUS = 200, PATCH_FADE_SECONDS = 2.5;
export const FADED = { contrast: 0.82, brightness: 0.8 };
export const PEOPLE_FADE = 0.6;          // villagers fade at 60% of the land's rate
export const PLAYER_SPEED = 270, VILLAGER_SPEED = 330, PICK_RADIUS = 62;
export const FLOWER_SPACING = 78;
export const WORN_COUNT = [0, 0, 2, 5, 8];
export const STREET_STAGE = [0, 0, 1, 2, 3];
export const BUTTERFLIES = [6, 4, 2, 0, 0];
export const CATS = [2, 1, 1, 0, 0];
export const LIVELINESS = [1, 1, 0.8, 0.5, 0.3];
export const AMBIENT_VOLUME = [1, 0.75, 0.5, 0.25, 0];
export const LIT_WINDOWS = [5, 4, 3, 2, 1];   // cottage windows lit at dusk: all, most, half, two, one
export const TOWNS = 3;
export const SAVE_KEY = 'flower-shop-save-v3';
export const FLOWER_SEED = 5;     // a town's flowers are placed with FLOWER_SEED + town
// The eight in the meadow each morning (src/life/people.ts, src/world/posts.ts).
export const PEOPLE_SEED = 401;       // a morning's talk is timed with PEOPLE_SEED + day
export const GREY_AVOID_RADIUS = 110; // people keep out of this circle round every picked flower: the patch's solid core
export const STAND_SEARCH = 160;      // px along the line from a post to its door searched for clear ground
export const PERSON_SPEED = 40;       // px a second: they walk slowly
export const GO_IN_FADE = 120;        // someone going indoors fades out once this near their door, over the time it takes to walk this far
export const TALK_PAIR_GAP = 90;      // two who talk on day one stand at most this far apart
export const TALK_GAP_MIN = 12, TALK_GAP_MAX = 20;   // seconds between one exchange and the next
export const BUBBLE_READ = 2, BUBBLE_READ_PER_CHAR = 0.06, BUBBLE_BEAT = 0.6;   // a bubble shows for 2 s + 0.06 s a letter; a beat before the reply
export const NEAR_BUBBLE = 150;       // a bubble said only when the seller is this close
export const BUBBLE_WRAP = 22;        // characters a row in a speech bubble
// How a town ends (src/ui/book.ts, src/scenes/leaving.ts, src/world/farewell.ts).
export const BOOK_LINE_MS = 7000;     // the book's last spread, "There are no more flowers.", before it closes
export const PRESSED_TILT = 24;       // degrees: a treasured thing pressed in the book lies turned up to half this either way
export const LEAVE_WAIT = 1.5, LEAVE_TRAVEL = 9, LEAVE_AFTER = 2;   // seconds: the eight wave, the cart rolls out, the road stays empty before the dusk
export const WAVE_HZ = 1.2, WAVE_BOB = 5, WAVE_LEAN = 0.14;         // a wave: bobs a second, px up at the top, radians of lean either way
export const WAVE_SETTLE = 1;         // seconds a wave takes to settle into standing once the waving stops
export const WAVE_SIDE_MIN = 20, WAVE_SIDE_MAX = 240, WAVE_SIDE_STEP = 8;   // px out from the road's middle tried for a waving place
export const WAVE_FIRST = 70, WAVE_STEP = 75;   // px back along the road from the cart's spot to the first place tried, then between places
export const WAVE_GAP = 40;           // no two of the eight wave from closer than this
export const REST_WALK_SPEED = 70;    // px a second: the eight coming out of their doors at the very end
export const REST_STAGGER = 0.7;      // seconds between one of them coming out and the next
export const REST_WAVE_ON = 3;        // seconds they keep waving once she has stopped and all eight are in place, before the picture stays
// The town's sound, in layers that live at places in the meadow (src/story/sound.ts, src/audio/layers.ts).
export const SOUND_REACH = {          // px from its place at which a layer can no longer be heard; full within a quarter of it
  fiddle: 420, needles: 260, singing: 340, murmur: 300, ticking: 90, bees: 320, water: 380, cat: 360,
};
export const BEES_NEAR = 250;         // px round Peter's post: the bees stay while any flower but Lucy's stands this near
export const SINGING_DAYS = 3;        // Lucy sings at her patch on days one to this
export const BELL_DAYS = 3;           // the far-off bell rings on days one to this
export const CAT_BEHIND = 110;        // px above the red cottage's door: the cat, somewhere behind the cottage
export const CART_SOUND = 0.5;        // at the cart every alive layer plays at this, wherever it lives
export const SOUND_TICK = 0.1;        // seconds between one setting of the layers and the next (10 Hz)
export const LAYER_FADE = 1.5;        // seconds a layer takes to cross-fade to a new level
export const LAYER_LEVEL = {          // each layer's loudness at level 1, under the master gain; all well under the voices
  birds: 0.4, wind: 0.05, bell: 0.035, ticking: 0.025, bees: 0.012,
  fiddle: 0.3, needles: 0.25, singing: 0.3, murmur: 0.25, water: 0.25, cat: 0.2,
};
export const BELL_MIN = 40, BELL_MAX = 70;   // seconds between one far-off bell and the next
