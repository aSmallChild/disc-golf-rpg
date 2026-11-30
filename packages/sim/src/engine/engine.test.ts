import { describe, expect, it } from 'vitest';
import type { Effect } from './effect.ts';
import { afterChanges, isUnlocked, resolveStat, situationOf } from './resolve.ts';
import { ancestorsOf, closureOf, validateTagTable } from './tags.ts';
import { tagTable, unknownTags, vocabulary } from './vocabulary.ts';

const effect = (partial: Partial<Effect> & Pick<Effect, 'id' | 'change'>): Effect => ({
  source: { type: 'gear', id: partial.id },
  hook: 'modify',
  when: {},
  label: partial.id,
  ...partial,
});

describe('tags', () => {
  it('has a consistent vocabulary and table', () => {
    expect(validateTagTable(vocabulary, tagTable)).toEqual([]);
  });

  it('reports a missing parent, an unknown implied tag and a self-implying tag', () => {
    const problems = validateTagTable(['a/b', 'x', 'y'], { implies: { x: ['nope'], y: ['y'] } });
    expect(problems).toEqual(
      expect.arrayContaining([
        expect.stringContaining('needs its parent "a"'),
        expect.stringContaining('"nope"'),
        expect.stringContaining('"y" implies itself'),
      ]),
    );
  });

  it('lists the ancestors on a path', () => {
    expect(ancestorsOf('weather/rain/heavy')).toEqual(['weather/rain', 'weather']);
    expect(ancestorsOf('weather')).toEqual([]);
  });

  it('closes over ancestors and implied tags', () => {
    const closed = closureOf(['weather/rain/heavy', 'disc/putter'], tagTable);
    expect([...closed].sort()).toEqual(
      ['weather', 'weather/rain', 'weather/rain/heavy', 'disc', 'disc/putter', 'disc/understable'].sort(),
    );
  });

  it('stops on a cycle', () => {
    expect(closureOf(['a'], { implies: { a: ['b'], b: ['a'] } })).toEqual(new Set(['a', 'b']));
  });
});

describe('matching', () => {
  const chalk = effect({
    id: 'gear:chalk-bag#dry-grip',
    when: { all: ['weather'], none: ['weather/rain'] },
    change: { type: 'add', stat: 'chance/putt', value: 4 },
  });

  it('applies a parent-tag effect to a child tag in the situation', () => {
    const gloves = effect({
      id: 'gear:gloves#wet-grip',
      when: { all: ['weather/rain'] },
      change: { type: 'add', stat: 'chance', value: 3 },
    });
    const heavy = situationOf(['weather/rain/heavy'], tagTable);
    expect(resolveStat([gloves], heavy, 'chance/putt', 50, tagTable).value).toBe(53);
  });

  it('respects all, any and none, and says why an effect was skipped', () => {
    const any = effect({
      id: 'skill#night',
      when: { any: ['time/dusk', 'time/night'] },
      change: { type: 'add', stat: 'chance', value: 2 },
    });
    const day = situationOf(['weather/sun', 'time/day'], tagTable);
    const result = resolveStat([chalk, any], day, 'chance/putt', 50, tagTable);
    expect(result.value).toBe(54);
    expect(result.skipped).toEqual([{ effect: any, reason: 'needs one of time/dusk, time/night' }]);
    const rainy = situationOf(['weather/rain/light'], tagTable);
    expect(resolveStat([chalk], rainy, 'chance/putt', 50, tagTable).skipped[0]?.reason).toBe(
      'blocked by weather/rain',
    );
  });

  it('ignores effects aimed at another stat, without listing them as skipped', () => {
    const range = effect({
      id: 'gear#range',
      change: { type: 'scale', stat: 'distance/release', percent: 10 },
    });
    const result = resolveStat([range], situationOf([], tagTable), 'chance/putt', 50, tagTable);
    expect(result).toEqual({ value: 50, applied: [], skipped: [] });
  });

  it('does not apply a child-stat effect to the parent stat', () => {
    const putt = effect({ id: 'skill#putting', change: { type: 'add', stat: 'chance/putt', value: 5 } });
    expect(resolveStat([putt], situationOf([], tagTable), 'chance', 50, tagTable).value).toBe(50);
  });
});

