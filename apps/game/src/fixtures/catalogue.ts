/**
 * FIXTURE for path A's `catalogue`, `itemEffects`, `equip`, `unequip` (`a3-inventory-and-gear.md`).
 * Every item has a gain and a cost, per `ideas/item-design-principle.md`. Numbers are placeholders.
 */
import type { Character, ItemId, ItemSlot, ItemSummary } from '@dgrpg/sim';
import type { Refusal } from './skill-tree.ts';

export type FixtureItem = ItemSummary & {
  /** Short effect lines for tooltips (`itemEffects`). */
  readonly effects: readonly string[];
  /** Golf-scored changes (negative = better) the fixture `playerFromCharacter` applies. */
  readonly skillShift: { readonly driving?: number; readonly putting?: number; readonly luck?: number };
};

export const fixtureItems: readonly FixtureItem[] = [
  {
    id: 'chalk-bag',
    name: 'Chalk bag',
    slot: 'bag',
    price: 30,
    description: 'Dry hands for putting, but it is heavy to carry.',
    effects: ['Putting 1 better', 'Driving 1 worse'],
    skillShift: { putting: -1, driving: 1 },
  },
  {
    id: 'retriever',
    name: 'Retriever stick',
    slot: 'hands',
    price: 45,
    description: 'Fishes discs out of water and bushes.',
    effects: ['Luck 1 better', 'Putting 1 worse (awkward grip)'],
    skillShift: { luck: -1, putting: 1 },
  },
  {
    id: 'cap',
    name: 'Cap',
    slot: 'head',
    price: 15,
    description: 'Keeps the sun out of your eyes.',
    effects: ['Driving 1 better in sun', 'Luck 1 worse in rain (placeholder)'],
    skillShift: { driving: -1, luck: 1 },
  },
  {
    id: 'shades',
    name: 'Sunglasses',
    slot: 'eyes',
    price: 25,
    description: 'Cut glare. Dim light hides tree trunks.',
    effects: ['Driving 1 better', 'Putting 1 worse in shade (placeholder)'],
    skillShift: { driving: -1, putting: 1 },
  },
  {
    id: 'spikes',
    name: 'Cleats',
    slot: 'feet',
    price: 40,
    description: 'Grip on wet ground, slow to move in.',
    effects: ['Driving 1 better', 'Costs more AP to walk (placeholder)'],
    skillShift: { driving: -1 },
  },
];

export const catalogue: readonly ItemSummary[] = fixtureItems.map(
  ({ id, name, slot, price, description }): ItemSummary => ({ id, name, slot, price, description }),
);

export const itemEffects = (id: ItemId): readonly string[] =>
  fixtureItems.find((item) => item.id === id)?.effects ?? [];

export const equip = (character: Character, id: ItemId): Character | Refusal => {
  const item = catalogue.find((candidate) => candidate.id === id);
  if (!item) return { allowed: false, why: 'No such item.' };
  if (!character.inventory.includes(id)) return { allowed: false, why: 'You do not own that.' };
  return { ...character, loadout: { ...character.loadout, [item.slot]: id } };
};

export const unequip = (character: Character, slot: ItemSlot): Character => {
  const { [slot]: _removed, ...rest } = character.loadout;
  return { ...character, loadout: rest };
};
