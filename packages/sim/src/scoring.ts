/**
 * Skills use disc golf scoring: above par (positive) is bad, below par is good.
 * New players start above par (`ideas/skill-scoring.md`).
 */
export type GolfScore = -3 | -2 | -1 | 0 | 1 | 2 | 3;

export const GOLF_SCORES: readonly GolfScore[] = [3, 2, 1, 0, -1, -2, -3];

const labels: Record<GolfScore, string> = {
  3: 'Triple bogey',
  2: 'Double bogey',
  1: 'Bogey',
  0: 'Par',
  [-1]: 'Birdie',
  [-2]: 'Eagle',
  [-3]: 'Albatross',
};

export const golfScoreLabel = (score: number): string => {
  const clamped = Math.max(-3, Math.min(3, Math.round(score))) as GolfScore;
  return labels[clamped];
};

/**
 * Share of a bad score's points that the same score below par gives back. In disc golf a bogey
 * is a bigger set back than a birdie is an advantage. *(suggestion)* number.
 */
export const GOOD_SIDE_SHARE = 0.6;

/** Chance points for a golf score: `step` per stroke over par, `GOOD_SIDE_SHARE` of that per stroke under. */
export const golfPoints = (score: number, step: number): number =>
  Math.round(score > 0 ? -score * step : -score * step * GOOD_SIDE_SHARE) || 0;

/** "+2", "E" (even), "-1". */
export const formatScore = (score: number): string =>
  score === 0 ? 'E' : score > 0 ? `+${score}` : `${score}`;

/** Label for a hole result relative to par, e.g. 4 strokes on a par 3 is "Bogey"; 8 is "+5". */
export const holeResultLabel = (strokes: number, par: number): string =>
  strokes === 1
    ? 'Ace'
    : Math.abs(strokes - par) > 3
      ? formatScore(strokes - par)
      : golfScoreLabel(strokes - par);
