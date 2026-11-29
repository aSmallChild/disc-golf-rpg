import { describe, expect, it } from 'vitest';
import { newCharacter } from './character.ts';
import { playerFromCharacter } from './character-player.ts';
import { type Conditions, calmDay } from './conditions.ts';
import { flatHole } from './test-hole.ts';
import { throwReasons } from './throw.ts';
import { describeConditions } from './weather.ts';

const hole = flatHole();
const target = [30, 90] as const;
const characterWith = (perception: number) => {
  const base = newCharacter('c', 'C');
  return { ...base, attributes: { ...base.attributes, perception } };
};
const labels = (perception: number, conditions: Conditions): readonly string[] =>
  throwReasons(
    playerFromCharacter(characterWith(perception)),
    hole.tee,
    target,
    { kind: 'standard' },
    { hole, conditions },
  ).map((reason) => reason.source);
/** Blows towards +z, against a throw toward -z. */
const headwind: Conditions = { ...calmDay, wind: { dir: Math.PI / 2, speed: 6 } };
const crosswind: Conditions = { ...calmDay, wind: { dir: 0, speed: 6 } };

describe('wind in the breakdown follows perception', () => {
  it('says nothing about direction or speed with no perception, only direction at 1, both at 2', () => {
    expect(labels(1, headwind)).toContain("Wind (you can't tell which way)");
    expect(labels(3, headwind)).toContain('Headwind');
    expect(labels(5, headwind)).toContain('Headwind 6.0 m/s');
    expect(labels(1, crosswind)).toContain("Wind (you can't tell which way)");
    expect(labels(3, crosswind)).toContain('Crosswind');
    expect(labels(5, crosswind)).toContain('Crosswind 6.0 m/s');
  });

  it('the numbers are the same at every level, only the words change', () => {
    const value = (perception: number) =>
      throwReasons(
        playerFromCharacter(characterWith(perception)),
        hole.tee,
        target,
        { kind: 'standard' },
        { hole, conditions: headwind },
      ).reduce((sum, reason) => sum + reason.value, 0);
    expect(value(1)).toBe(value(5));
  });
});

describe('light follows perception', () => {
  const dusk: Conditions = { ...calmDay, timeOfDay: 'dusk' };

  it('names dusk only to a player who can tell', () => {
    expect(labels(1, dusk)).toContain("Light (you can't tell)");
    expect(labels(3, dusk)).toContain('Dusk (poor light)');
    expect(labels(1, dusk).some((label) => label.includes('Dusk'))).toBe(false);
  });

  it('the start-of-hole text only guesses at it with no perception', () => {
    expect(describeConditions(dusk, characterWith(1))).toMatch(
      /light might be going|getting dark or you need a nap/,
    );
    expect(describeConditions(dusk, characterWith(3))).toContain('Light is fading.');
    expect(describeConditions({ ...dusk, timeOfDay: 'night' }, characterWith(5))).toContain('It is dark.');
  });
});
