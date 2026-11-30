import {
  COURSE_FORMAT_VERSION,
  type Course,
  type Hole,
  type Tree,
  type Vec2,
  type WeatherSpec,
} from '@dgrpg/course-format';
import { describe, expect, it } from 'vitest';
import { perceptionOf } from './attributes.ts';
import { plannedPuttChance } from './basket-zones.ts';
import type { Character } from './character.ts';
import { beginnerCharacter, playerFromCharacter } from './character-player.ts';
import { type Conditions, calmDay } from './conditions.ts';
import { equip } from './gear.ts';
import { beginner, type Player, tester } from './player.ts';
import { puttChance } from './putt.ts';
import { apply, createRound, previewReasons } from './round.ts';
import { flatHole } from './test-hole.ts';
import { rangeFor, throwChance, throwReasons } from './throw.ts';
import { conditionsFor, describeConditions, windAt } from './weather.ts';

const courseWith = (weather?: WeatherSpec, holeWeather?: WeatherSpec): Course => ({
  formatVersion: COURSE_FORMAT_VERSION,
  id: 'c',
  name: 'C',
  holes: [{ ...flatHole(), ...(holeWeather ? { weather: holeWeather } : {}) }, flatHole()],
  ...(weather ? { weather } : {}),
});

const windy: WeatherSpec = {
  windMin: 3,
  windMax: 9,
  prevailingDir: 1,
  rainChance: 0.5,
  temperatureMin: 5,
  temperatureMax: 25,
};
const seeds = Array.from({ length: 60 }, (_, index) => index + 1);

/** Steady wind of `speed` blowing towards `dir` (radians). */
const steady = (dir: number, speed: number, extra: Partial<Conditions> = {}): Conditions => ({
  ...calmDay,
  wind: { dir, speed },
  ...extra,
});
const HEAD = Math.PI / 2; // blows towards +z, against a throw from the tee toward -z.
const TAIL = -Math.PI / 2;
const CROSS = 0;
const hole = flatHole();
const lie = hole.tee;
const target: Vec2 = [30, 90];
const withConditions = (conditions: Conditions) => ({ hole, conditions, throwIndex: 0 });
const sum = (reasons: readonly { readonly value: number }[]) =>
  reasons.reduce((total, r) => total + r.value, 0);

describe('conditionsFor', () => {
  it('is calm when the course has no weather', () => {
    expect(conditionsFor(courseWith(), 0, 5)).toEqual(calmDay);
  });

  it('is deterministic: same course, hole and seed give the same weather', () => {
    const course = courseWith(windy);
    expect(conditionsFor(course, 0, 11)).toEqual(conditionsFor(course, 0, 11));
    expect(conditionsFor(course, 0, 11)).not.toEqual(conditionsFor(course, 0, 12));
    expect(conditionsFor(course, 0, 11)).not.toEqual(conditionsFor(course, 1, 11));
  });

  it('keeps wind, temperature and direction inside the spec', () => {
    const course = courseWith(windy);
    for (const seed of seeds) {
      const { wind, temperature } = conditionsFor(course, 0, seed);
      expect(wind.speed).toBeGreaterThanOrEqual(3);
      expect(wind.speed).toBeLessThanOrEqual(9);
      expect(wind.dir).toBeGreaterThanOrEqual(1 - 0.4);
      expect(wind.dir).toBeLessThanOrEqual(1 + 0.4);
      expect(temperature).toBeGreaterThanOrEqual(5);
      expect(temperature).toBeLessThanOrEqual(25);
    }
  });

  it('rains about as often as the chance says, and never when it is 0', () => {
    const rainy = seeds.filter((seed) => conditionsFor(courseWith(windy), 0, seed).rain > 0).length;
    expect(rainy).toBeGreaterThan(10);
    expect(rainy).toBeLessThan(50);
    expect(seeds.every((seed) => conditionsFor(courseWith({ windMax: 5 }), 0, seed).rain === 0)).toBe(true);
  });

  it('a hole overrides only the fields it names', () => {
    const merged = conditionsFor(
      courseWith({ windMin: 4, windMax: 4, timeOfDay: 'dusk' }, { windMin: 8, windMax: 8 }),
      0,
      3,
    );
    expect(merged.wind.speed).toBe(8);
    expect(merged.timeOfDay).toBe('dusk');
    expect(
      conditionsFor(courseWith({ windMin: 4, windMax: 4 }, { windMin: 8, windMax: 8 }), 1, 3).wind.speed,
    ).toBe(4);
  });

  it('holds every gust for at least the minimum number of throws', () => {
    for (const seed of seeds) {
      const gusts = conditionsFor(courseWith(windy), 0, seed).gusts ?? [];
      expect(gusts.length).toBe(18);
      const runs: number[] = [];
      gusts.forEach((level, index) => {
        if (index > 0 && gusts[index - 1] === level) runs[runs.length - 1] = (runs.at(-1) ?? 0) + 1;
        else runs.push(1);
      });
      // The last run is cut off by the sequence length, so it may be shorter.
      for (const run of runs.slice(0, -1)) expect(run).toBeGreaterThanOrEqual(2);
      expect(new Set(gusts).size).toBeGreaterThan(1);
    }
  });
});

