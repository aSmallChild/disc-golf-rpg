import { type Hole, type Surface, surfaceDiscWear } from '@dgrpg/course-format';
import type { Character } from './character.ts';
import { type ConditionTest, conditionHolds, describeTest } from './conditions.ts';
import type { ItemHook } from './gear.ts';
import type { Modifier, ModifierKind, RollContext, RollKind } from './modifiers.ts';
import type { Player } from './player.ts';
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

/**
 * A disc in a bag. Duplicates of a model are separate discs, each with its own `wear`, so one can be
 * beaten in while another is new (`ideas/disc-durability.md`).
 */
export type OwnedDisc = {
  /** Unique in the bag: `dash-1`. This is what a round holds in hand. */
  readonly uid: string;
  readonly model: DiscId;
  /** Wear points. See `beatIn`: a disc changes slowly, and gets more understable. */
  readonly wear: number;
};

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
  /**
   * How it really flies, hidden from the player: below 0 understable, 0 stable for its mold, above 0 overstable.
   * The flight numbers are a rough guide stamped on the disc and never change. This is what changes as it
   * wears (`stabilityOf`), and it need not agree with the numbers.
   */
  readonly stability: number;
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
  stability: number,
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
  stability,
  tone,
});

export const discCatalogue: readonly Disc[] = [
  // The flight numbers are a rough guide. The last number before the tone is how it really flies.
  disc('faith', 'Faith', 'attitude-64', 'putter', [3, 4, 0, 1], -0.3, 'virtue'),
  disc('dash', 'Dash', 'attitude-64', 'midrange', [5, 5, -1, 1], -1.2),
  disc('soar', 'Soar', 'attitude-64', 'driver', [10, 6, -2, 2], -1.5),
  disc('rookie', 'Rookie', 'nova', 'putter', [2, 3, 0, 1], 0),
  disc('pilot', 'Pilot', 'nova', 'midrange', [4, 4, -1, 1], -1),
  disc('honor', 'Honor', 'nova', 'driver', [9, 5, -1, 3], 0.8, 'virtue'),
  disc('fuse', 'Fuse', 'dynamite', 'putter', [3, 3, 0, 2], 0.6),
  disc('boomstick', 'Boomstick', 'dynamite', 'driver', [11, 5, -2, 2], -0.8),
  disc('destroyer', 'Destroyer', 'dynamite', 'driver', [12, 5, -1, 3], 1.4, 'vice'),
  disc('tack', 'Tack', 'discrift', 'putter', [3, 3, 0, 2], 0.2),
  disc('mudslinger', 'Mudslinger', 'discrift', 'midrange', [5, 4, -1, 2], -0.6),
  disc('wraith', 'Wraith', 'discrift', 'driver', [11, 6, -2, 2], -1.2, 'vice'),
  disc('plot', 'Plot', 'kastaplot', 'putter', [2, 3, 0, 2], 0.9),
  disc('anchor', 'Anchor', 'kastaplot', 'midrange', [5, 3, 0, 3], 1.5),
  disc('keel', 'Keel', 'kastaplot', 'driver', [9, 4, 0, 4], 2.2),
  disc('postulate', 'Postulate', 'axiomatic', 'putter', [3, 3, 0, 2], 0.4, 'science'),
  disc('theorem', 'Theorem', 'axiomatic', 'midrange', [5, 5, -1, 1], -1.4, 'science'),
  disc('quantum', 'Quantum', 'axiomatic', 'driver', [10, 5, -2, 2], -1.1, 'science'),
  disc('envy', 'Envy', 'axiomatic', 'putter', [2, 3, 0, 1], -0.2, 'vice'),
];

/** The disc a character finds, outside any gameplay: a stable mid with no phone number on the back. */
const starterModel: Disc = disc('unmarked-mid', 'Unmarked midrange', 'unmarked', 'midrange', [5, 4, 0, 2], 0);

/** Not sold: it has no brand, so it has no theme. */
export const unmarkedBrand: Brand = {
  id: 'unmarked',
  name: 'No name',
  pun: '',
  theme: 'Found',
  blurb: 'No brand and no phone number on the back. Somebody lost it years ago, and it still flies straight.',
  hooks: [],
  premium: 0,
};

