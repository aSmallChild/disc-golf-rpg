/**
 * The one seam between the menus and path A's systems. It used to re-export fixtures; since the
 * two paths merged it re-exports the real `@dgrpg/sim` functions (`plans/archive/notes/character-contract.md`).
 */
export {
  buySkill,
  type Conditions,
  canBuySkill,
  catalogue,
  conditionsFor,
  describeConditions,
  equip,
  itemEffects,
  playerFromCharacter,
  type Refusal,
  type SkillNode,
  skillTree,
  unequip,
} from '@dgrpg/sim';
