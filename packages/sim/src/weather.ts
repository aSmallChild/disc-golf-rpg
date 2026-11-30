import type { Course, Hole, Vec2, WeatherSpec } from '@dgrpg/course-format';
import { elevationAt } from '@dgrpg/course-format';
import { type Perception, perceptionOf } from './attributes.ts';
import type { Character } from './character.ts';
import { type Conditions, calmDay, type TimeOfDay } from './conditions.ts';
import { heldDisc, stabilityOf } from './discs.ts';
import { clamp, length2, normalize2, rightOf, sub2 } from './geometry.ts';
import { type Modifier, type ModifierSource, modifier } from './modifiers.ts';
import { hasPrep, type PrepId, perceptionWith } from './prep.ts';
import { createRng, nextInt, nextRange, type Rng } from './rng.ts';
import { discTuning, weatherTuning as tune } from './tuning.ts';

/**
 * Weather v1 (`ideas/weather.md`). Everything here is pure and seeded. Effect sizes are *(suggestion)*
 * and live in `tuning.ts`.
 */

/** The weather gets its own stream, so generating it never touches the throw RNG. */
const weatherSeed = (seed: number, holeIndex: number): number =>
  (Math.imul(seed >>> 0, 2654435761) ^ Math.imul(holeIndex + 1, 40503) ^ 0x5ea7) >>> 0;

/** Gust levels, each held for at least `minGustThrows` throws. */
const gustSequence = (rng: Rng): readonly [gusts: readonly number[], rng: Rng] => {
  const step = (gusts: readonly number[], current: Rng): readonly [gusts: readonly number[], rng: Rng] => {
    if (gusts.length >= tune.gustSequenceLength) return [gusts.slice(0, tune.gustSequenceLength), current];
    const [level, r1] = nextRange(current, tune.gustMin, tune.gustMax);
    const [extra, r2] = nextInt(r1, 0, tune.extraGustThrows);
    const hold = tune.minGustThrows + extra;
    return step([...gusts, ...Array.from({ length: hold }, () => Math.round(level * 100) / 100)], r2);
  };
  return step([], rng);
};

/**
 * The weather for one hole of a course. A hole's `weather` fields override the course's.
 * No weather spec at all means a calm day.
 */
export const conditionsFor = (course: Course, holeIndex: number, seed: number): Conditions => {
  const spec: WeatherSpec | undefined = {
    ...course.weather,
    ...course.holes[holeIndex]?.weather,
  };
  if (Object.keys(spec).length === 0) return calmDay;

  const r0 = createRng(weatherSeed(seed, holeIndex));
  const windMin = spec.windMin ?? 0;
  const windMax = Math.max(windMin, spec.windMax ?? windMin);
  const [speed, r1] = nextRange(r0, windMin, windMax);
  const [jitter, r2] = nextRange(r1, -tune.directionJitter, tune.directionJitter);
  const [rainRoll, r3] = nextRange(r2, 0, 1);
  const [heavyRoll, r4] = nextRange(r3, 0, 1);
  const tMin = spec.temperatureMin ?? calmDay.temperature;
  const tMax = Math.max(tMin, spec.temperatureMax ?? tMin);
  const [temperature, r5] = nextRange(r4, tMin, tMax);
  const [gusts] = gustSequence(r5);
  const rain = rainRoll < (spec.rainChance ?? 0) ? (heavyRoll < tune.heavyRainShare ? 2 : 1) : 0;
  return {
    wind: {
      dir: (spec.prevailingDir ?? 0) + jitter,
      speed: Math.round(speed * 10) / 10,
    },
    rain,
    temperature: Math.round(temperature),
    timeOfDay: spec.timeOfDay ?? 'day',
    gusts,
  };
};

const meanElevation = (hole: Hole): number => {
  const { values } = hole.elevation;
  return values.length === 0 ? 0 : values.reduce((sum, value) => sum + value, 0) / values.length;
};

const windVector = (dir: number): Vec2 => [Math.cos(dir), Math.sin(dir)];