/** What a new character starts with: one old disc, already in the bag. */
export const starterDiscs: readonly OwnedDisc[] = [{ uid: 'unmarked-mid-1', model: 'unmarked-mid', wear: 0 }];

export const discById = (id: DiscId | undefined): Disc | undefined =>
  id === undefined
    ? undefined
    : id === starterModel.id
      ? starterModel
      : discCatalogue.find((candidate) => candidate.id === id);

export const brandById = (id: string): Brand | undefined =>
  id === unmarkedBrand.id ? unmarkedBrand : brands.find((brand) => brand.id === id);

export const brandOf = (candidate: Disc): Brand | undefined => brandById(candidate.brand);

/** Kilograms one disc adds to what is carried. */
export const DISC_WEIGHT = tune.weight;

const listPrice: Readonly<Record<DiscType, number>> = tune.price;

export const discPrice = (candidate: Disc): number =>
  listPrice[candidate.type] + (brandOf(candidate)?.premium ?? 0);

export const discCount = (character: Character): number => character.discs?.length ?? 0;

export const discWeight = (character: Character): number => discCount(character) * DISC_WEIGHT;

/** A uid not yet used in the bag: `dash-1`, `dash-2`, ... */
export const nextUid = (owned: readonly OwnedDisc[], model: DiscId): string => {
  const taken = new Set(owned.map((disc) => disc.uid));
  const free = (n: number): string => (taken.has(`${model}-${n}`) ? free(n + 1) : `${model}-${n}`);
  return free(1);
};

/**
 * Discs from an older save were plain ids. They become unworn discs of that model, so nothing is lost.
 * Anything that is neither is dropped.
 */
export const normaliseDiscs = (raw: unknown): readonly OwnedDisc[] => {
  // A list built up inside one function: each plain id needs to see the uids already given out.
  const owned: OwnedDisc[] = [];
  for (const entry of Array.isArray(raw) ? raw : []) {
    if (typeof entry === 'string') {
      owned.push({ uid: nextUid(owned, entry), model: entry, wear: 0 });
    } else if (
      typeof entry === 'object' &&
      entry !== null &&
      typeof (entry as OwnedDisc).uid === 'string' &&
      typeof (entry as OwnedDisc).model === 'string'
    ) {
      const { uid, model, wear } = entry as OwnedDisc;
      owned.push({ uid, model, wear: typeof wear === 'number' && wear >= 0 ? wear : 0 });
    }
  }
  return owned;
};

/**
 * How beaten in a disc is, 0 (new) up to 1: a curve that moves quickly at first and then slows, so a
 * disc lasts a long time and changes slowly (`ideas/disc-durability.md`).
 */
export const beatIn = (wear: number): number => 1 - Math.exp(-Math.max(0, wear) / tune.wearScale);

/** The numbers stamped on a disc. They are a rough guide and never change as it wears. */
export type Flight = {
  readonly speed: number;
  readonly glide: number;
  readonly turn: number;
  readonly fade: number;
};

/** What a disc is worth next to a new one: a beaten-in disc sells for less. */
export const wornPriceFactor = (wear: number): number => 1 - beatIn(wear) * tune.wornSellPenalty;

export const flightOf = (model: Disc): Flight => ({
  speed: model.speed,
  glide: model.glide,
  turn: model.turn,
  fade: model.fade,
});

/**
 * How the disc really flies now: its own hidden stability, less as it is beaten in. So a disc grows
 * understable whatever its numbers say, and two discs with the same numbers can fly differently.
 */
export const stabilityOf = (model: Disc, wear: number): number =>
  model.stability - beatIn(wear) * tune.stabilityLoss;

/** How far a disc bows sideways on its own, as a fraction of the throw (+ = right of the throw, backhand). */
export const discBulge = (stability: number): number => stability * tune.bulgePerStability;

