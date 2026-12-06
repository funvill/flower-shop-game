/**
 * The story as data, and the one place its words are edited. Nothing here is
 * chosen at random: the same person says the same line on the same day.
 * docs/01.script.md is written from this file by `npm run script`
 * (src/story/render.ts); tests/story.test.ts fails if the two drift apart.
 */

export type PersonId = 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7;

export interface Person {
  id: PersonId;
  name: string;
  /** Written under their plate in the book. */
  reason: string;
  /** Gift id of the one treasured thing they give up. */
  treasure: string;
  home: 'red' | 'blue' | 'yellow';
}

/** In sprite-id order (villagers.jpg, left to right). */
export const CAST: Person[] = [
  { id: 0, name: 'Lucy', reason: 'for my mom, who needs cheering up', treasure: 'kite', home: 'yellow' },
  { id: 1, name: 'Rose', reason: 'to look at something real', treasure: 'paintbox', home: 'blue' },
  { id: 2, name: 'Tom', reason: 'for Sally', treasure: 'fiddle', home: 'red' },
  { id: 3, name: 'Peter', reason: 'for the bees', treasure: 'honey', home: 'blue' },
  { id: 4, name: 'Anne', reason: 'for the schoolroom', treasure: 'book', home: 'yellow' },
  { id: 5, name: 'John', reason: 'for Sara', treasure: 'watch', home: 'red' },
  { id: 6, name: 'Mary', reason: "for my daughter's wedding table", treasure: 'booties', home: 'blue' },
  { id: 7, name: 'Sally', reason: 'for my bouquet', treasure: 'ribbon', home: 'yellow' },
];

/** Lucy: the one flower she grows herself is kept for her turn on the day it is picked (src/story/story.ts saleOrder). */
export const GROWER: PersonId = 0;

/** Anne, John and Sally stroll a little round their posts in the morning; the others are busy where they stand. */
export const STROLLERS: PersonId[] = [4, 5, 7];

/** How each person looks and sounds on the street, by id. Never shown as words. */
export interface Bearing {
  /** Their voice in the dialogue box, Hz. */
  pitch: number;
  /** A child fidgets twice as fast. */
  child: boolean;
  /** 0 wears first: the oldest look worn soonest, the child last (WORN_COUNT says how many a day). */
  wornRank: number;
  /** Seconds a breath takes, and a slow shift of weight; all different, so nobody moves in step. */
  breathPeriod: number;
  shiftPeriod: number;
}

export const BEARING: Bearing[] = [
  { pitch: 420, child: true, wornRank: 7, breathPeriod: 2.4, shiftPeriod: 5.0 },     // Lucy
  { pitch: 330, child: false, wornRank: 5, breathPeriod: 3.3, shiftPeriod: 6.2 },    // Rose
  { pitch: 250, child: false, wornRank: 6, breathPeriod: 2.7, shiftPeriod: 4.6 },    // Tom
  { pitch: 200, child: false, wornRank: 3, breathPeriod: 3.6, shiftPeriod: 6.8 },    // Peter
  { pitch: 300, child: false, wornRank: 2, breathPeriod: 2.55, shiftPeriod: 5.5 },   // Anne
  { pitch: 180, child: false, wornRank: 1, breathPeriod: 3.15, shiftPeriod: 4.9 },   // John
  { pitch: 280, child: false, wornRank: 0, breathPeriod: 2.85, shiftPeriod: 6.5 },   // Mary
  { pitch: 360, child: false, wornRank: 4, breathPeriod: 3.45, shiftPeriod: 5.8 },   // Sally
];

export interface Gift {
  id: string;
  /** Placeholder art label. */
  label: string;
  /** What it is, for the script document only; never shown in the game. */
  note: string;
}

