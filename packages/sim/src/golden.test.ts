import type { Hole, Tree, Vec2 } from '@dgrpg/course-format';
import { describe, expect, it } from 'vitest';
import { beginner, type Player, tester } from './player.ts';
import { type Action, apply, createRound, type RoundState } from './round.ts';
import { flatHole } from './test-hole.ts';

/**
 * Golden tests: the whole event stream of fixed-seed rounds is hashed, so a refactor of how
 * chances are built cannot silently change what happens for a given seed.
 * If a rule change is intended, update the hashes and say so in the commit message.
 */

const hash = (text: string): string => {
  const sum = Array.from(text).reduce((acc, char) => (Math.imul(acc, 31) + char.charCodeAt(0)) | 0, 7);
  return (sum >>> 0).toString(16);
};

const forest = (): Hole => {
  const tree = (id: string, position: Vec2): Tree => ({
    id,
    position,
    trunk: { radius: 0.4, height: 6 },
    canopy: { radius: 3, base: 3, top: 8, density: 0.5 },
  });
  return {
    ...flatHole(),
    trees: [tree('a', [30, 120]), tree('b', [27, 100]), tree('c', [33, 70]), tree('d', [30, 40])],
  };
};

/** Standard shots at the basket until holed; a Planned Shot or Planned Putt for the tester when allowed. */
const playOut = (hole: Hole, player: Player, seed: number, planned: boolean): readonly unknown[] => {
  const step = (state: RoundState, log: readonly unknown[], turns: number): readonly unknown[] => {
    if (state.status === 'holed' || turns >= 14) return [...log, state.strokes, state.lie];
    const action: Action = planned
      ? state.lie[1] > 110
        ? {
            type: 'planned-shot',
            regionId: 'far',
            target: [30, 45],
            line: 'hyzer',
            throwType: 'forehand',
            height: 'low',
          }
        : state.lie[1] > 60
          ? {
              type: 'planned-shot',
              regionId: 'near',
              target: [30, 95],
              line: 'straight',
              throwType: 'backhand',
              height: 'normal',
            }
          : state.lie[1] < 31
            ? { type: 'planned-putt', zone: 'left-chains' }
            : { type: 'standard-shot', target: hole.basket }
      : { type: 'standard-shot', target: hole.basket };
    const result = apply(state, action);
    return step(result.state, [...log, result.events], turns + 1);
  };
  return step(createRound(hole, player, seed), [], 0);
};

const seeds = Array.from({ length: 60 }, (_, index) => index + 1);
const digest = (hole: Hole, player: Player, planned: boolean): string =>
  hash(JSON.stringify(seeds.map((seed) => playOut(hole, player, seed, planned))));

describe('golden rounds (identical seeds, identical events)', () => {
  it('beginner on the flat hole', () => {
    expect(digest(flatHole(), beginner, false)).toBe('df89ffa7');
  });
  it('beginner in the forest', () => {
    expect(digest(forest(), beginner, false)).toBe('6b4d3b0a');
  });
  it('tester planning on the flat hole', () => {
    expect(digest(flatHole(), tester, true)).toBe('f1ed04fe');
  });
  it('tester planning in the forest', () => {
    expect(digest(forest(), tester, true)).toBe('b44c416b');
  });
});
