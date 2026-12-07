/** Flower names by type, as written in the book at the end. */
export const FLOWER_NAMES: string[] = ['white daisy', 'red poppy', 'cornflower', 'buttercup', 'pink tulip', 'purple iris', "Lucy's sunflower"];
// The last is the one flower Lucy grows herself (LUCY_TYPE in config): there is only ever one of it.

/** The botanical name of each type, written in italics beneath its common name on the book's plates. */
export const BOTANICAL_NAMES: string[] = ['Bellis perennis', 'Papaver rhoeas', 'Centaurea cyanus', 'Ranunculus acris', 'Tulipa gesneriana', 'Iris germanica', 'Helianthus annuus'];

/** The day Lucy tells the seller what she calls her flower (her extra words at the cart, in src/story/script.ts). */
const SUNNY_TOLD_DAY = 4;

/**
 * A flower's name beside the pointer in the meadow on `day`. Lucy tells the seller her flower's name on the afternoon
 * of day four, so from the next morning it is shown with the name she gave it.
 */
export function hoverFlowerName(type: number, day: number): string {
  const name = FLOWER_NAMES[type] ?? '';
  return type === FLOWER_NAMES.length - 1 && day > SUNNY_TOLD_DAY ? `${name} "Sunny"` : name;
}
