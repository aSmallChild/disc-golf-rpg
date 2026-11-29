/**
 * The one seam between the menus and path A's systems. Today every export is a fixture that
 * matches the signatures in `plans/notes/character-contract.md`. When A's branch is merged,
 * replace these re-exports with imports from `@dgrpg/sim`; no screen changes.
 */
export { catalogue, equip, itemEffects, unequip } from './fixtures/catalogue.ts';
export { playerFromCharacter } from './fixtures/player.ts';
export { buySkill, canBuySkill, type Refusal, type SkillNode, skillTree } from './fixtures/skill-tree.ts';
export { type Conditions, conditionsFor, describeConditions } from './fixtures/weather.ts';
