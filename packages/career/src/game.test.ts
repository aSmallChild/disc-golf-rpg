import { type Action, beginner } from '@dgrpg/sim';
import { describe, expect, it } from 'vitest';
import { flatCourse, flatHole } from './fixtures.ts';
import {
  advanceHole,
  applyInGame,
  atStrokeCap,
  type GameState,
  holeIsOver,
  restoreGame,
  startGame,
  strokeCap,
  toProgress,
  totalScore,
  withComposure,
  withPlayer,
} from './game.ts';

const shootAtBasket = (game: GameState): GameState => {
  const action: Action = { type: 'standard-shot', target: game.round.hole.basket };
  return applyInGame(game, action).game;
};

/** Throws until the hole is over (holed or capped). Bounded so a bug cannot hang the test. */
const playHole = (game: GameState): GameState => {
  let current = game;
  for (let i = 0; i < 50 && !holeIsOver(current); i++) current = shootAtBasket(current);
  return current;
};

const playAll = (start: GameState): GameState => {
  let current = start;
  for (let i = 0; i < 10 && current.status === 'playing'; i++) current = advanceHole(playHole(current));
  return current;
};

describe('game', () => {
  it('plays two holes into a two-row scorecard and finishes', () => {
    const done = playAll(startGame(flatCourse(2), beginner, 7));
    expect(done.status).toBe('finished');
    expect(done.scorecard.map((row) => row.holeId)).toEqual(['h1', 'h2']);
  });

  it('does not reset the rng between holes, and the same seed gives the same game', () => {
    const a = playAll(startGame(flatCourse(2), beginner, 7));
    const b = playAll(startGame(flatCourse(2), beginner, 7));
    const c = playAll(startGame(flatCourse(2), beginner, 8));
    expect(a.scorecard).toEqual(b.scorecard);
    expect(a.round.rng.state).toBe(b.round.rng.state);
    expect(a.round.rng.seed).toBe(7);
    expect(c.round.rng.state).not.toBe(a.round.rng.state);
  });

  it('refuses actions once finished', () => {
    const done = playAll(startGame(flatCourse(1), beginner, 3));
    const { game, events } = applyInGame(done, { type: 'standard-shot', target: [30, 20] });
    expect(events).toEqual([]);
    expect(game).toBe(done);
  });

  it('totals match the sum of results', () => {
    const done = playAll(startGame(flatCourse(2), beginner, 5));
    const total = totalScore(done.scorecard);
    expect(total.strokes).toBe(done.scorecard.reduce((sum, row) => sum + row.strokes, 0));
    expect(total.par).toBe(6);
    expect(total.relative).toBe(total.strokes - 6);
  });

  it('swaps the player without touching the rest of the round', () => {
    const game = startGame(flatCourse(2), beginner, 1);
    const swapped = withPlayer(game, { ...beginner, luck: -1 });
    expect(swapped.round.player.luck).toBe(-1);
    expect(swapped.round.rng).toEqual(game.round.rng);
    expect(game.round.player.luck).toBe(beginner.luck);
  });

  it('does not advance before the hole is over', () => {
    const game = startGame(flatCourse(2), beginner, 1);
    expect(advanceHole(game)).toBe(game);
  });

  it('ends a hole at the stroke cap and records a pick-up', () => {
    const game = startGame(flatCourse(2), beginner, 1);
    const stuck: GameState = { ...game, round: { ...game.round, strokes: strokeCap(3) } };
    expect(atStrokeCap(stuck)).toBe(true);
    const next = advanceHole(stuck);
    expect(next.scorecard[0]).toMatchObject({ strokes: strokeCap(3), pickedUp: true });
    expect(next.holeIndex).toBe(1);
  });

  it('keeps game state as plain data', () => {
    const game = playHole(startGame(flatCourse(2), beginner, 9));
    expect(JSON.parse(JSON.stringify(game))).toEqual(game);
  });

  it('restores from progress on the same course, and drops it when the hole changed', () => {
    const course = flatCourse(2);
    const game = shootAtBasket(startGame(course, beginner, 4));
    const progress = JSON.parse(JSON.stringify(toProgress(game)));
    expect(restoreGame(course, progress)).toEqual(game);
    const changed = { ...course, holes: [flatHole('renamed'), flatHole('h2')] };
    expect(restoreGame(changed, progress)).toBeUndefined();
  });

  it('carries the composure meter to the next hole, recovering part of the way to where it starts', () => {
    const rattled = withComposure(playHole(startGame(flatCourse(2), beginner, 7)), 20);
    expect(advanceHole(rattled).round.composure).toBe(30);
    const calm = withComposure(playHole(startGame(flatCourse(2), beginner, 7)), 90);
    expect(advanceHole(calm).round.composure).toBe(90);
    expect(withComposure(calm, 400).round.composure).toBe(100);
  });
});
