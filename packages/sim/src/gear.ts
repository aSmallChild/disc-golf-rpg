import { carryCapacity } from './attributes.ts';
import type { Character, ItemId, ItemSlot, ItemSummary } from './character.ts';
import { type ConditionTest, describeTest } from './conditions.ts';
import { discWeight } from './discs.ts';
import type { Modifier, ModifierKind, RollKind } from './modifiers.ts';
import type { Refusal } from './planned.ts';
import { type PrepId, prepById } from './prep.ts';
import { type GolfSkill, skillLevelsOf } from './skill-tree.ts';
import { STARTING_SKILL } from './tuning.ts';

/**
 * Gear. Every item has two or more hooks and a trade-off (`ideas/item-design-principle.md`).
 * The catalogue is a *(suggestion)*: the gear ideas are drafts and every number is a placeholder.
 */

export type ItemHook = {
  readonly roll: RollKind;
  readonly kind: ModifierKind;
  readonly value: number;
  /** Short name for the breakdown and tooltip, e.g. "dry grip". */
  readonly label: string;
  readonly when?: ConditionTest;
  /** Only works on a throw that began with this pre-shot action (`prep.ts`). */
  readonly requires?: PrepId;
  /** The golf-scored skill that decides how well this hook works. */
  readonly skill?: GolfSkill;
  /** Added to `value` for every stroke better than a beginner in `skill` (higher skill, bigger benefit). */
  readonly perStroke?: number;
  /** At this golf score or worse (higher) in `skill` the hook uses `value` instead: gear can backfire. */
  readonly backfire?: { readonly atOrAbove: number; readonly value: number };
};

export type Item = ItemSummary & {
  /** Kilograms. What you can carry depends on Strength (`carryCapacity` in `attributes.ts`). */
  readonly weight: number;
  readonly hooks: readonly ItemHook[];
  readonly tradeOff: string;
};

const sun: ConditionTest = { timeOfDay: ['day'], maxRain: 0 };
const rain: ConditionTest = { minRain: 1 };

/** Added 2026-12-01 on the user's request (`ideas/gear-rangefinder.md` is a draft). */
const rangefinder: Item = {
  id: 'rangefinder',
  name: 'Rangefinder',
  slot: 'hands',
  price: 40,
  weight: 0.6,
  description: 'Know exactly how far it is.',
  hooks: [
    { roll: 'release', kind: 'chance', value: 4, label: 'exact distance', requires: 'range-find' },
    { roll: 'release', kind: 'scatter', value: -6, label: 'steady aim', requires: 'range-find' },
  ],
  tradeOff: 'Using it costs action points, and the weight counts against what you can carry.',
};

export const catalogue: readonly Item[] = [
  {
    id: 'chalk-bag',
    name: 'Chalk bag',
    slot: 'bag',
    price: 15,
    weight: 1,
    description: 'Dry hands for wet and sweaty days.',
    hooks: [
      { roll: 'release', kind: 'chance', value: 4, label: 'dry grip', when: rain, requires: 'chalk-up' },
      {
        roll: 'putt',
        kind: 'chance',
        value: 3,
        label: 'no sweat',
        when: { minTemperature: 25 },
        requires: 'chalk-up',
      },
      { roll: 'release', kind: 'distance', value: -2, label: 'extra weight' },
    ],
    tradeOff: 'A heavy bag costs a little range, and chalking up costs action points.',
  },
  {
    id: 'cap',
    name: 'Cap',
    slot: 'head',
    price: 12,
    weight: 0.5,
    description: 'Shade for the eyes.',
    hooks: [
      { roll: 'release', kind: 'chance', value: 3, label: 'shade', when: sun },
      { roll: 'putt', kind: 'chance', value: 2, label: 'shade', when: sun },
    ],
    tradeOff: 'Does nothing in rain or at night. Will calm nerves once the nerve meter exists.',
  },
  {
    id: 'sunglasses',
    name: 'Sunglasses',
    slot: 'eyes',
    price: 25,
    weight: 0.3,
    description: 'Cut the glare, lose the dark.',
    hooks: [
      { roll: 'release', kind: 'chance', value: 5, label: 'no glare', when: sun },
      {
        roll: 'putt',
        kind: 'chance',
        value: 3,
        label: 'clear read',
        when: sun,
        skill: 'putting',
        backfire: { atOrAbove: 2, value: -2 },
      },
      {
        roll: 'release',
        kind: 'chance',
        value: -6,
        label: 'too dark',
        when: { timeOfDay: ['dusk', 'night'] },
      },
    ],
    tradeOff: 'A real penalty at dusk and night. A poor putter reads the tint wrong.',
  },
  {
    id: 'rain-jacket',
    name: 'Rain jacket',
    slot: 'body',
    price: 30,
    weight: 2,
    description: 'Keeps the arms dry.',
    hooks: [
      { roll: 'release', kind: 'chance', value: 5, label: 'dry arms', when: rain },
      { roll: 'putt', kind: 'chance', value: 3, label: 'dry arms', when: rain },
      { roll: 'release', kind: 'distance', value: -4, label: 'restrictive' },
    ],
    tradeOff: 'Always costs a little range, wet or dry.',
  },
  {
    id: 'grippy-shoes',
    name: 'Grippy shoes',
    slot: 'feet',
    price: 20,
    weight: 1.5,
    description: 'A planted stance.',
    hooks: [
      {
        roll: 'release',
        kind: 'scatter',
        value: -10,
        label: 'planted stance',
        skill: 'driving',
        perStroke: -3,
        backfire: { atOrAbove: 2, value: 5 },
      },
      { roll: 'putt', kind: 'chance', value: 2, label: 'steady feet' },
    ],
    tradeOff: 'A beginner trips over the grip. Slippery ground will be worse once surfaces matter.',
  },
  rangefinder,
];

