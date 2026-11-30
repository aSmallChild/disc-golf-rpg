import type { Perception } from './attributes.ts';
import type { ItemId } from './character.ts';
import type { Player } from './player.ts';
import { clockTuning as tune } from './tuning.ts';

/**
 * Pre-shot actions: things done with gear before a throw, each spending action points
 * (`ideas/shot-clock.md`). They last for the one throw that follows. The effects are not here:
 * gear hooks and the weather read `RollEnv.prep` (see `requires` in `modifiers.ts`).
 * Draft ideas (`gear-chalk-bag`, `gear-rangefinder`): every number is a *(suggestion)*.
 */

export type PrepId = 'chalk-up' | 'wind-read' | 'range-find';

export type PrepSpec = {
  readonly id: PrepId;
  readonly label: string;
  readonly ap: number;
  /** The gear that makes it possible, worn. */
  readonly item: ItemId;
  readonly blurb: string;
  /** Said when it is done. */
  readonly message: string;
};

export const preps: readonly PrepSpec[] = [
  {
    id: 'chalk-up',
    label: 'Chalk up',
    ap: tune.chalkUp,
    item: 'chalk-bag',
    blurb: 'Dry hands for this throw. Worth it in rain or heat.',
    message: 'You clap a cloud of chalk onto your hands.',
  },
  {
    id: 'wind-read',
    label: 'Read the wind',
    ap: tune.windRead,
    item: 'chalk-bag',
    blurb: 'Toss a pinch of chalk and watch it drift: you see the wind as it really is.',
    message: 'A pinch of chalk drifts off. You can see the wind now.',
  },
  {
    id: 'range-find',
    label: 'Range find',
    ap: tune.rangeFind,
    item: 'rangefinder',
    blurb: 'Know the exact distance: a better chance and a tighter spread.',
    message: 'The rangefinder beeps. You know exactly how far it is.',
  },
];

export const prepById = (id: PrepId): PrepSpec | undefined => preps.find((spec) => spec.id === id);

export const hasPrep = (done: readonly PrepId[] | undefined, id: PrepId): boolean =>
  done?.includes(id) ?? false;

/** Whether the player has the gear on for it. */
export const canPrep = (player: Player, id: PrepId): boolean => {
  const spec = prepById(id);
  return spec !== undefined && (player.carrying ?? []).includes(spec.item);
};

/** Reading the wind lets even a player who cannot tell see the weather as it is. */
export const perceptionWith = (player: Player, done: readonly PrepId[] | undefined): Perception =>
  hasPrep(done, 'wind-read') ? 2 : (player.perception ?? 2);

const roughly = (metres: number): number => {
  const step = metres < 30 ? 5 : 10;
  return Math.max(step, Math.round(metres / step) * step);
};

/**
 * How far something is, as the player may say it (`gear-rangefinder`: only show numbers once the
 * rangefinder is in use). Exact after a Range find. Otherwise a player who notices things gives a
 * rounded guess, and one with low perception only says near or far, against how far they can throw.
 */
export const describeDistance = (
  metres: number,
  player: Player,
  done: readonly PrepId[] | undefined,
): string => {
  if (hasPrep(done, 'range-find')) return `${Math.round(metres)} m`;
  if ((player.perception ?? 2) >= 1) return `about ${roughly(metres)} m`;
  const share = metres / player.maxRange;
  return share < 0.2 ? 'near' : share < 0.5 ? 'a fair way' : share <= 1 ? 'far' : 'out of your range';
};

/** The breakdown line for the distance of a throw against the player's range. */
export const distanceLine = (
  metres: number,
  rangeMetres: number,
  player: Player,
  done: readonly PrepId[] | undefined,
): string => {
  const said = describeDistance(metres, player, done);
  return /\d/.test(said)
    ? `Distance ${said} of ${rangeMetres} m range`
    : `Distance ${said}, range ${rangeMetres} m`;
};

export const prepCost = (done: readonly PrepId[] | undefined): number =>
  (done ?? []).reduce((sum, id) => sum + (prepById(id)?.ap ?? 0), 0);
