/**
 * Every number path B invented lives here, so they are easy to find and change.
 * All are *(suggestion)*s listed in the open questions of their notes.
 */
export const careerData = {
  /** b4-shop: money a new character starts with. */
  startingMoney: 100,
  /** b3-skills: skill points a new character starts with, since no source of points is accepted yet. */
  startingSkillPoints: 3,
  /** b4-shop: share of the price paid back when selling. */
  sellRate: 0.5,
  /** b4-shop: price drop per Swagger point above the default of 2, and its cap. */
  swaggerDiscountPerPoint: 0.02,
  swaggerDiscountCap: 0.2,
  /** b2: longest character name. */
  maxNameLength: 24,
} as const;
