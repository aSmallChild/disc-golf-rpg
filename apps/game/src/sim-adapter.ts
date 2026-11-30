/**
 * The one seam between the menus and path A's systems. It used to re-export fixtures; since the
 * two paths merged it re-exports the real `@dgrpg/sim` functions (`plans/archive/notes/character-contract.md`).
 */
export {
  type AttributeId,
  attributeLabels,
  brands,
  buySkill,
  type Character,
  type Conditions,
  canBuySkill,
  carriedWeight,
  carryCapacity,
  catalogue,
  conditionsFor,
  type Disc,
  describeConditions,
  discCatalogue,
  discEffects,
  equip,
  itemEffects,
  newCharacter,
  playerFromCharacter,
  type Refusal,
  type SkillNode,
  skillTree,
  testerCharacter,
  unequip,
} from '@dgrpg/sim';
