/** Character-level changes to a whole save: the glue between `career` functions and `SaveFile`. */
import { createCharacter, type Denied, emptyStats, isDenied } from '@dgrpg/career';
import type { Character } from '@dgrpg/sim';
import { type CharacterSave, putSave, removeSave, type SaveFile, withLast } from './index.ts';

export const addCharacter = (
  save: SaveFile,
  name: string,
): { readonly save: SaveFile; readonly created: Character } | Denied => {
  const result = createCharacter(
    save.characters.map((entry) => entry.character),
    name,
  );
  if (isDenied(result)) return result;
  const entry: CharacterSave = { character: result.created, stats: emptyStats, loadouts: [] };
  return { save: withLast(putSave(save, entry), result.created.id), created: result.created };
};

export const deleteCharacter = (save: SaveFile, id: string): SaveFile => removeSave(save, id);

/** Changes one character's save. Unknown ids leave the save as it was. */
export const updateEntry = (
  save: SaveFile,
  id: string,
  change: (entry: CharacterSave) => CharacterSave,
): SaveFile => {
  const entry = save.characters.find((candidate) => candidate.character.id === id);
  return entry ? putSave(save, change(entry)) : save;
};

/** Convenience for the common case: change only the `Character`. */
export const updateCharacterOf = (
  save: SaveFile,
  id: string,
  change: (character: Character) => Character,
): SaveFile => updateEntry(save, id, (entry) => ({ ...entry, character: change(entry.character) }));
