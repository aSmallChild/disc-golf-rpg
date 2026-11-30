---
status: review
size: L
path: critical
ideas: [disc-brands.md, disc-schema.md, disc-loss-and-economy.md]
depends-on: []
---
# Disc shop and brands

Built on the user's request 2026-12-01 (`disc-brands.md` and `disc-schema.md` are drafts, so every number is a *(suggestion)*). Before this the game had no discs at all.

## What a player sees
- **Disc shop** (button on the Shop screen): six brands, each with a theme, a one-line blurb and "a pun on <real brand>", and 19 discs (putters, midranges, drivers). Each disc shows its flight numbers (speed / glide / turn / fade), what it does, and a Buy button. Owned discs show "In your bag · sell $N". One copy of each. A bag counter shows the weight carried against the Strength limit (a disc is 0.17 kg).
- **In a round**: when the bag is not empty a "Disc" dropdown appears on the hole screen: house disc (no effect) or any disc from the bag, with its numbers. Choosing is free and the choice stays until changed. The breakdown shows what the disc and its brand do.

## Brands (themes)
| Brand | Pun on | Theme | Benefit | Cost |
|---|---|---|---|---|
| Attitude 64 | Latitude 64 | Smooth | +2 release chance | -3% range; $3 dearer |
| Nova | Innova | Newcomer | +4 release and +3 putt chance, fading with each stroke better than a beginner | -3% range |
| Dynamite Discs | Dynamic Discs | Boom | +8% range | +8% scatter |
| Discrift | Discraft | Grippy | +3 release, +2 putt chance in rain | -3 release chance when 25 C or more |
| Kastaplot | Kastaplast | Anchor | +3 release chance in wind (6 m/s) | -4% range |
| Axiomatic | Axiom | Science | -8% scatter, +2 putt chance | -3 release chance at dusk and night; $3 dearer |

## What every disc does (`discs.ts`)
- Speed: range changes 4% per speed point away from 6 (a speed 12 driver +24%, a speed 2 putter -16%).
- Control: above speed 6, each speed point costs 1.5 chance per stroke your driving is over par. A beginner (+2) throwing a speed 12 disc loses 18. At par driving it costs nothing.
- Putts: a putter +2, a driver -4.
- Prices: putter $12, midrange $14, driver $17, plus the brand premium. Swagger discounts like all prices. Selling pays the same share as gear.
- Weather themes obey perception like gear: a player who cannot tell the weather sees "something about the weather, you can't tell what".

## Names
Disc names are neutral, a vice (Destroyer, Wraith, Envy), a virtue (Faith, Honor) or sciency (Postulate, Theorem, Quantum). The tone is stored and shown in the shop, **but does nothing yet**: the ideas tie it to Faith, Composure and Intelligence, which do not exist. A neutral name suiting standard shots and a sciency name suiting planned shots could be done now if you want it.

## Code
- `packages/sim/src/discs.ts`: `brands`, `discCatalogue`, `discModifiers` (called from `characterSource`, so every roll reads the selected disc), `discEffects` (tooltip text), `discPrice`, `DISC_WEIGHT`.
- `Character.discs`, `Player.discs`, `RoundState.disc`, `RollEnv.disc`, action `{ type: 'select-disc', disc }` (free).
- `packages/career/src/disc-shop.ts`: `buyDisc`, `sellDisc`, `discPriceFor`, `discSellValue`, with tests. The carry limit applies.
- `apps/game/src/DiscShopScreen.svelte`, the disc dropdown in `HoleScreen.svelte`, a "Discs in the bag" list in the cheat panel, and `withDisc` in `cheats.ts`.
- The tester character has every disc, so a Quick round can try them all.
- Old saves load: `discs` is optional.

## Not built (from the draft ideas)
- Plastic, weight and colour, affinities (roller, skipper), wear and durability, familiarity, losing discs, dual wield, name effects, the real effect of glide, turn and fade (they are shown but only speed matters for now).
- Several copies of one disc.

## Also today
- **Low perception sees night.** A player with perception 0 gets the night look whatever the hour (`mood.ts`); the weather text for them already said they cannot tell the light.

## Open questions for the user
1. Glide, turn and fade do nothing yet. Should turn and fade decide the natural curve of a Standard Shot (a stable disc flies straight, an overstable one fades), so disc choice matters for line?
2. One copy of each disc, or let a player own duplicates (backups when one is lost)?
3. Where should a player get a first disc? Today a new character has none and plays with the house disc.
