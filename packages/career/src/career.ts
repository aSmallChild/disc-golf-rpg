/**
 * Career model (`plans/archive/notes/b6-career-mode.md`): seasons of events, divisions, prize pools.
 * Pure and deterministic from the seeds passed in. Bots are statistical, not played out.
 * Blocked on user decisions about bots and tournaments (both ideas are drafts), so this is
 * the pure model only.
 */
import { type Character, createRng, nextFloat, type Rng } from '@dgrpg/sim';
import type { Denied } from './characters.ts';
import {
  type Division,
  divisions,
  EVENTS_PER_SEASON,
  placePoints,
  relegationEnabled,
  roundsForEvent,
} from './divisions.ts';

export type EventDef = {
  readonly index: number;
  readonly name: string;
  readonly divisionId: string;
  readonly rounds: number;
  /** Which course to play. Chosen by the screen from the available courses, by index. */
  readonly courseSlot: number;
};

export type EventResult = {
  readonly seasonIndex: number;
  readonly eventIndex: number;
  readonly divisionId: string;
  /** 1 is the winner. */
  readonly place: number;
  readonly fieldSize: number;
  readonly payout: number;
  readonly points: number;
};

export type Career = {
  readonly characterId: string;
  readonly seed: number;
  readonly seasonIndex: number;
  readonly divisionId: string;
  /** Index of the next event in the season, or `EVENTS_PER_SEASON` once all are played. */
  readonly eventIndex: number;
  /** Events the player has paid the fee for but not finished. */
  readonly entered: boolean;
  /** Strokes relative to par for each round of the current event played so far. */
  readonly roundScores: readonly number[];
  readonly seasonPoints: number;
  readonly results: readonly EventResult[];
};

export const divisionById = (id: string): Division => {
  const found = divisions.find((division) => division.id === id);
  if (!found) throw new Error(`Unknown division "${id}"`);
  return found;
};

export const startCareer = (characterId: string, seed: number): Career => ({
  characterId,
  seed: seed >>> 0,
  seasonIndex: 0,
  divisionId: divisions[0]?.id ?? 'local',
  eventIndex: 0,
  entered: false,
  roundScores: [],
  seasonPoints: 0,
  results: [],
});

/** The season template: the same six events in each division, named by the division. */
export const seasonEvents = (divisionId: string): readonly EventDef[] =>
  Array.from({ length: EVENTS_PER_SEASON }, (_, index) => ({
    index,
    name: `${divisionById(divisionId).name} ${index === EVENTS_PER_SEASON - 1 ? 'final' : `event ${index + 1}`}`,
    divisionId,
    rounds: roundsForEvent(index),
    courseSlot: index,
  }));

export const nextEvent = (career: Career): EventDef | undefined =>
  seasonEvents(career.divisionId)[career.eventIndex];

export const seasonOver = (career: Career): boolean => career.eventIndex >= EVENTS_PER_SEASON;

/** Pays the entry fee. An event is entered once. */
export const enterEvent = (
  career: Career,
  character: Character,
): { readonly career: Career; readonly character: Character } | Denied => {
  const event = nextEvent(career);
  if (!event) return { allowed: false, why: 'The season is over. Start the next one.' };
  if (career.entered) return { allowed: false, why: 'You are already entered.' };
  const fee = divisionById(career.divisionId).entryFee;
  if (character.money < fee)
    return { allowed: false, why: `Entry costs $${fee}, you have $${character.money}.` };
  return {
    career: { ...career, entered: true },
    character: { ...character, money: character.money - fee },
  };
};

/** Rounds the player still has to play in the entered event. */
export const roundsLeft = (career: Career): number => {
  const event = nextEvent(career);
  return event && career.entered ? Math.max(0, event.rounds - career.roundScores.length) : 0;
};

/** Records one finished round (strokes relative to par). Ignored unless an event is entered and has rounds left. */
export const recordEventRound = (career: Career, relative: number): Career =>
  roundsLeft(career) > 0 ? { ...career, roundScores: [...career.roundScores, relative] } : career;

export const playerRelative = (career: Career): number =>
  career.roundScores.reduce((sum, round) => sum + round, 0);

export type LeaderboardRow = {
  readonly name: string;
  readonly isPlayer: boolean;
  /** Strokes relative to par over every round. */
  readonly relative: number;
};

const BOT_NAMES = [
  'Alex',
  'Bo',
  'Cam',
  'Dee',
  'Eli',
  'Fern',
  'Gus',
  'Hana',
  'Ivo',
  'Jo',
  'Kit',
  'Lou',
  'Max',
  'Nell',
  'Ozzy',
  'Pip',
  'Quin',
  'Rae',
  'Sid',
  'Tess',
  'Uma',
  'Vic',
  'Wren',
  'Yuki',
];

