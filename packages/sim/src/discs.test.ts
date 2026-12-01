import { describe, expect, it } from 'vitest';
import { newCharacter } from './character.ts';
import { beginnerCharacter, playerFromCharacter } from './character-player.ts';
import { type Conditions, calmDay } from './conditions.ts';
import {
  beatIn,
  brandById,
  brands,
  DISC_WEIGHT,
  discCatalogue,
  discEffects,
  discPrice,
  discWeight,
  flightOf,
  heldDisc,
  nextUid,
  normaliseDiscs,
  type OwnedDisc,
  stabilityOf,
  stabilityWord,
  starterDiscs,
} from './discs.ts';
import { carriedWeight } from './gear.ts';
import type { Player } from './player.ts';
import {
  type Action,
  apply,
  checkAction,
  createRound,
  previewChance,
  previewDiscBow,
  previewReasons,
  type RoundState,
} from './round.ts';
import { flatHole } from './test-hole.ts';
import { rangeFor } from './throw.ts';

const owned = (...models: readonly string[]): readonly OwnedDisc[] =>
  models.map((model) => ({ uid: `${model}-1`, model, wear: 0 }));
const everyModel = discCatalogue.map((disc) => disc.id);

const bagged = (
  skills: Player['skills'] = { driving: 2, putting: 2 },
  discs = owned(...everyModel),
): Player => ({
  ...playerFromCharacter(beginnerCharacter),
  discs,
  skills,
  perception: 2,
});

const throwAt: Action = { type: 'standard-shot', target: [30, 90] };
const puttAt: Action = { type: 'standard-shot', target: [30, 20] };
const pick = (model: string | undefined): Action => ({
  type: 'select-disc',
  disc: model === undefined ? undefined : `${model}-1`,
});

const stateWith = (
  model: string | undefined,
  player: Player = bagged(),
  conditions: Conditions = calmDay,
): RoundState => {
  const round = createRound(flatHole(), player, 1, conditions);
  return apply(round, pick(model)).state;
};

const chanceWith = (model: string | undefined, player?: Player, conditions?: Conditions, action = throwAt) =>
  previewChance(stateWith(model, player, conditions), action) ?? 0;

const labelsWith = (model: string, conditions: Conditions = calmDay, action = throwAt) =>
  previewReasons(stateWith(model, bagged(), conditions), action).map((reason) => reason.source);

