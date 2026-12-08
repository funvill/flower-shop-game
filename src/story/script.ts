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

/** Anne, John and Sally stroll a little round their posts in the morning; the others are busy where they stand (Peter at his hives, which he would otherwise wander behind). */
export const STROLLERS: PersonId[] = [4, 5, 7];

/** How each person looks and sounds on the street, by id. Never shown as words. */
export interface Bearing {
  /** Their voice in the dialogue box, Hz. */
  pitch: number;
  /** A child fidgets twice as fast. */
  child: boolean;
  /** Seconds a breath takes, and a slow shift of weight; all different, so nobody moves in step. */
  breathPeriod: number;
  shiftPeriod: number;
}

export const BEARING: Bearing[] = [
  { pitch: 420, child: true, breathPeriod: 2.4, shiftPeriod: 5.0 },     // Lucy
  { pitch: 330, child: false, breathPeriod: 3.3, shiftPeriod: 6.2 },    // Rose
  { pitch: 250, child: false, breathPeriod: 2.7, shiftPeriod: 4.6 },    // Tom
  { pitch: 200, child: false, breathPeriod: 3.6, shiftPeriod: 6.8 },    // Peter
  { pitch: 300, child: false, breathPeriod: 2.55, shiftPeriod: 5.5 },   // Anne
  { pitch: 180, child: false, breathPeriod: 3.15, shiftPeriod: 4.9 },   // John
  { pitch: 280, child: false, breathPeriod: 2.85, shiftPeriod: 6.5 },   // Mary
  { pitch: 360, child: false, breathPeriod: 3.45, shiftPeriod: 5.8 },   // Sally
];

export interface Gift {
  id: string;
  /** Placeholder art label. */
  label: string;
  /** What it is: the line shown under it while it is held up at the cart, and in the script document. */
  note: string;
}

