import type { Hole, Vec2 } from '@dgrpg/course-format';
import { composureModifiers } from './composure.ts';
import { type Conditions, type ConditionTest, conditionHolds } from './conditions.ts';
import { discModifiers } from './discs.ts';
import type { Reason } from './events.ts';
import type { Player } from './player.ts';
import { hasPrep, type PrepId } from './prep.ts';

/**
 * Every chance is a list of modifiers. Sources (the roll's own base rule, the character's
 * skills, attributes and gear, the weather) each add modifiers; nothing else builds chances.
 */
export type RollKind = 'release' | 'scatter' | 'tree' | 'landing' | 'roll' | 'putt';

/**
 * - `chance`: percentage points on the roll's success chance (these become the shown reasons).
 * - `distance`: percent of the roll's distance (range for a release, roll-out for a roll).
 * - `scatter`: percent of the roll's spread (negative is tighter).
 */
export type ModifierKind = 'chance' | 'distance' | 'scatter';

export type Modifier = {
  readonly roll: RollKind;
  readonly kind: ModifierKind;
  /** Stable id of where it comes from, e.g. `skill:driving`, `gear:chalk-bag`, `weather`. */
  readonly source: string;
  /** What the player reads in the breakdown. */
  readonly label: string;
  readonly value: number;
  /** Only applies while this holds (rain, sun, heat). Missing means always. */
  readonly when?: ConditionTest;
  /** Only applies on a throw that had this pre-shot action first (`prep.ts`). */
  readonly requires?: PrepId;
};

/** Anything a source may want to look at. The hole and conditions are optional so previews work without them. */
export type RollEnv = {
  readonly hole?: Hole;
  readonly conditions?: Conditions;
  /** Which throw of the hole this is (strokes so far), so gusts change over a hole. */
  readonly throwIndex?: number;
  /** Pre-shot actions done before this throw. */
  readonly prep?: readonly PrepId[];
  /** Where the composure meter stands (0 to 100). Missing means no meter. */
  readonly composure?: number;
  /** The uid of the disc in hand. Missing means the house disc, which changes nothing. */
  readonly disc?: string;
};

export type RollContext = {
  readonly roll: RollKind;
  readonly player: Player;
  readonly env: RollEnv;
  /** Where the disc is thrown from, when the roll has a direction. */
  readonly lie?: Vec2;
  /** Unit vector of the throw on the ground plane. */
  readonly direction?: Vec2;
};

export type ModifierSource = (ctx: RollContext) => readonly Modifier[];

/** Sources run in the order given, and each keeps its own order, so the breakdown is stable. */
export const collectModifiers = (ctx: RollContext, sources: readonly ModifierSource[]): readonly Modifier[] =>
  sources.flatMap((source) => source(ctx));

export const toReasons = (modifiers: readonly Modifier[]): readonly Reason[] =>
  modifiers
    .filter((modifier) => modifier.kind === 'chance')
    .map((modifier) => ({ source: modifier.label, value: modifier.value }));

/** Sum of one kind of modifier, for the distance and scatter effects. */
export const totalOf = (modifiers: readonly Modifier[], kind: Exclude<ModifierKind, 'chance'>): number =>
  modifiers.reduce((sum, modifier) => (modifier.kind === kind ? sum + modifier.value : sum), 0);

/** `base` changed by `percent` (+10 is a tenth more). */
export const scaledBy = (base: number, percent: number): number => base * (1 + percent / 100);

/** Modifiers the character carries (attributes, skills, gear), stored on the `Player` as plain data. */
export const characterSource: ModifierSource = (ctx) => [
  ...(ctx.player.rules ?? [])
    .filter(
      (rule) =>
        rule.roll === ctx.roll &&
        conditionHolds(rule.when, ctx.env.conditions) &&
        (rule.requires === undefined || hasPrep(ctx.env.prep, rule.requires)),
    )
    .map((rule) => (rule.when && (ctx.player.perception ?? 2) === 0 ? vaguely(rule) : rule)),
  ...discModifiers(ctx),
  ...composureModifiers(ctx),
];

/** A rule that only applies in some weather would reveal it, so it is named without the weather. */
const vaguely = (rule: Modifier): Modifier => ({
  ...rule,
  label: `${rule.label.split(' (')[0]} (something about the weather, you can't tell what)`,
});

export const modifier = (
  roll: RollKind,
  kind: ModifierKind,
  source: string,
  label: string,
  value: number,
): Modifier => ({ roll, kind, source, label, value });

/** The roll context without a direction, for rolls that have none (putts, trees). */
export const contextFor = (roll: RollKind, player: Player, env: RollEnv = {}): RollContext => ({
  roll,
  player,
  env,
});