/** Every gift, named here once: the eight small gifts, then the treasured things in cast order. */
export const GIFTS: Gift[] = [
  { id: 'invitation', label: 'invite', note: 'an invitation to the wedding, written by hand' },
  { id: 'sugar-rose', label: 'sugar rose', note: 'a sugar rose off the wedding cake she is practicing' },
  { id: 'apple', label: 'apple', note: 'an apple from the tree Sara planted' },
  { id: 'mittens', label: 'mittens', note: 'mittens she knitted before she started on the booties' },
  { id: 'painting', label: 'painting', note: 'a small painting of the cart' },
  { id: 'paper-flower', label: 'paper flower', note: 'a paper flower the schoolchildren made' },
  { id: 'candle', label: 'candle', note: 'a beeswax candle from his hives' },
  { id: 'seeds', label: 'seeds', note: 'a twist of her extra flower seeds' },
  { id: 'kite', label: 'kite', note: 'the kite her mother gave her' },
  { id: 'paintbox', label: 'paint box', note: 'her paint set' },
  { id: 'fiddle', label: 'fiddle', note: "his father's fiddle" },
  { id: 'honey', label: 'honey', note: 'the last jar of honey, meant for the wedding cake' },
  { id: 'book', label: 'book', note: 'her book of pressed flowers, every flower in the town named' },
  { id: 'watch', label: 'watch', note: 'the pocket watch Sara gave him on their wedding day' },
  { id: 'booties', label: 'booties', note: 'the baby booties, one finished, the needles still in the other' },
  { id: 'ribbon', label: 'ribbon', note: "her mother's lace ribbon, her something borrowed" },
];

export interface Turn {
  person: PersonId;
  /** What they say; null means a nod. */
  line: string | null;
  gift: string | null;
  /** The seller's apology; set only for the two who go without. */
  apology: string | null;
  /** After their answer, something more she says to one who goes without, and what they tell her. */
  more?: { seller: string; reply: string };
  /** Someone further back in the queue they hand their flower to; skipped if that person is not still waiting. */
  passesTo?: PersonId;
  /** A stage direction for the script document only; never shown in the game. */
  stage?: string;
}

export interface Bubble {
  person: PersonId;
  to: PersonId | null;
  line: string;
  /** Said only when the seller comes close. */
  near: boolean;
  /** A stage direction for the script document only; never shown in the game. */
  how?: string;
}

export interface DayScript {
  /** Length 8, in order; the first six are served. */
  queue: Turn[];
  bubbles: Bubble[];
  /** Who is out in the meadow that morning. */
  out: PersonId[];
}

const T = (person: PersonId, line: string | null, gift: string | null, stage?: string): Turn =>
  ({ person, line, gift, apology: null, ...(stage ? { stage } : {}) });
const W = (person: PersonId, apology: string, line: string, more: [seller: string, reply: string] | null = null, stage?: string): Turn =>
  ({ person, line, gift: null, apology, ...(more ? { more: { seller: more[0], reply: more[1] } } : {}), ...(stage ? { stage } : {}) });
const B = (person: PersonId, to: PersonId | null, line: string, near = false, how?: string): Bubble =>
  ({ person, to, line, near, ...(how ? { how } : {}) });

