import type { Vec2 } from '@dgrpg/course-format';
import { describe, expect, it } from 'vitest';
import { beginnerCharacter, playerFromCharacter } from './character-player.ts';
import { type Action, createRound, previewChance, previewReasons } from './round.ts';
import { golfPoints } from './scoring.ts';
import { ownedNodes, skillTree } from './skill-tree.ts';
import { flatHole } from './test-hole.ts';
import { trainingKeys, trainingName } from './training.ts';

const near: Vec2 = [30, 95];
const plannedUpshot: Action = {
  type: 'planned-shot',
  regionId: 'near',
  target: near,
  line: 'straight',
  throwType: 'backhand',
  height: 'normal',
};

const withNodes = (...ids: string[]) => playerFromCharacter({ ...beginnerCharacter, skills: ids });
const chance = (player: ReturnType<typeof withNodes>) =>
  previewChance(createRound(flatHole(), player, 1), plannedUpshot) ?? 0;

describe('golf scoring is lopsided: a bogey costs more than a birdie earns', () => {
  it('gives back less below par than it costs above', () => {
    expect(golfPoints(1, 8)).toBe(-8);
    expect(golfPoints(-1, 8)).toBe(5);
    expect(golfPoints(2, 8)).toBe(-16);
    expect(golfPoints(-2, 8)).toBe(10);
    expect(golfPoints(0, 8)).toBe(0);
  });

  it('applies to the driving skill on a throw', () => {
    const good = { ...withNodes('planned-upshot'), skills: { driving: -1, putting: 2 } };
    const bad = { ...withNodes('planned-upshot'), skills: { driving: 1, putting: 2 } };
    expect(chance(good) - chance(withNodes('planned-upshot', 'driving-1', 'driving-2'))).toBe(5);
    expect(chance(withNodes('planned-upshot', 'driving-1', 'driving-2')) - chance(bad)).toBe(8);
  });
});

describe('training: not learned, learned, mastered', () => {
  it('costs when not learned, nothing when learned, and pays a smaller bonus when mastered', () => {
    const notLearned = chance(withNodes());
    const learned = chance(withNodes('planned-upshot'));
    const mastered = chance(withNodes('planned-upshot', 'mastery-kind-upshot'));
    expect(learned - notLearned).toBe(45);
    expect(mastered - learned).toBe(23);
    expect(mastered - learned).toBeLessThan(learned - notLearned);
  });

  it('shows each state in the breakdown', () => {
    const labels = (player: ReturnType<typeof withNodes>) =>
      previewReasons(createRound(flatHole(), player, 1), plannedUpshot).map((reason) => reason.source);
    expect(labels(withNodes())).toContain('Untrained Big Brained Upshot');
    expect(labels(withNodes('planned-upshot'))).not.toContain('Untrained Big Brained Upshot');
    expect(labels(withNodes('planned-upshot', 'mastery-kind-upshot'))).toContain(
      'Mastered Big Brained Upshot',
    );
  });

  it('mastery counts only on something learned', () => {
    expect(chance(withNodes('mastery-kind-upshot'))).toBe(chance(withNodes()));
  });

  it('has a mastery node for every trainable thing, each needing the node that teaches it', () => {
    const masteries = skillTree.filter((node) => node.effects.some((effect) => effect.type === 'master'));
    expect(masteries.map((node) => node.effects[0])).toEqual(
      trainingKeys.map((key) => ({ type: 'master', key })),
    );
    for (const node of masteries) {
      expect(node.requires).toHaveLength(1);
      expect(skillTree.some((other) => other.id === node.requires[0])).toBe(true);
    }
    expect(ownedNodes({ ...beginnerCharacter, skills: masteries.map((node) => node.id) })).toHaveLength(
      trainingKeys.length,
    );
    expect(trainingKeys.map(trainingName)).toContain('Big Brained Drive');
  });
});
