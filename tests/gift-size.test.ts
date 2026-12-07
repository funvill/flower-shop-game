import { describe, expect, it } from 'vitest';
import { GIFT_SIZE } from '../src/config';
import { GIFTS } from '../src/story/script';
import { GIFT_PX, giftPx } from '../src/render/gifts';

describe('gift sizes', () => {
  it('names only gifts there are', () => {
    const ids = new Set(GIFTS.map(g => g.id));
    for (const id of Object.keys(GIFT_SIZE)) expect(ids.has(id), id).toBe(true);
  });

  it('keeps a treasure bigger than a small gift, and an unnamed gift at the apple size', () => {
    expect(giftPx('fiddle')).toBeGreaterThan(giftPx('apple'));
    expect(giftPx('kite')).toBeGreaterThan(giftPx('apple'));
    expect(giftPx('watch')).toBeLessThan(giftPx('apple'));
    expect(giftPx('apple')).toBe(GIFT_PX);
  });
});
