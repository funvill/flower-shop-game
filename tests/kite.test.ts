import { describe, expect, test } from 'vitest';
import { createKite } from '../src/life/kite';
import { KITE_HEIGHT, KITE_DRIFT, KITE_REST_MAX, KITE_CLIMB, KITE_HANG, KITE_FALL, KITE_ON_GRASS, KITE_GATHER } from '../src/config';
import { CAST } from '../src/story/script';
import { townMap, TOWNS } from '../src/world/towns';
import { handOf } from '../src/render/meadow';
import { KEEP_OUT } from '../src/ui/bubble';

const HAND = 36, ONE_TRY = KITE_REST_MAX + KITE_CLIMB + KITE_HANG + KITE_FALL + KITE_ON_GRASS + KITE_GATHER;

describe("Lucy's kite", () => {
  test('starts in her hand, goes up, comes down to the grass and is back in her hand, again and again', () => {
    const kite = createKite(7, HAND);
    expect(kite.pose()).toEqual({ dx: 0, dy: 0, tilt: 0, aloft: false });
    let tries = 0, wasAloft = false, highest = 0, lowest = 0, farthest = 0;
    for (let i = 0; i < ONE_TRY * 3 * 20; i++) {
      kite.update(0.05, true);
      const p = kite.pose();
      if (p.aloft && !wasAloft) tries++;
      wasAloft = p.aloft;
      highest = Math.max(highest, p.dy); lowest = Math.min(lowest, p.dy); farthest = Math.max(farthest, Math.abs(p.dx));
    }
    expect(tries).toBeGreaterThanOrEqual(3);
    expect(highest).toBeGreaterThan(KITE_HEIGHT * 0.5);
    expect(highest).toBeLessThanOrEqual(KITE_HEIGHT + 4);      // never higher than her best try (a few px of bobbing)
    expect(lowest).toBe(-HAND);                                // it lies on the grass at her feet's height
    expect(farthest).toBeLessThanOrEqual(KITE_DRIFT + 20);
  });

  test('is back in her hand at once when she cannot fly it, and the wait starts again', () => {
    const kite = createKite(7, HAND);
    for (let i = 0; i < 2000 && !kite.pose().aloft; i++) kite.update(0.05, true);
    expect(kite.pose().aloft).toBe(true);
    kite.update(0.05, false);
    expect(kite.pose().aloft).toBe(false);
    kite.update(0.05, true);
    expect(kite.pose().aloft).toBe(false);
  });

  test('does nothing while time stands still, and the same seed gives the same tries', () => {
    const a = createKite(3, HAND), b = createKite(3, HAND), still = createKite(3, HAND);
    for (let i = 0; i < 600; i++) { a.update(0.05, true); b.update(0.05, true); still.update(0, true); expect(a.pose()).toEqual(b.pose()); }
    expect(still.pose().aloft).toBe(false);
  });

  for (let t = 0; t < TOWNS; t++) test(`town ${t}: at its highest it stays below the corner where the picked flowers gather`, () => {
    const lucy = CAST.find(c => c.treasure === 'kite')!.id, post = townMap(t).posts.find(p => p.person === lucy)!;
    const away = post.x >= post.door.x ? 1 : -1, hand = handOf({ person: lucy, x: post.x, y: post.y, flip: away < 0, alpha: 1 });
    const top = hand.y - KITE_HEIGHT - 4 - 16;                 // the kite's top edge, with room for its turn
    const x0 = Math.min(hand.x, hand.x + away * (KITE_DRIFT + 20)) - 16, x1 = Math.max(hand.x, hand.x + away * (KITE_DRIFT + 20)) + 16;
    expect(x1 > KEEP_OUT.x0 && x0 < KEEP_OUT.x1 && top < KEEP_OUT.y1).toBe(false);
  });
});
