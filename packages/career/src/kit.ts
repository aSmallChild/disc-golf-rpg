/**
 * The gear a player takes onto the course (`plans/archive/notes/b3-skills-inventory-loadout-screens.md`).
 * User rule (2026-11-30): two loadouts can be toggled during a round, and between holes the player
 * may change what they wear, but only from the gear they brought with them.
 * Assumption: "brought" is every item in the two chosen loadouts.
 */
import type { ItemId, ItemSlot, Loadout } from '@dgrpg/sim';
import type { Denied } from './characters.ts';

export type RoundKit = {
  /** The one or two loadouts brought. The second is optional. */
  readonly loadouts: readonly [Loadout, ...Loadout[]];
  /** Which of the two is worn now (0 or 1). */
  readonly active: number;
  /** Everything in the bag. Edits can only use these. */
  readonly brought: readonly ItemId[];
};

const itemsOf = (loadout: Loadout): readonly ItemId[] =>
  Object.values(loadout).filter((item): item is ItemId => item !== undefined);

/** A kit from the worn loadout, plus an optional second one to toggle to. */
export const makeKit = (worn: Loadout, second?: Loadout): RoundKit => {
  const loadouts: readonly [Loadout, ...Loadout[]] = second ? [worn, second] : [worn];
  return {
    loadouts,
    active: 0,
    brought: [...new Set(loadouts.flatMap(itemsOf))],
  };
};

export const kitLoadout = (kit: RoundKit): Loadout => kit.loadouts[kit.active] ?? kit.loadouts[0];

export const canToggle = (kit: RoundKit): boolean => kit.loadouts.length > 1;

/** Switches to the other loadout. A kit with one loadout stays as it is. */
export const toggleKit = (kit: RoundKit): RoundKit =>
  canToggle(kit) ? { ...kit, active: (kit.active + 1) % kit.loadouts.length } : kit;

/** Wears `itemId` in `slot`, or empties the slot. Only brought gear is allowed, and only in its own slot. */
export const wearInKit = (
  kit: RoundKit,
  slot: ItemSlot,
  itemId: ItemId | undefined,
  slotOf: (id: ItemId) => ItemSlot | undefined,
): RoundKit | Denied => {
  const current = kitLoadout(kit);
  if (itemId === undefined) {
    const { [slot]: _removed, ...rest } = current;
    return replaceActive(kit, rest);
  }
  if (!kit.brought.includes(itemId))
    return { allowed: false, why: 'That is not in your bag for this round.' };
  if (slotOf(itemId) !== slot) return { allowed: false, why: 'That does not go there.' };
  return replaceActive(kit, { ...current, [slot]: itemId });
};

const replaceActive = (kit: RoundKit, loadout: Loadout): RoundKit => ({
  ...kit,
  loadouts: kit.loadouts.map((existing, index) => (index === kit.active ? loadout : existing)) as [
    Loadout,
    ...Loadout[],
  ],
});
