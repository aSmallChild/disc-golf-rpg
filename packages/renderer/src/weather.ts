import { type Hole, holeSize } from '@dgrpg/course-format';
import { type Conditions, createRng, nextFloat, type Rng } from '@dgrpg/sim';
import { BufferAttribute, BufferGeometry, Group, LineBasicMaterial, LineSegments } from 'three';
import { palette } from './palette.ts';

/**
 * Weather visuals (`plans/archive/notes/a4-weather-v1.md`). Rain is always visible: anyone sees it fall.
 * Wind lines only show at the top perception level, because noticing the wind is what Perception is for.
 * Nothing here decides an outcome; the sim already rolled it.
 */

const RAIN_STREAKS_PER_LEVEL = 250;
const WIND_LINES = 28;
/** Rain falls at this speed (m/s) and leans with the wind. */
const RAIN_FALL = 14;
const RAIN_LENGTH = 1.2;
const RAIN_CEILING = 24;
const WIND_HEIGHT_MIN = 1.5;
const WIND_HEIGHT_MAX = 6;
/** A streak travels this much faster than the wind, so slow wind still reads as motion. */
const WIND_VISUAL_SCALE = 1.5;
const WIND_LINE_LENGTH = 0.6;
/** Perception level at which wind lines appear (see `perceptionOf` in the sim). */
export const WIND_LINES_PERCEPTION = 2;

export type WeatherLayerSpec = {
  readonly rainStreaks: number;
  /** Ground-plane lean of falling rain, metres per second. */
  readonly rainDrift: readonly [x: number, z: number];
  readonly windLines: number;
  /** Ground-plane velocity of the wind lines, metres per second. */
  readonly windVelocity: readonly [x: number, z: number];
};

const windComponents = (conditions: Conditions): readonly [number, number] => [
  Math.cos(conditions.wind.dir) * conditions.wind.speed,
  Math.sin(conditions.wind.dir) * conditions.wind.speed,
];

/** What to draw for these conditions at this perception level. Pure, so it can be tested without WebGL. */
export const weatherLayerSpec = (conditions: Conditions, perception: number): WeatherLayerSpec => {
  const [wx, wz] = windComponents(conditions);
  return {
    rainStreaks: conditions.rain * RAIN_STREAKS_PER_LEVEL,
    rainDrift: [wx, wz],
    windLines: perception >= WIND_LINES_PERCEPTION && conditions.wind.speed >= 0.5 ? WIND_LINES : 0,
    windVelocity: [wx * WIND_VISUAL_SCALE, wz * WIND_VISUAL_SCALE],
  };
};

type Streaks = {
  readonly lines: LineSegments;
  readonly step: (seconds: number) => void;
};

/**
 * A pool of short line segments that move with a velocity and wrap round a box.
 * The mutable position buffer stays inside this function.
 */
const createStreaks = (
  count: number,
  box: { readonly width: number; readonly depth: number; readonly low: number; readonly high: number },
  velocity: readonly [x: number, y: number, z: number],
  length: number,
  colour: number,
  opacity: number,
  seed: number,
): Streaks => {
  const heads = new Float32Array(count * 3);
  const positions = new Float32Array(count * 6);
  const randoms = (rng: Rng): readonly [x: number, y: number, z: number, rng: Rng] => {
    const [a, r1] = nextFloat(rng);
    const [b, r2] = nextFloat(r1);
    const [c, r3] = nextFloat(r2);
    return [a * box.width, box.low + b * (box.high - box.low), c * box.depth, r3];
  };
  Array.from({ length: count }).reduce<Rng>((rng, _, index) => {
    const [x, y, z, next] = randoms(rng);
    heads.set([x, y, z], index * 3);
    return next;
  }, createRng(seed));

  const speed = Math.hypot(...velocity) || 1;
  const tail = velocity.map((component) => (-component / speed) * length) as [number, number, number];

  const write = () => {
    for (let i = 0; i < count; i += 1) {
      const x = heads[i * 3] ?? 0;
      const y = heads[i * 3 + 1] ?? 0;
      const z = heads[i * 3 + 2] ?? 0;
      positions.set([x, y, z, x + tail[0], y + tail[1], z + tail[2]], i * 6);
    }
  };
  write();

  const geometry = new BufferGeometry();
  const attribute = new BufferAttribute(positions, 3);
  geometry.setAttribute('position', attribute);
  const lines = new LineSegments(
    geometry,
    new LineBasicMaterial({ color: colour, transparent: true, opacity }),
  );
  // The box moves every frame, so the default bounding sphere would cull it wrongly.
  lines.frustumCulled = false;

  const wrap = (value: number, size: number): number => ((value % size) + size) % size;
  return {
    lines,
    step: (seconds) => {
      for (let i = 0; i < count; i += 1) {
        heads[i * 3] = wrap((heads[i * 3] ?? 0) + velocity[0] * seconds, box.width);
        const y = (heads[i * 3 + 1] ?? 0) + velocity[1] * seconds;
        heads[i * 3 + 1] = y < box.low ? box.high : y > box.high ? box.low : y;
        heads[i * 3 + 2] = wrap((heads[i * 3 + 2] ?? 0) + velocity[2] * seconds, box.depth);
      }
      write();
      attribute.needsUpdate = true;
    },
  };
};

export type WeatherLayer = {
  readonly group: Group;
  readonly step: (seconds: number) => void;
};

/** Rain streaks and wind lines over the hole. Add `group` to the scene; geometry is freed with the scene. */
export const createWeatherLayer = (hole: Hole, conditions: Conditions, perception: number): WeatherLayer => {
  const spec = weatherLayerSpec(conditions, perception);
  const [width, depth] = holeSize(hole);
  const group = new Group();
  group.name = 'weather';

  const rain =
    spec.rainStreaks > 0
      ? createStreaks(
          spec.rainStreaks,
          { width, depth, low: 0, high: RAIN_CEILING },
          [spec.rainDrift[0], -RAIN_FALL, spec.rainDrift[1]],
          RAIN_LENGTH,
          palette.rain,
          0.55,
          0x7a1,
        )
      : undefined;
  const wind =
    spec.windLines > 0
      ? createStreaks(
          spec.windLines,
          { width, depth, low: WIND_HEIGHT_MIN, high: WIND_HEIGHT_MAX },
          [spec.windVelocity[0], 0, spec.windVelocity[1]],
          WIND_LINE_LENGTH + conditions.wind.speed * 0.15,
          palette.windLine,
          0.7,
          0x31d,
        )
      : undefined;
  [rain, wind].forEach((streaks) => {
    if (streaks) group.add(streaks.lines);
  });

  return {
    group,
    step: (seconds) => {
      rain?.step(seconds);
      wind?.step(seconds);
    },
  };
};
