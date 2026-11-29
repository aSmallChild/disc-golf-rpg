/**
 * FIXTURE for path A's `skillTree` (`plans/notes/a2-skill-tree-v1.md`). Names, costs and
 * effects here are placeholders matching the shape in `character-contract.md`.
 * Replaced by `@dgrpg/sim` exports in `sim-adapter.ts` when A lands.
 */
import type { Character, SkillId } from '@dgrpg/sim';

export type SkillNode = {
  readonly id: SkillId;
  readonly name: string;
  readonly description: string;
  readonly cost: number;
  readonly requires: readonly SkillId[];
  readonly kind: 'chance' | 'unlock';
};

export const skillTree: readonly SkillNode[] = [
  {
    id: 'putt-practice',
    name: 'Putt practice',
    description: 'Putting 1 better (+2 to +1).',
    cost: 1,
    requires: [],
    kind: 'chance',
  },
  {
    id: 'drive-practice',
    name: 'Drive practice',
    description: 'Driving 1 better.',
    cost: 1,
    requires: [],
    kind: 'chance',
  },
  {
    id: 'big-brained-putt',
    name: 'Big Brained Putt',
    description: 'Unlocks Planned Shots for putts.',
    cost: 2,
    requires: ['putt-practice'],
    kind: 'unlock',
  },
  {
    id: 'big-brained-upshot',
    name: 'Big Brained Upshot',
    description: 'Unlocks Planned Shots for upshots.',
    cost: 2,
    requires: ['drive-practice'],
    kind: 'unlock',
  },
  {
    id: 'big-brained-drive',
    name: 'Big Brained Drive',
    description: 'Unlocks Planned Shots for drives.',
    cost: 3,
    requires: ['big-brained-upshot'],
    kind: 'unlock',
  },
  {
    id: 'forehand',
    name: 'Forehand',
    description: 'Unlocks forehand throws and the anhyzer line.',
    cost: 2,
    requires: ['drive-practice'],
    kind: 'unlock',
  },
  {
    id: 'hyzer',
    name: 'Hyzer',
    description: 'Unlocks the hyzer line.',
    cost: 1,
    requires: ['drive-practice'],
    kind: 'unlock',
  },
  {
    id: 'low-ceiling',
    name: 'Low ceiling',
    description: 'Unlocks low shots that stay under branches.',
    cost: 2,
    requires: ['hyzer'],
    kind: 'unlock',
  },
];

export type Refusal = { readonly allowed: false; readonly why: string };

export const canBuySkill = (character: Character, id: SkillId): true | Refusal => {
  const node = skillTree.find((candidate) => candidate.id === id);
  if (!node) return { allowed: false, why: 'No such skill.' };
  if (character.skills.includes(id)) return { allowed: false, why: 'Already learned.' };
  const missing = node.requires.filter((required) => !character.skills.includes(required));
  if (missing.length > 0) {
    const names = missing.map((m) => skillTree.find((candidate) => candidate.id === m)?.name ?? m);
    return { allowed: false, why: `Needs ${names.join(', ')} first.` };
  }
  if (character.skillPoints < node.cost) {
    return {
      allowed: false,
      why: `Costs ${node.cost} skill point${node.cost === 1 ? '' : 's'}, you have ${character.skillPoints}.`,
    };
  }
  return true;
};

export const buySkill = (character: Character, id: SkillId): Character | Refusal => {
  const check = canBuySkill(character, id);
  if (check !== true) return check;
  const node = skillTree.find((candidate) => candidate.id === id);
  return node
    ? { ...character, skillPoints: character.skillPoints - node.cost, skills: [...character.skills, id] }
    : { allowed: false, why: 'No such skill.' };
};