/** How a thrown disc feels. The shop does not say this: you only learn it by throwing the disc. */
export const stabilityWord = (stability: number): string =>
  stability > 1.2
    ? 'overstable'
    : stability > 0.4
      ? 'a little overstable'
      : stability >= -0.4
        ? 'stable'
        : stability >= -1.2
          ? 'a little understable'
          : 'understable';

export type HeldDisc = {
  readonly owned: OwnedDisc;
  readonly model: Disc;
  /** The stamped numbers. */
  readonly flight: Flight;
  /** The real stability today. */
  readonly stability: number;
};

/** The disc in hand, as the player's bag has it right now. */
export const heldDisc = (player: Pick<Player, 'discs'>, uid: string | undefined): HeldDisc | undefined => {
  const owned = uid === undefined ? undefined : player.discs?.find((candidate) => candidate.uid === uid);
  const model = owned ? discById(owned.model) : undefined;
  return owned && model
    ? { owned, model, flight: flightOf(model), stability: stabilityOf(model, owned.wear) }
    : undefined;
};

/** A copy of the player with the disc worn by `amount`. */
export const wearDisc = (player: Player, uid: string | undefined, amount: number): Player =>
  uid === undefined || amount <= 0
    ? player
    : {
        ...player,
        discs: (player.discs ?? []).map((disc) =>
          disc.uid === uid ? { ...disc, wear: disc.wear + amount } : disc,
        ),
      };

/** The surface under a point, from the hole's surface grid. */
export const surfaceAt = (hole: Hole, [x, z]: readonly [number, number]): Surface => {
  const { columns, rows, cellSize, values } = hole.surface;
  const column = Math.min(columns - 1, Math.max(0, Math.round(x / cellSize)));
  const row = Math.min(rows - 1, Math.max(0, Math.round(z / cellSize)));
  return values[row * columns + column] ?? 'fairway';
};

/**
 * What one throw does to the disc (`ideas/disc-durability.md`): every throw a little, each tree it hit
 * more, and a hard landing (road, gravel) a lot. The note is for the log when the loss was unusually large.
 */
export const throwWear = (
  hole: Hole,
  landing: readonly [number, number],
  contacts: number,
): { readonly amount: number; readonly note: boolean } => {
  const ground = surfaceDiscWear[surfaceAt(hole, landing)] * tune.wearPerGroundHardness;
  const amount = tune.wearPerThrow + contacts * tune.wearPerContact + ground;
  return { amount, note: ground >= tune.noteWear || contacts >= 2 };
};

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
 * What the disc in hand does to this roll. Called by `characterSource`, so every roll that reads the
 * character reads the disc too. No disc in hand (the house disc) changes nothing.
 */
export const discModifiers = (context: RollContext): readonly Modifier[] => {
  const held = heldDisc(context.player, context.env.disc);
  if (!held) return [];
  const picked = held.model;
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

/**
 * Tooltip lines for a model, from the data, so the text cannot drift from the rules. The stamped numbers
 * are a rough guide. How it feels (`known`) is only told once the player has thrown that disc.
 */
export const discEffects = (id: DiscId, wear = 0, known = false): readonly string[] => {
  const picked = discById(id);
  const brand = picked ? brandOf(picked) : undefined;
  if (!picked || !brand) return [];
  const range = (picked.speed - tune.baseSpeed) * tune.rangePerSpeed;
  return [
    known
      ? `Feels ${stabilityWord(stabilityOf(picked, wear))}${wear > 0 ? `, beaten in ${Math.round(beatIn(wear) * 100)}%` : ''} (the numbers are only a rough guide)`
      : 'Flight numbers are a rough guide: you learn how it really flies by throwing it',
    `${signed(range)}% range for speed ${picked.speed}${picked.speed > tune.comfortSpeed ? ', and harder to control while your driving is above par' : ''}`,
    ...(picked.type === 'putter' ? [`${signed(tune.putterPutt)} chance on putts (putter grip)`] : []),
    ...(picked.type === 'driver'
      ? [`${signed(-tune.driverPutt)} chance on putts (a driver is a poor putter)`]
      : []),
    ...brand.hooks.map(hookLine),
  ];
};
