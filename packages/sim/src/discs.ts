import type { Character } from './character.ts';
import { type ConditionTest, conditionHolds, describeTest } from './conditions.ts';
import type { ItemHook } from './gear.ts';
import type { Modifier, ModifierKind, RollContext, RollKind } from './modifiers.ts';
import { STARTING_SKILL, discTuning as tune } from './tuning.ts';

/**
 * Discs and brands (`ideas/disc-brands.md`, `ideas/disc-schema.md`; both drafts, built on the user's
 * request 2026-12-01, so every number is a *(suggestion)*).
 *
 * Every brand has a theme, and the theme is a short list of hooks that apply whenever one of its discs
 * is the selected one. Brand names are a pun or a one-letter change of a real brand. A disc adds its own
 * numbers on top: speed buys range and costs control, and the mold decides how it putts.
 *
 * Name tone (`vice`, `virtue`, `science`) is stored but has no effect yet: it waits for Faith,
 * Composure and Intelligence (`ideas/disc-brands.md`).
 */

export type DiscId = string;
export type DiscType = 'putter' | 'midrange' | 'driver';
export type NameTone = 'neutral' | 'vice' | 'virtue' | 'science';

export type Brand = {
  readonly id: string;
  readonly name: string;
  /** The real brand it is a pun on, for the shop's wink. */
  readonly pun: string;
  readonly theme: string;
  readonly blurb: string;
  readonly hooks: readonly ItemHook[];
  /** Added to the list price of every disc. */
  readonly premium: number;
};

export type Disc = {
  readonly id: DiscId;
  readonly name: string;
  readonly brand: string;
  readonly type: DiscType;
  /** The usual flight numbers: speed, glide, turn, fade. */
  readonly speed: number;
  readonly glide: number;
  readonly turn: number;
  readonly fade: number;
  readonly tone: NameTone;
};

const hot: ConditionTest = { minTemperature: 25 };
const wind: ConditionTest = { minWind: 6 };
const wet: ConditionTest = { minRain: 1 };
const dark: ConditionTest = { timeOfDay: ['dusk', 'night'] };

export const brands: readonly Brand[] = [
  {
    id: 'attitude-64',
    name: 'Attitude 64',
    pun: 'Latitude 64',
    theme: 'Smooth',
    blurb: 'Soft, forgiving plastic that glides. Easy to throw, a little short.',
    premium: 3,
    hooks: [
      { roll: 'release', kind: 'chance', value: 2, label: 'smooth glide' },
      { roll: 'release', kind: 'distance', value: -3, label: 'soft plastic droops' },
    ],
  },
  {
    id: 'nova',
    name: 'Nova',
    pun: 'Innova',
    theme: 'Newcomer',
    blurb: 'Made for people who are just starting. Helps a lot at first, and less as you improve.',
    premium: 0,
    hooks: [
      {
        roll: 'release',
        kind: 'chance',
        value: 4,
        label: 'beginner friendly',
        skill: 'driving',
        perStroke: -2,
      },
      {
        roll: 'putt',
        kind: 'chance',
        value: 3,
        label: 'beginner friendly',
        skill: 'putting',
        perStroke: -1.5,
      },
      { roll: 'release', kind: 'distance', value: -3, label: 'nothing to grow into' },
    ],
  },
  {
    id: 'dynamite',
    name: 'Dynamite Discs',
    pun: 'Dynamic Discs',
    theme: 'Boom',
    blurb: 'Built to go off. Extra distance and extra mess.',
    premium: 0,
    hooks: [
      { roll: 'release', kind: 'distance', value: 8, label: 'explosive' },
      { roll: 'release', kind: 'scatter', value: 8, label: 'wild' },
    ],
  },
  {
    id: 'discrift',
    name: 'Discrift',
    pun: 'Discraft',
    theme: 'Grippy',
    blurb: 'Tacky plastic that holds on when everything is wet. Sticky when it is hot.',
    premium: 0,
    hooks: [
      { roll: 'release', kind: 'chance', value: 3, label: 'tacky in the wet', when: wet },
      { roll: 'putt', kind: 'chance', value: 2, label: 'tacky in the wet', when: wet },
      { roll: 'release', kind: 'chance', value: -3, label: 'sticks to hot hands', when: hot },
    ],
  },
  {
    id: 'kastaplot',
    name: 'Kastaplot',
    pun: 'Kastaplast',
    theme: 'Anchor',
    blurb: 'Stiff and stable. It keeps its line when the wind picks up, and gives up some reach for it.',
    premium: 0,
    hooks: [
      { roll: 'release', kind: 'chance', value: 3, label: 'holds its line in wind', when: wind },
      { roll: 'release', kind: 'distance', value: -4, label: 'stiff and heavy' },
    ],
  },
  {
    id: 'axiomatic',
    name: 'Axiomatic',
    pun: 'Axiom',
    theme: 'Science',
    blurb: 'Precise, sciency, and a bit lost when the light goes.',
    premium: 3,
    hooks: [
      { roll: 'release', kind: 'scatter', value: -8, label: 'precise' },
      { roll: 'putt', kind: 'chance', value: 2, label: 'precise' },
      { roll: 'release', kind: 'chance', value: -3, label: "can't read the numbers", when: dark },
    ],
  },
];

