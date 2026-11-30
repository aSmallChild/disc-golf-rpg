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
  nextUid,
  type OwnedDisc,
  wornPriceFactor,
} from '@dgrpg/sim';
import type { Denied } from './characters.ts';
import { careerData } from './data.ts';
import { priceModifier } from './shop.ts';

export const discsOf = (character: Character): readonly OwnedDisc[] => character.discs ?? [];

/** How many copies of a model are in the bag. */
export const copiesOf = (character: Character, model: DiscId): number =>
  discsOf(character).filter((owned) => owned.model === model).length;

/** What the shop charges this character for a new disc. Swagger lowers it, like every other price. */
export const discPriceFor = (character: Character, disc: Disc): number =>
  Math.max(1, Math.round(discPrice(disc) * priceModifier(character)));

/** What the shop pays for a disc from the bag: the usual share, less for a beaten-in disc. */
export const discSellValue = (owned: OwnedDisc): number => {
  const disc = discById(owned.model);
  return disc ? Math.floor(discPrice(disc) * careerData.sellRate * wornPriceFactor(owned.wear)) : 0;
};

/** Buys a new disc. Copies of a model are separate discs, each with its own wear. */
export const buyDisc = (character: Character, model: DiscId): Character | Denied => {
  const disc = discById(model);
  const shoppable = disc !== undefined && disc.brand !== 'unmarked';
  if (!disc || !shoppable) return { allowed: false, why: 'That is not for sale.' };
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
  const bag = discsOf(character);
  return {
    ...character,
    money: character.money - price,
    discs: [...bag, { uid: nextUid(bag, model), model, wear: 0 }],
  };
};

/** Sells one disc from the bag, by its uid. */
export const sellDisc = (character: Character, uid: string): Character | Denied => {
  const owned = discsOf(character).find((candidate) => candidate.uid === uid);
  if (!owned) return { allowed: false, why: 'You do not own that.' };
  return {
    ...character,
    money: character.money + discSellValue(owned),
    discs: discsOf(character).filter((candidate) => candidate.uid !== uid),
  };
};
