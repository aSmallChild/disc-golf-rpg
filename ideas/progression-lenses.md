---
tags: []
status: draft
review: ai          # ai | wip | done (set by the user: how far you have reviewed it)
related: [skill-progression.md, skill-tree.md, skill-scoring.md, aimed-shots.md, shot-types.md, nerve-meter.md, gear-disc-retriever.md]
---
# Progression Through Two Lenses

*(suggestion)* An AI analysis of the proposal in `skill-progression.md`, for review. It looks at the progression twice: as a real person learning disc golf, and as a gamer building up a character. Section 3 covers where the two disagree.

## 1. Lens: someone learning disc golf

### How people usually learn
1. **Throwing anything at all.** New players throw backhand with a putter or midrange, and the disc mostly fades left (for a right-hander) because of a nose-up, hyzer-ish release. Distance is short and the line is a hope.
2. **Putting inside circle 1.** This is where beginners save strokes fastest. Most early improvement comes from making 5–8 m putts, not from driving further.
3. **Approach control.** Learning to land a 30–60 m shot near the basket, often with a hyzer, because hyzer is the forgiving line.
4. **Losing discs.** Water and woods take discs. Players learn to throw cheaper discs near water, write their number on discs, and buy a retriever after the second or third loss.
5. **Wind.** Players find out about stability by watching a headwind flip a disc over. Wind reading usually arrives after a few bad windy rounds.
6. **A second throw.** Forehand is typically learned to get right-finishing shots without needing an anhyzer. Anhyzer itself is hard and comes later.
7. **Distance last.** Driving form takes the longest. Beginners chase distance early by buying high-speed drivers they can't control, which makes them worse.
8. **Utility shots.** Rollers, overhands, and scramble shots come from need: being stuck behind a tree, or a ceiling of low branches.
9. **Head game.** Casual rounds feel relaxed. Nerves show up at the first league night or tournament, and tilt shows up once a player cares about their score.

### How the proposal matches
- **Planned Putt first** matches step 2. The first real improvement is on the green.
- **Hyzer before anhyzer** matches steps 3 and 6.
- **Planned Drive last among the three** matches step 7.
- **Retrieval as a lesson** matches step 4 closely. The "I should have invested in that" moment is how real players learn it too.
- **Nerves appearing at league stage** matches step 9, with no tutorial needed.

### Where it doesn't match
- **Everything is attemptable in real life.** Anyone can throw a bad roller or forehand on day one. Hard-locking shot types is less realistic than letting them be attempted at Triple bogey.
- **Forehand is not a late skill for everyone.** Some people learn forehand first. Gating Forehand behind Driving and Approach is a game choice, not realism.
- **High-speed drivers backfiring at low Arm** is a real effect that the ideas don't mention yet. It fits `skill-scoring.md` (gear backfires at low skill) and "drive for show, putt for dough".

### Ideas this lens suggests
- *(suggestion)* **Disc speed versus Arm**: a disc faster than your Arm supports flies shorter and fades harder. It is a realistic trap for beginners, in the same spirit as the retriever lesson.
- *(suggestion)* **Learning by doing**: tracks gain a little progress from use (putting improves by putting), in addition to points. Real players improve at what they practise.
- *(suggestion)* **Accidental lines**: at low skill, a straight line sometimes comes out hyzer, as with real beginners. This already fits the random fade sign at low skill in `next-throw-aim-putt.md`.

## 2. Lens: a gamer improving a character

### What players expect
- **Early wins.** Something should unlock in the first session, ideally in the first round. Planned Putt (shown as "Big Brained Shot") at Putting Bogey works if Bogey is one or two spends away.
- **Visible power.** Each step should change something on screen: a smaller scatter ellipse, a new line, a new region, a shorter AP cost.
- **Build identity.** Players like to say "I'm a putter build". The proposal supports these archetypes:
  | Archetype | Tracks and perks |
  |---|---|
  | Putter | Putting, Clutch, Straddle Putt |
  | Bomber | Driving, Controlled Rage, Skip shot |
  | Tactician | Wind Reading, Line Spotting, Hyzer flip |
  | Ice Cold | Routine, Tunnel Vision, Ice in the Veins |
  | Scrambler | Approach, Retrieval, Scramble shot, Overhand |
  | Lucky Fool | Luck, Flukes, Luck bypass |
- **Real choices.** If one path is always best, the tree is a checklist. Conditions and tournament rules (wind events, ice bowl, water-heavy courses) should reward different builds.
- **Fair traps.** The retriever lesson works for a gamer only if it is telegraphed. The player should see "Retrieval: +3, 40% chance to lose this disc" before throwing over water, so the loss feels like their own decision.

### Risks from this lens
- **Too few steps.** The golf scale has about seven levels (+3 to −3). If each costs one point, the whole game has around 70 points in total. Each level needs to feel large, or tracks need progress within a level (e.g. Bogey 2/5).
- **Endgame flattening.** Once tracks reach Birdie or Eagle, upgrades become small. Late progression should be sideways: condition specialists, gear loadouts, perks that trade one thing for another.
- **Tree too wide early.** About 40 candidate nodes is a lot to read at the start. Show only nodes one step away, and reveal the rest as prerequisites are met.
- **Multiplayer balance.** The golf scale has a natural ceiling, which helps. Perks that make you immune to a mechanic (e.g. no nerves at all) are a problem against other players, which is why overlap 12 suggests perks remove one source each.
- **Bots must use the same tree.** If bots skip the rules, players can't compare their build against them, and tournament balance (`tournaments.md`) breaks.

### Ideas this lens suggests
- *(suggestion)* **Tag skills at creation**, as in Fallout 2: pick two tracks that start at Double bogey while the rest start at Triple bogey. The build identity starts in minute one.
- *(suggestion)* **Tournaments as gates**: entering the next tier needs a minimum level on some track, so the career and the tree move together.
- *(suggestion)* **A cheap respec**, like a "lesson with a coach" that costs money, so an early bad build isn't permanent but still costs something.

## 3. Where the lenses disagree

| Question | Learner lens says | Gamer lens says | Suggested middle |
|---|---|---|---|
| Locked shot types | Anyone can attempt any shot | Unlocks feel like rewards | Standard Shot can attempt any shot type at Triple bogey. Unlocking gives the Planned version and a better starting level. Luck bypass still matters for flukes. |
| Putting first | Putting is the best value early | Putting is the least flashy | Make Planned Putt the first unlock and make it funny ("Big Brained Shot"), so the realistic choice is also the fun one. |
| Distance | Distance comes last and is a trap early | Big drives are the fantasy | Let Driving be tempting early, but have high-speed discs backfire at low Arm, so players learn the real lesson. |
| Disc loss | A normal part of learning | Losing items feels bad | Keep early losses rare and comedic (`skill-scoring.md`), with the retriever risk shown before the shot. |
| Head game | Appears only when you care | Needs to feel like progress | Nerves stay off in casual rounds. Head-game perks appear in the tree from league stage, when they first matter. |

## 4. Questions for review
1. Lock shot types, or let them be attempted at Triple bogey (section 3, first row)?
2. Add disc speed versus Arm as a new idea file?
3. Tag skills at creation?
4. Progress from use, points, or both?
