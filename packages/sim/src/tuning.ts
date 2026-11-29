/**
 * Numbers for the character, skill, gear and weather rules, in one place.
 * Everything here is a *(suggestion)* until the user reviews it (see the open questions in plans/notes a1 to a4).
 */

/** An attribute at this value does nothing. Above helps, below hurts. */
export const ATTRIBUTE_BASELINE = 2;
/** Metres of Standard Shot range per Arm point away from the baseline. */
export const ARM_RANGE_PER_POINT = 6;
/** Chance points per Touch point away from the baseline, on releases and putts. */
export const TOUCH_CHANCE_PER_POINT = 3;
/** Chance points a skill level is worth when a node is a plain bonus rather than a golf-score step. */
export const SKILL_POINTS_PER_STROKE = 5;
/** Golf-scored skills of a fresh character (`ideas/skill-scoring.md`). */
export const STARTING_SKILL = 2;
export const STARTING_MAX_RANGE = 110;
