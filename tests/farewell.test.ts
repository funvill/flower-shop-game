import { cartRolling } from '../src/world/farewell';
import { CART_WHEEL_PX } from '../src/config';
import { wavingPlaces, besideCart } from '../src/world/farewell';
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
    // The cart (150 x 135, base centre on the road) from below the edge to its spot, and her (70 x 108) walking beside it;
    // a person about 60 x 100.
    const road = [[m.arrivalPath[0][0], 768 + 155], ...m.arrivalPath], beside = besideCart(m);
    const overlaps = (p: { x: number; y: number }, cx: number, cy: number, w: number, h: number) =>
      p.x + 30 > cx - w / 2 && p.x - 30 < cx + w / 2 && p.y > cy - h && p.y - 100 < cy;
    for (const p of places) for (let i = 1; i < road.length; i++) for (let k = 0; k <= 40; k++) {
      const cx = road[i - 1][0] + (road[i][0] - road[i - 1][0]) * k / 40, cy = road[i - 1][1] + (road[i][1] - road[i - 1][1]) * k / 40;
      expect(overlaps(p, cx, cy, 150, 135)).toBe(false);
      expect(overlaps(p, cx + beside.dx, cy + beside.dy, 70, 108)).toBe(false);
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

test('the rolling cart is seen from behind or in front on the up and down of the road, side on across it with its handles to her, wheels turning', () => {
  expect(cartRolling(0, -10, 90, 0)).toBe('cart-roll-up-0');
  expect(cartRolling(2, 10, 90, 0)).toBe('cart-roll-down-0');
  expect(cartRolling(-10, 1, 90, 0)).toBe('cart-roll-right-0');
  expect(cartRolling(10, 1, -90, 0)).toBe('cart-roll-left-0');
  expect(cartRolling(0, -10, 90, CART_WHEEL_PX)).toBe('cart-roll-up-1');
});
