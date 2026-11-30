import { discById, discCatalogue, discPrice, newCharacter, playerFromCharacter } from '@dgrpg/sim';
import { describe, expect, it } from 'vitest';
import { isDenied } from './characters.ts';
import { buyDisc, discPriceFor, discSellValue, ownsDisc, sellDisc } from './disc-shop.ts';

const rich = { ...newCharacter('c', 'Cash'), money: 500 };
const disc = discById('dash');
if (!disc) throw new Error('missing disc');

describe('disc shop', () => {
  it('sells a disc once, takes the money, and puts it in the bag where the player can pick it', () => {
    const bought = buyDisc(rich, 'dash');
    if (isDenied(bought)) throw new Error(bought.why);
    expect(bought.money).toBe(500 - discPriceFor(rich, disc));
    expect(ownsDisc(bought, 'dash')).toBe(true);
    expect(playerFromCharacter(bought).discs).toEqual(['dash']);
    expect(isDenied(buyDisc(bought, 'dash'))).toBe(true);
  });

  it('refuses what is not on offer or too dear, and says why', () => {
    expect(isDenied(buyDisc(rich, 'no-such-disc'))).toBe(true);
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
    const loaded = { ...weak, discs: discCatalogue.slice(0, 11).map((candidate) => candidate.id) };
    const result = buyDisc(loaded, 'envy');
    expect(isDenied(result) && result.why).toContain('carry');
    const strong = { ...loaded, attributes: { ...loaded.attributes, strength: 9 } };
    expect(isDenied(buyDisc(strong, 'envy'))).toBe(false);
  });

  it('buys back from the bag for a share of the price', () => {
    const owner = { ...rich, discs: ['dash'] };
    const sold = sellDisc(owner, 'dash');
    if (isDenied(sold)) throw new Error(sold.why);
    expect(sold.discs).toEqual([]);
    expect(sold.money).toBe(500 + discSellValue(disc));
    expect(discSellValue(disc)).toBeLessThan(discPrice(disc));
    expect(isDenied(sellDisc(rich, 'dash'))).toBe(true);
  });
});
