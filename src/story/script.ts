/**
 * The story as data, transcribed from docs/01.script.md. Nothing here is
 * chosen at random: the same person says the same line on the same day.
 * tests/story.test.ts fails if this file and the script drift apart.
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
  { id: 0, name: 'Lucy', reason: 'for my mum', treasure: 'kite', home: 'yellow' },
  { id: 1, name: 'Rose', reason: 'so I can keep them', treasure: 'paintbox', home: 'blue' },
  { id: 2, name: 'Tom', reason: 'for my girl', treasure: 'fiddle', home: 'red' },
  { id: 3, name: 'Peter', reason: "for Mother's window", treasure: 'honey', home: 'blue' },
  { id: 4, name: 'Anne', reason: "for Beth, who can't get out", treasure: 'book', home: 'yellow' },
  { id: 5, name: 'John', reason: 'for Margaret', treasure: 'watch', home: 'red' },
  { id: 6, name: 'Mary', reason: 'for the kitchen table', treasure: 'knitting', home: 'blue' },
  { id: 7, name: 'Sally', reason: 'for my hair, to try it', treasure: 'ribbon', home: 'yellow' },
];

export interface Turn {
  person: PersonId;
  /** What they say; null means a nod. */
  line: string | null;
  gift: string | null;
  /** The seller's apology; set only for the two who go without. */
  apology: string | null;
  note?: 'gives-flower-to-sally';
}

export interface Bubble {
  person: PersonId;
  to: PersonId | null;
  line: string;
  /** Said only when the seller comes close. */
  near: boolean;
}

export interface DayScript {
  /** Length 8, in order; the first six are served. */
  queue: Turn[];
  bubbles: Bubble[];
  /** Who is out in the meadow that morning. */
  out: PersonId[];
}

/** One small gift with a purpose from each person, given before their treasured thing. */
export const SMALL_GIFTS: string[] = [
  'invitation', 'sugar-rose', 'apple', 'mittens', 'painting', 'paper-flower', 'candle', 'seeds',
];

const T = (person: PersonId, line: string | null, gift: string | null): Turn =>
  ({ person, line, gift, apology: null });
const W = (person: PersonId, apology: string, line: string): Turn =>
  ({ person, line, gift: null, apology });
const B = (person: PersonId, to: PersonId | null, line: string, near = false): Bubble =>
  ({ person, to, line, near });

// Ids: Lucy 0, Rose 1, Tom 2, Peter 3, Anne 4, John 5, Mary 6, Sally 7.
export const SCRIPT: DayScript[] = [
  // Day one
  {
    queue: [
      T(0, 'A flower shop! Can I have one for my mum?', null),
      T(2, "One for my girl. We're to be married, did you hear?", 'invitation'),
      T(7, "He told you, didn't he. He tells everyone.", 'sugar-rose'),
      T(5, 'Margaret always liked the red ones. Thank you, my dear.', 'apple'),
      T(6, 'For the kitchen table. It does cheer a house.', 'mittens'),
      T(4, 'My sister can\'t get out. This will be the meadow for her.', null),
      W(3, "I'm so sorry. That was the last of them.", "Oh, no harm. I'll come by tomorrow."),
      W(1, "I'm sorry. I've none left today.", "Then I'll paint your cart instead. It's lovely."),
    ],
    bubbles: [
      B(0, null, "I planted flowers! Right here. They'll be the best ones.", true),
      B(2, 7, "Listen. I've nearly got the hard part."),
      B(7, 2, "You've nearly had it since spring."),
      B(5, 6, 'Still keeps time. Margaret chose well.'),
      B(6, 5, 'Blue, for the baby. Do you think blue?'),
      B(3, null, 'Listen to them. Busy as anything today.'),
      B(1, 4, 'I can never get this yellow right.'),
      B(4, 1, "Beth would love it. I'll tell her about it."),
    ],
    out: [0, 1, 2, 3, 4, 5, 6, 7],
  },
  // Day two
  {
    queue: [
      T(5, 'She had them by her all week. Another, if I may.', null),
      T(1, "You kept one for me! I'll paint it tonight.", 'painting'),
      T(4, 'Beth asked after you. She smiled, you know.', 'paper-flower'),
      T(3, "For my mother's window. She'll be so pleased.", 'candle'),
      T(0, "Mine haven't come up yet. Can I have one of yours?", 'seeds'),
      T(7, "For my hair, to try it. Don't tell Tom.", null),
      W(6, "I'm sorry, Mary. They've all gone.", "Never mind, dear. I'll put the kettle on instead."),
      W(2, "I'm sorry, Tom. Not one left.", "Tomorrow, then. She's worth the wait."),
    ],
    bubbles: [
      B(0, null, 'Grow. Grow. Please grow.'),
      B(2, 7, 'Not long now.'),
      B(6, 5, 'No letter again. The post is slow.'),
      B(3, null, "They're going further out today."),
    ],
    out: [0, 1, 2, 3, 4, 5, 6, 7],
  },
  // Day three
  {
    queue: [
      T(2, "I've no coin today. Take the fiddle. Please.", 'fiddle'),
      T(6, "It was for the baby. You have it. You've been so good.", 'knitting'),
      T(1, "I'd sooner have the flower than paint it.", 'paintbox'),
      T(0, "Mine's the best one. But Mum likes yours too.", null),
      T(7, 'Nearly the day. I want it to be perfect.', null),
      T(3, 'Mother asks for you by name now.', null),
      W(5, "I'm so sorry, John.", "She'll understand. She always did."),
      W(4, "I'm sorry. I wish I had one.", "You're kind to wish it."),
    ],
    bubbles: [
      B(0, null, 'Look! Look! It came up!', true),
    ],
    out: [0, 1, 2, 3, 4, 7],
  },
  // Day four
  {
    queue: [
      T(4, 'For Beth. Take her stories. She knows them all.', 'book'),
      T(5, "It's only a watch. She's waited a week.", 'watch'),
      T(7, "For tomorrow. It was Mother's.", 'ribbon'),
      T(1, 'Thank you.', null),
      T(2, 'Tomorrow!', null),
      T(6, 'Bless you, dear.', null),
      W(0, "I'm sorry, Lucy.", "That's all right. You tried."),
      W(3, "I'm sorry.", "It's very quiet at the hives. Never mind."),
    ],
    bubbles: [],
    out: [0, 4, 3],
  },
  // Day five
  {
    queue: [
      T(0, 'For Mum.', 'kite'),
      T(3, 'The last jar.', 'honey'),
      T(4, null, null),
      T(6, null, null),
      T(1, null, null),
      { person: 2, line: 'For Sally.', gift: null, apology: null, note: 'gives-flower-to-sally' },
      W(7, "I'm sorry.", 'One is plenty.'),
      W(5, "I'm sorry, John.", 'Thank you for all of them.'),
    ],
    bubbles: [],
    out: [],
  },
];
