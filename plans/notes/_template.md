---
status: ready        # ready | in-progress | review | done | blocked
size: M              # S (under half a day) | M | L
path: critical       # critical | nice
ideas: []            # accepted idea filenames
depends-on: []       # other note slugs
---
# <Title>

## Goal
One or two sentences. What can the player or developer do after this that they couldn't before.

## Source ideas
- `ideas/x.md`: accepted decision, quoted briefly. *(suggestion)* items marked.

## Current code
- `packages/sim/src/file.ts`: what exists today.

## Design
Types, function signatures, which package they live in, events emitted. Follow `.kiro/steering/coding-standards.md`.

## Steps
1. Small, testable step.

## Tests
- `file.test.ts`: cases.

## Out of scope
-

## Open questions for the user
-

## Done when
- [ ] Checkable condition.
