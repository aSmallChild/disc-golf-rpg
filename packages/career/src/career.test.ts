import { newCharacter } from '@dgrpg/sim';
import { describe, expect, it } from 'vitest';
import {
  applyPayout,
  botField,
  type Career,
  divisionById,
  endSeason,
  enterEvent,
  finishEvent,
  nextEvent,
  payoutFor,
  recordEventRound,
  roundsLeft,
  seasonEvents,
  startCareer,
} from './career.ts';
import { isDenied } from './characters.ts';
import { divisions, EVENTS_PER_SEASON } from './divisions.ts';

const sam = { ...newCharacter('sam', 'Sam'), money: 200 };

/** Plays every round of the entered event with the same score each. */
const played = (career: Career, perRound: number): Career => {
  let current = career;
  while (roundsLeft(current) > 0) current = recordEventRound(current, perRound);
  return current;
};

const entered = (career: Career) => {
  const result = enterEvent(career, sam);
  if (isDenied(result)) throw new Error(result.why);
  return result;
};

describe('career', () => {
  it('payouts always sum to the prize pool', () => {
    for (const division of divisions) {
      const paid = division.payouts.map((_, index) => payoutFor(division, index + 1));
      expect(paid.reduce((sum, amount) => sum + amount, 0)).toBe(division.prizePool);
      expect(division.payouts.reduce((sum, share) => sum + share, 0)).toBeCloseTo(1);
      expect(payoutFor(division, division.payouts.length + 1)).toBe(0);
    }
  });

  it('charges the entry fee once and refuses without the money', () => {
    const career = startCareer('sam', 1);
    const { career: next, character } = entered(career);
    expect(character.money).toBe(200 - divisionById('local').entryFee);
    expect(isDenied(enterEvent(next, character))).toBe(true);
    expect(isDenied(enterEvent(career, { ...sam, money: 1 }))).toBe(true);
  });

  it('gives the same bot field for the same seed and a different one for another seed', () => {
    const event = seasonEvents('local')[0];
    if (!event) throw new Error('no event');
    const a = botField(startCareer('sam', 5), event);
    expect(botField(startCareer('sam', 5), event)).toEqual(a);
    expect(botField(startCareer('sam', 6), event)).not.toEqual(a);
    expect(a).toHaveLength(divisionById('local').field);
  });

  it('puts a far better player first and a hopeless one last, ties go to bots', () => {
    const { career } = entered(startCareer('sam', 3));
    const winner = finishEvent(played(career, -50), 'Sam');
    const loser = finishEvent(played(career, 500), 'Sam');
    if (isDenied(winner) || isDenied(loser)) throw new Error('denied');
    expect(winner.place).toBe(1);
    expect(winner.payout).toBe(payoutFor(divisionById('local'), 1));
    expect(loser.place).toBe(divisionById('local').field + 1);
    expect(loser.payout).toBe(0);
    expect(winner.career.eventIndex).toBe(1);
    expect(winner.career.entered).toBe(false);
  });

  it('cannot finish an event that was not entered', () => {
    expect(isDenied(finishEvent(startCareer('sam', 1), 'Sam'))).toBe(true);
  });

  it('cannot finish before every round is played, and ignores extra rounds', () => {
    const { career } = entered(startCareer('sam', 1));
    expect(isDenied(finishEvent(career, 'Sam'))).toBe(true);
    const done = played(career, 0);
    expect(recordEventRound(done, 5)).toBe(done);
    expect(done.roundScores).toHaveLength(nextEvent(career)?.rounds ?? -1);
  });

  it('plays a full deterministic season, then promotes on enough points', () => {
    const play = (seed: number): Career => {
      let career = startCareer('sam', seed);
      for (let i = 0; i < EVENTS_PER_SEASON; i++) {
        const entry = enterEvent(career, { ...sam, money: 1000 });
        if (isDenied(entry)) throw new Error(entry.why);
        const done = finishEvent(played(entry.career, -50), 'Sam');
        if (isDenied(done)) throw new Error(done.why);
        career = done.career;
      }
      return career;
    };
    const season = play(9);
    expect(nextEvent(season)).toBeUndefined();
    expect(season.results).toHaveLength(EVENTS_PER_SEASON);
    expect(play(9)).toEqual(season);
    const next = endSeason(season);
    if (isDenied(next)) throw new Error(next.why);
    expect(next).toMatchObject({ divisionId: 'regional', seasonIndex: 1, eventIndex: 0, seasonPoints: 0 });
  });

  it('keeps the division when points fall short, and cannot end a season early', () => {
    const career = { ...startCareer('sam', 1), eventIndex: EVENTS_PER_SEASON, seasonPoints: 3 };
    const next = endSeason(career);
    if (isDenied(next)) throw new Error(next.why);
    expect(next.divisionId).toBe('local');
    expect(isDenied(endSeason(startCareer('sam', 1)))).toBe(true);
  });

  it('adds payouts to money without mutating', () => {
    expect(applyPayout(sam, 40).money).toBe(240);
    expect(sam.money).toBe(200);
  });
});
