import { type Modifier, type ModifierSource, modifier, type RollKind } from './modifiers.ts';
import type { Player } from './player.ts';
import { golfPoints, golfScoreLabel } from './scoring.ts';

/**
 * The one place luck acts on a roll (`ideas/luck.md`). Every roll that shows a chance asks
 * `luckSource` for its modifiers. How strong luck is on each roll lives in `LUCK_STEP`.
 */
export type LuckRoll = 'release' | 'canopy' | 'trunk' | 'putt' | 'basket-zone';

/**
 * Percentage points per golf stroke of luck. Zero means luck is wired in but switched off,
 * because luck effects wait for the user's review (`plans/notes/luck-v1.md`).
 * Canopy and trunk are the strengths that existed before this table.
 *
 * Seams without a shown chance, to wire when their systems exist: kick direction
 * (`trees.ts`, the kick side is a plain coin flip) and slope roll-out.
 */
export const LUCK_STEP: Readonly<Record<LuckRoll, number>> = {
  canopy: 3,
  trunk: 5,
  release: 0,
  putt: 0,
  'basket-zone': 0,
};

/** The roll kind each luck roll belongs to, so a modifier lands in the right breakdown. */
const rollKindOf: Readonly<Record<LuckRoll, RollKind>> = {
  canopy: 'tree',
  trunk: 'tree',
  release: 'release',
  putt: 'putt',
  'basket-zone': 'putt',
};

/** Luck is golf-scored: +2 (bad luck) costs `2 * step` points. Empty when luck is par or the step is 0. */
export const luckModifiers = (player: Player, roll: LuckRoll): readonly Modifier[] => {
  const step = LUCK_STEP[roll];
  return player.luck === 0 || step === 0
    ? []
    : [
        modifier(
          rollKindOf[roll],
          'chance',
          'luck',
          `Luck (${golfScoreLabel(player.luck)})`,
          golfPoints(player.luck, step),
        ),
      ];
};

export const luckSource =
  (roll: LuckRoll): ModifierSource =>
  ({ player }) =>
    luckModifiers(player, roll);
