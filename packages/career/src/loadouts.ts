/**
 * Named loadouts: a UI-level addition stored beside the character, so `Character` in sim is not
 * changed (`plans/notes/b3-skills-inventory-loadout-screens.md`).
 */
import type { Loadout } from '@dgrpg/sim';

export type NamedLoadout = {
  readonly id: string;
  readonly name: string;
  readonly loadout: Loadout;
};

/** *(suggestion)* Number of stored loadouts per character. Open question in the b3 note. */
export const MAX_LOADOUTS = 3;

export const saveLoadout = (
  loadouts: readonly NamedLoadout[],
  name: string,
  loadout: Loadout,
): readonly NamedLoadout[] | { readonly allowed: false; readonly why: string } => {
  const trimmed = name.trim();
  if (trimmed === '') return { allowed: false, why: 'A loadout needs a name.' };
  const existing = loadouts.find((candidate) => candidate.name === trimmed);
  if (existing) return loadouts.map((entry) => (entry === existing ? { ...entry, loadout } : entry));
  if (loadouts.length >= MAX_LOADOUTS) {
    return { allowed: false, why: `Only ${MAX_LOADOUTS} loadouts. Overwrite or delete one.` };
  }
  const id = `loadout-${loadouts.reduce((highest, entry) => Math.max(highest, Number(entry.id.slice(8)) || 0), 0) + 1}`;
  return [...loadouts, { id, name: trimmed, loadout }];
};

export const renameLoadout = (
  loadouts: readonly NamedLoadout[],
  id: string,
  name: string,
): readonly NamedLoadout[] => {
  const trimmed = name.trim();
  return trimmed === ''
    ? loadouts
    : loadouts.map((entry) => (entry.id === id ? { ...entry, name: trimmed } : entry));
};

export const deleteLoadout = (loadouts: readonly NamedLoadout[], id: string): readonly NamedLoadout[] =>
  loadouts.filter((entry) => entry.id !== id);

/**
 * Items in the loadout that the character no longer owns (sold) are dropped, so applying a
 * stored loadout never equips something that is gone.
 */
export const usableLoadout = (loadout: Loadout, inventory: readonly string[]): Loadout =>
  Object.fromEntries(
    Object.entries(loadout).filter(([, item]) => item !== undefined && inventory.includes(item)),
  );
