---
status: review
size: M
path: critical
ideas: [player-stats.md]
depends-on: [character-contract]
---
# B1: App shell, screen router, main menu

## Goal
The game opens on a main menu instead of dropping into a hole. A small screen router moves between menu screens and the hole. Every later screen (B2 to B7) plugs into it.

## Source ideas
- `ideas/player-stats.md` (accepted): main menu where you select a character, a landing page with a brief summary.
- `.kiro/steering/tech.md`: Svelte 5 on plain Vite, state bridge via a small store module, never put Three.js objects in `$state`, palette in shared CSS variables, game loop outside Svelte.
- `.kiro/steering/ui.md` for UI conventions.

## Current code
- `apps/game/src/App.svelte` (single component owning the hole play), `HoleScreen.svelte`, `GameCanvas.svelte`, `Reasons.svelte`, `course-loader.ts`.
- The working tree in the base already has multi-hole course loading.

## Design
- `apps/game/src/screens.ts`: `type Screen = { kind: 'menu' } | { kind: 'characters' } | { kind: 'courses'; characterId } | { kind: 'play'; ... } | { kind: 'skills'; ... } | { kind: 'inventory'; ... } | { kind: 'shop'; ... } | { kind: 'stats'; ... } | { kind: 'career'; ... }`. A `screen` store with `go(screen)` and `back()`.
- `App.svelte` becomes a thin switch on `screen.kind`. The play screen is the existing `HoleScreen`.
- `MainMenu.svelte`: Continue (last character), Characters, Courses (quick round), Career (disabled until B7), Settings (placeholder). Menus use the muted palette from CSS variables, keyboard navigable, and a back path everywhere.
- `app-state.ts`: one store holding the active character and the settings. Pure update functions, I/O at the edge.
- Shared layout component `ScreenFrame.svelte` (title, back button, content slot).

## Steps
1. `screens.ts` store and tests for `go`/`back`.
2. `ScreenFrame`, `MainMenu`, app switch. Existing play flow reachable from the menu.
3. CSS variables for menu look, keyboard focus.
4. Component smoke tests (see `apps/game` test setup, add Vitest and `@testing-library/svelte` only if none exists, ask first).

## Tests
Router unit tests. `pnpm typecheck` (svelte-check) clean.

## Out of scope
Real character data (B2), saves (existing `local-saves` note).

## Open questions for the user
Menu look and the game's name on the menu.

## Done when
- [x] The app starts at the main menu and a quick round still plays.
- [x] Checks green. (Component smoke tests skipped: no Svelte test setup exists and the note says to ask first. Router is unit tested, components by svelte-check.)

## Built (path B)
- `apps/game/src/screens.ts` (pure router, tested), `nav-store.svelte.ts`, `ScreenFrame`, `MainMenu`. The old `App.svelte` became `PlayScreen.svelte`; `App.svelte` is a switch.
- Added an `apps/game` Vitest project for pure modules. No component test library added (the note says ask first).
