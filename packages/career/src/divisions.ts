/**
 * Career data (`plans/archive/notes/b6-career-mode.md`). Everything here is a *(suggestion)*:
 * `ideas/tournaments.md` is a draft, so division count, fees, pools and bot skill are placeholders
 * kept in one place for the user to change.
 */

export type Division = {
  readonly id: string;
  readonly name: string;
  readonly tier: number;
  readonly entryFee: number;
  readonly prizePool: number;
  /** Number of bots in the field, besides the player. */
  readonly field: number;
  /**
   * Bot strength for the statistical field: expected strokes relative to par per round
   * (positive is worse). Real bots replace this later (`controllers-and-bot.md`).
   */
  readonly botRelative: number;
  /** Spread of a bot's round around `botRelative`, in strokes. */
  readonly botSpread: number;
  /** Share of the prize pool per finishing place, first to last paid. Sums to 1. */
  readonly payouts: readonly number[];
  /** Season points needed to move up at the end of a season. Undefined in the top division. */
  readonly promoteAt: number | undefined;
};

export const divisions: readonly Division[] = [
  {
    id: 'local',
    name: 'Local weekly',
    tier: 0,
    entryFee: 10,
    prizePool: 80,
    field: 11,
    botRelative: 7,
    botSpread: 3,
    payouts: [0.5, 0.3, 0.2],
    promoteAt: 18,
  },
  {
    id: 'regional',
    name: 'Regional',
    tier: 1,
    entryFee: 40,
    prizePool: 400,
    field: 17,
    botRelative: 4,
    botSpread: 2.5,
    payouts: [0.4, 0.25, 0.15, 0.12, 0.08],
    promoteAt: 24,
  },
  {
    id: 'pro',
    name: 'Pro tour',
    tier: 2,
    entryFee: 150,
    prizePool: 2400,
    field: 23,
    botRelative: 1,
    botSpread: 2,
    payouts: [0.3, 0.2, 0.14, 0.1, 0.08, 0.07, 0.06, 0.05],
    promoteAt: undefined,
  },
];

/** *(suggestion)* Season points for a finishing place (1st first). Places past the list score 0. */
export const placePoints: readonly number[] = [10, 7, 5, 4, 3, 2, 1];

/** *(suggestion)* A season has this many events. */
export const EVENTS_PER_SEASON = 6;

/** *(suggestion)* Rounds per event, by position in the season (the last one is a longer final). */
export const roundsForEvent = (eventIndex: number): number => (eventIndex === EVENTS_PER_SEASON - 1 ? 3 : 2);

/** *(suggestion)* Whether a bad season can drop a division. Off until the user decides. */
export const relegationEnabled = false;
