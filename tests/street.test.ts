import { STREET_SPOTS, slot } from '../src/world/street';
import { LINES, NONE_LEFT, stageFor } from '../src/content/lines';
test('street decay grows by stage', () => { expect([1, 2, 3].map(s => STREET_SPOTS.filter(x => x.stage === s).length)).toEqual([4, 6, 6]); });
test('queue places run rightwards off the screen', () => { expect(slot(0)).toBe(640); expect(slot(7)).toBeGreaterThan(1376); });
test('line stage by day', () => { expect([1, 2, 3, 4, 5].map(stageFor)).toEqual(['early', 'early', 'mid', 'mid', 'late']); });
test('there are lines for every stage', () => { for (const s of ['early', 'mid', 'late'] as const) { expect(LINES[s].length).toBeGreaterThanOrEqual(6); expect(NONE_LEFT[s].length).toBeGreaterThanOrEqual(2); } });
