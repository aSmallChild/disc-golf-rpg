import { lineLabels, shotHeightLabels, throwTypeLabels } from './lines.ts';
import type { PlannedShotKind, Player, ShotHeight, ThrowLine, ThrowType } from './player.ts';
import { untrainedTuning as tune } from './tuning.ts';

/**
 * Nothing is locked. A Planned Shot kind, a line, a throw type or a height the player has not
 * learned (`Player.plannedShots` and friends hold what they *have* learned) is still allowed,
 * but costs a large chance penalty that shows in the breakdown like any other reason.
 */

export type Untrained = { readonly source: string; readonly label: string; readonly value: number };

export const untrainedKind = (
  player: Player,
  kind: PlannedShotKind,
  shotName: string,
): readonly Untrained[] =>
  player.plannedShots.includes(kind)
    ? []
    : [{ source: 'untrained:kind', label: `Untrained ${shotName}`, value: -tune.kind }];

/** The shape of a Planned Shot: line, throw type and height, each with its own penalty. */
export const untrainedStyle = (
  player: Player,
  line: ThrowLine,
  throwType: ThrowType,
  height: ShotHeight,
): readonly Untrained[] => [
  ...(line !== 'straight' && !player.lines.includes(line)
    ? [
        {
          source: 'untrained:line',
          label: `Untrained ${lineLabels[line].toLowerCase()} line`,
          value: -tune.line,
        },
      ]
    : []),
  ...(throwType !== 'backhand' && !player.throwTypes.includes(throwType)
    ? [
        {
          source: 'untrained:throw-type',
          label: `Untrained ${throwTypeLabels[throwType].toLowerCase()}`,
          value: -tune.throwType,
        },
      ]
    : []),
  ...(height !== 'normal' && !player.shotHeights.includes(height)
    ? [
        {
          source: 'untrained:height',
          label: `Untrained ${shotHeightLabels[height].toLowerCase()}`,
          value: -tune.height,
        },
      ]
    : []),
];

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
