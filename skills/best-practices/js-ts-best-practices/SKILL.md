---
name: js-ts-best-practices
description: Use for MySquashPlayer TypeScript game rules, Expo/React Native UI, Zustand state, Expo SQLite persistence, shared types, and safe refactoring.
---

# TypeScript Best Practices

Use this skill for TypeScript implementation after `../../mobilegamedev-gram/SKILL.md` establishes scope. Follow verified project structure; do not invent modules or import assumptions from unrelated projects.

## Use When

- Writing or refactoring game rules, tick logic, services, types, constants, Zustand state, or Expo SQLite adapters.
- Updating React Native component props, hooks, selectors, or view models.
- Moving code between UI, game logic, state, persistence, constants, and tests.
- Tightening types or reviewing a TypeScript change for safe ownership boundaries.

## Rules

- Keep game and simulation calculations deterministic and independent from React Native, Zustand, SQLite, and display formatting.
- Keep UI components focused on rendering and commands; hooks/selectors adapt state to the UI.
- Keep Zustand state explicit and local persistence behind dedicated Expo SQLite adapters.
- Use explicit domain types, narrow unions, exhaustive handling, and type guards; avoid `any`.
- Put code-owned domain catalogues, balance values, and deterministic configuration in the owning domain's named `*Constants.ts` module. Keep technical details local to their owning module.
- Update shared types before consumers when a domain shape changes. Do not add legacy aliases, wrappers, or compatibility data shapes.
- Avoid unnecessary exports and abstractions. Follow existing module boundaries instead of inventing barrels or folder conventions.
- Supabase is not available by default. Use `../supabase-best-practices/SKILL.md` only after an approved backend task introduces it.

## Workflow

1. Identify the smallest ownership area: UI, engine, state, persistence, constants, types, tests, or docs.
2. Read only the affected modules and their direct contracts.
3. Make the smallest typed change that preserves the engine/UI/persistence separation.
4. Add or update focused tests for player-visible behavior when mechanics change.
5. Run the smallest relevant verification available in the repository; confirm its command exists first.

## Verification

Do not assume a package manager, script, test runner, or app scaffold exists. Inspect the repository, then run a focused check appropriate to the change; use `git diff --check` at handoff when applicable.
