import { describe, expect, it } from 'vitest';
import {
  deleteLoadout,
  MAX_LOADOUTS,
  type NamedLoadout,
  renameLoadout,
  saveLoadout,
  usableLoadout,
} from './loadouts.ts';

const added = (result: ReturnType<typeof saveLoadout>): readonly NamedLoadout[] => {
  if (!Array.isArray(result)) throw new Error('expected a list');
  return result;
};

describe('loadouts', () => {
  it('stores up to the maximum, then refuses', () => {
    const names = Array.from({ length: MAX_LOADOUTS }, (_, i) => `L${i}`);
    const full = names.reduce<readonly NamedLoadout[]>(
      (list, name) => added(saveLoadout(list, name, {})),
      [],
    );
    expect(full).toHaveLength(MAX_LOADOUTS);
    expect(saveLoadout(full, 'one more', {})).toMatchObject({ allowed: false });
  });

  it('overwrites a loadout with the same name', () => {
    const one = added(saveLoadout([], 'Wet day', { head: 'cap' }));
    const two = added(saveLoadout(one, 'Wet day', { head: 'hood' }));
    expect(two).toHaveLength(1);
    expect(two[0]?.loadout).toEqual({ head: 'hood' });
  });

  it('refuses a blank name', () => {
    expect(saveLoadout([], '  ', {})).toMatchObject({ allowed: false });
  });

  it('renames and deletes', () => {
    const list = added(saveLoadout([], 'A', {}));
    const id = list[0]?.id ?? '';
    expect(renameLoadout(list, id, 'B')[0]?.name).toBe('B');
    expect(deleteLoadout(list, id)).toEqual([]);
  });

  it('drops items the character no longer owns', () => {
    expect(usableLoadout({ head: 'cap', eyes: 'shades' }, ['cap'])).toEqual({ head: 'cap' });
  });
});
