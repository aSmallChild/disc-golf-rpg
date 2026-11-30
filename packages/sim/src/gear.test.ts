import { describe, expect, it } from 'vitest';
import type { Character } from './character.ts';
import { beginnerCharacter, playerFromCharacter } from './character-player.ts';
import { type Conditions, calmDay } from './conditions.ts';
import { catalogue, equip, equippedItems, gearModifiers, itemEffects, unequip } from './gear.ts';
import type { Player } from './player.ts';
import { puttReasons } from './putt.ts';
import { apply, createRound, previewChance, previewReasons } from './round.ts';
import { awardSkillPoints, buySkill } from './skill-tree.ts';
import { flatHole } from './test-hole.ts';
import { throwReasons } from './throw.ts';

/** The character as a player who can see the weather, so labels name it. Perception 0 is tested in weather.test.ts. */
const sighted = (character: Character): Player => ({ ...playerFromCharacter(character), perception: 2 });
const rainy: Conditions = { ...calmDay, rain: 1 };
const sunny: Conditions = calmDay;
const dusk: Conditions = { ...calmDay, timeOfDay: 'dusk' };
const hot: Conditions = { ...calmDay, temperature: 30 };

const owning = (...ids: readonly string[]): Character => ({ ...beginnerCharacter, inventory: ids });
const equipped = (...ids: readonly string[]): Character =>
  ids.reduce<Character>(
    (character, id) => {
      const next = equip(character, id);
      if ('allowed' in next) throw new Error(next.why);
      return next;
    },
    owning(...ids),
  );
const shotAction = { type: 'standard-shot', target: [30, 90] } as const;
const reasonsIn = (character: Character, conditions: Conditions) =>
  previewReasons(createRound(flatHole(), sighted(character), 1, conditions), shotAction);

describe('catalogue', () => {
  it('has six items, each with two or more hooks and a trade-off, one per slot', () => {
    expect(catalogue).toHaveLength(6);
    for (const item of catalogue) {
      expect(item.hooks.length).toBeGreaterThanOrEqual(2);
      expect(item.tradeOff.length).toBeGreaterThan(0);
      expect(item.price).toBeGreaterThan(0);
    }
    expect(new Set(catalogue.map((item) => item.slot)).size).toBe(catalogue.length);
    expect(new Set(catalogue.map((item) => item.id)).size).toBe(catalogue.length);
  });

  it('writes tooltip lines from the hooks, ending with the trade-off', () => {
    const lines = itemEffects('chalk-bag');
    expect(lines[0]).toBe('+4 chance on throws in rain (dry grip) after chalk up');
    expect(lines).toContain('+3 chance on putts when hot (25°C or more) (no sweat) after chalk up');
    expect(lines).toContain('-2% range (extra weight)');
    expect(lines.at(-1)).toContain('Trade-off:');
    expect(itemEffects('sunglasses')).toContain('-6 chance on throws at dusk or night (too dark)');
    expect(itemEffects('cap')[0]).toContain('in sun');
    expect(itemEffects('nope')).toEqual([]);
  });
});

describe('equipping', () => {
  it('needs ownership and a real item, and does not change the character when refused', () => {
    expect(equip(beginnerCharacter, 'cap')).toMatchObject({ allowed: false });
    expect(equip(owning('cap'), 'nope')).toMatchObject({ allowed: false });
    const done = equip(owning('cap'), 'cap');
    if ('allowed' in done) throw new Error('should equip');
    expect(done.loadout).toEqual({ head: 'cap' });
    expect(equip(done, 'cap')).toMatchObject({ allowed: false });
  });

  it('puts one item per slot, and unequip empties the slot', () => {
    const both = equipped('cap', 'sunglasses', 'chalk-bag');
    expect(both.loadout).toEqual({ head: 'cap', eyes: 'sunglasses', bag: 'chalk-bag' });
    expect(equippedItems(both).map((item) => item.id)).toEqual(['cap', 'sunglasses', 'chalk-bag']);
    expect(unequip(both, 'eyes').loadout).toEqual({ head: 'cap', bag: 'chalk-bag' });
    expect(unequip(beginnerCharacter, 'head')).toEqual(beginnerCharacter);
  });

  it('refuses an item that is already in its slot (the catalogue has one item per slot, so no swap to test yet)', () => {
    const swapped = equip({ ...equipped('cap'), inventory: ['cap', 'cap'] }, 'cap');
    expect(swapped).toMatchObject({ allowed: false });
  });

  it('only owned, equipped items count', () => {
    const carrying = { ...owning('rain-jacket'), loadout: { body: 'rain-jacket', head: 'cap' } };
    expect(equippedItems(carrying).map((item) => item.id)).toEqual(['rain-jacket']);
    expect(gearModifiers(owning('rain-jacket'))).toEqual([]);
  });
});

