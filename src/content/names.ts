import { LUCY_TYPE } from '../config';

/** Flower names by type, as written in the book at the end. */
export const FLOWER_NAMES: string[] = [
  'white daisy', 'red poppy', 'cornflower', 'buttercup', 'pink tulip', 'purple iris',
  "Lucy's sunflower",   // the one flower Lucy grows herself (LUCY_TYPE in config): there is only ever one of it
  // Five families of six, in the order of their sheets: garden, meadow, cottage, spring, late summer.
  'red rose', 'lavender', 'daffodil', 'white lily', 'hydrangea', 'marigold',
  'cosmos', 'forget-me-not', 'red clover', 'yarrow', 'lupine', 'chicory',
  'peony', 'snapdragon', 'foxglove', 'hollyhock', 'delphinium', 'sweet pea',
  'snowdrop', 'crocus', 'hyacinth', 'grape hyacinth', 'primrose', 'lily of the valley',
  'zinnia', 'dahlia', 'coneflower', 'black-eyed Susan', 'aster', 'chrysanthemum',
];

/** The botanical name of each type, written in italics beneath its common name on the book's plates. */
export const BOTANICAL_NAMES: string[] = [
  'Leucanthemum vulgare', 'Papaver rhoeas', 'Centaurea cyanus', 'Ranunculus acris', 'Tulipa gesneriana', 'Iris germanica',
  'Helianthus annuus',
  'Rosa gallica', 'Lavandula angustifolia', 'Narcissus pseudonarcissus', 'Lilium candidum', 'Hydrangea macrophylla', 'Tagetes erecta',
  'Cosmos bipinnatus', 'Myosotis sylvatica', 'Trifolium pratense', 'Achillea millefolium', 'Lupinus polyphyllus', 'Cichorium intybus',
  'Paeonia lactiflora', 'Antirrhinum majus', 'Digitalis purpurea', 'Alcea rosea', 'Delphinium elatum', 'Lathyrus odoratus',
  'Galanthus nivalis', 'Crocus vernus', 'Hyacinthus orientalis', 'Muscari armeniacum', 'Primula vulgaris', 'Convallaria majalis',
  'Zinnia elegans', 'Dahlia pinnata', 'Echinacea purpurea', 'Rudbeckia hirta', 'Aster amellus', 'Chrysanthemum morifolium',
];

/** Each kind's colour, as the butterflies wear it: 0 white, 1 red, 2 blue, 3 yellow and orange, 4 pink, 5 purple. */
export const FLOWER_COLOUR: number[] = [
  0, 1, 2, 3, 4, 5,
  3,
  1, 5, 3, 0, 2, 3,
  4, 2, 1, 0, 5, 2,
  4, 4, 5, 4, 2, 5,
  0, 5, 5, 2, 3, 0,
  3, 1, 4, 3, 5, 3,
];

/** The day Lucy tells the seller what she calls her flower (her extra words at the cart, in src/story/script.ts). */
const SUNNY_TOLD_DAY = 4;

/**
 * A flower's name beside the pointer in the meadow on `day`. Lucy tells the seller her flower's name on the afternoon
 * of day four, so from the next morning it is shown with the name she gave it.
 */
export function hoverFlowerName(type: number, day: number): string {
  const name = FLOWER_NAMES[type] ?? '';
  return type === LUCY_TYPE && day > SUNNY_TOLD_DAY ? `${name} "Sunny"` : name;
}

/** The two cats' names, by coat (their sprite ids): shown beside the pointer while it rests on one. */
export const CAT_NAMES: Record<'cat' | 'cat-b', string> = { cat: 'Marmalade', 'cat-b': 'Pepper' };

/** The names shown beside the pointer while it rests on the frog, Sara's grave stone, Peter's hives or Sara's apple tree. */
export const THING_NAMES = { frog: 'Frog', grave: "Sara's grave", hives: "Peter's hives", appleTree: "Sara's apple tree" };
