import { describe, expect, it } from 'vitest';
import { AP_PER_THROW, apCostsOf, totalAp } from './clock.ts';
import { tester } from './player.ts';
import { type Action, createRound, previewClock } from './round.ts';
import { flatHole } from './test-hole.ts';

const standard: Action = { type: 'standard-shot', target: [30, 90] };
const planned: Action = {
  type: 'planned-shot',
  regionId: 'near',
  target: [30, 95],
  line: 'straight',
  throwType: 'backhand',
  height: 'normal',
};
const plannedPutt = (zone: 'centre-chains' | 'layup'): Action => ({ type: 'planned-putt', zone });

describe('shot clock (action points)', () => {
  it('prices a Big Brained Shot above a Standard Shot, and a planned putt above a standard putt', () => {
    expect(totalAp(apCostsOf(standard, 'throw'))).toBe(8);
    expect(totalAp(apCostsOf(planned, 'throw'))).toBe(18);
    expect(totalAp(apCostsOf(standard, 'putt'))).toBe(4);
    expect(totalAp(apCostsOf(plannedPutt('centre-chains'), 'putt'))).toBe(12);
    expect(totalAp(apCostsOf(plannedPutt('layup'), 'putt'))).toBeLessThan(
      totalAp(apCostsOf(plannedPutt('centre-chains'), 'putt')),
    );
  });

  it('names where each cost comes from', () => {
    expect(apCostsOf(planned, 'throw')[0]?.source).toContain('Big Brained');
  });

  it('every single action fits in one throw, so nothing is over budget yet', () => {
    for (const action of [standard, planned, plannedPutt('centre-chains'), plannedPutt('layup')]) {
      const clock = previewClock(createRound(flatHole(), tester, 1), action);
      expect(clock.over).toBe(false);
      expect(clock.remaining).toBe(AP_PER_THROW - clock.cost);
    }
  });

  it('a Standard Shot in putting range is priced as a putt', () => {
    const near = { ...createRound(flatHole(), tester, 1), lie: [30, 26] as const };
    expect(previewClock(near, { type: 'standard-shot', target: [30, 20] }).cost).toBe(4);
    expect(previewClock(createRound(flatHole(), tester, 1), standard).cost).toBe(8);
  });
});
