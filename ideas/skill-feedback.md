---
tags: [core-loop]
status: accepted
review: ai          # ai | wip | done (set by the user: how far you have reviewed it)
related: [aimed-shots.md, luck.md, weather.md, ground-surfaces.md, player-stats.md]
---
# Skill Feedback

Whenever a skill is used, the game tells the player why it succeeded or failed.

*(suggestion)* Show a breakdown of the roll, for example:
```
Spike hyzer over pine: 62%
  +30 Throwing skill
  +8  Chalk bag (grip)
  -12 Headwind 15 km/h
  -6  Wet grip (rain)
  +2  Luck
Rolled 71 -> FAIL: wet release, disc clipped the top branch.
```
- Pair the numbers with a short flavour line, keeping the tone light.
- The top one or two contributing factors decide which flavour line is picked.

## Log tone (user, 2026-11-30, from T-18)
- The game needs a tone for reporting feedback. Sometimes serious and boring, other times unusually specific detail that makes the outcome interesting ("Your disc wedges into a crack in the road").
- The game log holds the detailed outcome of everything that happened on each shot.
- *(suggestion)* Dry most of the time, with the odd oddly specific line. Luck is named when it decided the result (`luck.md`). Large durability losses get a log note (`disc-durability.md`).
