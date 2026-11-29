---
tags: [overarching-mechanic]
status: accepted
review: ai          # ai | wip | done (set by the user: how far you have reviewed it)
related: [character-stats.md, skill-tree.md, skill-feedback.md, nerve-meter.md, player-stats.md, course-generation.md, shot-types.md, weather.md, disc-durability.md, ground-surfaces.md, skill-progression.md]
---
# Luck

The most important stat.
- **Luck attribute**: a small passive influence on everything.
- **Luck skill**: a concentrated application of luck toward a chosen outcome. It can achieve things that would otherwise be locked, such as **flukes**.
- Bad luck backfires at low skill: the fluke goes the wrong way.
- Whenever a skill or luck roll happens the game has to record every mechanic or skill that influenced a shot, as the player stats page requires (`player-stats.md`).

## Luck is the mechanic that knows what a good outcome is (user, 2026-11-30)
Luck is an overarching mechanic. For it to work, the game must keep track of what is a **desirable** and what is an **undesirable** outcome in every situation. Luck then nudges the dice toward the good outcome (good luck) or the bad one (bad luck). Without that sense of "good", luck can only add or subtract percentage points. With it, luck can pick the *direction* of a kick, a roll or a bounce.

The sense of "good" comes from `course-generation.md` (desirability: closeness to the basket and a clear line, one player-neutral value per position, including rollaway ratings). Luck is one of three users of it (the other two: bots and the aim UI).

## User's notes, collected from `todo.md` and other idea files
Scattered across the notes. Collected here so luck has one home. Each group is a place where luck acts. Sources are in brackets.

**On outcomes and collisions** [`todo.md`, T-14, T-15]
- The game must have a concept of a favourable outcome, e.g. which direction a kick should go. Map generation marks desirable and undesirable zones. The basket is the most desirable.
- A tree makes an area behind it, away from the basket, that you don't want to land in.
- Luck rolls on disc collisions can help steer the disc toward or away from good or bad zones.
- Terrain and slope rate rollaways as helpful, unhelpful or neutral.
- Conditions and shot choice count too: an anhyzer downwind carries further, so luck can stop it going too far, or boost it if it would be short of the basket.

**On aiming** [`todo.md`, T-12]
- Skills and attributes can change what the aim circle means. It could become a 95% circle, or two circles could be shown with separate luck rolls.

**On impossible actions** [`todo.md`, T-16]
- Anything can be attempted, but some things have a 0% base chance (a spike hyzer onto a road). Luck can change even that. A tombstone into a rock or road needs luck: "Your disc wedges into a crack in the road."

**On gear and discs** [`todo.md`, T-63, T-30, T-53]
- With luck, a landing on a bad surface may do no damage or reduced damage (`disc-durability.md`). With skill you avoid such landings. A deliberate tombstone into a road is deliberate, so luck does not save the disc.
- Luck and composure can find a caddy even with low skill (`caddies.md`).
- Blowing on fingertips can blow a little good luck onto the fingers for the rest of the turn (`fingertip-blow.md`).
- Praying can have the same effect as luck, as a secondary effect (`pray.md`, scales with Faith).

**On weather** [`weather.md`]
- Lightning can strike trees and discs. Low luck destroys the disc. High luck may drop a tree that deflects the disc toward or into the basket.

**From the already accepted ideas**
- `skill-scoring.md`: low luck raises the chance the chalk bag breaks and blinds the player. See `gear-chalk-bag.md`.
- `player-stats.md`: count the shots decided by luck versus skill, with its own graphic, because it is a core mechanic.
- `skill-feedback.md`: the breakdown lists Luck as a reason, e.g. `+2 Luck`.
- `nerve-meter.md` *(suggestion in that file)*: clutch gives a small luck bonus on the next shot.
- `tilt-anger.md`: unlucky outcomes raise tilt most.

## Suggestions from other idea files (not decided, kept here so they are not lost)
These sit in draft files. They stay *(suggestion)* until you accept them.
- *(suggestion)* **Luck charge**: spend a limited charge per round to push a single roll (from the earlier version of this file, `skill-progression.md` G).
- *(suggestion)* **Fluke examples**: a tree kick into the basket, a skip off water, a disc landing on top of the basket and dropping in, a squirrel moving your disc.
- *(suggestion)* **Feedback names luck**: "Lucky! A branch deflected your disc into the chains."
- *(suggestion)* **Lost and found**: luck gives a chance a lost disc is returned later (`disc-loss-and-economy.md`, `gear-disc-retriever.md`).
- *(suggestion)* **Lucky hat**: a small luck bonus, with a tilt spike if you lose it (`gear-hat.md`).
- *(suggestion)* **Skill tree** (`skill-progression.md` G, `progression-lenses.md`): Luck track to Bogey gives Luck Charge, to Par gives Flukes, to Birdie gives **Luck bypass** (attempt a locked shot). Also Lost and Found, and the "Lucky Fool" lens.
- *(suggestion)* **One rule against overlap** (`skill-progression.md` item 11): the attribute is passive and small, the track is active and spent (charges), and items only modify one of the two.

## Where luck acts *(suggestion, a working list for review)*
Every roll that has a result the player can call good or bad is a place luck can act. Each place gets a strength that can be turned up or down in one table (`plans/notes/luck-v1.md`).

| Roll | Luck can | Needs |
|---|---|---|
| Release (clean, wobbly, shank) | small chance shift | nothing |
| Tree canopy and trunk | chance shift (built) | nothing |
| Kick direction | steer toward the better side | desirability |
| Roll-out and rollaway | steer toward helpful rolls | roll following the slope, desirability |
| Putt and basket zones | small chance shift, flukes (chains, top of the basket) | nothing |
| Zero-chance actions (tombstone on a road) | give a small non-zero chance | surfaces |
| Wind effects | trim overshoot or boost a short throw | wind, desirability |
| Surface landing and skips | water skip, no damage on a bad surface | surfaces, durability |
| Lightning, falling trees | destroy or deflect | weather |
| Lost discs, caddies | return later, find a caddy | economy |

## Open questions for the user
- Is luck one number (the attribute) plus the skill, or does it also have a separate "good/bad luck streak" that moves during a round? *(suggestion: no streak, luck is a stat, not a meter)*
- How big is "a small passive influence"? Recommend about 1 percentage point per golf stroke on rolls with a shown chance.
- Does luck only act on rolls the player sees a chance for, or also on unseen ones (kick side, roll-out)? Unseen ones need the breakdown to name luck when it decided the result.
- Can luck ever beat a hard rule (0% base chance), and only through the Luck skill ("Luck bypass"), or through the attribute too?
- Does luck know about the opponent too? E.g. a card-mate's lucky shot raises tilt (`tilt-anger.md`).
- Which of the suggestions above do you accept? (charge, flukes, lost and found, lucky hat, the rule against overlap.)

## Review state
`accepted`. The collected notes above are the user's words from `todo.md` and other idea files. Everything marked *(suggestion)* is still unconfirmed. The next review step is the open questions above. The build plan keeps luck switched off for new rolls until they are answered (`plans/notes/luck-v1.md`).
