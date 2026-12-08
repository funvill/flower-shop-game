/**
 * The photo on the book's last page: the town as it was before she came. The meadow in full colour on its first
 * morning, every flower standing (but Lucy's, not up yet), and all eight gathered in two rows before the cottage, the cat sitting in front,
 * with the pond in front of it, waving. Drawn from the town's own pictures, so each town's photo is its own.
 */
import { W, H, LUCY_FLOWER, PHOTO_SIDE, PHOTO_ABOVE_DOOR, PHOTO_WIDTH, PHOTO_SPACING, PHOTO_ROWS, PHOTO_CAT, PHOTO_CLEAR } from '../config';
import type { Art } from '../art/loader';
import { townMap } from '../world/towns';
import { FLOWER_H } from '../world/placement';
import type { GameState } from '../state/game';
import type { PersonId } from '../story/script';
import { createGround, drawPerson, scaledTo } from './meadow';

/** Who stands where in the photo, by row: the taller at the back, the shorter and the child in front. */
const BACK: PersonId[] = [1, 2, 3, 5], FRONT: PersonId[] = [4, 0, 7, 6];

/** The front door of the cottage the pond lies in front of. */
export function pondDoor(town: number): { x: number; y: number } {
  const m = townMap(town);
  return m.posts.map(p => p.door).sort((a, b) => Math.abs(a.x - m.pond.x) - Math.abs(b.x - m.pond.x))[0];
}

/** Where each of the eight stands in the photo: two rows before that door, the front row between the back row's places. */
export function photoPlaces(town: number): { person: PersonId; x: number; y: number }[] {
  const door = pondDoor(town);
  const row = (people: PersonId[], dy: number, shift: number) =>
    people.map((person, j) => ({ person, x: door.x + (j - (people.length - 1) / 2) * PHOTO_SPACING + shift, y: door.y + dy }));
  return [...row(BACK, PHOTO_ROWS[0], 0), ...row(FRONT, PHOTO_ROWS[1], PHOTO_SPACING / 4)];
}

/** The ground the group and the cat stand on, where no flower is drawn in the photo. */
export function photoClear(town: number): { left: number; right: number; top: number; bottom: number } {
  const places = photoPlaces(town), door = pondDoor(town), xs = places.map(p => p.x);
  return {
    left: Math.min(...xs) - PHOTO_CLEAR.x, right: Math.max(...xs) + PHOTO_CLEAR.x,
    top: Math.min(...places.map(p => p.y)) - PHOTO_CLEAR.y, bottom: door.y + PHOTO_CAT.dy + FLOWER_H,
  };
}

/** The square of the meadow the photo shows: the door near its top, the pond in front. */
export function photoFrame(town: number): { x: number; y: number; side: number } {
  const door = pondDoor(town), side = PHOTO_SIDE;
  return { x: Math.min(W - side, Math.max(0, door.x - side / 2)), y: Math.min(H - side, Math.max(0, door.y - PHOTO_ABOVE_DOOR)), side };
}

/** The photo as an image URL, `PHOTO_WIDTH` px square. */
export function beforePhoto(art: Art, s: GameState): string {
  const m = townMap(s.town), ground = createGround(art);
  const fresh: GameState = { ...s, day: 1, served: 0, flowers: s.flowers.map(f => ({ ...f, pickedDay: null, pickedSlot: null })) };
  ground.compose(fresh, m, 0, []);
  const full = document.createElement('canvas');
  full.width = W; full.height = H;
  const ctx = full.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(ground.canvas, 0, 0);
  const items: { y: number; draw: () => void }[] = [];
  const clear = photoClear(s.town), amid = (f: { x: number; y: number }) => f.x > clear.left && f.x < clear.right && f.y > clear.top && f.y < clear.bottom;
  for (const f of fresh.flowers.filter(x => x.id !== LUCY_FLOWER && !amid(x))) {   // hers had not come up yet; none among the group
    items.push({ y: f.y, draw: () => { const img = art.get(`flower-${f.type}`), { w, h } = scaledTo(img, FLOWER_H); ctx.drawImage(img, f.x - w / 2, f.y - h, w, h); } });
  }
  for (const p of photoPlaces(s.town)) {
    const frame = p.person % 2 ? 3 : 1;   // hands up, not all in step
    const figure = { person: p.person, x: p.x, y: p.y, flip: false, alpha: 1 };
    items.push({ y: p.y, draw: () => drawPerson(ctx, art, ground.canvas, m, figure, { worn: false, amount: 0, bob: 0, pose: `villager-wave-${p.person}-${frame}`, poseStand: `villager-wave-${p.person}-0` }) });
  }
  const door = pondDoor(s.town), cat = art.get('cat-sit'), { w: cw, h: ch } = scaledTo(cat, 81 * PHOTO_CAT.scale);   // the cat, sitting in front
  items.push({ y: door.y + PHOTO_CAT.dy, draw: () => ctx.drawImage(cat, door.x + PHOTO_CAT.dx - cw / 2, door.y + PHOTO_CAT.dy - ch, cw, ch) });
  items.sort((a, b) => a.y - b.y).forEach(i => i.draw());
  const f = photoFrame(s.town), out = document.createElement('canvas');
  out.width = out.height = PHOTO_WIDTH;
  const o = out.getContext('2d')!;
  o.imageSmoothingEnabled = false;   // a whole multiple of the meadow's pixels, so it stays crisp
  o.drawImage(full, f.x, f.y, f.side, f.side, 0, 0, PHOTO_WIDTH, PHOTO_WIDTH);
  return out.toDataURL('image/png');
}
