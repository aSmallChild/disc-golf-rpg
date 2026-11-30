/** The disc shop: pure functions over `Character` and the disc catalogue, next to the gear shop. */
import {
  type Character,
  carriedWeight,
  carryCapacity,
  DISC_WEIGHT,
  type Disc,
  type DiscId,
  discById,
  discPrice,
} from '@dgrpg/sim';
import type { Denied } from './characters.ts';
import { careerData } from './data.ts';
import { priceModifier } from './shop.ts';

export const ownsDisc = (character: Character, id: DiscId): boolean => character.discs?.includes(id) ?? false;

/** What the shop charges this character for a disc. Swagger lowers it, like every other price. */
export const discPriceFor = (character: Character, disc: Disc): number =>
  Math.max(1, Math.round(discPrice(disc) * priceModifier(character)));

/** What the shop pays for a disc from the bag. */
export const discSellValue = (disc: Disc): number => Math.floor(discPrice(disc) * careerData.sellRate);

/** One of each disc: owning it is enough, and the bag holds a copy once. */
export const buyDisc = (character: Character, id: DiscId): Character | Denied => {
  const disc = discById(id);
  if (!disc) return { allowed: false, why: 'That is not for sale.' };
  if (ownsDisc(character, id)) return { allowed: false, why: `${disc.name} is already in your bag.` };
  const price = discPriceFor(character, disc);
  if (character.money < price) {
    return { allowed: false, why: `Costs $${price}, you have $${character.money}.` };
  }
  const carried = carriedWeight(character);
  const capacity = carryCapacity(character);
  if (carried + DISC_WEIGHT > capacity) {
    return {
      allowed: false,
      why: `${disc.name} would put you over what you can carry (${carried.toFixed(1)} of ${capacity} kg). Sell something first.`,
    };
  }
  return { ...character, money: character.money - price, discs: [...(character.discs ?? []), id] };
};

export const sellDisc = (character: Character, id: DiscId): Character | Denied => {
  const disc = discById(id);
  if (!disc || !ownsDisc(character, id)) return { allowed: false, why: 'You do not own that.' };
  return {
    ...character,
    money: character.money + discSellValue(disc),
    discs: (character.discs ?? []).filter((owned) => owned !== id),
  };
};
