/**
 * What the weather is doing on a hole. Plain data, part of the round state.
 * Generation and wind shaping live in `weather.ts`; the type is here so the roll pipeline can use it.
 */
export type Conditions = {
  /** `dir` is the direction the wind blows towards, in radians on the ground plane (x/z). `speed` is m/s. */
  readonly wind: { readonly dir: number; readonly speed: number };
  readonly rain: 0 | 1 | 2;
  /** Degrees Celsius. */
  readonly temperature: number;
  readonly timeOfDay: 'day' | 'dusk' | 'night';
};

export const calmDay: Conditions = {
  wind: { dir: 0, speed: 0 },
  rain: 0,
  temperature: 15,
  timeOfDay: 'day',
};
