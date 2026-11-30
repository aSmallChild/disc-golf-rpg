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
| Read the wind | chalk bag | 4 | Two things (user, 2026-12-01). The wind is described as a player with full perception would see it. And the throw gets a line that fights the wind, automatically for the next throw: half of what the wind costs in chance and spread comes back, as its own line "Wind read (line adjusted for the wind)", and the flight and the aim line bow into the crosswind (1% of the throw per m/s, capped at 12%; `windReadFade` in `weather.ts`, `previewWindBow` in `round.ts`). A player who only notices the wind can still throw with a rough idea of it, but gets no such line. Range lost to a headwind does not come back. |
| Range find | rangefinder | 3 | Rangefinder hooks work this throw: +4 release chance ("exact distance"), -6% scatter ("steady aim"). Distances become exact, and the aim shows a **landing circle** (below). |

- **Rangefinder** is a new shop item: slot `hands`, $40, 0.6 kg. Trade-off: it costs AP and weight. It shows in the shop, inventory and kit automatically (all read the catalogue).
- Chalk bag hooks "dry grip" and "no sweat" now need Chalk up (they were passive). "Extra weight" (-2% range) stays passive.
- Cheating: the cheat panel's Gear list wears any item, so the buttons appear. The weather controls set rain, heat and wind.
- Time: a throw has 30 AP. With all three actions a Big Brained Shot is 18 + 3 + 4 + 3 = 28. An action that would not fit is refused ("Out of time"). The over-budget penalty stroke from the shot clock note is still not built; refusing is simpler and nothing needs more.

## Distances and the landing circle (user, 2026-12-01)
- Until a Range find, distances are a guess (`describeDistance` in `prep.ts`). A player with Perception 1 or more gets "about 60 m", rounded to 5 m under 30 m and to 10 m beyond. A player with low perception (0, the default today) only gets words, against how far they can throw: near (under 20% of their range), a fair way (under 50%), far, out of your range. The breakdown line reads "Distance far, range 110 m". Reading the wind does not sharpen distance. This covers the panel ("to the basket"), the shot status line, the hover tooltip and the "Distance ... of N m range" line in the breakdown. After Range find they are exact. The range of your arm is still shown exactly. Putt distances in the putt breakdown are still exact (short, and in view).
- After Range find the aim shows a **landing circle** around the target: `landingRadius` in `throw.ts` = distance x 10% (about 2 sigma of a clean throw) x spread modifiers x (1 + chance points lost / 50), at least 1.5 m. It grows with distance and shrinks with accuracy: a Big Brained Shot, a wind read in wind, a trained player, the rangefinder's own -6%. Feedback only: the dice still decide where it lands.
- The circle is a striped disc with a clear rim (`createLandingCircle` in `packages/renderer/src/aim.ts`). Stripes repeat every 1.5 m of ground, so zoomed in with the rim out of view the pattern still shows. **Not seen on screen**: the automation browser does not run animation frames, so only the geometry was checked. Please look at it and say what to change (opacity, stripe spacing, colour).
- `previewLanding(state, action)` in `round.ts` feeds `GameCanvas.setAim(..., landingRadius)`.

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
- Skill-scaled wind read ("higher skill gives more precise readings"). Choosing the line yourself with a Standard Shot: the read adjusts it for you.
- Rangefinder strength scaling with perception and intelligence.

## Open questions for the user
1. Unaided distances are "about N m". You said distance should only show after the rangefinder is in use. Do you want no number at all without it (only the aim line and the circle's absence), or is a rounded guess right?
2. The wind read gives back half the cost. Should it be stronger for a Planned Shot, where the player chose the line?
