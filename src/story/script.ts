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
  { id: 1, name: 'Rose', reason: 'so I can keep them', treasure: 'paintbox', home: 'blue' },
  { id: 2, name: 'Tom', reason: 'for Sally', treasure: 'fiddle', home: 'red' },
  { id: 3, name: 'Peter', reason: "for Mom's window", treasure: 'honey', home: 'blue' },
  { id: 4, name: 'Anne', reason: "for Beth, who can't leave her bed", treasure: 'book', home: 'yellow' },
  { id: 5, name: 'John', reason: 'for Margaret', treasure: 'watch', home: 'red' },
  { id: 6, name: 'Mary', reason: "for a kitchen that's too quiet", treasure: 'knitting', home: 'blue' },
  { id: 7, name: 'Sally', reason: 'for my bouquet', treasure: 'ribbon', home: 'yellow' },
];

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
  { id: 'apple', label: 'apple', note: 'an apple from the tree Margaret planted' },
  { id: 'mittens', label: 'mittens', note: 'mittens she knitted, with nobody to wear them' },
  { id: 'painting', label: 'painting', note: 'a small painting of the cart' },
  { id: 'paper-flower', label: 'paper flower', note: 'a paper flower Beth folded in bed' },
  { id: 'candle', label: 'candle', note: 'a beeswax candle from his hives' },
  { id: 'seeds', label: 'seeds', note: 'a twist of her flower seeds' },
  { id: 'kite', label: 'kite', note: 'her kite' },
  { id: 'paintbox', label: 'paint box', note: 'her paint box' },
  { id: 'fiddle', label: 'fiddle', note: 'his fiddle' },
  { id: 'honey', label: 'honey', note: 'the honey' },
  { id: 'book', label: 'book', note: 'the book of stories' },
  { id: 'watch', label: 'watch', note: 'his pocket watch' },
  { id: 'knitting', label: 'knitting', note: 'the half-finished blue scarf, needles still in it' },
  { id: 'ribbon', label: 'ribbon', note: 'the lace ribbon' },
];