// Ids: Lucy 0, Rose 1, Tom 2, Peter 3, Anne 4, John 5, Mary 6, Sally 7.
// Who they are (Revision 7): Tom and Sally marry on day five; Mary is Sally's mother and knits for the baby nobody
// is told about; Peter, the beekeeper, is Tom's brother and best man; John's wife Sara lies in the meadow; Anne
// teaches the town's children and keeps the book of its flowers; Rose paints; Lucy grows her own flower for her mom.
export const SCRIPT: DayScript[] = [
  // Day one
  {
    queue: [
      T(0, "A flower shop! Can I have one for my mom? She's been working so hard lately.", null),
      T(2, "One for Sally. We're getting married in five days! You have to come.", 'invitation'),
      T(7, "For my bouquet! This town is so pretty in summer with all the flowers. Here, a sugar rose. I'm practicing the wedding cake.", 'sugar-rose'),
      T(5, 'Sara loved the red ones. Fifty summers we had together. Here, an apple from the tree she planted when we moved here.', 'apple'),
      T(6, "My daughter Sally is getting married! One for the table. Take these mittens. I'm making booties for someone special.", 'mittens'),
      T(4, 'One for the schoolroom. Every flower in this town is in my book. I want the children to see a real one.', null),
      W(3, "I'm so sorry. That was the last one.", "That's okay. The bees can wait a day. They're patient.",
        ['Do you keep many bees?', 'Four hives. Our dad kept them before me. Tom got his fiddle, I got his bees.']),
      W(1, "I'm sorry. I'm all out today.", "Then I'll paint your cart instead. It's the prettiest thing on the street.",
        ['Have you painted here long?', 'Three summers. I came out from the city for a week and never went back.']),
    ],
    bubbles: [
      B(0, null, "I planted these myself! Mom got me a kite too. I'm still learning how to make it fly.", true, 'by her patch, when the seller comes near'),
      B(2, 7, "Listen, Sal. I've almost got the hard part.", false, 'fiddle under his chin'),
      B(7, 2, "You've almost had it since spring. Play it again."),
      B(5, 6, 'My watch still keeps time. Sara always knew the perfect gift. I miss her.', false, 'winding his watch'),
      B(6, 5, "Little booties. Don't ask me who for. I promised I wouldn't tell.", false, 'knitting'),
      B(3, null, "Listen to them. Busy as anything today. Wedding honey, for my little brother.", false, 'by his hive, to nobody'),
      B(1, 4, "I moved here for the light and the color of this place. I still can't get the yellow quite right.", false, 'at her easel'),
      B(4, 1, 'The children can name every flower you paint. Lucy knows them all already.'),
    ],
    out: [0, 1, 2, 3, 4, 5, 6, 7],
  },
  // Day two
  {
    queue: [
      T(5, 'We still talk every day. Well, I do most of the talking. I put flowers by her stone in the meadow. One more, please.', null),
      T(1, "You saved me one! I haven't sold a painting all year. This one's yours.", 'painting'),
      T(4, 'The children drew it all morning. They made you this.', 'paper-flower'),
      T(3, "I set it by the hives so they don't have to fly so far. Not as many flowers as there used to be. Here, a candle from their wax.", 'candle'),
      T(0, "Mine aren't up yet. Here's some of my extra seeds. Mom's been sad. I hope this flower cheers her up.", 'seeds'),
      T(7, "One for my hair. I'm trying it with the veil. There used to be so many flowers by the road.", null),
      W(6, "I'm sorry, Mary. They're all gone.", "That's all right, hon. Save me one for the wedding.",
        ['You must be so proud of her.', "I am. She'll wear my lace ribbon in her hair. I wore it at my own wedding."]),
      W(2, "I'm sorry, Tom. Not one left.", "That's okay. I'll play her something instead. I'm terrible at it, but hopefully she'll laugh.",
        ['Was that your fiddle I heard this morning?', "My dad's. He played at every wedding in this town. I want to play at mine."]),
    ],
    bubbles: [
      B(0, null, 'Grow. Grow. Please grow.', false, 'at her patch'),
      B(2, 7, 'Dad made it sound so easy.'),
      B(7, 2, "You don't quit when things are hard. That's why I love you."),
      B(5, 2, "We were married right here, son. Bring her flowers even when there's no reason."),
      B(6, 5, 'Fewer flowers by the gate this year. Have you noticed?'),
      B(3, null, "They're flying farther out today.", false, 'to nobody'),
    ],
    out: [0, 1, 2, 3, 4, 5, 6, 7],
  },
  // Day three
  {
    queue: [
      T(2, "Weddings are so expensive. Take my dad's fiddle. I'll never be as good as he was. The flowers are for Sally.", 'fiddle'),
      T(6, "I knitted these for the baby, but it's been so dark these days. The flowers will cheer everyone up.", 'booties'),
      T(1, "My paintings will never be as good as the real flowers. I'm not sure why I tried. Take my paint set.", 'paintbox'),
      T(0, "My flower bloomed! It's going to be so pretty. But my mom still likes yours the best.", null),
      T(7, "Is that Tom's fiddle? He never said a word. Two more days. I just want it perfect for him.", null),
      T(3, "That's Dad's fiddle. Tom gave it up? The bees come back lighter every day. I promised them honey for the cake.", null),
      W(5, "I'm so sorry, John.", "I promised her she'd never be without flowers. She'll understand. She always did.",
        ['Tell me about her.', 'She planted half this meadow. She said a town should have more flowers than people.']),
      W(4, "I'm sorry. I wish I had one.", "It's kind of you to wish it. I'll teach the kids about flowers from the pictures today.",
        ['How many children do you teach?', "Eleven this year. Lucy's the youngest, and she knows every name in the book."]),
    ],
    bubbles: [
      B(0, null, 'Look! Look! It bloomed!', true, 'standing by her flower'),
    ],
    out: [0, 1, 2, 3, 4, 7],
  },
  // Day four
  {
    queue: [
      T(4, "Twenty years of pressing flowers. There's nothing left to add. You keep it, so somebody remembers.", 'book'),
      T(5, "She gave me this watch on our wedding day. I can't go to her empty-handed again.", 'watch'),
      T(7, "This was Mom's ribbon, for my hair. My something borrowed. But the meadow's so bare. I'd rather carry flowers.", 'ribbon'),
      T(1, "I'm not sure what I'm doing here anymore. It doesn't feel as good as it used to. I think I'm going to move back to the city.", null, 'she holds out empty hands'),
      T(2, "Tomorrow's the day! I've got nothing left to trade. I just want it to be perfect for her.", null, 'he holds out empty hands'),
      T(6, 'Bless you, hon. The town used to be so bright with flowers in the summer. It\'s going to be so hard for the kids.', null, "she pats the seller's hand"),
      W(0, "I'm sorry, Lucy.", "That's okay. Mom doesn't come outside much now. I'll show her mine.",
        ['Is your mom all right?', "She's just tired. She used to fly the kite with me. Now she watches from the window."]),
      W(3, "I'm sorry.", "It's so quiet at the hives. They've got nowhere to go. Never mind.",
        ['Will they come back?', "Bees go where the flowers are. I can't be angry at them for that."]),
    ],
    bubbles: [],
    out: [0, 4, 3],
  },
  // Day five
  {
    queue: [
      T(3, "The last jar. The bees are gone. There's not enough for the wedding cake. You should have it.", 'honey'),
      T(4, "Only three children came to school today. I'll put this on my desk where they can see it.", null),
      T(6, "For the wedding table. One flower will have to do. It's still my daughter's day.", null),
      T(1, 'One last look at something real before I pack. Thank you for all of them.', null),
      { person: 2, line: 'For Sally.', gift: null, apology: null, passesTo: 7, stage: 'he gives his flower to Sally in the queue' },
      // Lucy is the last one served in the town, and the flower kept for her is the one she grew (saleOrder).
      T(0, 'Somebody took my flower. I looked everywhere. I need a flower to cheer up my mom. You can have my kite.', 'kite', 'the last flower on the cart is her own'),
      W(7, "I'm sorry.", 'One is plenty. He gave me his.',
        ['I hope it is a lovely day.', "It will be. No music and no cake, but he'll be there. That's the part I wanted."], "holding Tom's flower"),
      W(5, "I'm sorry, John.", "Thank you for all of them. She would have liked you. I'll just sit with her today."),
    ],
    bubbles: [],
    out: [],
  },
];

