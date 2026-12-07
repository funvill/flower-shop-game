import { cartRolling, wavingPlaces, pusherAt, roadPoint, roadLength } from '../src/world/farewell';
import { CART_WHEEL_PX } from '../src/config';
import { townMap, TOWNS } from '../src/world/towns';
import { blocked } from '../src/world/movement';


for (let t = 0; t < TOWNS; t++) describe(`town ${t}: where the eight wave from`, () => {
  const m = townMap(t), places = wavingPlaces(m);

  test('a place for each of the eight', () => {
    expect(places).toHaveLength(8);
  });

  test('every place is standable', () => {
    for (const p of places) expect(blocked(p.x, p.y, m)).toBe(false);
  });

  test('no one stands under the cart or in her way on the road', () => {
    // The cart (150 x 135, base centre on the road) from below the edge to its spot, and her (70 x 108) pushing it in or
    // out; a person about 60 x 100.
    const road = [{ x: m.arrivalPath[0][0], y: 768 + 155 }, ...m.arrivalPath.map(([x, y]) => ({ x, y }))], length = roadLength(road);
    const overlaps = (p: { x: number; y: number }, c: { x: number; y: number }, w: number, h: number) =>
      p.x + 30 > c.x - w / 2 && p.x - 30 < c.x + w / 2 && p.y > c.y - h && p.y - 100 < c.y;
    for (const p of places) for (let s = 0; s <= length; s += 5) {
      expect(overlaps(p, roadPoint(road, s), 150, 135)).toBe(false);
      expect(overlaps(p, pusherAt(road, s, 1), 70, 108)).toBe(false);
      expect(overlaps(p, pusherAt(road, s, -1), 70, 108)).toBe(false);
    }
  });

  test('no two stand within 40 px of each other', () => {
    for (let i = 0; i < places.length; i++) for (let j = i + 1; j < places.length; j++) {
      expect(Math.hypot(places[i].x - places[j].x, places[i].y - places[j].y)).toBeGreaterThanOrEqual(40);
    }
  });

  test('the same places every time', () => {
    expect(wavingPlaces(m)).toEqual(places);
  });
});

test('the rolling cart always shows its handles behind it, where she pushes, wheels turning', () => {
  expect(cartRolling(0, -10, 0)).toBe('cart-roll-down-0');   // going up the road: handles toward us
  expect(cartRolling(2, 10, 0)).toBe('cart-roll-up-0');      // coming down: handles away
  expect(cartRolling(-10, 1, 0)).toBe('cart-roll-right-0');  // going left: handles on the right
  expect(cartRolling(10, 1, 0)).toBe('cart-roll-left-0');
  expect(cartRolling(0, -10, CART_WHEEL_PX)).toBe('cart-roll-down-1');
});

describe('she pushes the cart from behind', () => {
  const road = [{ x: 0, y: 1000 }, { x: 0, y: 500 }, { x: 600, y: 500 }];
  test('going up she is below it; going across, behind it; going back, on the other side', () => {
    const up = pusherAt(road, 200, 1);
    expect(up.x).toBeCloseTo(0); expect(up.y).toBeGreaterThan(800); expect(up.y).toBeLessThan(870);
    const across = pusherAt(road, 900, 1);
    expect(across.y).toBeCloseTo(500); expect(across.x).toBeLessThan(400); expect(across.x).toBeGreaterThan(300);
    const back = pusherAt(road, 900, -1);
    expect(back.x).toBeGreaterThan(400); expect(back.x).toBeLessThan(500);
  });
  test('past the end of the road she is carried on along its last stretch', () => {
    expect(pusherAt(road, roadLength(road), -1).x).toBeGreaterThan(600);
  });
  test('she never jumps where the road bends', () => {
    let last = pusherAt(road, 0, 1);
    for (let s = 1; s <= roadLength(road); s++) {
      const p = pusherAt(road, s, 1);
      expect(Math.hypot(p.x - last.x, p.y - last.y)).toBeLessThan(3);
      last = p;
    }
  });
});
