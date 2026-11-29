import { isDenied } from '@dgrpg/career';
import { describe, expect, it } from 'vitest';
import { addCharacter, deleteCharacter, emptySave, updateCharacterOf } from './index.ts';

describe('roster', () => {
  it('adds a character, makes it the last used, and refuses a duplicate', () => {
    const added = addCharacter(emptySave, 'Sam');
    if (isDenied(added)) throw new Error(added.why);
    expect(added.save.lastCharacterId).toBe('sam');
    expect(added.save.characters[0]?.character.money).toBeGreaterThan(0);
    expect(isDenied(addCharacter(added.save, 'sam'))).toBe(true);
  });

  it('updates one character and deletes it', () => {
    const added = addCharacter(emptySave, 'Sam');
    if (isDenied(added)) throw new Error(added.why);
    const richer = updateCharacterOf(added.save, 'sam', (c) => ({ ...c, money: 7 }));
    expect(richer.characters[0]?.character.money).toBe(7);
    expect(added.save.characters[0]?.character.money).not.toBe(7);
    expect(deleteCharacter(richer, 'sam').characters).toEqual([]);
  });
});
