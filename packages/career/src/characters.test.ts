import { describe, expect, it } from 'vitest';
import {
  createCharacter,
  isDenied,
  removeCharacter,
  renameCharacter,
  updateCharacter,
} from './characters.ts';
import { careerData } from './data.ts';

const made = (result: ReturnType<typeof createCharacter>) => {
  if (isDenied(result)) throw new Error(result.why);
  return result;
};

describe('characters', () => {
  it('creates a character with starting money and a unique id', () => {
    const first = made(createCharacter([], '  Sam  '));
    expect(first.created).toMatchObject({ id: 'sam', name: 'Sam', money: careerData.startingMoney });
    const second = made(createCharacter(first.characters, 'sam!'));
    expect(second.created.id).toBe('sam-2');
  });

  it('refuses empty and duplicate names', () => {
    expect(isDenied(createCharacter([], '   '))).toBe(true);
    const one = made(createCharacter([], 'Sam'));
    expect(isDenied(createCharacter(one.characters, 'SAM'))).toBe(true);
  });

  it('renames, removes and updates without mutating the list', () => {
    const { characters, created } = made(createCharacter([], 'Sam'));
    const renamed = renameCharacter(characters, created.id, 'Alex');
    expect(isDenied(renamed)).toBe(false);
    expect(characters[0]?.name).toBe('Sam');
    expect(removeCharacter(characters, created.id)).toEqual([]);
    expect(updateCharacter(characters, { ...created, money: 5 })[0]?.money).toBe(5);
  });
});
