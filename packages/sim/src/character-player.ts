import { attributeModifiers, perceptionOf, rangeAdjustment } from './attributes.ts';
import { type Character, newCharacter } from './character.ts';
import { discCatalogue, starterDiscs } from './discs.ts';
import { equippedItems, gearModifiers } from './gear.ts';
import type { Player } from './player.ts';
import { skillLevelsOf, skillModifiers, skillTree, unlocksOf } from './skill-tree.ts';
import { STARTING_MAX_RANGE } from './tuning.ts';

export const beginnerCharacter: Character = newCharacter('beginner', 'You');

/** A beginner with every unlock node bought, for play-testing. Skills stay at beginner level so the odds stay honest. */
export const testerCharacter: Character = {
  ...newCharacter('tester', 'Tester'),
  discs: [
    ...starterDiscs,
    ...discCatalogue.map((candidate) => ({ uid: `${candidate.id}-1`, model: candidate.id, wear: 0 })),
  ],
  skills: skillTree.filter((node) => node.kind === 'unlock').map((node) => node.id),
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
    maxRange: STARTING_MAX_RANGE + rangeAdjustment(character),
    perception: perceptionOf(character),
    carrying: equippedItems(character).map((item) => item.id),
    composure: character.attributes.composure,
    touch: character.attributes.touch,
    ...(character.discs ? { discs: character.discs } : {}),
    ...unlocksOf(character),
    rules: [...attributeModifiers(character), ...skillModifiers(character), ...gearModifiers(character)],
  };
};
