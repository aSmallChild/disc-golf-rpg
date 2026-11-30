---
status: review
size: M
path: critical
ideas: [player-stats.md, course-generation.md]
depends-on: [b1-app-shell-and-menu, local-saves]
---
# B2: Character select and course select

## Goal
Players create and choose a character (name, placeholder starting attributes), see a short summary on a landing page, then pick a course from `courses/` and play it. Characters persist locally.

## Source ideas
- `ideas/player-stats.md` (accepted): character select on the main menu, a landing page with a brief summary of stats or progress.
- `plans/notes/local-saves.md`: versioned local saves. Use it, don't build a second store.
- `plans/notes/course-files.md` (done): course list from `courses/`.

## Current code
`course-loader.ts` and the Vite courses plugin in `apps/game`. `Character` and `newCharacter` in `packages/sim/src/character.ts`.

## Design
- `CharacterSelect.svelte`: list of saved characters (name, money, skills bought), "New character" form (name only for now; attribute point-buy is a later note), delete with confirm.
- `CharacterLanding.svelte`: summary card (money, skill points, loadout, last round), buttons to Play, Skills, Inventory, Shop, Stats (the last four are placeholders until B4 to B6).
- `CourseSelect.svelte`: course cards (name, holes, par, length, theme if present), Play.
- `characters.ts`: pure functions `createCharacter`, `renameCharacter`, `removeCharacter` over `readonly Character[]`. Persistence through the save layer's `characters` slice.
- Play starts a round with `playerFromCharacter` when A has landed it. Until then B uses a fixture `apps/game/src/fixtures/player.ts` that maps `Character` to `beginner` or `tester`.

## Steps
1. `characters.ts` pure functions plus tests.
2. Save slice for characters (follows `local-saves`).
3. `CharacterSelect` and `CharacterLanding`.
4. `CourseSelect` and starting a round for the active character.
5. Remember last character and course.

## Tests
Pure function tests, save round trip, svelte-check.

## Out of scope
Attribute point-buy, portraits, multi-player.

## Open questions for the user
Starting attribute spread. A "tester" character option for development?

## Done when
- [x] Create, pick, delete a character. It survives a reload (browser check by hand pending).
- [x] Pick a course and play it.

## Built (path B)
- `packages/career/src/characters.ts` (pure, tested), `packages/save/src/roster.ts` (add, delete, update one entry).
- `CharacterSelect`, `CharacterLanding`, `CourseSelect` in `apps/game`. The landing page has Resume round, Play a course, Skills, Inventory, Shop, Stats.
- The last character and course are remembered in the save. Menu "Continue" opens the last character.
- Starting attributes come from sim's `newCharacter` (all 2, a placeholder). Starting money 100 is a *(suggestion)* in `packages/career/src/data.ts`.
- "Quick round" keeps the tester profile (everything unlocked) for development.
- Play uses `playerFromCharacter` from `sim-adapter.ts` (fixture until path A lands the real one).
