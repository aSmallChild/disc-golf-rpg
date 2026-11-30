/** Pure operations over the list of saved characters (`plans/archive/notes/b2-character-and-course-select.md`). */
import { type Character, newCharacter } from '@dgrpg/sim';
import { careerData } from './data.ts';

export type Denied = { readonly allowed: false; readonly why: string };

const cleanName = (name: string): string =>
  name.trim().replace(/\s+/g, ' ').slice(0, careerData.maxNameLength);

const slug = (name: string): string =>
  name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '') || 'player';

/** Ids stay unique inside the list: "sam", "sam-2", "sam-3". */
const uniqueId = (characters: readonly Character[], name: string): string => {
  const base = slug(name);
  const taken = new Set(characters.map((character) => character.id));
  const free = (n: number): string => {
    const candidate = n === 1 ? base : `${base}-${n}`;
    return taken.has(candidate) ? free(n + 1) : candidate;
  };
  return free(1);
};

export const createCharacter = (
  characters: readonly Character[],
  name: string,
): { readonly characters: readonly Character[]; readonly created: Character } | Denied => {
  const cleaned = cleanName(name);
  if (cleaned === '') return { allowed: false, why: 'Give the character a name.' };
  if (characters.some((character) => character.name.toLowerCase() === cleaned.toLowerCase())) {
    return { allowed: false, why: `There is already a character called ${cleaned}.` };
  }
  const created: Character = {
    ...newCharacter(uniqueId(characters, cleaned), cleaned),
    money: careerData.startingMoney,
    skillPoints: careerData.startingSkillPoints,
  };
  return { characters: [...characters, created], created };
};

export const renameCharacter = (
  characters: readonly Character[],
  id: string,
  name: string,
): readonly Character[] | Denied => {
  const cleaned = cleanName(name);
  if (cleaned === '') return { allowed: false, why: 'Give the character a name.' };
  if (
    characters.some(
      (character) => character.id !== id && character.name.toLowerCase() === cleaned.toLowerCase(),
    )
  ) {
    return { allowed: false, why: `There is already a character called ${cleaned}.` };
  }
  return characters.map((character) => (character.id === id ? { ...character, name: cleaned } : character));
};

export const removeCharacter = (characters: readonly Character[], id: string): readonly Character[] =>
  characters.filter((character) => character.id !== id);

/** Replaces a character by id. Used after buying a skill, equipping, shopping. */
export const updateCharacter = (characters: readonly Character[], updated: Character): readonly Character[] =>
  characters.map((character) => (character.id === updated.id ? updated : character));

export const isDenied = (value: unknown): value is Denied =>
  typeof value === 'object' && value !== null && 'allowed' in value && (value as Denied).allowed === false;
