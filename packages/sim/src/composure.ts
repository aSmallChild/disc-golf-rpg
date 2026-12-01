import type { Conditions } from './conditions.ts';
import type { NameTone } from './discs.ts';
import type { ThrowEvent } from './events.ts';
import type { Modifier, RollContext } from './modifiers.ts';
import type { Player } from './player.ts';
import { ATTRIBUTE_BASELINE, composureTuning as tune } from './tuning.ts';

/**
 * The composure meter (`ideas/nerve-meter.md`, `ideas/tilt-anger.md`, `ideas/character-stats.md`; built on the
 * user's request 2026-12-01, every number a *(suggestion)*). A number from 0 (losing it) to 100 (calm) that a
 * player carries from throw to throw and hole to hole. Things that happen move it, and where it stands changes
 * every release and putt. The Composure attribute decides where it starts, how hard bad things hit and how fast
 * it recovers. Touch (dexterity) softens what a low meter does to a shot.
 *
 * Sources are rows in `composureSources`, so adding a thing that sways composure is adding a row.
 */

export const COMPOSURE_MAX = 100;

export type ComposureChange = { readonly label: string; readonly amount: number };

const clamp = (value: number, low: number, high: number): number => Math.min(high, Math.max(low, value));

const attributeDelta = (value: number | undefined): number =>
  (value ?? ATTRIBUTE_BASELINE) - ATTRIBUTE_BASELINE;

/** Where the meter starts a hole or a round: calmer for a player with more Composure. */
export const startComposure = (player: Player): number =>
  Math.round(
    clamp(tune.start + attributeDelta(player.composure) * tune.startPerPoint, tune.startFloor, COMPOSURE_MAX),
  );

export type ComposureBand = {
  readonly word: string;
  /** Chance points on releases and putts. A calm player gains less than a rattled one loses. */
  readonly chance: number;
  /** Percent on the spread of a release (positive is wider). */
  readonly scatter: number;
};

export const composureBand = (level: number): ComposureBand =>
  level >= 80
    ? { word: 'calm', chance: 2, scatter: -4 }
    : level >= 50
      ? { word: 'steady', chance: 0, scatter: 0 }
      : level >= 30
        ? { word: 'on edge', chance: -3, scatter: 8 }
        : level >= 15
          ? { word: 'rattled', chance: -6, scatter: 16 }
          : { word: 'losing it', chance: -10, scatter: 25 };

/**
 * What the meter does to a roll. Only releases and putts, and not a lay-up (it never reaches this source):
 * playing safe is how you stay out of trouble.
 */
export const composureModifiers = (context: RollContext): readonly Modifier[] => {
  const level = context.env.composure;
  if (level === undefined || (context.roll !== 'release' && context.roll !== 'putt')) return [];
  const band = composureBand(level);
  // Touch (dexterity) combats poor composure: steadier hands lose less of a shot.
  const soften = clamp(
    1 - attributeDelta(context.player.touch) * tune.touchSoftenPerPoint,
    tune.softenFloor,
    tune.softenCeiling,
  );
  const chance = band.chance < 0 ? Math.round(band.chance * soften) : band.chance;
  const scatter = band.scatter > 0 ? Math.round(band.scatter * soften) : band.scatter;
  const steadied = soften < 1 && band.chance < 0 ? ', Touch steadies it' : '';
  const label = `Composure ${Math.round(level)} (${band.word}${steadied})`;
  return [
    ...(chance !== 0
      ? [{ roll: context.roll, kind: 'chance' as const, source: 'composure', label, value: chance }]
      : []),
    ...(context.roll === 'release' && scatter !== 0
      ? [{ roll: context.roll, kind: 'scatter' as const, source: 'composure', label, value: scatter }]
      : []),
  ];
};

/** Everything a source may look at after a throw or a putt. */
export type ComposureInputs = {
  readonly events: readonly ThrowEvent[];
  /** The name tone of the disc in hand. */
  readonly tone: NameTone | undefined;
  readonly conditions: Conditions;
};

type Source = (inputs: ComposureInputs) => readonly ComposureChange[];

const releaseOutcomes: Readonly<Record<string, ComposureChange>> = {
  'Clean release': { label: 'a clean release', amount: tune.cleanRelease },
  'Wobbly release': { label: 'a wobbly release', amount: tune.wobblyRelease },
  'Shanked it': { label: 'a shank', amount: tune.shank },
};

/**
 * The things that sway composure. A long list is expected to grow here: crowds, a streak, a lucky bounce,
 * sunglasses, a drink bottle. Each row looks at what just happened and says how much it moved.
 */
export const composureSources: readonly Source[] = [
  // How the throw came off.
  ({ events }) =>
    events.flatMap((event) => {
      if (event.type !== 'check') return [];
      const release = releaseOutcomes[event.outcome];
      if (release) return [release];
      if (event.outcome === 'Laid up') return [{ label: 'playing it safe', amount: tune.layUp }];
      if (event.label.includes('utt') && !event.success && !event.outcome.startsWith('Laid up'))
        return [{ label: 'a missed putt', amount: tune.missedPutt }];
      return [];
    }),
  ({ events }) =>
    events.some((event) => event.type === 'out-of-bounds')
      ? [{ label: 'out of bounds', amount: tune.outOfBounds }]
      : [],
  ({ events }) =>
    events.some((event) => event.type === 'holed') ? [{ label: 'holing out', amount: tune.holed }] : [],
  // What is in the hand: a name that is a vice winds you up, a virtue calms you (`ideas/disc-brands.md`).
  ({ tone }) =>
    tone === 'vice'
      ? [{ label: 'a disc with an angry name', amount: tune.viceName }]
      : tone === 'virtue'
        ? [{ label: 'a disc with a humble name', amount: tune.virtueName }]
        : [],
  // The conditions wear you down a little with every throw.
  ({ conditions }) =>
    conditions.rain > 0 ? [{ label: 'the rain', amount: -conditions.rain * tune.rainPerLevel }] : [],
  ({ conditions }) =>
    conditions.timeOfDay !== 'day' ? [{ label: 'the poor light', amount: tune.darkness }] : [],
];

/** What the Composure attribute does to a change: bad things hit softer, good things lift a little more. */
const scaled = (change: ComposureChange, player: Player): ComposureChange => {
  const delta = attributeDelta(player.composure);
  const factor =
    change.amount < 0
      ? clamp(1 - delta * tune.resistPerPoint, tune.resistFloor, tune.resistCeiling)
      : clamp(1 + delta * tune.liftPerPoint, 0.7, 1.5);
  return { label: change.label, amount: Math.round(change.amount * factor) };
};

/**
 * Moves the meter after a throw. Returns the new level and the changes that were applied, for the log.
 * Changes that rounded to nothing are left out.
 */
export const swayComposure = (
  level: number,
  inputs: ComposureInputs,
  player: Player,
): { readonly level: number; readonly changes: readonly ComposureChange[] } => {
  const changes = composureSources
    .flatMap((source) => source(inputs))
    .map((change) => scaled(change, player))
    .filter((change) => change.amount !== 0);
  const total = changes.reduce((sum, change) => sum + change.amount, 0);
  return { level: clamp(level + total, 0, COMPOSURE_MAX), changes };
};

/** Between holes the meter comes back toward where it starts. A calm streak above the start is kept. */
export const recoverComposure = (level: number, player: Player): number => {
  const start = startComposure(player);
  const recovery = tune.recoverBetweenHoles + attributeDelta(player.composure) * tune.recoverPerPoint;
  return level >= start ? level : Math.min(start, level + Math.max(2, recovery));
};
