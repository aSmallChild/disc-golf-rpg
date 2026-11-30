/**
 * Pure helpers for the cheat panel. Cheats never touch a rule: they edit the same plain data the
 * game already uses (a `Character`, the round's `Conditions`), and the real pipeline does the rest.
 * Everything listed in the panel comes from the registries (`skillTree`, `catalogue`,
 * `attributeLabels`), so a new skill, item or attribute appears there without a change here.
 */
import {
  type AttributeId,
  attributeLabels,
  type Character,
  type Conditions,
  catalogue,
  nextUid,
  skillTree,
} from './sim-adapter.ts';

export const attributeIds = Object.keys(attributeLabels) as readonly AttributeId[];

export const ATTRIBUTE_MIN = 0;
export const ATTRIBUTE_MAX = 10;

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

export const withAttribute = (character: Character, id: AttributeId, value: number): Character => ({
  ...character,
  attributes: { ...character.attributes, [id]: clamp(Math.round(value), ATTRIBUTE_MIN, ATTRIBUTE_MAX) },
});

/** Owns a skill node for free, without its cost or its requirements. */
export const withSkill = (character: Character, id: string, owned: boolean): Character => ({
  ...character,
  skills: owned
    ? character.skills.includes(id)
      ? character.skills
      : [...character.skills, id]
    : character.skills.filter((skill) => skill !== id),
});

export const ownsSkill = (character: Character, id: string): boolean => character.skills.includes(id);

/** Gives the item for free, ignoring carry weight, and wears it (swapping what was in the slot). */
export const withGear = (character: Character, itemId: string, worn: boolean): Character => {
  const item = catalogue.find((candidate) => candidate.id === itemId);
  if (!item) return character;
  if (worn) {
    return {
      ...character,
      inventory: character.inventory.includes(itemId)
        ? character.inventory
        : [...character.inventory, itemId],
      loadout: { ...character.loadout, [item.slot]: itemId },
    };
  }
  if (character.loadout[item.slot] !== itemId) return character;
  const { [item.slot]: _removed, ...rest } = character.loadout;
  return { ...character, loadout: rest };
};

export const wearsGear = (character: Character, itemId: string): boolean => {
  const item = catalogue.find((candidate) => candidate.id === itemId);
  return item ? character.loadout[item.slot] === itemId : false;
};

/** Every skill node owned, for testing a late-game character. */
export const withEverySkill = (character: Character): Character => ({
  ...character,
  skills: skillTree.map((node) => node.id),
});

export const withNoSkills = (character: Character): Character => ({ ...character, skills: [] });

/** Puts a disc in the bag for free, or takes it out. Ignores what can be carried. */
export const withDisc = (character: Character, model: string, inBag: boolean): Character => {
  const held = character.discs ?? [];
  if (inBag) {
    return held.some((disc) => disc.model === model)
      ? character
      : { ...character, discs: [...held, { uid: nextUid(held, model), model, wear: 0 }] };
  }
  return { ...character, discs: held.filter((disc) => disc.model !== model) };
};

export const holdsDisc = (character: Character, model: string): boolean =>
  (character.discs ?? []).some((disc) => disc.model === model);

export type WeatherPatch = {
  readonly rain?: 0 | 1 | 2;
  readonly timeOfDay?: Conditions['timeOfDay'];
  readonly windSpeed?: number;
  /** Degrees on the ground plane, 0 blowing along +x. */
  readonly windDegrees?: number;
  readonly temperature?: number;
};

const calm: Conditions = { wind: { dir: 0, speed: 0 }, rain: 0, temperature: 15, timeOfDay: 'day' };

/** Weather with some fields replaced. Gusts are dropped so the wind you set is the wind you get. */
export const withWeather = (conditions: Conditions | undefined, patch: WeatherPatch): Conditions => {
  const { gusts: _gusts, ...base } = conditions ?? calm;
  return {
    ...base,
    wind: {
      dir: patch.windDegrees !== undefined ? (patch.windDegrees * Math.PI) / 180 : base.wind.dir,
      speed: patch.windSpeed !== undefined ? Math.max(0, patch.windSpeed) : base.wind.speed,
    },
    rain: patch.rain ?? base.rain,
    temperature: patch.temperature ?? base.temperature,
    timeOfDay: patch.timeOfDay ?? base.timeOfDay,
  };
};

export const windDegreesOf = (conditions: Conditions): number =>
  Math.round(((((conditions.wind.dir * 180) / Math.PI) % 360) + 360) % 360);