/** Every gift, named here once: the eight small gifts, then the treasured things in cast order. */
export const GIFTS: Gift[] = [
  { id: 'invitation', label: 'invite', note: 'an invitation to the wedding, written by hand' },
  { id: 'sugar-rose', label: 'sugar rose', note: 'a sugar rose off one of her practice cakes' },
  { id: 'apple', label: 'apple', note: 'an apple from the tree Sara planted' },
  { id: 'mittens', label: 'mittens', note: 'mittens she knitted before she started on the booties' },
  { id: 'painting', label: 'painting', note: 'a small painting of the cart' },
  { id: 'paper-flower', label: 'paper flower', note: 'a paper flower the schoolchildren made' },
  { id: 'candle', label: 'candle', note: 'a beeswax candle from his hives' },
  { id: 'seeds', label: 'seeds', note: 'a twist of her extra flower seeds' },
  { id: 'kite', label: 'kite', note: 'the kite her mother gave her' },
  { id: 'paintbox', label: 'paint set', note: 'her paint set' },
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
      T(0, "A flower shop! Can I have one for my mom? She works and works and never sits down. Thank you, flower lady!", null),
      T(2, "One for Sally. We're getting married in four days! You have to come.", 'invitation'),
      T(7, "For my bouquet! Here, a sugar rose. I'm on my third practice cake, and Tom has eaten the first two.", 'sugar-rose'),
      T(5, 'Sara loved the red ones. We married here fifty summers ago. Here, an apple from the tree she planted that first year.', 'apple'),
      T(6, "The bride's my girl. One for her table, hon. Take these mittens. I've smaller things on the needles now. Shh, it's a secret.", 'mittens'),
      T(4, 'One for the schoolroom. The children will be so happy. I have pressed every flower in this town into my book. Thank you.', null),
      W(3, "That was the last one. I'm so sorry.", "That's okay. The bees can wait a day. They're patient.",
        ['Do you keep many bees?', 'A few hives. Our dad kept them before me. Tom got his fiddle, I got his bees.']),
      W(1, "I'm all out today. I'm sorry.", "That's okay. I'll paint your cart instead. It's the prettiest thing on the street.",
        ['Have you painted here long?', 'Three summers. I came out from the city to paint, and never went back. The light here is like nowhere else.']),
    ],
    bubbles: [
      B(0, null, "I planted these myself! Mom got me a kite too. I'm still learning how to make it fly.", true, 'by her patch, when the seller comes near'),
      B(2, 7, "Listen, Sal. I've almost got the hard part.", false, 'fiddle under his chin'),
      B(7, 2, "You've almost had it since spring. Play it again."),
      B(5, null, 'My watch still keeps time. Sara always knew the perfect gift. I miss her.', false, 'at the grave, winding his watch'),
      B(6, null, "Little booties. Don't ask me who for. I promised I wouldn't tell.", true, 'knitting on her bench, when the seller comes near'),
      B(3, null, "Listen to them. Busy as anything today. Wedding honey, for my little brother.", false, 'by his hives, to nobody'),
      B(1, 4, "I've painted this meadow all summer, and I can't get the yellow quite right.", false, 'at her easel'),
      B(4, 1, 'The children can name every flower you paint. Lucy knows them all already.'),
    ],
    out: [0, 1, 2, 3, 4, 5, 6, 7],
  },
  // Day two
  {
    queue: [
      T(5, 'We still talk every day. Well, I do most of the talking. One more for her stone, please.', null),
      T(1, "A flower for me today! I haven't sold a painting all year. This one's yours.", 'painting'),
      T(4, 'The children spent all morning making this paper flower for you.', 'paper-flower'),
      T(3, "I'll set it by the hives so they don't have to fly so far. Not as many flowers as there used to be. Here, a candle from their wax.", 'candle'),
      T(0, "Mine aren't up yet. Mom's sad again. She likes the yellow ones best. You can have my extra seeds.", 'seeds'),
      T(7, "Oh, it's perfect, thank you. I'm trying it with the veil. Mom keeps telling me to sit down and rest. Who has time?", null),
      W(6, "They're all gone, Mary. I'm sorry.", "That's all right, hon. Save me one for the wedding.",
        ['You must be so proud of her.', "I am. She'll wear my lace ribbon in her hair. I wore it at my own wedding."]),
      W(2, "Not one left, Tom. I'm sorry.", "Never mind. I'll play her something instead. I'm terrible, but it makes her laugh.",
        ['Was that your fiddle I heard this morning?', "My dad's. He played at every wedding in this town. I want to play at mine."]),
    ],
    bubbles: [
      B(0, null, 'Grow. Grow. Please grow.', false, 'at her patch'),
      B(2, 7, 'Dad made it sound so easy.'),
      B(7, 2, "You don't quit when things are hard. That's why I love you."),
      B(5, 2, "We were married right here. Bring her flowers even when there's no reason."),
      B(6, 5, 'You and Sara had fifty good years, John. I only hope my girl and Tom get half of that.'),
      B(3, null, "They're flying farther out today.", false, 'to nobody'),
      B(1, 4, "Don't look yet. I'm painting the meadow before the light changes.", false, 'at her easel'),
      B(4, 1, 'The children asked if they could watch you paint. I said only if they sit still.'),
    ],
    out: [0, 1, 2, 3, 4, 5, 6, 7],
  },
  // Day three
  {
    queue: [
      T(0, "My flower bloomed! It's so pretty. But I bet my mom still likes yours the best.", null),
      T(2, "Two more days! I don't have much, but I couldn't stay away. I just want it to be perfect for Sally.", null),
      T(6, "I've been knitting these for the baby, but the wedding comes first. My girl should have flowers on her day. Take them, hon.", 'booties'),
      T(1, "My paintings will never be as good as the real flowers. I'm not sure why I tried. Take my paint set.", 'paintbox'),
      T(7, "This is Mom's ribbon, my something borrowed. The meadow's so bare, and I want to carry flowers and look my best for Tom.", 'ribbon'),
      T(3, "The bees come back lighter every day. I told Tom there'd be honey for the cake. One for the hives, please.", null),
      W(5, "I'm so sorry, John.", "I promised her she'd never be without flowers. She'll understand. She always did.",
        ['What was she like?', 'She planted half this meadow. She said a town should have more flowers than people.']),
      W(4, "I'm sorry, Anne. I wish I had one.", "It's kind of you to wish it. I'll teach the children about flowers from my book today.",
        ['Do the children like the flowers?', 'They argue over who gets to water them. Lucy wins. She knows every name in the book.']),
    ],
    bubbles: [
      B(0, null, 'Look! Look! It bloomed!', true, 'standing by her flower'),
      B(2, 7, "I'll never play it the way Dad did.", false, 'fiddle under his arm'),
      B(7, 2, "Then play it the way you do. I'll dance either way."),
      B(1, 4, "The flower lady has one of my paintings! But everything I look at is so pale now.", false, 'at her easel'),
      B(4, 1, 'The children say the meadow looks like it is holding its breath.'),
      B(3, null, "Half of them didn't come home last night.", false, 'by his hives, to nobody'),
      B(5, null, "Morning, Sara. The meadow's gone quiet. You'd have known what to plant.", false, 'at the grave, to nobody'),
    ],
    out: [0, 1, 2, 3, 4, 5, 7],
  },
  // Day four
  {
    queue: [
      T(4, "I started this book when I was Lucy's age. There's nothing left to add. You keep it. You'll look after it.", 'book'),
      T(5, "She gave me this watch on our wedding day. I can't go to her empty-handed again. One flower, please.", 'watch'),
      T(1, "I came here for the light and the color. I can't seem to find them lately. I think I'm going to move back to the city.", null, 'she holds out empty hands'),
      T(2, "Take my dad's fiddle. Please. Sally should have flowers at her wedding. That matters more than my terrible playing.", 'fiddle'),
      T(7, "Is that Tom's fiddle? He never said a word. One more day. I just want it perfect for him.", null, 'she holds out empty hands'),
      T(6, "Bless you, hon. I just want her day to be lovely. She's worked so hard for it.", null, "she pats the seller's hand"),
      W(0, "I'm sorry, Lucy.", "That's okay. I'll show Mom my flower tomorrow, at the wedding.",
        ['What do you call your flower?', "Sunny. Because she's yellow, and yellow is Mom's favorite."]),
      W(3, "I'm sorry, Peter.", "That's all right. It's quiet at the hives today.",
        ['Will they come back?', "Bees go where the flowers are. I can't be angry at them for that."]),
    ],
    bubbles: [
      B(0, null, "Good morning, flower. Don't be lonely. I'll come and see you every day.", true, 'at her patch'),
      B(4, null, 'I read the children my flower book yesterday. They asked where all the flowers went.', false, 'to nobody'),
      B(3, null, 'I counted them home last night. Then I stopped counting.', false, 'by his hives, to nobody'),
      B(5, null, 'Still keeping time, Sara. Fifty years, and it has never once run slow.', false, 'at the grave, his watch in his hand'),
    ],
    out: [0, 4, 3, 5],
  },
  // Day five
  {
    queue: [
      T(3, "The last jar. Not enough for the cake now, so you have it. I'll leave a flower by the hives, in case they come back.", 'honey'),
      T(4, "Not many children came to school today. I'll put this on my desk where they can all see it.", null),
      T(6, "One for the wedding table, hon. It's still her special day.", null),
      T(1, "One last look at something real before I pack up. You've been kind to me. Thank you.", null),
      { person: 2, line: 'For Sally.', gift: null, apology: null, passesTo: 7, stage: 'he gives his flower to Sally in the queue' },
      // Lucy is the last one served in the town, and the flower kept for her is the one she grew (saleOrder).
      T(0, "My flower's gone! I looked everywhere. Can I have one for my mom? You can have my kite.", 'kite', 'the last flower on the cart is her own'),
      W(7, "I'm sorry, Sally.", 'One is plenty. He gave me his.',
        ["I hope it's a lovely day. I'm sorry I won't see it.", "Me too. I keep telling Tom it'll be fine. I wish somebody would tell me."], "holding Tom's flower"),
      W(5, "I'm sorry, John.", "Thank you for all of them. She would have liked you. I'll just sit with her today."),
    ],
    bubbles: [],
    out: [],
  },
];

