import type { Tag } from './tags.ts';

/**
 * The one shape for "something changes what the player does": a skill, a piece of gear,
 * the weather, the ground, a state like tilt. All of them compile to `Effect` values.
 */

/** Which tags must (all), may (any) or must not (none) be in the situation. Missing parts are not checked. */
export type TagMatch = {
  readonly all?: readonly Tag[];
  readonly any?: readonly Tag[];
  readonly none?: readonly Tag[];
};

export type SourceType = 'attribute' | 'skill' | 'gear' | 'ground' | 'weather' | 'state';

export type Source = { readonly type: SourceType; readonly id: string };

/**
 * The moments an effect can act. A short closed list on purpose: it is the engine's API.
 * - `available`: building the action menu (unlocks).
 * - `modify`: any number that is about to be used (chance, distance, scatter, AP cost).
 * - `after`: once the outcome is known (state changes such as tilt).
 */
export type HookName = 'available' | 'modify' | 'after';

/** What an `after` effect asks the reducer to do. Effects never mutate or roll dice. */
export type StateChange = { readonly type: string; readonly [key: string]: unknown };

export type Change =
  /** Adds `value` to a stat. For chances this is percentage points. */
  | { readonly type: 'add'; readonly stat: Tag; readonly value: number }
  /** Scales a stat by `percent` (+10 is a tenth more). All scales in one resolve are summed, then applied once. */
  | { readonly type: 'scale'; readonly stat: Tag; readonly percent: number }
  | { readonly type: 'unlock'; readonly what: Tag }
  | { readonly type: 'emit'; readonly change: StateChange };

export type Effect = {
  /** Stable and unique, e.g. `gear:chalk-bag#dry-grip`. Breaks ordering ties. */
  readonly id: string;
  readonly source: Source;
  readonly hook: HookName;
  readonly when: TagMatch;
  readonly change: Change;
  /** What the player reads in the breakdown. */
  readonly label: string;
  /** Effects with the same group and stat do not stack: only the strongest applies (two hats). */
  readonly stackGroup?: string;
};

/** An effect that did something, with the value it contributed (for the breakdown). */
export type AppliedEffect = { readonly effect: Effect; readonly value: number };

/** Why an effect was left out. For the dev explain view. */
export type Skipped = { readonly effect: Effect; readonly reason: string };
