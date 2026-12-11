# Project Information

This page inventories the current checkout and supplementary commands. See the [documentation workflow](documentation-workflow.md) for ownership.

## Repository layout

| Area | Purpose |
|---|---|
| `app/` | Expo Router root layout and career entry route. |
| `ui/` | Phone-first career screens and components. |
| `game/core/` | Deterministic player, career, tournament, match and ranking rules. |
| `game/state/`, `game/persistence/` | Zustand commands and the SQLite career adapter. |
| `tests/` | Node-based focused domain and state/storage tests. |
| `plans/` | Task-specific implementation plans. |
| `package.json`, `pnpm-lock.yaml` | Dependencies, scripts, and locked dependency resolution. |
| `app.json`, `tsconfig.json`, `pnpm-workspace.yaml` | Expo, TypeScript, and pnpm configuration. |
| `docs/WorkingDocs/` | Project documentation and its workflow. |
| `skills/` | Local agent skills and supporting materials. |
| `AGENTS.md`, `CLAUDE.md` | Agent instructions and entry point. |

## Commands

See the [README](../../readme.md#development) for installation and startup. Run `pnpm test` for the focused Node tests and `pnpm typecheck` to check TypeScript without emitting files. Product decisions belong in [design.md](design.md), and implemented gameplay in [gameflow.md](gameflow.md).
