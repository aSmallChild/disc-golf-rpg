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

## Update 2026-12-01: flight, wear, copies and a first disc (user answers)
- **The flight numbers are a rough guide and never change** (user, 2026-12-01). How a disc really flies is a hidden stability per disc (`Disc.stability`, below 0 understable, 0 stable for its mold, above 0 overstable), which need not agree with its numbers: two discs with the same numbers can fly differently. It decides the natural curve of a throw (`discBulge`, 1.5% of the throw per point) and the headwind (an overstable disc holds its line, an understable one turns over: 0.25 chance per m/s per point). The shop shows only the stamped numbers. A disc you carry tells you how it "feels" (stable, a little understable, ...), which you learn by throwing it.
- **Copies are separate discs** with their own wear (`OwnedDisc { uid, model, wear }`, `dash-1`, `dash-2`). Buying always adds one. Selling is by disc and pays less for a worn one (`wornPriceFactor`). Old saves with plain ids become unworn copies; a character with no bag at all gets the starter (`packages/save`).
- **Durability** (`ideas/disc-durability.md`): each throw wears the disc in hand by 0.4, each tree touched by 0.6, and a landing by half the ground's hardness from `surfaceDiscWear` (asphalt 3, gravel 2, dirt 1). A putt wears 0.1. A throw that scratches by 1 or more, or touches two trees, writes "That one scratched up the X." in the log. How beaten in a disc is follows `1 - exp(-wear/150)`: about 49% after 100 points, and it never quite finishes. A fully beaten in disc is 3 stability points more understable, so it **grows understable** while its numbers stay the same. The shop, the bag and the dropdown show it. The hole screen saves the wear back to the character after every throw (`App.svelte`).
- **Lost discs** (user, 2026-12-01): a throw out of bounds loses the disc in hand for good 35% of the time (`lossChanceOutOfBounds`), with a line in the log, and the next disc in the bag comes to hand. Copies are the backups. No game over yet for an empty bag and no money.
- **A beaten-in disc stays usable** (user): no cap, it just keeps growing understable.
- **First disc.** Every new character starts with an old stable midrange, "Unmarked midrange", no brand, no phone number on the back (`starterDiscs`). It is the baseline: it changes no chance, so a new character plays exactly as before. It is not for sale. A round starts with the first disc in the bag in hand, so the house disc only exists for a character with an empty bag.
- Speed 5 is now the neutral speed (it was 6), so the starter changes nothing. Other discs get 4% more range than the first table said.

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
- Plastic, weight and colour, affinities (roller, skipper), familiarity, losing discs, dual wield, name effects, the effect of glide (shown, nothing yet), tailwind and crosswind stability, a deliberate tombstone wearing a disc hard, luck softening a bad landing.

## Also today
- **Low perception sees night.** A player with perception 0 gets the night look whatever the hour (`mood.ts`); the weather text for them already said they cannot tell the light.

## Open questions for the user
1. Retrieval: a lost disc could be found again by luck, or by a disc retriever. Both are ideas (`disc-loss-and-economy`, `gear-disc-retriever`).
2. When a bag is empty and the money is gone it is game over. Should that exist yet?
