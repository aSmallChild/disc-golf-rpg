import { describe, expect, it } from 'vitest';
import {
  attributeIds,
  holdsDisc,
  ownsSkill,
  wearsGear,
  windDegreesOf,
  withAttribute,
  withDisc,
  withEverySkill,
  withGear,
  withNoSkills,
  withSkill,
  withWeather,
} from './cheats.ts';
import { catalogue, discCatalogue, newCharacter, playerFromCharacter, skillTree } from './sim-adapter.ts';

const base = newCharacter('c', 'Cheater');

describe('cheat edits are plain data over the real pipeline', () => {
  it('lists every attribute from the registry', () => {
    expect(attributeIds).toEqual(Object.keys(base.attributes));
  });

  it('sets an attribute within bounds and the player follows', () => {
    const strong = withAttribute(base, 'arm', 6);
    expect(playerFromCharacter(strong).maxRange).toBeGreaterThan(playerFromCharacter(base).maxRange);
    expect(withAttribute(base, 'arm', 99).attributes.arm).toBe(10);
    expect(withAttribute(base, 'arm', -3).attributes.arm).toBe(0);
    expect(base.attributes.arm).toBe(2);
  });

  it('owns any skill for free and drops it again, without duplicates', () => {
    const node = skillTree[0];
    if (!node) throw new Error('the skill tree is empty');
    const owned = withSkill(withSkill(base, node.id, true), node.id, true);
    expect(owned.skills).toEqual([node.id]);
    expect(ownsSkill(owned, node.id)).toBe(true);
    expect(withSkill(owned, node.id, false).skills).toEqual([]);
  });

  it('owns every skill, and none', () => {
    expect(withEverySkill(base).skills).toHaveLength(skillTree.length);
    expect(withNoSkills(withEverySkill(base)).skills).toEqual([]);
  });

  it('wears any item for free, one per slot, and takes it off', () => {
    const [first] = catalogue;
    if (!first) throw new Error('the catalogue is empty');
    const worn = withGear(base, first.id, true);
    expect(wearsGear(worn, first.id)).toBe(true);
    expect(worn.inventory).toContain(first.id);
    const rival = catalogue.find((item) => item.slot === first.slot && item.id !== first.id);
    if (rival) expect(wearsGear(withGear(worn, rival.id, true), first.id)).toBe(false);
    const off = withGear(worn, first.id, false);
    expect(wearsGear(off, first.id)).toBe(false);
    expect(withGear(base, 'no-such-item', true)).toBe(base);
  });

  it('gear and skills reach the rolls through playerFromCharacter', () => {
    const everything = catalogue.reduce(
      (character, item) => withGear(character, item.id, true),
      withEverySkill(base),
    );
    expect(playerFromCharacter(everything).rules?.length ?? 0).toBeGreaterThan(
      playerFromCharacter(base).rules?.length ?? 0,
    );
  });
});

describe('disc cheats', () => {
  it('puts any disc in the bag for free and takes it out again, without duplicates', () => {
    const [first] = discCatalogue;
    if (!first) throw new Error('the disc catalogue is empty');
    const held = withDisc(withDisc(base, first.id, true), first.id, true);
    expect(held.discs?.filter((disc) => disc.model === first.id)).toHaveLength(1);
    // The character keeps the old disc every new one starts with.
    expect(held.discs?.some((disc) => disc.model === 'unmarked-mid')).toBe(true);
    expect(holdsDisc(held, first.id)).toBe(true);
    expect(playerFromCharacter(held).discs?.some((disc) => disc.model === first.id)).toBe(true);
    expect(holdsDisc(withDisc(held, first.id, false), first.id)).toBe(false);
  });
});

describe('weather cheats', () => {
  it('sets rain, light, wind and temperature on top of calm weather', () => {
    const stormy = withWeather(undefined, {
      rain: 2,
      timeOfDay: 'night',
      windSpeed: 8,
      windDegrees: 90,
      temperature: 3,
    });
    expect(stormy).toMatchObject({ rain: 2, timeOfDay: 'night', temperature: 3, wind: { speed: 8 } });
    expect(windDegreesOf(stormy)).toBe(90);
  });

  it('keeps what it was not told to change, and drops gusts', () => {
    const before = { ...withWeather(undefined, { rain: 1, windSpeed: 5 }), gusts: [1, 1.4] };
    const after = withWeather(before, { rain: 0 });
    expect(after.wind.speed).toBe(5);
    expect(after.rain).toBe(0);
    expect(after.gusts).toBeUndefined();
  });
});
