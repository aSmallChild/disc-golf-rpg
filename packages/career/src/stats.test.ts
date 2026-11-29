import { type Action, apply, beginner, createRound } from '@dgrpg/sim';
import { describe, expect, it } from 'vitest';
import { flatHole } from './fixtures.ts';
import {
  CONDENSE_AFTER_DAYS,
  condense,
  emptyStats,
  percent,
  recordEvents,
  recordRound,
  type StatEvent,
  series,
  statEventsFrom,
  summarise,
} from './stats.ts';

const DAY = 24 * 60 * 60 * 1000;
const NOW = Date.UTC(2026, 10, 30, 12);

const putt = (made: boolean, at: number): StatEvent => ({ type: 'putt', made, at });
const fairway = (hit: boolean, at: number): StatEvent => ({ type: 'fairway', hit, at });

describe('statEventsFrom', () => {
  it('records a tee shot as a fairway attempt and a close shot as a putt', () => {
    const hole = flatHole('h');
    const tee = createRound(hole, beginner, 1);
    const shot: Action = { type: 'standard-shot', target: [30, 90] };
    const thrown = apply(tee, shot).state;
    expect(statEventsFrom(tee, thrown, NOW)).toEqual([
      { type: 'fairway', hit: expect.any(Boolean), at: NOW },
    ]);

    const onGreen = { ...thrown, lie: [30, 24] as const, strokes: 2 };
    const holed = apply(onGreen, { type: 'standard-shot', target: hole.basket }).state;
    expect(statEventsFrom(onGreen, holed, NOW)).toEqual([
      { type: 'putt', made: holed.status === 'holed', at: NOW },
    ]);
  });

  it('records nothing when no stroke was taken', () => {
    const round = createRound(flatHole('h'), beginner, 1);
    expect(statEventsFrom(round, round, NOW)).toEqual([]);
  });
});

describe('condense', () => {
  const stats = recordEvents(emptyStats, [
    putt(true, NOW - 9 * DAY),
    putt(false, NOW - 9 * DAY + 3600_000),
    fairway(true, NOW - 8 * DAY),
    putt(true, NOW - CONDENSE_AFTER_DAYS * DAY),
    putt(false, NOW - DAY),
  ]);

  it('folds events older than 7 days into dates and keeps the rest', () => {
    const condensed = condense(stats, NOW);
    expect(condensed.recent).toHaveLength(2);
    expect(Object.keys(condensed.daily)).toEqual(['2026-11-21', '2026-11-22']);
  });

  it('keeps an event exactly 7 days old, but not one a millisecond older', () => {
    const edge = recordEvents(emptyStats, [putt(true, NOW - CONDENSE_AFTER_DAYS * DAY)]);
    expect(condense(edge, NOW).recent).toHaveLength(1);
    expect(condense(edge, NOW + 1).recent).toHaveLength(0);
  });

  it('does not change totals, and is stable when run twice', () => {
    const before = summarise(stats);
    const once = condense(stats, NOW);
    expect(summarise(once)).toEqual(before);
    expect(condense(once, NOW)).toEqual(once);
  });
});

describe('summarise', () => {
  const round = recordRound(emptyStats, {
    courseId: 'c',
    at: NOW,
    holes: [
      { holeId: '1', par: 3, strokes: 2, pickedUp: false },
      { holeId: '2', par: 3, strokes: 3, pickedUp: false },
      { holeId: '3', par: 3, strokes: 4, pickedUp: false },
      { holeId: '4', par: 3, strokes: 9, pickedUp: true },
      { holeId: '5', par: 4, strokes: 1, pickedUp: false },
    ],
  });

  it('counts scores and the best round', () => {
    const summary = summarise(round);
    expect(summary).toMatchObject({
      rounds: 1,
      holesPlayed: 5,
      birdies: 1,
      pars: 1,
      bogeys: 1,
      aces: 1,
      pickedUp: 1,
    });
    expect(summary.bestRelative).toBe(2 - 3 + 0 + 1 + 6 + -3);
  });

  it('has no best round and no percentages without data', () => {
    expect(summarise(emptyStats).bestRelative).toBeUndefined();
    expect(percent(summarise(emptyStats).putts)).toBeUndefined();
  });

  it('computes putt percentages', () => {
    const stats = recordEvents(emptyStats, [putt(true, NOW), putt(true, NOW), putt(false, NOW)]);
    expect(percent(summarise(stats).putts)).toBe(67);
  });
});

describe('series', () => {
  it('gives one point per date, the same before and after condensing', () => {
    const stats = recordEvents(emptyStats, [
      putt(true, NOW - 9 * DAY),
      putt(false, NOW - 9 * DAY),
      putt(true, NOW),
    ]);
    const points = series(stats);
    expect(points.map((point) => point.date)).toEqual(['2026-11-21', '2026-11-30']);
    expect(points[0]?.putts).toEqual({ made: 1, attempts: 2 });
    expect(series(condense(stats, NOW))).toEqual(points);
  });
});
