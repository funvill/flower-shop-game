/**
 * The book at the end (`#book` in index.html): every flower pressed in the
 * order it was placed, six to a page, some faded nearly away, then one empty
 * spread. It turns its own pages. Ported from the spike's ending().
 *
 * Each flower is laid out as a plate from an old natural-history book: a
 * double-rule frame, the illustration (`plate-N`) large inside it, and the
 * common name above its botanical name beneath. Until the plates are drawn
 * the illustration is the pixel flower, shown unsmoothed at a whole-number
 * scale so it still looks deliberate.
 */
import type { Art } from '../art/loader';
import { FLOWER_NAMES, BOTANICAL_NAMES } from '../content/names';
import { rng } from '../rng';
import { pageTurn } from '../audio/sound';

const PER_PAGE = 6, PER_SPREAD = 2 * PER_PAGE;
const LOOK_SEED = 21;                       // the same fading, blur and tilt every time
const FIRST_SPREAD_MS = 7500, FLIP_MS = 2300, READ_MS = 6000, LAST_READ_MS = 4500;
const FLIP = 'transform 2.2s ease-in-out';

const sleep = (ms: number) => new Promise<void>(resolve => setTimeout(resolve, ms));

/** A URL the page can show for an art image: its file, or the placeholder canvas drawn out. */
function srcOf(img: CanvasImageSource): string {
  if (img instanceof HTMLImageElement) return img.src;
  if (img instanceof HTMLCanvasElement) return img.toDataURL();
  return '';
}

/** An image's own size in pixels. */
function sizeOf(img: CanvasImageSource): { w: number; h: number } {
  if (img instanceof HTMLImageElement) return { w: img.naturalWidth, h: img.naturalHeight };
  if (img instanceof HTMLCanvasElement) return { w: img.width, h: img.height };
  return { w: 0, h: 0 };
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

const plate = (art: string, caption: string, captionStyle: string) =>
  `<div class="plate"><div class="plate-art">${art}</div>` +
  `<div class="plate-caption" style="${captionStyle}">${caption}</div></div>`;

/** The pages as HTML, a page per entry: the flowers, padded to a whole spread, then an empty spread. */
function pagesOf(flowerTypes: number[], art: Art, box: { w: number; h: number }): string[] {
  const random = rng(LOOK_SEED);
  const types = [...new Set(flowerTypes)];
  const isInterim = (type: number) => art.get(`plate-${type}`) === art.get(`flower-${type}`);   // the plate is not drawn yet
  // One scale for every pixel flower, the largest at which the biggest of them fits, so they stay in proportion.
  const biggest = types.filter(isInterim).map(t => sizeOf(art.get(`flower-${t}`)))
    .reduce((a, b) => ({ w: Math.max(a.w, b.w), h: Math.max(a.h, b.h) }), { w: 1, h: 1 });
  const pixelScale = wholeScale(biggest.w, biggest.h, box.w, box.h).w / biggest.w;
  const images = new Map<number, { src: string; className: string; size: string }>();
  /** The plate's illustration: the drawn plate, or until it exists the pixel flower at a whole-number scale. */
  const image = (type: number) => {
    if (!images.has(type)) {
      const img = art.get(`plate-${type}`);
      if (isInterim(type)) {
        const { w, h } = sizeOf(img), shown = { w: w * pixelScale, h: h * pixelScale };
        images.set(type, { src: srcOf(img), className: 'pixel', size: `width:${shown.w.toFixed(3)}px;height:${shown.h.toFixed(3)}px;` });
      } else {
        images.set(type, { src: srcOf(img), className: 'drawn', size: '' });
      }
    }
    return images.get(type)!;
  };
  const pressed = (type: number | null) => {
    if (type === null) return '<div class="plate"></div>';
    const lost = random() < 0.2, blur = random() * 2.2, opacity = lost ? 0.06 : 0.3 + random() * 0.6;
    const tilt = random() * 30 - 15, nameBlur = 0.4 + random() * 2.6, nameOpacity = 0.35 + random() * 0.5;
    const { src, className, size } = image(type);
    const look = `${size}opacity:${opacity.toFixed(2)};filter:sepia(.8) saturate(.4) blur(${blur.toFixed(1)}px);transform:rotate(${tilt.toFixed(0)}deg)`;
    const caption = `<span class="common">${FLOWER_NAMES[type] ?? ''}</span><span class="botanical">${BOTANICAL_NAMES[type] ?? ''}</span>`;
    return plate(`<img alt="" class="${className}" src="${src}" style="${look}">`, caption,
      `filter:blur(${nameBlur.toFixed(1)}px);opacity:${nameOpacity.toFixed(2)}`);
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
  book.innerHTML = '<div class="book"><div class="pg l"></div><div class="pg r"></div>' +
    '<div class="leaf"><div class="pg r front"></div><div class="pg l back"></div></div></div>';
  const left = book.querySelector<HTMLElement>('.book > .pg.l')!, right = book.querySelector<HTMLElement>('.book > .pg.r')!;
  const leaf = book.querySelector<HTMLElement>('.leaf')!;
  const front = leaf.querySelector<HTMLElement>('.front')!, back = leaf.querySelector<HTMLElement>('.back')!;

  // Measure a plate's picture window on the laid-out (still invisible) page, to size the pixel flowers.
  left.innerHTML = plate('', '<span class="common">&nbsp;</span><span class="botanical">&nbsp;</span>', '');
  const picture = left.querySelector<HTMLElement>('.plate-art')!.getBoundingClientRect();
  const pages = pagesOf(flowerTypes, art, { w: picture.width, h: picture.height });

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
