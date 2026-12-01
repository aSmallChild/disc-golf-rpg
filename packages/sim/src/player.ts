import { beginnerCharacter, playerFromCharacter, testerCharacter } from './character-player.ts';
import type { OwnedDisc } from './discs.ts';
import type { Modifier } from './modifiers.ts';
import type { TrainingKey } from './training.ts';

/** Planned Shots are unlocked separately by throw length (`ideas/aimed-shots.md`). */
export type PlannedShotKind = 'putt' | 'upshot' | 'drive';

/** Shot shapes for a Planned Shot. Which way they curve depends on the throw type (see `lines.ts`). */
export type ThrowLine = 'straight' | 'hyzer' | 'anhyzer';

/** Players are right-handed for now, so these mean RHBH and RHFH. */
export type ThrowType = 'backhand' | 'forehand';

/** A low-ceiling shot stays under branches, at the cost of distance. */
export type ShotHeight = 'normal' | 'low';

/**
 * What the rolls read about the person throwing. Derived from a `Character` by
 * `playerFromCharacter`; tests may still build one by hand.
 * Skills are golf scores: +2 (Double bogey) is bad, -2 (Eagle) is good.
 */
export type Player = {
  readonly name: string;
  readonly skills: {
    readonly driving: number;
    readonly putting: number;
  };
  /**
   * Luck, golf-scored like the skills (+2 is bad luck). For now it only sways
   * how trees treat the disc; it will touch everything a little later (`ideas/luck.md`).
   */
  readonly luck: number;
  /** Longest Standard Shot in metres. Comes from the Arm attribute. */
  readonly maxRange: number;
  /** Which Planned Shots are unlocked. Comes from the skill tree. */
  readonly plannedShots: readonly PlannedShotKind[];
  /** Which lines a Planned Shot can take. Straight is always there. */
  readonly lines: readonly ThrowLine[];
  /** Which throw types a Planned Shot can use. Backhand is always there. */
  readonly throwTypes: readonly ThrowType[];
  /** Which heights a Planned Shot can use. Normal is always there. */
  readonly shotHeights: readonly ShotHeight[];
  /** Discs in the bag, by id (`discs.ts`). */
  readonly discs?: readonly OwnedDisc[];
  /** Ids of the gear worn, so pre-shot actions know what is on hand (`prep.ts`). */
  readonly carrying?: readonly string[];
  /** Composure attribute (`composure.ts`). Missing means the baseline. */
  readonly composure?: number;
  /** Touch attribute, the dexterity of the game: it steadies a low meter and helps around trees. */
  readonly touch?: number;
  /** What is mastered, out of what is learned: gives a bonus instead of just no penalty (`training.ts`). */
  readonly mastered?: readonly TrainingKey[];
  /** How much of the weather the character notices (`attributes.ts`). Missing means everything. */
  readonly perception?: 0 | 1 | 2;
  /** Modifiers from the character's attributes, skills and gear, as plain data. */
  readonly rules?: readonly Modifier[];
};

/** Clearly bad, but not hopeless (`ideas/skill-scoring.md`). Nothing planned is unlocked yet. */
export const beginner: Player = playerFromCharacter(beginnerCharacter);

/** A beginner with every unlock node bought, for play-testing. Skills stay at beginner level. */
export const tester: Player = playerFromCharacter(testerCharacter);
