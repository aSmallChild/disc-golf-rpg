import { lineLabels, shotHeightLabels, throwTypeLabels } from './lines.ts';
import { plannedShotLabels } from './planned.ts';
import type { PlannedShotKind, Player, ShotHeight, ThrowLine, ThrowType } from './player.ts';
import { untrainedTuning as tune } from './tuning.ts';

/**
 * Nothing is locked. Each thing a Planned Shot can use (kind, line, throw type, height) is in one
 * of three states for a player:
 * - not learned: a large chance penalty;
 * - learned: no effect, the shot is at par;
 * - mastered: a bonus, smaller than the penalty was (a bogey costs more than a birdie earns,
 *   `ideas/skill-scoring.md`).
 * `Player.plannedShots`, `lines`, `throwTypes` and `shotHeights` hold what is learned,
 * `Player.mastered` what is mastered. All of it shows in the breakdown like any other reason.
 */

export type TrainingKey =
  | `kind:${PlannedShotKind}`
  | `line:${Exclude<ThrowLine, 'straight'>}`
  | `throwType:${Exclude<ThrowType, 'backhand'>}`
  | `height:${Exclude<ShotHeight, 'normal'>}`;

export const trainingKeys: readonly TrainingKey[] = [
  'kind:putt',
  'kind:upshot',
  'kind:drive',
  'line:hyzer',
  'line:anhyzer',
  'throwType:forehand',
  'height:low',
];

export type TrainingEffect = { readonly source: string; readonly label: string; readonly value: number };

export const trainingName = (key: TrainingKey): string => {
  const [group, value] = key.split(':') as [string, string];
  switch (group) {
    case 'kind':
      return plannedShotLabels[value as PlannedShotKind];
    case 'line':
      return `${lineLabels[value as ThrowLine].toLowerCase()} line`;
    case 'throwType':
      return throwTypeLabels[value as ThrowType].toLowerCase();
    default:
      return shotHeightLabels[value as ShotHeight].toLowerCase();
  }
};

/** What not learning this costs, in chance points. */
const penaltyOf = (key: TrainingKey): number =>
  key === 'kind:putt'
    ? tune.kindPutt
    : key.startsWith('kind:')
      ? tune.kind
      : key.startsWith('line:')
        ? tune.line
        : key.startsWith('throwType:')
          ? tune.throwType
          : tune.height;

export const isLearned = (player: Player, key: TrainingKey): boolean => {
  const [group, value] = key.split(':') as [string, string];
  switch (group) {
    case 'kind':
      return player.plannedShots.includes(value as PlannedShotKind);
    case 'line':
      return player.lines.includes(value as ThrowLine);
    case 'throwType':
      return player.throwTypes.includes(value as ThrowType);
    default:
      return player.shotHeights.includes(value as ShotHeight);
  }
};

export const isMastered = (player: Player, key: TrainingKey): boolean =>
  isLearned(player, key) && (player.mastered ?? []).includes(key);

/** The penalty or bonus for each key. Nothing for a key that is learned but not mastered. */
export const trainingEffects = (player: Player, keys: readonly TrainingKey[]): readonly TrainingEffect[] =>
  keys.flatMap((key): readonly TrainingEffect[] => {
    if (!isLearned(player, key))
      return [
        { source: `untrained:${key}`, label: `Untrained ${trainingName(key)}`, value: -penaltyOf(key) },
      ];
    if (isMastered(player, key))
      return [
        {
          source: `mastery:${key}`,
          label: `Mastered ${trainingName(key)}`,
          value: Math.round(penaltyOf(key) * tune.masteryShare),
        },
      ];
    return [];
  });

/**
 * Penalty for aiming past the range: grows with how far over, up to a cap, so a throw twice
 * as far as the arm reaches is close to hopeless but never refused.
 */
export const beyondRangePenalty = (requested: number, range: number): number =>
  requested <= range
    ? 0
    : Math.min(
        tune.beyondRangeCap,
        tune.beyondRangeBase + Math.round(((requested - range) / range) * tune.beyondRangePerRange),
      );
