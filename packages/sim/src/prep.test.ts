import { describe, expect, it } from 'vitest';
import type { Character } from './character.ts';
import { beginnerCharacter, playerFromCharacter } from './character-player.ts';
import { type Conditions, calmDay } from './conditions.ts';
import { addToInventory, equip } from './gear.ts';
import { canPrep, perceptionWith } from './prep.ts';
import {
  type Action,
  apply,
  checkAction,
  createRound,
  previewChance,
  previewClock,
  previewReasons,
} from './round.ts';
import { flatHole } from './test-hole.ts';

const strong: Character = {
  ...beginnerCharacter,
  attributes: { ...beginnerCharacter.attributes, strength: 9 },
};

const wearing = (...ids: readonly string[]): Character =>
  ids.reduce<Character>((character, id) => {
    const owned = addToInventory(character, id);
    if ('allowed' in owned) throw new Error(owned.why);
    const worn = equip(owned, id);
    if ('allowed' in worn) throw new Error(worn.why);
    return worn;
  }, strong);

const rainy: Conditions = { ...calmDay, rain: 1 };
const windy: Conditions = { ...calmDay, wind: { dir: Math.PI / 2, speed: 8 } };
const throwAt: Action = { type: 'standard-shot', target: [30, 90] };
const chalkUp: Action = { type: 'prep', prep: 'chalk-up' };
const windRead: Action = { type: 'prep', prep: 'wind-read' };
const rangeFind: Action = { type: 'prep', prep: 'range-find' };

const roundOf = (character: Character, conditions: Conditions = calmDay) =>
  createRound(flatHole(), playerFromCharacter(character), 1, conditions);

const done = (state: ReturnType<typeof roundOf>, ...actions: readonly Action[]) =>
  actions.reduce((current, action) => apply(current, action).state, state);

describe('pre-shot actions', () => {
  it('need the gear on, and say so when refused', () => {
    const bare = roundOf(beginnerCharacter);
    expect(checkAction(bare, chalkUp)).toMatchObject({ allowed: false });
    expect(apply(bare, chalkUp).state).toBe(bare);
    expect(canPrep(playerFromCharacter(wearing('chalk-bag')), 'chalk-up')).toBe(true);
    expect(canPrep(playerFromCharacter(wearing('chalk-bag')), 'range-find')).toBe(false);
    expect(canPrep(playerFromCharacter(wearing('rangefinder')), 'range-find')).toBe(true);
  });

  it('cost action points and cannot be repeated for one throw', () => {
    const round = roundOf(wearing('chalk-bag'));
    expect(previewClock(round, chalkUp).cost).toBe(3);
    const chalked = done(round, chalkUp);
    expect(chalked.prep).toEqual(['chalk-up']);
    expect(checkAction(chalked, chalkUp)).toMatchObject({ allowed: false });
    const clock = previewClock(chalked, throwAt);
    expect(clock.spent).toBe(3);
    expect(clock.remaining).toBe(30 - 3 - 8);
    expect(apply(round, chalkUp).events[0]).toMatchObject({ type: 'message' });
  });

  it('are refused when the throw would not fit in the time left', () => {
    const gear = wearing('chalk-bag', 'rangefinder');
    const round = {
      ...roundOf(gear),
      prep: ['chalk-up', 'wind-read', 'range-find', 'chalk-up', 'chalk-up'],
    } as const;
    const planned: Action = {
      type: 'planned-shot',
      regionId: 'near',
      target: [30, 95],
      line: 'straight',
      throwType: 'backhand',
      height: 'normal',
    };
    const clock = previewClock(round, planned);
    expect(clock.over).toBe(true);
    expect(checkAction(round, planned)).toMatchObject({ allowed: false });
    expect(checkAction(round, throwAt)).toMatchObject({ allowed: true });
  });

  it('are used up by the throw', () => {
    const round = done(roundOf(wearing('chalk-bag')), chalkUp);
    expect(apply(round, throwAt).state.prep).toEqual([]);
  });
});

describe('what each one does', () => {
  it('chalk up: the bag only helps in the rain once you have chalked, and it costs a little range always', () => {
    const round = roundOf(wearing('chalk-bag'), rainy);
    const sources = (state: ReturnType<typeof roundOf>) =>
      previewReasons(state, throwAt).map((reason) => reason.source);
    // Perception 0 only hints at weather gear, so match the item, not the hook's label.
    expect(sources(round).some((name) => name.startsWith('Chalk bag'))).toBe(false);
    const chalked = done(round, chalkUp);
    expect(sources(chalked).some((name) => name.startsWith('Chalk bag'))).toBe(true);
    expect((previewChance(chalked, throwAt) ?? 0) - (previewChance(round, throwAt) ?? 0)).toBe(4);
  });

  it('chalk up does nothing on a dry, cool day: the action points are wasted', () => {
    const round = roundOf(wearing('chalk-bag'));
    expect(previewChance(done(round, chalkUp), throwAt)).toBe(previewChance(round, throwAt));
  });

  it('read the wind: even a player who cannot tell sees the wind as it is', () => {
    const round = roundOf(wearing('chalk-bag'), windy);
    expect(round.player.perception).toBe(0);
    const names = (state: ReturnType<typeof roundOf>) =>
      previewReasons(state, { type: 'standard-shot', target: [30, 150] }).map((reason) => reason.source);
    expect(names(round).some((name) => name.includes('m/s'))).toBe(false);
    expect(names(done(round, windRead)).some((name) => name.includes('m/s'))).toBe(true);
    expect(perceptionWith(round.player, ['wind-read'])).toBe(2);
    expect(perceptionWith(round.player, [])).toBe(0);
  });

  it('range find: a better chance and a tighter spread, only after using it', () => {
    const round = roundOf(wearing('rangefinder'));
    const found = done(round, rangeFind);
    expect((previewChance(found, throwAt) ?? 0) - (previewChance(round, throwAt) ?? 0)).toBe(4);
    expect(previewReasons(found, throwAt).map((reason) => reason.source)).toContain(
      'Rangefinder (exact distance)',
    );
  });
});
