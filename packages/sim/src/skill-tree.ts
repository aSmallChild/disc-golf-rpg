import type { Character, SkillId } from './character.ts';
import { type Modifier, type ModifierKind, modifier, type RollKind } from './modifiers.ts';
import type { Refusal } from './planned.ts';
import type { PlannedShotKind, ShotHeight, ThrowLine, ThrowType } from './player.ts';
import { type TrainingKey, trainingName } from './training.ts';
import { SKILL_POINTS_PER_STROKE, STARTING_SKILL } from './tuning.ts';

/**
 * Skill tree v1. Everything here is a *(suggestion)*: the user has not reviewed the tree
 * (`ideas/skill-tree.md` is a draft). It is data only, so changing it is editing `skillTree`.
 */

/** Golf-scored skills a node can move one stroke toward par (negative steps are better). */
export type GolfSkill = 'driving' | 'putting' | 'luck';

export type SkillEffect =
  | { readonly type: 'unlock'; readonly what: 'plannedShot'; readonly value: PlannedShotKind }
  | { readonly type: 'unlock'; readonly what: 'line'; readonly value: ThrowLine }
  | { readonly type: 'unlock'; readonly what: 'throwType'; readonly value: ThrowType }
  | { readonly type: 'unlock'; readonly what: 'shotHeight'; readonly value: ShotHeight }
  /** Turns a learned shot part into a bonus instead of just no penalty (`training.ts`). */
  | { readonly type: 'master'; readonly key: TrainingKey }
  /** Moves a golf-scored skill by `steps` strokes (-1 is one stroke better). */
  | { readonly type: 'skill'; readonly skill: GolfSkill; readonly steps: number }
  | {
      readonly type: 'modifier';
      readonly roll: RollKind;
      readonly kind: ModifierKind;
      readonly value: number;
    };

export type SkillNode = {
  readonly id: SkillId;
  readonly name: string;
  readonly description: string;
  readonly cost: number;
  readonly requires: readonly SkillId[];
  readonly kind: 'chance' | 'unlock';
  readonly effects: readonly SkillEffect[];
};

const unlockNode = (
  id: SkillId,
  name: string,
  description: string,
  cost: number,
  effect: Extract<SkillEffect, { type: 'unlock' }>,
  requires: readonly SkillId[] = [],
): SkillNode => ({ id, name, description, cost, requires, kind: 'unlock', effects: [effect] });

/** Mastery of a learned shot part. Needs the node that teaches it. *(suggestion)* names and costs. */
const masteryNode = (key: TrainingKey, learnedBy: SkillId, cost: number): SkillNode => ({
  id: `mastery-${key.replace(':', '-')}`,
  name: `${trainingName(key).replace(/^./, (letter) => letter.toUpperCase())} mastery`,
  description: 'Practised until it is a strength: a bonus instead of just no penalty.',
  cost,
  requires: [learnedBy],
  kind: 'chance',
  effects: [{ type: 'master', key }],
});

const chanceNode = (
  id: SkillId,
  name: string,
  description: string,
  cost: number,
  effects: readonly SkillEffect[],
  requires: readonly SkillId[] = [],
): SkillNode => ({ id, name, description, cost, requires, kind: 'chance', effects });

