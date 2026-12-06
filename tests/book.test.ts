import { plates } from '../src/ui/book';
import { playedUntil } from '../src/state/dev';
import { placeFlowers } from '../src/world/placement';
import { townMap } from '../src/world/towns';
import { reasonOf, receiverOf } from '../src/story/story';
import { CAST } from '../src/story/script';
import { DAYS, FLOWER_SEED, TOTAL } from '../src/config';

const finished = playedUntil(placeFlowers(FLOWER_SEED, townMap(0)), DAYS + 1, 0);

test('a finished town has a plate for every flower', () => {
  expect(plates(finished.flowers)).toHaveLength(TOTAL);
});

test('the first plate is the first flower sold: Lucy\'s, for her mom', () => {
  expect(plates(finished.flowers)[0].reason).toBe('for my mom, who needs cheering up');
});

test('exactly eight plates carry a pressed treasure, each treasure once', () => {
  const pressed = plates(finished.flowers).map(p => p.pressed).filter((g): g is string => g !== null);
  expect(pressed).toHaveLength(8);
  expect([...pressed].sort()).toEqual(CAST.map(c => c.treasure).sort());
});

test('the plates follow the picking order, day then slot, each with that flower\'s type and reason', () => {
  const order = finished.flowers.filter(f => f.pickedDay !== null)
    .sort((a, b) => a.pickedDay! - b.pickedDay! || a.pickedSlot! - b.pickedSlot!);
  const shown = plates([...finished.flowers].reverse());   // the order given does not matter
  order.forEach((f, i) => {
    expect(shown[i].type).toBe(f.type);
    expect(shown[i].reason).toBe(reasonOf(receiverOf(f.pickedDay!, f.pickedSlot!)));
  });
});

test('unpicked flowers have no plate', () => {
  const morning = playedUntil(placeFlowers(FLOWER_SEED, townMap(0)), 3, 0);
  expect(plates(morning.flowers)).toHaveLength(12);
});
