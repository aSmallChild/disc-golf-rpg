import { describe, expect, it } from 'vitest';
import {
  attributeCheckChance,
  attributeCheckReasons,
  attributeDelta,
  attributeEffects,
  attributeLabels,
  attributeModifiers,
  carryCapacity,
  perceptionOf,
  rangeAdjustment,
  rollAttributeCheck,
} from './attributes.ts';
import { type Character, newCharacter } from './character.ts';
import { beginnerCharacter, playerFromCharacter } from './character-player.ts';
import { type Conditions, calmDay } from './conditions.ts';
import { addToInventory, carriedWeight, catalogue, itemWeight } from './gear.ts';
import { createRng } from './rng.ts';
import { apply, createRound } from './round.ts';
import { flatHole } from './test-hole.ts';
import { conditionsFor, describeConditions } from './weather.ts';

const withAttribute = (id: keyof Character['attributes'], value: number): Character => {
  const base = newCharacter('c', 'C');
  return { ...base, attributes: { ...base.attributes, [id]: value } };
};

describe('attribute table', () => {
  it('covers every attribute exactly where the labels do, so a rename is one edit', () => {
    const ids = Object.keys(attributeLabels).sort();
    expect(ids).toEqual(Object.keys(beginnerCharacter.attributes).sort());
    for (const id of ids) {
      expect(attributeEffects.some((effect) => effect.attribute === id)).toBe(true);
    }
  });

  it('does nothing at the baseline', () => {
    expect(attributeModifiers(beginnerCharacter)).toEqual([]);
    expect(rangeAdjustment(beginnerCharacter)).toBe(0);
    expect(attributeDelta(beginnerCharacter, 'arm')).toBe(0);
  });

  it('turns Arm into range and Touch into named release and putt modifiers', () => {
    expect(rangeAdjustment(withAttribute('arm', 4))).toBe(12);
    expect(playerFromCharacter(withAttribute('arm', 1)).maxRange).toBe(104);
    expect(attributeModifiers(withAttribute('touch', 3)).map((m) => [m.roll, m.label, m.value])).toEqual([
      ['release', 'Touch (3)', 3],
      ['putt', 'Touch (3)', 3],
      // Touch is the dexterity of the game: it also helps around trees.
      ['tree', 'Touch (3)', 2],
    ]);
  });
});

describe('attribute checks', () => {
  it('gives reasons, and each point moves the chance by the same step', () => {
    const base = attributeCheckChance(beginnerCharacter, 'discIq');
    expect(attributeCheckReasons(beginnerCharacter, 'discIq')[0]).toEqual({
      source: 'Base chance',
      value: 50,
    });
    expect(attributeCheckChance(withAttribute('discIq', 3), 'discIq')).toBe(base + 10);
    expect(attributeCheckChance(beginnerCharacter, 'discIq', 2)).toBe(base - 20);
    expect(attributeCheckReasons(beginnerCharacter, 'discIq', 2).map((r) => r.source)).toContain(
      'Difficulty 2',
    );
  });

  it('rolls with the seeded rng and reports a check event', () => {
    const first = rollAttributeCheck(beginnerCharacter, 'perception', 'Spot the wind', createRng(7));
    const again = rollAttributeCheck(beginnerCharacter, 'perception', 'Spot the wind', createRng(7));
    expect(first).toEqual(again);
    expect(first.event).toMatchObject({ type: 'check', label: 'Spot the wind', chance: 50 });
    const seeds = Array.from({ length: 200 }, (_, index) => index + 1);
    const passes = (character: Character) =>
      seeds.filter((seed) => rollAttributeCheck(character, 'perception', 'x', createRng(seed)).success)
        .length;
    expect(passes(withAttribute('perception', 4))).toBeGreaterThan(passes(withAttribute('perception', 0)));
  });
});

