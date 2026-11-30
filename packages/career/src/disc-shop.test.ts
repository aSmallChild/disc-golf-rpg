import { discById, discCatalogue, discPrice, newCharacter, playerFromCharacter } from '@dgrpg/sim';
import { describe, expect, it } from 'vitest';
import { isDenied } from './characters.ts';
import { buyDisc, copiesOf, discPriceFor, discSellValue, discsOf, sellDisc } from './disc-shop.ts';

/** No starter disc, so the sums are the shop's own. */
const rich = { ...newCharacter('c', 'Cash'), money: 500, discs: [] };
const disc = discById('dash');
if (!disc) throw new Error('missing disc');

describe('disc shop', () => {
  it('sells a disc, takes the money, and puts it in the bag where the player can pick it', () => {
    const bought = buyDisc(rich, 'dash');
    if (isDenied(bought)) throw new Error(bought.why);
    expect(bought.money).toBe(500 - discPriceFor(rich, disc));
    expect(discsOf(bought)).toEqual([{ uid: 'dash-1', model: 'dash', wear: 0 }]);
    expect(playerFromCharacter(bought).discs?.[0]?.model).toBe('dash');
  });

  it('sells a second copy as its own disc, so a backup can wear differently', () => {
    const first = buyDisc(rich, 'dash');
    if (isDenied(first)) throw new Error(first.why);
    const second = buyDisc(first, 'dash');
    if (isDenied(second)) throw new Error(second.why);
    expect(discsOf(second).map((owned) => owned.uid)).toEqual(['dash-1', 'dash-2']);
    expect(copiesOf(second, 'dash')).toBe(2);
  });

  it('refuses what is not on offer, including the found disc, or too dear, and says why', () => {
    expect(isDenied(buyDisc(rich, 'no-such-disc'))).toBe(true);
    expect(isDenied(buyDisc(rich, 'unmarked-mid'))).toBe(true);
    const broke = buyDisc({ ...rich, money: 1 }, 'dash');
    expect(isDenied(broke) && broke.why).toContain('Costs $');
  });

  it('charges the brand premium, and Swagger lowers the price like everything else', () => {
    const premium = discById('faith');
    if (!premium) throw new Error('missing disc');
    expect(discPrice(premium)).toBeGreaterThan(discPrice(disc) - 3);
    const swaggering = { ...rich, attributes: { ...rich.attributes, swagger: 8 } };
    expect(discPriceFor(swaggering, disc)).toBeLessThan(discPriceFor(rich, disc));
  });

  it('stops at what the player can carry', () => {
    const weak = { ...rich, attributes: { ...rich.attributes, strength: 0 } };
    const bag = discCatalogue
      .slice(0, 11)
      .map((candidate) => ({ uid: `${candidate.id}-1`, model: candidate.id, wear: 0 }));
    const loaded = { ...weak, discs: bag };
    const result = buyDisc(loaded, 'envy');
    expect(isDenied(result) && result.why).toContain('carry');
    const strong = { ...loaded, attributes: { ...loaded.attributes, strength: 9 } };
    expect(isDenied(buyDisc(strong, 'envy'))).toBe(false);
  });

  it('buys back from the bag by uid, for less when the disc is beaten in', () => {
    const owner = {
      ...rich,
      discs: [
        { uid: 'dash-1', model: 'dash', wear: 0 },
        { uid: 'dash-2', model: 'dash', wear: 300 },
      ],
    };
    const fresh = discsOf(owner)[0];
    const worn = discsOf(owner)[1];
    if (!fresh || !worn) throw new Error('missing discs');
    expect(discSellValue(worn)).toBeLessThan(discSellValue(fresh));
    expect(discSellValue(fresh)).toBeLessThan(discPrice(disc));
    const sold = sellDisc(owner, 'dash-2');
    if (isDenied(sold)) throw new Error(sold.why);
    expect(discsOf(sold).map((owned) => owned.uid)).toEqual(['dash-1']);
    expect(sold.money).toBe(500 + discSellValue(worn));
    expect(isDenied(sellDisc(rich, 'dash-1'))).toBe(true);
  });
});
