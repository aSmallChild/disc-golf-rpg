/**
 * Player stats record (`plans/notes/player-stats-v1.md`). Built in steps: this file holds the
 * saved shape; `recordRound` and the summaries are added with the stats screen (B5).
 * Time is always passed in, never read here.
 */
import type { HoleResult } from './game.ts';

/** One finished round. Enough to rebuild every score-based stat. */
export type RoundRecord = {
  readonly courseId: string;
  /** Milliseconds since the epoch, from the caller. */
  readonly at: number;
  readonly holes: readonly HoleResult[];
};

export type StatsState = {
  readonly rounds: readonly RoundRecord[];
};

export const emptyStats: StatsState = { rounds: [] };
