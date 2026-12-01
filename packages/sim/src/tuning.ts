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

/** The composure meter (`composure.ts`). All *(suggestion)* numbers. */
export const composureTuning = {
  /** Where a player with the baseline Composure starts, and the least anyone starts at. */
  start: 70,
  startPerPoint: 5,
  startFloor: 30,
  /** Composure resists bad changes (less of each) and lifts good ones (a little more). */
  resistPerPoint: 0.1,
  resistFloor: 0.4,
  resistCeiling: 1.6,
  liftPerPoint: 0.05,
  /** Between holes the meter recovers this much, plus this per Composure point above the baseline. */
  recoverBetweenHoles: 10,
  recoverPerPoint: 2,
  /** Touch softens a low meter: each point above the baseline takes this share off the penalty. */
  touchSoftenPerPoint: 0.12,
  softenFloor: 0.4,
  softenCeiling: 1.3,
  /** What happens, as meter points. */
  cleanRelease: 2,
  wobblyRelease: -2,
  shank: -6,
  missedPutt: -6,
  layUp: 3,
  outOfBounds: -10,
  holed: 5,
  viceName: -2,
  virtueName: 2,
  rainPerLevel: 1,
  darkness: -1,
} as const;

/** Attribute engine numbers (`attributes.ts`). */
export const attributeTuning = {
  armRangePerPoint: ARM_RANGE_PER_POINT,
  /** Strength also helps the throw, less than Arm (the Arm is the throw, Strength is the body behind it). */
  strengthRangePerPoint: 3,
  /** Touch (the dexterity attribute): careful shots around trees. */
  touchTreePerPoint: 2,
  touchChancePerPoint: TOUCH_CHANCE_PER_POINT,
  /** Carry limit in kg: base plus this per Strength point. */
  carryBase: 2,
  carryPerStrength: 1.5,
  /** Perception at which the character notices the weather, and at which they see all of it. */
  perceptionNoticesAt: 3,
  perceptionSeesAllAt: 5,
  /** Attribute checks: base chance, and points per attribute point or difficulty step. */
  checkBase: 50,
  checkPerPoint: 10,
} as const;

/**
 * Nothing is locked, so what a player has not learned costs chance points instead (`untrained.ts`).
 * Placeholders *(suggestion)*: the user asked for "very low chance", not a number.
 */
export const untrainedTuning = {
  /** A Planned Shot kind (putt, upshot, drive) the player has not learned. */
  kind: 45,
  /** Putting is the first thing a player learns, so not knowing a Big Brained Putt costs much less. */
  kindPutt: 15,
  line: 20,
  throwType: 20,
  height: 20,
  /** Mastering what was learned gives this share of what not learning it cost: a birdie earns less than a bogey costs. */
  masteryShare: 0.5,
  /** Aiming past the range: this base, plus this many points per whole range over, up to the cap. */
  beyondRangeBase: 10,
  beyondRangePerRange: 50,
  beyondRangeCap: 60,
} as const;

/**
 * The shot clock (`clock.ts`). One AP is a second. A Big Brained Shot costs more because planning takes
 * time; it is paid back by a better chance. All *(suggestion)* numbers.
 */
export const clockTuning = {
  perThrow: 30,
  standardThrow: 8,
  plannedThrow: 18,
  standardPutt: 4,
  plannedPutt: 12,
  layup: 8,
  /** Pre-shot actions (`prep.ts`). */
  chalkUp: 3,
  windRead: 4,
  rangeFind: 3,
} as const;

/**
 * The landing circle a rangefinder draws (`landingRadius` in `throw.ts`): a clean throw lands within
 * about 2 sigma = 10% of the distance, and the circle grows as the chance falls.
 */
export const landingTuning = {
  cleanSpread: 0.1,
  /** Chance points that double the circle (50 points below a certain throw). */
  pointsPerDoubling: 50,
  minimumMetres: 1.5,
} as const;

/** Discs and brands (`discs.ts`). All *(suggestion)* numbers. */
export const discTuning = {
  /** Kilograms per disc in the bag. */
  weight: 0.17,
  /** List price by mold, before the brand's premium. */
  price: { putter: 12, midrange: 14, driver: 17 },
  /** A disc of this speed changes nothing about range; each speed point above or below moves it this many percent. */
  baseSpeed: 5,
  rangePerSpeed: 4,
  /** Above this speed a disc costs control: points per speed point per stroke the driving is over par. */
  comfortSpeed: 5,
  controlPerSpeedStroke: 1.5,
  putterPutt: 2,
  driverPutt: 4,
  /**
   * Wear (`discs.ts`): points per throw, per tree touched, and per point of the ground's hardness. A disc is
   * about 63% beaten in after `wearScale` points, and a throw that scratches by `noteWear` or more gets a line in the log.
   */
  wearScale: 150,
  wearPerThrow: 0.4,
  wearPerContact: 0.6,
  /** A putt barely wears the disc. */
  wearPerPutt: 0.1,
  wearPerGroundHardness: 0.5,
  noteWear: 1,
  /** A fully beaten in disc is this much more understable than a new one. */
  stabilityLoss: 3,
  /** Sideways bow of the flight per stability point, as a share of the throw. */
  bulgePerStability: 0.015,
  /** A throw out of bounds loses the disc in hand for good with this chance. */
  lossChanceOutOfBounds: 0.35,
  /** Chance points per stability point per m/s of headwind: overstable holds, understable turns over. */
  stabilityPerHeadwind: 0.25,
  /** What the shop gives for a worn disc: the usual share, less this share per point of wear. */
  wornSellPenalty: 0.5,
} as const;

/** Weather (A4). Wind speeds are m/s; chance values are points; range, scatter and roll values are percent. */
export const weatherTuning = {
  /** A new gust level holds for at least this many throws. */
  minGustThrows: 2,
  /** Extra throws a gust can hold on top of the minimum (0 up to this, whole numbers). */
  extraGustThrows: 3,
  gustSequenceLength: 18,
  gustMin: 0.6,
  gustMax: 1.4,
  /** The wind direction wanders this far (radians) either side of the prevailing one. */
  directionJitter: 0.4,
  /** Share of rainy holes that get heavy rain. */
  heavyRainShare: 0.3,
  /** Hilltops: wind gains this share per metre above the hole's mean height, up to the cap. */
  hillGainPerMetre: 0.04,
  hillGainCap: 0.5,
  /** Shelter: trees upwind within this many metres each cut the wind, down to a floor. */
  shelterRadius: 15,
  shelterPerTree: 0.15,
  shelterFloor: 0.4,
  /** Below this component (m/s) a wind is not worth a line in the breakdown. */
  windMention: 0.5,
  /** A wind read aims a better line: this share of what the wind costs in chance and spread comes back. */
  windReadShare: 0.5,
  /** The line a wind read bows into a crosswind: share of the throw per m/s, and its cap. */
  windReadBow: 0.01,
  windReadBowCap: 0.12,
  headwindChance: 2,
  headwindRange: 3,
  tailwindRange: 2,
  crosswindChance: 1.5,
  crosswindScatter: 4,
  rainRelease: 3,
  rainPutt: 2,
  rainRollOut: -20,
  duskRelease: 3,
  duskPutt: 2,
  nightRelease: 8,
  nightPutt: 5,
} as const;