/**
 * Wind where a disc is thrown from: the hole's wind, gusting with the throw number, stronger on
 * hilltops and weaker behind trees that stand upwind.
 */
export const windAt = (
  conditions: Conditions,
  hole: Hole,
  point: Vec2,
  throwIndex = 0,
): { readonly dir: number; readonly speed: number } => {
  const { gusts } = conditions;
  const gust = gusts && gusts.length > 0 ? (gusts[Math.max(0, throwIndex) % gusts.length] ?? 1) : 1;
  const hill =
    1 + clamp((elevationAt(hole, point) - meanElevation(hole)) * tune.hillGainPerMetre, 0, tune.hillGainCap);
  const upwind = normalize2([-Math.cos(conditions.wind.dir), -Math.sin(conditions.wind.dir)]);
  const sheltering = hole.trees.filter((tree) => {
    const offset = sub2(tree.position, point);
    const distance = length2(offset);
    if (distance > tune.shelterRadius || distance < 0.5) return false;
    const toward = normalize2(offset);
    return toward[0] * upwind[0] + toward[1] * upwind[1] > 0.5;
  }).length;
  const shelter = Math.max(tune.shelterFloor, 1 - tune.shelterPerTree * sheltering);
  return { dir: conditions.wind.dir, speed: conditions.wind.speed * gust * hill * shelter };
};

const rainWords = ['Dry', 'Rain', 'Heavy rain'] as const;

/**
 * Weather as modifier source. Release rolls get head, tail and cross wind, rain on the grip, and bad light;
 * putts get rain and light; roll-out is shortened by rain. Wind needs the hole, the lie and the throw direction.
 */
/**
 * The part of the weather that needs the hole, the lie and the throw direction: head, tail and cross wind.
 * Public so the engine can wrap it as per-throw effects (`engine/weather-effects.ts`).
 */
export const windModifiers: ModifierSource = (ctx) => {
  const { conditions, hole, throwIndex } = ctx.env;
  if (!conditions) return [];
  const mods: Modifier[] = [];
  // What the player can make of the weather decides how the breakdown names it, never the numbers.
  const perception = perceptionWith(ctx.player, ctx.env.prep);

  if (ctx.roll === 'release' && hole && ctx.lie && ctx.direction) {
    const wind = windAt(conditions, hole, ctx.lie, throwIndex ?? 0);
    const vector = windVector(wind.dir);
    const along = wind.speed * (vector[0] * ctx.direction[0] + vector[1] * ctx.direction[1]);
    const right = rightOf(ctx.direction);
    const across = Math.abs(wind.speed * (vector[0] * right[0] + vector[1] * right[1]));
    const speed = (value: number) => `${Math.abs(value).toFixed(1)} m/s`;
    const windName = (kind: string, value: number) =>
      perception === 0
        ? "Wind (you can't tell which way)"
        : perception === 1
          ? kind
          : `${kind} ${speed(value)}`;
    if (along <= -tune.windMention) {
      const head = -along;
      mods.push(
        modifier(
          'release',
          'chance',
          'weather:wind',
          windName('Headwind', head),
          -Math.round(head * tune.headwindChance),
        ),
        modifier(
          'release',
          'distance',
          'weather:wind',
          `Headwind ${speed(head)} (shorter range)`,
          -head * tune.headwindRange,
        ),
      );
      // The disc in hand copes with it or does not: an overstable one holds its line, an understable one turns over.
      const held = heldDisc(ctx.player, ctx.env.disc);
      const stability = held ? stabilityOf(held.flight) : 0;
      const holds = Math.round(stability * head * discTuning.stabilityPerHeadwind);
      if (held && holds !== 0) {
        mods.push(
          modifier(
            'release',
            'chance',
            'disc:stability',
            `${held.model.name} in the headwind (${stability > 0 ? 'holds its line' : 'turns over'})`,
            holds,
          ),
        );
      }
    } else if (along >= tune.windMention) {
      mods.push(
        modifier(
          'release',
          'distance',
          'weather:wind',
          `Tailwind ${speed(along)} (longer range)`,
          along * tune.tailwindRange,
        ),
      );
    }
    if (across >= tune.windMention) {
      mods.push(
        modifier(
          'release',
          'chance',
          'weather:wind',
          windName('Crosswind', across),
          -Math.round(across * tune.crosswindChance),
        ),
        modifier(
          'release',
          'scatter',
          'weather:wind',
          `Crosswind ${speed(across)} (wider spread)`,
          across * tune.crosswindScatter,
        ),
      );
    }
    // A wind read picks a line that fights the wind: part of what it costs comes back, as its own line.
    if (hasPrep(ctx.env.prep, 'wind-read')) {
      const lostChance = -mods.reduce((sum, m) => (m.kind === 'chance' ? sum + m.value : sum), 0);
      const extraScatter = mods.reduce((sum, m) => (m.kind === 'scatter' ? sum + m.value : sum), 0);
      const label = 'Wind read (line adjusted for the wind)';
      const chanceBack = Math.round(Math.max(0, lostChance) * tune.windReadShare);
      const scatterBack = Math.round(Math.max(0, extraScatter) * tune.windReadShare);
      if (chanceBack > 0) mods.push(modifier('release', 'chance', 'weather:wind-read', label, chanceBack));
      if (scatterBack > 0)
        mods.push(modifier('release', 'scatter', 'weather:wind-read', label, -scatterBack));
    }
  }

  return mods;
};

