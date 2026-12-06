import { playedUntil, afternoonOf } from '../src/state/dev';
import { placeFlowers } from '../src/world/placement';
import { townMap } from '../src/world/towns';
import { FLOWER_SEED, TOWNS, DAYS, PER_DAY, QUEUE, LUCY_FLOWER } from '../src/config';

// The development-only `?day=N` games are built with the real day functions; a refused pick would leave them short.
for (let t = 0; t < TOWNS; t++) describe(`town ${t}`, () => {
  const flowers = placeFlowers(FLOWER_SEED + t, townMap(t));
  test('day N has exactly six picked on each earlier day, and Lucy\'s flower still standing', () => {
    for (let day = 1; day <= DAYS + 1; day++) {
      const s = playedUntil(flowers, day, t);
      expect([s.town, s.day, s.phase]).toEqual([t, day, day > DAYS ? 'lastMorning' : 'morning']);
      expect(s.flowers.filter(f => f.pickedDay !== null)).toHaveLength(PER_DAY * (day - 1));
      for (let d = 1; d < day; d++) expect(s.flowers.filter(f => f.pickedDay === d)).toHaveLength(PER_DAY);
      if (day <= DAYS) expect(s.flowers[LUCY_FLOWER].pickedDay).toBeNull();
    }
  });
  test('the afternoon of any day has the morning\'s six picked and the shop open, the last day\'s with Lucy\'s flower', () => {
    for (let day = 1; day <= DAYS; day++) {
      const s = afternoonOf(playedUntil(flowers, day, t), 2);
      expect([s.phase, s.served, s.queue.length]).toEqual(['afternoon', 2, QUEUE]);
      expect(s.flowers.filter(f => f.pickedDay === day)).toHaveLength(PER_DAY);
      expect(s.flowers[LUCY_FLOWER].pickedDay).toBe(day === DAYS ? DAYS : null);
    }
  });
});
