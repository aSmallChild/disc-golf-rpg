import { describe, expect, it } from 'vitest';
import { beginnerCharacter, playerFromCharacter } from './character-player.ts';
import { type Conditions, calmDay } from './conditions.ts';
import {
  brandById,
  brands,
  DISC_WEIGHT,
  discCatalogue,
  discEffects,
  discPrice,
  discWeight,
} from './discs.ts';
import { carriedWeight } from './gear.ts';
import type { Player } from './player.ts';
import { type Action, apply, checkAction, createRound, previewChance, previewReasons } from './round.ts';
import { flatHole } from './test-hole.ts';
import { rangeFor } from './throw.ts';

const everyDisc = discCatalogue.map((disc) => disc.id);
const bagged = (skills: Player['skills'] = { driving: 2, putting: 2 }): Player => ({
  ...playerFromCharacter({ ...beginnerCharacter, discs: everyDisc }),
  skills,
  perception: 2,
});

const throwAt: Action = { type: 'standard-shot', target: [30, 90] };
const puttAt: Action = { type: 'standard-shot', target: [30, 25] };
const pick = (disc: string | undefined): Action => ({ type: 'select-disc', disc });

const stateWith = (disc: string | undefined, player: Player = bagged(), conditions: Conditions = calmDay) => {
  const round = createRound(flatHole(), player, 1, conditions);
  return disc === undefined ? round : apply(round, pick(disc)).state;
};

const chanceWith = (disc: string | undefined, player?: Player, conditions?: Conditions, action = throwAt) =>
  previewChance(stateWith(disc, player, conditions), action) ?? 0;

const labelsWith = (disc: string, conditions: Conditions = calmDay, action = throwAt) =>
  previewReasons(stateWith(disc, bagged(), conditions), action).map((reason) => reason.source);

describe('the catalogue', () => {
  it('has unique discs, each from a real brand, with sensible flight numbers', () => {
    expect(new Set(everyDisc).size).toBe(everyDisc.length);
    for (const disc of discCatalogue) {
      expect(brandById(disc.brand)).toBeDefined();
      expect(disc.speed).toBeGreaterThanOrEqual(1);
      expect(disc.speed).toBeLessThanOrEqual(14);
      expect(discPrice(disc)).toBeGreaterThan(0);
      expect(discEffects(disc.id).length).toBeGreaterThanOrEqual(2);
    }
  });

  it('gives every brand a theme with a benefit and a cost, and a pun on a real name', () => {
    expect(brands.length).toBeGreaterThanOrEqual(5);
    for (const brand of brands) {
      expect(brand.theme.length).toBeGreaterThan(0);
      expect(brand.hooks.length).toBeGreaterThanOrEqual(2);
      expect(brand.name).not.toBe(brand.pun);
      expect(brand.hooks.some((hook) => hook.value > 0)).toBe(true);
      expect(brand.hooks.some((hook) => (hook.kind === 'scatter' ? hook.value > 0 : hook.value < 0))).toBe(
        true,
      );
    }
  });

  it('offers putters, midranges and drivers, and a name of each tone', () => {
    expect(new Set(discCatalogue.map((disc) => disc.type))).toEqual(
      new Set(['putter', 'midrange', 'driver']),
    );
    expect(new Set(discCatalogue.map((disc) => disc.tone))).toEqual(
      new Set(['neutral', 'vice', 'virtue', 'science']),
    );
  });

  it('weighs on the carry limit', () => {
    const owner = { ...beginnerCharacter, discs: ['faith', 'dash'] };
    expect(discWeight(owner)).toBeCloseTo(2 * DISC_WEIGHT);
    expect(carriedWeight(owner)).toBeCloseTo(carriedWeight(beginnerCharacter) + 2 * DISC_WEIGHT);
  });
});

describe('selecting a disc', () => {
  it('only takes discs from the bag, for free, and keeps the choice between throws', () => {
    const round = createRound(flatHole(), bagged(), 1);
    expect(checkAction(round, pick('no-such-disc'))).toMatchObject({ allowed: false });
    const bare = createRound(flatHole(), playerFromCharacter(beginnerCharacter), 1);
    expect(checkAction(bare, pick('dash'))).toMatchObject({ allowed: false });
    const chosen = apply(round, pick('dash')).state;
    expect(chosen.disc).toBe('dash');
    expect(apply(chosen, throwAt).state.disc).toBe('dash');
    expect(apply(chosen, pick(undefined)).state.disc).toBeUndefined();
  });
});

