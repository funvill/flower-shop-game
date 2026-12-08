import { plates, slotCount } from '../src/ui/book';
import { playedUntil } from '../src/state/dev';
import { placeFlowers } from '../src/world/placement';
import { townMap } from '../src/world/towns';
import { lucySlotOn, queueFor, reasonOf, receiverOf, saleOrder } from '../src/story/story';
import { CAST, SCRIPT } from '../src/story/script';
import { DAYS, FLOWER_SEED, LUCY_FLOWER, LUCY_TYPE, PER_DAY, TOTAL } from '../src/config';
import { GROWER } from '../src/story/script';

const finished = playedUntil(placeFlowers(FLOWER_SEED, townMap(0)), DAYS + 1, 0);

test('a finished town has a plate for every flower', () => {
  expect(plates(finished.flowers)).toHaveLength(TOTAL);
});

test('the first plate carries the reason of the first person served', () => {
  expect(plates(finished.flowers)[0].reason).toBe(CAST[SCRIPT[0].queue[0].person].reason);
});

test('one plate for each person carries their pressed treasure, each treasure once', () => {
  const pressed = plates(finished.flowers).map(p => p.pressed).filter((g): g is string => g !== null);
  expect(pressed).toHaveLength(CAST.length);
  expect([...pressed].sort()).toEqual(CAST.map(c => c.treasure).sort());
});

test('the plates follow the picking order, day then slot, each with that flower\'s type and reason', () => {
  const order = finished.flowers.filter(f => f.pickedDay !== null)
    .sort((a, b) => a.pickedDay! - b.pickedDay! || a.pickedSlot! - b.pickedSlot!);
  const shown = plates([...finished.flowers].reverse());   // the order given does not matter
  order.forEach((f, i) => {
    expect(shown[i].type).toBe(f.type);
    const place = saleOrder(f.pickedDay!, lucySlotOn(f.pickedDay!, finished.flowers)).indexOf(f.pickedSlot!);
    expect(shown[i].reason).toBe(reasonOf(receiverOf(f.pickedDay!, place)));
  });
});

test("Lucy's own flower is picked on the last day, is sold to Lucy, and its plate carries her reason", () => {
  const hers = finished.flowers.find(f => f.id === LUCY_FLOWER)!;
  expect(hers.type).toBe(LUCY_TYPE);
  expect(hers.pickedDay).toBe(DAYS);
  expect(queueFor(DAYS).indexOf(GROWER)).toBeLessThan(PER_DAY);          // she is served that day
  const all = plates(finished.flowers);
  expect(all.filter(p => p.type === LUCY_TYPE)).toHaveLength(1);
  expect(all.find(p => p.type === LUCY_TYPE)).toMatchObject({ reason: CAST[GROWER].reason });
  // Everyone else served that day still gets one flower each: every reason of the day's served six appears once.
  const lastDay = all.slice(-PER_DAY).map(p => p.reason).sort();
  expect(lastDay).toEqual(queueFor(DAYS).slice(0, PER_DAY).map(id => CAST[id].reason).sort());
});

test('unpicked flowers have no plate', () => {
  const morning = playedUntil(placeFlowers(FLOWER_SEED, townMap(0)), 3, 0);
  expect(plates(morning.flowers)).toHaveLength(2 * PER_DAY);
});

test('the last page is always free for the photo', () => {
  expect(slotCount(30)).toBe(40);   // a whole town: the last two plates, a page of bare paper, then the photo
  expect(slotCount(28)).toBe(32);
  expect(slotCount(29)).toBe(40);
  expect(slotCount(0)).toBe(8);
  for (let n = 0; n <= 40; n++) { expect(slotCount(n) % 8).toBe(0); expect(slotCount(n) - n).toBeGreaterThanOrEqual(4); }
});