/** Order matters: unlocks are listed in tree order, so the shown lists are stable. */
export const skillTree: readonly SkillNode[] = [
  unlockNode(
    'planned-putt',
    'Big Brained Putt',
    'Pick a zone on the basket instead of the centre chains.',
    2,
    { type: 'unlock', what: 'plannedShot', value: 'putt' },
  ),
  unlockNode('planned-upshot', 'Big Brained Upshot', 'Plan the line of throws up to 80 m.', 2, {
    type: 'unlock',
    what: 'plannedShot',
    value: 'upshot',
  }),
  unlockNode(
    'planned-drive',
    'Big Brained Drive',
    'Plan the line of long throws.',
    3,
    { type: 'unlock', what: 'plannedShot', value: 'drive' },
    ['planned-upshot'],
  ),
  unlockNode('line-hyzer', 'Hyzer line', 'Throw the forgiving, left-fading shape.', 1, {
    type: 'unlock',
    what: 'line',
    value: 'hyzer',
  }),
  unlockNode(
    'line-anhyzer',
    'Anhyzer line',
    'Throw the shape that turns over and has to be held.',
    2,
    { type: 'unlock', what: 'line', value: 'anhyzer' },
    ['line-hyzer'],
  ),
  unlockNode('throw-forehand', 'Forehand', 'Throw forehand in a Planned Shot.', 2, {
    type: 'unlock',
    what: 'throwType',
    value: 'forehand',
  }),
  unlockNode(
    'shot-low-ceiling',
    'Low ceiling',
    'Keep a disc under the branches, at the cost of distance.',
    2,
    { type: 'unlock', what: 'shotHeight', value: 'low' },
    ['planned-upshot'],
  ),
  masteryNode('kind:putt', 'planned-putt', 3),
  masteryNode('kind:upshot', 'planned-upshot', 3),
  masteryNode('kind:drive', 'planned-drive', 3),
  masteryNode('line:hyzer', 'line-hyzer', 2),
  masteryNode('line:anhyzer', 'line-anhyzer', 3),
  masteryNode('throwType:forehand', 'throw-forehand', 3),
  masteryNode('height:low', 'shot-low-ceiling', 3),
  chanceNode('driving-1', 'Driving I', 'One stroke better at driving.', 1, [
    { type: 'skill', skill: 'driving', steps: -1 },
  ]),
  chanceNode(
    'driving-2',
    'Driving II',
    'Another stroke better at driving.',
    2,
    [{ type: 'skill', skill: 'driving', steps: -1 }],
    ['driving-1'],
  ),
  chanceNode('putting-1', 'Putting I', 'One stroke better at putting.', 1, [
    { type: 'skill', skill: 'putting', steps: -1 },
  ]),
  chanceNode(
    'putting-2',
    'Putting II',
    'Another stroke better at putting.',
    2,
    [{ type: 'skill', skill: 'putting', steps: -1 }],
    ['putting-1'],
  ),
  chanceNode('soft-hands', 'Soft hands', 'Better feel for the chains on every putt.', 2, [
    { type: 'modifier', roll: 'putt', kind: 'chance', value: SKILL_POINTS_PER_STROKE },
  ]),
  chanceNode('rollout', 'Rollout', 'Discs roll further after landing.', 2, [
    { type: 'modifier', roll: 'roll', kind: 'distance', value: 40 },
  ]),
  chanceNode('lucky-streak', 'Lucky streak', 'One stroke better luck.', 2, [
    { type: 'skill', skill: 'luck', steps: -1 },
  ]),
];

const nodeById = (id: SkillId): SkillNode | undefined => skillTree.find((node) => node.id === id);

/** Nodes the character owns, in tree order. */
export const ownedNodes = (character: Character): readonly SkillNode[] =>
  skillTree.filter((node) => character.skills.includes(node.id));

const refuse = (why: string): Refusal => ({ allowed: false, why });

/** `{ ok: true }` or the reason a node cannot be bought right now. */
export const canBuySkill = (character: Character, id: SkillId): { readonly ok: true } | Refusal => {
  const node = nodeById(id);
  if (!node) return refuse('There is no such skill.');
  if (character.skills.includes(id)) return refuse(`${node.name} is already learned.`);
  const missing = node.requires.filter((required) => !character.skills.includes(required));
  if (missing.length > 0) {
    const names = missing.map((required) => nodeById(required)?.name ?? required).join(', ');
    return refuse(`${node.name} needs ${names} first.`);
  }
  if (character.skillPoints < node.cost) {
    return refuse(`${node.name} costs ${node.cost} skill points. You have ${character.skillPoints}.`);
  }
  return { ok: true };
};

