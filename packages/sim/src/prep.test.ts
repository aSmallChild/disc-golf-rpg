import { describe, expect, it } from 'vitest';
import type { Character } from './character.ts';
import { beginnerCharacter, playerFromCharacter } from './character-player.ts';
import { type Conditions, calmDay } from './conditions.ts';
import { addToInventory, equip } from './gear.ts';
import { canPrep, describeDistance, perceptionWith } from './prep.ts';
import {
  type Action,
  apply,
  checkAction,
  createRound,
  previewChance,
  previewClock,
  previewReasons,
  previewWindBow,
  type RoundState,
} from './round.ts';
import { flatHole } from './test-hole.ts';
import { landingRadius } from './throw.ts';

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

describe('wind read changes the line', () => {
  const headwind: Conditions = { ...calmDay, wind: { dir: Math.PI / 2, speed: 8 } };
  const crosswind: Conditions = { ...calmDay, wind: { dir: 0, speed: 8 } };
  const far: Action = { type: 'standard-shot', target: [30, 90] };

  it('gives part of what the wind costs back, as its own line in the breakdown', () => {
    for (const conditions of [headwind, crosswind]) {
      const round = roundOf(wearing('chalk-bag'), conditions);
      const read = done(round, windRead);
      const chance = (state: typeof round) => previewChance(state, far) ?? 0;
      expect(chance(read)).toBeGreaterThan(chance(round));
      const lines = previewReasons(read, far).map((reason) => reason.source);
      expect(lines).toContain('Wind read (line adjusted for the wind)');
      expect(previewReasons(round, far).map((reason) => reason.source)).not.toContain(
        'Wind read (line adjusted for the wind)',
      );
    }
  });

  it('gives back no more than half of the loss, and nothing when there is no wind to fight', () => {
    const round = roundOf(wearing('chalk-bag'), headwind);
    const read = done(round, windRead);
    const loss = -previewReasons(round, far)
      .filter((reason) => reason.source.startsWith('Wind') || reason.source.startsWith('Headwind'))
      .reduce((sum, reason) => sum + reason.value, 0);
    const back = (previewChance(read, far) ?? 0) - (previewChance(round, far) ?? 0);
    expect(back).toBeGreaterThan(0);
    expect(back).toBeLessThanOrEqual(Math.round(loss / 2) + 1);
    const calm = roundOf(wearing('chalk-bag'));
    expect(previewChance(done(calm, windRead), far)).toBe(previewChance(calm, far));
  });
});

describe('distance is a guess until you range find', () => {
  it('rounds to a rough figure unaided and is exact after the rangefinder', () => {
    const sighted = { ...playerFromCharacter(beginnerCharacter), perception: 1 as const };
    expect(describeDistance(57, sighted, undefined)).toBe('about 60 m');
    expect(describeDistance(12, sighted, [])).toBe('about 10 m');
    expect(describeDistance(2, sighted, [])).toBe('about 5 m');
    expect(describeDistance(57.4, sighted, ['range-find'])).toBe('57 m');
  });

  it('a player with low perception can only tell near from far', () => {
    const blind = { ...playerFromCharacter(beginnerCharacter), perception: 0 as const, maxRange: 100 };
    expect(describeDistance(10, blind, [])).toBe('near');
    expect(describeDistance(40, blind, [])).toBe('a fair way');
    expect(describeDistance(80, blind, [])).toBe('far');
    expect(describeDistance(150, blind, [])).toBe('out of your range');
    expect(describeDistance(80, blind, ['range-find'])).toBe('80 m');
    // Reading the wind sharpens the weather, not the eye for distance.
    expect(describeDistance(80, blind, ['wind-read'])).toBe('far');
  });

  it('the breakdown says about (or near and far at low perception), then the exact number after range find', () => {
    const base = roundOf(wearing('rangefinder'));
    const round: RoundState = { ...base, player: { ...base.player, perception: 1 } };
    const names = (state: typeof round) =>
      previewReasons(state, { type: 'standard-shot', target: [30, 93] }).map((reason) => reason.source);
    expect(names(round).some((name) => name.startsWith('Distance about'))).toBe(true);
    expect(names(done(round, rangeFind)).some((name) => /^Distance \d+ m of/.test(name))).toBe(true);
  });
});

describe('landing circle', () => {
  const lie = flatHole().tee;
  const standardStyle = { kind: 'standard' } as const;
  const radius = (character: Character, target: readonly [number, number], prep?: Action) => {
    const round = roundOf(character);
    const state = prep ? done(round, prep) : round;
    return landingRadius(state.player, lie, target, standardStyle, { prep: state.prep ?? [] });
  };

  it('grows with distance and shrinks when the shot gets more accurate', () => {
    const gear = wearing('rangefinder');
    // The tee is 55 m from [30, 95] and 90 m from [30, 60].
    expect(radius(gear, [30, 60])).toBeGreaterThan(radius(gear, [30, 95]));
    expect(radius(gear, [30, 95], rangeFind)).toBeLessThan(radius(gear, [30, 95]));
  });

  it('is wider for a player who is worse at the throw', () => {
    const good = { ...wearing('rangefinder'), skills: ['driving-1', 'driving-2'] };
    expect(radius(good, [30, 100])).toBeLessThan(radius(wearing('rangefinder'), [30, 100]));
  });
});

describe('a wind read bows the line into the crosswind', () => {
  // The tee is at z 150 and the throw goes toward -z, so the thrower's right is +x.
  const pushedRight: Conditions = { ...calmDay, wind: { dir: 0, speed: 8 } };
  const pushedLeft: Conditions = { ...calmDay, wind: { dir: Math.PI, speed: 8 } };
  const headwind: Conditions = { ...calmDay, wind: { dir: Math.PI / 2, speed: 8 } };
  const far: Action = { type: 'standard-shot', target: [30, 90] };

  it('is nothing until the wind is read, and the throw is then bowed against the push', () => {
    const round = roundOf(wearing('chalk-bag'), pushedRight);
    expect(previewWindBow(round, far)).toBe(0);
    expect(previewWindBow(done(round, windRead), far)).toBeLessThan(0);
    const left = roundOf(wearing('chalk-bag'), pushedLeft);
    expect(previewWindBow(done(left, windRead), far)).toBeGreaterThan(0);
  });

  it('a straight headwind has no crosswind to bow into, and calm air none either', () => {
    const head = done(roundOf(wearing('chalk-bag'), headwind), windRead);
    expect(Math.abs(previewWindBow(head, far))).toBeLessThan(0.01);
    expect(previewWindBow(done(roundOf(wearing('chalk-bag')), windRead), far)).toBe(0);
  });

  it('grows with the wind and is capped', () => {
    const strength = (speed: number) =>
      Math.abs(
        previewWindBow(
          done(roundOf(wearing('chalk-bag'), { ...calmDay, wind: { dir: 0, speed } }), windRead),
          far,
        ),
      );
    expect(strength(8)).toBeGreaterThan(strength(3));
    expect(strength(40)).toBeLessThanOrEqual(0.12 * 60 + 1e-9);
  });

  it('shows in the flight of the throw', () => {
    const base = roundOf(wearing('chalk-bag'), pushedRight);
    const bowOf = (state: typeof base) => {
      const move = apply(state, far).events.find((event) => event.type === 'move');
      return move?.type === 'move' ? move.leg.fade : 0;
    };
    const read = done(base, windRead);
    // Same seed: the only difference in the line is the bow, which the read adds on the left of the throw.
    expect(bowOf(read) - bowOf(base)).toBeLessThan(0);
  });
});
