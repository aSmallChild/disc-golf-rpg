---
status: ready
size: L
path: critical
ideas: [nerve-meter.md, luck.md, skill-scoring.md, shot-clock.md, skill-feedback.md]
depends-on: [round-loop, shot-clock-ap]
---
# Nerve meter v1

## Goal
A per-shot nerve value from expectation times stakes, reduced by Composure, that widens scatter and shows in the aim UI. Playing safe lowers it. Casual rounds sit near zero.

## Source ideas
- `ideas/nerve-meter.md` (accepted). Raises: streaks of good shots, coverage, long putts, shots toward OB, slope, spectators, missing an important putt. Lowers: making an important putt, sunglasses and hat, cheap gear, layups and safe shots (also "stem the flow"). Composure is an attribute, not a skill.
- *(suggestions in the idea)*: nerve = baseline + expectation x stakes, minus Composure, gear, skills. Effects change variance (aim scatter, reticle shake) more than chance. Choke and clutch at the extremes. A nerve cap breaks death spirals.
- `ideas/skill-scoring.md`: composure skills start above par.
- `ideas/shot-clock.md`: high nerves raise AP costs.

## Current code
- Not in the sim. `Player` has no composure. `packages/sim/src/throw.ts` `scatterFor` takes only the release type, so scatter cannot widen yet.
- `packages/renderer/src/aim.ts`: aim marker, no shake.

## Design
`packages/sim/src/nerve.ts` (pure):
```ts
type NerveInputs = {
  readonly expectation: readonly Reason[];     // streak, reputation
  readonly stakes: readonly Reason[];          // putt length, OB near, last holes, important putt
};
type NerveState = { readonly level: number; readonly streak: number; readonly lastPuttMissed: boolean };  // in GameState, per player
const nerveFor = (state: NerveState, player: Player, situation: Situation): { level: number; reasons: readonly Reason[] };
const afterShot = (nerve: NerveState, events: readonly ThrowEvent[]): NerveState;
```
- Reasons use the existing `Reason` type, so the feedback panel shows nerves with no new UI path.
- `Player` gains `composure: number` (golf-scored, beginner +2). Placeholder until `character-stats.md` is accepted, same way `luck` was introduced.
- Sources in v1 (all computable today): putt length, OB nearby (distance to hole edge), last two holes of the course, streak of par-or-better shots, missed previous putt. Coverage and spectators wait on `tournaments.md` (draft). Cheap-gear and hat wait on gear ideas (drafts).
- Effects: `scatterFor` gets a `nerveScale` factor (1 + level x k, capped). Adrenaline distance bonus on drives is a *(suggestion)* and is left out of v1. Choke: very high nerves on a putt adds a reason and a flavour line.
- Safe shot: a shot is "safe" when its landing region has a risk rating below a threshold. Without desirability data, use a simple rule: a throw that ends shorter than N m of the basket on a hole without OB near the line. Mark as approximate in the code comment. Upgrade with `course-desirability.md`.
- UI: a nerve bar in the round panel, reasons in the breakdown, and a reticle shake amplitude in `packages/renderer/src/aim.ts` (new option `shake: number`).

## Steps
1. `nerve.ts` types, `nerveFor`, `afterShot` with tests.
2. Add `composure` to `Player` and its golf-score reason.
3. Hook `scatterFor` and `throwReasons` to nerves. Keep casual level near zero so existing tests pass.
4. UI bar and breakdown lines.
5. Reticle shake in the renderer.
6. Clutch and choke events. Nerve cap.
7. Bots: `cautious` and `reckless` personalities in `packages/bots` if `controllers-and-bot` is done.

## Tests
- `nerve.test.ts`: each source raises or lowers as listed. Composure lowers the total. Cap holds. A safe shot lowers and a made important putt drops nerves.
- A balance test: over many seeded rounds, playing safe on every shot scores worse than a mixed strategy. This test fixes the "layup loophole" in the idea and is the check for the user's rule.

## Out of scope
- Spectators, coverage, expensive gear expectation (tournaments and gear are drafts).
- Composure skills (`skill-tree.md`, draft).
- Pre-shot routine action (needs prep actions in `shot-clock-ap`).

## Open questions for the user
- Without tournaments, stakes are thin. Is a small "round on the line" stake (e.g. best-round record) acceptable as a v1 source? Recommend yes: stakes from personal best pace.
- Is the placeholder `composure` on `Player` fine until `character-stats.md` is reviewed? Recommend yes.

## Done when
- [ ] Nerves show before the throw with reasons.
- [ ] High nerves visibly widen scatter and shake the reticle.
- [ ] Balance test shows safe-only play loses to mixed play.