export interface Turn {
  person: PersonId;
  /** What they say; null means a nod. */
  line: string | null;
  gift: string | null;
  /** The seller's apology; set only for the two who go without. */
  apology: string | null;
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
const W = (person: PersonId, apology: string, line: string, stage?: string): Turn =>
  ({ person, line, gift: null, apology, ...(stage ? { stage } : {}) });
const B = (person: PersonId, to: PersonId | null, line: string, near = false, how?: string): Bubble =>
  ({ person, to, line, near, ...(how ? { how } : {}) });

// Ids: Lucy 0, Rose 1, Tom 2, Peter 3, Anne 4, John 5, Mary 6, Sally 7.
export const SCRIPT: DayScript[] = [
  // Day one
  {
    queue: [
      T(0, "A flower shop! Can I get one for my mom? She's so tired.", null),
      T(2, "One for Sally. We're getting married! You have to come.", 'invitation'),
      T(7, "For my bouquet. Here, a sugar rose. I'm practicing the cake.", 'sugar-rose'),
      T(5, 'Margaret loved the red ones. Here, an apple from her tree.', 'apple'),
      T(6, "For the kitchen. It's too quiet there. Take these mittens.", 'mittens'),
      T(4, "My sister can't leave her bed. This is the meadow, for her.", null),
      W(3, "I'm so sorry. That was the last one.", "Oh, that's okay. Mom's window can wait a day."),
      W(1, "I'm sorry. I'm all out today.", "Then I'll paint your cart instead. It's lovely."),
    ],
    bubbles: [
      B(0, null, "I planted flowers! Right here. They'll be the best ones.", true, 'kneeling by her door, when the seller comes near'),
      B(2, 7, "Listen. I've almost got the hard part.", false, 'fiddle under his chin'),
      B(7, 2, "You've almost had it since spring."),
      B(5, 6, 'Still keeps time. Margaret picked a good one.', false, 'winding his watch'),
      B(6, 5, 'Blue, for the baby. You think blue?', false, 'knitting'),
      B(3, null, 'Listen to them. Busy as anything today.', false, 'to nobody'),
      B(1, 4, 'I can never get this yellow right.', false, 'at her easel'),
      B(4, 1, "Beth would love it. I'll tell her about it."),
    ],
    out: [0, 1, 2, 3, 4, 5, 6, 7],
  },
  // Day two
  {
    queue: [
      T(5, 'They kept her company all week. One more, please.', null),
      T(1, "You saved me one! I'll paint it so it lasts. This is yours.", 'painting'),
      T(4, 'Beth smiled. First time in weeks. She made you this.', 'paper-flower'),
      T(3, "For Mom's window. She can't see far now. Here, from my bees.", 'candle'),
      T(0, "Mine aren't up yet. Here's some seeds, so you can grow some.", 'seeds'),
      T(7, "One for my hair, to try with the veil. Don't tell Tom.", null),
      W(6, "I'm sorry, Mary. They're all gone.", "That's all right, hon. The table's used to waiting."),
      W(2, "I'm sorry, Tom. Not one left.", "Tomorrow, then. She's worth the wait."),
    ],
    bubbles: [
      B(0, null, 'Grow. Grow. Please grow.', false, 'watering'),
      B(2, 7, 'Not long now.'),
      B(6, 5, 'No letter again. The mail is slow.'),
      B(3, null, "They're flying farther out today.", false, 'to nobody'),
    ],
    out: [0, 1, 2, 3, 4, 5, 6, 7],
  },
  // Day three
  {
    queue: [
      T(2, "Money's gone. Take Dad's fiddle. Sally matters more.", 'fiddle'),
      T(6, "It was for the baby. They aren't coming. You've been kind.", 'knitting'),
      T(1, "Paint fades. I'd rather have the real one. Take the box.", 'paintbox'),
      T(0, "Mine came up! It's the best one. But Mom still likes yours.", null),
      T(7, 'Two more days. I just want it to be perfect.', null),
      T(3, "Mom asks about you by name now. It's all she talks about.", null),
      W(5, "I'm so sorry, John.", "She'll understand. She always did."),
      W(4, "I'm sorry. I wish I had one.", "It's kind of you to wish it."),
    ],
    bubbles: [
      B(0, null, 'Look! Look! It came up!', true, 'standing by her flower'),
    ],
    out: [0, 1, 2, 3, 4, 7],
  },
  // Day four
  {
    queue: [
      T(4, "Beth knows her stories by heart. She'd rather have flowers.", 'book'),
      T(5, "It's only a watch. I can't show up empty-handed again.", 'watch'),
      T(7, "Mom's ribbon. It was for my hair. I'd rather carry flowers.", 'ribbon'),
      T(1, "Thank you. That's all I have left to give.", null, 'she holds out empty hands and smiles'),
      T(2, "Tomorrow! It'll be perfect. You'll see.", null, 'he bows'),
      T(6, "Bless you, hon. It's like having company.", null, "she pats the seller's hand"),
      W(0, "I'm sorry, Lucy.", "That's okay. You tried."),
      W(3, "I'm sorry.", "It's so quiet at the hives. Never mind."),
    ],
    bubbles: [],
    out: [0, 4, 3],
  },
  // Day five
  {
    queue: [
      T(0, 'For Mom. She needs some cheering up. You can have my kite.', 'kite'),
      T(3, "The last jar. No more's coming. But Mom has her window.", 'honey'),
      T(4, null, null),
      T(6, null, null),
      T(1, null, null),
      { person: 2, line: 'For Sally.', gift: null, apology: null, passesTo: 7, stage: 'he gives his flower to Sally in the queue' },
      W(7, "I'm sorry.", 'One is plenty.', "holding Tom's flower"),
      W(5, "I'm sorry, John.", 'Thank you for all of them.'),
    ],
    bubbles: [],
    out: [],
  },
];

/** Prose for the script document only (docs/01.script.md); none of it is shown in the game. */
export const DOC = {
  queue: 'The queue is in this order every day it is played. The last two go without.',
  afterQueue: [
    // Said first, from the queues above: who goes without, and who more than once (src/story/render.ts).
    'Sally, the bride, goes without on her wedding day. John goes without on the last day there are flowers.',
    'Each person gives her exactly two things in a town: first one small gift with a purpose, on day one or two, then their treasured thing. Any other time they are served, they give nothing.',
  ],
  /** One per day: how the day feels, and what the meadow is like when nobody speaks. */
  days: [
    { intro: 'The fullest day. Everyone has their treasured thing. The meadow is loud with small talk.', silent: '' },
    { intro: 'Still warm. A little less talk in the meadow.', silent: '' },
    { intro: "Lucy's flower has bloomed. Mary and John stay indoors; the others are out, but only Lucy talks in the meadow now. The first treasured things are given.", silent: '' },
    { intro: "Shorter lines. Only Lucy, Anne and Peter are out; Tom's doorstep and Rose's easel are empty. At the cart Rose, Tom and Mary have nothing left to give, and hold out empty hands.", silent: 'Nobody speaks.' },
    { intro: 'The wedding day. Fewer words still; three of them only nod.', silent: 'Nobody is out. One flower is left when she comes to it.' },
  ],
  book: 'Under each plate, in small script, the reason one of them gave:',
};