export const itemById = (id: ItemId): Item | undefined => catalogue.find((item) => item.id === id);

export const itemWeight = (id: ItemId): number => itemById(id)?.weight ?? 0;

/** Weight of everything in the bag, equipped or not. */
export const carriedWeight = (character: Character): number =>
  character.inventory.reduce((sum, id) => sum + itemWeight(id), 0) + discWeight(character);

/** The order slots are listed in, so the breakdown stays stable. */
const slotOrder: readonly ItemSlot[] = ['head', 'eyes', 'hands', 'body', 'feet', 'bag'];

const refuse = (why: string): Refusal => ({ allowed: false, why });

/** Puts an item in the inventory if the character can carry it. Strength sets the limit. */
export const addToInventory = (character: Character, id: ItemId): Character | Refusal => {
  const item = itemById(id);
  if (!item) return refuse('There is no such item.');
  if (character.inventory.includes(id)) return refuse(`You already carry ${item.name}.`);
  const carried = carriedWeight(character);
  const capacity = carryCapacity(character);
  if (carried + item.weight > capacity) {
    return refuse(
      `${item.name} weighs ${item.weight} kg and you are already hauling ${carried} of ${capacity} kg. Your arms are full.`,
    );
  }
  return { ...character, inventory: [...character.inventory, id] };
};

/** One item per slot. Equipping into a full slot swaps. Only owned items can be equipped. */
export const equip = (character: Character, id: ItemId): Character | Refusal => {
  const item = itemById(id);
  if (!item) return refuse('There is no such item.');
  if (!character.inventory.includes(id)) return refuse(`You don't own ${item.name}.`);
  if (character.loadout[item.slot] === id) return refuse(`${item.name} is already equipped.`);
  return { ...character, loadout: { ...character.loadout, [item.slot]: id } };
};

export const unequip = (character: Character, slot: ItemSlot): Character => {
  const { [slot]: _removed, ...rest } = character.loadout;
  return { ...character, loadout: rest };
};

/** Items that are equipped and owned, in slot order. Gear you carry but did not equip does nothing. */
export const equippedItems = (character: Character): readonly Item[] =>
  slotOrder.flatMap((slot) => {
    const id = character.loadout[slot];
    const item = id === undefined ? undefined : itemById(id);
    return item && character.inventory.includes(item.id) ? [item] : [];
  });

const strokesBetter = (character: Character, skill: GolfSkill): number =>
  Math.max(0, STARTING_SKILL - skillLevelsOf(character)[skill]);

/** The value a hook has for this character, and whether it is backfiring. */
const hookValue = (
  character: Character,
  hook: ItemHook,
): { readonly value: number; readonly backfires: boolean } => {
  if (!hook.skill) return { value: hook.value, backfires: false };
  const level = skillLevelsOf(character)[hook.skill];
  if (hook.backfire && level >= hook.backfire.atOrAbove)
    return { value: hook.backfire.value, backfires: true };
  return {
    value: hook.value + (hook.perStroke ?? 0) * strokesBetter(character, hook.skill),
    backfires: false,
  };
};

/** Modifiers from equipped gear. They become `Player.rules`, and the breakdown names the item. */
export const gearModifiers = (character: Character): readonly Modifier[] =>
  equippedItems(character).flatMap((item) =>
    item.hooks.map((hook): Modifier => {
      const { value, backfires } = hookValue(character, hook);
      return {
        roll: hook.roll,
        kind: hook.kind,
        source: `gear:${item.id}`,
        label: `${item.name} (${hook.label}${backfires ? ', backfires' : ''})`,
        value,
        ...(hook.when ? { when: hook.when } : {}),
        ...(hook.requires ? { requires: hook.requires } : {}),
      };
    }),
  );

const rollWords: Record<RollKind, string> = {
  release: 'throws',
  putt: 'putts',
  tree: 'tree rolls',
  roll: 'roll-out',
  landing: 'landings',
  scatter: 'scatter',
};

const signed = (value: number): string => (value > 0 ? `+${value}` : `${value}`);

const hookText = (hook: ItemHook): string => {
  const when = hook.when ? ` ${describeTest(hook.when)}` : '';
  const what =
    hook.kind === 'chance'
      ? `${signed(hook.value)} chance on ${rollWords[hook.roll]}`
      : hook.kind === 'distance'
        ? `${signed(hook.value)}% ${hook.roll === 'roll' ? 'roll-out' : 'range'}`
        : `${signed(hook.value)}% scatter on ${rollWords[hook.roll]}`;
  const needs = hook.requires
    ? ` after ${prepById(hook.requires)?.label.toLowerCase() ?? hook.requires}`
    : '';
  const skill =
    hook.perStroke && hook.skill ? `, ${signed(hook.perStroke)} per stroke better ${hook.skill}` : '';
  const backfire = hook.backfire
    ? `, but ${signed(hook.backfire.value)}${hook.kind === 'chance' ? '' : '%'} while your ${hook.skill} is above par`
    : '';
  return `${what}${when} (${hook.label})${needs}${skill}${backfire}`;
};

/** Tooltip lines generated from the hooks, so the text never drifts from the rules. */
export const itemEffects = (id: ItemId): readonly string[] => {
  const item = itemById(id);
  return item ? [...item.hooks.map(hookText), `Trade-off: ${item.tradeOff}`] : [];
};
