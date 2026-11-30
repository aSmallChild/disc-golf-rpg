import type { Conditions, ConditionTest } from '../conditions.ts';
import type { Modifier } from '../modifiers.ts';
import type { Effect, SourceType, TagMatch } from './effect.ts';
import type { Tag } from './tags.ts';

/**
 * Bridge from today's content to the engine, so the engine can be checked against the old
 * pipeline before any content moves. Delete once skills, gear and weather author `Effect`s directly.
 */

/**
 * Numbers become buckets: items say "25 degrees or more" today, the engine says `weather/hot`.
 * One place owns the thresholds. *(suggestion)* values, taken from the only item that uses them.
 */
export const HOT_FROM_CELSIUS = 25;
export const COLD_UNTIL_CELSIUS = 5;
export const STRONG_WIND_FROM = 6;

/** The pre-shot actions done this throw, as tags. */
export const prepTags = (done: readonly string[] = []): readonly Tag[] => done.map((id) => `prep/${id}`);

/** The tags the weather puts in a situation. */
export const conditionTags = (conditions: Conditions): readonly Tag[] => [
  `time/${conditions.timeOfDay}`,
  conditions.rain === 0 ? 'weather/dry' : conditions.rain === 1 ? 'weather/rain/light' : 'weather/rain/heavy',
  ...(conditions.rain === 0 && conditions.timeOfDay === 'day' ? ['weather/sun'] : []),
  ...(conditions.temperature >= HOT_FROM_CELSIUS ? ['weather/hot'] : []),
  ...(conditions.temperature <= COLD_UNTIL_CELSIUS ? ['weather/cold'] : []),
  ...(conditions.wind.speed >= STRONG_WIND_FROM ? ['weather/wind/strong'] : []),
];

/** Throws for a threshold that has no bucket: add the bucket tag instead of inventing a number. */
export const matchFromTest = (test: ConditionTest | undefined): TagMatch => {
  if (!test) return {};
  if (test.minTemperature !== undefined && test.minTemperature !== HOT_FROM_CELSIUS)
    throw new Error(`No weather/hot bucket for ${test.minTemperature} degrees`);
  if (test.maxTemperature !== undefined && test.maxTemperature !== COLD_UNTIL_CELSIUS)
    throw new Error(`No weather/cold bucket for ${test.maxTemperature} degrees`);
  if (test.minWind !== undefined && test.minWind !== STRONG_WIND_FROM)
    throw new Error(`No weather/wind/strong bucket for ${test.minWind} m/s`);
  if (test.minRain === 2 && test.maxRain === 1) throw new Error('Rain range 2..1 is empty');
  const all: Tag[] = [
    ...(test.minRain === undefined || test.minRain === 0
      ? []
      : [test.minRain === 1 ? 'weather/rain' : 'weather/rain/heavy']),
    ...(test.minTemperature !== undefined ? ['weather/hot'] : []),
    ...(test.maxTemperature !== undefined ? ['weather/cold'] : []),
    ...(test.minWind !== undefined ? ['weather/wind/strong'] : []),
  ];
  const none: Tag[] = [
    ...(test.maxRain === 0 ? ['weather/rain'] : []),
    ...(test.maxRain === 1 ? ['weather/rain/heavy'] : []),
  ];
  const any = test.timeOfDay?.map((time) => `time/${time}`) ?? [];
  return {
    ...(all.length > 0 ? { all } : {}),
    ...(any.length > 0 ? { any } : {}),
    ...(none.length > 0 ? { none } : {}),
  };
};

/** A pre-shot action a rule needs becomes a `prep/<id>` tag the situation must have. */
const withPrep = (match: TagMatch, requires: string | undefined): TagMatch =>
  requires === undefined ? match : { ...match, all: [...(match.all ?? []), `prep/${requires}`] };

const sourceTypes: Readonly<Record<string, SourceType>> = {
  attribute: 'attribute',
  skill: 'skill',
  gear: 'gear',
  weather: 'weather',
};

/** `skill:driving` becomes a skill source. Anything else is a bug in the content, so it throws. */
const sourceOf = (source: string): { readonly type: SourceType; readonly id: string } => {
  const [prefix = '', ...rest] = source.split(':');
  const type = sourceTypes[prefix];
  if (!type) throw new Error(`Unknown modifier source "${source}"`);
  return { type, id: rest.join(':') };
};

/** A `Modifier` as an `Effect`: chance adds points, distance and scatter scale by percent. */
export const effectFromModifier = (modifier: Modifier, index: number): Effect => {
  const stat = `${modifier.kind}/${modifier.roll}`;
  return {
    id: `${modifier.source}#${index}`,
    source: sourceOf(modifier.source),
    hook: 'modify',
    when: withPrep(matchFromTest(modifier.when), modifier.requires),
    change:
      modifier.kind === 'chance'
        ? { type: 'add', stat, value: modifier.value }
        : { type: 'scale', stat, percent: modifier.value },
    label: modifier.label,
  };
};

export const effectsFromModifiers = (modifiers: readonly Modifier[]): readonly Effect[] =>
  modifiers.map(effectFromModifier);
