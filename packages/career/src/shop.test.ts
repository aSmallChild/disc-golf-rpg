import { type ItemSummary, newCharacter } from '@dgrpg/sim';
import { describe, expect, it } from 'vitest';
import { isDenied } from './characters.ts';
import { buy, priceFor, priceModifier, sell, sellValue, stockFor } from './shop.ts';

const catalogue: readonly ItemSummary[] = [
  { id: 'cap', name: 'Cap', slot: 'head', price: 20, description: '' },
  { id: 'bag', name: 'Bag', slot: 'bag', price: 100, description: '' },
];
const sam = { ...newCharacter('sam', 'Sam'), money: 50 };

describe('shop', () => {
  it('hides owned items from the stock', () => {
    const stock = stockFor({ ...sam, inventory: ['cap'] }, catalogue);
    expect(stock.map((line) => line.itemId)).toEqual(['bag']);
  });

  it('buys an item and takes the money', () => {
    const result = buy(sam, 'cap', stockFor(sam, catalogue));
    if (isDenied(result)) throw new Error(result.why);
    expect(result.money).toBe(30);
    expect(result.inventory).toEqual(['cap']);
    expect(sam.inventory).toEqual([]);
  });

  it('refuses without enough money, a duplicate, or an unlisted item', () => {
    expect(isDenied(buy(sam, 'bag', stockFor(sam, catalogue)))).toBe(true);
    const owner = { ...sam, inventory: ['cap'] };
    expect(isDenied(buy(owner, 'cap', stockFor(sam, catalogue)))).toBe(true);
    expect(isDenied(buy(sam, 'nope', stockFor(sam, catalogue)))).toBe(true);
  });

  it('sells at half price and takes the item off', () => {
    const owner = { ...sam, inventory: ['cap'], loadout: { head: 'cap' } };
    const result = sell(owner, 'cap', catalogue);
    if (isDenied(result)) throw new Error(result.why);
    expect(result.money).toBe(50 + sellValue(catalogue[0] as ItemSummary));
    expect(result.inventory).toEqual([]);
    expect(result.loadout).toEqual({});
    expect(isDenied(sell(sam, 'cap', catalogue))).toBe(true);
  });

  it('gives a capped discount for Swagger above 2', () => {
    const smooth = { ...sam, attributes: { ...sam.attributes, swagger: 5 } };
    expect(priceModifier(sam)).toBe(1);
    expect(priceFor(smooth, catalogue[1] as ItemSummary)).toBe(94);
    const legend = { ...sam, attributes: { ...sam.attributes, swagger: 99 } };
    expect(priceModifier(legend)).toBeCloseTo(0.8);
  });
});
