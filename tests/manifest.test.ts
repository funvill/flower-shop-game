import { ASSETS, resolve } from '../src/art/manifest';
test('ids are unique', () => { expect(new Set(ASSETS.map(a => a.id)).size).toBe(ASSETS.length); });
test('every interim points at a real asset', () => { const ids = new Set(ASSETS.map(a => a.id)); for (const a of ASSETS) if (a.interim) expect(ids.has(a.interim)).toBe(true); });
test('existing art is used as is', () => { expect(resolve('meadow', new Set(['meadow']))).toEqual({ use: 'meadow', placeholder: false }); });
test('missing art falls back to its interim', () => { expect(resolve('street', new Set(['stall']))).toEqual({ use: 'stall', placeholder: false }); });
test('missing art with no interim becomes a placeholder', () => { expect(resolve('cart-open', new Set(['meadow']))).toEqual({ use: 'cart-open', placeholder: true }); });
test('missing art whose interim is also missing becomes a placeholder', () => { expect(resolve('street', new Set())).toEqual({ use: 'street', placeholder: true }); });
test('an unknown id is a programming error', () => { expect(() => resolve('nope', new Set())).toThrow(); });
