import { type Conditions, calmDay } from '@dgrpg/sim';
import { describe, expect, it } from 'vitest';
import { weatherLayerSpec } from './weather.ts';

const windy: Conditions = { ...calmDay, wind: { dir: 0, speed: 6 }, rain: 2 };

describe('weatherLayerSpec', () => {
  it('draws nothing on a calm dry day', () => {
    expect(weatherLayerSpec(calmDay, 2)).toMatchObject({ rainStreaks: 0, windLines: 0 });
  });

  it('shows rain at any perception, more of it when heavy', () => {
    expect(weatherLayerSpec({ ...calmDay, rain: 1 }, 0).rainStreaks).toBe(250);
    expect(weatherLayerSpec(windy, 0).rainStreaks).toBe(500);
  });

  it('shows wind lines only at the top perception level', () => {
    expect(weatherLayerSpec(windy, 1).windLines).toBe(0);
    expect(weatherLayerSpec(windy, 2).windLines).toBeGreaterThan(0);
  });

  it('points rain and wind lines the way the wind blows', () => {
    const spec = weatherLayerSpec({ ...windy, wind: { dir: Math.PI / 2, speed: 4 } }, 2);
    expect(spec.rainDrift[0]).toBeCloseTo(0);
    expect(spec.rainDrift[1]).toBeCloseTo(4);
    expect(spec.windVelocity[1]).toBeGreaterThan(spec.rainDrift[1]);
  });
});