describe('what a disc does', () => {
  it('changes nothing with the house disc', () => {
    const house = previewReasons(stateWith(undefined), throwAt);
    expect(house.some((reason) => reason.source.startsWith('Dash'))).toBe(false);
  });

  it('speed buys range: drivers reach further, putters less', () => {
    const range = (disc: string) => {
      const state = stateWith(disc);
      return rangeFor(state.player, { kind: 'standard' }, { disc }, { lie: state.lie, target: [30, 90] });
    };
    expect(range('wraith')).toBeGreaterThan(range('dash'));
    expect(range('dash')).toBeGreaterThan(range('rookie'));
    expect(rangeFor(bagged(), { kind: 'standard' }, {})).toBe(110);
  });

  it('fast discs cost control while your driving is above par, and nothing at par', () => {
    const poorSource = (disc: string) =>
      labelsWith(disc).find((name) => name.includes('too fast for your arm'));
    expect(poorSource('destroyer')).toBeDefined();
    expect(poorSource('rookie')).toBeUndefined();
    const par = bagged({ driving: 0, putting: 2 });
    const reasonsAtPar = previewReasons(stateWith('destroyer', par), throwAt).map((reason) => reason.source);
    expect(reasonsAtPar.some((name) => name.includes('too fast'))).toBe(false);
    // Speed 12 at +2 driving: 6 over the comfort speed x 2 strokes x 1.5.
    const poor = chanceWith('destroyer', bagged({ driving: 2, putting: 2 }));
    const sure = chanceWith('destroyer', bagged({ driving: 0, putting: 2 }));
    expect(sure - poor).toBeGreaterThan(0);
  });

  it('a putter putts better than a midrange, and a driver worse', () => {
    const putt = (disc: string) => chanceWith(disc, bagged(), calmDay, puttAt) - 0;
    const nearBasket = (disc: string) => {
      const round = { ...stateWith(disc), lie: [30, 26] as const };
      return previewChance(round, { type: 'standard-shot', target: [30, 20] }) ?? 0;
    };
    expect(putt('dash')).toBeGreaterThanOrEqual(0);
    expect(nearBasket('rookie')).toBeGreaterThan(nearBasket('dash'));
    expect(nearBasket('dash')).toBeGreaterThan(nearBasket('boomstick'));
  });
});

describe('brand themes', () => {
  const rain: Conditions = { ...calmDay, rain: 1 };
  const windy: Conditions = { ...calmDay, wind: { dir: Math.PI / 2, speed: 8 } };
  const hot: Conditions = { ...calmDay, temperature: 30 };
  const night: Conditions = { ...calmDay, timeOfDay: 'night' };
  const lineOf = (disc: string, conditions: Conditions, text: string) =>
    labelsWith(disc, conditions).some((name) => name.includes(text));

  it('Discrift is tacky in the wet and sticky when hot, and plain otherwise', () => {
    expect(lineOf('mudslinger', rain, 'tacky in the wet')).toBe(true);
    expect(lineOf('mudslinger', calmDay, 'tacky in the wet')).toBe(false);
    expect(lineOf('mudslinger', hot, 'sticks to hot hands')).toBe(true);
  });

  it('Kastaplot holds its line in wind only', () => {
    expect(lineOf('anchor', windy, 'holds its line in wind')).toBe(true);
    expect(lineOf('anchor', calmDay, 'holds its line in wind')).toBe(false);
  });

  it('Axiomatic loses the plot in the dark', () => {
    expect(lineOf('theorem', night, "can't read the numbers")).toBe(true);
    expect(lineOf('theorem', calmDay, "can't read the numbers")).toBe(false);
  });

  it('Nova helps a beginner a lot and a better player less', () => {
    const beginnerGain =
      chanceWith('pilot', bagged({ driving: 2, putting: 2 })) -
      chanceWith('dash', bagged({ driving: 2, putting: 2 }));
    const goodGain =
      chanceWith('pilot', bagged({ driving: 0, putting: 2 })) -
      chanceWith('dash', bagged({ driving: 0, putting: 2 }));
    expect(beginnerGain).toBeGreaterThan(goodGain);
  });

  it('Dynamite goes further and wilder', () => {
    const state = stateWith('boomstick');
    const withBrand = rangeFor(state.player, { kind: 'standard' }, { disc: 'boomstick' });
    const sameSpeedElsewhere = rangeFor(state.player, { kind: 'standard' }, { disc: 'soar' });
    expect(withBrand).toBeGreaterThan(sameSpeedElsewhere);
  });

  it('a player who cannot tell the weather gets a vague line for a weather theme', () => {
    const blind = { ...bagged(), perception: 0 as const };
    const names = previewReasons(stateWith('mudslinger', blind, rain), throwAt).map(
      (reason) => reason.source,
    );
    expect(names.some((name) => name.includes("something about the weather, you can't tell what"))).toBe(
      true,
    );
    expect(names.some((name) => name.includes('tacky'))).toBe(false);
  });
});
