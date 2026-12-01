/**
 * Playing a whole course: hole order, scorecard, totals (`plans/notes/round-loop.md`).
 * Lives here, not in `packages/sim`, because path A owns the sim during the two-path work.
 * Pure: the sim's `RoundState` is the per-hole state, this wraps it.
 */
import type { Course } from '@dgrpg/course-format';
import {
  type Action,
  apply,
  type Conditions,
  createRound,
  holeResultLabel,
  type Player,
  type Rng,
  type RoundState,
  recoverComposure,
  startComposure,
  type ThrowEvent,
} from '@dgrpg/sim';

/** User decision (2026-11-30): a hole ends after par + this many strokes, so a hopeless beginner cannot loop forever. */
export const STROKE_CAP_OVER_PAR = 5;

export type HoleResult = {
  readonly holeId: string;
  readonly par: number;
  readonly strokes: number;
  /** True when the player hit the stroke cap instead of holing out. */
  readonly pickedUp: boolean;
};

export type GameState = {
  readonly course: Course;
  readonly holeIndex: number;
  readonly round: RoundState;
  /** Finished holes, in order. */
  readonly scorecard: readonly HoleResult[];
  readonly status: 'playing' | 'finished';
};

export const startGame = (course: Course, player: Player, seed: number): GameState => {
  const first = course.holes[0];
  if (!first) throw new Error(`Course "${course.id}" has no holes`);
  return { course, holeIndex: 0, round: createRound(first, player, seed), scorecard: [], status: 'playing' };
};

export const strokeCap = (par: number): number => par + STROKE_CAP_OVER_PAR;

export const atStrokeCap = (game: GameState): boolean =>
  game.round.status === 'playing' && game.round.strokes >= strokeCap(game.round.hole.par);

/** The hole is over: holed out, or the cap was hit. */
export const holeIsOver = (game: GameState): boolean => game.round.status === 'holed' || atStrokeCap(game);

/** Wraps the sim's `apply`. A finished game refuses further actions. */
export const applyInGame = (
  game: GameState,
  action: Action,
): { readonly game: GameState; readonly events: readonly ThrowEvent[] } => {
  if (game.status === 'finished' || holeIsOver(game)) return { game, events: [] };
  const { state, events } = apply(game.round, action);
  return { game: { ...game, round: state }, events };
};

/** For a UI that runs the shot itself and reports the new round (the renderer needs the events). */
export const withRound = (game: GameState, round: RoundState): GameState =>
  game.status === 'finished' ? game : { ...game, round };

/** Swaps the player's gear-derived stats, e.g. after a loadout toggle. Odds change from the next shot. */
export const withPlayer = (game: GameState, player: Player): GameState =>
  game.status === 'finished' ? game : { ...game, round: { ...game.round, player } };

/** Replaces the weather of the hole in play (cheats and tests). The next hole gets its own weather again. */
export const withConditions = (game: GameState, conditions: Conditions): GameState =>
  game.status === 'finished' ? game : { ...game, round: { ...game.round, conditions } };

/** Sets the composure meter (cheats and tests). */
export const withComposure = (game: GameState, composure: number): GameState =>
  game.status === 'finished'
    ? game
    : { ...game, round: { ...game.round, composure: Math.min(100, Math.max(0, Math.round(composure))) } };

/** Records the hole and moves on. The RNG carries over so one seed decides the whole game. */
export const advanceHole = (game: GameState): GameState => {
  if (game.status === 'finished' || !holeIsOver(game)) return game;
  const { round } = game;
  const result: HoleResult = {
    holeId: round.hole.id,
    par: round.hole.par,
    strokes: round.strokes,
    pickedUp: round.status !== 'holed',
  };
  const scorecard = [...game.scorecard, result];
  const nextIndex = game.holeIndex + 1;
  const next = game.course.holes[nextIndex];
  if (!next) return { ...game, scorecard, status: 'finished' };
  const carried: Rng = round.rng;
  return {
    ...game,
    holeIndex: nextIndex,
    scorecard,
    round: {
      ...createRound(next, round.player, carried.seed),
      rng: carried,
      // The meter comes back between holes, but not all the way: what happened stays with you.
      composure: recoverComposure(round.composure ?? startComposure(round.player), round.player),
    },
  };
};

export type Totals = { readonly strokes: number; readonly par: number; readonly relative: number };

export const totalScore = (scorecard: readonly HoleResult[]): Totals => {
  const strokes = scorecard.reduce((sum, hole) => sum + hole.strokes, 0);
  const par = scorecard.reduce((sum, hole) => sum + hole.par, 0);
  return { strokes, par, relative: strokes - par };
};

export const resultLabel = (result: HoleResult): string => holeResultLabel(result.strokes, result.par);

/**
 * What a save keeps of a game: no course (stored by id), no hole geometry.
 * The course is loaded again and `restoreGame` puts the round back on it.
 */
export type GameProgress = {
  readonly courseId: string;
  readonly holeIndex: number;
  readonly scorecard: readonly HoleResult[];
  readonly round: Omit<RoundState, 'hole'> & { readonly holeId: string };
};

export const toProgress = (game: GameState): GameProgress => {
  const { hole, ...rest } = game.round;
  return {
    courseId: game.course.id,
    holeIndex: game.holeIndex,
    scorecard: game.scorecard,
    round: { ...rest, holeId: hole.id },
  };
};

/** Undefined when the course changed so the saved lie no longer fits (the caller drops the round). */
export const restoreGame = (course: Course, progress: GameProgress): GameState | undefined => {
  const hole = course.holes[progress.holeIndex];
  if (course.id !== progress.courseId || !hole || hole.id !== progress.round.holeId) return undefined;
  const { holeId: _holeId, ...rest } = progress.round;
  return {
    course,
    holeIndex: progress.holeIndex,
    scorecard: progress.scorecard,
    status: 'playing',
    round: { ...rest, hole },
  };
};
