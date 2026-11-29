/** FIXTURE for path A's `Conditions`, `conditionsFor`, `describeConditions` (`a4-weather-v1.md`). */
import type { Course } from '@dgrpg/course-format';
import type { Character } from '@dgrpg/sim';

export type Conditions = {
  readonly windKph: number;
  readonly rain: boolean;
};

/** Deterministic from the inputs, no randomness source needed for a fixture. */
export const conditionsFor = (course: Course, holeIndex: number, seed: number): Conditions => {
  const mix = (Math.imul(seed ^ (holeIndex + 1), 2654435761) >>> 0) % 100;
  return { windKph: Math.floor(mix / 10) * 3, rain: mix > 85 && course.holes.length > 0 };
};

/** Vague at low Read, exact at high Read (`ideas/weather.md`). */
export const describeConditions = (conditions: Conditions, character: Character): string => {
  const rain = conditions.rain ? ', rain' : '';
  if (character.attributes.read >= 4) return `Wind ${conditions.windKph} km/h${rain}`;
  const word = conditions.windKph < 6 ? 'Calm' : conditions.windKph < 18 ? 'Breezy' : 'Windy';
  return `${word}${rain}`;
};
