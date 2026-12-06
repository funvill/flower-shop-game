/**
 * The book at the end (`#book` in index.html): every flower pressed in the
 * order it was picked, six to a page, some faded nearly away, then one empty
 * spread, then a last spread with one line: "There are no more flowers.".
 * It turns its own pages. Ported from the spike's ending().
 *
 * Each flower is laid out as a plate from an old natural-history book: a
 * double-rule frame, the illustration (`plate-N`) large inside it, the
 * common name above its botanical name beneath, and under that, in small
 * script, the reason the person it went to gave for wanting it. Where that
 * turn brought her someone's treasured thing, the thing lies pressed flat in
 * the plate's corner. Until the plates are drawn the illustration is the
 * pixel flower, shown unsmoothed at a whole-number scale so it still looks
 * deliberate.
 */
import {
  BOOK_FIRST_SPREAD_MS, BOOK_FLIP_MS, BOOK_FLIP_SETTLE_MS, BOOK_READ_MS, BOOK_EMPTY_MS, BOOK_LINE_MS, BOOK_LOOK_SEED, PRESSED_SEED, PRESSED_TILT,
} from '../config';
import { imageSize, type Art } from '../art/loader';
import { FLOWER_NAMES, BOTANICAL_NAMES } from '../content/names';
import { rng } from '../rng';
import { pageTurn } from '../audio/sound';
import { lucySlotOn, reasonOf, receiverOf, saleOrder, turnFor } from '../story/story';
import { CAST } from '../story/script';
import type { Flower } from '../state/game';
import { sleep } from './sleep';

const PER_PAGE = 6, PER_SPREAD = 2 * PER_PAGE;
const FLIP = `transform ${BOOK_FLIP_MS}ms ease-in-out`;
const LAST_LINE = 'There are no more flowers.';

/** One page of the book's plates: a flower, the reason it was wanted, and the treasured thing pressed with it, if any. */
export interface Plate { type: number; reason: string; pressed: string | null }

/**
 * A plate for every picked flower, in the order they were picked (day, then
 * the order within the day). Each reason is that of the person the flower was
 * sold to (`saleOrder`: Lucy's own flower goes to Lucy); `pressed` is the treasured thing that turn brought, else null.
 */
export function plates(flowers: Flower[]): Plate[] {
  return flowers
    .filter((f): f is Flower & { pickedDay: number; pickedSlot: number } => f.pickedDay !== null && f.pickedSlot !== null)
    .sort((a, b) => a.pickedDay - b.pickedDay || a.pickedSlot - b.pickedSlot)
    .map(f => {
      const place = saleOrder(f.pickedDay, lucySlotOn(f.pickedDay, flowers)).indexOf(f.pickedSlot);   // where in the queue it was sold
      const person = receiverOf(f.pickedDay, place), gift = turnFor(f.pickedDay, place).gift;
      return { type: f.type, reason: reasonOf(person), pressed: gift !== null && gift === CAST[person].treasure ? gift : null };
    });
}

const escape = (text: string) => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/** A URL the page can show for an art image: its file, or the placeholder canvas drawn out. */
function srcOf(img: CanvasImageSource): string {
  if (img instanceof HTMLImageElement) return img.src;
  if (img instanceof HTMLCanvasElement) return img.toDataURL();
  return '';
}

/**
 * The CSS size that shows a `w` x `h` pixel image as large as fits in a
 * `boxW` x `boxH` CSS box at a whole number of screen pixels per image pixel,
 * or a whole number of image pixels per screen pixel when it is too big.
 */
function wholeScale(w: number, h: number, boxW: number, boxH: number): { w: number; h: number } {
  const dpr = devicePixelRatio || 1, fit = Math.min(boxW * dpr / w, boxH * dpr / h);
  const scale = fit >= 1 ? Math.floor(fit) : 1 / Math.ceil(1 / fit);
  return { w: w * scale / dpr, h: h * scale / dpr };
}

const plate = (art: string, caption: string, captionStyle: string, after = '') =>
  `<div class="plate"><div class="plate-art">${art}</div>` +
  `<div class="plate-caption" style="${captionStyle}">${caption}</div>${after}</div>`;

