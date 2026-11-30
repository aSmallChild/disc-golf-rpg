import { describe, expect, it } from 'vitest';
import type { Character } from './character.ts';
import { beginnerCharacter, playerFromCharacter, testerCharacter } from './character-player.ts';
import { puttReasons } from './putt.ts';
import { apply, createRound, previewChance, previewReasons } from './round.ts';
import {
  awardSkillPoints,
  buySkill,
  canBuySkill,
  skillTree,
  unlocksOf,
  validateSkillTree,
} from './skill-tree.ts';
import { flatHole } from './test-hole.ts';
import { throwReasons } from './throw.ts';

const bought = (character: Character, ...ids: readonly string[]): Character =>
  ids.reduce<Character>((current, id) => {
    const next = buySkill(awardSkillPoints(current, 10), id);
    if ('allowed' in next) throw new Error(next.why);
    return next;
  }, character);

describe('skill tree data', () => {
  it('is valid: unique ids, known requirements, no cycles, honest kinds', () => {
    expect(validateSkillTree(skillTree)).toEqual([]);
  });

  it('has about a dozen nodes with costs of 1 to 3', () => {
    expect(skillTree.length).toBeGreaterThanOrEqual(12);
    for (const node of skillTree) expect(node.cost).toBeGreaterThanOrEqual(1);
    for (const node of skillTree) expect(node.cost).toBeLessThanOrEqual(3);
  });

  it('catches bad data', () => {
    const [first] = skillTree;
    if (!first) throw new Error('empty tree');
    expect(validateSkillTree([first, first])).toContain(`duplicate id ${first.id}`);
    expect(validateSkillTree([{ ...first, requires: ['nope'] }])).toContain(
      `${first.id} requires unknown nope`,
    );
    expect(validateSkillTree([{ ...first, requires: [first.id] }])).toContain(`${first.id} is in a cycle`);
    expect(validateSkillTree([{ ...first, kind: 'chance' }])).toContain(
      `${first.id} kind does not match its effects`,
    );
  });
});

describe('buying skills', () => {
  it('needs points, requirements and a node that is not owned yet', () => {
    const broke = canBuySkill(beginnerCharacter, 'planned-putt');
    expect('ok' in broke).toBe(false);
    const rich = awardSkillPoints(beginnerCharacter, 5);
    expect(canBuySkill(rich, 'planned-drive')).toMatchObject({ allowed: false });
    expect(canBuySkill(rich, 'nonsense')).toMatchObject({ allowed: false });
    const after = buySkill(rich, 'planned-upshot');
    if ('allowed' in after) throw new Error(after.why);
    expect(after.skills).toEqual(['planned-upshot']);
    expect(after.skillPoints).toBe(3);
    expect(canBuySkill(after, 'planned-upshot')).toMatchObject({ allowed: false });
    expect(rich.skills).toEqual([]);
  });

  it('refuses without changing the character', () => {
    const result = buySkill(beginnerCharacter, 'planned-putt');
    expect(result).toMatchObject({ allowed: false });
  });

  it('awards only whole, positive points', () => {
    expect(awardSkillPoints(beginnerCharacter, 2.9).skillPoints).toBe(2);
    expect(awardSkillPoints(beginnerCharacter, -4).skillPoints).toBe(0);
  });
});

describe('what bought nodes do', () => {
  it('buying a Planned Shot node removes the untrained penalty', () => {
    const hole = flatHole();
    const chance = (character: Character) =>
      previewChance(createRound(hole, playerFromCharacter(character), 1), {
        type: 'planned-shot',
        regionId: 'near',
        target: [30, 95],
        line: 'straight',
        throwType: 'backhand',
        height: 'normal',
      }) ?? 0;
    expect(chance(bought(beginnerCharacter, 'planned-upshot')) - chance(beginnerCharacter)).toBe(45);
  });

  it('lists unlocks in tree order and always includes the basics', () => {
    expect(unlocksOf(beginnerCharacter)).toEqual({
      plannedShots: [],
      lines: ['straight'],
      throwTypes: ['backhand'],
      shotHeights: ['normal'],
      mastered: [],
    });
    expect(
      unlocksOf(bought(beginnerCharacter, 'line-hyzer', 'line-anhyzer', 'throw-forehand')).lines,
    ).toEqual(['straight', 'hyzer', 'anhyzer']);
  });

  it('the tester is a beginner plus every unlock node', () => {
    const tester = playerFromCharacter(testerCharacter);
    expect(tester.plannedShots).toEqual(['putt', 'upshot', 'drive']);
    expect(tester.lines).toEqual(['straight', 'hyzer', 'anhyzer']);
    expect(tester.shotHeights).toEqual(['normal', 'low']);
    expect(tester.skills).toEqual({ driving: 2, putting: 2 });
  });

  it('driving nodes move the skill one stroke each, and the reason shows it', () => {
    const hole = flatHole();
    const reasons = (character: Character) =>
      throwReasons(playerFromCharacter(character), hole.tee, [30, 90]);
    const base = reasons(beginnerCharacter);
    const better = reasons(bought(beginnerCharacter, 'driving-1'));
    expect(better.map((reason) => reason.source)).toContain('Driving skill (Bogey)');
    const driving = (list: typeof base) => list.find((reason) => reason.source.startsWith('Driving'))?.value;
    expect(driving(base)).toBe(-16);
    expect(driving(better)).toBe(-8);
    expect(driving(reasons(bought(beginnerCharacter, 'driving-1', 'driving-2')))).toBeCloseTo(0);
  });

  it('putting and luck nodes only touch their own rolls', () => {
    const hole = flatHole();
    const putter = playerFromCharacter(bought(beginnerCharacter, 'putting-1'));
    const base = playerFromCharacter(beginnerCharacter);
    expect(puttReasons(putter, [30, 25], hole.basket)[1]?.value).toBe(-8);
    expect(throwReasons(putter, hole.tee, [30, 90])).toEqual(throwReasons(base, hole.tee, [30, 90]));
    expect(playerFromCharacter(bought(beginnerCharacter, 'lucky-streak')).luck).toBe(1);
  });

  it('modifier nodes appear in the reasons under the node name', () => {
    const hole = flatHole();
    const player = playerFromCharacter(bought(beginnerCharacter, 'soft-hands'));
    const reasons = puttReasons(player, [30, 25], hole.basket);
    expect(reasons).toContainEqual({ source: 'Soft hands', value: 5 });
    const round = createRound(hole, player, 4, undefined);
    expect(
      previewReasons({ ...round, lie: [30, 25] }, { type: 'standard-shot', target: [30, 20] }),
    ).toContainEqual({
      source: 'Soft hands',
      value: 5,
    });
  });

  it('rollout makes discs roll further', () => {
    const hole = flatHole();
    const seeds = Array.from({ length: 80 }, (_, index) => index + 1);
    const meanZ = (character: Character) => {
      const player = playerFromCharacter(character);
      return (
        seeds.reduce(
          (sum, seed) =>
            sum +
            apply(createRound(hole, player, seed), { type: 'standard-shot', target: [30, 90] }).state.lie[1],
          0,
        ) / seeds.length
      );
    };
    expect(meanZ(bought(beginnerCharacter, 'rollout'))).toBeLessThan(meanZ(beginnerCharacter));
  });
});
