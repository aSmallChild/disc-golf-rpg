/**
 * What the weather is doing on a hole. Plain data, part of the round state.
 * Generation and wind shaping live in `weather.ts`; the type is here so the roll pipeline can use it.
 */
export type TimeOfDay = 'day' | 'dusk' | 'night';

export type Conditions = {
  /** `dir` is the direction the wind blows towards, in radians on the ground plane (x/z). `speed` is m/s. */
  readonly wind: { readonly dir: number; readonly speed: number };
  readonly rain: 0 | 1 | 2;
  /** Degrees Celsius. */
  readonly temperature: number;
  readonly timeOfDay: TimeOfDay;
  /** Wind strength multipliers by throw number, each held for a few throws. Missing means steady wind. */
  readonly gusts?: readonly number[];
};

/** Fine weather with no wind: the default for every hole that has no weather of its own. */
export const calmDay: Conditions = {
  wind: { dir: 0, speed: 0 },
  rain: 0,
  temperature: 15,
  timeOfDay: 'day',
};

/**
 * When a modifier applies. Every field that is present must hold. Plain data, so gear and
 * weather rules stay serialisable and the UI can describe them.
 */
export type ConditionTest = {
  readonly minRain?: 0 | 1 | 2;
  readonly maxRain?: 0 | 1 | 2;
  readonly timeOfDay?: readonly TimeOfDay[];
  readonly minTemperature?: number;
  readonly maxTemperature?: number;
  readonly minWind?: number;
};

/** No conditions means a calm day, so previews without a round still work. */
export const conditionHolds = (test: ConditionTest | undefined, conditions: Conditions = calmDay): boolean =>
  test === undefined ||
  ((test.minRain === undefined || conditions.rain >= test.minRain) &&
    (test.maxRain === undefined || conditions.rain <= test.maxRain) &&
    (test.timeOfDay === undefined || test.timeOfDay.includes(conditions.timeOfDay)) &&
    (test.minTemperature === undefined || conditions.temperature >= test.minTemperature) &&
    (test.maxTemperature === undefined || conditions.temperature <= test.maxTemperature) &&
    (test.minWind === undefined || conditions.wind.speed >= test.minWind));

/** Short words for tooltips, e.g. "in rain" or "at dusk or night". */
export const describeTest = (test: ConditionTest): string => {
  const parts = [
    test.minRain !== undefined && test.minRain > 0 ? 'in rain' : undefined,
    test.maxRain === 0 && test.timeOfDay?.length === 1 && test.timeOfDay[0] === 'day' ? 'in sun' : undefined,
    test.maxRain === 0 && !(test.timeOfDay?.length === 1 && test.timeOfDay[0] === 'day')
      ? 'when dry'
      : undefined,
    test.timeOfDay && !(test.maxRain === 0 && test.timeOfDay.length === 1 && test.timeOfDay[0] === 'day')
      ? `at ${test.timeOfDay.join(' or ')}`
      : undefined,
    test.minTemperature !== undefined ? `when hot (${test.minTemperature}°C or more)` : undefined,
    test.maxTemperature !== undefined ? `when cold (${test.maxTemperature}°C or less)` : undefined,
    test.minWind !== undefined ? `in wind (${test.minWind} m/s or more)` : undefined,
  ];
  return parts.filter((part): part is string => part !== undefined).join(', ');
};