/** The pages as HTML, a page per entry: the plates, padded to a whole spread, then an empty spread, then the last line's spread. */
function pagesOf(entries: Plate[], art: Art, box: { w: number; h: number }): string[] {
  const random = rng(BOOK_LOOK_SEED), turn = rng(PRESSED_SEED);
  const types = [...new Set(entries.map(e => e.type))];
  const isInterim = (type: number) => art.get(`plate-${type}`) === art.get(`flower-${type}`);   // the plate is not drawn yet
  // One scale for every pixel flower, the largest at which the biggest of them fits, so they stay in proportion.
  const biggest = types.filter(isInterim).map(t => imageSize(art.get(`flower-${t}`)))
    .reduce((a, b) => ({ w: Math.max(a.w, b.w), h: Math.max(a.h, b.h) }), { w: 1, h: 1 });
  const pixelScale = wholeScale(biggest.w, biggest.h, box.w, box.h).w / biggest.w;
  const images = new Map<number, { src: string; className: string; size: string }>();
  /** The plate's illustration: the drawn plate, or until it exists the pixel flower at a whole-number scale. */
  const image = (type: number) => {
    if (!images.has(type)) {
      const img = art.get(`plate-${type}`);
      if (isInterim(type)) {
        const { w, h } = imageSize(img), shown = { w: w * pixelScale, h: h * pixelScale };
        images.set(type, { src: srcOf(img), className: 'pixel', size: `width:${shown.w.toFixed(3)}px;height:${shown.h.toFixed(3)}px;` });
      } else {
        images.set(type, { src: srcOf(img), className: 'drawn', size: '' });
      }
    }
    return images.get(type)!;
  };
  const pressed = (entry: Plate | null) => {
    if (entry === null) return '<div class="plate"></div>';
    const { type } = entry;
    const lost = random() < 0.2, blur = random() * 2.2, opacity = lost ? 0.06 : 0.3 + random() * 0.6;
    const tilt = random() * 30 - 15, nameBlur = 0.4 + random() * 2.6, nameOpacity = 0.35 + random() * 0.5;
    const { src, className, size } = image(type);
    const look = `${size}opacity:${opacity.toFixed(2)};filter:sepia(.8) saturate(.4) blur(${blur.toFixed(1)}px);transform:rotate(${tilt.toFixed(0)}deg)`;
    const caption = `<span class="common">${FLOWER_NAMES[type] ?? ''}</span><span class="botanical">${BOTANICAL_NAMES[type] ?? ''}</span>`;
    // The reason stays legible, outside the caption's fading; the treasured thing lies pressed in the corner.
    const gift = entry.pressed === null ? ''
      : `<img alt="" class="pressed" src="${srcOf(art.get(`gift-${entry.pressed}`))}" style="transform:rotate(${((turn() - 0.5) * PRESSED_TILT).toFixed(0)}deg)">`;
    return plate(`<img alt="" class="${className}" src="${src}" style="${look}">`, caption,
      `filter:blur(${nameBlur.toFixed(1)}px);opacity:${nameOpacity.toFixed(2)}`,
      `<div class="plate-reason">${escape(entry.reason)}</div>${gift}`);
  };
  const slots: (Plate | null)[] = entries.slice();
  while (slots.length % PER_SPREAD) slots.push(null);
  for (let i = 0; i < PER_SPREAD; i++) slots.push(null);
  const pages: string[] = [];
  for (let i = 0; i < slots.length; i += PER_PAGE) pages.push(slots.slice(i, i + PER_PAGE).map(pressed).join(''));
  pages.push('', `<p class="last-line">${LAST_LINE}</p>`);
  return pages;
}

/** Opens the book, turns every page through the empty spread to its last line, and closes it into the dark. */
export async function playBook(entries: Plate[], art: Art): Promise<void> {
  const book = document.getElementById('book');
  if (!book) return;
  book.innerHTML = '<div class="book"><div class="pg l"></div><div class="pg r"></div>' +
    '<div class="leaf"><div class="pg r front"></div><div class="pg l back"></div></div></div>';
  const left = book.querySelector<HTMLElement>('.book > .pg.l')!, right = book.querySelector<HTMLElement>('.book > .pg.r')!;
  const leaf = book.querySelector<HTMLElement>('.leaf')!;
  const front = leaf.querySelector<HTMLElement>('.front')!, back = leaf.querySelector<HTMLElement>('.back')!;

  // Measure a plate's picture window on the laid-out (still invisible) page, to size the pixel flowers.
  left.innerHTML = plate('', '<span class="common">&nbsp;</span><span class="botanical">&nbsp;</span>', '', '<div class="plate-reason">&nbsp;</div>');
  const picture = left.querySelector<HTMLElement>('.plate-art')!.getBoundingClientRect();
  const pages = pagesOf(entries, art, { w: picture.width, h: picture.height });

  left.innerHTML = pages[0];
  right.innerHTML = pages[1];
  book.classList.add('on');
  await sleep(BOOK_FIRST_SPREAD_MS);
  for (let p = 2; p < pages.length; p += 2) {
    front.innerHTML = right.innerHTML;
    back.innerHTML = pages[p];
    leaf.style.transition = 'none';
    leaf.style.transform = 'rotateY(0deg)';
    leaf.style.display = 'block';
    right.innerHTML = pages[p + 1];
    void leaf.offsetWidth;                  // commit the start position
    leaf.style.transition = FLIP;
    leaf.style.transform = 'rotateY(-180deg)';
    pageTurn();
    await sleep(BOOK_FLIP_MS + BOOK_FLIP_SETTLE_MS);
    left.innerHTML = pages[p];
    leaf.style.display = 'none';
    const last = p + 2 >= pages.length, empty = p + 4 === pages.length;   // the line's spread, the empty one before it
    await sleep(last ? BOOK_LINE_MS : empty ? BOOK_EMPTY_MS : BOOK_READ_MS);
  }
  book.classList.remove('on');
}

/** Takes the book's pages off the page once it has faded out (or at once, if the ending failed); the next playBook builds them afresh. */
export function clearBook(): void {
  const book = document.getElementById('book');
  book?.classList.remove('on');
  book?.replaceChildren();
}
