/**
 * Player stats record (`plans/notes/player-stats-v1.md`, `ideas/player-stats.md`).
 * Pure. Time is always passed in (`at`, milliseconds since the epoch), never read here.
 *
 * Built now: C1 putts (the sim's putt range is 10 m), fairway hits (tee shots landing on the fairway surface), and score
 * counts from finished rounds. Not built, because there is no source yet: C2 putts (the sim
 * has no circle 2 putt, only throws), luck-versus-skill decided shots (open question in the
 * note), disc accounting and earnings (`disc-loss-and-economy.md` is a draft).
 */
import { type Hole, sampleGrid } from '@dgrpg/course-format';
import { type RoundState, shotKind } from '@dgrpg/sim';
import type { HoleResult } from './game.ts';

/** One finished round. Enough to rebuild every score-based stat. */
export type RoundRecord = {
  readonly courseId: string;
  readonly at: number;
  readonly holes: readonly HoleResult[];
};

export type StatEvent =
  | { readonly type: 'putt'; readonly made: boolean; readonly at: number }
  | { readonly type: 'fairway'; readonly hit: boolean; readonly at: number };

export type Tally = { readonly made: number; readonly attempts: number };

/** What a day of events folds into once the time of day no longer matters. */
export type DayStats = { readonly putts: Tally; readonly fairways: Tally };

export type StatsState = {
  readonly rounds: readonly RoundRecord[];
  /** Individual events from the last `CONDENSE_AFTER_DAYS` days. */
  readonly recent: readonly StatEvent[];
  /** Older events, one entry per UTC date ("2026-11-30"). */
  readonly daily: Readonly<Record<string, DayStats>>;
};

export const emptyStats: StatsState = { rounds: [], recent: [], daily: {} };

/** From `ideas/player-stats.md`: time series older than 7 days condense to a calendar date. */
export const CONDENSE_AFTER_DAYS = 7;
const DAY_MS = 24 * 60 * 60 * 1000;

const noTally: Tally = { made: 0, attempts: 0 };
const addTally = (a: Tally, b: Tally): Tally => ({
  made: a.made + b.made,
  attempts: a.attempts + b.attempts,
});
const one = (made: boolean): Tally => ({ made: made ? 1 : 0, attempts: 1 });

/** Stat events caused by one throw, from the round before and after it. No new randomness. */
export const statEventsFrom = (before: RoundState, after: RoundState, at: number): readonly StatEvent[] => {
  if (after.strokes === before.strokes) return [];
  if (shotKind(before) === 'putt') return [{ type: 'putt', made: after.status === 'holed', at }];
  // A tee shot counts as a fairway hit when it lands on the fairway surface (recommended default).
  return before.strokes === 0 ? [{ type: 'fairway', hit: landedOnFairway(after.hole, after), at }] : [];
};

const landedOnFairway = (hole: Hole, after: RoundState): boolean =>
  after.status === 'playing' && sampleGrid(hole.surface, after.lie) === 'fairway';

export const recordEvents = (stats: StatsState, events: readonly StatEvent[]): StatsState =>
  events.length === 0 ? stats : { ...stats, recent: [...stats.recent, ...events] };

export const recordRound = (stats: StatsState, round: RoundRecord): StatsState => ({
  ...stats,
  rounds: [...stats.rounds, round],
});

const dateOf = (at: number): string => new Date(at).toISOString().slice(0, 10);

const dayOf = (event: StatEvent): DayStats =>
  event.type === 'putt'
    ? { putts: one(event.made), fairways: noTally }
    : { putts: noTally, fairways: one(event.hit) };

const addDay = (a: DayStats, b: DayStats): DayStats => ({
  putts: addTally(a.putts, b.putts),
  fairways: addTally(a.fairways, b.fairways),
});

/**
 * Events older than 7 days fold into `daily`, losing their time of day.
 * Events exactly 7 days old are kept (the boundary is "older than"). Totals do not change.
 */
export const condense = (stats: StatsState, now: number): StatsState => {
  const cutoff = now - CONDENSE_AFTER_DAYS * DAY_MS;
  const old = stats.recent.filter((event) => event.at < cutoff);
  if (old.length === 0) return stats;
  // Local mutation kept inside the function: grouping with spread would be quadratic.
  const days = new Map<string, DayStats>(Object.entries(stats.daily));
  for (const event of old) {
    const key = dateOf(event.at);
    days.set(key, addDay(days.get(key) ?? { putts: noTally, fairways: noTally }, dayOf(event)));
  }
  const daily = Object.fromEntries([...days].sort(([a], [b]) => a.localeCompare(b)));
  return { ...stats, recent: stats.recent.filter((event) => event.at >= cutoff), daily };
};

export type StatsSummary = {
  readonly rounds: number;
  readonly holesPlayed: number;
  readonly aces: number;
  readonly eagles: number;
  readonly birdies: number;
  readonly pars: number;
  readonly bogeys: number;
  readonly worse: number;
  readonly pickedUp: number;
  /** Best finished round relative to par, undefined before the first round. */
  readonly bestRelative: number | undefined;
  /** Circle 1 putts. */
  readonly putts: Tally;
  readonly fairways: Tally;
};

export const summarise = (stats: StatsState): StatsSummary => {
  const holes = stats.rounds.flatMap((round) => round.holes);
  const relative = (hole: HoleResult) => hole.strokes - hole.par;
  const counted = (test: (hole: HoleResult) => boolean) => holes.filter(test).length;
  const roundRelatives = stats.rounds.map((round) =>
    round.holes.reduce((sum, hole) => sum + relative(hole), 0),
  );
  const days = Object.values(stats.daily);
  const fromEvents = stats.recent.map(dayOf);
  const all = [...days, ...fromEvents].reduce((sum, day) => addDay(sum, day), {
    putts: noTally,
    fairways: noTally,
  });
  return {
    rounds: stats.rounds.length,
    holesPlayed: holes.length,
    aces: counted((hole) => !hole.pickedUp && hole.strokes === 1),
    eagles: counted((hole) => !hole.pickedUp && hole.strokes > 1 && relative(hole) <= -2),
    birdies: counted((hole) => !hole.pickedUp && hole.strokes > 1 && relative(hole) === -1),
    pars: counted((hole) => !hole.pickedUp && hole.strokes > 1 && relative(hole) === 0),
    bogeys: counted((hole) => !hole.pickedUp && relative(hole) === 1),
    worse: counted((hole) => hole.pickedUp || relative(hole) > 1),
    pickedUp: counted((hole) => hole.pickedUp),
    bestRelative: roundRelatives.length === 0 ? undefined : Math.min(...roundRelatives),
    putts: all.putts,
    fairways: all.fairways,
  };
};

export type SeriesPoint = DayStats & { readonly date: string };

/** One point per UTC date, oldest first, from condensed days and recent events alike. */
export const series = (stats: StatsState): readonly SeriesPoint[] => {
  const days = new Map<string, DayStats>(Object.entries(stats.daily));
  for (const event of stats.recent) {
    const key = dateOf(event.at);
    days.set(key, addDay(days.get(key) ?? { putts: noTally, fairways: noTally }, dayOf(event)));
  }
  return [...days].sort(([a], [b]) => a.localeCompare(b)).map(([date, day]) => ({ date, ...day }));
};

/** Percent made, or undefined with no attempts (a screen shows "no data", not 0%). */
export const percent = (tally: Tally): number | undefined =>
  tally.attempts === 0 ? undefined : Math.round((tally.made / tally.attempts) * 100);
