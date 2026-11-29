import { type Character, newCharacter } from './character.ts';
import type { Modifier } from './modifiers.ts';
import type { Player } from './player.ts';
import {
  ARM_RANGE_PER_POINT,
  ATTRIBUTE_BASELINE,
  STARTING_MAX_RANGE,
  STARTING_SKILL,
  TOUCH_CHANCE_PER_POINT,
} from './tuning.ts';

export const beginnerCharacter: Character = newCharacter('beginner', 'You');

/** Every character the same as a beginner for now; the skill tree fills in what the tester has bought. */
export const testerCharacter: Character = { ...newCharacter('tester', 'Tester') };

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
export const playerFromCharacter = (character: Character): Player => ({
  name: character.name,
  skills: { driving: STARTING_SKILL, putting: STARTING_SKILL },
  luck: STARTING_SKILL,
  maxRange: STARTING_MAX_RANGE + attributeDelta(character, 'arm') * ARM_RANGE_PER_POINT,
  plannedShots: [],
  lines: ['straight'],
  throwTypes: ['backhand'],
  shotHeights: ['normal'],
  rules: attributeRules(character),
});