/** Weather as modifier source: wind, rain on the grip, wet ground and bad light. */
export const weatherSource: ModifierSource = (ctx) => {
  const { conditions } = ctx.env;
  if (!conditions) return [];
  const mods: Modifier[] = [...windModifiers(ctx)];
  const perception = perceptionWith(ctx.player, ctx.env.prep);

  if (conditions.rain > 0) {
    // A player who can't perceive the weather can't name the rain either, but the grip still suffers.
    const word = perception === 0 ? 'Maybe rain' : perception === 1 ? 'Rain' : rainWords[conditions.rain];
    const named = (effect: string) => (perception === 0 ? `${word} (you can't tell)` : `${word} (${effect})`);
    if (ctx.roll === 'release') {
      mods.push(
        modifier(
          'release',
          'chance',
          'weather:rain',
          named('slippery grip'),
          -tune.rainRelease * conditions.rain,
        ),
      );
    }
    if (ctx.roll === 'putt') {
      mods.push(
        modifier('putt', 'chance', 'weather:rain', named('slippery grip'), -tune.rainPutt * conditions.rain),
      );
    }
    if (ctx.roll === 'roll') {
      mods.push(
        modifier(
          'roll',
          'distance',
          'weather:rain',
          named('wet ground, shorter roll'),
          tune.rainRollOut * conditions.rain,
        ),
      );
    }
  }

  if (conditions.timeOfDay !== 'day') {
    const night = conditions.timeOfDay === 'night';
    const label =
      perception === 0 ? "Light (you can't tell)" : night ? 'Night (can barely see)' : 'Dusk (poor light)';
    if (ctx.roll === 'release') {
      mods.push(
        modifier(
          'release',
          'chance',
          'weather:light',
          label,
          -(night ? tune.nightRelease : tune.duskRelease),
        ),
      );
    }
    if (ctx.roll === 'putt') {
      mods.push(
        modifier('putt', 'chance', 'weather:light', label, -(night ? tune.nightPutt : tune.duskPutt)),
      );
    }
  }
  return mods;
};

/**
 * The sideways bow a wind read puts in the line, as a fraction of the throw (+ = right of the throw).
 * The wind pushes the disc across the line, so the throw is released bowed into it. Visual and
 * choreography only: the chance and spread effect is already in `windModifiers`.
 */
