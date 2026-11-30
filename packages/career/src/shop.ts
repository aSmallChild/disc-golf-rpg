/** Gear shop (`plans/archive/notes/b4-shop.md`). Pure functions over `Character` and the catalogue. */
import type { Character, ItemId, ItemSummary } from '@dgrpg/sim';
import type { Denied } from './characters.ts';
import { careerData } from './data.ts';

export type ShopStock = readonly { readonly itemId: ItemId; readonly price: number }[];

/** *(suggestion)* Swagger lowers prices a little. Kept in one function so it is easy to change. */
export const priceModifier = (character: Character): number => {
  const above = Math.max(0, character.attributes.swagger - 2);
  return 1 - Math.min(careerData.swaggerDiscountCap, above * careerData.swaggerDiscountPerPoint);
};

export const priceFor = (character: Character, item: ItemSummary): number =>
  Math.max(1, Math.round(item.price * priceModifier(character)));

/** Items the character does not own yet, at their price. */
export const stockFor = (character: Character, catalogue: readonly ItemSummary[]): ShopStock =>
  catalogue
    .filter((item) => !character.inventory.includes(item.id))
    .map((item) => ({ itemId: item.id, price: priceFor(character, item) }));

export const buy = (character: Character, itemId: ItemId, stock: ShopStock): Character | Denied => {
  const line = stock.find((entry) => entry.itemId === itemId);
  if (!line) return { allowed: false, why: 'That is not for sale.' };
  if (character.inventory.includes(itemId)) return { allowed: false, why: 'You already own that.' };
  if (character.money < line.price) {
    return { allowed: false, why: `Costs $${line.price}, you have $${character.money}.` };
  }
  return { ...character, money: character.money - line.price, inventory: [...character.inventory, itemId] };
};

/** What the shop pays for an owned item. *(suggestion)* A fixed share of the list price. */
export const sellValue = (item: ItemSummary): number => Math.floor(item.price * careerData.sellRate);

/** Selling a worn item takes it off. */
export const sell = (
  character: Character,
  itemId: ItemId,
  catalogue: readonly ItemSummary[],
): Character | Denied => {
  const item = catalogue.find((candidate) => candidate.id === itemId);
  if (!item || !character.inventory.includes(itemId)) return { allowed: false, why: 'You do not own that.' };
  const loadout = Object.fromEntries(Object.entries(character.loadout).filter(([, worn]) => worn !== itemId));
  return {
    ...character,
    money: character.money + sellValue(item),
    inventory: character.inventory.filter((id) => id !== itemId),
    loadout,
  };
};
