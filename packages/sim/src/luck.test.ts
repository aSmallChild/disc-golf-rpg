import { describe, expect, it } from 'vitest';
import { LUCK_STEP, type LuckRoll, luckModifiers } from './luck.ts';
import { beginner, tester } from './player.ts';
import { puttReasons } from './putt.ts';
import { throwReasons } from './throw.ts';

const withLuck = (luck: number) => ({ ...beginner, luck });

describe('luck seam', () => {
  it('is switched off for every roll except the tree rolls that already used it', () => {
    const off = (Object.keys(LUCK_STEP) as LuckRoll[]).filter((roll) => LUCK_STEP[roll] === 0);
    expect(off.sort()).toEqual(['basket-zone', 'putt', 'release']);
    expect(LUCK_STEP.canopy).toBe(3);
    expect(LUCK_STEP.trunk).toBe(5);
  });

  it('costs step points per stroke of bad luck on a live roll', () => {
    const [reason] = luckModifiers(withLuck(2), 'canopy');
    expect(reason?.value).toBe(-6);
    expect(reason?.label).toContain('Luck');
    // Good luck gives back less than bad luck costs: a bogey outweighs a birdie.
    expect(luckModifiers(withLuck(-1), 'trunk')[0]?.value).toBe(3);
  });

  it('adds nothing at par luck or on a switched-off roll', () => {
    expect(luckModifiers(withLuck(0), 'canopy')).toEqual([]);
    expect(luckModifiers(withLuck(2), 'release')).toEqual([]);
    expect(luckModifiers(withLuck(2), 'putt')).toEqual([]);
    expect(luckModifiers(withLuck(2), 'basket-zone')).toEqual([]);
  });

  it('leaves the shown chances unchanged while luck is off', () => {
    const lie = [0, 0] as const;
    const target = [60, 0] as const;
    for (const luck of [-2, 0, 2]) {
      expect(throwReasons({ ...tester, luck }, lie, target)).toEqual(
        throwReasons({ ...tester, luck: 0 }, lie, target),
      );
      expect(puttReasons({ ...tester, luck }, lie, [8, 0])).toEqual(
        puttReasons({ ...tester, luck: 0 }, lie, [8, 0]),
      );
    }
  });
});
