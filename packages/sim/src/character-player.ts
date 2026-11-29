import { type Character, newCharacter } from './character.ts';
import { gearModifiers } from './gear.ts';
import type { Modifier } from './modifiers.ts';
import type { Player } from './player.ts';
import { skillLevelsOf, skillModifiers, skillTree, unlocksOf } from './skill-tree.ts';
import {
  ARM_RANGE_PER_POINT,
  ATTRIBUTE_BASELINE,
  STARTING_MAX_RANGE,
  TOUCH_CHANCE_PER_POINT,
} from './tuning.ts';

export const beginnerCharacter: Character = newCharacter('beginner', 'You');

/** A beginner with every unlock node bought, for play-testing. Skills stay at beginner level so the odds stay honest. */
export const testerCharacter: Character = {
  ...newCharacter('tester', 'Tester'),
  skills: skillTree.filter((node) => node.kind === 'unlock').map((node) => node.id),
};

const attributeDelta = (character: Character, id: keyof Character['attributes']): number =>
  character.attributes[id] - ATTRIBUTE_BASELINE;

/**
 * Attribute effects *(suggestion)*. Arm sets range, Touch moves release and putt chances.
 * Composure and Read are reserved for nerves and weather, and do nothing here yet.
 */
const attributeRules = (character: Character): readonly Modifier[] => {
  const touch = attributeDelta(character, 'touch');
  if (touch === 0) return [];
  const label = `Touch (${character.attributes.touch})`;
  const value = touch * TOUCH_CHANCE_PER_POINT;
  return (['release', 'putt'] as const).map((roll) => ({
    roll,
    kind: 'chance' as const,
    source: 'attribute:touch',
    label,
    value,
  }));
};

/**
 * The roll-facing view of a character. Rolls read the `Player`; everything the character
 * owns (attributes, skills, gear) is folded in here, once, as plain data.
 */
export const playerFromCharacter = (character: Character): Player => {
  const levels = skillLevelsOf(character);
  return {
    name: character.name,
    skills: { driving: levels.driving, putting: levels.putting },
    luck: levels.luck,
    maxRange: STARTING_MAX_RANGE + attributeDelta(character, 'arm') * ARM_RANGE_PER_POINT,
    ...unlocksOf(character),
    rules: [...attributeRules(character), ...skillModifiers(character), ...gearModifiers(character)],
  };
};