/** Prose for the script document only (docs/01.script.md); none of it is shown in the game. */
export const DOC = {
  queue: 'The queue is in this order every day it is played. The last two go without.',
  more: 'When someone goes without, she says a little more to them, and they tell her something of themselves. John, the last of all, is left to go.',
  afterQueue: [
    // Said first, from the queues above: who goes without, and who more than once (src/story/render.ts).
    'Sally, the bride, goes without on her wedding day. John goes without on the last day there are flowers.',
    'Each person gives her exactly two things in a town: first one small gift with a purpose, on day one or two, then their treasured thing. Any other time they are served, they give nothing.',
  ],
  /** One per day: how the day feels, and what the meadow is like when nobody speaks. */
  days: [
    { intro: 'The fullest day. Everyone has their treasured thing. The meadow is loud with small talk.', silent: '' },
    { intro: 'Still warm. A little less talk in the meadow.', silent: '' },
    { intro: "Lucy's flower has bloomed. Mary and John stay indoors; the others are out, but only Lucy talks in the meadow now. The first treasured things are given, and Sally and Peter see Tom's fiddle on the cart.", silent: '' },
    { intro: "Shorter lines. Only Lucy, Anne and Peter are out; Tom's doorstep and Rose's easel are empty. At the cart Rose, Tom and Mary have nothing left to give, and hold out empty hands.", silent: 'Nobody speaks.' },
    { intro: 'The wedding day. Everyone served still has something to say. Lucy, who found her flower gone, is the last one served, and is sold her own flower.', silent: 'Nobody is out. One flower is left when she comes to it.' },
  ],
  book: 'Under each plate, in small script, the reason one of them gave:',
};