describe('gear in the chances', () => {
  it('equipping changes the preview by the expected amount and names the item', () => {
    const bare = reasonsIn(beginnerCharacter, sunny);
    const dressed = reasonsIn(equipped('cap'), sunny);
    expect(dressed).toEqual([...bare, { source: 'Cap (shade)', value: 3 }]);
  });

  it('does nothing when the condition does not hold, and unequipped gear never helps', () => {
    expect(reasonsIn(equipped('cap'), rainy)).toEqual(reasonsIn(beginnerCharacter, rainy));
    expect(reasonsIn(owning('chalk-bag'), rainy)).toEqual(reasonsIn(beginnerCharacter, rainy));
  });

  it('sun, dusk and heat each switch their own hooks', () => {
    const glasses = equipped('sunglasses');
    expect(reasonsIn(glasses, sunny).map((reason) => reason.source)).toContain('Sunglasses (no glare)');
    expect(reasonsIn(glasses, dusk)).toContainEqual({ source: 'Sunglasses (too dark)', value: -6 });
    expect(reasonsIn(glasses, rainy)).toEqual(reasonsIn(beginnerCharacter, rainy));
    const bag = sighted(equipped('chalk-bag'));
    const hole = flatHole();
    const putts = (conditions: Conditions) =>
      puttReasons(bag, [30, 25], hole.basket, { conditions, prep: ['chalk-up'] });
    expect(putts(hot).map((reason) => reason.source)).toContain('Chalk bag (no sweat)');
    expect(putts(sunny).map((reason) => reason.source)).not.toContain('Chalk bag (no sweat)');
  });

  it('range gear shortens the range and says so in the distance line', () => {
    const jacket = sighted(equipped('rain-jacket'));
    expect(jacket.maxRange).toBe(110);
    const hole = flatHole();
    const reasons = throwReasons(jacket, hole.tee, [30, 90]);
    expect(reasons.map((reason) => reason.source)).toContain('Distance about 60 m of 106 m range');
  });

  it('shows up in the chance the round reports', () => {
    const wet = (character: Character) =>
      previewChance(createRound(flatHole(), sighted(character), 1, rainy), shotAction);
    expect((wet(equipped('rain-jacket')) ?? 0) - (wet(beginnerCharacter) ?? 0)).toBe(5);
  });

  it('is deterministic with fixed seeds', () => {
    const player = sighted(equipped('rain-jacket'));
    const run = () => apply(createRound(flatHole(), player, 12, rainy), shotAction);
    expect(run()).toEqual(run());
  });
});

describe('backfire', () => {
  const putting = (character: Character) =>
    puttReasons(sighted(character), [30, 25], flatHole().basket, { conditions: sunny });
  const glassesValue = (character: Character) =>
    putting(character).find((reason) => reason.source.startsWith('Sunglasses'));

  it('hurts a poor putter and helps a better one', () => {
    expect(glassesValue(equipped('sunglasses'))).toEqual({
      source: 'Sunglasses (clear read, backfires)',
      value: -2,
    });
    const better = buySkill(awardSkillPoints(equipped('sunglasses'), 1), 'putting-1');
    if ('allowed' in better) throw new Error(better.why);
    expect(glassesValue(better)).toEqual({ source: 'Sunglasses (clear read)', value: 3 });
  });

  it('grippy shoes backfire for a beginner and steady a better driver, by skill', () => {
    const scatterOf = (character: Character) =>
      gearModifiers(character).find((modifier) => modifier.kind === 'scatter')?.value;
    expect(scatterOf(equipped('grippy-shoes'))).toBe(5);
    const driver = buySkill(awardSkillPoints(equipped('grippy-shoes'), 3), 'driving-1');
    if ('allowed' in driver) throw new Error(driver.why);
    expect(scatterOf(driver)).toBe(-13);
    const better = buySkill(driver, 'driving-2');
    if ('allowed' in better) throw new Error(better.why);
    expect(scatterOf(better)).toBe(-16);
  });
});
