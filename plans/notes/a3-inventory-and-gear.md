---
status: review
size: L
path: critical
ideas: [item-design-principle.md]
depends-on: [a1-modifiers-and-character]
---
# A3: Inventory, loadout and gear that changes the game

## Goal
A character owns items, equips them into slots, and equipped gear changes chances through A1's modifier pipeline. Every item has at least two hooks and a trade-off (the item principle).

## Source ideas
- `ideas/item-design-principle.md` (accepted): no cosmetic items, several hooks, ideally a trade-off.
- `ideas/gear-chalk-bag.md`, `gear-hat.md`, `gear-sunglasses.md` (draft, user-directed here): grip and spin, calmer nerves and shade, sun accuracy and night penalty.
- `ideas/skill-scoring.md` (accepted): higher related skill means fewer negatives and bigger benefits. Gear can backfire at low skill.

## Current code
`packages/sim/src/character.ts` has `ItemSummary`, `Loadout`, `ItemSlot`. No gear data or equip rules exist.

## Design
`packages/sim/src/gear.ts`:
```ts
type ItemHook = { roll: RollKind; kind: 'chance' | 'distance' | 'scatter'; value: number; whenSkill?: { skill: SkillId; scale: number }; when?: ConditionTest; backfire?: { atSkill: number; value: number } };
type Item = ItemSummary & { readonly hooks: readonly ItemHook[]; readonly tradeOff: string };
const catalogue: readonly Item[];
const equip, unequip, itemEffects(id): readonly string[];
const gearSource: ModifierSource;   // plugs into collectModifiers
```
- One item per slot. Equipping into a full slot swaps. Items owned but not equipped do nothing (the loadout is a real choice).
- Hooks reference conditions (rain, sun, wind) through `ConditionTest` so A4 weather ties in without edits here.
- First catalogue *(suggestion)*: chalk bag (grip in rain/heat, grip up, small cost in action time later), cap (shade, composure reserved for nerves, no help in rain), sunglasses (accuracy in sun, penalty at dusk), rain jacket (rain grip, heavier so distance down), grippy shoes (steady stance on rough ground, worse on ice). Each with a trade-off string.
- `itemEffects` returns tooltip lines generated from hooks so UI text never drifts from the rules.
- Price is data for the shop (B6). Starting inventory is empty.

## Steps
1. Types, `catalogue` (5 items), tests that every item has 2 or more hooks and a trade-off.
2. `equip`/`unequip`/ownership checks and tests.
3. `gearSource` plugged into A1; reasons name the item.
4. Backfire at low skill, tested with fixed seeds.
5. `itemEffects` text.

## Tests
Equipping changes the previewed chance by the expected amount and names the item. Unequipped items do nothing. Slot swap. Backfire only below the skill threshold.

## Out of scope
Discs and the disc schema, durability, caddies, shop UI, item acquisition rules.

## Built (2026-12-01)
- `gear.ts`: `catalogue` (chalk bag, cap, sunglasses, rain jacket, grippy shoes; one per slot), `itemById`, `equip`, `unequip`, `equippedItems`, `gearModifiers`, `itemEffects`. Hooks carry `when` (`ConditionTest` from `conditions.ts`), optional `skill`, `perStroke` and `backfire`.
- Gear becomes `Player.rules` in `playerFromCharacter`, so reasons read e.g. "Chalk bag (dry grip)". Gear only counts when owned and equipped.
- Backfire: sunglasses' putt hook (-2 at putting +2 or worse, +3 better), grippy shoes' scatter (+5% at driving +2, -10% and -3% per stroke better).
- Distance hooks change the range, so the distance line in the breakdown changes too.
- Not built: item swap is untested because the catalogue has one item per slot, a heavier-bag carry limit, surface hooks (ice, rough ground), composure and action-time hooks (nerves and AP do not exist).

## Carry weight (user direction 2026-12-01)
Yes to a carry limit, based on Strength: capacity = 2 kg + 1.5 kg per Strength point (*(suggestion)*, 5 kg at the starting 2). Items have a `weight`; `addToInventory` refuses what does not fit; `carriedWeight`, `itemWeight` and `carryCapacity` are exported. Equipped and unequipped items both count. Discs will need weights when the disc schema lands.

## Open questions for the user
The five starter items and their numbers are *(suggestion)*. Is a carry or weight limit wanted? Should shoes and cap hooks that need surfaces, nerves or AP wait for those systems?

## Done when
- [x] Equipping gear visibly changes `previewReasons`.
- [x] Checks green.