/** Roughly normal, from four uniforms. Mean 0, standard deviation about 1. */
const roughNormal = (rng: Rng): readonly [number, Rng] => {
  const [a, r1] = nextFloat(rng);
  const [b, r2] = nextFloat(r1);
  const [c, r3] = nextFloat(r2);
  const [d, r4] = nextFloat(r3);
  return [(a + b + c + d - 2) * Math.sqrt(3), r4];
};

/**
 * The bots' scores for one event, same for the same career seed, season and event.
 * Each bot's rounds are its division strength plus noise, rounded to whole strokes.
 */
export const botField = (career: Career, event: EventDef): readonly LeaderboardRow[] => {
  const division = divisionById(event.divisionId);
  const start = createRng(
    career.seed ^ Math.imul(career.seasonIndex + 1, 0x9e3779b1) ^ Math.imul(event.index + 1, 0x85ebca6b),
  );
  const rows: LeaderboardRow[] = [];
  let rng = start;
  for (let bot = 0; bot < division.field; bot++) {
    // Each bot has its own form for the day, shared by its rounds, so fields are not all alike.
    const [form, afterForm] = roughNormal(rng);
    rng = afterForm;
    let total = 0;
    for (let round = 0; round < event.rounds; round++) {
      const [noise, next] = roughNormal(rng);
      rng = next;
      total += Math.round(
        division.botRelative + form * division.botSpread * 0.5 + noise * division.botSpread,
      );
    }
    rows.push({ name: BOT_NAMES[bot % BOT_NAMES.length] ?? `Bot ${bot}`, isPlayer: false, relative: total });
  }
  return rows;
};

/** Best score first. Ties go to the bots, so the player has to beat the field to win it. */
export const leaderboard = (
  bots: readonly LeaderboardRow[],
  player: LeaderboardRow,
): readonly LeaderboardRow[] =>
  [...bots, player].sort((a, b) => a.relative - b.relative || Number(a.isPlayer) - Number(b.isPlayer));

/** Prize money for a place. Fractions are rounded down and the remainder goes to first place, so the pool is paid in full. */
export const payoutFor = (division: Division, place: number): number => {
  const shares = division.payouts.map((share) => Math.floor(division.prizePool * share));
  const remainder = division.prizePool - shares.reduce((sum, amount) => sum + amount, 0);
  return (shares[place - 1] ?? 0) + (place === 1 ? remainder : 0);
};

export const pointsFor = (place: number): number => placePoints[place - 1] ?? 0;

/**
 * Finishes the current event with the player's total strokes relative to par over all rounds.
 * The caller adds `payout` to the character's money (`applyPayout`).
 */
export const finishEvent = (
  career: Career,
  playerName: string,
):
  | {
      readonly career: Career;
      readonly payout: number;
      readonly place: number;
      readonly board: readonly LeaderboardRow[];
    }
  | Denied => {
  const event = nextEvent(career);
  if (!event) return { allowed: false, why: 'The season is over.' };
  if (!career.entered) return { allowed: false, why: 'Enter the event first.' };
  if (roundsLeft(career) > 0) return { allowed: false, why: 'Play every round of the event first.' };
  const division = divisionById(career.divisionId);
  const board = leaderboard(botField(career, event), {
    name: playerName,
    isPlayer: true,
    relative: playerRelative(career),
  });
  const place = board.findIndex((row) => row.isPlayer) + 1;
  const payout = payoutFor(division, place);
  const points = pointsFor(place);
  const result: EventResult = {
    seasonIndex: career.seasonIndex,
    eventIndex: event.index,
    divisionId: division.id,
    place,
    fieldSize: board.length,
    payout,
    points,
  };
  return {
    career: {
      ...career,
      eventIndex: career.eventIndex + 1,
      entered: false,
      roundScores: [],
      seasonPoints: career.seasonPoints + points,
      results: [...career.results, result],
    },
    payout,
    place,
    board,
  };
};

export const applyPayout = (character: Character, payout: number): Character => ({
  ...character,
  money: character.money + payout,
});

/**
 * Closes the season and starts the next. Enough points promote to the next division.
 * Relegation is off by default (open question).
 */
export const endSeason = (career: Career): Career | Denied => {
  if (!seasonOver(career)) return { allowed: false, why: 'Finish every event first.' };
  const index = divisions.findIndex((division) => division.id === career.divisionId);
  const current = divisions[index];
  const promoted = current?.promoteAt !== undefined && career.seasonPoints >= current.promoteAt;
  const demoted = relegationEnabled && career.seasonPoints === 0;
  const nextIndex = Math.max(0, Math.min(divisions.length - 1, index + (promoted ? 1 : demoted ? -1 : 0)));
  return {
    ...career,
    seasonIndex: career.seasonIndex + 1,
    divisionId: divisions[nextIndex]?.id ?? career.divisionId,
    eventIndex: 0,
    entered: false,
    roundScores: [],
    seasonPoints: 0,
  };
};