export const buySkill = (character: Character, id: SkillId): Character | Refusal => {
  const check = canBuySkill(character, id);
  const node = nodeById(id);
  if (!('ok' in check) || !node) return check as Refusal;
  return { ...character, skillPoints: character.skillPoints - node.cost, skills: [...character.skills, id] };
};

/** Where skill points come from is undecided (T-01, T-02), so callers decide when to award them. */
export const awardSkillPoints = (character: Character, points: number): Character => ({
  ...character,
  skillPoints: character.skillPoints + Math.max(0, Math.floor(points)),
});

export type Unlocks = {
  readonly plannedShots: readonly PlannedShotKind[];
  readonly lines: readonly ThrowLine[];
  readonly throwTypes: readonly ThrowType[];
  readonly shotHeights: readonly ShotHeight[];
  readonly mastered: readonly TrainingKey[];
};

/** What the character may do, always including the free basics. */
export const unlocksOf = (character: Character): Unlocks => {
  const effects = ownedNodes(character).flatMap((node) => node.effects);
  const pick = <T extends string>(what: string): readonly T[] =>
    effects.flatMap((effect) =>
      effect.type === 'unlock' && effect.what === what ? [effect.value as T] : [],
    );
  return {
    plannedShots: pick<PlannedShotKind>('plannedShot'),
    lines: ['straight', ...pick<ThrowLine>('line')],
    throwTypes: ['backhand', ...pick<ThrowType>('throwType')],
    shotHeights: ['normal', ...pick<ShotHeight>('shotHeight')],
    mastered: effects.flatMap((effect) => (effect.type === 'master' ? [effect.key] : [])),
  };
};

/** Golf-scored skills after the bought nodes. Everyone starts at +2 (`ideas/skill-scoring.md`). */
export const skillLevelsOf = (character: Character): Readonly<Record<GolfSkill, number>> => {
  const effects = ownedNodes(character).flatMap((node) => node.effects);
  const level = (skill: GolfSkill): number =>
    effects.reduce(
      (sum, effect) => (effect.type === 'skill' && effect.skill === skill ? sum + effect.steps : sum),
      STARTING_SKILL,
    );
  return { driving: level('driving'), putting: level('putting'), luck: level('luck') };
};

/** Plain bonuses from bought nodes, named after the node so the breakdown says where they come from. */
export const skillModifiers = (character: Character): readonly Modifier[] =>
  ownedNodes(character).flatMap((node) =>
    node.effects.flatMap((effect) =>
      effect.type === 'modifier'
        ? [modifier(effect.roll, effect.kind, `skill:${node.id}`, node.name, effect.value)]
        : [],
    ),
  );

/** Problems with the tree's data: duplicate ids, unknown or cyclic requirements, mislabelled kinds. */
export const validateSkillTree = (nodes: readonly SkillNode[]): readonly string[] => {
  const ids = nodes.map((node) => node.id);
  const duplicates = ids.filter((id, index) => ids.indexOf(id) !== index).map((id) => `duplicate id ${id}`);
  const unknown = nodes.flatMap((node) =>
    node.requires
      .filter((required) => !ids.includes(required))
      .map((r) => `${node.id} requires unknown ${r}`),
  );
  const reaches = (from: SkillId, target: SkillId, seen: readonly SkillId[]): boolean =>
    (nodes.find((node) => node.id === from)?.requires ?? []).some(
      (next) => next === target || (!seen.includes(next) && reaches(next, target, [...seen, next])),
    );
  const cycles = nodes
    .filter((node) => reaches(node.id, node.id, []))
    .map((node) => `${node.id} is in a cycle`);
  const kinds = nodes
    .filter((node) => (node.kind === 'unlock') !== node.effects.every((effect) => effect.type === 'unlock'))
    .map((node) => `${node.id} kind does not match its effects`);
  return [...duplicates, ...unknown, ...cycles, ...kinds];
};