describe('windAt', () => {
  const treeAt = (id: string, position: Vec2): Tree => ({
    id,
    position,
    trunk: { radius: 0.3, height: 5 },
    canopy: { radius: 2, base: 3, top: 6, density: 0.5 },
  });
  const withTrees = (...trees: readonly Tree[]): Hole => ({ ...hole, trees });

  it('is the plain wind on flat open ground', () => {
    expect(windAt(steady(0, 6), hole, lie).speed).toBeCloseTo(6);
  });

  it('gusts with the throw number', () => {
    const gusty = steady(0, 6, { gusts: [1, 1, 1.5, 1.5, 0.5, 0.5] });
    expect(windAt(gusty, hole, lie, 0).speed).toBeCloseTo(6);
    expect(windAt(gusty, hole, lie, 2).speed).toBeCloseTo(9);
    expect(windAt(gusty, hole, lie, 4).speed).toBeCloseTo(3);
    expect(windAt(gusty, hole, lie, 6).speed).toBeCloseTo(6);
  });

  it('is stronger on a hilltop than in the low ground', () => {
    const rows = hole.elevation.rows;
    const columns = hole.elevation.columns;
    const slope: Hole = {
      ...hole,
      elevation: {
        ...hole.elevation,
        values: Array.from({ length: columns * rows }, (_, index) => Math.floor(index / columns) * 0.2),
      },
    };
    expect(windAt(steady(0, 6), slope, [30, 150]).speed).toBeGreaterThan(6.5);
    expect(windAt(steady(0, 6), slope, [30, 10]).speed).toBeCloseTo(6);
  });

  it('is weaker behind trees upwind, and the sheltering is capped', () => {
    const sheltered = withTrees(treeAt('a', [25, 150]), treeAt('b', [24, 148]));
    expect(windAt(steady(0, 6), sheltered, lie).speed).toBeCloseTo(6 * 0.7);
    const downwind = withTrees(treeAt('a', [35, 150]), treeAt('b', [36, 148]));
    expect(windAt(steady(0, 6), downwind, lie).speed).toBeCloseTo(6);
    const forest = withTrees(
      ...Array.from({ length: 8 }, (_, i) => treeAt(`t${i}`, [26 - i * 0.5, 150 + (i % 3)])),
    );
    expect(windAt(steady(0, 6), forest, lie).speed).toBeCloseTo(6 * 0.4);
    const farAway = withTrees(treeAt('a', [0, 150]));
    expect(windAt(steady(0, 6), farAway, lie).speed).toBeCloseTo(6);
  });
});

