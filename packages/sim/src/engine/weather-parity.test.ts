import type { Vec2 } from '@dgrpg/course-format';
import { describe, expect, it } from 'vitest';
import type { Perception } from '../attributes.ts';
import type { Conditions } from '../conditions.ts';
import { type Modifier, type RollContext, type RollKind, scaledBy, totalOf } from '../modifiers.ts';
import { beginner } from '../player.ts';
import { flatHole } from '../test-hole.ts';
import { weatherSource } from '../weather.ts';
import { conditionTags } from './adapter.ts';
import { resolveStat, situationOf } from './resolve.ts';
import { rollNames, statKinds, tagTable } from './vocabulary.ts';
import { weatherEffects } from './weather-effects.ts';

/** Weather as effects must give the same numbers and the same breakdown lines as `weatherSource`. */

const hole = flatHole();
const perceptions: readonly Perception[] = [0, 1, 2];
const directions: readonly Vec2[] = [
  [0, -1],
  [0, 1],
  [1, 0],
  [0.6, -0.8],
];

const weathers: readonly Conditions[] = [0, 1, 2].flatMap((rain) =>
  (['day', 'dusk', 'night'] as const).flatMap((timeOfDay) =>
    [0, 3, 9].flatMap((speed) =>
      [0, Math.PI / 2, 2.2].map(
        (dir): Conditions => ({
          wind: { dir, speed },
          rain: rain as 0 | 1 | 2,
          temperature: 15,
          timeOfDay,
        }),
      ),
    ),
  ),
);

const contextFor = (
  roll: RollKind,
  conditions: Conditions,
  perception: Perception,
  direction: Vec2,
): RollContext => ({
  roll,
  player: { ...beginner, perception },
  env: { hole, conditions, throwIndex: 2 },
  lie: hole.tee,
  direction,
});

const oldNumber = (mods: readonly Modifier[], kind: 'chance' | 'distance' | 'scatter') =>
  kind === 'chance'
    ? 50 + mods.filter((m) => m.kind === 'chance').reduce((sum, m) => sum + m.value, 0)
    : scaledBy(100, totalOf(mods, kind));

describe('weather effects match weatherSource', () => {
  it('gives the same numbers and the same breakdown lines for every roll, weather and perception', () => {
    const problems = weathers.flatMap((conditions) =>
      perceptions.flatMap((perception) =>
        directions.flatMap((direction) =>
          rollNames.flatMap((roll) => {
            const ctx = contextFor(roll, conditions, perception, direction);
            const old = weatherSource(ctx).filter((m) => m.roll === roll);
            const effects = weatherEffects(ctx);
            const situation = situationOf(conditionTags(conditions), tagTable);
            return statKinds.flatMap((kind) => {
              const base = kind === 'chance' ? 50 : 100;
              const result = resolveStat(effects, situation, `${kind}/${roll}`, base, tagTable);
              const before = old.filter((m) => m.kind === kind);
              const where = `${kind}/${roll} p${perception} ${JSON.stringify(conditions)} ${direction}`;
              const numberDiffers = Math.abs(result.value - oldNumber(before, kind)) > 1e-9;
              const labelsNow = result.applied.map((a) => a.effect.label).sort();
              const labelsBefore = before.map((m) => m.label).sort();
              return [
                ...(numberDiffers ? [`${where}: value ${result.value} vs ${oldNumber(before, kind)}`] : []),
                ...(JSON.stringify(labelsNow) !== JSON.stringify(labelsBefore)
                  ? [`${where}: labels ${labelsNow} vs ${labelsBefore}`]
                  : []),
              ];
            });
          }),
        ),
      ),
    );
    expect(problems).toEqual([]);
  });

  it('actually exercises weather: some combination changes a number', () => {
    const stormy = contextFor(
      'release',
      { wind: { dir: Math.PI / 2, speed: 9 }, rain: 2, temperature: 15, timeOfDay: 'night' },
      2,
      [0, -1],
    );
    const result = resolveStat(
      weatherEffects(stormy),
      situationOf(
        conditionTags(
          stormy.env.conditions ?? { wind: { dir: 0, speed: 0 }, rain: 0, temperature: 15, timeOfDay: 'day' },
        ),
        tagTable,
      ),
      'chance/release',
      50,
      tagTable,
    );
    expect(result.value).toBeLessThan(40);
    expect(result.applied.length).toBeGreaterThanOrEqual(3);
  });
});
