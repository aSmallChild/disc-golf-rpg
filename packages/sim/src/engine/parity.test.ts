import { describe, expect, it } from 'vitest';
import type { Character } from '../character.ts';
import { beginnerCharacter, playerFromCharacter, testerCharacter } from '../character-player.ts';
import { type Conditions, conditionHolds } from '../conditions.ts';
import { addToInventory, catalogue, equip } from '../gear.ts';
import { type Modifier, type RollKind, scaledBy, totalOf } from '../modifiers.ts';
import { hasPrep, type PrepId } from '../prep.ts';
import { skillTree } from '../skill-tree.ts';
import { conditionTags, effectsFromModifiers, prepTags } from './adapter.ts';
import { resolveStat, situationOf } from './resolve.ts';
import { rollNames, statKinds, tagTable } from './vocabulary.ts';

/**
 * The engine must agree with the old pipeline (`characterSource`) on real content: every skill,
 * attribute and item, in every weather, for every roll. If these pass, content can move over.
 */

const fullyGeared = (base: Character): Character =>
  catalogue.reduce(
    (character, item) => {
      const owned = addToInventory(character, item.id);
      if ('allowed' in owned) return character;
      const equipped = equip(owned, item.id);
      return 'allowed' in equipped ? owned : equipped;
    },
    // Strong enough to carry every item.
    { ...base, attributes: { ...base.attributes, strength: 9 } },
  );

const everySkill: Character = { ...testerCharacter, skills: skillTree.map((node) => node.id) };

const characters: readonly (readonly [string, Character])[] = [
  ['beginner', beginnerCharacter],
  ['tester', testerCharacter],
  ['all skills', everySkill],
  ['beginner with all gear', fullyGeared(beginnerCharacter)],
  ['all skills and gear', fullyGeared(everySkill)],
];

const weathers: readonly Conditions[] = [0, 1, 2].flatMap((rain) =>
  (['day', 'dusk', 'night'] as const).flatMap((timeOfDay) =>
    [10, 30].flatMap((temperature) =>
      [0, 8].map(
        (speed): Conditions => ({
          wind: { dir: 0, speed },
          rain: rain as 0 | 1 | 2,
          temperature,
          timeOfDay,
        }),
      ),
    ),
  ),
);

/** Which pre-shot actions were done: none, and all of them. */
const prepSets: readonly (readonly PrepId[])[] = [[], ['chalk-up', 'wind-read', 'range-find']];

/** What the old pipeline gives for one roll and kind. */
const oldResult = (
  rules: readonly Modifier[],
  conditions: Conditions,
  roll: RollKind,
  kind: 'chance' | 'distance' | 'scatter',
  prep: readonly PrepId[],
) => {
  const applying = rules.filter(
    (rule) =>
      rule.roll === roll &&
      conditionHolds(rule.when, conditions) &&
      (rule.requires === undefined || hasPrep(prep, rule.requires)),
  );
  return kind === 'chance'
    ? 50 + applying.filter((rule) => rule.kind === 'chance').reduce((sum, rule) => sum + rule.value, 0)
    : scaledBy(100, totalOf(applying, kind));
};

describe('engine parity with the old modifier pipeline', () => {
  it.each(characters)('%s', (name, character) => {
    const rules = playerFromCharacter(character).rules ?? [];
    if (name.includes('gear'))
      expect(rules.filter((rule) => rule.source.startsWith('gear:')).length).toBeGreaterThanOrEqual(10);
    const effects = effectsFromModifiers(rules);
    const mismatches = prepSets.flatMap((prep) =>
      weathers.flatMap((conditions) => {
        const situation = situationOf([...conditionTags(conditions), ...prepTags(prep)], tagTable);
        return rollNames.flatMap((roll) =>
          statKinds.flatMap((kind) => {
            const base = kind === 'chance' ? 50 : 100;
            const now = resolveStat(effects, situation, `${kind}/${roll}`, base, tagTable).value;
            const before = oldResult(rules, conditions, roll, kind, prep);
            return Math.abs(now - before) < 1e-9
              ? []
              : [`${kind}/${roll} ${JSON.stringify(conditions)}: ${now} vs ${before}`];
          }),
        );
      }),
    );
    expect(mismatches).toEqual([]);
  });

  it('every effect built from real content uses only vocabulary tags', async () => {
    const { unknownTags } = await import('./vocabulary.ts');
    const rules = characters.flatMap(([, character]) => playerFromCharacter(character).rules ?? []);
    const tags = effectsFromModifiers(rules).flatMap((effect) => [
      ...(effect.when.all ?? []),
      ...(effect.when.any ?? []),
      ...(effect.when.none ?? []),
      ...(effect.change.type === 'add' || effect.change.type === 'scale' ? [effect.change.stat] : []),
    ]);
    expect(unknownTags(tags)).toEqual([]);
  });
});
