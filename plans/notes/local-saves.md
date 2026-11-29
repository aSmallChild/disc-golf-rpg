---
status: review
size: M
path: critical
ideas: [player-stats.md]
depends-on: [round-loop]
---
# Local saves

## Goal
Close the tab and resume the round, the character and the stats. Saves are versioned, local, and exportable.

## Source ideas
- `docs/plan.md` section 5: IndexedDB (localStorage at first), version number, export/import of a save file.
- `.kiro/steering/tech.md`: "Saves are local only (IndexedDB/localStorage) and versioned."
- `ideas/player-stats.md`: stats need to persist, time series condense after 7 days. Main menu selects a character, so saves hold several characters.
- Starts after `round-loop` (nothing worth saving before that).

## Current code
- Nothing persists. Seed comes from `Date.now()` in `App.svelte`.
- `RoundState`/`GameState` are plain data, so `JSON.stringify` works. `Rng` is a plain value. Check that no `Map` or `undefined`-sensitive field sneaks in (`exactOptionalPropertyTypes`).

## Design
- `packages/sim/src/save.ts` (pure): `type SaveFile = { saveVersion: 1; characters: readonly CharacterSave[]; }`, `serialise(save): string`, `deserialise(text): ParseResult<SaveFile>`, `migrate(raw): raw` keyed on `saveVersion`.
- `CharacterSave = { id; player: Player; stats: StatsState; game?: GameState }`. A mid-round `GameState` stores the course id and version, not the course.
- `apps/game/src/storage.ts` (edge): `createStorage(): { load(): Promise<SaveFile | undefined>; save(file): Promise<void>; export(): Blob; import(file: File): Promise<ParseResult> }`. IndexedDB through a thin wrapper (no new dependency; `localStorage` is fine for v1 if the file stays under a few MB).
- Save after each hole and after each throw's playback ends *(suggestion)*.
- If the course file changed in a way that breaks the saved lie, drop the round and keep the character, and say so.

## Steps
1. `save.ts` with `serialise`, `deserialise`, `migrate` stub and tests.
2. `storage.ts` on localStorage, behind the interface above.
3. Autosave hook in `game-store.ts`; "Continue" on the menu.
4. Export and import buttons.
5. Swap storage to IndexedDB only if size demands it.

## Tests
- `save.test.ts`: round trip is equal. Unknown version gives a readable error. Future-version file is refused, not mangled.
- A resumed game and an uninterrupted game with the same seed produce identical events.

## Out of scope
- Cloud saves, accounts (Cloudflare D1 comes later).
- Stat condensing (`player-stats-v1.md`).

## Open questions for the user
- One save slot per character, or also manual slots? Recommend one autosave per character.

## Done when
- [x] Reloading the page mid-hole resumes on the same lie with the same RNG state (unit tested as identical events after restore; browser check by hand pending).
- [x] Export then import on a fresh profile restores the character (Settings screen; round trip unit tested).

## Built (path B)
- `packages/save` (pure): `SaveFile`, `CharacterSave { character, stats, loadouts, game? }`, `serialise`, `deserialise` (returns `Result`), `migrateSave` (no migrations yet, future versions refused with a readable message), `putSave`/`findSave`/`removeSave`/`withLast`, roster helpers.
- It is a separate package, not `packages/sim/src/save.ts`, because path A owns sim during the two-path work.
- The game state is stored as `GameProgress` (course id, hole id, lie, rng, scorecard) from `packages/career`, not the full `GameState`.
- `apps/game/src/storage.ts` (localStorage, Promise API so IndexedDB can replace it), `profile.svelte.ts` (holds the save, autosaves every change).
- Autosave happens after each throw's playback (the round is reported after the throw) and after each hole *(suggestion kept)*. A finished game clears the saved round.
- A saved round whose course changed is dropped with a notice; the character is kept.
- One autosave per character, no manual slots (the recommended default).
