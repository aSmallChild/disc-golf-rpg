import { type Conditions, calmDay } from '@dgrpg/sim';
import { describe, expect, it } from 'vitest';
import { clearMood, mixColour, moodFor } from './mood.ts';
import { leanAt, still, swaySpec } from './sway.ts';

const windy = (speed: number, perception = 2) =>
  swaySpec({ ...calmDay, wind: { dir: 0, speed } }, perception);

describe('moodFor', () => {
  it('is the clear-day look on a calm day', () => {
    expect(moodFor(calmDay, 2)).toEqual(clearMood);
    expect(moodFor(undefined, 2)).toEqual(clearMood);
  });

  it('greys and dims with rain, more when heavy', () => {
    const rain = (level: 1 | 2) => moodFor({ ...calmDay, rain: level }, 1);
    expect(rain(1).sky).not.toBe(clearMood.sky);
    expect(rain(2).sun).toBeLessThan(rain(1).sun);
    expect(rain(1).sun).toBeLessThan(1);
  });

  it('dims at dusk and more at night for a player who notices the light', () => {
    const at = (timeOfDay: Conditions['timeOfDay'], perception: number) =>
      moodFor({ ...calmDay, timeOfDay }, perception);
    expect(at('night', 1).sun).toBeLessThan(at('dusk', 1).sun);
    expect(at('dusk', 1).sun).toBeLessThan(1);
    expect(at('day', 1)).toEqual(clearMood);
  });

  it('is always night for a player with no perception, whatever the hour', () => {
    const at = (timeOfDay: Conditions['timeOfDay']) => moodFor({ ...calmDay, timeOfDay }, 0);
    expect(at('day')).toEqual(at('night'));
    expect(at('day').sun).toBeLessThan(moodFor(calmDay, 1).sun);
  });

  it('mixes colours channel by channel', () => {
    expect(mixColour(0x000000, 0xffffff, 0.5)).toBe(0x808080);
    expect(mixColour(0x102030, 0x102030, 0.7)).toBe(0x102030);
    expect(mixColour(0xff0000, 0x0000ff, 1)).toBe(0x0000ff);
  });
});

describe('swaySpec and leanAt', () => {
  it('stands still in calm air, and for a player who cannot tell there is wind', () => {
    expect(swaySpec(calmDay, 2)).toEqual(still);
    expect(windy(8, 0)).toEqual(still);
    expect(swaySpec(undefined, 2)).toEqual(still);
  });

  it('leans harder and rocks faster in stronger wind, up to a cap', () => {
    expect(windy(6).lean).toBeGreaterThan(windy(2).lean);
    expect(windy(6).period).toBeLessThan(windy(2).period);
    expect(windy(60).lean).toBeLessThanOrEqual(0.035);
    expect(windy(6, 1).lean).toBe(windy(6, 2).lean);
  });

  it('leans toward where the wind blows and never reverses', () => {
    const spec = swaySpec({ ...calmDay, wind: { dir: Math.PI / 2, speed: 6 } }, 2);
    expect(spec.direction[1]).toBeCloseTo(1);
    const leans = Array.from({ length: 40 }, (_, step) => leanAt(spec, step * 0.1, 1.3));
    expect(Math.min(...leans)).toBeGreaterThan(0);
    expect(Math.max(...leans)).toBeLessThanOrEqual(spec.lean + 1e-9);
    expect(new Set(leans.map((lean) => lean.toFixed(5))).size).toBeGreaterThan(5);
  });

  it('gives different trees different phases so they do not move in step', () => {
    const spec = windy(6);
    expect(leanAt(spec, 1, 0)).not.toBeCloseTo(leanAt(spec, 1, 2));
  });
});
