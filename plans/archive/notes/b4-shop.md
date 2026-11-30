---
status: review
size: M
path: critical
ideas: [item-design-principle.md]
depends-on: [b3-skills-inventory-loadout-screens]
---
# B4: Gear shop

## Goal
Spend money on gear. The shop sells items from the catalogue, shows effects and trade-offs, and updates the character's money and inventory.

## Source ideas
- `ideas/item-design-principle.md` (accepted): every item matters, trade-offs shown.
- `ideas/disc-loss-and-economy.md` (draft): money is real (lost discs are gone). Only the money part is used here.
- `ideas/character-stats.md` (draft): Swagger *(suggestion)* lowers shop prices.

## Current code
`ItemSummary.price`, `Character.money`, `inventory`. No shop exists.

## Design
`packages/career` is created by B (pure package, depends on `@dgrpg/sim`). Within it `shop.ts`:
```ts
type ShopStock = readonly { itemId: ItemId; price: number }[];
const stockFor = (character: Character, catalogue: readonly ItemSummary[]): ShopStock;   // hides owned items, applies price modifier
const buy: (c: Character, itemId: ItemId, stock: ShopStock) => Character | Refusal;
const sell: (c: Character, itemId: ItemId) => Character | Refusal;   // sells at 50% *(suggestion)*
```
- Price modifier from Swagger *(suggestion)*: 2% per point above 2, capped. Keep behind one function so it is easy to change.
- `ShopScreen.svelte`: grouped by slot, effects from `itemEffects`, buy and sell buttons, money display, cannot afford state.
- Starting money *(suggestion)* 100 and a few cheap items affordable at once.

## Steps
1. `packages/career` skeleton, `shop.ts`, tests.
2. `ShopScreen` and navigation from the landing page.
3. Persist changes via the save layer.

## Tests
Buy, insufficient money, duplicate purchase, sell value, price modifier.

## Out of scope
Rotating stock, unlock-by-division stock, disc shop.

## Open questions for the user
Starting money, sell rate, whether gear unlocks by division (B5).

## Done when
- [x] Buy gear, equip it in the inventory, and see it change the odds in a round (odds change through the fixture `playerFromCharacter`; real gear effects wait for A).

## Built (path B)
- `packages/career/src/shop.ts`: `stockFor`, `buy`, `sell(character, itemId, catalogue)` (the extra argument is the catalogue, needed for the price), `priceModifier`, `priceFor`, `sellValue`. Tested.
- `ShopScreen` groups by slot, shows effect lines, disables buying when short of money, sell list.
- All numbers are in `packages/career/src/data.ts`: starting money 100, sell rate 50%, Swagger discount 2% per point above 2 capped at 20% *(suggestions)*.
- Selling a worn item takes it off.
