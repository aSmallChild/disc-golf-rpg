import type { AttributeId, Character } from './character.ts';
import { chanceFrom, type Reason, type ThrowEvent } from './events.ts';
import type { Modifier, ModifierKind, RollKind } from './modifiers.ts';
import { type Rng, rollD100 } from './rng.ts';
import { ATTRIBUTE_BASELINE, attributeTuning as tune } from './tuning.ts';

/**
 * The attribute engine. What each attribute does lives in one table (`attributeEffects`), and the
 * rest of the sim asks this module instead of reading attributes directly. The attribute list and
 * every number are *(suggestion)* until the user reviews them (`ideas/character-stats.md`), so
 * renaming or retuning one means editing this table and `AttributeId`, nothing else.
 */

/** Display names. Edit here when the attribute review renames something. */
export const attributeLabels: Readonly<Record<AttributeId, string>> = {
  arm: 'Arm',
  touch: 'Touch',
  strength: 'Strength',
  perception: 'Perception',
  composure: 'Composure',
  stamina: 'Stamina',
  swagger: 'Swagger',
  discIq: 'Disc IQ',
};

export type AttributeEffect =
  /** Moves a roll: `perPoint` for every point away from the baseline, named after the attribute. */
  | {
      readonly attribute: AttributeId;
      readonly kind: 'modifier';
      readonly rolls: readonly RollKind[];
      readonly modifier: ModifierKind;
      readonly perPoint: number;
    }
  /** Longest Standard Shot, in metres, per point away from the baseline. */
  | { readonly attribute: AttributeId; readonly kind: 'range'; readonly perPoint: number }
  /** How much the character can carry: `base` plus `perPoint` for every point of the attribute. */
  | {
      readonly attribute: AttributeId;
      readonly kind: 'carry';
      readonly base: number;
      readonly perPoint: number;
    }
  /** How much of the world the character notices: 0 vague, 1 notices, 2 sees everything. */
  | {
      readonly attribute: AttributeId;
      readonly kind: 'perception';
      readonly noticesAt: number;
      readonly seesAllAt: number;
    }
  /** The composure meter (`composure.ts`): where it starts, how hard bad things hit, how fast it recovers. */
  | { readonly attribute: AttributeId; readonly kind: 'composure' }
  /** Does nothing yet. Listed so the review can see which attributes still wait for a system. */
  | { readonly attribute: AttributeId; readonly kind: 'reserved'; readonly waitingFor: string };

export const attributeEffects: readonly AttributeEffect[] = [
  { attribute: 'arm', kind: 'range', perPoint: tune.armRangePerPoint },
  {
    attribute: 'touch',
    kind: 'modifier',
    rolls: ['release', 'putt'],
    modifier: 'chance',
    perPoint: tune.touchChancePerPoint,
  },
  { attribute: 'strength', kind: 'carry', base: tune.carryBase, perPoint: tune.carryPerStrength },
  { attribute: 'strength', kind: 'range', perPoint: tune.strengthRangePerPoint },
  {
    attribute: 'touch',
    kind: 'modifier',
    rolls: ['tree'],
    modifier: 'chance',
    perPoint: tune.touchTreePerPoint,
  },
  {
    attribute: 'perception',
    kind: 'perception',
    noticesAt: tune.perceptionNoticesAt,
    seesAllAt: tune.perceptionSeesAllAt,
  },
  { attribute: 'composure', kind: 'composure' },
  { attribute: 'stamina', kind: 'reserved', waitingFor: 'shot clock and heat' },
  { attribute: 'swagger', kind: 'reserved', waitingFor: 'tilt and crowds' },
  { attribute: 'discIq', kind: 'reserved', waitingFor: 'disc schema' },
];

export const attributeLevel = (character: Character, id: AttributeId): number => character.attributes[id];

/** Points above (+) or below (-) the baseline, which is the "does nothing" value. */
export const attributeDelta = (character: Character, id: AttributeId): number =>
  character.attributes[id] - ATTRIBUTE_BASELINE;

/** Roll modifiers from attributes, one per roll an effect names. Zero effects are left out. */
export const attributeModifiers = (character: Character): readonly Modifier[] =>
  attributeEffects.flatMap((effect) => {
    if (effect.kind !== 'modifier') return [];
    const delta = attributeDelta(character, effect.attribute);
    if (delta === 0) return [];
    const label = `${attributeLabels[effect.attribute]} (${attributeLevel(character, effect.attribute)})`;
    return effect.rolls.map(
      (roll): Modifier => ({
        roll,
        kind: effect.modifier,
        source: `attribute:${effect.attribute}`,
        label,
        value: delta * effect.perPoint,
      }),
    );
  });

/** Metres added to (or taken from) the Standard Shot range. */
export const rangeAdjustment = (character: Character): number =>
  attributeEffects.reduce(
    (sum, effect) =>
      effect.kind === 'range' ? sum + attributeDelta(character, effect.attribute) * effect.perPoint : sum,
    0,
  );

/** Weight (kg) the character can carry. Based on Strength *(suggestion)*. */
export const carryCapacity = (character: Character): number =>
  attributeEffects.reduce(
    (sum, effect) =>
      effect.kind === 'carry'
        ? sum + effect.base + attributeLevel(character, effect.attribute) * effect.perPoint
        : sum,
    0,
  );

export type Perception = 0 | 1 | 2;

/** The best perception any effect gives: the character sees as much as their sharpest attribute allows. */
export const perceptionOf = (character: Character): Perception =>
  attributeEffects.reduce<Perception>((best, effect) => {
    if (effect.kind !== 'perception') return best;
    const level = attributeLevel(character, effect.attribute);
    const here: Perception = level >= effect.seesAllAt ? 2 : level >= effect.noticesAt ? 1 : 0;
    return Math.max(best, here) as Perception;
  }, 0);

/** Chance to pass a check on `attribute` against `difficulty` (0 is average, each step moves 10 points). */
export const attributeCheckReasons = (
  character: Character,
  attribute: AttributeId,
  difficulty = 0,
): readonly Reason[] => [
  { source: 'Base chance', value: tune.checkBase },
  {
    source: `${attributeLabels[attribute]} (${attributeLevel(character, attribute)})`,
    value: attributeDelta(character, attribute) * tune.checkPerPoint,
  },
  ...(difficulty === 0
    ? []
    : [{ source: `Difficulty ${difficulty}`, value: -difficulty * tune.checkPerPoint }]),
];

export const attributeCheckChance = (character: Character, attribute: AttributeId, difficulty = 0): number =>
  chanceFrom(attributeCheckReasons(character, attribute, difficulty), 5, 95);

export type AttributeCheck = {
  readonly success: boolean;
  /** A normal check event, so the log shows the reasons like any other roll. */
  readonly event: ThrowEvent;
  readonly rng: Rng;
};

/**
 * A d100 check of one attribute, with reasons. Anything that wants "does the character notice,
 * manage, resist ..." uses this, so attributes influence play the same transparent way skills do.
 */
export const rollAttributeCheck = (
  character: Character,
  attribute: AttributeId,
  label: string,
  rng: Rng,
  difficulty = 0,
): AttributeCheck => {
  const reasons = attributeCheckReasons(character, attribute, difficulty);
  const chance = chanceFrom(reasons, 5, 95);
  const [roll, next] = rollD100(rng);
  const success = roll <= chance;
  return {
    success,
    rng: next,
    event: {
      type: 'check',
      label,
      chance,
      roll,
      outcome: success ? 'Passed' : 'Failed',
      success,
      reasons,
    },
  };
};
