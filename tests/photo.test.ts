import { photoClear, photoFrame, photoPlaces, pondDoor } from '../src/render/photo';
import { PHOTO_CAT } from '../src/config';
import { TOWNS } from '../src/world/towns';

describe('the photo on the last page', () => {
  it('keeps the ground clear of flowers round every one of the eight and the cat, in every town', () => {
    for (let town = 0; town < TOWNS; town++) {
      const clear = photoClear(town), door = pondDoor(town), cat = { x: door.x + PHOTO_CAT.dx, y: door.y + PHOTO_CAT.dy };
      for (const p of [...photoPlaces(town), cat]) {
        expect(p.x).toBeGreaterThan(clear.left);
        expect(p.x).toBeLessThan(clear.right);
        expect(p.y).toBeGreaterThan(clear.top);
        expect(p.y).toBeLessThan(clear.bottom);
      }
    }
  });

  it('shows the whole group and the cat inside its frame', () => {
    for (let town = 0; town < TOWNS; town++) {
      const f = photoFrame(town), door = pondDoor(town);
      for (const p of [...photoPlaces(town), { x: door.x + PHOTO_CAT.dx, y: door.y + PHOTO_CAT.dy }]) {
        expect(p.x).toBeGreaterThan(f.x);
        expect(p.x).toBeLessThan(f.x + f.side);
        expect(p.y).toBeGreaterThan(f.y);
        expect(p.y).toBeLessThan(f.y + f.side);
      }
    }
  });
});
