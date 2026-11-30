import { type OwnedDisc, starterDiscs } from './discs.ts';

/**
 * Shared contract between development path A (systems) and path B (menus and career).
 * See `plans/archive/notes/character-contract.md`. Path A owns this file and may add fields.
 * Renaming or removing a field needs a note update, because path B builds screens on it.
 */

/** *(suggestion)* attribute names from `ideas/character-stats.md`. The user has only confirmed Composure. */
export type AttributeId =
  | 'arm'
  | 'touch'
  | 'strength'
  | 'perception'
  | 'composure'
  | 'stamina'
  | 'swagger'
  | 'discIq';

export type Attributes = Readonly<Record<AttributeId, number>>;

export type SkillId = string;
export type ItemId = string;

/** Each slot holds one item, so gear choices trade off (`ideas/item-design-principle.md`). */
export type ItemSlot = 'head' | 'eyes' | 'hands' | 'body' | 'feet' | 'bag';

/** What menus need to show and sell an item. Mechanical hooks live in path A's gear data. */
export type ItemSummary = {
  readonly id: ItemId;
  readonly name: string;
  readonly slot: ItemSlot;
  readonly price: number;
  readonly description: string;
};

export type Loadout = Readonly<Partial<Record<ItemSlot, ItemId>>>;

/** A save-able person who plays rounds. Plain data only, so it can be stored and sent. */
export type Character = {
  readonly id: string;
  readonly name: string;
  readonly attributes: Attributes;
  readonly skillPoints: number;
  /** Skill nodes bought in the skill tree. */
  readonly skills: readonly SkillId[];
  readonly inventory: readonly ItemId[];
  /** Discs in the bag (`discs.ts`). Missing means none. */
  readonly discs?: readonly OwnedDisc[];
  readonly loadout: Loadout;
  readonly money: number;
};

/** Everyone starts clearly bad but not hopeless (`ideas/skill-scoring.md`). Values are placeholders. */
export const newCharacter = (id: string, name: string): Character => ({
  id,
  name,
  attributes: {
    arm: 2,
    touch: 2,
    strength: 2,
    perception: 2,
    composure: 2,
    stamina: 2,
    swagger: 2,
    discIq: 2,
  },
  skillPoints: 0,
  skills: [],
  inventory: [],
  // Found outside any gameplay: an old stable mid with no phone number on the back.
  discs: starterDiscs,
  loadout: {},
  money: 0,
});