const disc = (
  id: string,
  name: string,
  brand: string,
  type: DiscType,
  flight: readonly [speed: number, glide: number, turn: number, fade: number],
  tone: NameTone = 'neutral',
): Disc => ({
  id,
  name,
  brand,
  type,
  speed: flight[0],
  glide: flight[1],
  turn: flight[2],
  fade: flight[3],
  tone,
});

export const discCatalogue: readonly Disc[] = [
  disc('faith', 'Faith', 'attitude-64', 'putter', [3, 4, 0, 1], 'virtue'),
  disc('dash', 'Dash', 'attitude-64', 'midrange', [5, 5, -1, 1]),
  disc('soar', 'Soar', 'attitude-64', 'driver', [10, 6, -2, 2]),
  disc('rookie', 'Rookie', 'nova', 'putter', [2, 3, 0, 1]),
  disc('pilot', 'Pilot', 'nova', 'midrange', [4, 4, -1, 1]),
  disc('honor', 'Honor', 'nova', 'driver', [9, 5, -1, 3], 'virtue'),
  disc('fuse', 'Fuse', 'dynamite', 'putter', [3, 3, 0, 2]),
  disc('boomstick', 'Boomstick', 'dynamite', 'driver', [11, 5, -2, 2]),
  disc('destroyer', 'Destroyer', 'dynamite', 'driver', [12, 5, -1, 3], 'vice'),
  disc('tack', 'Tack', 'discrift', 'putter', [3, 3, 0, 2]),
  disc('mudslinger', 'Mudslinger', 'discrift', 'midrange', [5, 4, -1, 2]),
  disc('wraith', 'Wraith', 'discrift', 'driver', [11, 6, -2, 2], 'vice'),
  disc('plot', 'Plot', 'kastaplot', 'putter', [2, 3, 0, 2]),
  disc('anchor', 'Anchor', 'kastaplot', 'midrange', [5, 3, 0, 3]),
  disc('keel', 'Keel', 'kastaplot', 'driver', [9, 4, 0, 4]),
  disc('postulate', 'Postulate', 'axiomatic', 'putter', [3, 3, 0, 2], 'science'),
  disc('theorem', 'Theorem', 'axiomatic', 'midrange', [5, 5, -1, 1], 'science'),
  disc('quantum', 'Quantum', 'axiomatic', 'driver', [10, 5, -2, 2], 'science'),
  disc('envy', 'Envy', 'axiomatic', 'putter', [2, 3, 0, 1], 'vice'),
];

export const discById = (id: DiscId | undefined): Disc | undefined =>
  id === undefined ? undefined : discCatalogue.find((candidate) => candidate.id === id);

export const brandById = (id: string): Brand | undefined => brands.find((brand) => brand.id === id);

export const brandOf = (candidate: Disc): Brand | undefined => brandById(candidate.brand);

/** Kilograms one disc adds to what is carried. */
export const DISC_WEIGHT = tune.weight;

const listPrice: Readonly<Record<DiscType, number>> = tune.price;

export const discPrice = (candidate: Disc): number =>
  listPrice[candidate.type] + (brandOf(candidate)?.premium ?? 0);

export const discCount = (character: Character): number => character.discs?.length ?? 0;

export const discWeight = (character: Character): number => discCount(character) * DISC_WEIGHT;