describe('folding', () => {
  const situation = situationOf(['shot/drive'], tagTable);

  it('adds first, then applies the summed scales once, then clamps', () => {
    const effects = [
      effect({ id: 'a', change: { type: 'scale', stat: 'distance', percent: 10 } }),
      effect({ id: 'b', change: { type: 'scale', stat: 'distance', percent: 10 } }),
      effect({ id: 'c', change: { type: 'add', stat: 'distance', value: 10 } }),
    ];
    // (100 + 10) * (1 + 20/100) = 132, not 100 * 1.1 * 1.1 + 10
    expect(resolveStat(effects, situation, 'distance/release', 100, tagTable).value).toBeCloseTo(132);
    expect(resolveStat(effects, situation, 'distance/release', 100, tagTable, { max: 120 }).value).toBe(120);
  });

  it('lists applied effects in a stable order whatever order they were given', () => {
    const skill = effect({
      id: 'skill:x',
      source: { type: 'skill', id: 'x' },
      change: { type: 'add', stat: 'chance', value: 1 },
    });
    const weather = effect({
      id: 'weather:rain',
      source: { type: 'weather', id: 'rain' },
      change: { type: 'add', stat: 'chance', value: -1 },
    });
    const gear = effect({ id: 'gear:a', change: { type: 'add', stat: 'chance', value: 2 } });
    const ids = (effects: readonly Effect[]) =>
      resolveStat(effects, situation, 'chance/release', 50, tagTable).applied.map((a) => a.effect.id);
    expect(ids([weather, gear, skill])).toEqual(['skill:x', 'gear:a', 'weather:rain']);
    expect(ids([skill, gear, weather])).toEqual(['skill:x', 'gear:a', 'weather:rain']);
  });

  it('keeps only the strongest effect in a stack group', () => {
    const cap = effect({
      id: 'gear:cap',
      stackGroup: 'head',
      change: { type: 'add', stat: 'chance', value: 2 },
    });
    const visor = effect({
      id: 'gear:visor',
      stackGroup: 'head',
      change: { type: 'add', stat: 'chance', value: 3 },
    });
    const result = resolveStat([cap, visor], situation, 'chance/release', 50, tagTable);
    expect(result.value).toBe(53);
    expect(result.skipped).toEqual([{ effect: cap, reason: 'same group "head" has a stronger effect' }]);
  });
});

describe('unlocks and reactions', () => {
  it('unlocks a child tag from a parent unlock', () => {
    const planned = effect({
      id: 'skill:big-brain',
      source: { type: 'skill', id: 'big-brain' },
      hook: 'available',
      change: { type: 'unlock', what: 'unlock/planned-shot' },
    });
    const none = situationOf([], tagTable);
    expect(isUnlocked([planned], none, 'unlock/planned-shot/drive', tagTable)).toBe(true);
    expect(isUnlocked([], none, 'unlock/planned-shot/drive', tagTable)).toBe(false);
  });

  it('collects after-effects as data and never touches state', () => {
    const tilt = effect({
      id: 'state:tilt#bad-throw',
      source: { type: 'state', id: 'tilt' },
      hook: 'after',
      when: { all: ['roll/release'] },
      change: { type: 'emit', change: { type: 'add-tilt', amount: 1 } },
    });
    const hit = situationOf(['roll/release'], tagTable);
    expect(afterChanges([tilt], hit).map((a) => a.effect.change)).toEqual([
      { type: 'emit', change: { type: 'add-tilt', amount: 1 } },
    ]);
    expect(afterChanges([tilt], situationOf(['roll/putt'], tagTable))).toEqual([]);
  });
});

describe('vocabulary checks for content', () => {
  it('finds a mistyped tag', () => {
    expect(unknownTags(['weather/rain', 'weather/rian'])).toEqual(['weather/rian']);
  });
});
