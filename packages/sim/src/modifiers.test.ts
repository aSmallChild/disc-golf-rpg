import { describe, expect, it } from 'vitest';
import { newCharacter } from './character.ts';
import { beginnerCharacter, playerFromCharacter } from './character-player.ts';
import { starterDiscs } from './discs.ts';
import {
  characterSource,
  collectModifiers,
  contextFor,
  type Modifier,
  type ModifierSource,
  scaledBy,
  toReasons,
  totalOf,
} from './modifiers.ts';
import { beginner } from './player.ts';

const mod = (value: number, kind: Modifier['kind'] = 'chance', label = `m${value}`): Modifier => ({
  roll: 'release',
  kind,
  source: `test:${label}`,
  label,
  value,
});

describe('modifiers', () => {
  it('collects in source order and keeps each source order', () => {
    const first: ModifierSource = () => [mod(1), mod(2)];
    const second: ModifierSource = () => [mod(3)];
    const ctx = contextFor('release', beginner);
    expect(collectModifiers(ctx, [first, second]).map((m) => m.value)).toEqual([1, 2, 3]);
    expect(collectModifiers(ctx, [second, first]).map((m) => m.value)).toEqual([3, 1, 2]);
  });

  it('turns only chance modifiers into reasons, named by label', () => {
    const mods = [mod(5, 'chance', 'Chalk'), mod(10, 'distance'), mod(-4, 'scatter')];
    expect(toReasons(mods)).toEqual([{ source: 'Chalk', value: 5 }]);
    expect(totalOf(mods, 'distance')).toBe(10);
    expect(totalOf(mods, 'scatter')).toBe(-4);
    expect(scaledBy(100, -25)).toBe(75);
  });

  it('reads only the character rules of the roll being made', () => {
    const player = { ...beginner, rules: [mod(5), { ...mod(7), roll: 'putt' as const }] };
    expect(characterSource(contextFor('release', player)).map((m) => m.value)).toEqual([5]);
    expect(characterSource(contextFor('putt', player)).map((m) => m.value)).toEqual([7]);
  });
});

describe('playerFromCharacter', () => {
  it('derives exactly the old beginner for a fresh character', () => {
    expect(playerFromCharacter(beginnerCharacter)).toEqual({
      name: 'You',
      skills: { driving: 2, putting: 2 },
      luck: 2,
      maxRange: 110,
      plannedShots: [],
      lines: ['straight'],
      throwTypes: ['backhand'],
      shotHeights: ['normal'],
      mastered: [],
      carrying: [],
      composure: 2,
      touch: 2,
      discs: starterDiscs,
      perception: 0,
      rules: [],
    });
  });

  it('turns Arm into range and Touch into release and putt modifiers', () => {
    const base = newCharacter('c', 'Strong');
    const strong = playerFromCharacter({ ...base, attributes: { ...base.attributes, arm: 4, touch: 3 } });
    expect(strong.maxRange).toBe(122);
    expect(strong.rules?.map((rule) => [rule.roll, rule.value, rule.label])).toEqual([
      ['release', 3, 'Touch (3)'],
      ['putt', 3, 'Touch (3)'],
      ['tree', 2, 'Touch (3)'],
    ]);
    const weak = playerFromCharacter({ ...base, attributes: { ...base.attributes, touch: 1 } });
    expect(weak.rules?.[0]?.value).toBe(-3);
  });
});
