/**
 * The book at the end (`#book` in index.html): every flower pressed in the
 * order it was placed, six to a page, some faded nearly away, then one empty
 * spread. It turns its own pages. Ported from the spike's ending().
 */
import type { Art } from '../art/loader';
import { FLOWER_NAMES } from '../content/names';
import { rng } from '../rng';

const PER_PAGE = 6, PER_SPREAD = 2 * PER_PAGE;
const LOOK_SEED = 21;                       // the same fading, blur and tilt every time
const FIRST_SPREAD_MS = 7500, FLIP_MS = 2300, READ_MS = 6000, LAST_READ_MS = 4500;
const FLIP = 'transform 2.2s ease-in-out';

const sleep = (ms: number) => new Promise<void>(resolve => setTimeout(resolve, ms));

/**
 * SOUND CALL SITE: a page turning, once per flip. The sound task fills this
 * in; there is no audio yet.
 */
function pageTurn(): void {}

/** A URL the page can show for an art image: its file, or the placeholder canvas drawn out. */
function srcOf(img: CanvasImageSource): string {
  if (img instanceof HTMLImageElement) return img.src;
  if (img instanceof HTMLCanvasElement) return img.toDataURL();
  return '';
}

/** The pages as HTML, a page per entry: the flowers, padded to a whole spread, then an empty spread. */
function pagesOf(flowerTypes: number[], art: Art): string[] {
  const random = rng(LOOK_SEED);
  const urls = new Map<number, string>();
  const url = (type: number) => {
    if (!urls.has(type)) urls.set(type, srcOf(art.get(`flower-${type}`)));
    return urls.get(type)!;
  };
  const pressed = (type: number | null) => {
    if (type === null) return '<div class="pressed"></div>';
    const lost = random() < 0.2, blur = random() * 2.2, opacity = lost ? 0.06 : 0.3 + random() * 0.6;
    const tilt = random() * 30 - 15, nameBlur = 0.4 + random() * 2.6, nameOpacity = 0.35 + random() * 0.5;
    return `<div class="pressed"><img alt="" src="${url(type)}" style="opacity:${opacity.toFixed(2)};` +
      `filter:sepia(.8) saturate(.4) blur(${blur.toFixed(1)}px);transform:rotate(${tilt.toFixed(0)}deg)">` +
      `<span style="filter:blur(${nameBlur.toFixed(1)}px);opacity:${nameOpacity.toFixed(2)}">${FLOWER_NAMES[type] ?? ''}</span></div>`;
  };
  const slots: (number | null)[] = flowerTypes.slice();
  while (slots.length % PER_SPREAD) slots.push(null);
  for (let i = 0; i < PER_SPREAD; i++) slots.push(null);
  const pages: string[] = [];
  for (let i = 0; i < slots.length; i += PER_PAGE) pages.push(slots.slice(i, i + PER_PAGE).map(pressed).join(''));
  return pages;
}

/** Opens the book, turns every page to the empty spread, and closes it into the dark. */
export async function playBook(flowerTypes: number[], art: Art): Promise<void> {
  const book = document.getElementById('book');
  if (!book) return;
  const pages = pagesOf(flowerTypes, art);
  book.innerHTML = '<div class="book"><div class="pg l"></div><div class="pg r"></div>' +
    '<div class="leaf"><div class="pg r front"></div><div class="pg l back"></div></div></div>';
  const left = book.querySelector<HTMLElement>('.book > .pg.l')!, right = book.querySelector<HTMLElement>('.book > .pg.r')!;
  const leaf = book.querySelector<HTMLElement>('.leaf')!;
  const front = leaf.querySelector<HTMLElement>('.front')!, back = leaf.querySelector<HTMLElement>('.back')!;

  left.innerHTML = pages[0];
  right.innerHTML = pages[1];
  book.classList.add('on');
  await sleep(FIRST_SPREAD_MS);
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
    await sleep(FLIP_MS);
    left.innerHTML = pages[p];
    leaf.style.display = 'none';
    await sleep(p + 2 < pages.length ? READ_MS : LAST_READ_MS);
  }
  book.classList.remove('on');
}