describe('carry weight', () => {
  it('is based on Strength', () => {
    expect(carryCapacity(withAttribute('strength', 2))).toBe(5);
    expect(carryCapacity(withAttribute('strength', 4))).toBe(8);
    expect(carryCapacity(withAttribute('arm', 6))).toBe(carryCapacity(beginnerCharacter));
  });

  it('every catalogue item has a weight', () => {
    for (const item of catalogue) expect(item.weight).toBeGreaterThan(0);
    expect(itemWeight('nope')).toBe(0);
  });

  it('refuses what you cannot carry, and says why, then lets a stronger character carry it', () => {
    const add = (character: Character, id: string): Character => {
      const next = addToInventory(character, id);
      if ('allowed' in next) throw new Error(next.why);
      return next;
    };
    // Without the old disc a new character finds, so the sums are the gear's alone.
    const loaded = ['rain-jacket', 'grippy-shoes', 'chalk-bag'].reduce(add, {
      ...beginnerCharacter,
      discs: [],
    });
    expect(carriedWeight(loaded)).toBe(4.5);
    expect(addToInventory(loaded, 'cap')).toMatchObject({ inventory: expect.arrayContaining(['cap']) });
    expect(addToInventory(loaded, 'chalk-bag')).toMatchObject({ allowed: false });
    expect(addToInventory(loaded, 'nope')).toMatchObject({ allowed: false });
    const heavy = addToInventory({ ...loaded, inventory: [...loaded.inventory, 'cap'] }, 'sunglasses');
    expect('allowed' in heavy ? heavy.why : '').toContain('Your arms are full');
    const strong = { ...loaded, attributes: { ...loaded.attributes, strength: 4 } };
    expect(addToInventory(strong, 'sunglasses')).toMatchObject({
      inventory: expect.arrayContaining(['sunglasses']),
    });
  });
});

describe('perception and rain', () => {
  const wet: Conditions = { ...calmDay, rain: 1, temperature: 12 };
  const dry: Conditions = calmDay;

  it('has three levels from Perception', () => {
    expect(
      [0, 2, 3, 4, 5, 6].map((perception) => perceptionOf(withAttribute('perception', perception))),
    ).toEqual([0, 0, 1, 1, 2, 2]);
  });

  it('a player with no perception can only guess at rain, in words that leak nothing', () => {
    const blind = withAttribute('perception', 1);
    const line = describeConditions(wet, blind);
    expect(line).toMatch(/might be raining|Rain, or you|damp-ish/);
    expect(line).not.toContain('It is raining.');
    // Dry days sometimes get the same line, so the line proves nothing.
    const seen = Array.from(
      { length: 40 },
      (_, temperature) =>
        describeConditions({ ...dry, temperature }, blind).match(/might be raining|Rain, or you|damp-ish/) !==
        null,
    );
    expect(seen).toContain(true);
    expect(seen).toContain(false);
  });

  it('a perceptive player is told plainly, and only when it is wet', () => {
    expect(describeConditions(wet, withAttribute('perception', 3))).toContain('It is wet out.');
    expect(describeConditions({ ...wet, rain: 2 }, withAttribute('perception', 5))).toContain(
      'It is pouring.',
    );
    expect(describeConditions(dry, withAttribute('perception', 5))).not.toMatch(/rain|wet|pouring/i);
  });

  it('the breakdown does not name rain the player cannot perceive, but the grip still suffers', () => {
    const reasonsFor = (perception: number) => {
      const round = createRound(
        flatHole(),
        playerFromCharacter(withAttribute('perception', perception)),
        1,
        wet,
      );
      return round.player.perception === undefined ? [] : [round.player.perception];
    };
    expect(reasonsFor(1)).toEqual([0]);
    const lowPlayer = playerFromCharacter(withAttribute('perception', 1));
    const highPlayer = playerFromCharacter(withAttribute('perception', 5));
    const sources = (player: typeof lowPlayer) =>
      apply(createRound(flatHole(), player, 3, wet), {
        type: 'standard-shot',
        target: [30, 90],
      }).events.flatMap((event) => (event.type === 'check' ? event.reasons : []));
    const low = sources(lowPlayer).find((reason) => reason.source.includes('rain'));
    const high = sources(highPlayer).find((reason) => reason.source.includes('Rain'));
    expect(low).toEqual({ source: "Maybe rain (you can't tell)", value: -3 });
    expect(high).toEqual({ source: 'Rain (slippery grip)', value: -3 });
  });
});

describe('weather is always there', () => {
  it('a round without weather is fine with no wind, and a course without a spec says so', () => {
    expect(createRound(flatHole(), playerFromCharacter(beginnerCharacter), 1).conditions).toEqual(calmDay);
    expect(calmDay).toMatchObject({ rain: 0, wind: { speed: 0 }, timeOfDay: 'day' });
    const course = { formatVersion: 2 as const, id: 'c', name: 'C', holes: [flatHole()] };
    expect(conditionsFor(course, 0, 99)).toEqual(calmDay);
  });
});