describe('weather in the chances', () => {
  const sighted: Player = { ...beginner, perception: 2 };
  const reasons = (conditions: Conditions, player = sighted) =>
    throwReasons(player, lie, target, { kind: 'standard' }, withConditions(conditions));
  const calm = reasons(calmDay);

  it('a headwind lowers the chance and the range, and the reason says headwind with its value', () => {
    const head = reasons(steady(HEAD, 6));
    expect(head).toContainEqual({ source: 'Headwind 6.0 m/s', value: -12 });
    expect(rangeFor(beginner, { kind: 'standard' }, withConditions(steady(HEAD, 6)), { lie, target })).toBe(
      90,
    );
    expect(
      throwChance(beginner, lie, target, { kind: 'standard' }, withConditions(steady(HEAD, 6))),
    ).toBeLessThan(throwChance(beginner, lie, target, { kind: 'standard' }, withConditions(calmDay)));
    expect(sum(head)).toBeLessThan(sum(calm));
  });

  it('a tailwind lengthens the range without changing the other chances', () => {
    expect(rangeFor(beginner, { kind: 'standard' }, withConditions(steady(TAIL, 5)), { lie, target })).toBe(
      121,
    );
    expect(reasons(steady(TAIL, 5)).some((reason) => reason.source.startsWith('Tailwind'))).toBe(false);
    expect(reasons(steady(TAIL, 5)).map((reason) => reason.source)).toContain(
      'Distance about 60 m of 121 m range',
    );
  });

  it('a crosswind costs chance and spreads the throws', () => {
    const cross = reasons(steady(CROSS, 6));
    expect(cross).toContainEqual({ source: 'Crosswind 6.0 m/s', value: -9 });
    const spread = (conditions: Conditions | undefined) =>
      seeds.reduce(
        (total, seed) =>
          total +
          Math.abs(
            apply(createRound(hole, beginner, seed, conditions), { type: 'standard-shot', target }).state
              .lie[0] - 30,
          ),
        0,
      );
    expect(spread(steady(CROSS, 9))).toBeGreaterThan(spread(undefined));
  });

  it('rain lowers grip on throws and putts, more when heavy', () => {
    expect(reasons(steady(0, 0, { rain: 1 }))).toContainEqual({ source: 'Rain (slippery grip)', value: -3 });
    expect(reasons(steady(0, 0, { rain: 2 }))).toContainEqual({
      source: 'Heavy rain (slippery grip)',
      value: -6,
    });
    const dry = puttChance(beginner, [30, 25], hole.basket, withConditions(calmDay));
    const wet = puttChance(beginner, [30, 25], hole.basket, withConditions(steady(0, 0, { rain: 1 })));
    expect(wet).toBe(dry - 2);
    const planned = (conditions: Conditions) =>
      plannedPuttChance(tester, [30, 25], hole.basket, 'band', withConditions(conditions));
    expect(planned(steady(0, 0, { rain: 2 }))).toBe(planned(calmDay) - 4);
  });

  it('rain shortens the roll after landing', () => {
    const meanZ = (conditions: Conditions) =>
      seeds.reduce(
        (total, seed) =>
          total +
          apply(createRound(hole, beginner, seed, conditions), { type: 'standard-shot', target }).state
            .lie[1],
        0,
      );
    // Discs travel toward lower z, so a shorter roll ends at a higher z.
    expect(meanZ(steady(0, 0, { rain: 2 }))).toBeGreaterThan(meanZ(calmDay));
  });

  it('dusk and night cost accuracy', () => {
    expect(reasons(steady(0, 0, { timeOfDay: 'dusk' }))).toContainEqual({
      source: 'Dusk (poor light)',
      value: -3,
    });
    expect(reasons(steady(0, 0, { timeOfDay: 'night' }))).toContainEqual({
      source: 'Night (can barely see)',
      value: -8,
    });
  });

  it('calm weather changes nothing, and a missing hole in the env skips wind only', () => {
    expect(reasons(calmDay)).toEqual(throwReasons(beginner, lie, target));
    const noHole = throwReasons(
      sighted,
      lie,
      target,
      { kind: 'standard' },
      { conditions: steady(HEAD, 6, { rain: 1 }) },
    );
    expect(noHole.map((reason) => reason.source)).toContain('Rain (slippery grip)');
    expect(noHole.some((reason) => reason.source.startsWith('Headwind'))).toBe(false);
  });

  it('gusts change the headwind from one throw to the next', () => {
    const gusty = steady(HEAD, 6, { gusts: [1, 1, 1.5, 1.5] });
    const at = (throwIndex: number) =>
      throwReasons(sighted, lie, target, { kind: 'standard' }, { hole, conditions: gusty, throwIndex }).find(
        (reason) => reason.source.startsWith('Headwind'),
      )?.value;
    expect(at(0)).toBe(-12);
    expect(at(2)).toBe(-18);
  });

  it('ties to gear: a rain jacket offsets the rain, and not in the dry', () => {
    const owned: Character = { ...beginnerCharacter, inventory: ['rain-jacket'] };
    const dressed = equip(owned, 'rain-jacket');
    if ('allowed' in dressed) throw new Error(dressed.why);
    const player: Player = { ...playerFromCharacter(dressed), perception: 2 };
    const wet = steady(0, 0, { rain: 1 });
    expect(sum(reasons(wet, player)) - sum(reasons(wet))).not.toBe(0);
    expect(reasons(wet, player).map((reason) => reason.source)).toEqual(
      expect.arrayContaining(['Rain (slippery grip)', 'Rain jacket (dry arms)']),
    );
    expect(reasons(calmDay, player).map((reason) => reason.source)).not.toContain('Rain jacket (dry arms)');
    // With no perception the gear line would give the rain away, so it is named without it.
    const blind = playerFromCharacter(dressed);
    expect(reasons(wet, blind).map((reason) => reason.source)).toContain(
      "Rain jacket (something about the weather, you can't tell what)",
    );
  });

  it('shows in the round preview and plays out the same twice', () => {
    const conditions = steady(HEAD, 6);
    const round = createRound(hole, sighted, 4, conditions);
    const action = { type: 'standard-shot', target } as const;
    expect(previewReasons(round, action).map((reason) => reason.source)).toContain('Headwind 6.0 m/s');
    expect(apply(round, action)).toEqual(apply(createRound(hole, sighted, 4, conditions), action));
    // The weather never uses the throw RNG: calm conditions play out like no conditions at all.
    expect(apply(createRound(hole, beginner, 4, calmDay), action).state.lie).toEqual(
      apply(createRound(hole, beginner, 4), action).state.lie,
    );
  });
});

