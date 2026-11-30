---
status: review
size: L
path: critical
ideas: [item-design-principle.md, skill-scoring.md]
depends-on: [b2-character-and-course-select, a2-skill-tree-v1, a3-inventory-and-gear]
---
# B3: Skills screen, inventory with loadouts

## Goal
The player buys skills in a tree view and manages gear in an inventory with loadout slots. Both show the exact effects so the choices are decisions, not guesses.

## Source ideas
- `ideas/skill-tree.md` (draft): chance skills and unlock skills.
- `ideas/item-design-principle.md` (accepted): trade-offs visible, items have several hooks.
- `ideas/skill-feedback.md` (accepted): explain effects with reasons.

## Current code
A's contract only: `skillTree`, `buySkill`, `canBuySkill`, `catalogue`, `equip`, `unequip`, `itemEffects` (see `character-contract.md`). They do not exist in the base. Use fixtures.

## Design
- `fixtures/skill-tree.ts` and `fixtures/catalogue.ts` with the contract signatures and 6 to 8 nodes and 5 items. When A is merged, replace the fixtures with `@dgrpg/sim` imports (a one-line change per screen via an adapter module `apps/game/src/sim-adapter.ts`).
- `SkillsScreen.svelte`: tree layout (columns by depth), node states `owned | buyable | locked`, tooltip with description, cost and why locked. Points counter.
- `InventoryScreen.svelte`: item list, slot grid, equip and unequip, a comparison panel showing effect lines for what the swap changes. Loadouts: name and store up to 3 loadouts per character *(suggestion)* and switch between them. Loadout storage is a UI-level addition (`loadouts: readonly NamedLoadout[]` on a B-owned save slice), so `Character` in sim is not changed.
- Both write back through the character save layer.

## Steps
1. `sim-adapter.ts` and fixtures.
2. `SkillsScreen` with purchase flow.
3. `InventoryScreen` with equip and slots.
4. Loadouts (create, rename, apply).
5. Wire to real A exports if the branch has them.

## Tests
Adapter contract test (fixture has the same shape as the real export type-wise), loadout pure functions, svelte-check.

## Out of scope
Disc bag management, item acquisition (shop is B4).

## Open questions for the user
Number of loadouts. Whether loadouts can change mid-round (suggest no).

## Done when
- [x] Buying a skill and equipping an item persists and shows in the character summary.

## Built (path B)
- All of A's contract is reached through `apps/game/src/sim-adapter.ts`, backed by fixtures in `apps/game/src/fixtures/` (8 skills, 5 items with a gain and a cost each, `playerFromCharacter`, weather). Swapping to A's real exports means editing that one file. `sim-adapter.test.ts` checks the fixture shape.
- `SkillsScreen` (columns by depth, owned / buyable / locked with the reason), `InventoryScreen` (slots, equip, comparison panel, 3 named loadouts).
- Loadouts are pure functions in `packages/career/src/loadouts.ts`, stored in `CharacterSave.loadouts` so `Character` in sim is unchanged.
- *(suggestion)* New characters start with 3 skill points (`careerData.startingSkillPoints`), because no source of points is accepted. Without it nothing could be bought.
- Open questions still open: number of loadouts (3 *(suggestion)*), changing loadouts mid-round (the UI only offers it outside a round).
- Step 5 (wire real A exports) is blocked until A's branch merges.

## User decisions (2026-11-30)
- Five stored loadouts per character (`MAX_LOADOUTS`).
- During a round two loadouts can be toggled. Between holes the player may change what they wear, but only from the gear they brought onto the course.
- Built as `RoundKit` in `packages/career/src/kit.ts` (`makeKit`, `toggleKit`, `wearInKit`, tested). Before a round the course screen offers a second loadout to bring. `KitPanel` in the play screen switches loadouts any time and edits gear only after a hole is over. A toggle changes the player the sim sees from the next shot (`withPlayer`).
- Assumption to confirm: "brought" means every item in the two chosen loadouts. The kit is not saved, so resuming a saved round starts with the character's worn loadout only. Event (career) rounds bring no second loadout yet.
- Skill points: flagged for review. New characters start with 3 only so the screen works; no source of points is decided.