export const windReadFade = (
  conditions: Conditions | undefined,
  hole: Hole | undefined,
  lie: Vec2,
  target: Vec2,
  throwIndex: number | undefined,
  done: readonly PrepId[] | undefined,
): number => {
  if (!conditions || !hole || !hasPrep(done, 'wind-read')) return 0;
  const direction = normalize2(sub2(target, lie));
  const wind = windAt(conditions, hole, lie, throwIndex ?? 0);
  const vector = windVector(wind.dir);
  const right = rightOf(direction);
  const across = wind.speed * (vector[0] * right[0] + vector[1] * right[1]);
  return clamp(-across * tune.windReadBow, -tune.windReadBowCap, tune.windReadBowCap) || 0;
};

/** Compass words with -z as north and +x as east (the tee sits at the south end of the test hole). */
const compass = (dir: number): string => {
  const names = [
    'east',
    'south-east',
    'south',
    'south-west',
    'west',
    'north-west',
    'north',
    'north-east',
  ] as const;
  const turn = ((dir % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI);
  return names[Math.round(turn / (Math.PI / 4)) % 8] ?? 'east';
};

const breezeWord = (speed: number): string =>
  speed < 1
    ? 'No wind to speak of'
    : speed < 4
      ? 'A light breeze'
      : speed < 8
        ? 'Properly windy'
        : 'Howling wind';

const lightWords: Record<TimeOfDay, string> = { day: '', dusk: 'Light is fading.', night: 'It is dark.' };

/** Same idea as the rain line: with no perception, dusk and night are only guessed at, and day sometimes is too. */
const unsureAboutLight = [
  'The light might be going. Or it is your eyes.',
  'It is either getting dark or you need a nap.',
] as const;

/** What a player with no perception makes of the sky. Dry or wet, it sounds the same. */
const unsureAboutRain = [
  'It might be raining, but you are not sure.',
  'Something is landing on you. Rain, or you. Hard to say.',
  'The air feels damp-ish. Or that is you. Moving on.',
] as const;

const unsureLight = (conditions: Conditions): string => {
  const pick = Math.abs(Math.round(conditions.temperature * 3 + conditions.wind.speed * 11));
  return conditions.timeOfDay !== 'day' || pick % 5 === 0
    ? (unsureAboutLight[pick % unsureAboutLight.length] ?? '')
    : '';
};

/**
 * Rain follows perception (`ideas/weather.md`). With none, a wet hole always gets an "are we sure?"
 * line, and a dry one sometimes does too, so the line proves nothing. The pick comes from the
 * conditions themselves, so it is the same every time and needs no random numbers.
 */
const rainLine = (conditions: Conditions, level: Perception): string => {
  if (level === 0) {
    const pick = Math.abs(
      Math.round(conditions.temperature * 7 + conditions.wind.speed * 13 + conditions.rain * 5),
    );
    const wet = conditions.rain > 0;
    return wet || pick % 4 === 0 ? (unsureAboutRain[pick % unsureAboutRain.length] ?? '') : '';
  }
  if (conditions.rain === 0) return '';
  return level === 1 ? 'It is wet out.' : conditions.rain === 2 ? 'It is pouring.' : 'It is raining.';
};

/**
 * The weather line shown at a hole start. Low perception gets vague words, a middling one the wind direction,
 * a high one the numbers (`ideas/weather.md`).
 */
export const describeConditions = (conditions: Conditions, character: Character): string =>
  describeConditionsAt(conditions, perceptionOf(character));

/** The same line for a perception level, for screens that only have the `Player`. */
export const describeConditionsAt = (conditions: Conditions, level: Perception): string => {
  const { speed, dir } = conditions.wind;
  const rain = rainLine(conditions, level);
  const light = level === 0 ? unsureLight(conditions) : lightWords[conditions.timeOfDay];
  const wind =
    level === 0
      ? `${breezeWord(speed)}.`
      : level === 1
        ? speed < 1
          ? 'No wind to speak of.'
          : `${breezeWord(speed)}, blowing towards the ${compass(dir)}.`
        : `Wind ${speed.toFixed(1)} m/s towards the ${compass(dir)}, ${conditions.temperature}°C.`;
  return [wind, rain, light].filter((part) => part !== '').join(' ');
};