describe('describeConditions', () => {
  const withPerception = (perception: number): Character => ({
    ...beginnerCharacter,
    attributes: { ...beginnerCharacter.attributes, perception },
  });
  const weather = steady(0, 6.4, { rain: 1, temperature: 12, timeOfDay: 'dusk' });

  it('uses three levels of Perception', () => {
    expect([1, 2, 3, 4, 5, 6].map((perception) => perceptionOf(withPerception(perception)))).toEqual([
      0, 0, 1, 1, 2, 2,
    ]);
  });

  it('is vague at low Perception, gives direction in the middle, and numbers at the top', () => {
    const vague = describeConditions(weather, withPerception(2));
    const direction = describeConditions(weather, withPerception(3));
    const full = describeConditions(weather, withPerception(5));
    expect(vague).toBe(
      'Properly windy. Something is landing on you. Rain, or you. Hard to say. The light might be going. Or it is your eyes.',
    );
    expect(direction).toBe('Properly windy, blowing towards the east. It is wet out. Light is fading.');
    expect(full).toBe('Wind 6.4 m/s towards the east, 12°C. It is raining. Light is fading.');
    expect(vague).not.toContain('east');
    expect(vague).not.toContain('6.4');
  });

  it('says a calm day plainly at any Perception', () => {
    expect(describeConditions(calmDay, withPerception(3))).toBe('No wind to speak of.');
    // With none, even a fine day may get a guess about the light, so a guess proves nothing.
    expect(describeConditions(calmDay, withPerception(1))).toMatch(/^No wind to speak of\./);
  });

  it('names the compass for each direction', () => {
    const towards = (dir: number) => describeConditions(steady(dir, 5), withPerception(3));
    expect(towards(Math.PI / 2)).toContain('south');
    expect(towards(-Math.PI / 2)).toContain('north');
    expect(towards(Math.PI)).toContain('west');
  });
});
