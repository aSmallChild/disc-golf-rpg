---
status: review
size: M
path: critical
ideas: [shot-clock.md, gear-chalk-bag.md, gear-rangefinder.md]
depends-on: [shot-clock-ap]
---
# Pre-shot actions (chalk up, read the wind, range find) and the rangefinder

Built on the user's request 2026-12-01. The gear ideas are still `draft`, so every number is a *(suggestion)*.

## What a player sees
Wearing the gear shows a row "Before the throw" on the hole screen. Each button spends AP now, lasts for the next throw only, and is used up by it.

| Action | Needs | AP | Effect |
|---|---|---|---|
| Chalk up | chalk bag | 3 | The bag's grip hooks work this throw: +4 release chance in rain, +3 putt chance when hot (25 C or more). On a dry cool day it does nothing: the AP are wasted. |
| Read the wind | chalk bag | 4 | The weather is described and named as a player with full perception would see it, so wind lines show direction and m/s. Information only. |
| Range find | rangefinder | 3 | Rangefinder hooks work this throw: +4 release chance ("exact distance"), -6% scatter ("steady aim"). |

- **Rangefinder** is a new shop item: slot `hands`, $40, 0.6 kg. Trade-off: it costs AP and weight. It shows in the shop, inventory and kit automatically (all read the catalogue).
- Chalk bag hooks "dry grip" and "no sweat" now need Chalk up (they were passive). "Extra weight" (-2% range) stays passive.
- Cheating: the cheat panel's Gear list wears any item, so the buttons appear. The weather controls set rain, heat and wind.
- Time: a throw has 30 AP. With all three actions a Big Brained Shot is 18 + 3 + 4 + 3 = 28. An action that would not fit is refused ("Out of time"). The over-budget penalty stroke from the shot clock note is still not built; refusing is simpler and nothing needs more.

## Code
- `packages/sim/src/prep.ts`: `PrepId`, `preps` table, `canPrep` (needs `Player.carrying`), `perceptionWith` (wind read), `prepCost`.
- `Action` has `{ type: 'prep'; prep }`. `RoundState.prep?` holds what was done; every throw or putt clears it. `RollEnv.prep` carries it to the modifiers.
- `Modifier.requires` and `ItemHook.requires`: the rule only applies when that prep was done. `characterSource` filters on it.
- `clock.ts`: prep costs, `ClockPreview.spent`. `round.ts` refuses anything that does not fit.
- `engine/adapter.ts`: `requires` becomes a `prep/<id>` tag, so the tag engine and the parity tests cover it. Prep tags are in the vocabulary.
- Tests: `prep.test.ts`, extended `engine/parity.test.ts` (with and without all three actions).

## Scenarios
- `/?cheats`, Quick round, wear Chalk bag: three buttons need no more than the bag. In rain with Chalk up, the breakdown gets the "dry grip" line.
- Wear Rangefinder and Range find: "Rangefinder (exact distance) +4".
- Set a strong wind with a low-Perception character: the breakdown says "Wind (you can't tell which way)". After Read the wind it shows "Headwind 6.0 m/s" and the weather line gets exact.

## Placeholders
AP costs (`clockTuning`), the +4/-6 rangefinder hooks, price 40, weight 0.6.

## Not built
- Sunglasses on and off (the shot-clock idea lists it, 2 AP): you said you were not sure there was such an action.
- Disc swap, towel off, pre-shot routine, cool-off breath.
- Limited chalk charges, bag breaking and blinding at low luck.
- Skill-scaled wind read ("higher skill gives more precise readings") and the rangefinder's landing-radius display.
- Rangefinder strength scaling with perception and intelligence.

## Open questions for the user
1. Should Read the wind also help the throw itself (for example halve the wind penalty), or stay information only?
2. The rangefinder shows nothing new today because distance is always shown. Should it reveal the landing radius (the scatter area) on the ground, as the idea says?
