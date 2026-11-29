import { describe, expect, it } from 'vitest';
import { plannedPuttReasons } from './basket-zones.ts';
import { type Modifier, modifier } from './modifiers.ts';
import { beginner, type Player } from './player.ts';
import { puttChance, puttReasons } from './putt.ts';
import { type Action, apply, createRound, previewChance, previewReasons } from './round.ts';
import { flatHole } from './test-hole.ts';
import { rangeFor, throwChance, throwReasons } from './throw.ts';
import { canopyReasons, trunkReasons } from './trees.ts';

const withRule = (rule: Modifier): Player => ({ ...beginner, rules: [rule] });
const total = (reasons: readonly { readonly value: number }[]) =>
  reasons.reduce((sum, reason) => sum + reason.value, 0);
const shot: Action = { type: 'standard-shot', target: [30, 90] };
const seeds = Array.from({ length: 100 }, (_, index) => index + 1);

describe('character modifiers in rolls', () => {
  const chalk = modifier('release', 'chance', 'test:rule', 'Test rule', 6);

  it('change only the roll they name, and the reason names the source', () => {
    const player = withRule(chalk);
    const hole = flatHole();
    const lie = hole.tee;
    const before = throwReasons(beginner, lie, [30, 90]);
    const after = throwReasons(player, lie, [30, 90]);
    expect(after).toEqual([...before, { source: 'Test rule', value: 6 }]);
    expect(puttReasons(player, [30, 25], hole.basket)).toEqual(puttReasons(beginner, [30, 25], hole.basket));
    expect(trunkReasons(player)).toEqual(trunkReasons(beginner));
    expect(throwChance(player, lie, [30, 90])).toBe(throwChance(beginner, lie, [30, 90]) + 6);
  });

  it('reach the preview through the round', () => {
    const round = createRound(flatHole(), withRule(chalk), 3);
    expect(previewReasons(round, shot).map((reason) => reason.source)).toContain('Test rule');
    expect(previewChance(round, shot)).toBe(throwChance(beginner, round.lie, [30, 90]) + 6);
  });

  it('apply the same rule to putts, planned putts and trees by roll kind', () => {
    const hole = flatHole();
    const putt = withRule(modifier('putt', 'chance', 'test:putt', 'Putt rule', 4));
    expect(total(puttReasons(putt, [30, 25], hole.basket))).toBe(
      total(puttReasons(beginner, [30, 25], hole.basket)) + 4,
    );
    expect(puttChance(putt, [30, 25], hole.basket)).toBe(puttChance(beginner, [30, 25], hole.basket) + 4);
    expect(total(plannedPuttReasons(putt, [30, 25], hole.basket, 'band'))).toBe(
      total(plannedPuttReasons(beginner, [30, 25], hole.basket, 'band')) + 4,
    );
    const tree = withRule(modifier('tree', 'chance', 'test:tree', 'Tree rule', 9));
    expect(total(trunkReasons(tree))).toBe(total(trunkReasons(beginner)) + 9);
    const oak = {
      id: 't',
      position: [0, 0] as const,
      trunk: { radius: 0.3, height: 5 },
      canopy: { radius: 3, base: 3, top: 7, density: 0.5 },
    };
    expect(total(canopyReasons(tree, oak))).toBe(total(canopyReasons(beginner, oak)) + 9);
  });

  it('a lay-up ignores character modifiers because it is the safe shot', () => {
    const putt = withRule(modifier('putt', 'chance', 'test:putt', 'Putt rule', 4));
    expect(plannedPuttReasons(putt, [30, 25], flatHole().basket, 'layup')).toEqual(
      plannedPuttReasons(beginner, [30, 25], flatHole().basket, 'layup'),
    );
  });

  it('distance modifiers move the range, scatter modifiers move where discs land', () => {
    const far = withRule(modifier('release', 'distance', 'test:range', 'Range', 10));
    expect(rangeFor(far)).toBe(121);
    const steady = withRule(modifier('release', 'scatter', 'test:steady', 'Steady', -50));
    const spread = (player: Player) =>
      seeds.reduce(
        (sum, seed) => sum + Math.abs(apply(createRound(flatHole(), player, seed), shot).state.lie[0] - 30),
        0,
      );
    expect(spread(steady)).toBeLessThan(spread(beginner));
  });

  it('roll-out modifiers lengthen the roll after landing', () => {
    const rolly = withRule(modifier('roll', 'distance', 'test:roll', 'Rollout', 100));
    const meanY = (player: Player) =>
      seeds.reduce((sum, seed) => sum + apply(createRound(flatHole(), player, seed), shot).state.lie[1], 0);
    // The disc travels toward lower z, so a longer roll ends at a smaller z.
    expect(meanY(rolly)).toBeLessThan(meanY(beginner));
  });
});