const skillLevel = (context: RollContext, skill: NonNullable<ItemHook['skill']>): number =>
  skill === 'luck' ? context.player.luck : context.player.skills[skill];

const hookModifier = (context: RollContext, candidate: Disc, brand: Brand, hook: ItemHook): Modifier => {
  const better = hook.skill ? Math.max(0, STARTING_SKILL - skillLevel(context, hook.skill)) : 0;
  const value = Math.round(hook.value + (hook.perStroke ?? 0) * better);
  // A player who cannot tell the weather cannot tell why this disc behaved either.
  const vague = hook.when !== undefined && (context.player.perception ?? 2) === 0;
  return {
    roll: hook.roll,
    kind: hook.kind,
    source: `disc:${candidate.id}`,
    label: vague
      ? `${candidate.name} (something about the weather, you can't tell what)`
      : `${candidate.name} (${brand.name}: ${hook.label})`,
    value,
  };
};

/**
 * What the selected disc does to this roll. Called by `characterSource`, so every roll that reads the
 * character reads the disc too. No disc selected (the house disc) changes nothing.
 */
export const discModifiers = (context: RollContext): readonly Modifier[] => {
  const picked = discById(context.env.disc);
  if (!picked) return [];
  const brand = brandOf(picked);
  const own = (roll: RollKind, kind: ModifierKind, label: string, value: number): Modifier => ({
    roll,
    kind,
    source: `disc:${picked.id}`,
    label: `${picked.name} (${label})`,
    value,
  });
  const throwing =
    context.roll === 'release'
      ? [
          own(
            'release',
            'distance',
            `speed ${picked.speed}`,
            (picked.speed - tune.baseSpeed) * tune.rangePerSpeed,
          ),
          ...(() => {
            // Fast discs need an arm and a technique: the worse the driving, the more they cost.
            const lost = Math.round(
              Math.max(0, picked.speed - tune.comfortSpeed) *
                Math.max(0, context.player.skills.driving) *
                tune.controlPerSpeedStroke,
            );
            return lost > 0 ? [own('release', 'chance', 'too fast for your arm', -lost)] : [];
          })(),
        ].filter((modifier) => modifier.value !== 0)
      : [];
  const putting =
    context.roll === 'putt'
      ? picked.type === 'putter'
        ? [own('putt', 'chance', 'putter grip', tune.putterPutt)]
        : picked.type === 'driver'
          ? [own('putt', 'chance', 'a driver is a poor putter', -tune.driverPutt)]
          : []
      : [];
  const themed = brand
    ? brand.hooks
        .filter((hook) => hook.roll === context.roll && conditionHolds(hook.when, context.env.conditions))
        .map((hook) => hookModifier(context, picked, brand, hook))
    : [];
  return [...throwing, ...putting, ...themed];
};

const signed = (value: number): string => (value > 0 ? `+${value}` : `${value}`);

const hookLine = (hook: ItemHook): string => {
  const when = hook.when ? ` ${describeTest(hook.when)}` : '';
  const what =
    hook.kind === 'chance'
      ? `${signed(hook.value)} chance on ${hook.roll === 'putt' ? 'putts' : 'throws'}`
      : hook.kind === 'distance'
        ? `${signed(hook.value)}% range`
        : `${signed(hook.value)}% scatter`;
  const fade = hook.perStroke && hook.skill ? `, less as your ${hook.skill} improves` : '';
  return `${what}${when} (${hook.label})${fade}`;
};

/** Tooltip lines from the data, so the text cannot drift from the rules. */
export const discEffects = (id: DiscId): readonly string[] => {
  const picked = discById(id);
  const brand = picked ? brandOf(picked) : undefined;
  if (!picked || !brand) return [];
  const range = (picked.speed - tune.baseSpeed) * tune.rangePerSpeed;
  return [
    `${signed(range)}% range for speed ${picked.speed}${picked.speed > tune.comfortSpeed ? ', and harder to control while your driving is above par' : ''}`,
    ...(picked.type === 'putter' ? [`${signed(tune.putterPutt)} chance on putts (putter grip)`] : []),
    ...(picked.type === 'driver'
      ? [`${signed(-tune.driverPutt)} chance on putts (a driver is a poor putter)`]
      : []),
    ...brand.hooks.map(hookLine),
  ];
};
