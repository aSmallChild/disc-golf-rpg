import { describe, expect, it } from 'vitest';
import { fixtureImages, fixtureRaw } from './test-support/fixture.ts';
import { parseCourse } from './validate.ts';

// biome-ignore lint/suspicious/noExplicitAny: tests edit a raw file loosely to break one thing at a time
type Loose = Record<string, any>;

const parse = (change: (raw: Loose) => void) => {
  const raw = fixtureRaw() as Loose;
  change(raw);
  return parseCourse(raw, fixtureImages());
};

describe('weather in course files', () => {
  it('is optional: no weather block means no weather field', () => {
    const result = parse(() => {});
    expect(result.ok && 'weather' in result.course).toBe(false);
    expect(result.ok && result.course.holes.every((hole) => !('weather' in hole))).toBe(true);
  });

  it('reads a course block and a hole block', () => {
    const result = parse((raw) => {
      raw.weather = { windMin: 1, windMax: 5, prevailingDir: 1.5, rainChance: 0.4 };
      raw.holes[0].weather = { windMax: 9, timeOfDay: 'dusk' };
    });
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.course.weather).toEqual({ windMin: 1, windMax: 5, prevailingDir: 1.5, rainChance: 0.4 });
    expect(result.course.holes[0]?.weather).toEqual({ windMax: 9, timeOfDay: 'dusk' });
  });

  it('reports bad weather values by name', () => {
    const result = parse((raw) => {
      raw.weather = { windMin: 8, windMax: 2, rainChance: 3, timeOfDay: 'noon' };
    });
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.errors.join('\n')).toContain('weather.rainChance must be between 0 and 1');
    expect(result.errors.join('\n')).toContain('weather.timeOfDay');
    const order = parse((raw) => {
      raw.weather = { windMin: 8, windMax: 2 };
    });
    expect(!order.ok && order.errors[0]).toContain('windMin must not be more than windMax');
  });
});