/**
 * What the eight call out as she pulls her cart out of the grey town, one after another in this order, each in a
 * speech bubble over their head while they wave (src/scenes/leaving.ts).
 */
export const FAREWELLS: { person: PersonId; line: string }[] = [
  { person: 0, line: 'Bye, flower lady! Come back soon!' },
  { person: 7, line: "We'll miss you. Thank you for everything." },
  { person: 3, line: 'Mind how you go. The roads are long.' },
  { person: 6, line: 'Take care of yourself, hon.' },
  { person: 1, line: "Safe travels! I'll paint you on your way." },
  { person: 4, line: 'Goodbye! The children will miss you.' },
  { person: 2, line: 'Good luck in the next town!' },
  { person: 5, line: 'Go gently, now. We will miss you.' },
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
    { intro: 'Still warm. The talk in the meadow turns to the wedding.', silent: '' },
    { intro: "Lucy's flower has bloomed. Mary stays indoors; John keeps Sara company at her grave. The first treasured things are given: Mary's booties, Rose's paints and Sally's ribbon. Tom brings nothing; he cannot part with the fiddle yet.", silent: '' },
    { intro: "Only Lucy, Anne, Peter and John are out; Tom's doorstep and Rose's easel are empty. Tom gives his father's fiddle, and Sally, behind him, sees it on the cart. Rose, Sally and Mary have nothing left to give, and hold out empty hands.", silent: 'Nobody speaks.' },
    { intro: 'The wedding day. Everyone served still has something to say. Lucy, who found her flower gone, is the last one served, and is sold her own flower.', silent: 'Nobody is out. One flower is left when she comes to it.' },
  ],
  book: 'Under each plate, in small script, the reason one of them gave:',
};
