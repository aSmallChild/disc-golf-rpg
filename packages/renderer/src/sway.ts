import type { Conditions } from '@dgrpg/sim';
import type { Group } from 'three';

/**
 * Trees lean and sway in the wind, so a player who notices the wind (Perception 1 and up) can read its
 * strength and direction from the scene. With none, the trees stand still. Visual only: the sim has
 * already rolled the effects, and the lean is small enough that the disc still visibly touches the tree.
 */

/** Perception level at which the trees show the wind. */
export const SWAY_PERCEPTION = 1;
/** Largest lean in radians (about 2 degrees), whatever the wind. */
const MAX_LEAN = 0.035;
const LEAN_PER_MS = 0.004;

export type SwaySpec = {
  /** Mean lean toward the wind, in radians. Zero means still. */
  readonly lean: number;
  /** Ground-plane direction the wind blows towards (unit x, z). */
  readonly direction: readonly [x: number, z: number];
  /** Seconds for one sway. Stronger wind sways quicker. */
  readonly period: number;
};

export const still: SwaySpec = { lean: 0, direction: [1, 0], period: 3 };

/** Pure, so it can be tested without WebGL. */
export const swaySpec = (conditions: Conditions | undefined, perception: number): SwaySpec => {
  if (!conditions || perception < SWAY_PERCEPTION || conditions.wind.speed < 0.5) return still;
  const { dir, speed } = conditions.wind;
  return {
    lean: Math.min(MAX_LEAN, speed * LEAN_PER_MS),
    direction: [Math.cos(dir), Math.sin(dir)],
    period: Math.max(1.2, 3.2 - speed * 0.15),
  };
};

/** Lean in radians at a moment: a steady push with a gust-like rocking on top. `phase` differs per tree. */
export const leanAt = (spec: SwaySpec, seconds: number, phase: number): number =>
  spec.lean * (0.75 + 0.25 * Math.sin((2 * Math.PI * seconds) / spec.period + phase));

export type Sway = {
  readonly set: (spec: SwaySpec) => void;
  readonly step: (seconds: number) => void;
};

/**
 * Leans the given tree groups. The clock and the current spec are the only mutable state, and they
 * stay in this function. Each tree gets its own phase from its position so they do not move in step.
 */
export const createSway = (trees: readonly Group[]): Sway => {
  let spec: SwaySpec = still;
  let time = 0;
  const apply = () => {
    trees.forEach((tree) => {
      const lean = leanAt(spec, time, tree.position.x * 0.7 + tree.position.z * 1.3);
      // Leaning towards +x turns about the z axis the other way.
      tree.rotation.x = lean * spec.direction[1];
      tree.rotation.z = -lean * spec.direction[0];
    });
  };
  return {
    set: (next) => {
      spec = next;
      apply();
    },
    step: (seconds) => {
      if (spec.lean === 0) return;
      time += seconds;
      apply();
    },
  };
};