describe('the catalogue', () => {
  it('has unique discs, each from a real brand, with sensible flight numbers', () => {
    expect(new Set(everyModel).size).toBe(everyModel.length);
    for (const disc of discCatalogue) {
      expect(brandById(disc.brand)).toBeDefined();
      expect(disc.speed).toBeGreaterThanOrEqual(1);
      expect(disc.speed).toBeLessThanOrEqual(14);
      expect(discPrice(disc)).toBeGreaterThan(0);
      expect(discEffects(disc.id).length).toBeGreaterThanOrEqual(3);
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

  it('weighs on the carry limit, each copy separately', () => {
    const holder = { ...beginnerCharacter, discs: owned('faith', 'dash') };
    expect(discWeight(holder)).toBeCloseTo(2 * DISC_WEIGHT);
    expect(carriedWeight(holder)).toBeGreaterThan(carriedWeight({ ...beginnerCharacter, discs: [] }));
  });
});

describe('the first disc', () => {
  it('every new character finds an old stable midrange with no brand', () => {
    const fresh = newCharacter('c', 'Fresh');
    expect(fresh.discs).toEqual(starterDiscs);
    const [starter] = starterDiscs;
    const held = starter ? heldDisc({ discs: starterDiscs }, starter.uid) : undefined;
    expect(held?.model.name).toBe('Unmarked midrange');
    expect(held?.model.type).toBe('midrange');
    expect(held ? stabilityWord(held.stability) : '').toBe('stable');
  });

  it('is in hand from the first throw, and changes no chance: it is the baseline', () => {
    const withStarter = createRound(flatHole(), playerFromCharacter(beginnerCharacter), 1);
    expect(withStarter.disc).toBe('unmarked-mid-1');
    const bare = createRound(flatHole(), { ...playerFromCharacter(beginnerCharacter), discs: [] }, 1);
    expect(previewChance(withStarter, throwAt)).toBe(previewChance(bare, throwAt));
    expect(previewReasons(withStarter, throwAt)).toEqual(previewReasons(bare, throwAt));
    const near = { lie: [30, 26] as const };
    expect(previewChance({ ...withStarter, ...near }, puttAt)).toBe(
      previewChance({ ...bare, ...near }, puttAt),
    );
  });
});

describe('selecting a disc', () => {
  it('only takes discs from the bag, for free, and keeps the choice between throws', () => {
    const round = createRound(flatHole(), bagged(), 1);
    expect(checkAction(round, { type: 'select-disc', disc: 'no-such-disc' })).toMatchObject({
      allowed: false,
    });
    const chosen = apply(round, pick('dash')).state;
    expect(chosen.disc).toBe('dash-1');
    expect(apply(chosen, throwAt).state.disc).toBe('dash-1');
    expect(apply(chosen, pick(undefined)).state.disc).toBeUndefined();
  });

  it('holds two copies of one model as separate discs', () => {
    expect(nextUid(owned('dash'), 'dash')).toBe('dash-2');
    const twins: readonly OwnedDisc[] = [
      { uid: 'dash-1', model: 'dash', wear: 80 },
      { uid: 'dash-2', model: 'dash', wear: 0 },
    ];
    const player = bagged(undefined, twins);
    const round = createRound(flatHole(), player, 1);
    expect(heldDisc(player, 'dash-1')?.stability).toBeLessThan(heldDisc(player, 'dash-2')?.stability ?? 0);
    expect(apply(round, { type: 'select-disc', disc: 'dash-2' }).state.disc).toBe('dash-2');
  });

  it('reads a bag from an older save, where discs were plain ids', () => {
    const migrated = normaliseDiscs(['dash', 'dash', { uid: 'x-1', model: 'faith', wear: 3 }, 7, null]);
    expect(migrated.map((disc) => disc.uid)).toEqual(['dash-1', 'dash-2', 'x-1']);
    expect(migrated[2]?.wear).toBe(3);
    expect(normaliseDiscs(undefined)).toEqual([]);
  });
});

describe('what a disc does', () => {
  it('speed buys range: drivers reach further, putters less', () => {
    const range = (model: string) => {
      const player = bagged();
      return rangeFor(
        player,
        { kind: 'standard' },
        { disc: `${model}-1` },
        { lie: [30, 150], target: [30, 90] },
      );
    };
    expect(range('wraith')).toBeGreaterThan(range('dash'));
    expect(range('dash')).toBeGreaterThan(range('rookie'));
    expect(rangeFor(bagged(), { kind: 'standard' }, {})).toBe(110);
  });

  it('fast discs cost control while your driving is above par, and nothing at par', () => {
    const lines = (skills: Player['skills']) =>
      previewReasons(stateWith('destroyer', bagged(skills)), throwAt).map((reason) => reason.source);
    expect(lines({ driving: 2, putting: 2 }).some((name) => name.includes('too fast'))).toBe(true);
    expect(lines({ driving: 0, putting: 2 }).some((name) => name.includes('too fast'))).toBe(false);
    expect(chanceWith('destroyer', bagged({ driving: 0, putting: 2 }))).toBeGreaterThan(
      chanceWith('destroyer', bagged({ driving: 2, putting: 2 })),
    );
  });

  it('a putter putts better than a midrange, and a driver worse', () => {
    const nearBasket = (model: string) => {
      const round = { ...stateWith(model), lie: [30, 26] as const };
      return previewChance(round, { type: 'standard-shot', target: [30, 20] }) ?? 0;
    };
    expect(nearBasket('rookie')).toBeGreaterThan(nearBasket('dash'));
    expect(nearBasket('dash')).toBeGreaterThan(nearBasket('boomstick'));
  });
});

describe('brand themes', () => {
  const rain: Conditions = { ...calmDay, rain: 1 };
  const windy: Conditions = { ...calmDay, wind: { dir: Math.PI / 2, speed: 8 } };
  const hot: Conditions = { ...calmDay, temperature: 30 };
  const night: Conditions = { ...calmDay, timeOfDay: 'night' };
  const lineOf = (model: string, conditions: Conditions, text: string) =>
    labelsWith(model, conditions).some((name) => name.includes(text));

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
    const gain = (skills: Player['skills']) =>
      chanceWith('pilot', bagged(skills)) - chanceWith('dash', bagged(skills));
    expect(gain({ driving: 2, putting: 2 })).toBeGreaterThan(gain({ driving: 0, putting: 2 }));
  });

  it('Dynamite goes further than a disc of the same speed from another brand', () => {
    const range = (model: string) => rangeFor(bagged(), { kind: 'standard' }, { disc: `${model}-1` });
    expect(range('boomstick')).toBeGreaterThan(range('soar'));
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

describe('natural curve and stability', () => {
  const bow = (model: string) => previewDiscBow(stateWith(model), throwAt);

  it('a stable disc flies straight, an overstable one fades, an understable one turns over', () => {
    expect(
      previewDiscBow(createRound(flatHole(), playerFromCharacter(beginnerCharacter), 1), throwAt),
    ).toBeCloseTo(0);
    expect(bow('keel')).toBeGreaterThan(0.5);
    expect(bow('soar')).toBeLessThan(-0.5);
  });

  it('shows in the flight: overstable bows one way on average, understable the other', () => {
    const meanFade = (model: string) => {
      const fades = Array.from({ length: 40 }, (_, seed) => {
        const round = apply(createRound(flatHole(), bagged(), seed + 1), pick(model)).state;
        const move = apply(round, throwAt).events.find((event) => event.type === 'move');
        return move?.type === 'move' ? move.leg.fade : 0;
      });
      return fades.reduce((sum, fade) => sum + fade, 0) / fades.length;
    };
    expect(meanFade('keel')).toBeGreaterThan(0);
    expect(meanFade('soar')).toBeLessThan(0);
  });

  it('in a headwind an overstable disc holds its line and an understable one turns over', () => {
    const head: Conditions = { ...calmDay, wind: { dir: Math.PI / 2, speed: 8 } };
    const stability = (model: string) =>
      previewReasons(stateWith(model, bagged(), head), throwAt).find((reason) =>
        reason.source.includes('in the headwind'),
      );
    expect(stability('keel')?.value).toBeGreaterThan(0);
    expect(stability('soar')?.value).toBeLessThan(0);
    // The old stable midrange neither holds nor turns over.
    const stable = createRound(flatHole(), playerFromCharacter(beginnerCharacter), 1, head);
    expect(previewReasons(stable, throwAt).some((reason) => reason.source.includes('in the headwind'))).toBe(
      false,
    );
    expect(
      previewReasons(stateWith('keel'), throwAt).some((reason) => reason.source.includes('headwind')),
    ).toBe(false);
  });
});

describe('durability: a disc is beaten in slowly and becomes understable', () => {
  const asphaltHole = () => {
    const hole = flatHole();
    return {
      ...hole,
      surface: { ...hole.surface, values: hole.surface.values.map(() => 'asphalt' as const) },
    };
  };
  const wearOf = (state: RoundState, uid = state.disc) =>
    state.player.discs?.find((disc) => disc.uid === uid)?.wear ?? -1;

  it('follows a curve that starts quick and slows, and never reaches fully beaten in', () => {
    expect(beatIn(0)).toBe(0);
    expect(beatIn(100)).toBeLessThan(0.55);
    expect(beatIn(100)).toBeGreaterThan(beatIn(50));
    expect(beatIn(10_000)).toBeLessThan(1 + 1e-9);
    expect(beatIn(300) - beatIn(200)).toBeLessThan(beatIn(100) - beatIn(0));
  });

  it('the stamped numbers never change, but a worn disc really flies more understable', () => {
    const model = discCatalogue.find((disc) => disc.id === 'anchor');
    if (!model) throw new Error('missing disc');
    const stamped = flightOf(model);
    expect(stamped).toEqual({ speed: 5, glide: 3, turn: 0, fade: 3 });
    expect(stabilityOf(model, 400)).toBeLessThan(stabilityOf(model, 0));
    expect(stabilityOf(model, 0)).toBe(model.stability);
    expect(stabilityWord(stabilityOf(model, 400))).not.toBe(stabilityWord(stabilityOf(model, 0)));
    // The same disc held at two wears reads the same numbers.
    const held = (wear: number) =>
      heldDisc({ discs: [{ uid: 'anchor-1', model: 'anchor', wear }] }, 'anchor-1');
    expect(held(0)?.flight).toEqual(held(400)?.flight);
    expect(held(400)?.stability).toBeLessThan(held(0)?.stability ?? 0);
  });

  it('a fully beaten in disc is about three points more understable, and never loses its numbers', () => {
    const model = discCatalogue.find((disc) => disc.id === 'keel');
    if (!model) throw new Error('missing disc');
    expect(stabilityOf(model, 100_000)).toBeCloseTo(model.stability - 3, 1);
  });

  it('the numbers are only a rough guide: discs with the same numbers can fly differently', () => {
    const byNumbers = new Map<string, number[]>();
    for (const disc of discCatalogue) {
      const key = `${disc.speed}/${disc.glide}/${disc.turn}/${disc.fade}`;
      byNumbers.set(key, [...(byNumbers.get(key) ?? []), disc.stability]);
    }
    const differing = [...byNumbers.values()].filter((group) => group.length > 1 && new Set(group).size > 1);
    expect(differing.length).toBeGreaterThan(0);
  });

  it('every throw wears only the disc in hand, a little', () => {
    const round = apply(createRound(flatHole(), bagged(), 1), pick('dash')).state;
    const after = apply(round, throwAt).state;
    expect(wearOf(after)).toBeCloseTo(0.4);
    expect(wearOf(after, 'faith-1')).toBe(0);
    expect(round.player.discs?.find((disc) => disc.uid === 'dash-1')?.wear).toBe(0);
  });

  it('a putt hardly wears it, and the house disc does not wear at all', () => {
    const near = {
      ...apply(createRound(flatHole(), bagged(), 1), pick('dash')).state,
      lie: [30, 26] as const,
    };
    expect(wearOf(apply(near, { type: 'standard-shot', target: [30, 20] }).state)).toBeLessThan(0.3);
    const house = apply(createRound(flatHole(), bagged(), 1), pick(undefined)).state;
    expect(apply(house, throwAt).state.player).toEqual(house.player);
  });

  it('a hard landing wears it much more and writes a note in the log', () => {
    const player = bagged();
    const soft = apply(apply(createRound(flatHole(), player, 3), pick('dash')).state, throwAt);
    const road = apply(apply(createRound(asphaltHole(), player, 3), pick('dash')).state, throwAt);
    expect(wearOf(road.state)).toBeGreaterThan(wearOf(soft.state) + 1);
    expect(road.events.some((event) => event.type === 'message' && event.text.includes('scratched up'))).toBe(
      true,
    );
    expect(soft.events.some((event) => event.type === 'message' && event.text.includes('scratched up'))).toBe(
      false,
    );
  });
});

describe('losing a disc', () => {
  const outside: Action = { type: 'standard-shot', target: [-30, 90] };
  const throwAway = (seed: number) => {
    const round = apply(createRound(flatHole(), bagged(), seed), pick('dash')).state;
    return { before: round, ...apply(round, outside) };
  };

  it('an out of bounds throw sometimes loses the disc in hand for good, and says so', () => {
    const results = Array.from({ length: 80 }, (_, seed) => throwAway(seed + 1));
    const lost = results.filter((r) => !(r.state.player.discs ?? []).some((disc) => disc.uid === 'dash-1'));
    expect(lost.length).toBeGreaterThan(10);
    expect(lost.length).toBeLessThan(results.length);
    for (const r of lost) {
      expect(r.events.some((event) => event.type === 'message' && event.text.includes('gone for good'))).toBe(
        true,
      );
      expect(r.state.disc).not.toBe('dash-1');
      expect(r.state.disc).toBeDefined();
      expect((r.state.player.discs ?? []).length).toBe((r.before.player.discs ?? []).length - 1);
    }
  });

  it('a throw that stays in bounds never loses it', () => {
    const kept = Array.from({ length: 60 }, (_, seed) => {
      const round = apply(createRound(flatHole(), bagged(), seed + 1), pick('dash')).state;
      return apply(round, throwAt).state;
    });
    expect(kept.every((state) => (state.player.discs ?? []).some((disc) => disc.uid === 'dash-1'))).toBe(
      true,
    );
  });

  it('losing the last disc leaves the house disc in hand', () => {
    const lone = bagged(undefined, owned('dash'));
    const lostOnce = Array.from(
      { length: 80 },
      (_, seed) => apply(apply(createRound(flatHole(), lone, seed + 1), pick('dash')).state, outside).state,
    ).find((state) => (state.player.discs ?? []).length === 0);
    expect(lostOnce?.disc).toBeUndefined();
  });
});
