import type { Conditions } from '@dgrpg/sim';
import { palette } from './palette.ts';

/**
 * The mood of the sky and light: rain makes it overcast, dusk and night make it dim.
 * Rain is seen by anyone. A player who cannot make out the light (perception 0) sees it as always night:
 * they cannot tell dusk from night from day, and the dark is the safe guess (user, 2026-12-01).
 * Visual only; the sim has already rolled the effects.
 */

/** Perception at which the light level is noticed. */
export const LIGHT_PERCEPTION = 1;

export type Mood = {
  readonly sky: number;
  readonly fog: number;
  /** Multipliers on the sun and the ambient fill, 1 being the clear-day look. */
  readonly sun: number;
  readonly fill: number;
};

/** What a player who notices the light sees on a clear day. */
export const clearMood: Mood = { sky: palette.sky, fog: palette.fog, sun: 1, fill: 1 };

const channel = (colour: number, shift: number) => (colour >> shift) & 0xff;

/** `amount` of the way from `a` to `b`, per colour channel. */
export const mixColour = (a: number, b: number, amount: number): number =>
  [16, 8, 0].reduce(
    (colour, shift) =>
      colour | (Math.round(channel(a, shift) + (channel(b, shift) - channel(a, shift)) * amount) << shift),
    0,
  );

const OVERCAST = 0x8d979d;
const DUSK_GLOW = 0xc79a7b;
const NIGHT = 0x1b2230;
/** How far each level of rain pulls the sky toward grey. */
const OVERCAST_PER_LEVEL = 0.3;

/** Pure, so it can be tested without WebGL. */
export const moodFor = (conditions: Conditions | undefined, perception: number): Mood => {
  if (!conditions) return clearMood;
  const gloom = conditions.rain * OVERCAST_PER_LEVEL;
  const sees = perception >= LIGHT_PERCEPTION;
  const time = sees ? conditions.timeOfDay : 'night';
  const toned = (base: number) => {
    const grey = mixColour(base, OVERCAST, gloom);
    return time === 'dusk'
      ? mixColour(grey, DUSK_GLOW, 0.4)
      : time === 'night'
        ? mixColour(grey, NIGHT, 0.85)
        : grey;
  };
  const sunByTime = time === 'dusk' ? 0.55 : time === 'night' ? 0.2 : 1;
  const fillByTime = time === 'dusk' ? 0.8 : time === 'night' ? 0.5 : 1;
  return {
    sky: toned(palette.sky),
    fog: toned(palette.fog),
    sun: sunByTime * (1 - 0.45 * (gloom / (2 * OVERCAST_PER_LEVEL))),
    fill: fillByTime * (1 - 0.15 * (gloom / (2 * OVERCAST_PER_LEVEL))),
  };
};
