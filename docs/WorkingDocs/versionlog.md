# MySquashPlayer Version Log

## Instructions for AI agents

This file records meaningful, reviewed MySquashPlayer changes for release history. Do not update it during routine implementation or documentation work. Before every commit or merge that a human directly requests or authorizes, update this log with the actual meaningful changes included and ensure the commit or merge includes the update. This requirement does not grant commit or merge authorization: agents must not commit or merge without a separate direct human request or authorization. The human owns commits; do not create or amend commits merely to maintain this log.

Use committed changes as evidence. Review each included commit's patch with `git show --no-color <commit>` and verify every behavior claim against the changed files. Do not infer functionality from commit subjects. Include only meaningful features, refactors, balancing changes, architecture changes, major fixes, or substantial documentation restructures. Skip routine cleanup, formatting, and minor wording changes.

Put newest entries immediately below these instructions, in reverse chronological order. Group changes only when they form one logical change and review each included patch. For a pre-commit or pre-merge update, identify the planned commit by its exact subject or the merge source because its hash does not exist yet; never invent a hash. Record the date and aggregate insertions/deletions available from the reviewed diff. Keep entries concise and factual; include file paths and why changes matter. Use `NEW FILE` and `REMOVED` markers exactly when applicable. Include actual committed or merged changes, not unrelated uncommitted work.

### Entry format

```md
## Version <tag or unversioned> - <short title>
**Date:** YYYY-MM-DD | **Commit(s):** <hash, planned commit subject, or merge source> | **Stats:** +<insertions> / -<deletions>

### Summary
- 1–3 bullets describing intent and outcome.

### Changes
- `path/to/file.ts` - what changed and why it matters.
- **NEW FILE:** `path/to/newFile.ts` (<line count> lines) - purpose.
- **REMOVED:** `path/to/oldFile.ts` - reason removed or replaced.

### Notes
- Relevant limitations or follow-up notes.
```


## Version unversioned - Hometowns, signup outlook and player form
**Date:** 2026-12-20 | **Commit(s):** Merge source `agents/agreed-you-may-implement-this-entire-slice-now` (84a6cf6) | **Stats:** +145 / -161 (source changes; version-log update excluded)

### Summary
- Added player hometown selection and deterministic NPC hometown assignment, with hometown-based signup interest and match advantage.
- Added grouped expected-NPC signup outlook and a long-term form condition that changes through recovery and match results.

### Changes
- `game/core/players/PlayerConstants.ts`, `PlayerTypes.ts`, `playerOperations.ts`, `game/core/career/validateCareer.ts` - hometown data and validation, deterministic assignment, and the long-term form state.
- `game/core/tournaments/npcRegistration.ts`, `TournamentConstants.ts`, `game/core/matches/matchSimulation.ts`, `MatchConstants.ts` - expected signup groups, hometown signup bonus, and venue-city match advantage.
- `ui/HeroForm.tsx`, `ui/CareerViews.tsx`, `ui/statPresentation.ts` - hometown selection, signup outlook, and form presentation.
- `tests/core/*.test.cjs`, `tests/runtime/careerState.test.cjs`, `careerStorage.test.cjs` - updated fixtures and focused coverage for the new player and signup behavior.
- `docs/WorkingDocs/design.md`, `gameflow.md`, `plans/unfinished migration.md` - documented the new behavior and current product direction.
- **REMOVED:** `docs/WorkingDocs/plans/tournament-implementation-process.md` and `docs/WorkingDocs/research/documentation-and-tools.md` - superseded working-process history and empty research placeholder.

### Notes
- Saves lacking the required hometown or form fields are rejected under the current-save-shape policy; no migration is introduced.
- Source patch statistics exclude this version-log update.

## Version unversioned - Merge permanent navigation
**Date:** 2026-12-12 | **Commit(s):** Merge source main (a726d73) | **Stats:** +33 / -2 in source commit

### Summary
- Combined permanent career navigation and the header advance control with the condition and match-report interface.

### Changes
- `ui/CareerApp.tsx`, `ui/CareerViews.tsx` - retain main's navigation changes alongside the admin menu and player reports.
- **NEW FILE:** `docs/WorkingDocs/plans/unfinished migration.md` (31 lines) - historical reference-mechanics comparison.

### Notes
- Source statistics exclude merge conflict resolution and this version-log update.

## Version unversioned - Correct version log statistics
**Date:** 2026-12-12 | **Commit(s):** Planned commit: 0.00023 Correct version log statistics | **Stats:** +7 / -1

### Summary
- Correct the preceding entry to match the committed diff.

## Version unversioned - Condition and match reports
**Date:** 2026-12-12 | **Commit(s):** Planned commit: 0.00022 Player condition and match reports | **Stats:** +563 / -86 (binary assets excluded)

### Summary
- Added player energy, match form and morale that recover or change through age/day progression, matches and tournament expectations.
- Applied physical-skill- and match-form-moderated fatigue after every simulated point; match point probability reflects changing condition.
- Retained chronological point winners and match-end energy in tournament results, with save validation and match-report presentation.

### Changes
- `game/core/players/PlayerConstants.ts`, `PlayerTypes.ts`, `playerOperations.ts` - condition fields, deterministic recovery/fatigue, strength effects and match/tournament condition updates.
- `game/core/matches/MatchTypes.ts`, `matchSimulation.ts`, `game/core/tournaments/tournamentOperations.ts`, `game/core/career/careerOperations.ts`, `validateCareer.ts` - per-point simulation/history, end-energy snapshots, tournament player updates and current-shape validation.
- `ui/CareerViews.tsx` - condition/profile/history displays, match report with saved end energy and wrapping collapsible point scores; removed redundant instructions and P1/P2 labels.
- `ui/CareerApp.tsx`, `app/_layout.tsx` - player-card overlays, local-web admin affordance, web scrollbar styling and country flag presentation.
- **NEW FILE:** `assets/flags/*.png` (13 binary files) - bundled country flag assets.
- `tests/core/core.test.cjs`, `tests/runtime/careerStorage.test.cjs` - per-point results and persistence coverage.
- **NEW FILE:** `tests/core/condition.test.cjs` (124 lines) - condition and fatigue coverage.
- `readme.md`, `docs/WorkingDocs/design.md`, `gameflow.md` - updated project direction and implemented behavior.

### Notes
- Existing saves with the prior shape are rejected rather than silently migrated, consistent with the early-development save policy.
- The web-only flag stylesheet is loaded from jsDelivr; offline flag presentation may therefore be unavailable. The project still has no required online backend.
- Automated tests and TypeScript checks passed; native Android and browser visuals were not verified in this review.
